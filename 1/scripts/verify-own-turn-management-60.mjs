import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { pathToFileURL } from "node:url";

export const DATA_URL = new URL("../data/own-language-packs/drafts/own-original-turn-management-60-v0.1.0.jsonl", import.meta.url);
export const LANGUAGE_CODES = ["en","zh","es","fr","de","ru","ja","pt","it","ar","ko","nl","hi","bn","ur","tr","pl","sv","fa","id","vi","el","he","uk","ro","cs","th","da","no","ta"];
const EXPECTED_BATCH = "OWN-BASE-TURN-MANAGEMENT-60-2026-12-02";

function assertSpan(text, span, label) {
  assert.ok(span && typeof span.text === "string" && span.text.length > 0, label + " missing");
  assert.ok(Number.isInteger(span.startUtf16) && Number.isInteger(span.endUtf16), label + " offsets must be integers");
  assert.ok(span.startUtf16 >= 0 && span.endUtf16 > span.startUtf16 && span.endUtf16 <= text.length, label + " bounds");
  assert.equal(text.slice(span.startUtf16, span.endUtf16), span.text, label + " UTF-16 mismatch");
}

export function validateBatch(raw) {
  const rows = raw.split(/\\r?\\n/u).filter(Boolean).map((line, index) => {
    try { return JSON.parse(line); }
    catch (error) { throw new Error("invalid JSONL line " + (index + 1) + ": " + error.message); }
  });
  assert.equal(rows.length, 60, "expected 60 records");
  assert.equal(new Set(rows.map(x => x.entryId)).size, 60, "duplicate entryId");
  assert.equal(new Set(rows.map(x => x.utterance)).size, 60, "duplicate utterance");
  assert.deepEqual([...new Set(rows.map(x => x.languageCode))].sort(), [...LANGUAGE_CODES].sort(), "language coverage mismatch");
  const byLanguage = new Map();
  const kinds = new Map();
  for (const x of rows) {
    assert.equal(x.schemaVersion, "0.1.0");
    assert.equal(x.batchId, EXPECTED_BATCH);
    assert.equal(x.family, "conversation-pragmatics");
    assert.equal(x.annotationStatus, "candidate");
    assert.equal(x.packageIntegration, false);
    assert.equal(x.offsetUnit, "utf16");
    assert.equal(x.authorship?.status, "assistant-authored-original-draft");
    assert.equal(x.authorship?.writtenSpecificallyFor, "Motor Literario");
    assert.equal(x.authorship?.writtenDirectlyInTargetLanguage, true);
    assert.equal(x.authorship?.translatedFrom, null);
    assert.equal(x.authorship?.externalTextCopied, false);
    assert.equal(x.sourcePolicy, "no-third-party-dataset-used");
    assert.equal(x.review?.nativeSpeakerStatus, "pending");
    assert.equal(x.review?.regionalPragmaticsStatus, "pending");
    assert.equal(x.review?.culturalReviewStatus, "pending");
    assert.equal(x.review?.rightsStatus, "pending-human-review");
    assert.equal(x.review?.privacyStatus, "pending");
    assert.equal(x.review?.goldStatus, "not-gold");
    assert.equal(x.review?.empiricalCorpusStatus, "not-empirical-corpus");
    assert.equal(x.languageTag, x.languageCode);
    assert.equal(x.variantTag, x.languageCode);
    assert.ok(typeof x.languageName === "string" && x.languageName.length > 0);
    assert.ok(Array.isArray(x.scriptCodes) && x.scriptCodes.length > 0);
    assert.ok(["ltr", "rtl"].includes(x.direction));
    assert.ok(typeof x.utterance === "string" && x.utterance.length > 0);
    assertSpan(x.utterance, x.utteranceSpan, "utteranceSpan");
    assertSpan(x.utterance, x.turnCueSpan, "turnCueSpan");
    assert.ok(typeof x.conversationContextEs === "string" && x.conversationContextEs.length > 0);
    if (x.sampleKind === "backchannel-listener-continuer") {
      assert.equal(x.turnFunction, "signals-listening-without-explicitly-taking-floor");
      assert.equal(x.floorControl, "yields-or-maintains-listener-role");
    } else if (x.sampleKind === "floor-holding-request") {
      assert.equal(x.turnFunction, "requests-time-to-complete-current-speaking-turn");
      assert.equal(x.floorControl, "retains-current-speaker-floor");
    } else assert.fail("unexpected sampleKind: " + x.sampleKind);
    kinds.set(x.sampleKind, (kinds.get(x.sampleKind) || 0) + 1);
    const pair = byLanguage.get(x.languageCode) || { backchannel: 0, floor: 0 };
    if (x.sampleKind === "backchannel-listener-continuer") pair.backchannel++;
    if (x.sampleKind === "floor-holding-request") pair.floor++;
    byLanguage.set(x.languageCode, pair);
  }
  assert.equal(kinds.get("backchannel-listener-continuer"), 30);
  assert.equal(kinds.get("floor-holding-request"), 30);
  for (const code of LANGUAGE_CODES) {
    const pair = byLanguage.get(code);
    assert.ok(pair, "missing language " + code);
    assert.equal(pair.backchannel, 1, "expected one backchannel for " + code);
    assert.equal(pair.floor, 1, "expected one floor-holder for " + code);
  }
  return { records: 60, languages: 30, backchannels: 30, floorHolders: 30, uniqueIds: 60, uniqueUtterances: 60, utf16Spans: "valid" };
}
export async function verifyFile() { return validateBatch(await readFile(DATA_URL, "utf8")); }
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  try { console.log("DATA-110 valid:", await verifyFile()); }
  catch (error) { console.error(error); process.exitCode = 1; }
}
