import assert from "node:assert/strict";
import {readFile} from "node:fs/promises";
import test from "node:test";
import {DATA_URL, validateBatch} from "../scripts/verify-own-personification-hyperbole-60.mjs";

const raw = await readFile(DATA_URL, "utf8");

test("covers personification and hyperbole in all 30 base languages", () => {
  assert.deepEqual(validateBatch(raw), {
    records: 60,
    languages: 30,
    personification: 30,
    hyperbole: 30,
    uniqueIds: 60,
    uniqueExamples: 60,
    verifiedUtf16Spans: 180
  });
});

test("rejects an altered non-human subject span", () => {
  const lines = raw.trimEnd().split(/\r?\n/u);
  const index = lines.findIndex(line => JSON.parse(line).sampleKind === "personification");
  const row = JSON.parse(lines[index]);
  row.nonHumanSubjectSpan.endUtf16 -= 1;
  lines[index] = JSON.stringify(row);
  assert.throws(() => validateBatch(lines.join("\n")), /UTF-16 span does not match/u);
});

test("rejects an altered hyperbolic expression span", () => {
  const lines = raw.trimEnd().split(/\r?\n/u);
  const index = lines.findIndex(line => JSON.parse(line).sampleKind === "hyperbole");
  const row = JSON.parse(lines[index]);
  row.exaggeratedExpressionSpan.startUtf16 += 1;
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
