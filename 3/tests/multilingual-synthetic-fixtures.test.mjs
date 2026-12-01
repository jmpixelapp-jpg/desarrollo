import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";

const fixtureUrl = new URL("../fixtures/synthetic-multilingual/synthetic-smoke-30-languages.jsonl", import.meta.url);
const expectedLanguages = [
  "en", "zh", "es", "fr", "de", "ru", "ja", "pt", "it", "ar",
  "ko", "nl", "hi", "bn", "ur", "tr", "pl", "sv", "fa", "id",
  "vi", "el", "he", "uk", "ro", "cs", "th", "da", "no", "ta"
];

test("synthetic fixture contains one clearly marked sample for each target language", async () => {
  const raw = await readFile(fixtureUrl, "utf8");
  const rows = raw.trimEnd().split("\n").map((line, index) => {
    try { return JSON.parse(line); }
    catch { assert.fail("Invalid JSON on JSONL line " + (index + 1)); }
  });

  assert.equal(rows.length, 30);
  assert.deepEqual(rows.map(row => row.language).sort(), [...expectedLanguages].sort());
  assert.equal(new Set(rows.map(row => row.recordId)).size, 30);

  for (const row of rows) {
    assert.equal(row.schemaVersion, "synthetic-test-1.0.0");
    assert.equal(row.variantTag, row.language);
    assert.equal(row.provenance.kind, "assistant-authored-synthetic");
    assert.equal(row.provenance.humanAuthored, false);
    assert.equal(row.provenance.thirdPartySource, false);
    assert.ok(row.text.length > 40, row.language + " sample is unexpectedly short");
    assert.ok(["development", "validation", "test"].includes(row.partition));
  }
});

test("synthetic fixture partitions are balanced for smoke testing only", async () => {
  const raw = await readFile(fixtureUrl, "utf8");
  const rows = raw.trimEnd().split("\n").map(line => JSON.parse(line));
  const counts = Object.fromEntries(["development", "validation", "test"].map(partition => [
    partition, rows.filter(row => row.partition === partition).length
  ]));
  assert.deepEqual(counts, { development: 10, validation: 10, test: 10 });
});
