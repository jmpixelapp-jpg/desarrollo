import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { pathToFileURL } from "node:url";

export const DATA_URL = new URL("../data/own-language-packs/drafts/own-original-transfer-receipt-60-v0.1.0.jsonl", import.meta.url);
export const LANGUAGE_CODES = ["en","zh","es","fr","de","ru","ja","pt","it","ar","ko","nl","hi","bn","ur","tr","pl","sv","fa","id","vi","el","he","uk","ro","cs","th","da","no","ta"];
const EXPECTED_BATCH = "OWN-BASE-TRANSFER-RECEIPT-60-2026-12-02";

function assertSpan(sentence, span, label) {
  assert.ok(span && typeof span.text === "string" && span.text.length > 0, label + " missing");
  assert.ok(Number.isInteger(span.startUtf16) && Number.isInteger(span.endUtf16), label + " offsets must be integers");
  assert.ok(span.startUtf16 >= 0 && span.endUtf16 > span.startUtf16 && span.endUtf16 <= sentence.length, label + " bounds");
  assert.equal(sentence.slice(span.startUtf16, span.endUtf16), span.text, label + " UTF-16 mismatch");
}

export function validateBatch(raw) {
  const rows = raw.split(/\r?\n/u).filter(Boolean).map((line, index) => {
    try { return JSON.parse(line); }
    catch (error) { throw new Error("invalid JSONL line " + (index + 1) + ": " + error.message); }
  });
  assert.equal(rows.length, 60, "expected 60 records");
  assert.equal(new Set(rows.map(x => x.entryId)).size, 60, "duplicate entryId");
  assert.equal(new Set(rows.map(x => x.sentence)).size, 60, "duplicate sentence");
  assert.deepEqual([...new Set(rows.map(x => x.languageCode))].sort(), [...LANGUAGE_CODES].sort(), "language coverage mismatch");
  const counts = new Map();
  const perLanguage = new Map();
  for (const x of rows) {
    assert.equal(x.schemaVersion, "0.1.0");
    assert.equal(x.batchId, EXPECTED_BATCH);
    assert.equal(x.family, "event-semantics");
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
    assert.equal(x.languageTag, x.languageCode);
    assert.equal(x.variantTag, x.languageCode);
    assert.ok(Array.isArray(x.scriptCodes) && x.scriptCodes.length > 0);
    assert.ok(["ltr", "rtl"].includes(x.direction));
    assert.ok(typeof x.sentence === "string" && x.sentence.length > 0);
    for (const key of ["sentenceSpan", "predicateSpan", "themeSpan", "locationSpan"]) assertSpan(x.sentence, x[key], key);
    if (x.sampleKind === "transfer-event") {
      assert.equal(x.semanticRole, "encodes-agent-theme-recipient-transfer");
      assertSpan(x.sentence, x.actorSpan, "actorSpan");
      assertSpan(x.sentence, x.recipientSpan, "recipientSpan");
      assert.equal(Object.hasOwn(x, "receiverSpan"), false, "transfer row cannot contain receiverSpan");
      assert.equal(Object.hasOwn(x, "sourceSpan"), false, "transfer row cannot contain sourceSpan");
    } else if (x.sampleKind === "receipt-event") {
      assert.equal(x.semanticRole, "encodes-recipient-theme-source-receipt");
      assertSpan(x.sentence, x.receiverSpan, "receiverSpan");
      assertSpan(x.sentence, x.sourceSpan, "sourceSpan");
      assert.equal(Object.hasOwn(x, "actorSpan"), false, "receipt row cannot contain actorSpan");
      assert.equal(Object.hasOwn(x, "recipientSpan"), false, "receipt row cannot contain recipientSpan");
    } else {
      assert.fail("unexpected sampleKind: " + x.sampleKind);
    }
    counts.set(x.sampleKind, (counts.get(x.sampleKind) || 0) + 1);
    const pair = perLanguage.get(x.languageCode) || { transfer: 0, receipt: 0, scenarioIds: new Set() };
    if (x.sampleKind === "transfer-event") pair.transfer++;
    if (x.sampleKind === "receipt-event") pair.receipt++;
    pair.scenarioIds.add(x.sharedScenarioId);
    perLanguage.set(x.languageCode, pair);
  }
  assert.equal(counts.get("transfer-event"), 30);
  assert.equal(counts.get("receipt-event"), 30);
  for (const code of LANGUAGE_CODES) {
    const pair = perLanguage.get(code);
    assert.ok(pair, "missing language " + code);
    assert.equal(pair.transfer, 1, "expected one transfer event for " + code);
    assert.equal(pair.receipt, 1, "expected one receipt event for " + code);
    assert.equal(pair.scenarioIds.size, 1, "paired events must share a scenario for " + code);
  }
  return { records: 60, languages: 30, transfer: 30, receipt: 30, uniqueIds: 60, uniqueSentences: 60, utf16Spans: "valid" };
}

export async function verifyFile() {
  return validateBatch(await readFile(DATA_URL, "utf8"));
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  try { console.log("DATA-109 valid:", await verifyFile()); }
  catch (error) { console.error(error); process.exitCode = 1; }
}
