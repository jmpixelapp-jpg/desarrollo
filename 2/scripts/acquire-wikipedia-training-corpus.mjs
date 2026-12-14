#!/usr/bin/env node
/**
 * DATA-30: una captura privada train-only de extractos de Wikipedia.
 *
 * Solo usa la API pública MediaWiki, sin claves. Cada fila conserva la URL
 * de la página/historial, ID de página/revisión, licencia declarada por la
 * wiki y hashes. Nunca publica texto ni incorpora datos al corpus propio.
 */
import { createHash } from "node:crypto";
import { chmod, mkdir, writeFile } from "node:fs/promises";
import { dirname, isAbsolute, relative, resolve, sep } from "node:path";
import { tmpdir } from "node:os";
import { fileURLToPath, pathToFileURL } from "node:url";
import { assertArea2ExternalDatasetAllowed } from "./external-training-source-policy.mjs";
import { loadArea2SourceCorpusTargetCatalog } from "./source-corpus-target-catalog.mjs";

const HERE = dirname(fileURLToPath(import.meta.url));
const PROJECT_ROOT = resolve(HERE, "../..");
export const WIKIPEDIA_SOURCE_ID = "wikimedia-wikipedia";
export const MAX_DOCUMENTS_PER_LANGUAGE = 30;
export const MAX_API_BATCH_SIZE = 10;
export const MAX_ATTEMPTS = 4;
export const REQUEST_TIMEOUT_MS = 30_000;
const MIN_CODE_POINTS = 120;
const MAX_CODE_POINTS = 20_000;
const RETRYABLE_HTTP_STATUSES = new Set([429, 500, 502, 503, 504]);

function fail(message) {
  throw new Error("DATA-30 Wikipedia: " + message);
}
function sha256(value) {
  return createHash("sha256").update(value, "utf8").digest("hex");
}
function isCalendarDate(value) {
  if (typeof value !== "string" || !/^\d{4}-\d{2}-\d{2}$/u.test(value)) return false;
  const date = new Date(value + "T00:00:00.000Z");
  return Number.isFinite(date.getTime()) && date.toISOString().slice(0, 10) === value;
}
function isInside(parent, candidate) {
  const relation = relative(resolve(parent), resolve(candidate));
  return relation === "" ||
    (relation !== ".." && !relation.startsWith(".." + sep) && !isAbsolute(relation));
}
function hasLikelyDirectPersonalData(text) {
  return /[\w.+-]+@[\w.-]+\.[A-Za-z]{2,}/u.test(text) ||
    /(?:\+\d{1,3}[\s().-]*)?(?:\d[\s().-]*){9,}/u.test(text);
}
function hasUsableText(text) {
  if (typeof text !== "string" || text !== text.trim() || text.length === 0) return false;
  if (text.includes("\u0000") || text.startsWith("\uFEFF") || hasLikelyDirectPersonalData(text)) return false;
  const points = Array.from(text);
  if (points.length < MIN_CODE_POINTS || points.length > MAX_CODE_POINTS) return false;
  let letters = 0;
  for (const character of points) if (/\p{L}/u.test(character)) letters += 1;
  return letters >= 60 && letters / Math.max(1, points.length) >= 0.25;
}

export function buildWikipediaApiUrl(language, maxDocuments = MAX_API_BATCH_SIZE) {
  if (typeof language !== "string" || !/^[a-z]{2,3}$/u.test(language)) {
    throw new TypeError("Wikipedia language must be an exact base-language code.");
  }
  if (!Number.isSafeInteger(maxDocuments) || maxDocuments < 1 ||
      maxDocuments > MAX_API_BATCH_SIZE) {
    throw new RangeError("Each anonymous MediaWiki API request is capped at 10 pages.");
  }
  const url = new URL("https://" + language + ".wikipedia.org/w/api.php");
  const params = {
    action: "query",
    generator: "random",
    grnnamespace: "0",
    grnlimit: String(maxDocuments),
    prop: "extracts|info|revisions|pageprops",
    explaintext: "1",
    exintro: "1",
    exsentences: "10",
    inprop: "url",
    rvprop: "ids|timestamp|sha1",
    rvlimit: "1",
    format: "json",
    formatversion: "2",
    maxlag: "5"
  };
  for (const [key, value] of Object.entries(params)) url.searchParams.set(key, value);
  return url.href;
}

/** Fetch the per-wiki license declaration separately; MediaWiki rejects mixing meta with generator modules. */
export function buildWikipediaSiteInfoUrl(language) {
  if (typeof language !== "string" || !/^[a-z]{2,3}$/u.test(language)) {
    throw new TypeError("Wikipedia language must be an exact base-language code.");
  }
  const url = new URL("https://" + language + ".wikipedia.org/w/api.php");
  for (const [key, value] of Object.entries({
    action: "query", meta: "siteinfo", siprop: "rightsinfo",
    format: "json", formatversion: "2", maxlag: "5"
  })) url.searchParams.set(key, value);
  return url.href;
}

export function classifyWikipediaSiteLicense(rightsInfo) {
  if (!rightsInfo || typeof rightsInfo !== "object" ||
      typeof rightsInfo.text !== "string" || typeof rightsInfo.url !== "string") {
    return { status: "blocked", reason: "missing-site-rightsinfo" };
  }
  let url;
  try { url = new URL(rightsInfo.url); } catch {
    return { status: "blocked", reason: "invalid-site-license-url" };
  }
  if (url.protocol !== "https:" || url.hostname !== "creativecommons.org" ||
      url.search || url.hash || !/attribution[\s-]*sharealike/iu.test(rightsInfo.text)) {
    return { status: "blocked", reason: "site-license-not-cc-by-sa" };
  }
  const match = url.pathname.match(/^\/licenses\/by-sa\/(3\.0|4\.0)\/?$/u);
  if (!match) return { status: "blocked", reason: "unsupported-cc-by-sa-version" };
  const version = match[1];
  return {
    status: "approved",
    licenseId: "cc-by-sa-" + version,
    license: "CC BY-SA " + version,
    licenseUrl: "https://creativecommons.org/licenses/by-sa/" + version + "/"
  };
}

function resolvePageAttribution(language, page, revisionId) {
  const sourceUrl = new URL(page.fullurl);
  if (sourceUrl.protocol !== "https:" || sourceUrl.hostname !== language + ".wikipedia.org" ||
      !sourceUrl.pathname.startsWith("/wiki/") || sourceUrl.hash) {
    fail("API devolvió una URL de artículo fuera de la wiki esperada.");
  }
  const revisionUrl = new URL(sourceUrl.href);
  revisionUrl.searchParams.set("oldid", String(revisionId));
  const historyUrl = new URL("/w/index.php", sourceUrl.origin);
  historyUrl.searchParams.set("title", page.title);
  historyUrl.searchParams.set("action", "history");
  return {
    sourceUrl: sourceUrl.href,
    revisionUrl: revisionUrl.href,
    attributionUrl: historyUrl.href
  };
}

export function classifyWikipediaPageLanguage(baseLanguage, wikiPageLanguage) {
  if (wikiPageLanguage === baseLanguage) {
    return { accepted: true, mapping: "exact-wiki-language-code" };
  }
  // no.wikipedia.org reports its content language as nb (Bokmål). Keep that
  // distinction in provenance while mapping only the base-language slot "no".
  if (baseLanguage === "no" && wikiPageLanguage === "nb") {
    return { accepted: true, mapping: "no-base-to-nb-wikipedia-content-language" };
  }
  return { accepted: false, mapping: null };
}

export function prepareWikipediaApiPage(language, page, rightsInfo, retrievedAt) {
  const license = classifyWikipediaSiteLicense(rightsInfo);
  if (license.status !== "approved") return { accepted: false, reason: license.reason };
  const languageMatch = classifyWikipediaPageLanguage(language, page?.pagelanguage);
  if (!languageMatch.accepted) return { accepted: false, reason: "page-language-code-mismatch" };
  if (!page) return { accepted: false, reason: "page-metadata-missing" };
  if (page.ns !== 0) return { accepted: false, reason: "non-main-namespace" };
  if (page.missing !== undefined) return { accepted: false, reason: "missing-page" };
  if (page.contentmodel !== "wikitext") return { accepted: false, reason: "non-wikitext-content-model" };
  if (page.redirect === true) return { accepted: false, reason: "redirect-page" };
  if (page.pageprops?.disambiguation !== undefined) return { accepted: false, reason: "disambiguation-page" };
  if (typeof page.pageid !== "number" || !Number.isSafeInteger(page.pageid)) {
    return { accepted: false, reason: "page-id-invalid" };
  }
  if (typeof page.title !== "string" || page.title.length === 0) {
    return { accepted: false, reason: "page-title-invalid" };
  }
  if (typeof page.extract !== "string") return { accepted: false, reason: "page-extract-missing" };
  // Remove only outer whitespace from the MediaWiki extract. Retain a hash of
  // the exact upstream extract and declare the bounded transformation.
  const preparedText = page.extract.trim();
  if (!hasUsableText(preparedText)) return { accepted: false, reason: "page-extract-quality-rejected" };
  if (!Array.isArray(page.revisions) || page.revisions.length !== 1) {
    return { accepted: false, reason: "page-revision-record-missing" };
  }
  const revision = page.revisions[0];
  if (!revision || !Number.isSafeInteger(revision.revid) || revision.revid <= 0 ||
      typeof revision.timestamp !== "string" || !Number.isFinite(Date.parse(revision.timestamp)) ||
      typeof revision.sha1 !== "string" || !/^[a-f0-9]{40}$/iu.test(revision.sha1)) {
    return { accepted: false, reason: "revision-pin-invalid" };
  }
  const links = resolvePageAttribution(language, page, revision.revid);
  const rawExtractSha256 = sha256(page.extract);
  const textSha256 = sha256(preparedText);
  const documentId = "wikipedia-" + language + "-" + page.pageid + "-" + revision.revid;
  const sourceRecordId = sha256([
    WIKIPEDIA_SOURCE_ID, language, page.pageid, revision.revid, textSha256
  ].join("|"));
  return {
    accepted: true,
    record: {
      datasetId: WIKIPEDIA_SOURCE_ID,
      sourceId: WIKIPEDIA_SOURCE_ID,
      datasetVersion: retrievedAt.slice(0, 10),
      license: license.licenseId,
      licenseName: license.license,
      licenseUrl: license.licenseUrl,
      siteRightsText: rightsInfo.text,
      baseLanguage: language,
      languageTag: language,
      languageTagWasExplicit: false,
      sourceWikiLanguageCode: page.pagelanguage,
      sourceLanguageMapping: languageMatch.mapping,
      pageTitle: page.title,
      split: "train",
      textType: "article-introduction",
      documentId,
      sourceRecordId,
      pageId: page.pageid,
      revisionId: revision.revid,
      revisionTimestamp: revision.timestamp,
      sourceRevisionSha1: revision.sha1.toLowerCase(),
      sourceUrl: links.sourceUrl,
      revisionUrl: links.revisionUrl,
      attributionUrl: links.attributionUrl,
      attributionMethod: "wikipedia-page-history-link",
      retrievedAt,
      text: preparedText,
      rawExtractSha256,
      textSha256,
      textTransformations: page.extract === preparedText ? [] : ["trim-boundary-whitespace"],
      sampleLimit: 8
    }
  };
}

function retryAfterMs(response, attempt) {
  const header = response?.headers?.get?.("retry-after");
  if (header) {
    const seconds = Number(header);
    if (Number.isFinite(seconds) && seconds >= 0) return Math.min(60_000, seconds * 1000);
    const date = Date.parse(header);
    if (Number.isFinite(date)) return Math.min(60_000, Math.max(0, date - Date.now()));
  }
  return Math.min(30_000, 2_000 * (2 ** attempt));
}

async function fetchWikipediaPayload(url, { fetchImpl, sleepImpl, maxAttempts }) {
  for (let attempt = 0; attempt < maxAttempts; attempt += 1) {
    let response;
    try {
      response = await fetchImpl(url, {
        headers: {
          accept: "application/json",
          "user-agent": "DATA-30-Wikipedia-Training/1.0 (private train-only corpus acquisition)"
        },
        signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS)
      });
    } catch (error) {
      if (attempt + 1 < maxAttempts) {
        await sleepImpl(Math.min(30_000, 2_000 * (2 ** attempt)));
        continue;
      }
      const errorName = error && typeof error === "object" && typeof error.name === "string"
        ? error.name : "network-error";
      fail("error de red/timeout (" + errorName + ") tras " + (attempt + 1) + " intento(s).");
    }
    if (RETRYABLE_HTTP_STATUSES.has(response.status) && attempt + 1 < maxAttempts) {
      await sleepImpl(retryAfterMs(response, attempt));
      continue;
    }
    if (!response.ok) fail("API HTTP " + response.status + " tras " + (attempt + 1) + " intento(s).");
    let payload;
    try { payload = await response.json(); } catch {
      fail("API devolvió JSON inválido.");
    }
    if (payload?.error?.code === "maxlag" && attempt + 1 < maxAttempts) {
      await sleepImpl(Math.min(30_000, 2_000 * (2 ** attempt)));
      continue;
    }
    if (payload?.error) fail("MediaWiki API: " + String(payload.error.code ?? "error"));
    return payload;
  }
  fail("se agotaron los reintentos de MediaWiki.");
}

function validateCatalog(catalog) {
  const languages = [...(catalog?.packages?.keys?.() ?? [])].sort();
  if (languages.length !== 30 || !Array.isArray(catalog.targets) || catalog.targets.length !== 97) {
    fail("el catálogo de destino debe contener exactamente 30 idiomas base y 97 tags.");
  }
  return languages;
}

export async function acquireWikipediaTrainingCorpus({
  privateRoot = resolve(process.env.DATA30_WIKIPEDIA_PRIVATE_ROOT || joinTmpRoot()),
  reportPath = null,
  datasetVersion = new Date().toISOString().slice(0, 10),
  maxDocumentsPerLanguage = MAX_DOCUMENTS_PER_LANGUAGE,
  delayMs = 2_500,
  maxAttempts = MAX_ATTEMPTS,
  allowPartialLanguages = false,
  fetchImpl = globalThis.fetch,
  sleepImpl = ms => new Promise(resolveSleep => setTimeout(resolveSleep, ms)),
  catalog = null
} = {}) {
  if (typeof allowPartialLanguages !== "boolean") {
    throw new TypeError("allowPartialLanguages must be a boolean.");
  }
  if (typeof fetchImpl !== "function" || typeof sleepImpl !== "function") {
    throw new TypeError("fetchImpl and sleepImpl must be functions.");
  }
  if (!isCalendarDate(datasetVersion) || datasetVersion !== new Date(datasetVersion + "T00:00:00.000Z").toISOString().slice(0, 10)) {
    fail("datasetVersion debe ser una fecha UTC válida.");
  }
  if (!Number.isSafeInteger(delayMs) || delayMs < 0 || delayMs > 10_000 ||
      !Number.isSafeInteger(maxAttempts) || maxAttempts < 1 || maxAttempts > 6) {
    throw new RangeError("delayMs o maxAttempts fuera de rango.");
  }
  if (!Number.isSafeInteger(maxDocumentsPerLanguage) || maxDocumentsPerLanguage < 1 ||
      maxDocumentsPerLanguage > MAX_DOCUMENTS_PER_LANGUAGE) {
    throw new RangeError("maxDocumentsPerLanguage debe estar entre 1 y 30.");
  }
  assertArea2ExternalDatasetAllowed(WIKIPEDIA_SOURCE_ID, "text-import");
  const targetCatalog = catalog ?? await loadArea2SourceCorpusTargetCatalog();
  const languages = validateCatalog(targetCatalog);
  const retrievedAt = new Date().toISOString();
  if (retrievedAt.slice(0, 10) !== datasetVersion) fail("datasetVersion debe coincidir con el día UTC real de adquisición.");
  const accepted = [];
  const rejectedByReason = {};
  const seenPageRevisions = new Set();
  const seenTextHashes = new Set();
  const documentsByLanguage = {};
  const licenseCounts = {};
  const siteLicensesByLanguage = {};
  const siteLicenseStatusesByLanguage = {};
  const siteInfoRequestsByLanguage = {};
  const apiRequestsByLanguage = {};
  let siteInfoRequestCount = 0;
  let apiRequestCount = 0;
  for (const [languageIndex, language] of languages.entries()) {
    const languageRows = [];
    const siteInfoPayload = await fetchWikipediaPayload(buildWikipediaSiteInfoUrl(language), {
      fetchImpl, sleepImpl, maxAttempts
    });
    siteInfoRequestCount += 1;
    siteInfoRequestsByLanguage[language] = 1;
    const rightsInfo = siteInfoPayload?.query?.rightsinfo;
    const siteLicense = classifyWikipediaSiteLicense(rightsInfo);
    if (siteLicense.status !== "approved") {
      siteLicenseStatusesByLanguage[language] = {
        status: "blocked",
        reason: String(siteLicense.reason ?? "unknown")
      };
      rejectedByReason["site-license:" + language + ":" + siteLicense.reason] =
        (rejectedByReason["site-license:" + language + ":" + siteLicense.reason] ?? 0) + 1;
      if (!allowPartialLanguages) {
        fail("la wiki " + language + " no declara una licencia CC BY-SA compatible en siteinfo (" +
          String(siteLicense.reason ?? "unknown") + ").");
      }
      // No page text is requested from a site whose current rights declaration
      // does not prove one of the explicitly allowed CC BY-SA versions.
      if (delayMs > 0 && languageIndex < languages.length - 1) await sleepImpl(delayMs);
      continue;
    }
    siteLicensesByLanguage[language] = siteLicense.licenseId;
    siteLicenseStatusesByLanguage[language] = {
      status: "approved",
      licenseId: siteLicense.licenseId
    };
    if (delayMs > 0) await sleepImpl(delayMs);
    const maxRequestsForLanguage = Math.ceil(maxDocumentsPerLanguage / MAX_API_BATCH_SIZE) + 1;
    for (let requestIndex = 0;
         requestIndex < maxRequestsForLanguage && languageRows.length < maxDocumentsPerLanguage;
         requestIndex += 1) {
      const remaining = maxDocumentsPerLanguage - languageRows.length;
      const requestLimit = Math.min(MAX_API_BATCH_SIZE, remaining);
      const url = buildWikipediaApiUrl(language, requestLimit);
      const payload = await fetchWikipediaPayload(url, { fetchImpl, sleepImpl, maxAttempts });
      apiRequestCount += 1;
      apiRequestsByLanguage[language] = (apiRequestsByLanguage[language] ?? 0) + 1;
      const pages = payload?.query?.pages;
      if (!Array.isArray(pages)) fail("respuesta API sin lista de páginas para " + language + ".");
      for (const page of pages) {
        const result = prepareWikipediaApiPage(language, page, rightsInfo, retrievedAt);
        if (!result.accepted) {
          rejectedByReason[result.reason] = (rejectedByReason[result.reason] ?? 0) + 1;
          continue;
        }
        const row = result.record;
        if (seenPageRevisions.has(row.documentId) || seenTextHashes.has(row.textSha256)) {
          rejectedByReason["duplicate-page-or-text"] = (rejectedByReason["duplicate-page-or-text"] ?? 0) + 1;
          continue;
        }
        seenPageRevisions.add(row.documentId);
        seenTextHashes.add(row.textSha256);
        languageRows.push(row);
        if (languageRows.length >= maxDocumentsPerLanguage) break;
      }
      const moreRequests = requestIndex + 1 < maxRequestsForLanguage &&
        languageRows.length < maxDocumentsPerLanguage;
      const moreLanguages = languageIndex < languages.length - 1;
      if (delayMs > 0 && (moreRequests || moreLanguages)) await sleepImpl(delayMs);
    }
    if (languageRows.length === 0) {
      siteLicenseStatusesByLanguage[language] = {
        status: "no-usable-pages",
        licenseId: siteLicense.licenseId,
        reason: "no-page-introduction-passed-quality-and-language-checks"
      };
      if (!allowPartialLanguages) {
        fail("la wiki " + language + " no entregó ningún extracto apto; motivos agregados: " +
          JSON.stringify(rejectedByReason) + ". No se declara cobertura 30/30.");
      }
      continue;
    }
    accepted.push(...languageRows);
    documentsByLanguage[language] = languageRows.length;
    for (const row of languageRows) licenseCounts[row.license] = (licenseCounts[row.license] ?? 0) + 1;
  }
  const representedLanguages = Object.keys(documentsByLanguage).sort();
  const representedDocumentCount = Object.values(documentsByLanguage).reduce((sum, count) => sum + count, 0);
  if (representedLanguages.length === 0 ||
      (!allowPartialLanguages && representedLanguages.length !== 30) ||
      accepted.length !== representedDocumentCount) {
    fail("la adquisición no conserva idiomas representados ni concilia sus recuentos.");
  }
  const blockedLanguages = Object.fromEntries(Object.entries(siteLicenseStatusesByLanguage)
    .filter(([, status]) => status.status !== "approved")
    .map(([language, status]) => [language, {
      status: status.status,
      reason: status.reason
    }]));
  const root = resolve(privateRoot);
  if (isInside(PROJECT_ROOT, root)) {
    fail("el staging debe estar fuera del repositorio para no publicar el texto de entrenamiento.");
  }
  await mkdir(root, { recursive: true, mode: 0o700 });
  await chmod(root, 0o700);
  const preparedPath = resolve(root, "prepared-training.jsonl");
  const outputReportPath = resolve(reportPath ?? resolve(root, "preparation-report.json"));
  if (isInside(PROJECT_ROOT, preparedPath) || isInside(PROJECT_ROOT, outputReportPath)) {
    fail("los archivos de entrenamiento deben permanecer fuera del repositorio.");
  }
  const jsonl = accepted.map(row => JSON.stringify(row)).join("\n") + "\n";
  await writeFile(preparedPath, jsonl, { encoding: "utf8", mode: 0o600 });
  await chmod(preparedPath, 0o600);
  const report = {
    schemaVersion: "1.0.0",
    datasetId: WIKIPEDIA_SOURCE_ID,
    datasetVersion,
    datasetUrl: "https://www.wikipedia.org/",
    acquisitionMethod: "anonymous-mediawiki-api-random-page-introduction",
    maxDocumentsPerLanguage,
    apiBatchSize: MAX_API_BATCH_SIZE,
    siteInfoRequestCount,
    siteInfoRequestsByLanguage,
    siteLicensesByLanguage,
    apiRequestCount,
    apiRequestsByLanguage,
    pageQueryLanguages: Object.keys(apiRequestsByLanguage).sort(),
    targetBaseLanguageCount: 30,
    allowPartialLanguages,
    representedLanguages,
    languageCount: representedLanguages.length,
    siteLicenseStatusesByLanguage,
    blockedLanguages,
    acceptedDocuments: accepted.length,
    preparedDocuments: accepted.length,
    documentsByLanguage,
    licenseCounts,
    licenseScope: "per-wiki-site-rightsinfo-cc-by-sa-3.0-or-4.0",
    attributionRequired: true,
    attributionMethod: "article-history-url-retained-per-private-record",
    revisionIdsPinned: true,
    sourceRevisionSha1Retained: true,
    textSha256Retained: true,
    trainingOnly: true,
    sourceTextIncludedInReport: false,
    individualPageIdsIncludedInReport: false,
    individualRevisionIdsIncludedInReport: false,
    individualSourceUrlsIncludedInReport: false,
    sourceMetadataRetainedInPrivateRows: true,
    speakerIdentifiersIncluded: false,
    demographicMetadataIncluded: false,
    audioIncluded: false,
    privacy: {
      sourceTextIncluded: false,
      pageIdsIncluded: false,
      revisionIdsIncluded: false,
      perRecordUrlsIncluded: false
    },
    rejectedByReason,
    data30InventoryEffect: "none",
    productRuntimeIntake: false,
    evaluationUse: false
  };
  await mkdir(dirname(outputReportPath), { recursive: true, mode: 0o700 });
  await writeFile(outputReportPath, JSON.stringify(report, null, 2) + "\n", {
    encoding: "utf8", mode: 0o600
  });
  await chmod(outputReportPath, 0o600);
  return { report, preparedPath, reportPath: outputReportPath };
}

function joinTmpRoot() {
  return resolve(tmpdir(), "data30-wikipedia-private");
}

function parseArguments(argv) {
  const args = {};
  for (let index = 0; index < argv.length; index += 1) {
    const token = argv[index];
    if (token === "--help") { args.help = true; continue; }
    const value = argv[index + 1];
    if (!value || value.startsWith("--")) fail("falta valor para " + token + ".");
    if (token === "--private-root") args.privateRoot = resolve(value);
    else if (token === "--report") args.reportPath = resolve(value);
    else if (token === "--dataset-version") args.datasetVersion = value;
    else if (token === "--max-documents-per-language") args.maxDocumentsPerLanguage = Number(value);
    else if (token === "--delay-ms") args.delayMs = Number(value);
    else fail("opción desconocida: " + token + ".");
    index += 1;
  }
  return args;
}

export async function main(argv = process.argv.slice(2)) {
  const args = parseArguments(argv);
  if (args.help) {
    process.stdout.write(
      "DATA-30 Wikipedia — CC BY-SA train-only, no API key\\n" +
      "--private-root PATH [--report PATH] [--max-documents-per-language 30] [--delay-ms 2500]\\n" +
      "Descarga solo extractos de artículos; conserva página/revisión/licencia para atribución.\\n"
    );
    return null;
  }
  const result = await acquireWikipediaTrainingCorpus(args);
  process.stdout.write(JSON.stringify({
    ...result.report,
    privatePreparedPath: result.preparedPath,
    privateReportPath: result.reportPath
  }, null, 2) + "\n");
  return result;
}

if (process.argv[1] && import.meta.url === pathToFileURL(resolve(process.argv[1])).href) {
  main().catch(error => {
    process.stderr.write((error instanceof Error ? error.message : "Error desconocido.") + "\n");
    process.exitCode = 1;
  });
}
