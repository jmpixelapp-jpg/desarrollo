import assert from "node:assert/strict";
import {readFile} from "node:fs/promises";
import test from "node:test";
import {DATA_URL, validateBatch} from "../scripts/verify-own-characterization-direct-indirect-60.mjs";

const raw = await readFile(DATA_URL, "utf8");

test("covers direct and indirect characterization in all 30 base languages", () => {
  assert.deepEqual(validateBatch(raw), {
    records: 60,
    languages: 30,
    direct: 30,
    indirect: 30,
    characters: 30,
    uniqueIds: 60,
    uniqueExamples: 60,
    verifiedUtf16Spans: 180
  });
});

test("rejects an altered direct-trait evidence span", () => {
  const lines = raw.trimEnd().split(/\r?\n/u);
  const index = lines.findIndex(line => JSON.parse(line).sampleKind === "direct-characterization");
  const row = JSON.parse(lines[index]);
  row.evidenceSpan.endUtf16 -= 1;
  lines[index] = JSON.stringify(row);
  assert.throws(() => validateBatch(lines.join("\n")), /UTF-16 span does not match/u);
});

test("rejects an altered indirect-behavior evidence span", () => {
  const lines = raw.trimEnd().split(/\r?\n/u);
  const index = lines.findIndex(line => JSON.parse(line).sampleKind === "indirect-characterization");
  const row = JSON.parse(lines[index]);
  row.evidenceSpan.startUtf16 += 1;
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
