#!/usr/bin/env node
/**
 * Detecta coincidencias literales entre escritos originales del proyecto y
 * corpus externos auxiliares privados. Solo emite métricas agregadas:
 * nunca texto, IDs, hashes individuales, rutas privadas ni excerpts.
 *
 * Una coincidencia es una candidata de revisión, no prueba de contaminación.
 */
import { createHash } from "node:crypto";
import {
  lstat, readFile, readdir, realpath, mkdir, writeFile
} from "node:fs/promises";
import { dirname, isAbsolute, relative, resolve, sep } from "node:path";
import { fileURLToPath } from "node:url";
import { loadArea2SourceCorpusTargetCatalog } from "./source-corpus-target-catalog.mjs";

const HERE = dirname(fileURLToPath(import.meta.url));
export const DEFAULT_OWNED_DATA_ROOT = resolve(HERE, "../data");
export const DEFAULT_PRIVATE_TRAINING_ROOT = resolve(HERE, "../.private-training-corpus");
export const DEFAULT_EXTERNAL_REGISTRY = resolve(HERE, "../data/external-training-sources/registry.json");
export const DEFAULT_OVERLAP_REPORT = resolve(HERE, "../reports/cross-source-owned-overlap-audit.json");
const MAX_OWNED_JSONL_BYTES = 32 * 1024 * 1024;
const MAX_PRIVATE_JSONL_BYTES = 512 * 1024 * 1024;
const MAX_RECORDS_PER_FILE = 1_500_000;
const ALLOWED_LICENSES = new Set(["public-domain", "cc0-1.0", "cc-by-3.0", "cc-by-4.0", "cc-by-sa-3.0", "cc-by-sa-4.0", "odc-by-1.0"]);

function fail(message) {
  throw new Error("Auditor de solapamiento entre corpus: " + message);
}

function isPlainRecord(value) {
  if (typeof value !== "object" || value === null || Array.isArray(value)) return false;
  const prototype = Object.getPrototypeOf(value);
  return prototype === Object.prototype || prototype === null;
}

function within(root, candidate) {
  const value = relative(root, candidate);
  return value === "" || (value !== ".." && !value.startsWith(".." + sep) && !isAbsolute(value));
}

function isWellFormedUnicode(value) {
  for (let index = 0; index < value.length; index += 1) {
    const code = value.charCodeAt(index);
    if (code >= 0xd800 && code <= 0xdbff) {
      if (index + 1 >= value.length) return false;
      const next = value.charCodeAt(index + 1);
      if (next < 0xdc00 || next > 0xdfff) return false;
      index += 1;
    } else if (code >= 0xdc00 && code <= 0xdfff) {
      return false;
    }
  }
  return true;
}

function sha256(value) {
  return createHash("sha256").update(value, "utf8").digest("hex");
}

/**
 * Deliberately matches the normalization key used by DATA-117's external
 * trainer. It is a comparison view only; the source strings are never changed.
 */
export function normalizeCrossSourceComparisonText(value) {
  if (typeof value !== "string") throw new TypeError("El texto de comparación debe ser una cadena.");
  return value.normalize("NFC").toLowerCase();
}

async function readRegistry(path) {
  const info = await lstat(path);
  if (info.isSymbolicLink() || !info.isFile() || info.size <= 0 || info.size > 2 * 1024 * 1024) {
    fail("el registro de fuentes externas debe ser un archivo regular de hasta 2 MiB.");
  }
  const bytes = await readFile(path);
  let text;
  try {
    text = new TextDecoder("utf-8", { fatal: true, ignoreBOM: true }).decode(bytes);
  } catch {
    fail("el registro de fuentes externas no es UTF-8 válido.");
  }
  if (text.startsWith("\uFEFF")) fail("el registro de fuentes externas no admite BOM.");
  let registry;
  try {
    registry = JSON.parse(text);
  } catch {
    fail("el registro de fuentes externas no contiene JSON válido.");
  }
  if (!isPlainRecord(registry) || registry.schemaVersion !== "1.0.0" ||
      registry.registryId !== "AREA2-EXTERNAL-TRAINING-SOURCES" ||
      registry.purpose !== "training-only-not-product-corpus" || !Array.isArray(registry.sources)) {
    fail("el registro de fuentes externas no cumple el esquema de entrenamiento auxiliar.");
  }
  const approved = new Map();
  const knownDatasetIds = new Set();
  for (const source of registry.sources) {
    if (!isPlainRecord(source) || typeof source.datasetId !== "string" ||
        !source.datasetId || source.datasetId.trim() !== source.datasetId) {
      fail("hay una fuente externa sin datasetId válido.");
    }
    knownDatasetIds.add(source.datasetId);
    const expectedStatuses = {
      "pleias-common-corpus": "approved-with-row-level-license-filter",
      "mozilla-common-voice": "approved-text-only-bulk-directory-import",
      "tatoeba-cc0": "imported-and-trained-provisional-2026-12-03",
      "wikimedia-wikisource": "approved-with-per-work-license-review"
    };
    if (expectedStatuses[source.datasetId] && source.status === expectedStatuses[source.datasetId]) {
      approved.set(source.datasetId, source);
    }
  }
  return { approved, knownDatasetIds };
}

async function discoverOwnedFiles(dataRoot) {
  const candidate = resolve(dataRoot);
  const rootInfo = await lstat(candidate);
  if (rootInfo.isSymbolicLink() || !rootInfo.isDirectory()) fail("dataRoot debe ser un directorio regular.");
  const root = await realpath(candidate);
  const entries = await readdir(root, { withFileTypes: true });
  const folders = entries.filter(entry => entry.name.startsWith("original-written-"));
  if (folders.some(entry => entry.isSymbolicLink())) fail("no se admiten enlaces simbólicos en original-written-*.");
  const files = [];
  async function walk(directory) {
    const children = await readdir(directory, { withFileTypes: true });
    for (const child of children.sort((a, b) => a.name.localeCompare(b.name))) {
      const absolute = resolve(directory, child.name);
      const info = await lstat(absolute);
      if (info.isSymbolicLink()) fail("no se admiten enlaces simbólicos dentro de corpus propios.");
      if (child.isDirectory()) {
        await walk(absolute);
      } else if (child.isFile() && child.name.endsWith(".jsonl")) {
        const actual = await realpath(absolute);
        if (!within(root, actual)) fail("un JSONL propio resuelve fuera de data/.");
        files.push(actual);
      }
    }
  }
  for (const folder of folders.sort((a, b) => a.name.localeCompare(b.name))) {
    if (!folder.isDirectory()) continue;
    const absolute = resolve(root, folder.name);
    if (!within(root, await realpath(absolute))) fail("un directorio original resuelve fuera de data/.");
    await walk(absolute);
  }
  return { root, files: files.sort() };
}

async function discoverPrivatePreparedFiles(privateTrainingRoot, knownDatasetIds) {
  const candidate = resolve(privateTrainingRoot);
  let info;
  try {
    info = await lstat(candidate);
  } catch (error) {
    if (error?.code === "ENOENT") return { root: candidate, files: [] };
    throw error;
  }
  if (info.isSymbolicLink() || !info.isDirectory()) fail("privateTrainingRoot debe ser un directorio privado regular.");
  const root = await realpath(candidate);
  const files = [];
  async function walk(directory) {
    const children = await readdir(directory, { withFileTypes: true });
    for (const child of children.sort((a, b) => a.name.localeCompare(b.name))) {
      const absolute = resolve(directory, child.name);
      const childInfo = await lstat(absolute);
      if (childInfo.isSymbolicLink()) fail("no se admiten enlaces simbólicos en el corpus externo privado.");
      if (child.isDirectory()) {
        await walk(absolute);
      } else if (child.isFile() && child.name === "prepared-training.jsonl") {
        const actual = await realpath(absolute);
        if (!within(root, actual)) fail("un JSONL externo resuelve fuera del workspace privado.");
        const relativePath = relative(root, actual).split(sep);
        if (relativePath.length !== 3 || !knownDatasetIds.has(relativePath[0])) {
          fail("un preparado externo debe estar bajo <datasetId>/<version>/prepared-training.jsonl y su fuente debe estar aprobada.");
        }
        files.push({ path: actual, datasetId: relativePath[0], directoryVersion: relativePath[1] });
      }
    }
  }
  await walk(root);
  return { root, files: files.sort((a, b) => a.path.localeCompare(b.path)) };
}

async function readJsonl(filePath, root, maxBytes, label) {
  const info = await lstat(filePath);
  if (info.isSymbolicLink() || !info.isFile() || info.size <= 0 || info.size > maxBytes) {
    fail(label + " debe ser un archivo regular no vacío dentro del límite de bytes.");
  }
  const bytes = await readFile(filePath);
  let text;
  try {
    text = new TextDecoder("utf-8", { fatal: true, ignoreBOM: true }).decode(bytes);
  } catch {
    fail(label + " contiene UTF-8 inválido.");
  }
  if (text.startsWith("\uFEFF")) fail(label + " no admite BOM.");
  const lines = text.split(/\r?\n/u);
  if (lines.at(-1) === "") lines.pop();
  if (!lines.length || lines.some(line => line.trim() === "")) fail(label + " contiene líneas vacías.");
  if (lines.length > MAX_RECORDS_PER_FILE) fail(label + " supera el límite de registros.");
  const records = lines.map((line, index) => {
    let value;
    try {
      value = JSON.parse(line);
    } catch {
      fail(label + " contiene JSON inválido en línea " + (index + 1) + ".");
    }
    if (!isPlainRecord(value)) fail(label + " contiene un registro JSON no plano.");
    return value;
  });
  return { records, bytes: bytes.byteLength, relativePath: relative(root, filePath).split(sep).join("/") };
}

function validateOwnedRecord(record, context, catalog) {
  if (record.schemaVersion !== "1.0.0" ||
      typeof record.documentId !== "string" || !record.documentId.trim() ||
      typeof record.datasetId !== "string" || !record.datasetId.trim() ||
      typeof record.baseLanguage !== "string" || !catalog.packages.has(record.baseLanguage) ||
      typeof record.variantTag !== "string" ||
      !catalog.packages.get(record.baseLanguage).targetVariantTags.includes(record.variantTag) ||
      typeof record.text !== "string" || !record.text.trim() || record.text.trim() !== record.text ||
      !isWellFormedUnicode(record.text)) {
    fail("un escrito propio incumple el contrato del corpus en " + context + ".");
  }
}

function isIsoCalendarDate(value) {
  if (typeof value !== "string" || !/^\d{4}-\d{2}-\d{2}$/u.test(value)) return false;
  const parsed = new Date(value + "T00:00:00.000Z");
  return Number.isFinite(parsed.valueOf()) && parsed.toISOString().slice(0, 10) === value;
}

function isHttps(value) {
  try { return new URL(value).protocol === "https:"; } catch { return false; }
}

function validateExternalRecord(record, file, catalog, sourceRegistry, context) {
  const source = sourceRegistry.approved.get(file.datasetId);
  const versionDirMatches = file.directoryVersion === record.datasetVersion ||
    file.directoryVersion === record.datasetVersion + "-multi";
  const defaultLicenses = Array.isArray(source?.defaultAllowedLicenses)
    ? source.defaultAllowedLicenses.map(value => String(value).toLowerCase())
    : source?.license ? [String(source.license).toLowerCase()] : [];
  const attributionLicenses = Array.isArray(source?.optionalAttributionLicenses)
    ? source.optionalAttributionLicenses.map(value => String(value).toLowerCase()) : [];
  const licenseAllowed = defaultLicenses.includes(record.license) ||
    attributionLicenses.includes(record.license);
  const attributionRequired = ["cc-by-3.0", "cc-by-4.0", "cc-by-sa-3.0", "cc-by-sa-4.0", "odc-by-1.0"].includes(record.license);
  const attributionValid = attributionRequired
    ? isPlainRecord(record.attribution) &&
      typeof record.creator === "string" && !!record.creator.trim() &&
      typeof record.title === "string" && !!record.title.trim() &&
      record.attribution.creator === record.creator &&
      record.attribution.title === record.title &&
      record.attribution.sourceUrl === record.sourceUrl &&
      record.attribution.license === record.license
    : record.attributionRequired === false &&
      (record.attribution === null || record.attribution === undefined);
  if (!source || record.schemaVersion !== "1.0.0" || record.datasetId !== file.datasetId ||
      typeof record.datasetVersion !== "string" || !versionDirMatches ||
      typeof record.documentId !== "string" || !record.documentId.trim() ||
      typeof record.sourceRecordId !== "string" || !record.sourceRecordId.trim() ||
      typeof record.baseLanguage !== "string" || !catalog.packages.has(record.baseLanguage) ||
      typeof record.languageTag !== "string" ||
      !catalog.packages.get(record.baseLanguage).targetVariantTags.includes(record.languageTag) ||
      typeof record.text !== "string" || !record.text.trim() || !isWellFormedUnicode(record.text) ||
      !ALLOWED_LICENSES.has(record.license) || !licenseAllowed ||
      record.attributionRequired !== attributionRequired || !attributionValid ||
      typeof record.sourceUrl !== "string" || !isHttps(record.sourceUrl) ||
      typeof record.textSha256 !== "string" || !/^[a-f0-9]{64}$/u.test(record.textSha256) ||
      sha256(record.text) !== record.textSha256 ||
      record.audioIncluded !== false || record.speakerMetadataIncluded !== false) {
    fail("un registro externo no supera la validación de dataset, tag, licencia, atribución, hash o privacidad en " + context + ".");
  }
  if (["mozilla-common-voice", "tatoeba-cc0"].includes(file.datasetId) && record.license !== "cc0-1.0") {
    fail("Common Voice y Tatoeba solo pueden entrar al comparador con licencia CC0-1.0.");
  }

  if (file.datasetId === "wikimedia-wikisource") {
    const work = record.wikisource;
    const review = work?.rightsReview;
    const sourceEdition = work?.sourceEdition ?? (record.languageTag === record.baseLanguage ? record.baseLanguage : null);
    const editionPrimary = typeof sourceEdition === "string" ? sourceEdition.split("-")[0] : null;
    const editionBase = editionPrimary === "nb" || editionPrimary === "nn" ? "no" : editionPrimary;
    const regionalReview = work?.variantReview;
    let sourceUrl;
    try { sourceUrl = new URL(record.sourceUrl); } catch { sourceUrl = null; }
    const regionalVariantValid = record.languageTag === record.baseLanguage
      ? (regionalReview === null || regionalReview === undefined)
      : isPlainRecord(regionalReview) &&
        regionalReview.status === "approved" &&
        regionalReview.languageTag === record.languageTag &&
        regionalReview.method === "human-native-language-review" &&
        typeof regionalReview.reviewerReference === "string" && !!regionalReview.reviewerReference.trim() &&
        isIsoCalendarDate(regionalReview.reviewedAt) &&
        isHttps(regionalReview.evidenceUrl) &&
        typeof regionalReview.evidenceReference === "string" && !!regionalReview.evidenceReference.trim() &&
        work.variantReviewAssurance === "operator-attested-not-authenticated";
    if (record.languageTagWasExplicit !== true ||
        typeof sourceEdition !== "string" || !/^[a-z][a-z0-9-]{0,24}$/u.test(sourceEdition) ||
        editionBase !== record.baseLanguage ||
        (record.languageTag !== record.baseLanguage && (!isPlainRecord(work) || !Object.hasOwn(work, "sourceEdition"))) ||
        !sourceUrl || sourceUrl.protocol !== "https:" || sourceUrl.hostname !== sourceEdition + ".wikisource.org") {
      fail("una obra Wikisource requiere edición exacta explícita y origen HTTPS de esa edición en " + context + ".");
    }
    if (!regionalVariantValid) {
      fail("una obra Wikisource requiere revisión humana independiente del tag regional en " + context + ".");
    }
    if (!isPlainRecord(work) || !Number.isSafeInteger(work.pageId) || work.pageId <= 0 ||
        !Number.isSafeInteger(work.revisionId) || work.revisionId <= 0 ||
        typeof work.revisionTimestamp !== "string" || !Number.isFinite(Date.parse(work.revisionTimestamp)) ||
        !["public-domain", "cc0-1.0"].includes(work.workLicense) ||
        work.transcriptionLicense !== record.license ||
        typeof work.platformLicenseTitle !== "string" || !work.platformLicenseTitle.trim() ||
        typeof work.platformLicenseUrl !== "string" || !isHttps(work.platformLicenseUrl) ||
        typeof work.transcriptionLicenseEvidence !== "string" || !work.transcriptionLicenseEvidence.trim() ||
        typeof work.workLicenseEvidenceUrl !== "string" || !isHttps(work.workLicenseEvidenceUrl) ||
        !isPlainRecord(review) ||
        review.status !== "approved" || typeof review.jurisdiction !== "string" || !review.jurisdiction.trim() ||
        typeof review.reviewerReference !== "string" || !review.reviewerReference.trim() ||
        !isIsoCalendarDate(review.reviewedAt) ||
        !isHttps(review.evidenceUrl) || typeof review.evidenceReference !== "string" || !review.evidenceReference.trim() ||
        typeof record.title !== "string" || !record.title.trim() ||
        typeof record.creator !== "string" || !record.creator.trim()) {
      fail("una obra Wikisource carece de licencia y revisión de derechos trazables por página/jurisdicción en " + context + ".");
    }
  }
}

function emptyBaseMetric(language) {
  return {
    language, ownedDocuments: 0, externalRecords: 0, externalUniqueTexts: 0,
    exactMatchPairs: 0, embeddedSentenceCandidatePairs: 0, matchedExternalTexts: 0
  };
}

function emptyTagMetric(languageTag, baseLanguage) {
  return {
    languageTag, baseLanguage, ownedDocuments: 0,
    exactMatchPairs: 0, embeddedSentenceCandidatePairs: 0
  };
}

/**
 * Compares normalized whole strings and embedded external sentences per base
 * language. Regional tags are counted only on the owned side; no tag inference
 * is made from source records that declare only a base language.
 */
export async function auditCrossSourceOwnedOverlap({
  dataRoot = DEFAULT_OWNED_DATA_ROOT,
  privateTrainingRoot = DEFAULT_PRIVATE_TRAINING_ROOT,
  registryPath = DEFAULT_EXTERNAL_REGISTRY,
  reportPath = DEFAULT_OVERLAP_REPORT,
  writeReport = false,
  catalog = null,
  requireCompleteCatalog = true,
  minimumEmbeddedCodePoints = 24
} = {}) {
  if (!Number.isSafeInteger(minimumEmbeddedCodePoints) ||
      minimumEmbeddedCodePoints < 12 || minimumEmbeddedCodePoints > 500) {
    throw new RangeError("minimumEmbeddedCodePoints debe estar entre 12 y 500.");
  }
  const targetCatalog = catalog ?? await loadArea2SourceCorpusTargetCatalog();
  if (requireCompleteCatalog &&
      (targetCatalog.baseLanguageCount !== 30 || targetCatalog.targetVariantCount !== 97)) {
    fail("se requiere el catálogo completo de 30 idiomas y 97 tags.");
  }
  const ownDiscovery = await discoverOwnedFiles(dataRoot);
  if (!ownDiscovery.files.length) fail("no se encontraron JSONL bajo data/original-written-*.");
  const registry = await readRegistry(registryPath);
  const externalDiscovery = await discoverPrivatePreparedFiles(privateTrainingRoot, registry.knownDatasetIds);
  const languageMetrics = new Map([...targetCatalog.packages.keys()].map(language =>
    [language, emptyBaseMetric(language)]
  ));
  const tagMetrics = new Map(targetCatalog.targets.map(item =>
    [item.languageTag, emptyTagMetric(item.languageTag, item.baseLanguage)]
  ));
  const ownByLanguage = new Map([...targetCatalog.packages.keys()].map(language => [language, []]));
  const ownExact = new Map();
  let ownedDocumentCount = 0;
  let ownedFileCount = 0;
  const ownedDocumentIds = new Set();

  for (const filePath of ownDiscovery.files) {
    const file = await readJsonl(filePath, ownDiscovery.root, MAX_OWNED_JSONL_BYTES, "JSONL propio");
    ownedFileCount += 1;
    for (let index = 0; index < file.records.length; index += 1) {
      const record = file.records[index];
      const context = file.relativePath + ":" + (index + 1);
      validateOwnedRecord(record, context, targetCatalog);
      if (ownedDocumentIds.has(record.documentId)) fail("documentId duplicado entre escritos propios.");
      ownedDocumentIds.add(record.documentId);
      const normalized = normalizeCrossSourceComparisonText(record.text);
      const key = record.baseLanguage + ":" + sha256(normalized);
      const entry = {
        baseLanguage: record.baseLanguage,
        languageTag: record.variantTag,
        normalized,
        documentId: record.documentId
      };
      ownByLanguage.get(record.baseLanguage).push(entry);
      if (!ownExact.has(key)) ownExact.set(key, []);
      ownExact.get(key).push(entry);
      languageMetrics.get(record.baseLanguage).ownedDocuments += 1;
      tagMetrics.get(record.variantTag).ownedDocuments += 1;
      ownedDocumentCount += 1;
    }
  }

  if (!ownedDocumentCount) fail("el inventario propio no contiene documentos.");
  for (const documents of ownByLanguage.values()) {
    documents.sort((left, right) =>
      left.languageTag.localeCompare(right.languageTag) || left.documentId.localeCompare(right.documentId)
    );
  }

  const externalUnique = new Map();
  const sourceRecordCounts = new Map();
  const sourceUniqueCounts = new Map();
  const licenseCounts = new Map();
  let externalRecordCount = 0;
  let externalFileCount = 0;

  for (const file of externalDiscovery.files) {
    const parsed = await readJsonl(file.path, externalDiscovery.root, MAX_PRIVATE_JSONL_BYTES, "JSONL externo privado");
    externalFileCount += 1;
    for (let index = 0; index < parsed.records.length; index += 1) {
      const record = parsed.records[index];
      const context = file.datasetId + "/" + file.directoryVersion + ":" + (index + 1);
      validateExternalRecord(record, file, targetCatalog, registry, context);
      const normalized = normalizeCrossSourceComparisonText(record.text);
      const key = record.baseLanguage + ":" + sha256(normalized);
      let entry = externalUnique.get(key);
      if (!entry) {
        entry = {
          baseLanguage: record.baseLanguage,
          normalized,
          codePointCount: Array.from(normalized).length,
          datasetIds: new Set(),
          licenses: new Set()
        };
        externalUnique.set(key, entry);
      }
      entry.datasetIds.add(file.datasetId);
      entry.licenses.add(record.license);
      sourceRecordCounts.set(file.datasetId, (sourceRecordCounts.get(file.datasetId) ?? 0) + 1);
      licenseCounts.set(record.license, (licenseCounts.get(record.license) ?? 0) + 1);
      languageMetrics.get(record.baseLanguage).externalRecords += 1;
      externalRecordCount += 1;
    }
  }

  const basePairCounts = new Map([...targetCatalog.packages.keys()].map(language => [
    language, { exact: 0, embedded: 0, matchedExternalKeys: new Set() }
  ]));
  const tagPairCounts = new Map(targetCatalog.targets.map(item => [item.languageTag, { exact: 0, embedded: 0 }]));
  const datasetMatchCounts = new Map([...registry.approved.keys()].map(datasetId => [
    datasetId, { exact: 0, embedded: 0, matchedTexts: new Set() }
  ]));
  let exactMatchPairs = 0;
  let embeddedSentenceCandidatePairs = 0;

  for (const [externalKey, external] of externalUnique) {
    const languageDocuments = ownByLanguage.get(external.baseLanguage);
    if (!languageDocuments?.length) continue;
    const exactDocuments = ownExact.get(externalKey) ?? [];
    const exactIds = new Set(exactDocuments.map(item => item.documentId));
    for (const owned of exactDocuments) {
      basePairCounts.get(external.baseLanguage).exact += 1;
      basePairCounts.get(external.baseLanguage).matchedExternalKeys.add(externalKey);
      tagPairCounts.get(owned.languageTag).exact += 1;
      exactMatchPairs += 1;
      for (const datasetId of external.datasetIds) {
        const counts = datasetMatchCounts.get(datasetId);
        if (counts) {
          counts.exact += 1;
          counts.matchedTexts.add(externalKey);
        }
      }
    }
    if (external.codePointCount < minimumEmbeddedCodePoints) continue;
    for (const owned of languageDocuments) {
      if (exactIds.has(owned.documentId) || !owned.normalized.includes(external.normalized)) continue;
      basePairCounts.get(external.baseLanguage).embedded += 1;
      basePairCounts.get(external.baseLanguage).matchedExternalKeys.add(externalKey);
      tagPairCounts.get(owned.languageTag).embedded += 1;
      embeddedSentenceCandidatePairs += 1;
      for (const datasetId of external.datasetIds) {
        const counts = datasetMatchCounts.get(datasetId);
        if (counts) {
          counts.embedded += 1;
          counts.matchedTexts.add(externalKey);
        }
      }
    }
  }

  for (const [language, counts] of basePairCounts) {
    const metric = languageMetrics.get(language);
    metric.externalUniqueTexts = [...externalUnique.values()].filter(item => item.baseLanguage === language).length;
    metric.exactMatchPairs = counts.exact;
    metric.embeddedSentenceCandidatePairs = counts.embedded;
    metric.matchedExternalTexts = counts.matchedExternalKeys.size;
  }
  for (const [tag, counts] of tagPairCounts) {
    const metric = tagMetrics.get(tag);
    metric.exactMatchPairs = counts.exact;
    metric.embeddedSentenceCandidatePairs = counts.embedded;
  }
  for (const [datasetId, counts] of datasetMatchCounts) {
    sourceUniqueCounts.set(datasetId, new Set([...externalUnique.entries()]
      .filter(([, item]) => item.datasetIds.has(datasetId))
      .map(([key]) => key)).size);
  }

  const privateCorpusAvailable = externalFileCount > 0;
  const status = !privateCorpusAvailable ? "not-run-no-private-training-corpus"
    : exactMatchPairs + embeddedSentenceCandidatePairs > 0 ? "needs-manual-review"
      : "no-overlap-candidates-found";
  const report = {
    schemaVersion: "1.0.0",
    reportId: "AREA2-DATA134-CROSS-SOURCE-OWNED-OVERLAP",
    generatedAt: new Date().toISOString(),
    status,
    comparison: {
      normalization: "NFC + lowercase (same key family as DATA-117)",
      exactMatch: "baseLanguage + SHA-256(normalized complete text)",
      embeddedSentenceCandidate: "complete external text contained in an owned text with minimum code-point length",
      minimumEmbeddedCodePoints,
      baseLanguageOnly: true,
      regionalTagInference: false
    },
    inventory: {
      ownedFileCount,
      ownedDocumentCount,
      externalPreparedFileCount: externalFileCount,
      externalRecordCount,
      externalUniqueLanguageTextCount: externalUnique.size,
      externalRecordDeduplication: externalRecordCount - externalUnique.size,
      representedOwnedLanguages: [...languageMetrics.values()].filter(item => item.ownedDocuments > 0).length,
      representedOwnedTags: [...tagMetrics.values()].filter(item => item.ownedDocuments > 0).length
    },
    overlap: {
      exactMatchPairs,
      embeddedSentenceCandidatePairs,
      totalCandidatePairs: exactMatchPairs + embeddedSentenceCandidatePairs,
      interpretation: exactMatchPairs + embeddedSentenceCandidatePairs > 0
        ? "inspect candidates; a match alone does not establish copying or contamination"
        : privateCorpusAvailable
          ? "no exact or embedded-string candidates found under the configured comparison"
          : "not evaluated because no private prepared external files were present"
    },
    byBaseLanguage: [...languageMetrics.values()].sort((a, b) => a.language.localeCompare(b.language)),
    byTargetTag: [...tagMetrics.values()].sort((a, b) => a.languageTag.localeCompare(b.languageTag)),
    byExternalDataset: [...registry.approved.keys()].sort().map(datasetId => ({
      datasetId,
      records: sourceRecordCounts.get(datasetId) ?? 0,
      uniqueLanguageTexts: sourceUniqueCounts.get(datasetId) ?? 0,
      exactMatchPairs: datasetMatchCounts.get(datasetId)?.exact ?? 0,
      embeddedSentenceCandidatePairs: datasetMatchCounts.get(datasetId)?.embedded ?? 0
    })),
    licenses: Object.fromEntries([...licenseCounts].sort(([a], [b]) => a.localeCompare(b))),
    privacy: {
      sourceTextsIncluded: false,
      ownedDocumentIdsIncluded: false,
      externalDocumentIdsIncluded: false,
      sourceRecordIdsIncluded: false,
      individualTextHashesIncluded: false,
      excerptsIncluded: false,
      privatePathsIncluded: false,
      reviewerIdentifiersIncluded: false
    },
    policy: {
      externalSourcesTrainingOnly: true,
      externalCorpusMergedIntoOwnedCorpus: false,
      data30InventoryEffect: "none",
      productCorpusEffect: "none",
      gateEffect: "none",
      automaticExclusion: false,
      automaticLexiconInsertion: false,
      manualReviewRequiredForEveryMatch: true,
      noPrivateCorpusMeansNotEvaluated: true
    },
    limitations: [
      "Una coincidencia exacta o una frase externa contenida en un escrito propio es una candidata de inspección, no prueba de copia, plagio ni contaminación.",
      "La comparación no detecta paráfrasis, traducciones ni similitud semántica.",
      "Los textos externos de Common Voice y Tatoeba pueden ser frases cortas; las coincidencias deben revisarse teniendo en cuenta el género y fórmulas comunes.",
      "El resultado solo cubre archivos preparados que estén disponibles en el workspace privado de esta ejecución."
    ]
  };

  if (writeReport) {
    await mkdir(dirname(resolve(reportPath)), { recursive: true });
    await writeFile(resolve(reportPath), JSON.stringify(report, null, 2) + "\n", { encoding: "utf8", mode: 0o600 });
  }
  return report;
}

function parseArguments(argv) {
  const options = { dataRoot: DEFAULT_OWNED_DATA_ROOT, privateTrainingRoot: DEFAULT_PRIVATE_TRAINING_ROOT,
    registryPath: DEFAULT_EXTERNAL_REGISTRY, reportPath: DEFAULT_OVERLAP_REPORT,
    writeReport: true, minimumEmbeddedCodePoints: 24, help: false };
  for (let index = 0; index < argv.length; index += 1) {
    const token = argv[index];
    if (token === "--help") { options.help = true; continue; }
    if (token === "--no-report") { options.writeReport = false; continue; }
    const value = argv[index + 1];
    if (!value || value.startsWith("--")) throw new Error("Falta el valor de " + token + ".");
    if (token === "--data-root") options.dataRoot = resolve(value);
    else if (token === "--private-training-root") options.privateTrainingRoot = resolve(value);
    else if (token === "--registry") options.registryPath = resolve(value);
    else if (token === "--output") options.reportPath = resolve(value);
    else if (token === "--minimum-embedded-code-points") options.minimumEmbeddedCodePoints = Number(value);
    else throw new Error("Opción no admitida: " + token);
    index += 1;
  }
  return options;
}

export async function runCrossSourceOwnedOverlapCli(argv = process.argv.slice(2), io = process) {
  const options = parseArguments(argv);
  if (options.help) {
    io.stdout.write(
      "DATA-134 — auditoría de coincidencias entre escritos propios y corpus externos privados\n" +
      "Uso: node scripts/audit-cross-source-owned-overlap.mjs [--data-root PATH] [--private-training-root PATH]\n" +
      "  [--registry PATH] [--output PATH] [--minimum-embedded-code-points N] [--no-report]\n" +
      "Lee solo prepared-training.jsonl de fuentes auxiliares registradas y los JSONL original-written-*.\n" +
      "El informe agregado no contiene textos, IDs, hashes individuales, excerpts ni rutas privadas.\n" +
      "Sin corpus privado el resultado es not-run, nunca una aprobación de ausencia de solapamiento.\n"
    );
    return 0;
  }
  const report = await auditCrossSourceOwnedOverlap(options);
  io.stdout.write(JSON.stringify({
    reportId: report.reportId,
    status: report.status,
    ownedDocuments: report.inventory.ownedDocumentCount,
    externalRecords: report.inventory.externalRecordCount,
    exactMatchPairs: report.overlap.exactMatchPairs,
    embeddedSentenceCandidatePairs: report.overlap.embeddedSentenceCandidatePairs,
    output: options.writeReport ? options.reportPath : null
  }) + "\n");
  return report.status === "needs-manual-review" ? 3 : 0;
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  runCrossSourceOwnedOverlapCli().then(code => { process.exitCode = code; }).catch(error => {
    process.stderr.write((error instanceof Error ? error.message : "Error desconocido de DATA-134.") + "\n");
    process.exitCode = 2;
  });
}
