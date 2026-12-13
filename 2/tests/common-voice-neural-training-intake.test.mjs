import test from "node:test";
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { prepareCommonVoiceNeuralTrainingDocuments } from "../scripts/common-voice-neural-training-intake.mjs";

const text = "A verified sentence for training.";
const hash = createHash("sha256").update(text, "utf8").digest("hex");
const row = {
  datasetId: "mozilla-common-voice", datasetVersion: "v27.0", license: "cc0-1.0",
  textType: "sentence", audioIncluded: false, speakerMetadataIncluded: false,
  languageTag: "en", baseLanguage: "en", documentId: "mozilla-common-voice-v27-en-1",
  sourceRecordId: "sentence-1", sourceUrl: "https://mozilladatacollective.com/datasets/cmu5jplf300nwmh07iqvk9leo",
  text, textSha256: hash
};
const receipt = {
  datasetId: "mozilla-common-voice", datasetVersion: "v27.0", trainingOnly: true,
  licenseManifestValidated: true, acceptedDocuments: 1, attestedLocaleCount: 1,
  sourceTextIncludedInReport: false, audioIncluded: false, speakerIdentifiersIncluded: false,
  sourceFiles: [{
    languageTag: "en", datasetId: "mozilla-common-voice", archiveSha256: "a".repeat(64),
    release: "v27.0", license: "CC0-1.0", datasetUrl: row.sourceUrl
  }]
};
const catalog = { en: ["en", "en-US"] };

test("maps only receipt-backed Common Voice CC0 sentences into train-only neural documents", () => {
  const result = prepareCommonVoiceNeuralTrainingDocuments([row], receipt, catalog);
  assert.equal(result.documents.length, 1);
  assert.deepEqual(result.documents[0], {
    text, language: "en", variant: "en", split: "train",
    documentId: row.documentId, sourceId: "mozilla-common-voice", sampleLimit: 24
  });
  assert.equal(result.metadata.license, "CC0-1.0");
  assert.equal(result.metadata.trainingDocuments, 1);
});

test("rejects missing receipt, incorrect locale, tampered text, and duplicate documents", () => {
  assert.throws(() => prepareCommonVoiceNeuralTrainingDocuments([row], null, catalog), /receipt/u);
  assert.throws(() => prepareCommonVoiceNeuralTrainingDocuments([row], receipt, { en: ["en-US"] }), /locale mapping/u);
  assert.throws(() => prepareCommonVoiceNeuralTrainingDocuments([{ ...row, text: "tampered" }], receipt, catalog), /SHA-256/u);
  assert.throws(() => prepareCommonVoiceNeuralTrainingDocuments([row, row], { ...receipt, acceptedDocuments: 2 }, catalog), /duplicate/u);
});

test("requires locale-level CC0 manifests to cover every actual imported tag", () => {
  const other = { ...row, languageTag: "en-US", documentId: "second", sourceRecordId: "second" };
  assert.throws(() => prepareCommonVoiceNeuralTrainingDocuments([row, other], {
    ...receipt, acceptedDocuments: 2
  }, catalog), /attestations/u);
});
