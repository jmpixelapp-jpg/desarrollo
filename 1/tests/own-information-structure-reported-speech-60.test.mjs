import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";
import { DATA_URL, validateBatch } from "../scripts/verify-own-information-structure-reported-speech-60.mjs";

const raw = await readFile(DATA_URL, "utf8");

test("el lote cubre dos ejemplos y los dos fenómenos en los 30 idiomas", () => {
  assert.deepEqual(validateBatch(raw), {
    records: 60,
    languages: 30,
    topicComment: 30,
    indirectReportedSpeech: 30,
    uniqueIds: 60
  });
});

test("rechaza un span UTF-16 desplazado", () => {
  const lines = raw.trimEnd().split(/\r?\n/u);
  const first = JSON.parse(lines[0]);
  first.informationStructure.topic.startUtf16 += 1;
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

test("rechaza una fila ausente", () => {
  const lines = raw.trimEnd().split(/\r?\n/u);
  lines.pop();
  assert.throws(() => validateBatch(lines.join("\n")), /exactamente 60/u);
});
