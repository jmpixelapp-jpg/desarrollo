import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { DATA_URL, validateBatch } from "../scripts/verify-own-meteorological-events-60.mjs";
const raw = await readFile(DATA_URL, "utf8");
test("covers 30 base languages with one precipitation and one strong-wind event each", () => {
  assert.deepEqual(validateBatch(raw), { records: 60, languages: 30, precipitation: 30, strongWind: 30, uniqueIds: 60, uniqueSentences: 60, utf16Spans: "valid" });
});
test("all sentence, weather, predicate, time and location spans match exact UTF-16 substrings", () => {
  const rows = raw.trimEnd().split(/\r?\n/u).map(line => JSON.parse(line));
  for (const x of rows) for (const key of ["sentenceSpan", "weatherCueSpan", "predicateSpan", "temporalSpan", "locationSpan"]) {
    assert.equal(x.sentence.slice(x[key].startUtf16, x[key].endUtf16), x[key].text, x.entryId + " " + key);
  }
});
test("rejects a corrupted weather-cue offset", () => {
  const lines = raw.trimEnd().split(/\r?\n/u);
  const x = JSON.parse(lines[0]); x.weatherCueSpan.endUtf16--;
  lines[0] = JSON.stringify(x);
  assert.throws(() => validateBatch(lines.join("\n")), /weatherCueSpan UTF-16 mismatch/u);
});
test("rejects duplicate identifiers", () => {
  const lines = raw.trimEnd().split(/\r?\n/u);
  const x = JSON.parse(lines[1]); x.entryId = JSON.parse(lines[0]).entryId;
  lines[1] = JSON.stringify(x);
  assert.throws(() => validateBatch(lines.join("\n")), /duplicate entryId/u);
});
test("rejects duplicate sentences across languages", () => {
  const lines = raw.trimEnd().split(/\r?\n/u);
  const first = JSON.parse(lines[0]); const second = JSON.parse(lines[2]);
  second.sentence = first.sentence; second.sentenceSpan = first.sentenceSpan;
  lines[2] = JSON.stringify(second);
  assert.throws(() => validateBatch(lines.join("\n")), /duplicate sentence/u);
});
test("rejects a missing base language", () => {
  const lines = raw.trimEnd().split(/\r?\n/u).filter(line => JSON.parse(line).languageCode !== "es");
  assert.throws(() => validateBatch(lines.join("\n")), /expected 60 records/u);
});
test("rejects a precipitation record with a wind semantic role", () => {
  const lines = raw.trimEnd().split(/\r?\n/u);
  const x = JSON.parse(lines[0]); x.semanticRole = "depicts-strong-wind-in-a-located-time";
  lines[0] = JSON.stringify(x);
  assert.throws(() => validateBatch(lines.join("\n")), /depicts-rainfall-in-a-located-time/u);
});
test("rejects a record not authored directly in the target language", () => {
  const lines = raw.trimEnd().split(/\r?\n/u);
  const x = JSON.parse(lines[0]); x.authorship.translatedFrom = "es";
  lines[0] = JSON.stringify(x);
  assert.throws(() => validateBatch(lines.join("\n")), /null/u);
});
