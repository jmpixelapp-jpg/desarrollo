import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";
import {
  DATA_URL,
  validateBatch
} from "../scripts/verify-own-alternative-coordination-resultative-clauses-60.mjs";

const raw = await readFile(DATA_URL, "utf8");

test("el lote contiene disyunción y resultado en los 30 idiomas base", () => {
  assert.deepEqual(validateBatch(raw), {
    records: 60,
    languages: 30,
    alternativeCoordination: 30,
    resultativeClauses: 30,
    uniqueIds: 60
  });
});

test("rechaza un coordinante alternativo con span desplazado", () => {
  const lines = raw.trimEnd().split(/\r?\n/u);
  const row = JSON.parse(lines[0]);
  row.coordination.coordinationMarker.startUtf16 += 1;
  lines[0] = JSON.stringify(row);
  assert.throws(() => validateBatch(lines.join("\n")), /span distinto/u);
});

test("rechaza IDs duplicados", () => {
  const lines = raw.trimEnd().split(/\r?\n/u);
  const row = JSON.parse(lines[1]);
  row.entryId = JSON.parse(lines[0]).entryId;
  lines[1] = JSON.stringify(row);
  assert.throws(() => validateBatch(lines.join("\n")), /IDs duplicados/u);
});

test("rechaza una cláusula resultativa con span desplazado", () => {
  const lines = raw.trimEnd().split(/\r?\n/u);
  const index = lines.findIndex(line => JSON.parse(line).sampleKind === "resultative-consecutive-clause");
  const row = JSON.parse(lines[index]);
  row.subordination.resultClause.endUtf16 -= 1;
  lines[index] = JSON.stringify(row);
  assert.throws(() => validateBatch(lines.join("\n")), /span distinto/u);
});
