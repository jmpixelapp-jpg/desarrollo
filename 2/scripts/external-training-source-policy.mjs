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
  if (datasetId === "mozilla-common-voice") {
    throw new Error("Mozilla Common Voice is rejected by the project owner; no account, token, terms acceptance or data acquisition is permitted.");
  }
  const registry = loadRegistry();
  const source = registry.sources.find(item => item?.datasetId === datasetId);
  if (!source) throw new Error("DATA-30 external dataset is not registered: " + datasetId);
  if (datasetId === "pleias-common-corpus") {
    if (!source.status?.startsWith("source-rights-approved; pinned-full-shard-acquisition-adapter-added;") ||
        source.pinnedRevision !== "307910e4c5d040d6f318e6edf2a2b97849155771" ||
        source.pinnedShard?.path !== "common_corpus_8/subset_72_10.parquet" ||
        source.pinnedShard?.sizeBytes !== 388062153 ||
        source.pinnedShard?.lfsOid !== "ca6e32a445a4004f246ce03a8d2cc4a64573ed4fb1da7512af822ee92b620055" ||
        source.acquisitionMode !== "full pinned Parquet shard download with full SHA-256 verification, per-row exact Public Domain or CC0 filtering (US federal PD excluded), no Dataset Viewer or Mozilla credentials" ||
        !Array.isArray(source.defaultAllowedLicenses) ||
        !["public-domain", "cc0-1.0"].every(license => source.defaultAllowedLicenses.includes(license))) {
      throw new Error("PleIAs Public Domain/CC0 shard approval or immutable source pin is incomplete.");
    }
    if (!["metadata-review", "training-pinned-shard"].includes(operation)) {
      throw new Error("PleIAs operation is outside its pinned Public Domain/CC0 Parquet-shard scope.");
    }
    return Object.freeze({ policyId: AREA2_EXTERNAL_DATA_POLICY_ID, datasetId, revision: source.pinnedRevision, license: "public-domain-or-CC0-per-row", operation });
  }
  if (datasetId === "pd-text-corpus-bible") {
    if (!source.status?.startsWith("source-rights-approved; pinned-edition-manifest;") ||
        source.pinnedRevision !== "0bf4ed97ed6f115a37d9254d75f94bf97d0eab92" ||
        source.acquisitionMode !== "Git sparse-checkout of only seven pinned Public Domain/CC0 edition directories; per-edition index and README rights verification; exact commit; no CC-BY or rights-uncertain editions" ||
        JSON.stringify(source.allowedEditionCodes) !== JSON.stringify(["en","en-bsb","zh-Hant","zh-Hans","de","fr","es"]) ||
        !Array.isArray(source.rightsEvidence) ||
        !source.rightsEvidence.includes("https://github.com/sangchy1972/pd-text-corpus/blob/0bf4ed97ed6f115a37d9254d75f94bf97d0eab92/README.md")) {
      throw new Error("PD Bible corpus per-edition rights approval or immutable commit pin is incomplete.");
    }
    if (!["metadata-review", "training-pinned-commit"].includes(operation)) {
      throw new Error("PD Bible corpus operation is outside its pinned per-edition Public Domain/CC0 scope.");
    }
    return Object.freeze({ policyId: AREA2_EXTERNAL_DATA_POLICY_ID, datasetId, revision: source.pinnedRevision, license: "per-edition-public-domain-or-CC0-1.0", operation });
  }
  if (datasetId === "midvash-bible-data-pd") {
    if (!source.status?.startsWith("source-rights-approved; per-version-public-domain; sourceVerified-true-only;") ||
        source.pinnedRevision !== "9586bd8228a747962df1ee8692730422fb7eb2ec" ||
        source.acquisitionMode !== "Git sparse checkout of only 18 pinned version directories with metadata license=public-domain and sourceVerified=true; verify metadata, SOURCES.md and DATA-LICENSE.md; exclude CC-BY, unverified and jurisdictionally uncertain editions" ||
        !Array.isArray(source.allowedEditionCodes) || source.allowedEditionCodes.length !== 18 ||
        !Array.isArray(source.rightsEvidence) ||
        !source.rightsEvidence.includes("https://github.com/midvash/bible-data/blob/9586bd8228a747962df1ee8692730422fb7eb2ec/SOURCES.md")) {
      throw new Error("midvash Bible source requires the exact pinned, source-verified Public Domain edition allowlist.");
    }
    if (!["metadata-review", "training-pinned-commit"].includes(operation)) {
      throw new Error("midvash Bible source operation is outside its source-verified Public Domain scope.");
    }
    return Object.freeze({ policyId: AREA2_EXTERNAL_DATA_POLICY_ID, datasetId, revision: source.pinnedRevision, license: "per-version-public-domain", operation });
  }
  if (datasetId === "wikidata-exact-language-tags") {
    if (source.status !== "approved-cc0-exact-rdf-language-tags" ||
        source.license !== "CC0-1.0" ||
        source.rightsEvidence !== "https://www.wikidata.org/wiki/Wikidata:Licensing" ||
        source.data30InventoryEffect !== "none" || source.productRuntimeIntake !== false) {
      throw new Error("Wikidata exact-tag CC0 source approval is incomplete.");
    }
    if (!["metadata-review", "training"].includes(operation)) {
      throw new Error("Wikidata exact-tag operation is outside its approved CC0 scope.");
    }
    return Object.freeze({ policyId: AREA2_EXTERNAL_DATA_POLICY_ID, datasetId, license: "CC0-1.0", operation });
  }
  if (datasetId === "tatoeba-cc0") {
    if (source.status !== "approved-cc0-original-sentences-only" ||
        source.license !== "CC0-1.0" ||
        source.datasetUrl !== "https://downloads.tatoeba.org/exports/sentences_CC0.tar.bz2" ||
        !Array.isArray(source.rightsEvidence) ||
        !source.rightsEvidence.includes("https://tatoeba.org/en/downloads") ||
        !source.rightsEvidence.includes("https://en.wiki.tatoeba.org/articles/show/cc0-contributions") ||
        source.currentAcquisition?.importer !== "2/scripts/acquire-tatoeba-cc0-original-sentences.mjs") {
      throw new Error("Tatoeba CC0 original-sentence source approval is incomplete.");
    }
    if (!["metadata-review", "training-cc0-export"].includes(operation)) {
      throw new Error("Tatoeba operation is outside its dedicated CC0-only original-sentence export scope.");
    }
    return Object.freeze({ policyId: AREA2_EXTERNAL_DATA_POLICY_ID, datasetId, license: "CC0-1.0", operation });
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
  // Generic PleIAs Dataset Viewer imports remain blocked; only the dedicated pinned-shard Public Domain/CC0 importer is allowed. Tatoeba generic imports remain blocked.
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
