import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { DATA_URL, validateBatch } from "../scripts/verify-own-turn-management-60.mjs";

const raw = await readFile(DATA_URL, "utf8");

test("covers 30 base languages with one backchannel and one floor-holding turn each", () => {
  assert.deepEqual(validateBatch(raw), { records: 60, languages: 30, backchannels: 30, floorHolders: 30, uniqueIds: 60, uniqueUtterances: 60, utf16Spans: "valid" });
});

test("all utterance and turn-cue offsets match their exact UTF-16 substrings", () => {
  const rows = raw.trimEnd().split(/\\r?\\n/u).map(line => JSON.parse(line));
  for (const x of rows) for (const key of ["utteranceSpan", "turnCueSpan"]) {
    assert.equal(x.utterance.slice(x[key].startUtf16, x[key].endUtf16), x[key].text, x.entryId + " " + key);
  }
});

test("rejects a corrupted turn-cue offset", () => {
  const lines = raw.trimEnd().split(/\\r?\\n/u);
  const x = JSON.parse(lines[0]); x.turnCueSpan.endUtf16--;
  lines[0] = JSON.stringify(x);
  assert.throws(() => validateBatch(lines.join("\\n")), /turnCueSpan UTF-16 mismatch/u);
});

test("rejects duplicate identifiers", () => {
  const lines = raw.trimEnd().split(/\\r?\\n/u);
  const x = JSON.parse(lines[1]); x.entryId = JSON.parse(lines[0]).entryId;
  lines[1] = JSON.stringify(x);
  assert.throws(() => validateBatch(lines.join("\\n")), /duplicate entryId/u);
});

test("rejects a missing base language", () => {
  const lines = raw.trimEnd().split(/\\r?\\n/u).filter(line => JSON.parse(line).languageCode !== "es");
  assert.throws(() => validateBatch(lines.join("\\n")), /expected 60 records/u);
});

test("rejects a backchannel labelled as a floor-holding act", () => {
  const lines = raw.trimEnd().split(/\\r?\\n/u);
  const x = JSON.parse(lines[0]); x.turnFunction = "requests-time-to-complete-current-speaking-turn";
  lines[0] = JSON.stringify(x);
  assert.throws(() => validateBatch(lines.join("\\n")), /signals-listening-without-explicitly-taking-floor/u);
});

test("rejects a translation-based rather than directly authored record", () => {
  const lines = raw.trimEnd().split(/\\r?\\n/u);
  const x = JSON.parse(lines[0]); x.authorship.translatedFrom = "es";
  lines[0] = JSON.stringify(x);
  assert.throws(() => validateBatch(lines.join("\\n")), /null/u);
});

test("rejects an unrecognized interaction family", () => {
  const lines = raw.trimEnd().split(/\\r?\\n/u);
  const x = JSON.parse(lines[0]); x.family = "generic-text";
  lines[0] = JSON.stringify(x);
  assert.throws(() => validateBatch(lines.join("\\n")), /conversation-pragmatics/u);
});
