import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";
import { DATA_URL, validateBatch } from "../scripts/verify-own-instrumental-comitative-60.mjs";

const raw = await readFile(DATA_URL, "utf8");

test("el lote cubre instrumental y comitativo en los 30 idiomas", () => {
  assert.deepEqual(validateBatch(raw), {
    records: 60,
    languages: 30,
    instrumentalExamples: 30,
    comitativeExamples: 30,
    uniqueIds: 60
  });
});

test("rechaza un instrumento con offset alterado", () => {
  const lines = raw.trimEnd().split(/\r?\n/u);
  const row = JSON.parse(lines[0]);
  row.instrumentEntitySpan.startUtf16 += 1;
  lines[0] = JSON.stringify(row);
  assert.throws(() => validateBatch(lines.join("\n")), /span UTF-16 distinto/u);
});

test("rechaza un acompañante comitativo con offset alterado", () => {
  const lines = raw.trimEnd().split(/\r?\n/u);
  const index = lines.findIndex(line => JSON.parse(line).sampleKind === "comitative-human-accompaniment");
  const row = JSON.parse(lines[index]);
  row.companionSpan.endUtf16 -= 1;
  lines[index] = JSON.stringify(row);
  assert.throws(() => validateBatch(lines.join("\n")), /span UTF-16 distinto/u);
});

test("rechaza IDs duplicados", () => {
  const lines = raw.trimEnd().split(/\r?\n/u);
  const first = JSON.parse(lines[0]);
  const second = JSON.parse(lines[1]);
  second.entryId = first.entryId;
  lines[1] = JSON.stringify(second);
  assert.throws(() => validateBatch(lines.join("\n")), /IDs duplicados/u);
});