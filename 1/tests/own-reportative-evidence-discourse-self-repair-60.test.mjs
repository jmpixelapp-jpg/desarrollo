import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";
import { DATA_URL, validateBatch } from "../scripts/verify-own-reportative-evidence-discourse-self-repair-60.mjs";

const raw = await readFile(DATA_URL, "utf8");

test("el lote cubre evidencialidad reportativa y autocorrección en los 30 idiomas", () => {
  assert.deepEqual(validateBatch(raw), {
    records: 60, languages: 30, reportativeEvidence: 30, discourseSelfRepair: 30, uniqueIds: 60
  });
});

test("rechaza una fuente reportativa con span desplazado", () => {
  const lines = raw.trimEnd().split(/\r?\n/u);
  const row = JSON.parse(lines[0]);
  row.evidentiality.evidenceSource.startUtf16 += 1;
  lines[0] = JSON.stringify(row);
  assert.throws(() => validateBatch(lines.join("\n")), /span no coincide/u);
});

test("rechaza IDs duplicados", () => {
  const lines = raw.trimEnd().split(/\r?\n/u);
  const row = JSON.parse(lines[1]);
  row.entryId = JSON.parse(lines[0]).entryId;
  lines[1] = JSON.stringify(row);
  assert.throws(() => validateBatch(lines.join("\n")), /IDs duplicados/u);
});

test("rechaza una expresión corregida con span desplazado", () => {
  const lines = raw.trimEnd().split(/\r?\n/u);
  const i = lines.findIndex(line => JSON.parse(line).sampleKind === "discourse-self-repair-echo-correction");
  const row = JSON.parse(lines[i]);
  row.discourseRepair.correctedExpression.startUtf16 += 1;
  lines[i] = JSON.stringify(row);
  assert.throws(() => validateBatch(lines.join("\n")), /span no coincide/u);
});
