import assert from "node:assert/strict";
import {readFile} from "node:fs/promises";
import test from "node:test";
import {DATA_URL, validateBatch} from "../scripts/verify-own-sensory-imagery-thermal-kinesthetic-60.mjs";

const raw = await readFile(DATA_URL, "utf8");

test("covers thermal and kinesthetic imagery in all 30 base languages", () => {
  assert.deepEqual(validateBatch(raw), {
    records: 60,
    languages: 30,
    thermal: 30,
    kinesthetic: 30,
    uniqueIds: 60,
    uniqueExamples: 60,
    verifiedUtf16Spans: 360
  });
});

test("rejects a modified thermal sensation-cue span", () => {
  const lines = raw.trimEnd().split(/\r?\n/u);
  const index = lines.findIndex(line => JSON.parse(line).sampleKind === "thermal");
  const row = JSON.parse(lines[index]);
  row.sensoryCueSpan.endUtf16 -= 1;
  lines[index] = JSON.stringify(row);
  assert.throws(() => validateBatch(lines.join("\n")), /UTF-16 span does not match/u);
});

test("rejects an absent body-location span for a kinesthetic sample", () => {
  const lines = raw.trimEnd().split(/\r?\n/u);
  const index = lines.findIndex(line => JSON.parse(line).sampleKind === "kinesthetic");
  const row = JSON.parse(lines[index]);
  delete row.bodyLocationSpan;
  lines[index] = JSON.stringify(row);
  assert.throws(() => validateBatch(lines.join("\n")), /bodyLocationSpan: missing text/u);
});

test("rejects duplicate entry IDs", () => {
  const lines = raw.trimEnd().split(/\r?\n/u);
  const first = JSON.parse(lines[0]);
  const second = JSON.parse(lines[1]);
  second.entryId = first.entryId;
  lines[1] = JSON.stringify(second);
  assert.throws(() => validateBatch(lines.join("\n")), /duplicate IDs/u);
});
