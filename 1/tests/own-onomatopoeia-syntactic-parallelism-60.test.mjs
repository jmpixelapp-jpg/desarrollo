import assert from "node:assert/strict";
import {readFile} from "node:fs/promises";
import test from "node:test";
import {DATA_URL, validateBatch} from "../scripts/verify-own-onomatopoeia-syntactic-parallelism-60.mjs";

const raw = await readFile(DATA_URL, "utf8");

test("covers onomatopoeia and syntactic parallelism in all 30 base languages", () => {
  assert.deepEqual(validateBatch(raw), {
    records: 60,
    languages: 30,
    onomatopoeia: 30,
    syntacticParallelism: 30,
    uniqueIds: 60,
    uniqueExamples: 60,
    verifiedUtf16Spans: 360
  });
});

test("rejects a modified onomatopoeic sound span", () => {
  const lines = raw.trimEnd().split(/\r?\n/u);
  const index = lines.findIndex(line => JSON.parse(line).sampleKind === "onomatopoeia");
  const row = JSON.parse(lines[index]);
  row.soundImitationSpan.endUtf16 -= 1;
  lines[index] = JSON.stringify(row);
  assert.throws(() => validateBatch(lines.join("\n")), /UTF-16 span does not match/u);
});

test("rejects an incomplete parallel-unit annotation", () => {
  const lines = raw.trimEnd().split(/\r?\n/u);
  const index = lines.findIndex(line => JSON.parse(line).sampleKind === "syntactic-parallelism");
  const row = JSON.parse(lines[index]);
  row.parallelUnitSpans.pop();
  lines[index] = JSON.stringify(row);
  assert.throws(() => validateBatch(lines.join("\n")), /length === 3/u);
});

test("rejects duplicate entry IDs", () => {
  const lines = raw.trimEnd().split(/\r?\n/u);
  const first = JSON.parse(lines[0]);
  const second = JSON.parse(lines[1]);
  second.entryId = first.entryId;
  lines[1] = JSON.stringify(second);
  assert.throws(() => validateBatch(lines.join("\n")), /duplicate IDs/u);
});
