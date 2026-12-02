import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { pathToFileURL } from "node:url";
export const DATA_URL = new URL("../data/own-language-packs/drafts/own-original-exact-approximate-quantity-60-v0.1.0.jsonl", import.meta.url);
export const LANGUAGE_CODES = ["en","zh","es","fr","de","ru","ja","pt","it","ar","ko","nl","hi","bn","ur","tr","pl","sv","fa","id","vi","el","he","uk","ro","cs","th","da","no","ta"];
const EXPECTED_BATCH = "OWN-BASE-EXACT-APPROXIMATE-QUANTITY-60-2026-12-02";
function assertSpan(sentence, span, label) {
  assert.ok(span && typeof span.text === "string", label + " missing");
  assert.ok(Number.isInteger(span.startUtf16) && Number.isInteger(span.endUtf16), label + " offsets must be integers");
  assert.ok(span.startUtf16 >= 0 && span.endUtf16 >= span.startUtf16 && span.endUtf16 <= sentence.length, label + " bounds");
  assert.equal(sentence.slice(span.startUtf16, span.endUtf16), span.text, label + " UTF-16 mismatch");
}
export function validateBatch(raw) {
  const rows = raw.split(/\r?\n/u).filter(Boolean).map((line, index) => {
    try { return JSON.parse(line); } catch (error) { throw new Error("invalid JSONL line " + (index + 1) + ": " + error.message); }
  });
  assert.equal(rows.length, 60, "expected 60 records");
  assert.equal(new Set(rows.map(x => x.entryId)).size, 60, "duplicate entryId");
  assert.equal(new Set(rows.map(x => x.sentence)).size, 60, "duplicate sentence");
  assert.deepEqual([...new Set(rows.map(x => x.languageCode))].sort(), [...LANGUAGE_CODES].sort(), "language coverage mismatch");
  const counts = new Map();
  for (const x of rows) {
    assert.equal(x.batchId, EXPECTED_BATCH);
    assert.equal(x.family, "semantics-pragmatics");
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
    assert.ok(typeof x.languageName === "string" && x.languageName.length > 0);
    assert.ok(typeof x.languageTag === "string" && x.languageTag.length > 0);
    assert.ok(Array.isArray(x.scriptCodes) && x.scriptCodes.length > 0);
    assert.ok(["ltr", "rtl"].includes(x.direction));
    assert.ok(typeof x.sentence === "string" && x.sentence.length > 0);
    for (const key of ["sentenceSpan", "quantityCueSpan", "numeralSpan", "countedNounSpan"]) assertSpan(x.sentence, x[key], key);
    for (const key of ["participantGroupSpan", "predicateSpan", "aspectCueSpan"]) assert.equal(Object.hasOwn(x, key), false, "unexpected legacy field " + key);
    assert.notEqual(x.quantityCueSpan.startUtf16, x.numeralSpan.startUtf16, "cue and numeral must be distinct");
    if (x.sampleKind === "exact-numerical-quantity") {
      assert.equal(x.semanticRole, "asserts-the-number-of-counted-entities-as-exact");
    } else if (x.sampleKind === "approximate-numerical-quantity") {
      assert.equal(x.semanticRole, "presents-the-number-of-counted-entities-as-an-estimate");
    } else assert.fail("unexpected sampleKind: " + x.sampleKind);
    counts.set(x.sampleKind, (counts.get(x.sampleKind) || 0) + 1);
  }
  assert.equal(counts.get("exact-numerical-quantity"), 30);
  assert.equal(counts.get("approximate-numerical-quantity"), 30);
  for (const code of LANGUAGE_CODES) assert.equal(rows.filter(x => x.languageCode === code).length, 2, "expected two rows for " + code);
  return { records: 60, languages: 30, exact: 30, approximate: 30, uniqueIds: 60, uniqueSentences: 60 };
}
export async function verifyFile() { return validateBatch(await readFile(DATA_URL, "utf8")); }
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  try { console.log("DATA-108 valid:", await verifyFile()); }
  catch (error) { console.error(error); process.exitCode = 1; }
}
