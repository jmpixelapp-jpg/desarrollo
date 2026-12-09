import test from "node:test";
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { adaptCommonVoicePreparedRecords } from "../scripts/neural-character-language-model-corpus-adapter.mjs";

const datasetId = "cmu5p575y00zkmi07xsde3jep";
const datasetUrl = "https://mozilladatacollective.com/datasets/" + datasetId;
const textHash = value => createHash("sha256").update(value, "utf8").digest("hex");
const sourceFile = () => ({
  languageTag: "nb-NO", baseLanguage: "no", datasetId, datasetUrl,
  license: "CC0-1.0", release: "v27.0", archiveBytes: 1000,
  archiveSha256: "a".repeat(64), validatedSentencesMember: "common_voice/v27.0/validated_sentences.tsv",
  validatedSentencesBytes: 500, eligibleSentences: 3,
  audioImported: false, speakerMetadataImported: false
});
const row = (index, text) => ({
  schemaVersion: "1.0.0", documentId: "cv:nb-NO:doc-" + index,
  datasetId: "mozilla-common-voice", datasetVersion: "v27.0",
  baseLanguage: "no", languageTag: "nb-NO", languageTagWasExplicit: true,
  sourceLanguageCode: "nb-NO", textType: "sentence",
  sourceRecordId: "cv:nb-NO:sentence-" + index, sourceUrl: datasetUrl,
  license: "cc0-1.0", attributionRequired: false, attribution: null,
  textSha256: textHash(text), speakerMetadataIncluded: false, audioIncluded: false, text
});
const receipt = () => ({
  schemaVersion: "1.0.0", datasetId: "mozilla-common-voice", datasetVersion: "v27.0",
  runId: "cv-v27-unit-test", selectedTags: ["nb-NO"], importedTags: ["nb-NO"],
  importedLanguages: ["no"], datasetCount: 1, sourceFiles: [sourceFile()],
  acceptedDocuments: 2, languageTagCounts: { "nb-NO": 2 },
  audioIncluded: false, speakerIdentifiersIncluded: false, demographicMetadataIncluded: false,
  sourceTextIncludedInReport: false, trainingOnly: true,
  data30InventoryEffect: "none", productRuntimeEffect: "none", gateEffect: "none"
});
const targets = { no: ["nb-NO", "nn-NO"] };
const verifiedLocales = [{ languageTag: "nb-NO", baseLanguage: "no", datasetId, datasetUrl, license: "CC0-1.0", release: "v27.0" }];

test("maps only verified CC0 Common Voice sentences into train-only neural documents", () => {
  const rows = [row(1, "Dette er en setning."), row(2, "Her er en annen setning.")];
  const result = adaptCommonVoicePreparedRecords(rows, receipt(), targets, verifiedLocales);
  assert.equal(result.documents.length, 2);
  assert.ok(result.documents.every(item => item.sourceId === "mozilla-common-voice" &&
    item.split === "train" && item.language === "no" && item.variant === "nb-NO" &&
    item.sampleLimit === 2));
  assert.deepEqual(result.metadata.importedTags, ["nb-NO"]);
  assert.equal(result.metadata.license, "CC0-1.0");
  assert.equal(result.metadata.sourceFiles[0].archiveSha256, "a".repeat(64));
});

test("rejects implicit regional tags, text checksum changes and audio metadata", () => {
  const implicit = row(1, "Dette er en setning.");
  implicit.languageTagWasExplicit = false;
  assert.throws(() => adaptCommonVoicePreparedRecords([implicit], {
    ...receipt(), acceptedDocuments: 1, languageTagCounts: { "nb-NO": 1 },
    sourceFiles: [{ ...sourceFile(), eligibleSentences: 1 }]
  }, targets, verifiedLocales), /locale explícito/u);

  const changed = row(1, "Dette er en setning.");
  changed.text = "Dette er endret.";
  assert.throws(() => adaptCommonVoicePreparedRecords([changed], {
    ...receipt(), acceptedDocuments: 1, languageTagCounts: { "nb-NO": 1 },
    sourceFiles: [{ ...sourceFile(), eligibleSentences: 1 }]
  }, targets, verifiedLocales), /SHA-256/u);

  const withAudio = row(1, "Dette er en setning.");
  withAudio.audioIncluded = true;
  assert.throws(() => adaptCommonVoicePreparedRecords([withAudio], {
    ...receipt(), acceptedDocuments: 1, languageTagCounts: { "nb-NO": 1 },
    sourceFiles: [{ ...sourceFile(), eligibleSentences: 1 }]
  }, targets, verifiedLocales), /privacidad/u);
});

test("rejects a regional tag outside the exact 97-tag target catalog", () => {
  const invalidTargets = { no: ["nn-NO"] };
  assert.throws(() => adaptCommonVoicePreparedRecords(
    [row(1, "Dette er en setning."), row(2, "Her er en annen setning.")],
    receipt(), invalidTargets, verifiedLocales
  ), /locale exacto/u);
});

test("rejects archive member path traversal", () => {
  const bad = receipt();
  bad.sourceFiles = [{ ...sourceFile(), validatedSentencesMember: "../validated_sentences.tsv" }];
  assert.throws(() => adaptCommonVoicePreparedRecords(
    [row(1, "Dette er en setning."), row(2, "Her er en annen setning.")],
    bad, targets, verifiedLocales
  ), /receipt de fuente/u);
});

test("rejects a source URL that does not bind to the pinned Mozilla dataset ID", () => {
  const bad = receipt();
  bad.sourceFiles = [{ ...sourceFile(), datasetUrl: "https://mozilladatacollective.com/datasets/another-id" }];
  assert.throws(() => adaptCommonVoicePreparedRecords(
    [row(1, "Dette er en setning."), row(2, "Her er en annen setning.")],
    bad, targets, verifiedLocales
  ), /receipt de fuente/u);
});

test("rejects reports that do not preserve train-only and no-audio assurances", () => {
  const badReport = { ...receipt(), trainingOnly: false };
  assert.throws(() => adaptCommonVoicePreparedRecords(
    [row(1, "Dette er en setning."), row(2, "Her er en annen setning.")],
    badReport, targets
  ), /train-only/u);
});
