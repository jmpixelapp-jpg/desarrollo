import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { spawnSync } from "node:child_process";
import { fileURLToPath, pathToFileURL } from "node:url";
import {
  auditEventRelations
} from "../scripts/verify-own-event-overlap-interruption-60.mjs";

const dataUrl = new URL("../data/own-language-packs/drafts/own-original-event-overlap-interruption-60-v0.1.0.jsonl", import.meta.url);
const verifierUrl = new URL("../scripts/verify-own-event-overlap-interruption-60.mjs", import.meta.url);
const rows = (await readFile(dataUrl, "utf8")).trim().split(/\r?\n/u).map((line) => JSON.parse(line));
const languageCodes = [
  "en","zh","es","fr","de","ru","ja","pt","it","ar",
  "ko","nl","hi","bn","ur","tr","pl","sv","fa","id",
  "vi","el","he","uk","ro","cs","th","da","no","ta"
];

test("contains one simultaneous-overlap and one interruption example in all 30 base languages", () => {
  const byLanguage = new Map();
  for (const row of rows) {
    const current = byLanguage.get(row.languageCode) ?? [];
    current.push(row.conceptId);
    byLanguage.set(row.languageCode, current);
  }
  assert.equal(byLanguage.size, 30);
  assert.deepEqual([...byLanguage.keys()].sort(), [...languageCodes].sort());
  for (const [language, concepts] of byLanguage) {
    assert.equal(concepts.length, 2, language);
    assert.deepEqual([...concepts].sort(), [
      "ONGOING_EVENT_INTERRUPTION",
      "SIMULTANEOUS_EVENT_OVERLAP"
    ], language);
  }
});

test("all event and temporal marker spans are exact UTF-16 slices", () => {
  for (const row of rows) {
    const expected = row.conceptId === "SIMULTANEOUS_EVENT_OVERLAP"
      ? ["backgroundEvent", "concurrentEvent", "temporalMarker"]
      : ["ongoingEvent", "interruptingEvent", "interruptionCue"];
    for (const key of expected) {
      const span = row.spans[key];
      assert.ok(Number.isInteger(span.startUtf16), row.entryId + " " + key);
      assert.ok(Number.isInteger(span.endUtf16), row.entryId + " " + key);
      assert.equal(row.sentence.slice(span.startUtf16, span.endUtf16), span.text, row.entryId + " " + key);
    }
  }
});

test("preserves language writing systems, direction, original-draft provenance and pending review", () => {
  const rtl = new Set(["ar", "fa", "he", "ur"]);
  for (const row of rows) {
    assert.equal(row.languageTag, row.languageCode);
    assert.equal(row.variantTag, row.languageCode);
    assert.equal(row.direction, rtl.has(row.languageCode) ? "rtl" : "ltr");
    assert.equal(row.annotationStatus, "candidate");
    assert.equal(row.authorship.status, "assistant-authored-original-draft");
    assert.equal(row.authorship.writtenDirectlyInTargetLanguage, true);
    assert.equal(row.authorship.translatedFrom, null);
    assert.equal(row.authorship.externalTextCopied, false);
    assert.equal(row.sourcePolicy, "no-third-party-dataset-used");
    assert.equal(row.review.nativeSpeakerStatus, "pending");
    assert.equal(row.review.rightsStatus, "pending-human-review");
    assert.equal(row.review.privacyStatus, "pending");
    assert.equal(row.review.goldStatus, "not-gold");
    assert.equal(row.review.empiricalCorpusStatus, "not-empirical-corpus");
    assert.equal(row.packageIntegration, false);
    assert.equal(row.offsetUnit, "utf16");
  }
});

test("standalone verifier accepts the published 60-row batch", () => {
  const result = spawnSync(process.execPath, [fileURLToPath(verifierUrl)], { encoding: "utf8" });
  assert.equal(result.status, 0, result.stderr || result.stdout);
  assert.match(result.stdout, /PASS event overlap\/interruption: 60 rows; 30\/30 languages/u);
});

test("auditor rejects corrupted event spans and duplicate IDs", () => {
  const corrupted = structuredClone(rows);
  corrupted[0].spans.temporalMarker.endUtf16++;
  corrupted[1].entryId = corrupted[0].entryId;
  const result = auditEventRelations(corrupted);
  assert.equal(result.ok, false);
  assert.ok(result.errors.some((item) => item.includes("temporalMarker")));
  assert.ok(result.errors.some((item) => item.includes("Duplicate or missing entryId")));
});
