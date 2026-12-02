import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import test from "node:test";
import { BASE_LANGUAGES, validateOwnPerfectivePastFuture60 } from "../scripts/verify-own-perfective-past-future-60.mjs";

const DATA = resolve(dirname(fileURLToPath(import.meta.url)), "../data/own-language-packs/drafts/own-original-perfective-past-future-60-v0.1.0.jsonl");
const source = await readFile(DATA, "utf8");

test("60 original perfective/resultative and past/future records cover all 30 base languages", () => {
  const rows = validateOwnPerfectivePastFuture60(source);
  assert.equal(rows.length, 60);
  assert.equal(BASE_LANGUAGES.length, 30);
  assert.equal(rows.filter(row => row.sampleKind === "verbal-aspect-perfective-resultative").length, 30);
  assert.equal(rows.filter(row => row.sampleKind === "temporal-reference-past-future").length, 30);
});

test("validator rejects corrupted UTF-16 offsets", () => {
  const lines = source.trimEnd().split("\n");
  const row = JSON.parse(lines[0]);
  row.aspectMarkers[0].startUtf16 += 1;
  lines[0] = JSON.stringify(row);
  assert.throws(() => validateOwnPerfectivePastFuture60(lines.join("\n") + "\n"), /wrong UTF-16 span/);
});

test("validator rejects a missing language record", () => {
  const lines = source.trimEnd().split("\n");
  lines.pop();
  assert.throws(() => validateOwnPerfectivePastFuture60(lines.join("\n") + "\n"), /expected exactly 60/);
});

test("validator rejects temporal records with reversed past/future markers", () => {
  const lines = source.trimEnd().split("\n");
  const index = lines.findIndex(line => JSON.parse(line).sampleKind === "temporal-reference-past-future");
  const row = JSON.parse(lines[index]);
  [row.pastTimeMarker, row.futureTimeMarker] = [row.futureTimeMarker, row.pastTimeMarker];
  lines[index] = JSON.stringify(row);
  assert.throws(() => validateOwnPerfectivePastFuture60(lines.join("\n") + "\n"), /past marker must precede future marker/);
});
