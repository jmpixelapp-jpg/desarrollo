import test from "node:test";
import { createHash } from "node:crypto";
import assert from "node:assert/strict";
import {
  AREA2_EXTERNAL_DATA_POLICY_ID,
  assertArea2ExternalDatasetAllowed,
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

test("DATA-30 does not reactivate PleIAs full-text acquisition or historical Tatoeba imports", () => {
  assert.throws(() => assertArea2ExternalDatasetAllowed("pleias-common-corpus", "training"), /not currently admitted/u);
  assert.throws(() => assertArea2ExternalDatasetAllowed("tatoeba-cc0", "training"), /not currently admitted/u);
  assert.throws(() => assertArea2ExternalDatasetAllowed("tatoeba-cc0", "text-import", {
    datasetVersion: "2026-12-07"
  }), /not admitted/u);
});

test("Tatoeba admits only real calendar dates since the approval floor and not future labels", () => {
  const today = new Date().toISOString().slice(0, 10);
  const approval = assertArea2ExternalDatasetAllowed("tatoeba-cc0", "text-import", {
    datasetVersion: today
  });
  assert.equal(approval.release, today);
  assert.throws(() => assertArea2ExternalDatasetAllowed("tatoeba-cc0", "text-import", {
    datasetVersion: "2026-02-31"
  }), /not admitted/u);
  const tomorrow = new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString().slice(0, 10);
  assert.throws(() => assertArea2ExternalDatasetAllowed("tatoeba-cc0", "text-import", {
    datasetVersion: tomorrow
  }), /not admitted/u);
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
