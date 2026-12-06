import test from "node:test";
import assert from "node:assert/strict";
import {
  AREA2_EXTERNAL_DATA_POLICY_ID,
  assertArea2ExternalDatasetAllowed,
  assertArea2CommonVoiceLocaleAttestation,
  assertArea2CommonVoicePreparedRecords
} from "../scripts/external-training-source-policy.mjs";

test("DATA-30 rejects every Mozilla source at the source-policy boundary", () => {
  assert.throws(
    () => assertArea2ExternalDatasetAllowed("mozilla-common-voice", "training"),
    /rejected by the project owner/u
  );
  assert.throws(
    () => assertArea2CommonVoiceLocaleAttestation({ languageTag: "en-US", datasetUrl: "https://mozilladatacollective.com/datasets/example", license: "CC0-1.0", release: "v27.0" }),
    /rejected by the project owner/u
  );
  assert.throws(
    () => assertArea2CommonVoicePreparedRecords([{ datasetId: "mozilla-common-voice" }]),
    /rejected by the project owner/u
  );
});

test("DATA-30 admits Wikidata exact BCP-47 labels only under the CC0 source registry", () => {
  const approval = assertArea2ExternalDatasetAllowed("wikidata-exact-language-tags", "training");
  assert.equal(approval.policyId, AREA2_EXTERNAL_DATA_POLICY_ID);
  assert.equal(approval.license, "CC0-1.0");
});

test("DATA-30 admits only the pinned PleIAs Public Domain/CC0 shard training path", () => {
  const approval = assertArea2ExternalDatasetAllowed("pleias-common-corpus", "training-pinned-shard");
  assert.throws(() => assertArea2ExternalDatasetAllowed("pleias-common-corpus", "training"), /outside its pinned Public Domain\/CC0 Parquet-shard scope/u);
  assert.equal(approval.policyId, AREA2_EXTERNAL_DATA_POLICY_ID);
  assert.equal(approval.license, "public-domain-or-CC0-per-row");
  assert.throws(() => assertArea2ExternalDatasetAllowed("pleias-common-corpus", "bulk-site-scrape"), /outside its pinned Public Domain\/CC0 Parquet-shard scope/u);
});

test("DATA-30 admits Wikisource only through per-work and jurisdiction review", () => {
  const approval = assertArea2ExternalDatasetAllowed("wikimedia-wikisource", "text-import");
  assert.equal(approval.policyId, AREA2_EXTERNAL_DATA_POLICY_ID);
  assert.throws(() => assertArea2ExternalDatasetAllowed("wikimedia-wikisource", "bulk-site-scrape"), /outside its approved per-work scope/u);
});

test("DATA-30 admits only the dedicated official Tatoeba CC0 original-sentence export", () => {
  const approval = assertArea2ExternalDatasetAllowed("tatoeba-cc0", "training-cc0-export");
  assert.equal(approval.license, "CC0-1.0");
  assert.throws(
    () => assertArea2ExternalDatasetAllowed("tatoeba-cc0", "training"),
    /outside its dedicated CC0-only original-sentence export scope/u
  );
});
