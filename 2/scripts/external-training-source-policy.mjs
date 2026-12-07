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
  // PleIAs full-text access is still blocked by the row-group limit; Tatoeba's
  // old provisional import is historical and is not reusable under this policy.
  throw new Error("DATA-30 source is not currently admitted for full-text acquisition/training: " + datasetId);
}

/** Validate private prepared records again at the training boundary. */
export function assertArea2CommonVoicePreparedRecords(records, { allowedTags } = {}) {
  assertArea2ExternalDatasetAllowed("mozilla-common-voice", "training");
  if (!Array.isArray(records) || records.length === 0) {
    throw new Error("Common Voice training requires a non-empty private prepared-record set.");
  }
  if (!Array.isArray(allowedTags) || allowedTags.length !== 97 ||
      allowedTags.some(tag => typeof tag !== "string" ||
        !/^[a-z]{2,3}(?:-[a-z0-9]{2,8})*$/iu.test(tag)) ||
      new Set(allowedTags).size !== 97) {
    throw new Error("Common Voice training requires the complete, exact, unique 97-tag DATA-30 allowlist.");
  }
  const targetRegistryPath = resolve(dirname(fileURLToPath(import.meta.url)), "../data/source-corpus-intake/target-registry.json");
  const targetRegistry = JSON.parse(readFileSync(targetRegistryPath, "utf8"));
  if (targetRegistry?.schemaVersion !== "1.0.0" ||
      targetRegistry?.registryId !== "AREA2-OWN-SOURCE-CORPUS-TARGETS-30-97" ||
      targetRegistry?.purpose !== "target-configuration-only-no-corpus" ||
      targetRegistry?.requiredLanguageCount !== 30 ||
      targetRegistry?.requiredVariantCount !== 97 ||
      !Array.isArray(targetRegistry.languages) || targetRegistry.languages.length !== 30) {
    throw new Error("Common Voice training cannot verify the canonical DATA-30 target registry.");
  }
  const canonicalTags = targetRegistry.languages.flatMap(language => language.targetVariantTags ?? []);
  if (canonicalTags.length !== 97 || new Set(canonicalTags).size !== 97 ||
      canonicalTags.some(tag => typeof tag !== "string" || !/^[a-z]{2,3}(?:-[a-z0-9]{2,8})*$/iu.test(tag)) ||
      canonicalTags.some((tag, index) => tag !== allowedTags[index])) {
    throw new Error("Common Voice training allowlist does not exactly match the canonical DATA-30 97-tag registry.");
  }
  const allowedTagSet = new Set(canonicalTags);
  for (const record of records) {
    const primaryLanguage = typeof record?.languageTag === "string"
      ? record.languageTag.split("-")[0].toLowerCase() : "";
    const expectedBaseLanguage = primaryLanguage === "nb" || primaryLanguage === "nn"
      ? "no" : primaryLanguage;
    if (!record || record.datasetId !== "mozilla-common-voice" ||
        record.datasetVersion !== "v27.0" || record.license !== "cc0-1.0" ||
        record.textType !== "sentence" || record.audioIncluded !== false ||
        record.speakerMetadataIncluded !== false ||
        typeof record.languageTag !== "string" || !allowedTagSet.has(record.languageTag) ||
        record.languageTagWasExplicit !== true || record.sourceLanguageCode !== record.languageTag ||
        record.baseLanguage !== expectedBaseLanguage ||
        typeof record.text !== "string" || record.text.length === 0) {
      throw new Error("Prepared record is outside the approved Common Voice v27.0 CC0 exact-tag sentence-only schema.");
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
