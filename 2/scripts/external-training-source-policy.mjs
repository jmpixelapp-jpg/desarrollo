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
  if (datasetId === "aya-dataset") {
    if (source.status !== "approved-pinned-training-only" ||
        source.license !== "Apache-2.0" ||
        source.pinnedRevision !== "476abc28e9c61b77c600bd5239a3d007c583887d" ||
        source.pinnedTrainFileSha256 !== "51baa85043b569ba117f41516b32d1b0e4e2647fb203a08933f98a556fb1fb06" ||
        !Array.isArray(source.excludedFields) ||
        !["user_id", "demographics", "age_range", "gender", "country", "languages", "dialects"].every(field => source.excludedFields.includes(field))) {
      throw new Error("Aya source-specific pin, license, or privacy exclusions are incomplete.");
    }
    if (!["metadata-review", "text-import", "training", "evaluation"].includes(operation)) {
      throw new Error("Aya operation is outside its approved annotation-only scope.");
    }
    return Object.freeze({ policyId: AREA2_EXTERNAL_DATA_POLICY_ID, datasetId, revision: source.pinnedRevision, license: "Apache-2.0", operation });
  }
  if (datasetId === "oasst1-dataset") {
    if (source.status !== "approved-pinned-training-only" ||
        source.license !== "Apache-2.0" ||
        source.pinnedRevision !== "fdf72ae0827c1cda404aff25b6603abec9e3399b" ||
        source.pinnedTrainFileSha256 !== "bbfadf5ed1278ba2208c837fdcad865adf65f5df55d80abadab2745db13fcb5e" ||
        source.expectedTrainRows !== 84437 ||
        source.importSplit !== "train" ||
        !Array.isArray(source.importFields) ||
        !["message_id", "parent_id", "text", "role", "lang", "review_count", "review_result", "deleted", "synthetic", "rank", "labels"].every(field => source.importFields.includes(field)) ||
        !Array.isArray(source.transientJoinFields) ||
        !["message_id", "parent_id"].every(field => source.transientJoinFields.includes(field)) ||
        !Array.isArray(source.transientReviewFields) ||
        !source.transientReviewFields.includes("labels") ||
        !Array.isArray(source.excludedFields) ||
        !["user_id", "created_date", "message_tree_id", "validation"].every(field => source.excludedFields.includes(field))) {
      throw new Error("OASST1 source-specific pin, license, split, schema, or privacy exclusions are incomplete.");
    }
    if (!["metadata-review", "text-import", "training", "evaluation"].includes(operation)) {
      throw new Error("OASST1 operation is outside its approved train-only pair scope.");
    }
    return Object.freeze({ policyId: AREA2_EXTERNAL_DATA_POLICY_ID, datasetId, revision: source.pinnedRevision, license: "Apache-2.0", operation });
  }
  if (datasetId === "heq-dataset") {
    if (source.status !== "approved-pinned-training-only" ||
        source.license !== "CC-BY-4.0" ||
        source.pinnedRevision !== "f46d2ff1b796a95e897530f167ae0d5bed123fe1" ||
        source.pinnedTrainFileBytes !== 14245767 ||
        source.pinnedTrainFileSha256 !== "b0e38250e7428ae44e4738473ef6ad7862d6151c2c7cdea49419ade8664404e4" ||
        source.importSplit !== "train" ||
        source.expectedTrainArticles !== 3798 ||
        source.expectedTrainQuestions !== 27142 ||
        source.expectedGeektimeArticles !== 2317 ||
        source.expectedGeektimeQuestions !== 13622 ||
        source.expectedAnswerableQuestions !== 9667 ||
        source.expectedUnanswerableQuestions !== 3955 ||
        !Array.isArray(source.importCollections) || source.importCollections.length !== 1 || source.importCollections[0] !== "Geektime" ||
        !Array.isArray(source.excludedCollections) || !source.excludedCollections.includes("Wikipedia") ||
        !Array.isArray(source.excludedFields) ||
        !["context", "paragraphs.qas.id", "paragraphs.qas.wrong_answers", "validation", "test"].every(field => source.excludedFields.includes(field))) {
      throw new Error("HeQ source-specific pin, CC-BY-4.0 license, train split or projection exclusions are incomplete.");
    }
    if (!["metadata-review", "text-import", "training", "evaluation"].includes(operation)) {
      throw new Error("HeQ operation is outside its approved answerable Hebrew QA pair scope.");
    }
    return Object.freeze({ policyId: AREA2_EXTERNAL_DATA_POLICY_ID, datasetId, revision: source.pinnedRevision, license: "CC-BY-4.0", operation });
  }
  // PleIAs full-text access is still blocked by the row-group limit; Tatoeba's
  // old provisional import is historical and is not reusable under this policy.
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

/** Validate every Aya pair again at the private profile-training boundary. */
export function assertArea2AyaPreparedRecords(records) {
  const approval = assertArea2ExternalDatasetAllowed("aya-dataset", "training");
  if (!Array.isArray(records) || records.length === 0) throw new Error("Aya training requires non-empty prepared pairs.");
  for (const record of records) {
    if (!record || record.datasetId !== "aya-dataset" ||
        record.datasetVersion !== approval.revision || record.sourceRevision !== approval.revision ||
        record.license !== "apache-2.0" || record.textType !== "instruction-pair" ||
        typeof record.prompt !== "string" || !record.prompt.trim() ||
        typeof record.completion !== "string" || !record.completion.trim() ||
        record.text !== record.prompt + "\n\n" + record.completion ||
        !["original-annotations", "re-annotations"].includes(record.annotationType) ||
        record.attributionRequired !== true || !record.attribution ||
        record.attribution.license !== "apache-2.0" ||
        typeof record.attribution.creator !== "string" || !record.attribution.creator.trim() ||
        typeof record.attribution.title !== "string" || !record.attribution.title.trim() ||
        record.attribution.sourceUrl !== "https://huggingface.co/datasets/CohereLabs/aya_dataset/tree/" + approval.revision + "/data") {
      throw new Error("Prepared Aya record is outside the pinned Apache-2.0 instruction-pair contract.");
    }
    if (["user_id", "demographics", "age_range", "gender", "country", "languages", "dialects"].some(key => Object.hasOwn(record, key))) {
      throw new Error("Prepared Aya record contains a prohibited personal or demographic field.");
    }
  }
  return true;
}

/** Validate HeQ answerable question/answer pairs at the private training boundary. */
export function assertArea2HeqPreparedRecords(records) {
  const approval = assertArea2ExternalDatasetAllowed("heq-dataset", "training");
  const allowedQuality = new Set(["unchecked", "good", "checked", "verified", "gold", "deixis", "second"]);
  const expectedUrl = "https://raw.githubusercontent.com/NNLP-IL/Hebrew-Question-Answering-Dataset/" +
    approval.revision + "/data/data%20v1.1/train%20v1.1.json";
  if (!Array.isArray(records) || records.length === 0) throw new Error("HeQ training requires non-empty answerable Hebrew QA pairs.");
  for (const record of records) {
    if (!record || record.datasetId !== "heq-dataset" ||
        record.datasetVersion !== approval.revision || record.sourceRevision !== approval.revision ||
        record.license !== "cc-by-4.0" || record.baseLanguage !== "he" ||
        record.languageTag !== "he" || record.textType !== "instruction-pair" ||
        typeof record.prompt !== "string" || !record.prompt.trim() ||
        typeof record.completion !== "string" || !record.completion.trim() ||
        record.text !== record.prompt + "\n\n" + record.completion ||
        record.annotationType !== "heq-answerable-reading-comprehension" ||
        !allowedQuality.has(record.reviewStatus) ||
        record.collection !== "Geektime" ||
        record.sourceUrl !== expectedUrl || record.attributionRequired !== true || !record.attribution ||
        record.attribution.license !== "cc-by-4.0" ||
        typeof record.attribution.creator !== "string" || !record.attribution.creator.trim() ||
        typeof record.attribution.title !== "string" || !record.attribution.title.trim() ||
        record.attribution.sourceUrl !== expectedUrl) {
      throw new Error("Prepared HeQ record is outside the pinned CC-BY-4.0 answerable Hebrew QA contract.");
    }
    if (["context", "id", "wrong_answers", "user_id", "email", "phone"].some(key => Object.hasOwn(record, key))) {
      throw new Error("Prepared HeQ record contains an excluded source paragraph, identifier or direct contact field.");
    }
  }
  return true;
}

/** Validate every OASST1 pair again at the private profile-training boundary. */
export function assertArea2Oasst1PreparedRecords(records) {
  const approval = assertArea2ExternalDatasetAllowed("oasst1-dataset", "training");
  if (!Array.isArray(records) || records.length === 0) throw new Error("OASST1 training requires non-empty prepared pairs.");
  for (const record of records) {
    if (!record || record.datasetId !== "oasst1-dataset" ||
        record.datasetVersion !== approval.revision || record.sourceRevision !== approval.revision ||
        record.license !== "apache-2.0" || record.textType !== "instruction-pair" ||
        typeof record.prompt !== "string" || !record.prompt.trim() ||
        typeof record.completion !== "string" || !record.completion.trim() ||
        record.text !== record.prompt + "\n\n" + record.completion ||
        record.annotationType !== "human-reviewed-conversation-pair" ||
        record.reviewStatus !== "positive" || record.rolePair !== "prompter-to-assistant" ||
        !Number.isInteger(record.reviewCount) || record.reviewCount < 0 ||
        !(record.preferenceRank === null || Number.isInteger(record.preferenceRank)) ||
        record.attributionRequired !== true || !record.attribution ||
        record.attribution.license !== "apache-2.0" ||
        typeof record.attribution.creator !== "string" || !record.attribution.creator.trim() ||
        typeof record.attribution.title !== "string" || !record.attribution.title.trim() ||
        record.attribution.sourceUrl !== "https://huggingface.co/datasets/OpenAssistant/oasst1/blob/" + approval.revision + "/data/train-00000-of-00001-b42a775f407cee45.parquet") {
      throw new Error("Prepared OASST1 record is outside the pinned Apache-2.0 reviewed-pair contract.");
    }
    if (["user_id", "message_id", "parent_id", "message_tree_id", "labels", "created_date", "demographics"].some(key => Object.hasOwn(record, key))) {
      throw new Error("Prepared OASST1 record contains a prohibited identifier, label or demographic field.");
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
