/**
 * DATA-30 external training source policy.
 * This policy is separate from the closed RUNTIME-30 literary allowlist.
 * Only source families explicitly admitted by the Area 2 registry can pass.
 */
import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import {
  INDICCORP_V2_COMMIT,
  INDICCORP_V2_LANGUAGES,
  INDICCORP_V2_REPOSITORY,
  INDICCORP_V2_SOURCE_ID,
  INDICCORP_V2_LICENSE
} from "./prepare-indiccorp-v2-training-corpus.mjs";

export const AREA2_EXTERNAL_DATA_POLICY_ID = "OWNER-LICENSED-EXTERNAL-DATA-2026-12-04";
const REGISTRY_PATH = resolve(dirname(fileURLToPath(import.meta.url)), "../data/external-training-sources/registry.json");

function isValidIndicTrainingText(language, text) {
  const spec = INDICCORP_V2_LANGUAGES[language];
  if (!spec || typeof text !== "string" || text !== text.normalize("NFC").trim()) return false;
  const points = Array.from(text);
  if (points.length < 80 || points.length > 12000) return false;
  if (/[\w.+-]+@[\w.-]+\.[A-Za-z]{2,}/u.test(text) ||
      /(?:\+\d{1,3}[\s().-]*)?(?:\d[\s().-]*){9,}/u.test(text)) return false;
  let letters = 0;
  let scriptLetters = 0;
  for (const character of points) {
    if (!/\p{L}/u.test(character)) continue;
    letters += 1;
    const point = character.codePointAt(0);
    if (spec.ranges.some(([start, end]) => point >= start && point <= end)) {
      scriptLetters += 1;
    }
  }
  return scriptLetters >= 30 && scriptLetters / Math.max(1, letters) >= 0.35;
}

function loadRegistry() {
  const registry = JSON.parse(readFileSync(REGISTRY_PATH, "utf8"));
  if (registry?.schemaVersion !== "1.0.0" ||
      registry?.registryId !== "AREA2-EXTERNAL-TRAINING-SOURCES" ||
      registry?.purpose !== "training-only-not-product-corpus" ||
      !Array.isArray(registry.sources)) {
    throw new Error("DATA-30 external source registry is invalid.");
  }
  return registry;
}

export function isTatoebaFreshRetrievalDate(value) {
  if (typeof value !== "string" || !/^\d{4}-\d{2}-\d{2}$/u.test(value)) return false;
  const date = new Date(value + "T00:00:00.000Z");
  return Number.isFinite(date.getTime()) &&
    date.toISOString().slice(0, 10) === value &&
    value >= "2026-12-08";
}

/** Admit only a source family whose current registry status permits this exact operation. */
export function assertArea2ExternalDatasetAllowed(datasetId, operation = "training", options = {}) {
  const registry = loadRegistry();
  const source = registry.sources.find(item => item?.datasetId === datasetId);
  if (!source) throw new Error("DATA-30 external dataset is not registered: " + datasetId);
  if (datasetId === "mozilla-common-voice") {
    if (source.status !== "approved-text-only-bulk-directory-import" ||
        source.verifiedRelease !== "v27.0" ||
        source.license !== "CC0-1.0" ||
        !Array.isArray(source.importFields) || source.importFields.length !== 1 ||
        source.importFields[0] !== "sentence" ||
        source.requiresPerLocaleDatasetManifest !== true ||
        !Array.isArray(source.excludedFields) ||
        !["audio", "client_id", "age", "gender"].every(field => source.excludedFields.includes(field))) {
      throw new Error("Common Voice source-specific approval is incomplete or has changed.");
    }
    if (!["metadata-review", "text-import", "training", "evaluation"].includes(operation)) {
      throw new Error("Common Voice operation is outside its approved text-only scope.");
    }
    return Object.freeze({ policyId: AREA2_EXTERNAL_DATA_POLICY_ID, datasetId, release: "v27.0", license: "CC0-1.0", operation });
  }
  if (datasetId === "wikimedia-wikisource") {
    if (source.status !== "approved-with-per-work-license-review" ||
        source.rightsReviewPolicy !== "per-work-and-jurisdiction-not-site-wide" ||
        !Array.isArray(source.defaultAllowedLicenses) ||
        !["public-domain", "cc0-1.0"].every(license => source.defaultAllowedLicenses.includes(license))) {
      throw new Error("Wikisource source-specific approval is incomplete or has changed.");
    }
    if (!["metadata-review", "text-import", "training", "evaluation"].includes(operation)) {
      throw new Error("Wikisource operation is outside its approved per-work scope.");
    }
    return Object.freeze({ policyId: AREA2_EXTERNAL_DATA_POLICY_ID, datasetId, operation });
  }
  if (datasetId === "tatoeba-cc0") {
    if (source.status !== "approved-fresh-cc0-only-export" ||
        source.license !== "CC0-1.0" ||
        source.datasetUrl !== "https://downloads.tatoeba.org/exports/sentences_CC0.csv" ||
        source.provenance !== "official Tatoeba weekly CC0-only sentence export" ||
        !Array.isArray(source.restrictions) ||
        !source.restrictions.includes("CC0-only file; do not substitute the general CC-BY export") ||
        !source.restrictions.includes("no audio, usernames, or demographic metadata")) {
      throw new Error("Tatoeba fresh CC0 source-specific approval is incomplete or has changed.");
    }
    if (source.freshImportPolicy?.allowedOperation !== "fresh-text-import-and-train-only-neural-models" ||
        !["text-import", "training"].includes(operation)) {
      throw new Error("Tatoeba permits only a fresh official CC0 text import and train-only neural-model use.");
    }
    const version = options && options.datasetVersion;
    const versionDate = typeof version === "string" && /^\d{4}-\d{2}-\d{2}$/u.test(version)
      ? new Date(version + "T00:00:00.000Z")
      : null;
    const versionIsCalendarDate = versionDate !== null &&
      Number.isFinite(versionDate.getTime()) &&
      versionDate.toISOString().slice(0, 10) === version;
    if (!versionIsCalendarDate || version < "2026-12-08") {
      throw new Error("Tatoeba requires a valid ISO retrieval date on or after 2026-12-08.");
    }
    const previousImport = source.lastImport?.datasetVersion === version ? source.lastImport : null;
    let pinnedSnapshot = null;
    if (previousImport) {
      if (previousImport.license !== "CC0-1.0" ||
          previousImport.sourceSnapshotDate !== "2026-12-05" ||
          previousImport.sourceSnapshotTimestamp !== "2026-12-05T06:10:00.000Z" ||
          previousImport.sourceSnapshotDateEvidenceUrl !== "https://downloads.tatoeba.org/exports/" ||
          !Number.isSafeInteger(previousImport.sourceBytes) || previousImport.sourceBytes <= 0 ||
          !Number.isSafeInteger(previousImport.acceptedDocuments) || previousImport.acceptedDocuments <= 0 ||
          !Number.isSafeInteger(previousImport.acceptedLanguageCount) || previousImport.acceptedLanguageCount <= 0 ||
          typeof previousImport.exportSha256 !== "string" || !/^[a-f0-9]{64}$/u.test(previousImport.exportSha256)) {
        throw new Error("Tatoeba pinned snapshot reconstruction metadata is incomplete or inconsistent.");
      }
      pinnedSnapshot = Object.freeze({
        snapshotDate: previousImport.sourceSnapshotDate,
        snapshotTimestamp: previousImport.sourceSnapshotTimestamp,
        expectedSha256: previousImport.exportSha256,
        expectedBytes: previousImport.sourceBytes,
        acceptedDocuments: previousImport.acceptedDocuments,
        acceptedLanguageCount: previousImport.acceptedLanguageCount
      });
    }
    return Object.freeze({
      policyId: AREA2_EXTERNAL_DATA_POLICY_ID, datasetId, release: version,
      license: "CC0-1.0", operation, historicalArtifactsReusable: false,
      snapshotMode: pinnedSnapshot ? "historical-pinned-reconstruction" : "fresh-official-export",
      pinnedSnapshot
    });
  }
  if (datasetId === INDICCORP_V2_SOURCE_ID) {
    const expectedFiles = Object.entries(INDICCORP_V2_LANGUAGES).map(([language, file]) => ({
      language, path: file.path, blobSha1: file.blobSha1, sizeBytes: file.sizeBytes, expectedNonemptyLines: 5000
    }));
    if (source.status !== "approved-pinned-cc0-subset-train-only" ||
        source.pinnedRevision !== INDICCORP_V2_COMMIT ||
        source.license !== "CC0-1.0" ||
        source.datasetUrl !== "https://github.com/" + INDICCORP_V2_REPOSITORY ||
        source.upstreamDatasetUrl !== "https://huggingface.co/datasets/ai4bharat/IndicCorpV2" ||
        source.trainingEligibility !== "train-only-after-commit-tree-blob-and-record-gates" ||
        source.evaluationUse !== false ||
        source.productRuntimeIntake !== false ||
        JSON.stringify(source.expectedFiles) !== JSON.stringify(expectedFiles)) {
      throw new Error("IndicCorpV2 source-specific pinned CC0 approval is incomplete or has changed.");
    }
    if (!["metadata-review", "text-import", "training"].includes(operation)) {
      throw new Error("IndicCorpV2 subset is train-only and does not allow this operation.");
    }
    const version = options && options.datasetVersion;
    if (version !== INDICCORP_V2_COMMIT) {
      throw new Error("IndicCorpV2 requires the exact immutable subset commit.");
    }
    return Object.freeze({
      policyId: AREA2_EXTERNAL_DATA_POLICY_ID,
      datasetId,
      release: INDICCORP_V2_COMMIT,
      license: INDICCORP_V2_LICENSE,
      operation,
      trainingOnly: true,
      evaluationAllowed: false
    });
  }
  if (datasetId === "wikimedia-wikipedia") {
    if (source.status !== "approved-per-wiki-cc-by-sa-3.0-or-4.0-text-only" ||
        source.datasetUrl !== "https://www.wikipedia.org/" ||
        source.trainingEligibility !== "train-only-after-site-license-and-revision-hash-gates" ||
        source.evaluationUse !== false || source.productRuntimeIntake !== false ||
        source.data30InventoryEffect !== "none" ||
        !Array.isArray(source.supportedLicenses) ||
        JSON.stringify([...source.supportedLicenses].sort()) !== JSON.stringify(["cc-by-sa-3.0", "cc-by-sa-4.0"])) {
      throw new Error("Wikipedia source-specific CC BY-SA approval is incomplete or has changed.");
    }
    if (!["metadata-review", "text-import", "training"].includes(operation)) {
      throw new Error("Wikipedia is train-only and does not allow this operation.");
    }
    return Object.freeze({
      policyId: AREA2_EXTERNAL_DATA_POLICY_ID,
      datasetId,
      supportedLicenses: [...source.supportedLicenses],
      operation,
      trainingOnly: true,
      evaluationAllowed: false,
      attributionRequired: true
    });
  }
  // PleIAs full-text access remains blocked by the verified row-group limit.
  throw new Error("DATA-30 source is not currently admitted for full-text acquisition/training: " + datasetId);
}

/** Validate private prepared records again at the training boundary. */
export function assertArea2CommonVoicePreparedRecords(records) {
  assertArea2ExternalDatasetAllowed("mozilla-common-voice", "training");
  if (!Array.isArray(records) || records.length === 0) {
    throw new Error("Common Voice training requires a non-empty private prepared-record set.");
  }
  for (const record of records) {
    if (!record || record.datasetId !== "mozilla-common-voice" ||
        record.datasetVersion !== "v27.0" || record.license !== "cc0-1.0" ||
        record.textType !== "sentence" || record.audioIncluded !== false ||
        record.speakerMetadataIncluded !== false ||
        typeof record.languageTag !== "string" || !record.languageTag.trim() ||
        typeof record.text !== "string" || record.text.length === 0) {
      throw new Error("Prepared record is outside the approved Common Voice v27.0 CC0 sentence-only schema.");
    }
    let url;
    try { url = new URL(record.sourceUrl); } catch { throw new Error("Prepared Common Voice record has no valid source URL."); }
    if (url.protocol !== "https:" || url.hostname !== "mozilladatacollective.com" ||
        !/^\/datasets\/[A-Za-z0-9_-]+\/?$/u.test(url.pathname) || url.search || url.hash) {
      throw new Error("Prepared Common Voice record source URL is not an exact official dataset page.");
    }
    const actualHash = createHash("sha256").update(record.text, "utf8").digest("hex");
    if (record.textSha256 !== actualHash) {
      throw new Error("Prepared Common Voice record text SHA-256 does not match its private text.");
    }
  }
  return true;
}

/** Validate the exact release and per-locale CC0 declaration before Common Voice text is read. */
export function assertArea2CommonVoiceLocaleAttestation({ languageTag, datasetUrl, license, release }) {
  assertArea2ExternalDatasetAllowed("mozilla-common-voice", "text-import");
  if (release !== "v27.0" || license !== "CC0-1.0" ||
      typeof languageTag !== "string" || !languageTag.trim()) {
    throw new Error("Common Voice requires an exact v27.0 locale attestation with CC0-1.0.");
  }
  let url;
  try { url = new URL(datasetUrl); } catch { throw new Error("Common Voice locale evidence URL is invalid."); }
  if (url.protocol !== "https:" || url.hostname !== "mozilladatacollective.com" ||
      !/^\/datasets\/[A-Za-z0-9_-]+\/?$/u.test(url.pathname) || url.search || url.hash) {
    throw new Error("Common Voice locale evidence must be an exact official Mozilla Data Collective dataset page.");
  }
  return true;
}

/** Revalidate all private IndicCorpV2 records at the actual neural-training boundary. */
export function assertArea2IndicCorpV2PreparedRecords(records, { minDocumentsPerLanguage = 32 } = {}) {
  assertArea2ExternalDatasetAllowed(INDICCORP_V2_SOURCE_ID, "training", {
    datasetVersion: INDICCORP_V2_COMMIT
  });
  if (!Array.isArray(records) || records.length === 0) {
    throw new Error("IndicCorpV2 training requires a non-empty private prepared-record set.");
  }
  if (!Number.isSafeInteger(minDocumentsPerLanguage) || minDocumentsPerLanguage < 1 ||
      minDocumentsPerLanguage > 5000) {
    throw new RangeError("IndicCorpV2 minimum per-language document count is invalid.");
  }
  const byLanguage = new Map();
  const seenRecordIds = new Set();
  const seenTextHashes = new Set();
  const seenSourceLines = new Set();
  const sourceFileHashes = new Map();
  for (const record of records) {
    const file = INDICCORP_V2_LANGUAGES[record?.language];
    const expectedUrl = file
      ? "https://github.com/" + INDICCORP_V2_REPOSITORY + "/blob/" +
        INDICCORP_V2_COMMIT + "/" + file.path
      : "";
    const expectedSourceRecordId = file && typeof record?.sourceLineNumber === "number" &&
      typeof record?.textSha256 === "string"
      ? createHash("sha256").update(INDICCORP_V2_SOURCE_ID + "|" +
        INDICCORP_V2_COMMIT + "|" + record.language + "|" + record.sourceLineNumber + "|" +
        record.textSha256).digest("hex")
      : "";
    if (!file || record.datasetId !== INDICCORP_V2_SOURCE_ID ||
        record.upstreamDatasetId !== "ai4bharat/IndicCorpV2" ||
        record.datasetVersion !== INDICCORP_V2_COMMIT ||
        record.sourceCommitSha !== INDICCORP_V2_COMMIT ||
        record.license !== "cc0-1.0" || record.sourceId !== INDICCORP_V2_SOURCE_ID ||
        record.sourcePath !== file.path || record.sourceUrl !== expectedUrl ||
        record.sourceBlobSha1 !== file.blobSha1 ||
        !/^[a-f0-9]{64}$/u.test(record.sourceFileSha256 ?? "") ||
        !Number.isSafeInteger(record.sourceLineNumber) || record.sourceLineNumber < 1 ||
        record.sourceLineNumber > 5000 ||
        record.variant !== record.language ||
        record.split !== "train" || record.sampleLimit !== 8 ||
        !isValidIndicTrainingText(record.language, record.text) ||
        record.textSha256 !== createHash("sha256").update(record.text, "utf8").digest("hex") ||
        typeof record.documentId !== "string" ||
        record.documentId !== record.sourceRecordId ||
        record.sourceRecordId !== expectedSourceRecordId ||
        !/^[a-f0-9]{64}$/u.test(record.sourceRecordId ?? "")) {
      throw new Error("IndicCorpV2 prepared record violates its pinned CC0, exact-language, source or train-only schema.");
    }
    const sourceLineKey = record.language + "|" + record.sourceLineNumber;
    if (seenRecordIds.has(record.sourceRecordId) || seenTextHashes.has(record.textSha256) ||
        seenSourceLines.has(sourceLineKey)) {
      throw new Error("IndicCorpV2 prepared corpus contains a duplicate record, text or source line.");
    }
    const priorFileHash = sourceFileHashes.get(record.language);
    if (priorFileHash && priorFileHash !== record.sourceFileSha256) {
      throw new Error("IndicCorpV2 records for " + record.language + " disagree on the pinned source file SHA-256.");
    }
    sourceFileHashes.set(record.language, record.sourceFileSha256);
    seenRecordIds.add(record.sourceRecordId);
    seenTextHashes.add(record.textSha256);
    seenSourceLines.add(sourceLineKey);
    byLanguage.set(record.language, (byLanguage.get(record.language) ?? 0) + 1);
  }
  for (const language of Object.keys(INDICCORP_V2_LANGUAGES)) {
    if ((byLanguage.get(language) ?? 0) < minDocumentsPerLanguage) {
      throw new Error("IndicCorpV2 has insufficient train-only documents for " + language + ".");
    }
  }
  if (byLanguage.size !== 4) {
    throw new Error("IndicCorpV2 must contribute exactly bn, hi, ta and ur, with no inferred regional tags.");
  }
  return true;
}


const WIKIPEDIA_BASE_LANGUAGES = Object.freeze([
  "ar", "bn", "cs", "da", "de", "el", "en", "es", "fa", "fr",
  "he", "hi", "id", "it", "ja", "ko", "nl", "no", "pl", "pt",
  "ro", "ru", "sv", "ta", "th", "tr", "uk", "ur", "vi", "zh"
]);

function isWikipediaCalendarDate(value) {
  if (typeof value !== "string" || !/^\d{4}-\d{2}-\d{2}$/u.test(value)) return false;
  const date = new Date(value + "T00:00:00.000Z");
  return Number.isFinite(date.getTime()) && date.toISOString().slice(0, 10) === value;
}

/** Revalidate every private Wikipedia record at the actual neural-training boundary. */
export function assertArea2WikipediaPreparedRecords(records, {
  requireAllBaseLanguages = true
} = {}) {
  assertArea2ExternalDatasetAllowed("wikimedia-wikipedia", "training");
  if (typeof requireAllBaseLanguages !== "boolean") {
    throw new TypeError("requireAllBaseLanguages must be a boolean.");
  }
  if (!Array.isArray(records) || records.length < (requireAllBaseLanguages ? 30 : 1)) {
    throw new Error(requireAllBaseLanguages
      ? "Wikipedia training requires at least one private article introduction for each of the 30 base languages."
      : "Partial Wikipedia training requires at least one private, approved article introduction.");
  }
  const seenDocuments = new Set();
  const seenTexts = new Set();
  const languages = new Set();
  for (const record of records) {
    const language = record?.baseLanguage;
    const revisionId = record?.revisionId;
    const version = record?.license === "cc-by-sa-3.0" ? "3.0" :
      record?.license === "cc-by-sa-4.0" ? "4.0" : null;
    const expectedLicenseUrl = version
      ? "https://creativecommons.org/licenses/by-sa/" + version + "/"
      : "";
    const expectedDocumentId = Number.isSafeInteger(record?.pageId) && Number.isSafeInteger(revisionId)
      ? "wikipedia-" + language + "-" + record.pageId + "-" + revisionId
      : "";
    const expectedTextSha256 = typeof record?.text === "string"
      ? createHash("sha256").update(record.text, "utf8").digest("hex")
      : "";
    const validRawExtractIntegrity = /^[a-f0-9]{64}$/u.test(record?.rawExtractSha256 ?? "") &&
      Array.isArray(record?.textTransformations) &&
      (record.textTransformations.length === 0
        ? record.rawExtractSha256 === expectedTextSha256
        : record.textTransformations.length === 1 &&
          record.textTransformations[0] === "trim-boundary-whitespace" &&
          record.rawExtractSha256 !== expectedTextSha256);
    const expectedSourceRecordId = expectedTextSha256 && expectedDocumentId
      ? createHash("sha256").update("wikimedia-wikipedia|" + language + "|" +
        record.pageId + "|" + revisionId + "|" + expectedTextSha256).digest("hex")
      : "";
    let sourceUrl, revisionUrl, attributionUrl;
    try {
      sourceUrl = new URL(record?.sourceUrl);
      revisionUrl = new URL(record?.revisionUrl);
      attributionUrl = new URL(record?.attributionUrl);
    } catch {
      throw new Error("Wikipedia prepared record has an invalid source or attribution URL.");
    }
    const textPoints = typeof record?.text === "string" ? Array.from(record.text) : [];
    const letterCount = textPoints.filter(character => /\p{L}/u.test(character)).length;
    const validText = typeof record?.text === "string" &&
      record.text === record.text.trim() && textPoints.length >= 120 &&
      textPoints.length <= 20_000 && letterCount >= 60 &&
      letterCount / Math.max(1, textPoints.length) >= 0.25 &&
      !/[\w.+-]+@[\w.-]+\.[A-Za-z]{2,}/u.test(record.text) &&
      !/(?:\+\d{1,3}[\s().-]*)?(?:\d[\s().-]*){9,}/u.test(record.text);
    const validRights = version !== null &&
      record.licenseUrl === expectedLicenseUrl &&
      typeof record.siteRightsText === "string" &&
      /attribution[\s-]*sharealike/iu.test(record.siteRightsText) &&
      new URL(record.licenseUrl).hostname === "creativecommons.org";
    const validRevision = Number.isSafeInteger(record.pageId) && record.pageId > 0 &&
      Number.isSafeInteger(revisionId) && revisionId > 0 &&
      typeof record.revisionTimestamp === "string" &&
      Number.isFinite(Date.parse(record.revisionTimestamp)) &&
      /^[a-f0-9]{40}$/u.test(record.sourceRevisionSha1 ?? "");
    const expectedSourceLanguageMapping = record?.sourceWikiLanguageCode === language
      ? "exact-wiki-language-code"
      : language === "no" && record?.sourceWikiLanguageCode === "nb"
        ? "no-base-to-nb-wikipedia-content-language"
        : null;
    const validLanguage = WIKIPEDIA_BASE_LANGUAGES.includes(language) &&
      record.languageTag === language && record.languageTagWasExplicit === false &&
      expectedSourceLanguageMapping !== null &&
      record.sourceLanguageMapping === expectedSourceLanguageMapping;
    const validAttribution = sourceUrl.protocol === "https:" &&
      sourceUrl.hostname === language + ".wikipedia.org" &&
      sourceUrl.pathname.startsWith("/wiki/") && !sourceUrl.hash &&
      revisionUrl.protocol === "https:" &&
      revisionUrl.hostname === sourceUrl.hostname &&
      revisionUrl.pathname === sourceUrl.pathname &&
      revisionUrl.searchParams.get("oldid") === String(revisionId) &&
      attributionUrl.protocol === "https:" &&
      attributionUrl.hostname === sourceUrl.hostname &&
      attributionUrl.pathname === "/w/index.php" &&
      attributionUrl.searchParams.get("action") === "history" &&
      typeof record.pageTitle === "string" && record.pageTitle.trim().length > 0 &&
      record.pageTitle.trim() === record.pageTitle &&
      attributionUrl.searchParams.get("title") === record.pageTitle;
    if (!record || record.datasetId !== "wikimedia-wikipedia" ||
        record.sourceId !== "wikimedia-wikipedia" ||
        !isWikipediaCalendarDate(record.datasetVersion) ||
        typeof record.retrievedAt !== "string" ||
        !Number.isFinite(Date.parse(record.retrievedAt)) ||
        record.retrievedAt.slice(0, 10) !== record.datasetVersion ||
        record.split !== "train" || record.textType !== "article-introduction" ||
        record.sampleLimit !== 8 || record.attributionMethod !== "wikipedia-page-history-link" ||
        !validLanguage || !validText || !validRights || !validRevision || !validAttribution ||
        record.documentId !== expectedDocumentId ||
        record.sourceRecordId !== expectedSourceRecordId ||
        record.textSha256 !== expectedTextSha256 ||
        !validRawExtractIntegrity) {
      throw new Error("Wikipedia prepared record violates its CC BY-SA, language, revision, attribution, integrity or train-only schema.");
    }
    if (seenDocuments.has(record.documentId) || seenTexts.has(record.textSha256)) {
      throw new Error("Wikipedia prepared corpus contains duplicate page revisions or text.");
    }
    seenDocuments.add(record.documentId);
    seenTexts.add(record.textSha256);
    languages.add(language);
  }
  const missing = WIKIPEDIA_BASE_LANGUAGES.filter(language => !languages.has(language));
  if (requireAllBaseLanguages && (languages.size !== 30 || missing.length > 0)) {
    throw new Error("Wikipedia prepared corpus must contain exact base-language coverage 30/30: " + missing.join(", "));
  }
  if (languages.size === 0 || [...languages].some(language => !WIKIPEDIA_BASE_LANGUAGES.includes(language))) {
    throw new Error("Wikipedia prepared corpus contains no approved DATA-30 base language or an unsupported language.");
  }
  return true;
}
