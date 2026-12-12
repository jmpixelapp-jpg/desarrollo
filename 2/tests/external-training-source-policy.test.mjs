import test from "node:test";
import { createHash } from "node:crypto";
import assert from "node:assert/strict";
import {
  AREA2_EXTERNAL_DATA_POLICY_ID,
  assertArea2ExternalDatasetAllowed,
  assertArea2TatoebaFreshTrainingReceipt,
  assertArea2CommonVoiceLocaleAttestation,
  assertArea2CommonVoicePreparedRecords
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
  assert.throws(() => assertArea2ExternalDatasetAllowed("tatoeba-cc0", "training"), /valid ISO retrieval date on or after 2026-12-08/u);
  const training = assertArea2ExternalDatasetAllowed("tatoeba-cc0", "training", {
    datasetVersion: "2026-12-12"
  });
  assert.equal(training.release, "2026-12-12");
  assert.equal(training.license, "CC0-1.0");
  assert.equal(training.operation, "training");
  assert.equal(training.pinnedSnapshot, null);
  assert.equal(assertArea2ExternalDatasetAllowed("tatoeba-cc0", "training", {
    datasetVersion: "2027-01-01"
  }).release, "2027-01-01");
  assert.throws(() => assertArea2ExternalDatasetAllowed("tatoeba-cc0", "training", {
    datasetVersion: "2026-02-30"
  }), /valid ISO retrieval date/u);
});

test("Tatoeba fresh training receipt binds retrieval date, official hosts and exact raw export bytes", () => {
  const raw = Buffer.from("123\ten\tThis is a public CC0 sentence.\t2026-12-05\n", "utf8");
  const digest = createHash("sha256").update(raw).digest("hex");
  const receipt = {
    datasetId: "tatoeba-cc0",
    datasetVersion: "2026-12-12",
    retrievedAt: "2026-12-12T16:00:00.000Z",
    datasetUrl: "https://downloads.tatoeba.org/exports/sentences_CC0.csv",
    downloadUrl: "https://downloads.tatoeba.org/exports/sentences_CC0.csv",
    finalDownloadHost: "downloads.tatoeba.org",
    acceptedDocuments: 1,
    languageCount: 1,
    licenses: { "cc0-1.0": 1 },
    sourceBytes: raw.byteLength,
    downloadedSourceBytes: raw.byteLength,
    sourceSha256: digest,
    rawExportPath: "/tmp/private/sentences_CC0.tsv",
    trainingOnly: true,
    sourceTextIncludedInReport: false,
    audioIncluded: false,
    speakerIdentifiersIncluded: false,
    demographicMetadataIncluded: false,
    snapshotReconstruction: {
      status: "not-required-for-current-official-export",
      downloadedSourceBytes: raw.byteLength,
      reconstructedBytes: raw.byteLength,
      reconstructedSha256: digest,
      includedRows: null,
      excludedRows: 0
    }
  };
  assert.equal(assertArea2TatoebaFreshTrainingReceipt(receipt, raw), true);
  assert.throws(() => assertArea2TatoebaFreshTrainingReceipt({
    ...receipt, retrievedAt: "2026-12-11T23:59:59.000Z"
  }, raw), /does not attest a fresh official CC0 export/u);
  assert.throws(() => assertArea2TatoebaFreshTrainingReceipt({
    ...receipt, downloadUrl: "https://example.org/sentences_CC0.csv"
  }, raw), /does not attest a fresh official CC0 export/u);
  assert.throws(() => assertArea2TatoebaFreshTrainingReceipt({
    ...receipt, snapshotReconstruction: { ...receipt.snapshotReconstruction, status: "reconstructed-pinned-snapshot" }
  }, raw), /does not attest a fresh official CC0 export/u);
  assert.throws(() => assertArea2TatoebaFreshTrainingReceipt(receipt, Buffer.from("tampered")), /does not attest a fresh official CC0 export/u);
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

  const fresh = assertArea2ExternalDatasetAllowed("tatoeba-cc0", "text-import", {
    datasetVersion: "2026-12-12"
  }).pinnedSnapshot;
  assert.equal(fresh, null);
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
