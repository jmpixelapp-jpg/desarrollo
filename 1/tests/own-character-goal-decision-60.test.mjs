import assert from "node:assert/strict";
import {readFile} from "node:fs/promises";
import test from "node:test";
import {DATA_URL, validateBatch} from "../scripts/verify-own-character-goal-decision-60.mjs";

const raw = await readFile(DATA_URL, "utf8");

test("covers stated character goals and later challenging decisions in all 30 base languages", () => {
  assert.deepEqual(validateBatch(raw), {
    records: 60,
    languages: 30,
    statedGoals: 30,
    challengingDecisions: 30,
    linkedCharacterGoalPairs: 30,
    uniqueIds: 60,
    uniqueExamples: 60,
    verifiedUtf16Spans: 210
  });
});

test("rejects a modified stated-goal expression span", () => {
  const lines = raw.trimEnd().split(/\r?\n/u);
  const index = lines.findIndex(line => JSON.parse(line).sampleKind === "stated-character-goal");
  const row = JSON.parse(lines[index]);
  row.goalExpressionSpan.endUtf16 -= 1;
  lines[index] = JSON.stringify(row);
  assert.throws(() => validateBatch(lines.join("\n")), /UTF-16 span does not match/u);
});

test("rejects a modified resource-reallocation span in a decision", () => {
  const lines = raw.trimEnd().split(/\r?\n/u);
  const index = lines.findIndex(line => JSON.parse(line).sampleKind === "goal-challenging-decision");
  const row = JSON.parse(lines[index]);
  row.reallocatedResourceSpan.startUtf16 += 1;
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
