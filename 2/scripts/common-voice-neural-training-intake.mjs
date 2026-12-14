import { createHash } from "node:crypto";
import { assertArea2CommonVoicePreparedRecords } from "./external-training-source-policy.mjs";

function sha256(value) {
  return createHash("sha256").update(value, "utf8").digest("hex");
}

/**
 * Revalidate a private Common Voice v27.0 CC0 receipt and map its prepared
 * sentence rows into the exact train-only shape consumed by DATA-30 models.
 * Catalog membership is supplied by the owning trainer; no locale is inferred.
 */
export function prepareCommonVoiceNeuralTrainingDocuments(records, receipt, targetTagsByLanguage) {
  if (!receipt || receipt.datasetId !== "mozilla-common-voice" ||
      receipt.datasetVersion !== "v27.0" ||
      receipt.trainingOnly !== true ||
      !Number.isSafeInteger(receipt.acceptedDocuments) || receipt.acceptedDocuments < 1 ||
      receipt.sourceTextIncludedInReport !== false ||
      receipt.audioIncluded !== false ||
      receipt.speakerIdentifiersIncluded !== false ||
      !Number.isSafeInteger(receipt.datasetCount) || receipt.datasetCount < 1 ||
      !Array.isArray(receipt.sourceFiles) || receipt.sourceFiles.length < 1) {
    throw new Error("Common Voice receipt does not prove a private, attested v27.0 CC0 text-only import.");
  }
  if (!Array.isArray(records) || records.length !== receipt.acceptedDocuments) {
    throw new Error("Common Voice prepared rows do not reconcile with the aggregate acquisition receipt.");
  }
  assertArea2CommonVoicePreparedRecords(records);
  const seenIds = new Set();
  const seenTexts = new Set();
  const documents = [];
  for (const row of records) {
    const tags = targetTagsByLanguage?.[row.baseLanguage];
    if (!Array.isArray(tags) || !tags.includes(row.languageTag) ||
        typeof row.documentId !== "string" || !row.documentId ||
        typeof row.textSha256 !== "string" || !/^[a-f0-9]{64}$/u.test(row.textSha256) ||
        sha256(row.text) !== row.textSha256 ||
        typeof row.sourceRecordId !== "string" || !row.sourceRecordId) {
      throw new Error("Common Voice row lacks exact DATA-30 locale mapping, identity, or verified text integrity.");
    }
    if (seenIds.has(row.documentId)) throw new Error("Common Voice duplicate documentId in prepared training input.");
    seenIds.add(row.documentId);
    const duplicateKey = row.languageTag + "|" + row.textSha256;
    if (seenTexts.has(duplicateKey)) throw new Error("Common Voice duplicate sentence survived preparation.");
    seenTexts.add(duplicateKey);
    documents.push({
      text: row.text,
      language: row.baseLanguage,
      variant: row.languageTag,
      split: "train",
      documentId: row.documentId,
      sourceId: "mozilla-common-voice",
      sampleLimit: 24
    });
  }
  const languages = [...new Set(documents.map(item => item.language))].sort();
  const variants = [...new Set(documents.map(item => item.variant))].sort();
  const targetBaseByTag = new Map();
  for (const [baseLanguage, tags] of Object.entries(targetTagsByLanguage ?? {})) {
    if (!Array.isArray(tags)) throw new Error("Common Voice target locale catalog is malformed.");
    for (const tag of tags) targetBaseByTag.set(tag, baseLanguage);
  }
  const receiptFiles = new Set(receipt.sourceFiles.map(file => {
    if (!file || typeof file.languageTag !== "string" ||
        typeof file.archiveSha256 !== "string" || !/^[a-f0-9]{64}$/u.test(file.archiveSha256) ||
        file.datasetId !== "mozilla-common-voice" || file.release !== "v27.0" ||
        targetBaseByTag.get(file.languageTag) !== file.baseLanguage ||
        file.license !== "CC0-1.0" ||
        typeof file.datasetUrl !== "string" || !/^https:\/\/mozilladatacollective\.com\/datasets\/[A-Za-z0-9_-]+\/?$/u.test(file.datasetUrl)) {
      throw new Error("Common Voice receipt contains an unverified locale input-file manifest.");
    }
    return file.languageTag;
  }));
  if (receiptFiles.size !== receipt.sourceFiles.length ||
      receipt.sourceFiles.length !== receipt.datasetCount ||
      variants.some(tag => !receiptFiles.has(tag))) {
    throw new Error("Common Voice locale-level source attestations do not cover the actual prepared rows.");
  }
  return Object.freeze({
    documents,
    metadata: Object.freeze({
      datasetVersion: receipt.datasetVersion,
      license: "CC0-1.0",
      preparedDocuments: records.length,
      trainingDocuments: documents.length,
      languageCount: languages.length,
      variantCount: variants.length,
      languages,
      variants
    })
  });
}
