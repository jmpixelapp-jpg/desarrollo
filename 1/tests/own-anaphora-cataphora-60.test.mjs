import assert from "node:assert/strict";
import {readFile} from "node:fs/promises";
import test from "node:test";
import {DATA_URL, validateBatch} from "../scripts/verify-own-anaphora-cataphora-60.mjs";

const raw = await readFile(DATA_URL, "utf8");

test("covers anaphoric and cataphoric reference in all 30 base languages", () => {
  assert.deepEqual(validateBatch(raw), {
    records: 60,
    languages: 30,
    anaphoric: 30,
    cataphoric: 30,
    uniqueIds: 60,
    uniqueExamples: 60,
    verifiedUtf16Spans: 180
  });
});

test("checks that anaphoric and cataphoric spans occur in the correct order", () => {
  const summary = validateBatch(raw);
  assert.equal(summary.anaphoric, 30);
  assert.equal(summary.cataphoric, 30);
});

test("rejects a modified reference-expression UTF-16 span", () => {
  const lines = raw.trimEnd().split(/\r?\n/u);
  const index = lines.findIndex(line => JSON.parse(line).sampleKind === "anaphoric-coreference");
  const row = JSON.parse(lines[index]);
  row.referenceExpressionSpan.endUtf16 -= 1;
  lines[index] = JSON.stringify(row);
  assert.throws(() => validateBatch(lines.join("\n")), /UTF-16 span does not match/u);
});

test("rejects duplicate entry IDs", () => {
  const lines = raw.trimEnd().split(/\r?\n/u);
  const first = JSON.parse(lines[0]);
  const second = JSON.parse(lines[1]);
  second.entryId = first.entryId;
  lines[1] = JSON.stringify(second);
  assert.throws(() => validateBatch(lines.join("\n")), /duplicate IDs/u);
});
