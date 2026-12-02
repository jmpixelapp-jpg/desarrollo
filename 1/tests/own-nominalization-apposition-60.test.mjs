import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";
import { DATA_URL, validateBatch } from "../scripts/verify-own-nominalization-apposition-60.mjs";

const raw = await readFile(DATA_URL, "utf8");

test("cubre nominalización y aposición explicativa en los 30 idiomas", () => {
  assert.deepEqual(validateBatch(raw), {
    records:60,languages:30,nominalizations:30,appositions:30,uniqueIds:60,uniqueSentences:60
  });
});

test("rechaza offsets UTF-16 incorrectos en la nominalización", () => {
  const lines = raw.trimEnd().split(/\\r?\\n/u);
  const index = lines.findIndex(line => JSON.parse(line).sampleKind === "event-nominalization");
  const row = JSON.parse(lines[index]);
  row.nominalizationSpan.endUtf16 -= 1;
  lines[index] = JSON.stringify(row);
  assert.throws(() => validateBatch(lines.join("\\n")), /span UTF-16 distinto/u);
});

test("rechaza offsets UTF-16 incorrectos en la aposición", () => {
  const lines = raw.trimEnd().split(/\\r?\\n/u);
  const index = lines.findIndex(line => JSON.parse(line).sampleKind === "appositive-identification");
  const row = JSON.parse(lines[index]);
  row.appositiveSpan.startUtf16 += 1;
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
