import assert from "node:assert/strict";
import {readFile} from "node:fs/promises";
import test from "node:test";
import {DATA_URL, validateBatch} from "../scripts/verify-own-character-relationship-trust-evolution-60.mjs";

const raw = await readFile(DATA_URL, "utf8");

test("covers established and weakened professional trust relationships in all 30 base languages", () => {
  assert.deepEqual(validateBatch(raw), {
    records: 60,
    languages: 30,
    established: 30,
    weakened: 30,
    linkedRelationshipPairs: 30,
    uniqueIds: 60,
    uniqueExamples: 60,
    verifiedUtf16Spans: 240
  });
});

test("rejects a modified relationship-event evidence span", () => {
  const lines = raw.trimEnd().split(/\r?\n/u);
  const index = lines.findIndex(line => JSON.parse(line).sampleKind === "relationship-weakened");
  const row = JSON.parse(lines[index]);
  row.eventEvidenceSpan.endUtf16 -= 1;
  lines[index] = JSON.stringify(row);
  assert.throws(() => validateBatch(lines.join("\n")), /UTF-16 span does not match/u);
});

test("rejects a self-relationship", () => {
  const lines = raw.trimEnd().split(/\r?\n/u);
  const row = JSON.parse(lines[0]);
  row.otherCharacterId = row.observerCharacterId;
  lines[0] = JSON.stringify(row);
  assert.throws(() => validateBatch(lines.join("\n")), /self-relationship is not allowed/u);
});

test("rejects duplicate entry IDs", () => {
  const lines = raw.trimEnd().split(/\r?\n/u);
  const first = JSON.parse(lines[0]);
  const second = JSON.parse(lines[1]);
  second.entryId = first.entryId;
  lines[1] = JSON.stringify(second);
  assert.throws(() => validateBatch(lines.join("\n")), /duplicate IDs/u);
});
