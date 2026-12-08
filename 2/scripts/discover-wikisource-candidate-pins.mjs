#!/usr/bin/env node
/**
 * DATA-148 multilingual Wikisource metadata discovery.
 * Fetches page metadata only (no revision HTML or source text) and reports exact
 * page/revision/license pins for subsequent per-work AI rights review.
 */
import { execFileSync } from "node:child_process";
import { readFileSync, writeFileSync, mkdirSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const HERE = dirname(fileURLToPath(import.meta.url));
export const DEFAULT_CATALOG = resolve(HERE, "../data/source-corpus-intake/wikisource-multilingual-candidate-catalog-2026-12-08.json");
const APPROVED_EDITION = /^[a-z]{2,3}$/u;
const SAFE_ID = /^[a-z0-9][a-z0-9-]{2,95}$/u;

function invariant(value, message) {
  if (!value) throw new Error("Wikisource candidate discovery: " + message);
}

function isHttps(value) {
  try { return new URL(value).protocol === "https:"; } catch { return false; }
}

function normalizeTitle(value) {
  return String(value).replaceAll("_", " ").replace(/\s+/gu, " ").trim();
}

export function normalizeCreativeCommonsLicenseId(value) {
  if (!isHttps(value)) return "UNKNOWN";
  const url = new URL(value);
  if (url.hostname !== "creativecommons.org") return "UNKNOWN";
  const match = url.pathname.match(/^\/licenses\/(by-sa|by|zero)\/([0-9]+(?:\.[0-9]+)?)(?:\/|$)/iu);
  if (!match) return "UNKNOWN";
  const family = match[1].toLowerCase() === "zero" ? "CC0" : "CC-" + match[1].toUpperCase();
  return family + "-" + match[2];
}

export function validateCandidateCatalog(catalog) {
  invariant(catalog && catalog.schemaVersion === "1.0.0" &&
    catalog.registryId === "DATA-148-WIKISOURCE-MULTILINGUAL-CANDIDATE-DISCOVERY" &&
    catalog.purpose === "Discover exact public MediaWiki page and revision pins only; this catalog does not authorize acquisition or training." &&
    catalog.jurisdictionForRightsReview === "Brazil" &&
    typeof catalog.expectedTranscriptionLicenseId === "string" && /^CC-(?:BY-SA|BY)-[0-9.]+$/u.test(catalog.expectedTranscriptionLicenseId) &&
    Array.isArray(catalog.candidates) && catalog.candidates.length > 0 && catalog.candidates.length <= 100,
  "catálogo ausente o incompatible.");
  const ids = new Set();
  for (const candidate of catalog.candidates) {
    invariant(candidate && SAFE_ID.test(candidate.candidateId) && !ids.has(candidate.candidateId),
      "candidateId inválido o duplicado.");
    ids.add(candidate.candidateId);
    invariant(SAFE_ID.test(candidate.workId), "workId inválido.");
    invariant(typeof candidate.sourceEdition === "string" && APPROVED_EDITION.test(candidate.sourceEdition),
      "sourceEdition debe ser un código corto de edición Wikisource.");
    invariant(typeof candidate.pageTitle === "string" && candidate.pageTitle.trim() === candidate.pageTitle &&
      candidate.pageTitle.length > 0 && candidate.pageTitle.length <= 240 &&
      !/[\u0000-\u001f\u007f]/u.test(candidate.pageTitle),
      "pageTitle inválido.");
    invariant(candidate.baseLanguage === candidate.languageTag &&
      /^[a-z]{2,3}$/u.test(candidate.baseLanguage),
      "el tag debe ser el idioma base exacto en esta fase.");
    invariant(isHttps(candidate.sourceWorkEvidenceUrl) && isHttps(candidate.authorEvidenceUrl) &&
      isHttps(candidate.rightsEvidenceUrl), "faltan fuentes HTTPS de evidencia.");
    if (candidate.expectedTranscriptionLicenseId !== undefined) {
      invariant(/^CC-(?:BY-SA|BY)-[0-9.]+$/u.test(candidate.expectedTranscriptionLicenseId),
        "expectedTranscriptionLicenseId inválido.");
    }
    if (candidate.declaredTranscriptionLicenseId !== undefined || candidate.licenseEvidenceUrl !== undefined) {
      invariant(typeof candidate.declaredTranscriptionLicenseId === "string" &&
        /^CC-(?:BY-SA|BY)-[0-9.]+$/u.test(candidate.declaredTranscriptionLicenseId) &&
        isHttps(candidate.licenseEvidenceUrl),
      "la licencia declarada por página necesita ID Creative Commons y evidencia HTTPS.");
    }
    invariant(candidate.reviewStatus === "candidate-awaiting-pinned-page-metadata-and-final-ai-rights-review",
      "los candidatos no pueden declararse aprobados durante el descubrimiento.");
    invariant(Number.isInteger(candidate.publicationYear) && candidate.publicationYear >= 1400 &&
      Number.isInteger(candidate.authorDeathYear) && candidate.authorDeathYear > 0,
      "fechas de obra/autor inválidas.");
  }
  return catalog;
}

export function buildWikisourceBareMetadataUrl(candidate) {
  invariant(candidate && APPROVED_EDITION.test(candidate.sourceEdition), "edición Wikisource inválida.");
  const title = encodeURIComponent(candidate.pageTitle);
  return "https://" + candidate.sourceEdition + ".wikisource.org/w/rest.php/v1/page/" + title + "/bare";
}

export function parseWikisourceCandidateMetadata(candidate, rawMetadata) {
  let metadata;
  try { metadata = typeof rawMetadata === "string" ? JSON.parse(rawMetadata) : rawMetadata; }
  catch { throw new Error("respuesta bare no contiene JSON válido para " + candidate.candidateId); }
  const pageId = Number(metadata?.id);
  const revisionId = Number(metadata?.latest?.id);
  const title = typeof metadata?.title === "string" ? metadata.title : "";
  const timestamp = metadata?.latest?.timestamp;
  const licenseUrl = metadata?.license?.url;
  invariant(Number.isSafeInteger(pageId) && pageId > 0, "pageId ausente para " + candidate.candidateId);
  invariant(Number.isSafeInteger(revisionId) && revisionId > 0, "revisionId ausente para " + candidate.candidateId);
  invariant(normalizeTitle(title) === normalizeTitle(candidate.pageTitle), "título canónico distinto para " + candidate.candidateId);
  invariant(typeof timestamp === "string" && !Number.isNaN(Date.parse(timestamp)), "timestamp de revisión inválido.");
  invariant(typeof metadata.content_model === "string" && metadata.content_model === "wikitext",
    "modelo de contenido no textual esperado para " + candidate.candidateId);
  invariant(isHttps(licenseUrl), "licencia por defecto del wiki ausente o no HTTPS para " + candidate.candidateId);
  const siteDefaultLicenseId = normalizeCreativeCommonsLicenseId(licenseUrl);
  const pageDeclaredLicenseId = candidate.declaredTranscriptionLicenseId ?? siteDefaultLicenseId;
  const expectedLicenseId = candidate.expectedTranscriptionLicenseId ?? "CC-BY-SA-4.0";
  const licenseMatches = pageDeclaredLicenseId === expectedLicenseId;
  const licenseEvidenceKind = candidate.declaredTranscriptionLicenseId
    ? "page-specific-dc-rights-manually-reviewed"
    : "wiki-site-default-only";
  return {
    candidateId: candidate.candidateId,
    workId: candidate.workId,
    baseLanguage: candidate.baseLanguage,
    languageTag: candidate.languageTag,
    sourceEdition: candidate.sourceEdition,
    pageTitle: title,
    pageId,
    revisionId,
    revisionTimestamp: timestamp,
    contentModel: metadata.content_model,
    expectedTranscriptionLicenseId: expectedLicenseId,
    actualTranscriptionLicenseId: pageDeclaredLicenseId,
    pageDeclaredTranscriptionLicenseId: candidate.declaredTranscriptionLicenseId ?? null,
    siteDefaultTranscriptionLicenseId: siteDefaultLicenseId,
    licenseEvidenceKind,
    licenseEvidenceUrl: candidate.licenseEvidenceUrl ?? null,
    transcriptionLicenseUrl: licenseUrl,
    licenseMatches,
    status: licenseMatches ? "metadata-discovered-awaiting-ai-rights-review" : "license-mismatch-review-required",
    reviewStatus: candidate.reviewStatus,
    sourceWorkEvidenceUrl: candidate.sourceWorkEvidenceUrl,
    authorEvidenceUrl: candidate.authorEvidenceUrl,
    rightsEvidenceUrl: candidate.rightsEvidenceUrl,
    publicationYear: candidate.publicationYear,
    authorDeathYear: candidate.authorDeathYear,
    chapterOrder: candidate.chapterOrder
  };
}

function defaultCurl(url) {
  return execFileSync("curl", [
    "--fail", "--silent", "--show-error", "--location",
    "--retry", "3", "--retry-all-errors", "--retry-delay", "2",
    "--connect-timeout", "15", "--max-time", "60", "--user-agent", "DATA-30-Wikisource-Candidate-Discovery/1.1", "--header", "Api-User-Agent: DATA-30-Wikisource-Candidate-Discovery/1.1 (https://github.com/jmpixelapp-jpg/desarrollo)", url
  ], { encoding: "utf8", maxBuffer: 4 * 1024 * 1024 });
}

export function discoverWikisourceCandidatePins({ catalog, curlImpl = defaultCurl }) {
  validateCandidateCatalog(catalog);
  invariant(typeof curlImpl === "function", "curlImpl debe ser función.");
  const results = catalog.candidates.map(candidate => {
    const url = buildWikisourceBareMetadataUrl(candidate);
    const raw = curlImpl(url);
    return parseWikisourceCandidateMetadata({ ...candidate, expectedTranscriptionLicenseId: candidate.expectedTranscriptionLicenseId ?? catalog.expectedTranscriptionLicenseId }, raw);
  });
  const uniquePages = new Set(results.map(item => item.sourceEdition + ":" + item.pageId));
  invariant(uniquePages.size === results.length, "dos candidatos resolvieron a la misma página.");
  const byLanguage = {};
  for (const item of results) byLanguage[item.baseLanguage] = (byLanguage[item.baseLanguage] || 0) + 1;
  const unresolved = results.filter(item => item.status !== "metadata-discovered-awaiting-ai-rights-review").length;
  return {
    schemaVersion: "1.0.0",
    registryId: catalog.registryId,
    status: unresolved === 0 ? "metadata-discovered-awaiting-ai-rights-review" : "metadata-discovered-with-license-review-required",
    sourceTextDownloaded: false,
    sourceRevisionHtmlDownloaded: false,
    trainingAuthorized: false,
    independentRightsCertification: false,
    candidateCount: results.length,
    languageCount: Object.keys(byLanguage).length,
    byLanguage,
    licenseMismatchCount: unresolved,
    candidates: results
  };
}

function readArg(name) {
  const index = process.argv.indexOf(name);
  return index >= 0 ? process.argv[index + 1] : null;
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const catalogPath = resolve(readArg("--catalog") || DEFAULT_CATALOG);
  const outputPath = readArg("--output");
  invariant(outputPath, "se requiere --output.");
  const catalog = validateCandidateCatalog(JSON.parse(readFileSync(catalogPath, "utf8")));
  const report = discoverWikisourceCandidatePins({ catalog });
  const absoluteOutput = resolve(outputPath);
  mkdirSync(dirname(absoluteOutput), { recursive: true, mode: 0o700 });
  writeFileSync(absoluteOutput, JSON.stringify(report, null, 2) + "\n", { mode: 0o600 });
  console.log(JSON.stringify({
    status: report.status,
    candidateCount: report.candidateCount,
    languageCount: report.languageCount,
    byLanguage: report.byLanguage,
    licenseMismatchCount: report.licenseMismatchCount,
    sourceTextDownloaded: report.sourceTextDownloaded,
    candidates: report.candidates.map(item => ({
      candidateId: item.candidateId, baseLanguage: item.baseLanguage,
      pageId: item.pageId, revisionId: item.revisionId,
      actualTranscriptionLicenseId: item.actualTranscriptionLicenseId, status: item.status
    }))
  }, null, 2));
}
