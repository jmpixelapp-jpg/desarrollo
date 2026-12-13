import test from "node:test";
import { prepareCommonVoiceNeuralTrainingDocuments } from "../scripts/common-voice-neural-training-intake.mjs";
import { createHash } from "node:crypto";
import assert from "node:assert/strict";
import {
  AREA2_EXTERNAL_DATA_POLICY_ID,
  assertArea2ExternalDatasetAllowed,
  assertArea2CommonVoiceLocaleAttestation,
  assertArea2CommonVoicePreparedRecords,
  isTatoebaFreshRetrievalDate
} from "../scripts/external-training-source-policy.mjs";

test("DATA-30 admits Common Voice v27 text-only CC0 training under its current source registry", () => {
  const approval = assertArea2ExternalDatasetAllowed("mozilla-common-voice", "training");
  assert.equal(approval.policyId, AREA2_EXTERNAL_DATA_POLICY_ID);
  assert.equal(approval.release, "v27.0");
  assert.equal(approval.license, "CC0-1.0");
});

test("DATA-30 admits Wikisource only through per-work and jurisdiction review", () => {
  const approval = assertArea2ExternalDatasetAllowed("wikimedia-wikisource", "text-import");
  assert.equal(approval.policyId, AREA2_EXTERNAL_DATA_POLICY_ID);
  assert.throws(() => assertArea2ExternalDatasetAllowed("wikimedia-wikisource", "bulk-site-scrape"), /outside its approved per-work scope/u);
});

test("DATA-30 keeps PleIAs full-text blocked while admitting fresh Tatoeba CC0 train-only neural use", () => {
  assert.throws(() => assertArea2ExternalDatasetAllowed("pleias-common-corpus", "training"), /not currently admitted/u);
  assert.throws(() => assertArea2ExternalDatasetAllowed("tatoeba-cc0", "training"), /valid ISO retrieval date/u);
  const training = assertArea2ExternalDatasetAllowed("tatoeba-cc0", "training", {
    datasetVersion: "2026-12-12"
  });
  assert.equal(training.release, "2026-12-12");
  assert.equal(training.license, "CC0-1.0");
  assert.equal(training.operation, "training");
  assert.equal(training.pinnedSnapshot, null);
  assert.equal(training.snapshotMode, "fresh-official-export");
});

test("Tatoeba fresh retrieval labels accept future calendar dates and reject impossible or pre-approval dates", () => {
  assert.equal(isTatoebaFreshRetrievalDate("2027-01-03"), true);
  assert.equal(isTatoebaFreshRetrievalDate("2026-12-07"), false);
  assert.equal(isTatoebaFreshRetrievalDate("2027-02-30"), false);
  assert.equal(isTatoebaFreshRetrievalDate("2027-1-03"), false);

  const future = assertArea2ExternalDatasetAllowed("tatoeba-cc0", "training", {
    datasetVersion: "2027-01-03"
  });
  assert.equal(future.release, "2027-01-03");
  assert.equal(future.pinnedSnapshot, null);
  for (const datasetVersion of ["2026-12-07", "2026-13-01", "2027-02-30", "2027-1-03"]) {
    assert.throws(() => assertArea2ExternalDatasetAllowed("tatoeba-cc0", "training", {
      datasetVersion
    }), /valid ISO retrieval date/u);
  }
});

test("Tatoeba restores the old weekly snapshot only with exact source-date, byte and SHA-256 pins", () => {
  const pinned = assertArea2ExternalDatasetAllowed("tatoeba-cc0", "text-import", {
    datasetVersion: "2026-12-08"
  }).pinnedSnapshot;
  assert.equal(pinned.snapshotDate, "2026-12-05");
  assert.equal(pinned.snapshotTimestamp, "2026-12-05T06:10:00.000Z");
  assert.equal(pinned.expectedBytes, 41873598);
  assert.equal(pinned.expectedSha256,
    "93b98ffd37a3cf122fc7737831bea294c0f0bcee0339ad202a9fb5f43634596f");
  assert.equal(pinned.acceptedDocuments, 86954);
  assert.equal(pinned.acceptedLanguageCount, 20);

  const historical = assertArea2ExternalDatasetAllowed("tatoeba-cc0", "text-import", {
    datasetVersion: "2026-12-08"
  });
  assert.equal(historical.snapshotMode, "historical-pinned-reconstruction");
  assert.deepEqual(historical.pinnedSnapshot, pinned);

  const fresh = assertArea2ExternalDatasetAllowed("tatoeba-cc0", "text-import", {
    datasetVersion: "2026-12-13"
  });
  assert.equal(fresh.pinnedSnapshot, null);
  assert.equal(fresh.snapshotMode, "fresh-official-export");
});

test("Common Voice requires an exact official per-locale CC0 v27.0 attestation", () => {
  assert.equal(assertArea2CommonVoiceLocaleAttestation({
    languageTag: "th",
    datasetUrl: "https://mozilladatacollective.com/datasets/cmu5x5tj000f2nq0755h8qcy5",
    license: "CC0-1.0",
    release: "v27.0"
  }), true);
  assert.throws(() => assertArea2CommonVoiceLocaleAttestation({
    languageTag: "th", datasetUrl: "https://example.org/dataset", license: "CC0-1.0", release: "v27.0"
  }), /official Mozilla Data Collective/u);
  assert.throws(() => assertArea2CommonVoiceLocaleAttestation({
    languageTag: "th", datasetUrl: "https://mozilladatacollective.com/datasets/cmu5x5tj000f2nq0755h8qcy5",
    license: "CC-BY-4.0", release: "v27.0"
  }), /exact v27.0 locale attestation/u);
});


test("Common Voice training rechecks release, exact source page, text-only fields and SHA-256 at the trainer boundary", () => {
  const text = "A short verified sentence.";
  const record = {
    datasetId: "mozilla-common-voice",
    datasetVersion: "v27.0",
    license: "cc0-1.0",
    textType: "sentence",
    audioIncluded: false,
    speakerMetadataIncluded: false,
    languageTag: "th",
    sourceUrl: "https://mozilladatacollective.com/datasets/cmu5x5tj000f2nq0755h8qcy5",
    text,
    textSha256: createHash("sha256").update(text, "utf8").digest("hex")
  };
  assert.equal(assertArea2CommonVoicePreparedRecords([record]), true);
  assert.throws(() => assertArea2CommonVoicePreparedRecords([{...record,textSha256:"0".repeat(64)}]), /SHA-256/u);
  assert.throws(() => assertArea2CommonVoicePreparedRecords([{...record,datasetVersion:"v26.0"}]), /schema/u);
  assert.throws(() => assertArea2CommonVoicePreparedRecords([{...record,sourceUrl:"https://example.org/datasets/id"}]), /official dataset page/u);
  assert.throws(() => assertArea2CommonVoicePreparedRecords([{...record,audioIncluded:true}]), /schema/u);
});


test("Common Voice acquisition receipt maps verified CC0 rows into train-only neural input", () => {
  const text = "A verified sentence for training.";
  const hash = createHash("sha256").update(text, "utf8").digest("hex");
  const row = {
    datasetId: "mozilla-common-voice", datasetVersion: "v27.0", license: "cc0-1.0",
    textType: "sentence", audioIncluded: false, speakerMetadataIncluded: false,
    languageTag: "en", baseLanguage: "en", documentId: "mozilla-common-voice-v27-en-1",
    sourceRecordId: "sentence-1",
    sourceUrl: "https://mozilladatacollective.com/datasets/cmu5jplf300nwmh07iqvk9leo",
    text, textSha256: hash
  };
  const receipt = {
    datasetId: "mozilla-common-voice", datasetVersion: "v27.0", trainingOnly: true,
    acceptedDocuments: 1, datasetCount: 1,
    sourceTextIncludedInReport: false, audioIncluded: false, speakerIdentifiersIncluded: false,
    sourceFiles: [{
      languageTag: "en", baseLanguage: "en", datasetId: "mozilla-common-voice", archiveSha256: "a".repeat(64),
      release: "v27.0", license: "CC0-1.0", datasetUrl: row.sourceUrl
    }]
  };
  const result = prepareCommonVoiceNeuralTrainingDocuments([row], receipt, { en: ["en", "en-US"] });
  assert.equal(result.documents.length, 1);
  assert.deepEqual(result.documents[0], {
    text, language: "en", variant: "en", split: "train",
    documentId: row.documentId, sourceId: "mozilla-common-voice", sampleLimit: 24
  });
  assert.equal(result.metadata.license, "CC0-1.0");
  assert.equal(result.metadata.trainingDocuments, 1);
});

test("Common Voice neural intake rejects missing receipts, locale drift, text tampering and duplicate IDs", () => {
  const text = "A verified sentence for training.";
  const hash = createHash("sha256").update(text, "utf8").digest("hex");
  const row = {
    datasetId: "mozilla-common-voice", datasetVersion: "v27.0", license: "cc0-1.0",
    textType: "sentence", audioIncluded: false, speakerMetadataIncluded: false,
    languageTag: "en", baseLanguage: "en", documentId: "mozilla-common-voice-v27-en-1",
    sourceRecordId: "sentence-1",
    sourceUrl: "https://mozilladatacollective.com/datasets/cmu5jplf300nwmh07iqvk9leo",
    text, textSha256: hash
  };
  const receipt = {
    datasetId: "mozilla-common-voice", datasetVersion: "v27.0", trainingOnly: true,
    acceptedDocuments: 1, datasetCount: 1,
    sourceTextIncludedInReport: false, audioIncluded: false, speakerIdentifiersIncluded: false,
    sourceFiles: [{
      languageTag: "en", baseLanguage: "en", datasetId: "mozilla-common-voice", archiveSha256: "a".repeat(64),
      release: "v27.0", license: "CC0-1.0", datasetUrl: row.sourceUrl
    }]
  };
  const catalog = { en: ["en", "en-US"] };
  assert.throws(() => prepareCommonVoiceNeuralTrainingDocuments([row], null, catalog), /receipt/u);
  assert.throws(() => prepareCommonVoiceNeuralTrainingDocuments([row], receipt, { en: ["en-US"] }), /locale mapping/u);
  assert.throws(() => prepareCommonVoiceNeuralTrainingDocuments([{ ...row, text: "tampered" }], receipt, catalog), /SHA-256/u);
  assert.throws(() => prepareCommonVoiceNeuralTrainingDocuments([row, row], { ...receipt, acceptedDocuments: 2 }, catalog), /duplicate/u);
});

test("Common Voice neural intake requires source-file attestations to cover every prepared locale", () => {
  const text = "A verified sentence for training.";
  const hash = createHash("sha256").update(text, "utf8").digest("hex");
  const row = {
    datasetId: "mozilla-common-voice", datasetVersion: "v27.0", license: "cc0-1.0",
    textType: "sentence", audioIncluded: false, speakerMetadataIncluded: false,
    languageTag: "en-US", baseLanguage: "en", documentId: "mozilla-common-voice-v27-en-us-1",
    sourceRecordId: "sentence-2",
    sourceUrl: "https://mozilladatacollective.com/datasets/cmu5jplf300nwmh07iqvk9leo",
    text, textSha256: hash
  };
  const receipt = {
    datasetId: "mozilla-common-voice", datasetVersion: "v27.0", trainingOnly: true,
    acceptedDocuments: 1, datasetCount: 1,
    sourceTextIncludedInReport: false, audioIncluded: false, speakerIdentifiersIncluded: false,
    sourceFiles: [{
      languageTag: "en", baseLanguage: "en", datasetId: "mozilla-common-voice", archiveSha256: "a".repeat(64),
      release: "v27.0", license: "CC0-1.0", datasetUrl: row.sourceUrl
    }]
  };
  assert.throws(() => prepareCommonVoiceNeuralTrainingDocuments([row], receipt, { en: ["en", "en-US"] }), /attestations/u);
});
