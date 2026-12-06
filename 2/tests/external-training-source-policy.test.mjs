import test from "node:test";
import assert from "node:assert/strict";
import {
  AREA2_EXTERNAL_DATA_POLICY_ID,
  assertArea2ExternalDatasetAllowed,
  assertArea2CommonVoiceLocaleAttestation,
  assertArea2CommonVoicePreparedRecords
} from "../scripts/external-training-source-policy.mjs";

test("DATA-30 rejects Common Voice/Mozilla regardless of claimed CC0 status", () => {
  assert.throws(() => assertArea2ExternalDatasetAllowed("mozilla-common-voice", "training"), {code:"SOURCE_NOT_ALLOWLISTED"});
});

test("DATA-30 admits Wikisource only through per-work and jurisdiction review", () => {
  const approval = assertArea2ExternalDatasetAllowed("wikimedia-wikisource", "text-import");
  assert.equal(approval.policyId, AREA2_EXTERNAL_DATA_POLICY_ID);
  assert.throws(() => assertArea2ExternalDatasetAllowed("wikimedia-wikisource", "bulk-site-scrape"), /outside its approved per-work scope/u);
});

test("DATA-30 does not reactivate PleIAs full-text acquisition or historical Tatoeba imports", () => {
  assert.throws(() => assertArea2ExternalDatasetAllowed("pleias-common-corpus", "training"), /not currently admitted/u);
  assert.throws(() => assertArea2ExternalDatasetAllowed("tatoeba-cc0", "training"), /not currently admitted/u);
});

test("DATA-30 rejects Common Voice locale attestations before inspecting their contents", () => {
  assert.throws(() => assertArea2CommonVoiceLocaleAttestation({
    languageTag:"th",datasetUrl:"https://mozilladatacollective.com/datasets/id",license:"CC0-1.0",release:"v27.0"
  }), {code:"SOURCE_NOT_ALLOWLISTED"});
});

test("DATA-30 rejects Common Voice prepared records before inspecting their contents", () => {
  assert.throws(() => assertArea2CommonVoicePreparedRecords([{datasetId:"mozilla-common-voice"}]), {code:"SOURCE_NOT_ALLOWLISTED"});
});
