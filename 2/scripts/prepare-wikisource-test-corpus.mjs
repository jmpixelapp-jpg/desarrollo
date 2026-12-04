#!/usr/bin/env node
/**
 * DATA-154 — adquisición real de candidatos Wikisource para pruebas técnicas.
 *
 * IMPORTANTE:
 * - Solo uso efímero de pruebas; nunca entrenamiento, DATA-30 o runtime.
 * - Aplica un filtro conservador inicial BR/US, no una certificación jurídica.
 * - No inventa autores, licencias, revisores ni variantes regionales.
 * - Descarga la revisión exacta (pageId/revisionId), calcula SHA-256 y ejecuta
 *   el observador real de Área 2; informes públicos solo agregados.
 */
import { createHash } from "node:crypto";
import { lstat, mkdir, readFile, realpath, writeFile } from "node:fs/promises";
import { dirname, isAbsolute, relative, resolve, sep } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { extractWikisourceText } from "./prepare-wikisource-training-corpus.mjs";
import { loadArea2SourceCorpusTargetCatalog } from "./source-corpus-target-catalog.mjs";
import { observeNarrativeSourceSurface } from "../dist/index.js";

const HERE = dirname(fileURLToPath(import.meta.url));
export const DEFAULT_MANIFEST = resolve(HERE, "../data/external-training-sources/wikisource-test-candidates-30.json");
export const DEFAULT_PRIVATE_ROOT = resolve(HERE, "../.private-training-corpus/wikisource-test-only");
export const MAX_MANIFEST_BYTES = 2 * 1024 * 1024;
export const MAX_RECORDS = 30;
export const MAX_HTML_BYTES = 32 * 1024 * 1024;
const ALLOWED_TRANSCRIPTION_LICENSES = new Map([
  ["/publicdomain/zero/1.0", "cc0-1.0"],
  ["/licenses/by/3.0", "cc-by-3.0"],
  ["/licenses/by/4.0", "cc-by-4.0"],
  ["/licenses/by-sa/3.0", "cc-by-sa-3.0"],
  ["/licenses/by-sa/4.0", "cc-by-sa-4.0"]
]);
const ATTRIBUTION_LICENSES = new Set(["cc-by-3.0", "cc-by-4.0", "cc-by-sa-3.0", "cc-by-sa-4.0"]);

function fail(message) { throw new Error("DATA-154: " + message); }
function isRecord(value) { return typeof value === "object" && value !== null && !Array.isArray(value); }
function safeId(value) { return typeof value === "string" && /^[A-Za-z0-9][A-Za-z0-9._-]{0,127}$/u.test(value); }
function within(root, candidate) {
  const value = relative(root, candidate);
  return value === "" || (value !== ".." && !value.startsWith(".." + sep) && !isAbsolute(value));
}
function sha256(value) { return createHash("sha256").update(value, "utf8").digest("hex"); }
function isHttps(value) {
  try { return new URL(value).protocol === "https:"; } catch { return false; }
}
export function normalizeTranscriptionLicense(value) {
  if (!isRecord(value) || typeof value.url !== "string" || typeof value.title !== "string") return null;
  let url;
  try { url = new URL(value.url, "https://creativecommons.org"); } catch { return null; }
  if (url.protocol !== "https:" || url.hostname !== "creativecommons.org") return null;
  const sourcePath = url.pathname.replace(/\/+$/u, "");
  // MediaWiki/Wikisource may return a localized Creative Commons deed URL,
  // e.g. /licenses/by-sa/4.0/deed.en or /deed.zh. Resolve it to the canonical
  // licence identifier while preserving the exact declared URL for provenance.
  const canonicalPath = sourcePath.replace(
    /\/deed(?:\.[a-z]{2,3}(?:-[a-z0-9]{2,8})*)?$/iu,
    ""
  );
  const id = ALLOWED_TRANSCRIPTION_LICENSES.get(canonicalPath);
  return id ? {
    id,
    url: url.origin + canonicalPath + "/",
    declaredUrl: url.href,
    title: value.title
  } : null;
}
function validateCandidate(item, catalog, index) {
  if (!isRecord(item)) fail("candidate " + index + " is not an object.");
  const tag = item.languageTag;
  if (typeof tag !== "string" || item.baseLanguage !== tag ||
      !catalog.packages.has(tag) ||
      !catalog.packages.get(tag).targetVariantTags.includes(tag)) {
    fail("candidate " + index + " must target one exact base tag; variants are not inferred.");
  }
  if (item.status === "pending-source-verification") {
    if (typeof item.reason !== "string" || !item.reason.trim()) {
      fail("pending language row " + index + " requires a reason.");
    }
    return Object.freeze({ ...item });
  }
  if (item.status !== "candidate") fail("candidate " + index + " has an unknown status.");
  if (typeof item.sourceEdition !== "string" ||
      !/^[a-z][a-z0-9-]{0,24}$/u.test(item.sourceEdition) ||
      item.sourceEdition.split("-")[0] !== item.baseLanguage) {
    fail("candidate " + index + " has a source edition outside its base language.");
  }
  if (typeof item.pageTitle !== "string" || !item.pageTitle.trim() || item.pageTitle.length > 512 ||
      typeof item.title !== "string" || !item.title.trim() ||
      typeof item.author !== "string" || !item.author.trim()) {
    fail("candidate " + index + " is missing its work/page metadata.");
  }
  for (const field of ["authorEvidenceUrl", "workEvidenceUrl"]) {
    if (!isHttps(item[field])) fail("candidate " + index + " lacks HTTPS date/work evidence.");
  }
  for (const field of ["authorDeathYear", "firstPublicationYear", "sourceEditionYear"]) {
    if (!Number.isSafeInteger(item[field]) || item[field] < 1 || item[field] > 2026) {
      fail("candidate " + index + " has invalid " + field + ".");
    }
  }
  return Object.freeze({ ...item });
}

/**
 * The BR/US screen is deliberately conservative for a CI runner in the US:
 * Brazil life+70 requires death before 1956 for a 2026 run; a US pre-1931
 * first publication is a conservative public-domain screen for published
 * works. This does not assess translations, restorations, co-authors, new
 * critical editions, moral rights or every exception; result stays candidate.
 */
export function screenCandidateForTesting(item) {
  const reasons = [];
  if (item.authorDeathYear > 1955) reasons.push("author-death-too-recent-for-BR-life-plus-70-2026");
  if (item.firstPublicationYear > 1930) reasons.push("first-publication-after-conservative-US-1930-cutoff");
  if (item.sourceEditionYear > 1930) reasons.push("source-edition-after-conservative-US-1930-cutoff");
  return Object.freeze({
    eligibleForTestDownload: reasons.length === 0,
    status: reasons.length === 0 ? "candidate-only-pending-rights-review" : "blocked-by-conservative-date-screen",
    reasons
  });
}
function validatePageMetadata(metadata) {
  if (!isRecord(metadata)) throw new Error("page-metadata-not-an-object");
  if (!Number.isSafeInteger(metadata.id) || metadata.id <= 0) throw new Error("page-id-invalid");
  if (typeof metadata.title !== "string" || !metadata.title.trim()) throw new Error("page-title-missing");
  if (!isRecord(metadata.latest)) throw new Error("latest-revision-object-missing");
  if (!Number.isSafeInteger(metadata.latest.id) || metadata.latest.id <= 0) {
    throw new Error("latest-revision-id-invalid");
  }
  if (typeof metadata.latest.timestamp !== "string" ||
      !Number.isFinite(Date.parse(metadata.latest.timestamp))) {
    throw new Error("latest-revision-timestamp-invalid");
  }
  const license = normalizeTranscriptionLicense(metadata.license);
  if (!license) {
    const rawLicense = isRecord(metadata.license) ? metadata.license : null;
    const licenseUrl = rawLicense && typeof rawLicense.url === "string"
      ? rawLicense.url.slice(0, 240) : "missing";
    const licenseTitle = rawLicense && typeof rawLicense.title === "string"
      ? rawLicense.title.slice(0, 120) : "missing";
    const licenseType = metadata.license === null ? "null"
      : Array.isArray(metadata.license) ? "array" : typeof metadata.license;
    throw new Error("transcription-license-not-allowlisted:type=" + licenseType +
      ";url=" + licenseUrl + ";title=" + licenseTitle);
  }
  return {
    pageId: metadata.id,
    revisionId: metadata.latest.id,
    revisionTimestamp: metadata.latest.timestamp,
    canonicalTitle: metadata.title,
    platformLicense: license
  };
}
function apiUrl(edition, title) {
  const encoded = encodeURIComponent(title.replaceAll(" ", "_"));
  return "https://" + edition + ".wikisource.org/w/rest.php/v1/page/" + encoded + "/bare";
}
function revisionHtmlUrl(edition, revisionId) {
  return "https://" + edition + ".wikisource.org/w/rest.php/v1/revision/" +
    encodeURIComponent(String(revisionId)) + "/html";
}
function checkResponse(response, expectedOrigin, label) {
  if (!response || response.ok !== true) {
    const error = new Error(label + "-http-" + String(response?.status ?? "no-response"));
    error.status = response?.status ?? 0;
    throw error;
  }
  if (response.url) {
    let url;
    try { url = new URL(response.url); } catch { throw new Error(label + "-invalid-response-url"); }
    if (url.origin !== expectedOrigin) throw new Error(label + "-cross-origin-redirect");
  }
}
async function readText(response, limit, label) {
  const declared = Number(response.headers?.get?.("content-length"));
  if (Number.isFinite(declared) && declared > limit) throw new Error(label + "-too-large");
  const body = await response.text();
  if (Buffer.byteLength(body, "utf8") > limit) throw new Error(label + "-too-large");
  return body;
}
async function waitMilliseconds(milliseconds) {
  if (milliseconds > 0) await new Promise(resolveDelay => setTimeout(resolveDelay, milliseconds));
}
function getRetryAfterMilliseconds(response, now = Date.now()) {
  const header = response?.headers?.get?.("retry-after");
  if (typeof header !== "string" || !header.trim()) return null;
  const value = header.trim();
  if (/^\d+(?:\.\d+)?$/u.test(value)) {
    return Math.min(60_000, Math.max(0, Math.round(Number(value) * 1_000)));
  }
  const parsed = Date.parse(value);
  return Number.isFinite(parsed) ? Math.min(60_000, Math.max(0, parsed - now)) : null;
}
function isRetryableFetchError(error) {
  if (!error || typeof error !== "object") return false;
  if (error.name === "TimeoutError") return true;
  return error.name === "TypeError" &&
    typeof error.message === "string" &&
    /fetch failed|network|socket|connect|temporarily unavailable/iu.test(error.message);
}

export async function fetchWikisourceWithRetry(fetchImpl, url, options, {
  requestDelayMs = 2_000,
  maxRetries = 3,
  timeoutMs = 30_000,
  state = { lastRequestStartedAt: null },
  clock = Date.now,
  wait = waitMilliseconds
} = {}) {
  if (typeof fetchImpl !== "function") throw new TypeError("fetchImpl must be a function.");
  if (!Number.isSafeInteger(requestDelayMs) || requestDelayMs < 0 || requestDelayMs > 60_000) {
    throw new RangeError("requestDelayMs must be an integer between 0 and 60000.");
  }
  if (!Number.isSafeInteger(maxRetries) || maxRetries < 0 || maxRetries > 5) {
    throw new RangeError("maxRetries must be an integer between 0 and 5.");
  }
  if (!Number.isSafeInteger(timeoutMs) || timeoutMs < 1_000 || timeoutMs > 120_000) {
    throw new RangeError("timeoutMs must be an integer between 1000 and 120000.");
  }
  if (!isRecord(state) || !Object.hasOwn(state, "lastRequestStartedAt")) {
    throw new TypeError("state must be a mutable request-pacing record.");
  }
  for (let attempt = 0; attempt <= maxRetries; attempt += 1) {
    if (state.lastRequestStartedAt !== null) {
      await wait(Math.max(0, requestDelayMs - (clock() - state.lastRequestStartedAt)));
    }
    state.lastRequestStartedAt = clock();
    let response;
    try {
      const requestOptions = {
        ...(isRecord(options) ? options : {}),
        signal: isRecord(options) && options.signal
          ? options.signal
          : AbortSignal.timeout(timeoutMs)
      };
      response = await fetchImpl(url, requestOptions);
    } catch (error) {
      if (attempt === maxRetries || !isRetryableFetchError(error)) throw error;
      const backoff = Math.min(30_000, 1_000 * (2 ** attempt));
      await wait(backoff);
      continue;
    }
    if (![429, 503].includes(response?.status) || attempt === maxRetries) return response;
    const retryAfter = getRetryAfterMilliseconds(response, clock());
    const backoff = Math.min(30_000, 2_000 * (2 ** attempt));
    await wait(retryAfter ?? backoff);
  }
  throw new Error("wikisource-request-retry-loop-exhausted");
}
function safeReason(error) {
  if (!(error instanceof Error)) return "unknown-error";
  const location = typeof error.stack === "string"
    ? error.stack.split("\n")[1]?.trim().replace(/^at\s+/u, "") ?? "unknown-location"
    : "unknown-location";
  return (error.name + ":" + error.message + "@" + location)
    .replace(/[^a-zA-Z0-9_./:-]/gu, "-").slice(0, 180);
}
async function readManifest(path, catalog) {
  const info = await lstat(path);
  if (info.isSymbolicLink() || !info.isFile() || info.size <= 0 || info.size > MAX_MANIFEST_BYTES) {
    fail("manifest must be a regular JSON file no larger than 2 MiB.");
  }
  let manifest;
  try { manifest = JSON.parse(new TextDecoder("utf-8", { fatal: true }).decode(await readFile(path))); }
  catch { fail("manifest must be valid UTF-8 JSON."); }
  if (!isRecord(manifest) || manifest.schemaVersion !== "1.0.0" ||
      manifest.datasetId !== "wikimedia-wikisource-test-only" ||
      manifest.purpose !== "test-only-not-training-not-data30" ||
      !Array.isArray(manifest.candidates) || manifest.candidates.length !== MAX_RECORDS) {
    fail("manifest must declare the 30-language test-only contract.");
  }
  const candidates = manifest.candidates.map((item, index) => validateCandidate(item, catalog, index + 1));
  const tags = candidates.map(item => item.languageTag);
  if (new Set(tags).size !== 30 || catalog.targets.filter(x => x.baseLanguage === x.languageTag).some(x => !tags.includes(x.languageTag))) {
    fail("manifest must contain exactly one candidate row for each of the 30 base languages.");
  }
  return candidates;
}
function summarizeObservation(snapshot, observation) {
  return {
    language: snapshot.language,
    sourceStatus: observation.status,
    processedCodePoints: observation.counts.codePoints,
    graphemes: observation.graphemeSegmentation.graphemeCount,
    textUnitsStatus: observation.textUnits.status,
    textUnitCount: observation.textUnits.counts.units,
    unresolvedRunCount: observation.textUnits.counts.unresolvedRuns,
    scriptMismatchCandidate: observation.languageFit.status
  };
}
async function ensurePrivateDirectory(path) {
  const absolute = resolve(path);
  const info = await lstat(absolute).catch(error => error?.code === "ENOENT" ? null : Promise.reject(error));
  if (info?.isSymbolicLink() || (info && !info.isDirectory())) fail("private output root must be a real directory.");
  if (!info) await mkdir(absolute, { recursive: true, mode: 0o700 });
  const root = await realpath(absolute);
  return root;
}

export async function prepareWikisourceTestCorpus({
  manifestPath = DEFAULT_MANIFEST,
  datasetVersion = "2026-12-04",
  outputRoot = DEFAULT_PRIVATE_ROOT,
  catalog,
  fetchImpl = globalThis.fetch,
  minCodePoints = 120,
  delayMs = 250,
  requestDelayMs = 2_000,
  maxRetries = 3
} = {}) {
  if (!catalog || !Array.isArray(catalog.targets) || !(catalog.packages instanceof Map)) {
    throw new TypeError("The live 30/97 target catalog is required.");
  }
  if (typeof fetchImpl !== "function") throw new TypeError("fetchImpl must be a function.");
  if (!safeId(datasetVersion)) throw new TypeError("datasetVersion must be a safe identifier.");
  if (!Number.isSafeInteger(minCodePoints) || minCodePoints < 1 ||
      !Number.isSafeInteger(delayMs) || delayMs < 0 || delayMs > 60_000 ||
      !Number.isSafeInteger(requestDelayMs) || requestDelayMs < 0 || requestDelayMs > 60_000 ||
      !Number.isSafeInteger(maxRetries) || maxRetries < 0 || maxRetries > 5) {
    throw new RangeError("Invalid download limits or request pacing.");
  }

  const candidates = await readManifest(manifestPath, catalog);
  const accepted = [];
  const outcomes = [];
  const requestPacingState = { lastRequestStartedAt: null };
  for (let index = 0; index < candidates.length; index += 1) {
    const item = candidates[index];
    if (item.status === "pending-source-verification") {
      outcomes.push({
        language: item.baseLanguage, languageTag: item.languageTag,
        status: "awaiting-source-and-rights-evidence", reason: item.reason
      });
      continue;
    }
    const screen = screenCandidateForTesting(item);
    if (!screen.eligibleForTestDownload) {
      outcomes.push({
        language: item.baseLanguage, languageTag: item.languageTag,
        status: screen.status, reasons: screen.reasons
      });
      continue;
    }
    const host = item.sourceEdition + ".wikisource.org";
    const origin = "https://" + host;
    try {
      const metadataResponse = await fetchWikisourceWithRetry(
        fetchImpl,
        apiUrl(item.sourceEdition, item.pageTitle),
        {
          method: "GET", redirect: "error",
          headers: {
            accept: "application/json",
            "user-agent": "MotorLiterario-DATA-154/1.0 (test-only acquisition)"
          },
        },
        { requestDelayMs, maxRetries, timeoutMs: 30_000, state: requestPacingState }
      );
      checkResponse(metadataResponse, origin, "metadata");
      const metadataText = await readText(metadataResponse, 1024 * 1024, "metadata");
      const metadata = validatePageMetadata(JSON.parse(metadataText));
      const htmlResponse = await fetchWikisourceWithRetry(
        fetchImpl,
        revisionHtmlUrl(item.sourceEdition, metadata.revisionId),
        {
          method: "GET", redirect: "error",
          headers: {
            accept: "text/html",
            "user-agent": "MotorLiterario-DATA-154/1.0 (test-only acquisition)"
          },
        },
        { requestDelayMs, maxRetries, timeoutMs: 30_000, state: requestPacingState }
      );
      checkResponse(htmlResponse, origin, "revision-html");
      const contentType = htmlResponse.headers?.get?.("content-type") ?? "";
      if (!/^text\/html(?:\s*;|$)|^application\/xhtml\+xml(?:\s*;|$)/iu.test(contentType)) {
        throw new Error("revision-html-wrong-content-type");
      }
      const html = await readText(htmlResponse, MAX_HTML_BYTES, "revision-html");
      const text = extractWikisourceText(html);
      const codePointCount = Array.from(text).length;
      if (codePointCount < minCodePoints) throw new Error("extracted-text-below-minimum");
      const snapshot = {
        projectId: "motor-literario-external-test",
        documentId: "wikisource-test-" + item.baseLanguage + "-" + metadata.pageId + "-" + metadata.revisionId,
        revision: 1,
        language: item.baseLanguage,
        title: item.title,
        text,
        sourceFormat: "html"
      };
      const observation = observeNarrativeSourceSurface(snapshot, { maxCodePoints: 200_000 });
      const attributionRequired = ATTRIBUTION_LICENSES.has(metadata.platformLicense.id);
      accepted.push({
        schemaVersion: "1.0.0",
        datasetId: "wikimedia-wikisource-test-only",
        datasetVersion,
        purpose: "test-only-not-training-not-data30",
        candidateStatus: "candidate-only-pending-independent-rights-review",
        baseLanguage: item.baseLanguage,
        languageTag: item.languageTag,
        languageTagWasExplicit: true,
        textType: "literary-test-sample",
        title: item.title,
        creator: item.author,
        sourceUrl: "https://" + host + "/wiki/" + encodeURIComponent(item.pageTitle.replaceAll(" ", "_")),
        sourceEdition: item.sourceEdition,
        sourceDateModified: metadata.revisionTimestamp,
        pageId: metadata.pageId,
        revisionId: metadata.revisionId,
        transcriptionLicense: metadata.platformLicense.id,
        transcriptionLicenseUrl: metadata.platformLicense.url,
        transcriptionLicenseDeclaredUrl: metadata.platformLicense.declaredUrl,
        transcriptionLicenseTitle: metadata.platformLicense.title,
        attributionRequired,
        attribution: attributionRequired ? {
          creator: item.author, title: item.title,
          sourceUrl: "https://" + host + "/wiki/" + encodeURIComponent(item.pageTitle.replaceAll(" ", "_")),
          license: metadata.platformLicense.id
        } : null,
        authorDeathYear: item.authorDeathYear,
        firstPublicationYear: item.firstPublicationYear,
        sourceEditionYear: item.sourceEditionYear,
        authorEvidenceUrl: item.authorEvidenceUrl,
        workEvidenceUrl: item.workEvidenceUrl,
        rightsScreen: {
          jurisdictionChecks: ["BR-life-plus-70", "US-pre-1931-publication"],
          result: "conservative-date-screen-only-not-legal-certification",
          humanReview: "pending"
        },
        textSha256: sha256(text),
        codePointCount,
        observationSummary: summarizeObservation(snapshot, observation),
        text
      });
      outcomes.push({
        language: item.baseLanguage, languageTag: item.languageTag,
        status: "prepared-test-candidate", codePointCount,
        transcriptionLicense: metadata.platformLicense.id,
        sourcePageIdCaptured: true, exactRevisionCaptured: true,
        acquisition: "downloaded-and-observed"
      });
    } catch (error) {
      outcomes.push({
        language: item.baseLanguage, languageTag: item.languageTag,
        status: "not-prepared", reason: safeReason(error)
      });
    }
    if (delayMs > 0 && index < candidates.length - 1) {
      await waitMilliseconds(delayMs);
    }
  }

  if (accepted.length === 0) {
    const diagnostics = outcomes.map(item => item.language + ":" + item.status + (item.reason ? ":" + item.reason : "")).join("; ");
    fail("zero real pages were acquired; refusing a false-success report. Candidate diagnostics: " + diagnostics);
  }
  const root = await ensurePrivateDirectory(outputRoot);
  const versionDirectory = resolve(root, datasetVersion);
  if (!within(root, versionDirectory)) fail("private output escaped its root.");
  const dirInfo = await lstat(versionDirectory).catch(error => error?.code === "ENOENT" ? null : Promise.reject(error));
  if (dirInfo?.isSymbolicLink() || (dirInfo && !dirInfo.isDirectory())) fail("private dataset directory is unsafe.");
  if (!dirInfo) await mkdir(versionDirectory, { mode: 0o700 });
  const outputFile = resolve(versionDirectory, "prepared-test-corpus.jsonl");
  const payload = accepted.map(row => JSON.stringify(row)).join("\n") + "\n";
  await writeFile(outputFile, payload, { encoding: "utf8", flag: "wx", mode: 0o600 });

  const byLanguage = Object.fromEntries([...catalog.packages.keys()].map(language => [language, 0]));
  const byTargetTag = Object.fromEntries(catalog.targets.map(target => [target.languageTag, 0]));
  for (const row of accepted) {
    byLanguage[row.baseLanguage] += 1;
    byTargetTag[row.languageTag] += 1;
  }
  const representedLanguages = Object.keys(byLanguage).filter(language => byLanguage[language] > 0);
  const representedTags = Object.keys(byTargetTag).filter(tag => byTargetTag[tag] > 0);
  const report = {
    schemaVersion: "1.0.0",
    datasetId: "wikimedia-wikisource-test-only",
    datasetVersion,
    status: "completed-with-real-test-candidates-pending-rights-review",
    purpose: "test-only-not-training-not-data30",
    targetBaseLanguages: 30,
    targetBaseTags: 30,
    targetVariantTags: catalog.targets.length,
    acquiredDocuments: accepted.length,
    representedBaseLanguages: representedLanguages.length,
    missingBaseLanguages: Object.keys(byLanguage).filter(language => byLanguage[language] === 0),
    representedBaseTags: representedTags.length,
    missingBaseTags: Object.keys(byTargetTag).filter(tag => byTargetTag[tag] === 0),
    byLanguage,
    byTargetTag,
    outcomes,
    quality: {
      sourceTextProcessedByRealObserver: true,
      successfulObserverDocuments: accepted.filter(row => row.observationSummary.sourceStatus === "complete").length,
      partialObserverDocuments: accepted.filter(row => row.observationSummary.sourceStatus === "partial").length,
      totalCodePoints: accepted.reduce((sum, row) => sum + row.codePointCount, 0)
    },
    privacy: {
      rawTextInReport: false, individualDocumentIdsInReport: false,
      perDocumentHashesInReport: false, publicCorpusArtifact: false
    },
    licensing: {
      conservativeDateScreenApplied: true,
      transcriptionLicenseCheckedAgainstAllowlist: true,
      attributionPreservedWhenRequired: true,
      rightsCertified: false,
      humanRightsReview: "pending"
    },
    separation: {
      data30InventoryEffect: "none", gData30Effect: "none",
      gExtract30Effect: "none", productRuntimeEffect: "none",
      externalTrainingCoverageEffect: "none", comprehension30Enabled: false
    },
    privateOutput: "prepared-test-corpus.jsonl"
  };
  const reportFile = resolve(versionDirectory, "preparation-report.json");
  await writeFile(reportFile, JSON.stringify(report, null, 2) + "\n", {
    encoding: "utf8", flag: "wx", mode: 0o600
  });
  return report;
}

function parseArgs(argv) {
  const values = {};
  for (let i = 0; i < argv.length; i += 1) {
    const arg = argv[i];
    if (arg === "--help") return { help: true };
    const value = argv[i + 1];
    if (!value || value.startsWith("--")) fail("missing value for " + arg + ".");
    if (arg === "--manifest") values.manifestPath = resolve(value);
    else if (arg === "--dataset-version") values.datasetVersion = value;
    else if (arg === "--min-code-points") values.minCodePoints = Number(value);
    else if (arg === "--delay-ms") values.delayMs = Number(value);
    else if (arg === "--request-delay-ms") values.requestDelayMs = Number(value);
    else if (arg === "--max-retries") values.maxRetries = Number(value);
    else fail("unknown option " + arg + ".");
    i += 1;
  }
  if (!values.datasetVersion) values.datasetVersion = "2026-12-04";
  return values;
}
export async function main(argv = process.argv.slice(2)) {
  const args = parseArgs(argv);
  if (args.help) {
    process.stdout.write(
      "DATA-154 — Wikisource real acquisition for isolated tests only\n" +
      "node scripts/prepare-wikisource-test-corpus.mjs --dataset-version 2026-12-04 --request-delay-ms 2000 --max-retries 3\n" +
      "Downloads exact revisions, checks source-page license and runs Area 2 observer.\n" +
      "Uses per-request pacing and Retry-After/exponential backoff for HTTP 429/503.\n" +
      "No training, DATA-30, runtime or gate effect; rights review remains pending.\n"
    );
    return null;
  }
  const catalog = await loadArea2SourceCorpusTargetCatalog();
  const report = await prepareWikisourceTestCorpus({ ...args, catalog });
  process.stdout.write(JSON.stringify({
    status: report.status, acquiredDocuments: report.acquiredDocuments,
    representedBaseLanguages: report.representedBaseLanguages,
    missingBaseLanguages: report.missingBaseLanguages,
    quality: report.quality, licensing: report.licensing,
    separation: report.separation
  }, null, 2) + "\n");
  return report;
}
if (process.argv[1] && import.meta.url === pathToFileURL(resolve(process.argv[1])).href) {
  main().catch(error => {
    process.stderr.write((error instanceof Error ? error.message : "unknown-error") + "\n");
    process.exitCode = 1;
  });
}
