import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";
import { DATA_URL, validateBatch } from "../scripts/verify-own-meronymy-material-composition-60.mjs";

const raw = await readFile(DATA_URL, "utf8");

test("el lote cubre parte-todo y composición material en los 30 idiomas", () => {
  assert.deepEqual(validateBatch(raw), {
    records: 60,
    languages: 30,
    meronymyExamples: 30,
    materialCompositionExamples: 30,
    uniqueIds: 60,
    uniqueSentences: 60
  });
});

test("rechaza un span de parte con offset alterado", () => {
  const lines = raw.trimEnd().split(/\\r?\\n/u);
  const row = JSON.parse(lines[0]);
  row.partSpan.startUtf16 += 1;
  lines[0] = JSON.stringify(row);
  assert.throws(() => validateBatch(lines.join("\\n")), /span UTF-16 distinto/u);
});

test("rechaza un span de material con offset alterado", () => {
  const lines = raw.trimEnd().split(/\\r?\\n/u);
  const index = lines.findIndex(line => JSON.parse(line).sampleKind === "material-composition");
  const row = JSON.parse(lines[index]);
  row.materialSpan.endUtf16 -= 1;
  lines[index] = JSON.stringify(row);
  assert.throws(() => validateBatch(lines.join("\\n")), /span UTF-16 distinto/u);
});

test("rechaza IDs duplicados", () => {
  const lines = raw.trimEnd().split(/\\r?\\n/u);
  const first = JSON.parse(lines[0]);
  const second = JSON.parse(lines[1]);
  second.entryId = first.entryId;
  lines[1] = JSON.stringify(second);
  assert.throws(() => validateBatch(lines.join("\\n")), /IDs duplicados/u);
});
