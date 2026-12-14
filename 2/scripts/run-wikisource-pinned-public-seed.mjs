#!/usr/bin/env node
/**
 * DATA-148 pinned multi-page Wikisource acquisition.
 * Downloads only exact approved revisions into the ephemeral runner, validates
 * page/revision/license pins, and publishes an aggregate-only report.
 */

import { readFile, mkdir, writeFile } from "node:fs/promises";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { fetchWikisourceResponse, prepareWikisourceTrainingCorpus } from "./prepare-wikisource-training-corpus.mjs";
import { loadArea2SourceCorpusTargetCatalog } from "./source-corpus-target-catalog.mjs";

const HERE = dirname(fileURLToPath(import.meta.url));
export const DEFAULT_MANIFEST = resolve(HERE, "../data/source-corpus-intake/wikisource-ai-review-manifest-2026-12-08.json");
export const DEFAULT_REPORT = resolve(HERE, "../.private-training-corpus/wikisource-report.json");
const MAX_METADATA_BYTES = 4 * 1024 * 1024;
const MAX_HTML_BYTES = 32 * 1024 * 1024;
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

async function defaultCurl(url, maxBytes, options = {}) {
  const label = url.includes("/bare") ? "metadata" : "HTML";
  const response = await fetchWikisourceResponse(fetch, url, {
    ...options,
    method: "GET",
    headers: {
      accept: label === "metadata" ? "application/json" : "text/html",
      "api-user-agent": "DATA-30-Wikisource-Pinned-Seed/1.0",
      "user-agent": "DATA-30-Wikisource-Pinned-Seed/1.0",
      ...(options.headers ?? {})
    },
    signal: options.signal ?? AbortSignal.timeout(30_000)
  }, label, {
    maxAttempts: 4,
    retryDelayMs: 2_000,
    maxRetryDelayMs: 120_000
  });
  if (response.ok) {
    const contentLength = Number(response.headers?.get?.("content-length"));
    if (Number.isFinite(contentLength) && contentLength > maxBytes) {
      await response.body?.cancel?.();
      throw Object.assign(new Error("Wikisource response exceeds the approved byte limit."), {
        code: "ERR_RESPONSE_TOO_LARGE"
      });
    }
    const body = await response.clone().text();
    if (Buffer.byteLength(body, "utf8") > maxBytes) {
      await response.body?.cancel?.();
      throw Object.assign(new Error("Wikisource response exceeds the approved byte limit."), {
        code: "ERR_RESPONSE_TOO_LARGE"
      });
    }
  }
  return response;
}

function createTextResponse(url, body, contentType) {
  return {
    ok: true,
    status: 200,
    url,
    headers: { get(name) { return name.toLowerCase() === "content-type" ? contentType : null; } },
    async text() { return body; },
    clone() { return createTextResponse(url, body, contentType); }
  };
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
  const metadataSummaryByIndex = new Map();
  const startedPages = new Set();
  let currentRequest = null;

  const emitProgress = event => {
    try { progress(Object.freeze(event)); } catch { /* Progress output must never alter acquisition decisions. */ }
  };
  const failureMetadata = error => ({
    errorName: typeof error?.name === "string" && /^[A-Za-z][A-Za-z0-9]{0,39}$/u.test(error.name)
      ? error.name : "Error",
    errorCode: typeof error?.code === "string" && /^[A-Z0-9_]{1,24}$/u.test(error.code)
      ? error.code : (typeof error?.cause?.code === "string" && /^[A-Z0-9_]{1,24}$/u.test(error.cause.code)
        ? error.cause.code : null),
    httpStatus: Number.isSafeInteger(error?.status) && error.status >= 100 && error.status <= 599
      ? error.status : (Number.isSafeInteger(error?.cause?.status) ? error.cause.status : null)
  });
  const barePages = new Map(manifest.pages.map((page, index) =>
    [buildWikisourceBareUrl(page), { page, index }]));
  const htmlPages = new Map(manifest.pages.map((page, index) =>
    [buildWikisourceRevisionHtmlUrl(page), { page, index }]));

  // Stream each pinned response directly into the preparer. It validates
  // metadata/licensing and commits a private per-page checkpoint before moving
  // on, so a later failure cannot force completed pages to be downloaded again.
  const fetchImpl = async (inputUrl, requestOptions = {}) => {
    const url = String(inputUrl);
    const metadataMatch = barePages.get(url);
    const htmlMatch = htmlPages.get(url);
    const match = metadataMatch ?? htmlMatch;
    invariant(match, "el preparador solicitó una URL fuera del manifiesto pinneado: " + url);
    const { page, index } = match;
    const stage = metadataMatch ? "metadata" : "revision-html";
    const context = {
      pageIndex: index + 1,
      pageCount: manifest.pages.length,
      baseLanguage: page.baseLanguage,
      expectedPageId: page.expectedPageId,
      expectedRevisionId: page.expectedRevisionId
    };
    currentRequest = { stage, context };
    if (stage === "metadata" && !startedPages.has(index)) {
      startedPages.add(index);
      emitProgress({ event: "page-started", stage, ...context });
    }

    const maxBytes = stage === "metadata" ? MAX_METADATA_BYTES : MAX_HTML_BYTES;
    const rawResponse = await curlImpl(url, maxBytes, requestOptions);
    const response = typeof rawResponse === "string"
      ? createTextResponse(url, rawResponse,
        stage === "metadata" ? "application/json" : "text/html; charset=utf-8")
      : rawResponse;
    invariant(response && Number.isSafeInteger(response.status) && typeof response.text === "function",
      "el transporte no devolvió una respuesta HTTP válida.");
    if (!response.ok) return response;

    const responseBody = response.clone
      ? await response.clone().text()
      : await response.text();
    const responseBytes = Buffer.byteLength(responseBody, "utf8");
    invariant(responseBytes <= maxBytes, "la respuesta Wikisource supera el límite de bytes aprobado.");
    if (stage === "metadata") {
      // This summary is not authoritative: the preparer performs the exact
      // page/revision/license checks again before retaining any text.
      try {
        const metadata = validateWikisourcePinnedMetadata(page, responseBody);
        metadataSummaryByIndex.set(index, {
          baseLanguage: page.baseLanguage,
          pageId: metadata.pageId,
          revisionId: metadata.revisionId,
          revisionTimestamp: metadata.timestamp,
          transcriptionLicenseId: metadata.licenseId,
          metadataBytes: responseBytes,
          htmlBytes: null,
          htmlReusedFromPageCheckpoint: null
        });
        emitProgress({ event: "metadata-verified", ...context, metadataBytes: responseBytes });
      } catch {
        // Defer authoritative validation errors to prepareWikisourceTrainingCorpus.
      }
      if (delayMs > 0) await sleepImpl(delayMs);
    } else {
      invariant(responseBody.length > 0, "HTML vacío para " + page.pageTitle);
      const summary = metadataSummaryByIndex.get(index) ?? {
        baseLanguage: page.baseLanguage,
        pageId: page.expectedPageId,
        revisionId: page.expectedRevisionId,
        revisionTimestamp: null,
        transcriptionLicenseId: page.expectedTranscriptionLicenseId,
        metadataBytes: null,
        htmlBytes: null,
        htmlReusedFromPageCheckpoint: false
      };
      summary.htmlBytes = responseBytes;
      summary.htmlReusedFromPageCheckpoint = false;
      metadataSummaryByIndex.set(index, summary);
      emitProgress({ event: "page-complete", ...context,
        metadataBytes: summary.metadataBytes, htmlBytes: responseBytes });
      if (delayMs > 0 && index < manifest.pages.length - 1) await sleepImpl(delayMs);
    }
    return response;
  };

  const expectedByLanguage = expectedLanguageCounts(manifest);
  let report;
  try {
    report = await prepareImpl({
      manifestPath,
      datasetVersion: manifest.datasetVersion,
      minCodePoints: 120,
      delayMs: 0,
      maxPages: manifest.pages.length,
      catalog: await catalogLoader(),
      fetchImpl
    });
  } catch (error) {
    if (currentRequest) {
      emitProgress({
        event: "page-failed",
        stage: currentRequest.stage,
        ...currentRequest.context,
        ...failureMetadata(error)
      });
    }
    throw error;
  }
  const metadataSummary = [...metadataSummaryByIndex.entries()]
    .sort(([left], [right]) => left - right)
    .map(([, item]) => ({
      ...item,
      htmlReusedFromPageCheckpoint: item.htmlBytes === null
        ? report.recovery?.resumedPages > 0
        : false
    }));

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
