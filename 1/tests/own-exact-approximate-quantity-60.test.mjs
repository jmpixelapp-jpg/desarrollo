import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { DATA_URL, validateBatch } from "../scripts/verify-own-exact-approximate-quantity-60.mjs";
const raw = await readFile(DATA_URL, "utf8");
test("covers 30 languages with 30 exact and 30 approximate quantities", () => {
  assert.deepEqual(validateBatch(raw), { records: 60, languages: 30, exact: 30, approximate: 30, uniqueIds: 60, uniqueSentences: 60 });
});
test("rejects a damaged whole-sentence span", () => {
  const lines = raw.trimEnd().split(/\r?\n/u); const x = JSON.parse(lines[0]); x.sentenceSpan.endUtf16--; lines[0] = JSON.stringify(x);
  assert.throws(() => validateBatch(lines.join("\n")), /UTF-16 mismatch/u);
});
test("rejects a damaged quantity-cue span", () => {
  const lines = raw.trimEnd().split(/\r?\n/u); const x = JSON.parse(lines[0]); x.quantityCueSpan.startUtf16++; lines[0] = JSON.stringify(x);
  assert.throws(() => validateBatch(lines.join("\n")), /UTF-16 mismatch/u);
});
test("rejects a damaged numeral span", () => {
  const lines = raw.trimEnd().split(/\r?\n/u); const x = JSON.parse(lines[0]); x.numeralSpan.endUtf16--; lines[0] = JSON.stringify(x);
  assert.throws(() => validateBatch(lines.join("\n")), /UTF-16 mismatch/u);
});
test("rejects a damaged counted-noun span", () => {
  const lines = raw.trimEnd().split(/\r?\n/u); const x = JSON.parse(lines[0]); x.countedNounSpan.endUtf16--; lines[0] = JSON.stringify(x);
  assert.throws(() => validateBatch(lines.join("\n")), /UTF-16 mismatch/u);
});
test("rejects duplicate record identifiers", () => {
  const lines = raw.trimEnd().split(/\r?\n/u); const x = JSON.parse(lines[1]); x.entryId = JSON.parse(lines[0]).entryId; lines[1] = JSON.stringify(x);
  assert.throws(() => validateBatch(lines.join("\n")), /duplicate entryId/u);
});

test("rejects unrelated inherited annotation spans", () => {
  const lines = raw.trimEnd().split(/\r?\n/u);
  const x = JSON.parse(lines[0]);
  x.predicateSpan = { text: "unrelated", startUtf16: 0, endUtf16: 9 };
  lines[0] = JSON.stringify(x);
  assert.throws(() => validateBatch(lines.join("\n")), /unexpected legacy field predicateSpan/u);
});
