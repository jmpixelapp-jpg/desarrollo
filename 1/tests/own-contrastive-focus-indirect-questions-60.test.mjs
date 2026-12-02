import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";
import { DATA_URL, validateBatch } from "../scripts/verify-own-contrastive-focus-indirect-questions-60.mjs";

const raw = await readFile(DATA_URL, "utf8");

test("el lote cubre foco contrastivo e interrogativas indirectas en los 30 idiomas", () => {
  assert.deepEqual(validateBatch(raw), {
    records: 60,
    languages: 30,
    contrastiveFocus: 30,
    indirectQuestions: 30,
    contentQuestions: 23,
    polarQuestions: 7,
    uniqueIds: 60
  });
});

test("rechaza un span de foco desplazado", () => {
  const lines = raw.trimEnd().split(/\r?\n/u);
  const first = JSON.parse(lines[0]);
  first.focus.focusedConstituent.startUtf16 += 1;
  lines[0] = JSON.stringify(first);
  assert.throws(() => validateBatch(lines.join("\n")), /span no coincide/u);
});

test("rechaza IDs duplicados", () => {
  const lines = raw.trimEnd().split(/\r?\n/u);
  const second = JSON.parse(lines[1]);
  second.entryId = JSON.parse(lines[0]).entryId;
  lines[1] = JSON.stringify(second);
  assert.throws(() => validateBatch(lines.join("\n")), /IDs duplicados/u);
});

test("rechaza una pregunta subordinada con marcador no localizado", () => {
  const lines = raw.trimEnd().split(/\r?\n/u);
  const questionIndex = lines.findIndex(line => JSON.parse(line).sampleKind === "indirect-interrogative-clause");
  const row = JSON.parse(lines[questionIndex]);
  row.indirectQuestion.interrogativeElement.startUtf16 += 1;
  lines[questionIndex] = JSON.stringify(row);
  assert.throws(() => validateBatch(lines.join("\n")), /span no coincide/u);
});
