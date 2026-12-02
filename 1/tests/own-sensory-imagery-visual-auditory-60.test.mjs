import assert from "node:assert/strict";
import {readFile} from "node:fs/promises";
import test from "node:test";
import {DATA_URL, validateBatch} from "../scripts/verify-own-sensory-imagery-visual-auditory-60.mjs";

const raw = await readFile(DATA_URL, "utf8");

test("covers visual and auditory imagery in all 30 base languages", () => {
  assert.deepEqual(validateBatch(raw), {
    records: 60,
    languages: 30,
    visual: 30,
    auditory: 30,
    uniqueIds: 60,
    uniqueExamples: 60,
    verifiedUtf16Spans: 300
  });
});

test("rejects a modified visual sensory-cue span", () => {
  const lines = raw.trimEnd().split(/\r?\n/u);
  const index = lines.findIndex(line => JSON.parse(line).sampleKind === "visual");
  const row = JSON.parse(lines[index]);
  row.sensoryCueSpan.endUtf16 -= 1;
  lines[index] = JSON.stringify(row);
  assert.throws(() => validateBatch(lines.join("\n")), /UTF-16 span does not match/u);
});

test("rejects an auditory stimulus outside the annotated sound expression", () => {
  const lines = raw.trimEnd().split(/\r?\n/u);
  const index = lines.findIndex(line => JSON.parse(line).sampleKind === "auditory");
  const row = JSON.parse(lines[index]);
  row.stimulusSpan.startUtf16 += 1;
  lines[index] = JSON.stringify(row);
  assert.throws(() => validateBatch(lines.join("\n")), /UTF-16 span does not match|stimulus: span must be inside/iu);
});

test("rejects duplicate entry IDs", () => {
  const lines = raw.trimEnd().split(/\r?\n/u);
  const first = JSON.parse(lines[0]);
  const second = JSON.parse(lines[1]);
  second.entryId = first.entryId;
  lines[1] = JSON.stringify(second);
  assert.throws(() => validateBatch(lines.join("\n")), /duplicate IDs/u);
});
