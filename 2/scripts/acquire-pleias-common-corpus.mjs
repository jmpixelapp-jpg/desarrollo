#!/usr/bin/env node
import { assertExternalCorpusOperationDisabled } from "../../1/scripts/external-corpus-policy.mjs";
/** Source-specific, row-license-filtered PleIAs Common Corpus acquisition. */
import { createHash } from "node:crypto";
import { lstat, mkdir, readFile, writeFile } from "node:fs/promises";
import { dirname, resolve, relative, sep, isAbsolute } from "node:path";
import { fileURLToPath } from "node:url";
import { loadArea2SourceCorpusTargetCatalog } from "./source-corpus-target-catalog.mjs";

const HERE = dirname(fileURLToPath(import.meta.url));
export const PRIVATE_ROOT = resolve(HERE, "../.private-training-corpus");
export const PLEIAS_DATASET_ID = "PleIAs/common_corpus";
export const PLEIAS_DATASET_REVISION = "307910e4c5d040d6f318e6edf2a2b97849155771";
export const PLEIAS_DATASET_URL = "https://huggingface.co/datasets/PleIAs/common_corpus";
export const PLEIAS_DATASET_API_URL = "https://huggingface.co/api/datasets/PleIAs/common_corpus";
export const PLEIAS_SPLITS_API_URL = "https://datasets-server.huggingface.co/splits";
export const PLEIAS_ROWS_API_URL = "https://datasets-server.huggingface.co/rows";
export const PLEIAS_EXTRACTOR_VERSION = "0.1.1";
export const MAX_PAGE_SIZE = 100;
export const MAX_PAGES_PER_RUN = 100;
export const MAX_RESPONSE_BYTES = 64 * 1024 * 1024;
export const MAX_DOCUMENT_BYTES = 2 * 1024 * 1024;
export const MIN_DOCUMENT_CODE_POINTS = 1000;
const USER_AGENT = "MotorLiterario-DATA-183/0.1.1 (source-specific licensed corpus intake)";
const TARGET_OPEN_TYPE = "Open Culture";

function fail(message) {
  throw new Error("DATA-183 PleIAs Common Corpus: " + message);
}

function sha256(value) {
  return createHash("sha256").update(value).digest("hex");
}

function isWithin(root, candidate) {
  const path = relative(root, candidate);
  return path === "" || (path !== ".." && !path.startsWith(".." + sep) && !isAbsolute(path));
}

function safeId(value, label) {
  if (typeof value !== "string" || !/^[a-z0-9][a-z0-9._-]{0,100}$/iu.test(value)) {
    throw new TypeError(label + " debe ser un identificador seguro.");
  }
  return value;
}

function validHttpsUrl(value) {
  if (typeof value !== "string" || !value.trim() || value.trim() !== value) return null;
  let parsed;
  try { parsed = new URL(value); } catch { return null; }
  if (parsed.protocol !== "https:" || !parsed.hostname || parsed.username || parsed.password) return null;
  return parsed.href;
}

const LANGUAGE_ALIASES = Object.freeze({
  eng: "en", english: "en",
  zho: "zh", chi: "zh", chinese: "zh", cmn: "zh",
  spa: "es", spanish: "es",
  fra: "fr", fre: "fr", french: "fr",
  deu: "de", ger: "de", german: "de",
  rus: "ru", russian: "ru",
  jpn: "ja", japanese: "ja",
  por: "pt", portuguese: "pt",
  ita: "it", italian: "it",
  ara: "ar", arabic: "ar",
  kor: "ko", korean: "ko",
  nld: "nl", dut: "nl", dutch: "nl",
  hin: "hi", hindi: "hi",
  ben: "bn", bengali: "bn",
  urd: "ur", urdu: "ur",
  tur: "tr", turkish: "tr",
  pol: "pl", polish: "pl",
  swe: "sv", swedish: "sv",
  fas: "fa", per: "fa", persian: "fa",
  ind: "id", indonesian: "id",
  vie: "vi", vietnamese: "vi",
  ell: "el", gre: "el", greek: "el",
  heb: "he", hebrew: "he",
  ukr: "uk", ukrainian: "uk",
  ron: "ro", rum: "ro", romanian: "ro",
  ces: "cs", cze: "cs", czech: "cs",
  tha: "th", thai: "th",
  dan: "da", danish: "da",
  nor: "no", nob: "no", nno: "no", nb: "no", nn: "no",
  tam: "ta", tamil: "ta"
});

export function mapPleiasLanguage(value, catalog) {
  if (typeof value !== "string" || value.trim() !== value || !value) return null;
  const raw = value.replaceAll("_", "-");
  const exact = catalog.targets.find(item => item.languageTag.toLowerCase() === raw.toLowerCase());
  if (exact) {
    return {
      baseLanguage: exact.baseLanguage,
      languageTag: exact.languageTag,
      languageTagWasExact: true
    };
  }

  // A base-language alias can map only to its declared base tag. It never
  // upgrades a document to a regional tag such as en-US or pt-BR.
  const alias = LANGUAGE_ALIASES[raw.toLowerCase()];
  const base = alias ?? (catalog.packages.has(raw.toLowerCase()) ? raw.toLowerCase() : null);
  if (!base || !catalog.packages.has(base)) return null;
  const baseTarget = catalog.targets.find(item => item.baseLanguage === base && item.languageTag === base);
  if (!baseTarget) return null;
  return {
    baseLanguage: base,
    languageTag: base,
    languageTagWasExact: raw.toLowerCase() === base
  };
}

export function classifyPleiasLicense(value, { allowAttribution = false } = {}) {
  if (typeof value !== "string" || value.trim() !== value || !value) {
    return { accepted: false, licenseId: "unknown", attributionRequired: false, reason: "missing-document-license" };
  }
  const normalized = value.toLowerCase().replaceAll("_", "-").replace(/\s+/gu, " ").trim();
  if (["public domain", "public-domain", "public domain work"].includes(normalized)) {
    return { accepted: true, licenseId: "public-domain", attributionRequired: false, reason: "provider-declared-public-domain" };
  }
  if (["public domain (us)", "us federal public domain", "u.s. federal public domain",
       "public domain in the united states"].includes(normalized)) {
    return { accepted: false, licenseId: "public-domain-us-only", attributionRequired: false, reason: "jurisdiction-limited-public-domain-excluded" };
  }
  if (["cc0", "cc0 1.0", "cc0-1.0", "creative commons zero",
       "https://creativecommons.org/publicdomain/zero/1.0/"].includes(normalized)) {
    return { accepted: true, licenseId: "cc0-1.0", attributionRequired: false, reason: "cc0" };
  }
  if (["cc by 4.0", "cc-by-4.0", "cc by 4.0 international",
       "https://creativecommons.org/licenses/by/4.0/"].includes(normalized)) {
    return {
      accepted: allowAttribution,
      licenseId: "cc-by-4.0",
      attributionRequired: true,
      reason: allowAttribution ? "attribution-required" : "explicit-attribution-approval-required"
    };
  }
  if (["odc-by-1.0", "odc by 1.0", "open data commons attribution license 1.0",
       "https://opendatacommons.org/licenses/by/1-0/"].includes(normalized)) {
    return {
      accepted: allowAttribution,
      licenseId: "odc-by-1.0",
      attributionRequired: true,
      reason: allowAttribution ? "attribution-required" : "explicit-attribution-approval-required"
    };
  }
  return { accepted: false, licenseId: "unapproved", attributionRequired: false, reason: "license-outside-pleias-allowlist" };
}

const likelyDirectPersonalData = text =>
  /[\w.+-]+@[\w.-]+\.[A-Za-z]{2,}/u.test(text) ||
  /(?:\+\d{1,3}[\s().-]*)?(?:\d[\s().-]*){9,}/u.test(text);

function requiredText(value, label, maxLength = 8192) {
  if (typeof value !== "string" || !value.trim() || value.length > maxLength ||
      /[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f]/u.test(value)) {
    throw new TypeError(label + " no es texto válido.");
  }
  return value;
}

export function preparePleiasRows(rows, {
  catalog,
  datasetVersion,
  allowAttribution = false,
  minDocumentCodePoints = MIN_DOCUMENT_CODE_POINTS,
  maxDocumentBytes = MAX_DOCUMENT_BYTES
} = {}) {
  safeId(datasetVersion, "datasetVersion");
  if (!catalog || !Array.isArray(catalog.targets) || !(catalog.packages instanceof Map)) {
    throw new TypeError("El catálogo de objetivos 30/97 de Área 2 es obligatorio.");
  }
  if (!Array.isArray(rows)) throw new TypeError("La respuesta de PleIAs debe incluir rows.");
  if (!Number.isSafeInteger(minDocumentCodePoints) || minDocumentCodePoints < 1 ||
      !Number.isSafeInteger(maxDocumentBytes) || maxDocumentBytes < 1) {
    throw new RangeError("Los límites de documento deben ser enteros positivos.");
  }

  const accepted = [];
  const rejectedByReason = Object.create(null);
  const duplicateIds = new Set();
  const duplicateTexts = new Set();
  const sourceIds = new Set();

  function reject(reason) {
    rejectedByReason[reason] = (rejectedByReason[reason] ?? 0) + 1;
  }

  for (let index = 0; index < rows.length; index += 1) {
    const wrapper = rows[index];
    const row = wrapper && typeof wrapper === "object" && wrapper.row &&
      typeof wrapper.row === "object" ? wrapper.row : wrapper;
    if (!row || typeof row !== "object" || Array.isArray(row)) {
      reject("invalid-row");
      continue;
    }

    const rawOpenType = row.open_type ?? row["open type"];
    const openType = typeof rawOpenType === "string" ? rawOpenType.trim() : "";
    if (openType !== TARGET_OPEN_TYPE) {
      reject("outside-openculture-open-type");
      continue;
    }
    const collection = typeof row.collection === "string" ? row.collection.trim() : "";
    if (!collection) {
      reject("missing-subcollection-name");
      continue;
    }

    const licenseText = typeof row.license === "string" ? row.license : "";
    const license = classifyPleiasLicense(licenseText, { allowAttribution });
    if (!license.accepted) {
      reject(license.reason);
      continue;
    }

    const language = typeof row.language === "string" ? row.language : "";
    const mappedLanguage = mapPleiasLanguage(language, catalog);
    if (!mappedLanguage) {
      reject("language-outside-exact-30-97-targets");
      continue;
    }

    const identifier = typeof row.identifier === "string" ? row.identifier.trim() : "";
    if (!identifier || identifier.length > 4096) {
      reject("missing-source-record-identifier");
      continue;
    }

    const sourceUrlValue = row.source_url ?? row.sourceUrl ?? row.url ??
      (validHttpsUrl(identifier) ? identifier : null);
    const sourceUrl = validHttpsUrl(sourceUrlValue);
    if (!sourceUrl) {
      reject("missing-or-invalid-original-source-url");
      continue;
    }

    const text = typeof row.text === "string" ? row.text.trim() : "";
    const codePoints = Array.from(text).length;
    if (codePoints < minDocumentCodePoints) {
      reject("document-empty-or-too-short");
      continue;
    }
    if (Buffer.byteLength(text, "utf8") > maxDocumentBytes) {
      reject("document-over-size-limit");
      continue;
    }
    if (likelyDirectPersonalData(text)) {
      reject("possible-direct-personal-data");
      continue;
    }

    const rawTitle = typeof row.title === "string" ? row.title.trim() : "";
    const creator = typeof row.creator === "string" ? row.creator.trim() : "";
    if (license.attributionRequired && (!rawTitle || !creator)) {
      reject("attribution-title-or-creator-missing");
      continue;
    }

    const rowIndex = Number.isSafeInteger(wrapper?.row_idx) && wrapper.row_idx >= 0
      ? wrapper.row_idx : index;
    const identifierHash = sha256(identifier);
    const sourceRecordId = "pleias-row-" + rowIndex + "-" + identifierHash.slice(0, 16);
    if (sourceIds.has(sourceRecordId)) {
      reject("duplicate-source-record-identifier");
      continue;
    }
    sourceIds.add(sourceRecordId);

    const textHash = sha256(text);
    const duplicateKey = mappedLanguage.languageTag + ":" + textHash;
    if (duplicateTexts.has(duplicateKey)) {
      reject("duplicate-text-in-language-tag");
      continue;
    }
    duplicateTexts.add(duplicateKey);
    duplicateIds.add(identifierHash);

    const title = rawTitle || "Untitled resource " + sourceRecordId;
    const wordCount = Number.isSafeInteger(row.word_count) && row.word_count >= 0
      ? row.word_count : null;
    const tokenCount = Number.isSafeInteger(row.token_count) && row.token_count >= 0
      ? row.token_count : null;

    accepted.push({
      schemaVersion: "1.0.0",
      datasetId: "pleias-common-corpus",
      datasetVersion,
      datasetRevision: PLEIAS_DATASET_REVISION,
      documentId: "pleias-common-corpus-" + datasetVersion + "-" + sourceRecordId,
      sourceRecordId,
      sourceRecordIdentifier: identifier,
      sourceUrl,
      datasetUrl: PLEIAS_DATASET_URL,
      collection,
      openType,
      date: typeof row.date === "string" ? row.date : "",
      title,
      creator,
      language,
      baseLanguage: mappedLanguage.baseLanguage,
      languageTag: mappedLanguage.languageTag,
      languageTagWasExact: mappedLanguage.languageTagWasExact,
      licenseText,
      license: license.licenseId,
      attributionRequired: license.attributionRequired,
      attribution: license.attributionRequired ? {
        creator, title, sourceUrl, license: license.licenseId
      } : null,
      wordCount,
      tokenCount,
      textCodePoints: codePoints,
      textSha256: textHash,
      speakerMetadataIncluded: false,
      audioIncluded: false,
      demographicMetadataIncluded: false,
      text
    });
  }

  const byBaseLanguage = Object.create(null);
  const byLanguageTag = Object.create(null);
  const byLicense = Object.create(null);
  const byCollection = Object.create(null);
  const byOpenType = Object.create(null);
  for (const record of accepted) {
    byBaseLanguage[record.baseLanguage] = (byBaseLanguage[record.baseLanguage] ?? 0) + 1;
    byLanguageTag[record.languageTag] = (byLanguageTag[record.languageTag] ?? 0) + 1;
    byLicense[record.license] = (byLicense[record.license] ?? 0) + 1;
    byCollection[record.collection] = (byCollection[record.collection] ?? 0) + 1;
    byOpenType[record.openType] = (byOpenType[record.openType] ?? 0) + 1;
  }

  const expectedTags = catalog.targets.map(item => item.languageTag).sort();
  const foundTags = Object.keys(byLanguageTag).sort();
  const foundSet = new Set(foundTags);
  return {
    accepted,
    report: {
      schemaVersion: "1.0.0",
      reportId: "AREA2-DATA183-PLEIAS-ROW-LICENSE-INTAKE",
      extractorVersion: PLEIAS_EXTRACTOR_VERSION,
      datasetId: "pleias-common-corpus",
      datasetUrl: PLEIAS_DATASET_URL,
      datasetRevision: PLEIAS_DATASET_REVISION,
      datasetVersion,
      targetOpenType: TARGET_OPEN_TYPE,
      acceptedDocuments: accepted.length,
      rejectedDocuments: Object.values(rejectedByReason).reduce((sum, count) => sum + count, 0),
      rejectedByReason,
      duplicateTexts: rejectedByReason["duplicate-text-in-language-tag"] ?? 0,
      languageCount: Object.keys(byBaseLanguage).length,
      languages: byBaseLanguage,
      languageTags: byLanguageTag,
      targetLanguageTagCount: expectedTags.length,
      representedTargetLanguageTagCount: foundTags.length,
      missingTargetLanguageTags: expectedTags.filter(tag => !foundSet.has(tag)),
      licenses: byLicense,
      attributionRequiredDocuments: accepted.filter(item => item.attributionRequired).length,
      openTypes: byOpenType,
      collections: byCollection,
      inputRecordCount: rows.length,
      sourceTextIncludedInReport: false,
      sourceIdentifiersIncludedInReport: false,
      sourceUrlsIncludedInReport: false,
      sourceDocumentHashesIncludedInReport: false,
      audioIncluded: false,
      speakerIdentifiersIncluded: false,
      demographicMetadataIncluded: false,
      trainingOnly: true,
      data30InventoryEffect: "none",
      productRuntimeIntake: false,
      comprehension30Effect: "none",
      coverageStatus: "incomplete"
    }
  };
}

async function readResponseJson(response, requestedUrl, allowedHost, maxBytes = MAX_RESPONSE_BYTES) {
  if (!response) fail("no se recibió respuesta de " + allowedHost + ".");
  if (!response.ok) {
    let detail = "";
    try {
      const body = await response.text();
      if (Buffer.byteLength(body, "utf8") <= 4096) {
        try {
          const parsed = JSON.parse(body);
          detail = parsed.error ?? parsed.message ?? parsed.detail ?? body;
        } catch {
          detail = body;
        }
      }
    } catch {
      detail = "";
    }
    const safeDetail = String(detail).replace(/[\r\n\t]+/gu, " ").slice(0, 240);
    fail("HTTP " + response.status + " " + (response.statusText ?? "") +
      " al consultar " + allowedHost + (safeDetail ? ": " + safeDetail : "") + ".");
  }
  const finalUrl = new URL(response.url || requestedUrl);
  if (finalUrl.protocol !== "https:" || finalUrl.hostname !== allowedHost) {
    fail("la respuesta se redirigió fuera del host oficial " + allowedHost + ".");
  }
  const body = await response.text();
  if (Buffer.byteLength(body, "utf8") > maxBytes) fail("la respuesta supera el límite de tamaño.");
  let parsed;
  try { parsed = JSON.parse(body); }
  catch { fail("la respuesta del proveedor no contiene JSON válido."); }
  return { parsed, body };
}

async function verifyDatasetRevision(fetchImpl) {
  const response = await fetchImpl(PLEIAS_DATASET_API_URL, {
    headers: { accept: "application/json", "user-agent": USER_AGENT },
    signal: AbortSignal.timeout(30_000)
  });
  const result = await readResponseJson(response, PLEIAS_DATASET_API_URL, "huggingface.co", 2 * 1024 * 1024);
  if (result.parsed.id !== PLEIAS_DATASET_ID || result.parsed.sha !== PLEIAS_DATASET_REVISION) {
    fail("la revisión pública actual del dataset no coincide con la revisión aprobada " + PLEIAS_DATASET_REVISION + ".");
  }
  return result.parsed.sha;
}

async function discoverDatasetSplit(fetchImpl) {
  const url = new URL(PLEIAS_SPLITS_API_URL);
  url.searchParams.set("dataset", PLEIAS_DATASET_ID);
  const response = await fetchImpl(url.href, {
    headers: { accept: "application/json", "user-agent": USER_AGENT },
    signal: AbortSignal.timeout(30_000)
  });
  const result = await readResponseJson(response, url.href, "datasets-server.huggingface.co", 2 * 1024 * 1024);
  const entries = Array.isArray(result.parsed.splits)
    ? result.parsed.splits.filter(item => item && item.dataset === PLEIAS_DATASET_ID)
    : [];
  const exact = entries.filter(item => item.config === "default" && item.split === "train");
  if (exact.length === 1) return { config: "default", split: "train", discoveredSplitCount: entries.length };
  if (entries.length === 1 && typeof entries[0].config === "string" &&
      typeof entries[0].split === "string") {
    return {
      config: entries[0].config,
      split: entries[0].split,
      discoveredSplitCount: 1
    };
  }
  const available = entries.slice(0, 12).map(item =>
    String(item.config) + "/" + String(item.split)).join(", ");
  fail("no se pudo seleccionar un split único y revisable; opciones devueltas: " +
    (available || "ninguna") + ".");
}

function buildRowsUrl({ offset, pageSize, config, split }) {
  const url = new URL(PLEIAS_ROWS_API_URL);
  url.searchParams.set("dataset", PLEIAS_DATASET_ID);
  url.searchParams.set("config", config);
  url.searchParams.set("split", split);
  url.searchParams.set("offset", String(offset));
  url.searchParams.set("length", String(pageSize));
  return url.href;
}

async function ensurePrivateDirectory(path) {
  try {
    const info = await lstat(path);
    if (info.isSymbolicLink() || !info.isDirectory()) fail("workspace privado inseguro.");
  } catch (error) {
    if (error?.code !== "ENOENT") throw error;
    await mkdir(path, { recursive: true, mode: 0o700 });
  }
  const info = await lstat(path);
  if (info.isSymbolicLink() || !info.isDirectory()) fail("workspace privado inseguro.");
}

async function writePrivateFile(root, relativePath, contents) {
  const destination = resolve(root, relativePath);
  if (!isWithin(root, destination)) fail("la salida intenta escapar del workspace privado.");
  const parent = dirname(destination);
  await mkdir(parent, { recursive: true, mode: 0o700 });
  let cursor = parent;
  while (isWithin(root, cursor)) {
    const info = await lstat(cursor);
    if (info.isSymbolicLink() || !info.isDirectory()) fail("la ruta privada contiene un enlace simbólico.");
    if (cursor === root) break;
    cursor = dirname(cursor);
  }
  await writeFile(destination, contents, { encoding: "utf8", flag: "wx", mode: 0o600 });
}

export async function acquirePleiasCommonCorpus({
  datasetVersion,
  catalog,
  allowAttribution = false,
  maxPages = 1,
  pageSize = 100,
  startOffset = 0,
  minAcceptedDocuments = 1,
  fetchImpl = globalThis.fetch,
  outputRoot = PRIVATE_ROOT,
  runId = "run-001",
  minDocumentCodePoints = MIN_DOCUMENT_CODE_POINTS,
  maxDocumentBytes = MAX_DOCUMENT_BYTES
} = {}) {
  safeId(datasetVersion, "datasetVersion");
  safeId(runId, "runId");
  if (typeof fetchImpl !== "function") throw new TypeError("fetchImpl debe ser una función.");
  if (!Number.isSafeInteger(maxPages) || maxPages < 1 || maxPages > MAX_PAGES_PER_RUN) {
    throw new RangeError("maxPages debe estar entre 1 y " + MAX_PAGES_PER_RUN + ".");
  }
  if (!Number.isSafeInteger(pageSize) || pageSize < 1 || pageSize > MAX_PAGE_SIZE) {
    throw new RangeError("pageSize debe estar entre 1 y " + MAX_PAGE_SIZE + ".");
  }
  if (!Number.isSafeInteger(startOffset) || startOffset < 0 ||
      !Number.isSafeInteger(minAcceptedDocuments) || minAcceptedDocuments < 1) {
    throw new RangeError("offset y minAcceptedDocuments deben ser enteros válidos.");
  }

  const revisionBefore = await verifyDatasetRevision(fetchImpl);
  const discoveredSplit = await discoverDatasetSplit(fetchImpl);
  const rawRows = [];
  const pageTrace = [];
  let sourceBytes = 0;
  let totalRowsReported = null;
  let nextOffset = startOffset;

  for (let page = 0; page < maxPages; page += 1) {
    const url = buildRowsUrl({
      offset: nextOffset, pageSize,
      config: discoveredSplit.config, split: discoveredSplit.split
    });
    const response = await fetchImpl(url, {
      headers: { accept: "application/json", "user-agent": USER_AGENT },
      signal: AbortSignal.timeout(45_000)
    });
    const result = await readResponseJson(response, url, "datasets-server.huggingface.co");
    const payload = result.parsed;
    if (payload.dataset !== PLEIAS_DATASET_ID || payload.config !== "default" ||
        payload.split !== "train" || !Array.isArray(payload.rows)) {
      fail("la página recibida no corresponde al dataset/config/split esperados.");
    }
    if (payload.partial === true) fail("el proveedor marcó la vista de filas como parcial; no se contabiliza.");
    if (!Number.isSafeInteger(payload.num_rows_total) || payload.num_rows_total < 0) {
      fail("la página no declara un num_rows_total válido.");
    }
    totalRowsReported = payload.num_rows_total;
    sourceBytes += Buffer.byteLength(result.body, "utf8");
    pageTrace.push({
      offset: nextOffset,
      requestedRows: pageSize,
      returnedRows: payload.rows.length,
      responseBytes: Buffer.byteLength(result.body, "utf8"),
      responseSha256: sha256(result.body)
    });
    rawRows.push(...payload.rows);
    if (payload.rows.length === 0 || nextOffset + payload.rows.length >= totalRowsReported) break;
    nextOffset += payload.rows.length;
  }

  const revisionAfter = await verifyDatasetRevision(fetchImpl);
  if (revisionAfter !== revisionBefore) fail("la revisión del dataset cambió durante la adquisición.");

  const prepared = preparePleiasRows(rawRows, {
    catalog, datasetVersion, allowAttribution, minDocumentCodePoints, maxDocumentBytes
  });
  if (prepared.accepted.length < minAcceptedDocuments) {
    fail("solo se aprobaron " + prepared.accepted.length + " documentos; el mínimo exigido es " + minAcceptedDocuments + ".");
  }

  await ensurePrivateDirectory(outputRoot);
  const datasetDirectory = resolve(outputRoot, "pleias-common-corpus", datasetVersion, runId);
  if (!isWithin(outputRoot, datasetDirectory)) fail("la ruta de salida privada no es válida.");
  const jsonl = prepared.accepted.map(record => JSON.stringify(record)).join("\n") + "\n";
  const preparedPath = resolve(datasetDirectory, "prepared-training.jsonl");
  const reportPath = resolve(datasetDirectory, "preparation-report.json");
  const report = {
    ...prepared.report,
    acquiredAt: new Date().toISOString(),
    sourceRevisionCheck: {
      expectedRevision: PLEIAS_DATASET_REVISION,
      observedBefore: revisionBefore,
      observedAfter: revisionAfter,
      status: "hub-metadata-matched-before-and-after"
    },
    datasetViewer: {
      endpoint: PLEIAS_ROWS_API_URL,
      config: discoveredSplit.config,
      split: discoveredSplit.split,
      discoveredSplitCount: discoveredSplit.discoveredSplitCount,
      revisionBinding: "viewer-rows-endpoint-does-not-expose-row-level-revision; hub-metadata-fenced-before-and-after",
      offsetStart: startOffset,
      pageCount: pageTrace.length,
      totalRowsReported,
      scannedRows: rawRows.length,
      partialViewRejected: true,
      sourceBytes: sourceBytes,
      pageTrace
    },
    preparedDocumentBytes: Buffer.byteLength(jsonl, "utf8"),
    preparedDocumentSha256: sha256(jsonl),
    outputPathsIncluded: false
  };
  await writePrivateFile(outputRoot, relative(outputRoot, preparedPath), jsonl);
  await writePrivateFile(outputRoot, relative(outputRoot, reportPath), JSON.stringify(report, null, 2) + "\n");
  return { report, preparedPath, reportPath };
}

function parseArguments(argv) {
  const args = {
    datasetVersion: "2026-05-06",
    maxPages: 1,
    pageSize: 100,
    startOffset: 0,
    minAcceptedDocuments: 1,
    allowAttribution: false,
    runId: "run-001",
    help: false
  };
  for (let index = 0; index < argv.length; index += 1) {
    const flag = argv[index];
    if (flag === "--help" || flag === "-h") { args.help = true; continue; }
    if (flag === "--allow-attribution") { args.allowAttribution = true; continue; }
    const value = argv[index + 1];
    if (typeof value !== "string" || !value || value.startsWith("--")) {
      throw new Error("Falta el valor de " + flag + ".");
    }
    if (flag === "--dataset-version") args.datasetVersion = value;
    else if (flag === "--max-pages") args.maxPages = Number(value);
    else if (flag === "--page-size") args.pageSize = Number(value);
    else if (flag === "--offset") args.startOffset = Number(value);
    else if (flag === "--min-accepted") args.minAcceptedDocuments = Number(value);
    else if (flag === "--run-id") args.runId = value;
    else throw new Error("Opción no reconocida: " + flag + ".");
    index += 1;
  }
  return args;
}

export async function main(argv = process.argv.slice(2)) {
  const args = parseArguments(argv);
  if (args.help) {
    process.stdout.write([
      "DATA-183 PleIAs Common Corpus — source-specific private training intake",
      "--dataset-version 2026-05-06 --max-pages 1 --page-size 100 --min-accepted 1",
      "--allow-attribution enables CC-BY-4.0 and ODC-By-1.0 only; default is Public Domain/CC0.",
      "Only OpenCulture rows are considered. Outputs remain in 2/.private-training-corpus/."
    ].join("\n") + "\n");
    return 0;
  }
  const catalog = await loadArea2SourceCorpusTargetCatalog();
  const result = await acquirePleiasCommonCorpus({
    ...args,
    catalog,
    outputRoot: PRIVATE_ROOT
  });
  process.stdout.write(JSON.stringify(result.report, null, 2) + "\n");
  return 0;
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  if (!process.argv.slice(2).some(argument => argument === "--help" || argument === "-h")) {
    assertExternalCorpusOperationDisabled("acquire-pleias-common-corpus.mjs");
  }
  try {
    process.exitCode = await main();
  } catch (error) {
    process.stderr.write((error instanceof Error ? error.message : String(error)) + "\n");
    process.exitCode = 1;
  }
}
