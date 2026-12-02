import assert from "node:assert/strict";
import {readFile} from "node:fs/promises";
import test from "node:test";
import {DATA_URL, validateBatch} from "../scripts/verify-own-pragmatics-warning-reassurance-60.mjs";

const raw = await readFile(DATA_URL, "utf8");

test("covers warnings and evidence-based reassurance in all 30 paired language contexts", () => {
  assert.deepEqual(validateBatch(raw), {
    records: 60,
    languages: 30,
    pairedSituations: 30,
    warnings: 30,
    reassurances: 30,
    uniqueIds: 60,
    uniqueUtterances: 60,
    verifiedUtf16Spans: 270
  });
});

test("rejects a modified warning risk-consequence span", () => {
  const lines = raw.trimEnd().split(/\r?\n/u);
  const index = lines.findIndex(line => JSON.parse(line).sampleKind === "warning");
  const row = JSON.parse(lines[index]);
  row.riskConsequenceSpan.endUtf16 -= 1;
  lines[index] = JSON.stringify(row);
  assert.throws(() => validateBatch(lines.join("\n")), /UTF-16 span does not match/u);
});

test("rejects a reassurance without supporting evidence", () => {
  const lines = raw.trimEnd().split(/\r?\n/u);
  const index = lines.findIndex(line => JSON.parse(line).sampleKind === "reassurance");
  const row = JSON.parse(lines[index]);
  delete row.supportingEvidenceSpan;
  lines[index] = JSON.stringify(row);
  assert.throws(() => validateBatch(lines.join("\n")), /supportingEvidenceSpan: missing text/u);
});

test("rejects a pair with mismatched situation context", () => {
  const lines = raw.trimEnd().split(/\r?\n/u);
  const index = lines.findIndex(line => JSON.parse(line).sampleKind === "reassurance");
  const row = JSON.parse(lines[index]);
  row.situationContext = "A different shelf was repaired.";
  lines[index] = JSON.stringify(row);
  assert.throws(() => validateBatch(lines.join("\n")), /situationContext/u);
});
