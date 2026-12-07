/**
 * DATA-30 external training source policy.
 * This policy is separate from the closed RUNTIME-30 literary allowlist.
 * Only source families explicitly admitted by the Area 2 registry can pass.
 */
import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";

export const AREA2_EXTERNAL_DATA_POLICY_ID = "OWNER-LICENSED-EXTERNAL-DATA-2026-12-04";
const REGISTRY_PATH = resolve(dirname(fileURLToPath(import.meta.url)), "../data/external-training-sources/registry.json");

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

/** Admit only a source family whose current registry status permits this exact operation. */
export function assertArea2ExternalDatasetAllowed(datasetId, operation = "training") {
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
    const expectedUrl = "https://downloads.tatoeba.org/exports/sentences_CC0.csv";
    const allowed = ["metadata-review", "text-import", "training", "evaluation"];
    if (source.status !== "approved-cc0-only-current-export" ||
        source.datasetUrl !== expectedUrl || source.license !== "CC0-1.0" ||
        !source.currentIntakeApproval ||
        source.currentIntakeApproval.sourceUrl !== expectedUrl ||
        source.currentIntakeApproval.license !== "CC0-1.0" ||
        source.currentIntakeApproval.scope !== "freshly-downloaded-current-export-only" ||
        !Array.isArray(source.currentIntakeApproval.allowedOperations) ||
        !allowed.every(item => source.currentIntakeApproval.allowedOperations.includes(item)) ||
        !Array.isArray(source.currentIntakeApproval.requiredEvidence) ||
        !["downloaded-export-sha256", "dataset-version-date", "per-record-sentence-id",
          "per-record-source-url", "per-record-text-sha256", "private-prepared-jsonl"]
          .every(item => source.currentIntakeApproval.requiredEvidence.includes(item))) {
      throw new Error("Tatoeba current-export CC0 source-specific approval is incomplete or has changed.");
    }
    if (!allowed.includes(operation)) {
      throw new Error("Tatoeba operation is outside its approved CC0-only scope.");
    }
    return Object.freeze({ policyId: AREA2_EXTERNAL_DATA_POLICY_ID, datasetId, license: "CC0-1.0", operation });
  }
  // PleIAs full-text access remains blocked by the provider's row-group limit.
  throw new Error("DATA-30 source is not currently admitted for full-text acquisition/training: " + datasetId);
}

/** Validate freshly prepared Tatoeba CC0 records again at the training boundary. */
export function assertArea2TatoebaCc0PreparedRecords(records) {
  assertArea2ExternalDatasetAllowed("tatoeba-cc0", "training");
  if (!Array.isArray(records) || records.length === 0) {
    throw new Error("Tatoeba CC0 training requires a non-empty freshly prepared private record set.");
  }
  const versions = new Set();
  for (const record of records) {
    if (!record || record.datasetId !== "tatoeba-cc0" ||
        typeof record.datasetVersion !== "string" || !/^[0-9]{4}-[0-9]{2}-[0-9]{2}$/u.test(record.datasetVersion) ||
        record.license !== "cc0-1.0" || record.textType !== "sentence" ||
        record.audioIncluded !== false || record.speakerMetadataIncluded !== false ||
        record.languageTagWasExplicit !== false ||
        typeof record.languageTag !== "string" || !record.languageTag ||
        record.languageTag !== record.baseLanguage ||
        typeof record.sourceRecordId !== "string" || !/^[0-9]+$/u.test(record.sourceRecordId) ||
        typeof record.text !== "string" || !record.text.trim()) {
      throw new Error("Prepared Tatoeba record is outside the exact base-language CC0-only sentence schema.");
    }
    let url;
    try { url = new URL(record.sourceUrl); } catch { throw new Error("Prepared Tatoeba record has no valid sentence URL."); }
    if (url.protocol !== "https:" || url.hostname !== "tatoeba.org" ||
        !(url.pathname.split("/").length === 5 && url.pathname.split("/")[1] === "en" && url.pathname.split("/")[2] === "sentences" && url.pathname.split("/")[3] === "show" && /^[0-9]+$/u.test(url.pathname.split("/")[4])) || url.search || url.hash ||
        url.pathname.split("/").at(-1) !== record.sourceRecordId) {
      throw new Error("Prepared Tatoeba sentence URL does not match its source sentence ID.");
    }
    const actualHash = createHash("sha256").update(record.text, "utf8").digest("hex");
    if (record.textSha256 !== actualHash) {
      throw new Error("Prepared Tatoeba sentence SHA-256 does not match its private text.");
    }
    versions.add(record.datasetVersion);
  }
  if (versions.size !== 1) throw new Error("Tatoeba training cannot mix multiple weekly export versions.");
  return true;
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
