#!/usr/bin/env node
/**
 * DATA-148 pinned multi-page Wikisource acquisition.
 * Downloads only exact approved revisions into the ephemeral runner, validates
 * page/revision/license pins, and publishes an aggregate-only report.
 */
import { createHash } from "node:crypto";
import { execFileSync } from "node:child_process";
import { chmod, lstat, readFile, mkdir, realpath, rename, unlink, writeFile } from "node:fs/promises";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { prepareWikisourceTrainingCorpus } from "./prepare-wikisource-training-corpus.mjs";
import { loadArea2SourceCorpusTargetCatalog } from "./source-corpus-target-catalog.mjs";

const HERE = dirname(fileURLToPath(import.meta.url));
export const DEFAULT_MANIFEST = resolve(HERE, "../data/source-corpus-intake/wikisource-ai-review-manifest-2026-12-08.json");
export const DEFAULT_REPORT = resolve(HERE, "../.private-training-corpus/wikisource-report.json");
export const DEFAULT_CHECKPOINT_DIRECTORY = resolve(HERE, "../.private-training-corpus/wikisource-checkpoints");
const CHECKPOINT_SCHEMA_VERSION = "1.0.0";
const MAX_METADATA_BYTES = 4 * 1024 * 1024;
const MAX_HTML_BYTES = 64 * 1024 * 1024;
const EDITION_CODE = /^[a-z]{2,3}$/u;

function invariant(value, message) {
  if (!value) throw new Error("Wikisource pinned multi-page seed: " + message);
}

function isHttps(value) {
  try { return new URL(value).protocol === "https:"; } catch { return false; }
}

function normalizeTitle(value) {
  return String(value).replaceAll("_", " ").replace(/\s+/gu, " ").trim();
}

export function normalizeWikisourceLicenseId(value) {
  const canonical = String(value ?? "").trim().toLowerCase();
  if (/^(?:cc0|cc-by|cc-by-sa)-[0-9]+(?:\.[0-9]+)?$/u.test(canonical)) return canonical;
  if (!isHttps(value)) return "unknown";
  const url = new URL(value);
  if (url.hostname !== "creativecommons.org") return "unknown";
  const match = url.pathname.match(/^\/licenses\/(by-sa|by|zero)\/([0-9]+(?:\.[0-9]+)?)(?:\/|$)/iu);
  if (!match) return "unknown";
  const family = match[1].toLowerCase() === "zero" ? "cc0" : "cc-" + match[1].toLowerCase();
  return (family + "-" + match[2]).toLowerCase();
}

export function validateWikisourceSeedManifest(manifest) {
  invariant(manifest && manifest.schemaVersion === "1.0.0" &&
    manifest.datasetId === "wikimedia-wikisource" &&
    typeof manifest.datasetVersion === "string" && /^[a-z0-9-]{8,100}$/u.test(manifest.datasetVersion) &&
    manifest.reviewPolicy === "assistant-ai-evidence-review" &&
    manifest.reviewAssurance === "assistant-ai-reviewed-not-human-or-legal-certification" &&
    Array.isArray(manifest.pages) && manifest.pages.length > 0 && manifest.pages.length <= 100,
    "manifiesto de adquisición ausente o incompatible.");
  const pageKeys = new Set();
  const revisionKeys = new Set();
  for (const [index, page] of manifest.pages.entries()) {
    invariant(page && EDITION_CODE.test(page.sourceEdition) &&
      page.sourceEdition === page.baseLanguage && page.languageTag === page.baseLanguage,
      "la entrada " + (index + 1) + " debe ser un idioma base Wikisource exacto.");
    invariant(typeof page.pageTitle === "string" && page.pageTitle.trim() === page.pageTitle &&
      page.pageTitle.length > 0 && page.pageTitle.length <= 512 &&
      !/[\u0000-\u001f\u007f]/u.test(page.pageTitle),
      "pageTitle inválido en la entrada " + (index + 1) + ".");
    invariant(Number.isSafeInteger(page.expectedPageId) && page.expectedPageId > 0 &&
      Number.isSafeInteger(page.expectedRevisionId) && page.expectedRevisionId > 0,
      "faltan pins pageId/revisionId en la entrada " + (index + 1) + ".");
    invariant(typeof page.expectedTranscriptionLicenseId === "string" &&
      /^[a-z0-9.-]{5,40}$/u.test(page.expectedTranscriptionLicenseId),
      "falta licencia de transcripción esperada en la entrada " + (index + 1) + ".");
    if (page.declaredTranscriptionLicenseId) {
      invariant(normalizeWikisourceLicenseId(page.declaredTranscriptionLicenseId) ===
        normalizeWikisourceLicenseId(page.expectedTranscriptionLicenseId) && isHttps(page.licenseEvidenceUrl),
        "la licencia de transcripción declarada necesita coincidencia y evidencia HTTPS en la entrada " + (index + 1) + ".");
    }
    invariant(page.workLicense === "public-domain" && isHttps(page.workLicenseEvidenceUrl),
      "falta evidencia HTTPS de dominio público de la obra en la entrada " + (index + 1) + ".");
    const review = page.rightsReview;
    invariant(review && review.status === "approved" &&
      review.reviewMethod === "assistant-ai-evidence-review" &&
      review.jurisdiction === "Brazil" && review.reviewerReference === "assistant-ai" &&
      review.confidence === "high" && typeof review.reviewBasis === "string" &&
      review.reviewBasis.trim().length >= 80 && isHttps(review.evidenceUrl) &&
      typeof review.evidenceReference === "string" && review.evidenceReference.trim().length >= 80 &&
      typeof review.reviewedAt === "string" && /^\d{4}-\d{2}-\d{2}$/u.test(review.reviewedAt),
      "revisión IA de derechos incompleta en la entrada " + (index + 1) + ".");
    const pageKey = page.sourceEdition + ":" + page.expectedPageId;
    const revisionKey = page.sourceEdition + ":" + page.expectedPageId + ":" + page.expectedRevisionId;
    invariant(!pageKeys.has(pageKey) && !revisionKeys.has(revisionKey), "pageId/revisión duplicado en el manifiesto.");
    pageKeys.add(pageKey);
    revisionKeys.add(revisionKey);
  }
  return manifest;
}

export function buildWikisourceBareUrl(page) {
  invariant(page && EDITION_CODE.test(page.sourceEdition), "sourceEdition inválida.");
  return new URL(
    "/w/rest.php/v1/page/" + encodeURIComponent(page.pageTitle) + "/bare",
    "https://" + page.sourceEdition + ".wikisource.org"
  ).toString();
}

export function buildWikisourceRevisionHtmlUrl(page) {
  invariant(page && EDITION_CODE.test(page.sourceEdition) &&
    Number.isSafeInteger(page.expectedRevisionId) && page.expectedRevisionId > 0,
    "revisionId/sourceEdition inválidos.");
  return new URL(
    "/w/rest.php/v1/revision/" + encodeURIComponent(String(page.expectedRevisionId)) + "/html",
    "https://" + page.sourceEdition + ".wikisource.org"
  ).toString();
}

export function validateWikisourcePinnedMetadata(page, rawMetadata) {
  let metadata;
  try { metadata = typeof rawMetadata === "string" ? JSON.parse(rawMetadata) : rawMetadata; }
  catch { throw new Error("metadatos Wikisource no son JSON válido."); }
  invariant(Number(metadata?.id) === page.expectedPageId, "pageId distinto del pin revisado: " + page.pageTitle);
  invariant(Number(metadata?.latest?.id) === page.expectedRevisionId, "revisionId distinto del pin revisado: " + page.pageTitle);
  invariant(normalizeTitle(metadata?.title) === normalizeTitle(page.pageTitle), "título canónico distinto del pin: " + page.pageTitle);
  invariant(metadata?.content_model === "wikitext", "modelo de contenido no wikitext: " + page.pageTitle);
  invariant(typeof metadata?.latest?.timestamp === "string" &&
    !Number.isNaN(Date.parse(metadata.latest.timestamp)), "timestamp inválido: " + page.pageTitle);
  const siteDefaultLicenseId = normalizeWikisourceLicenseId(metadata?.license?.url);
  const declaredLicenseId = page.declaredTranscriptionLicenseId
    ? normalizeWikisourceLicenseId(page.declaredTranscriptionLicenseId)
    : null;
  const expectedLicenseId = normalizeWikisourceLicenseId(page.expectedTranscriptionLicenseId);
  if (declaredLicenseId) {
    invariant(declaredLicenseId === expectedLicenseId && typeof page.licenseEvidenceUrl === "string" &&
      page.licenseEvidenceUrl.startsWith("https://"),
      "licencia de transcripción declarada sin evidencia exacta: " + page.pageTitle);
  } else {
    invariant(siteDefaultLicenseId === expectedLicenseId,
      "licencia de transcripción distinta del pin revisado: " + page.pageTitle);
  }
  return {
    pageId: Number(metadata.id),
    revisionId: Number(metadata.latest.id),
    title: metadata.title,
    timestamp: metadata.latest.timestamp,
    licenseId: expectedLicenseId,
    siteDefaultLicenseId,
    licenseEvidenceKind: declaredLicenseId ? "page-specific-dublin-core-license" : "mediawiki-rest-page-license",
    licenseEvidenceUrl: declaredLicenseId ? page.licenseEvidenceUrl : metadata.license.url
  };
}

function defaultCurl(url, maxBytes) {
  return execFileSync("curl", [
    "--fail", "--silent", "--show-error", "--location",
    "--retry", "3", "--retry-all-errors", "--retry-delay", "8",
    "--retry-max-time", "180",
    "--connect-timeout", "15", "--max-time", "90",
    "--user-agent", "DATA-30-Wikisource-Pinned-Seed/1.0",
    url
  ], { encoding: "utf8", maxBuffer: maxBytes });
}


function sha256Hex(bytes) {
  return createHash("sha256").update(bytes).digest("hex");
}

async function ensurePrivateDirectory(directory) {
  const absolute = resolve(directory);
  await mkdir(absolute, { recursive: true, mode: 0o700 });
  const info = await lstat(absolute);
  invariant(info.isDirectory() && !info.isSymbolicLink(),
    "el directorio de checkpoints debe ser una carpeta privada real, no un enlace simbólico.");
  await chmod(absolute, 0o700);
  const canonical = await realpath(absolute);
  invariant(canonical === absolute,
    "el directorio de checkpoints resuelve fuera de su ruta privada.");
  return canonical;
}

function getRevisionCheckpointPaths(directory, manifest, page) {
  invariant(typeof manifest?.datasetVersion === "string" &&
    /^[a-z0-9-]{8,100}$/u.test(manifest.datasetVersion) &&
    EDITION_CODE.test(page?.baseLanguage) &&
    Number.isSafeInteger(page?.expectedPageId) && page.expectedPageId > 0 &&
    Number.isSafeInteger(page?.expectedRevisionId) && page.expectedRevisionId > 0,
    "identidad de checkpoint Wikisource inválida.");
  const stem = "page-" + page.baseLanguage + "-" +
    page.expectedPageId + "-" + page.expectedRevisionId;
  const base = resolve(directory, stem);
  return { htmlPath: base + ".html", receiptPath: base + ".json" };
}

async function readWikisourceHtmlCheckpoint(directory, manifest, page) {
  const { htmlPath, receiptPath } = getRevisionCheckpointPaths(directory, manifest, page);
  let htmlInfo, receiptInfo;
  try {
    [htmlInfo, receiptInfo] = await Promise.all([lstat(htmlPath), lstat(receiptPath)]);
  } catch (error) {
    if (error?.code === "ENOENT") return null;
    throw error;
  }
  if (htmlInfo.isSymbolicLink() || !htmlInfo.isFile() ||
      receiptInfo.isSymbolicLink() || !receiptInfo.isFile() ||
      htmlInfo.size <= 0 || htmlInfo.size > MAX_HTML_BYTES ||
      receiptInfo.size <= 0 || receiptInfo.size > 8 * 1024) return null;

  try {
    const [bytes, receiptText] = await Promise.all([
      readFile(htmlPath),
      readFile(receiptPath, "utf8")
    ]);
    const receipt = JSON.parse(receiptText);
    const html = new TextDecoder("utf-8", { fatal: true }).decode(bytes);
    const expectedLicense = normalizeWikisourceLicenseId(page.expectedTranscriptionLicenseId);
    if (!html.trim() || receipt?.schemaVersion !== CHECKPOINT_SCHEMA_VERSION ||
        receipt?.datasetId !== "wikimedia-wikisource" ||
        receipt?.datasetVersion !== manifest.datasetVersion ||
        receipt?.baseLanguage !== page.baseLanguage ||
        receipt?.pageId !== page.expectedPageId ||
        receipt?.revisionId !== page.expectedRevisionId ||
        receipt?.transcriptionLicenseId !== expectedLicense ||
        receipt?.htmlByteLength !== bytes.length ||
        receipt?.htmlSha256 !== sha256Hex(bytes)) return null;
    return { html, htmlByteLength: bytes.length, htmlSha256: receipt.htmlSha256 };
  } catch {
    // A partial, malformed, or hash-mismatched cache is never trusted.
    return null;
  }
}

async function writeWikisourceHtmlCheckpoint(directory, manifest, page, html) {
  const { htmlPath, receiptPath } = getRevisionCheckpointPaths(directory, manifest, page);
  const bytes = Buffer.from(html, "utf8");
  invariant(bytes.length > 0 && bytes.length <= MAX_HTML_BYTES,
    "HTML Wikisource vacío o fuera del límite permitido.");
  const receipt = {
    schemaVersion: CHECKPOINT_SCHEMA_VERSION,
    datasetId: "wikimedia-wikisource",
    datasetVersion: manifest.datasetVersion,
    baseLanguage: page.baseLanguage,
    pageId: page.expectedPageId,
    revisionId: page.expectedRevisionId,
    transcriptionLicenseId: normalizeWikisourceLicenseId(page.expectedTranscriptionLicenseId),
    htmlByteLength: bytes.length,
    htmlSha256: sha256Hex(bytes)
  };
  const suffix = ".tmp-" + process.pid;
  const htmlTemp = htmlPath + suffix;
  const receiptTemp = receiptPath + suffix;
  try {
    await writeFile(htmlTemp, bytes, { mode: 0o600 });
    await writeFile(receiptTemp, JSON.stringify(receipt) + "\n", { mode: 0o600 });
    // Commit the receipt last. A crash between renames leaves a cache that
    // fails its hash check and is safely downloaded again on the next attempt.
    await rename(htmlTemp, htmlPath);
    await rename(receiptTemp, receiptPath);
  } finally {
    await Promise.all([
      unlink(htmlTemp).catch(() => {}),
      unlink(receiptTemp).catch(() => {})
    ]);
  }
  return { htmlByteLength: bytes.length, htmlSha256: receipt.htmlSha256 };
}

export function createPinnedSnapshotFetch(snapshotEntries) {
  const snapshots = new Map(snapshotEntries.map(entry => [entry.url, entry]));
  invariant(snapshots.size === snapshotEntries.length, "URLs duplicadas en el snapshot privado.");
  return async inputUrl => {
    const url = String(inputUrl);
    const snapshot = snapshots.get(url);
    invariant(snapshot, "el preparador solicitó una URL fuera del snapshot pinneado: " + url);
    return {
      ok: true,
      status: 200,
      url,
      headers: { get(name) { return name.toLowerCase() === "content-type" ? snapshot.contentType : null; } },
      async text() { return snapshot.body; }
    };
  };
}

export function expectedLanguageCounts(manifest) {
  const counts = {};
  for (const page of manifest.pages) counts[page.baseLanguage] = (counts[page.baseLanguage] || 0) + 1;
  return counts;
}

export async function runWikisourcePinnedPublicSeed({
  manifestPath = DEFAULT_MANIFEST,
  reportPath = DEFAULT_REPORT,
  checkpointDirectory = DEFAULT_CHECKPOINT_DIRECTORY,
  curlImpl = defaultCurl,
  prepareImpl = prepareWikisourceTrainingCorpus,
  catalogLoader = loadArea2SourceCorpusTargetCatalog,
  delayMs = 3_000,
  sleepImpl = ms => new Promise(resolveSleep => setTimeout(resolveSleep, ms)),
  progress = () => {}
} = {}) {
  invariant(typeof curlImpl === "function" && typeof prepareImpl === "function" &&
    typeof sleepImpl === "function" && typeof progress === "function" &&
    Number.isSafeInteger(delayMs) && delayMs >= 0 && delayMs <= 10_000,
    "dependencias de ejecución o delay inválidos.");
  const manifestText = await readFile(manifestPath, "utf8");
  const manifest = validateWikisourceSeedManifest(JSON.parse(manifestText));
  const privateCheckpointRoot = await ensurePrivateDirectory(checkpointDirectory);
  const versionCheckpointDirectory = await ensurePrivateDirectory(
    join(privateCheckpointRoot, manifest.datasetVersion)
  );
  const snapshots = [];
  const metadataSummary = [];

  const emitProgress = event => {
    try { progress(Object.freeze(event)); } catch { /* Progress output must never alter acquisition decisions. */ }
  };
  const failureMetadata = error => ({
    errorName: typeof error?.name === "string" && /^[A-Za-z][A-Za-z0-9]{0,39}$/u.test(error.name)
      ? error.name : "Error",
    errorCode: typeof error?.code === "string" && /^[A-Z0-9_]{1,24}$/u.test(error.code)
      ? error.code : null,
    httpStatus: Number.isSafeInteger(error?.status) && error.status >= 100 && error.status <= 599
      ? error.status : null
  });
  for (const [pageIndex, page] of manifest.pages.entries()) {
    const context = {
      pageIndex: pageIndex + 1, pageCount: manifest.pages.length,
      baseLanguage: page.baseLanguage, expectedPageId: page.expectedPageId,
      expectedRevisionId: page.expectedRevisionId
    };
    const bareUrl = buildWikisourceBareUrl(page);
    emitProgress({ event: "page-started", stage: "metadata", ...context });
    let metadataText, metadata;
    try {
      metadataText = curlImpl(bareUrl, MAX_METADATA_BYTES);
      metadata = validateWikisourcePinnedMetadata(page, metadataText);
    } catch (error) {
      emitProgress({ event: "page-failed", stage: "metadata", ...context, ...failureMetadata(error) });
      throw error;
    }
    snapshots.push({ url: bareUrl, body: metadataText, contentType: "application/json" });
    emitProgress({ event: "metadata-verified", ...context, metadataBytes: Buffer.byteLength(metadataText) });
    if (delayMs > 0) await sleepImpl(delayMs);
    const htmlUrl = buildWikisourceRevisionHtmlUrl(page);
    let html, htmlSource, htmlByteLength;
    try {
      const cached = await readWikisourceHtmlCheckpoint(versionCheckpointDirectory, manifest, page);
      if (cached) {
        html = cached.html;
        htmlByteLength = cached.htmlByteLength;
        htmlSource = "verified-private-checkpoint";
        emitProgress({ event: "revision-html-checkpoint-reused", ...context,
          htmlBytes: htmlByteLength });
      } else {
        html = curlImpl(htmlUrl, MAX_HTML_BYTES);
        invariant(typeof html === "string" && html.length > 0, "HTML vacío para " + page.pageTitle);
        const saved = await writeWikisourceHtmlCheckpoint(
          versionCheckpointDirectory, manifest, page, html
        );
        htmlByteLength = saved.htmlByteLength;
        htmlSource = "fresh-download";
        emitProgress({ event: "revision-html-checkpoint-saved", ...context,
          htmlBytes: htmlByteLength, sha256VerifiedOnWrite: true });
      }
    } catch (error) {
      emitProgress({ event: "page-failed", stage: "revision-html", ...context, ...failureMetadata(error) });
      throw error;
    }
    snapshots.push({ url: htmlUrl, body: html, contentType: "text/html; charset=utf-8" });
    emitProgress({ event: "page-complete", ...context,
      metadataBytes: Buffer.byteLength(metadataText), htmlBytes: htmlByteLength, htmlSource });
    if (delayMs > 0 && page !== manifest.pages.at(-1)) await sleepImpl(delayMs);
    metadataSummary.push({
      baseLanguage: page.baseLanguage,
      pageId: metadata.pageId,
      revisionId: metadata.revisionId,
      revisionTimestamp: metadata.timestamp,
      transcriptionLicenseId: metadata.licenseId,
      metadataBytes: Buffer.byteLength(metadataText),
      htmlBytes: Buffer.byteLength(html)
    });
  }

  const report = await prepareImpl({
    manifestPath,
    datasetVersion: manifest.datasetVersion,
    minCodePoints: 120,
    delayMs: 0,
    maxPages: manifest.pages.length,
    catalog: await catalogLoader(),
    fetchImpl: createPinnedSnapshotFetch(snapshots)
  });

  const expectedByLanguage = expectedLanguageCounts(manifest);
  const expectedLanguageCount = Object.keys(expectedByLanguage).length;
  invariant(report.pagesPrepared === manifest.pages.length, "el número de páginas preparadas no coincide con el manifiesto.");
  invariant(report.languageCount === expectedLanguageCount, "el número de idiomas preparados no coincide con el manifiesto.");
  for (const [language, count] of Object.entries(expectedByLanguage)) {
    invariant(report.byLanguage?.[language] === count, "conteo preparado distinto para el idioma " + language + ".");
  }
  invariant(report.privacy?.sourceTextIncluded === false &&
    report.privacy?.individualDocumentIdsIncluded === false &&
    report.privacy?.individualHashesIncluded === false,
    "el informe agregado viola el límite de privacidad.");

  const absoluteReportPath = resolve(reportPath);
  await mkdir(dirname(absoluteReportPath), { recursive: true, mode: 0o700 });
  await writeFile(absoluteReportPath, JSON.stringify(report, null, 2) + "\n", { mode: 0o600 });
  return {
    report,
    metadataSummary,
    expectedByLanguage,
    privateTextPath: resolve(".private-training-corpus/wikimedia-wikisource", manifest.datasetVersion, "prepared-training.jsonl")
  };
}

function readArg(name) {
  const index = process.argv.indexOf(name);
  return index >= 0 ? process.argv[index + 1] : null;
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const manifestPath = resolve(readArg("--manifest") || DEFAULT_MANIFEST);
  const reportPath = resolve(readArg("--report") || DEFAULT_REPORT);
  const result = await runWikisourcePinnedPublicSeed({
    manifestPath, reportPath,
    progress: event => process.stderr.write("DATA-148 Wikisource progress: " + JSON.stringify(event) + "\n")
  });
  console.log(JSON.stringify({
    status: result.report.status,
    pagesPrepared: result.report.pagesPrepared,
    languageCount: result.report.languageCount,
    byLanguage: result.report.byLanguage,
    licenseCounts: result.report.licenseCounts,
    privateTextPath: result.privateTextPath,
    metadataSummary: result.metadataSummary
  }, null, 2));
}
