import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { DATA_URL, validateBatch } from "../scripts/verify-own-transfer-receipt-60.mjs";

const raw = await readFile(DATA_URL, "utf8");

test("covers the 30 base languages with one transfer and one receipt event each", () => {
  assert.deepEqual(validateBatch(raw), { records: 60, languages: 30, transfer: 30, receipt: 30, uniqueIds: 60, uniqueSentences: 60, utf16Spans: "valid" });
});

test("all role and event spans point to exact UTF-16 substrings", () => {
  const rows = raw.trimEnd().split(/\r?\n/u).map(line => JSON.parse(line));
  for (const x of rows) {
    for (const key of ["sentenceSpan", "predicateSpan", "themeSpan", "locationSpan", "actorSpan", "recipientSpan", "receiverSpan", "sourceSpan"]) {
      if (x[key]) assert.equal(x.sentence.slice(x[key].startUtf16, x[key].endUtf16), x[key].text, x.entryId + " " + key);
    }
  }
});

test("rejects a damaged location span", () => {
  const lines = raw.trimEnd().split(/\r?\n/u);
  const x = JSON.parse(lines[0]); x.locationSpan.endUtf16--;
  lines[0] = JSON.stringify(x);
  assert.throws(() => validateBatch(lines.join("\n")), /locationSpan UTF-16 mismatch/u);
});

test("rejects duplicate identifiers", () => {
  const lines = raw.trimEnd().split(/\r?\n/u);
  const x = JSON.parse(lines[1]); x.entryId = JSON.parse(lines[0]).entryId;
  lines[1] = JSON.stringify(x);
  assert.throws(() => validateBatch(lines.join("\n")), /duplicate entryId/u);
});

test("rejects omission of a base language", () => {
  const lines = raw.trimEnd().split(/\r?\n/u).filter(line => JSON.parse(line).languageCode !== "es");
  assert.throws(() => validateBatch(lines.join("\n")), /expected 60 records/u);
});

test("rejects a transfer row with receipt-only roles", () => {
  const lines = raw.trimEnd().split(/\r?\n/u);
  const x = JSON.parse(lines[0]); x.sourceSpan = x.actorSpan;
  lines[0] = JSON.stringify(x);
  assert.throws(() => validateBatch(lines.join("\n")), /transfer row cannot contain sourceSpan/u);
});

test("rejects an invented external translation source", () => {
  const lines = raw.trimEnd().split(/\r?\n/u);
  const x = JSON.parse(lines[0]); x.authorship.translatedFrom = "unknown";
  lines[0] = JSON.stringify(x);
  assert.throws(() => validateBatch(lines.join("\n")), /null/u);
});

test("rejects an unrecognized semantic frame label", () => {
  const lines = raw.trimEnd().split(/\r?\n/u);
  const x = JSON.parse(lines[0]); x.semanticRole = "generic-event";
  lines[0] = JSON.stringify(x);
  assert.throws(() => validateBatch(lines.join("\n")), /encodes-agent-theme-recipient-transfer/u);
});
