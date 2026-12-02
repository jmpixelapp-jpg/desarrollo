import assert from "node:assert/strict";
import {readFile} from "node:fs/promises";
import test from "node:test";
import {DATA_URL, validateBatch} from "../scripts/verify-own-pragmatics-acceptance-refusal-60.mjs";

const raw = await readFile(DATA_URL, "utf8");

test("covers acceptance and conditional refusal in all 30 paired language contexts", () => {
  assert.deepEqual(validateBatch(raw), {
    records: 60,
    languages: 30,
    pairedDialogueContexts: 30,
    acceptances: 30,
    refusals: 30,
    uniqueIds: 60,
    uniqueResponses: 60,
    verifiedUtf16Spans: 270
  });
});

test("rejects a modified acceptance commitment span", () => {
  const lines = raw.trimEnd().split(/\r?\n/u);
  const index = lines.findIndex(line => JSON.parse(line).sampleKind === "acceptance-commitment");
  const row = JSON.parse(lines[index]);
  row.commitmentSpan.endUtf16 -= 1;
  lines[index] = JSON.stringify(row);
  assert.throws(() => validateBatch(lines.join("\n")), /UTF-16 span does not match/u);
});

test("rejects a refusal whose alternative is missing", () => {
  const lines = raw.trimEnd().split(/\r?\n/u);
  const index = lines.findIndex(line => JSON.parse(line).sampleKind === "refusal-with-alternative");
  const row = JSON.parse(lines[index]);
  delete row.alternativeSpan;
  lines[index] = JSON.stringify(row);
  assert.throws(() => validateBatch(lines.join("\n")), /alternativeSpan: missing text/u);
});

test("rejects a pair that no longer shares the same request", () => {
  const lines = raw.trimEnd().split(/\r?\n/u);
  const index = lines.findIndex(line => JSON.parse(line).sampleKind === "refusal-with-alternative");
  const row = JSON.parse(lines[index]);
  row.requestTurn = "Can you do something else?";
  lines[index] = JSON.stringify(row);
  assert.throws(() => validateBatch(lines.join("\n")), /paired response request context differs/u);
});
