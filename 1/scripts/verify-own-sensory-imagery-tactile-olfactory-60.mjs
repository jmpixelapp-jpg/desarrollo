import assert from "node:assert/strict";
import {readFile} from "node:fs/promises";
import {pathToFileURL} from "node:url";

export const DATA_URL = new URL("../data/own-language-packs/drafts/own-original-sensory-imagery-tactile-olfactory-60-v0.1.0.jsonl", import.meta.url);
export const CODES = ["en","zh","es","fr","de","ru","ja","pt","it","ar","ko","nl","hi","bn","ur","tr","pl","sv","fa","id","vi","el","he","uk","ro","cs","th","da","no","ta"];
export const SCRIPTS = {
  en:"Latn",zh:"Hans",es:"Latn",fr:"Latn",de:"Latn",ru:"Cyrl",ja:"Jpan",pt:"Latn",it:"Latn",
  ar:"Arab",ko:"Hang",nl:"Latn",hi:"Deva",bn:"Beng",ur:"Arab",tr:"Latn",pl:"Latn",sv:"Latn",
  fa:"Arab",id:"Latn",vi:"Latn",el:"Grek",he:"Hebr",uk:"Cyrl",ro:"Latn",cs:"Latn",th:"Thai",da:"Latn",no:"Latn",ta:"Taml"
};
const RTL = new Set(["ar","ur","fa","he"]);

function assertSpan(text, span, label) {
  assert.ok(span && typeof span.text === "string" && span.text.length > 0, label + ": missing text");
  assert.ok(Number.isInteger(span.startUtf16) && Number.isInteger(span.endUtf16), label + ": invalid offsets");
  assert.ok(span.startUtf16 >= 0 && span.endUtf16 > span.startUtf16, label + ": invalid range");
  assert.equal(text.slice(span.startUtf16, span.endUtf16), span.text, label + ": UTF-16 span does not match");
}

function contains(outer, inner, label) {
  assert.ok(outer.startUtf16 <= inner.startUtf16 && outer.endUtf16 >= inner.endUtf16, label + ": span must be inside sensory expression");
}

export function validateBatch(raw) {
  assert.equal(typeof raw, "string");
  const rows = raw.split(/\r?\n/u).filter(Boolean).map((line, i) => {
    try { return JSON.parse(line); }
    catch (error) { throw new Error("invalid JSONL line " + (i + 1) + ": " + error.message); }
  });
  assert.equal(rows.length, 60, "expected 60 records");
  const ids = rows.map(row => row.entryId);
  const sentences = rows.map(row => row.sentence?.text);
  assert.equal(new Set(ids).size, 60, "duplicate IDs");
  assert.equal(new Set(sentences).size, 60, "duplicate example texts");
  assert.deepEqual([...new Set(rows.map(row => row.languageCode))].sort(), [...CODES].sort(), "missing language");

  const perLanguage = new Map();
  const perKind = new Map();
  for (const row of rows) {
    assert.equal(row.schemaVersion, "0.1.0");
    assert.equal(row.batchId, "OWN-BASE-SENSORY-IMAGERY-TACTILE-OLFACTORY-60-2026-12-02");
    assert.equal(row.family, "literary-sensory-imagery");
    assert.equal(row.annotationStatus, "candidate");
    assert.equal(row.readingStatus, "sensory-description-candidate");
    assert.equal(row.languageTag, row.languageCode);
    assert.equal(row.variantTag, row.languageCode);
    assert.ok(CODES.includes(row.languageCode), "unknown language " + row.languageCode);
    assert.deepEqual(row.scriptCodes, [SCRIPTS[row.languageCode]]);
    assert.equal(row.direction, RTL.has(row.languageCode) ? "rtl" : "ltr");
    assert.equal(row.offsetUnit, "utf16");
    assert.equal(row.packageIntegration, false);
    assert.equal(row.authorship?.status, "assistant-authored-original-draft");
    assert.equal(row.authorship?.writtenDirectlyInTargetLanguage, true);
    assert.equal(row.authorship?.translatedFrom, null);
    assert.equal(row.authorship?.externalTextCopied, false);
    assert.equal(row.sourcePolicy, "no-third-party-dataset-used");
    assert.equal(row.review?.nativeSpeakerStatus, "pending");
    assert.equal(row.review?.rightsStatus, "pending-human-review");
    assert.equal(row.review?.privacyStatus, "pending");
    assert.equal(row.review?.goldStatus, "not-gold");
    assert.equal(row.review?.empiricalCorpusStatus, "not-empirical-corpus");
    const text = row.sentence?.text;
    assert.ok(typeof text === "string" && text.length > 0, "missing sentence text");
    assert.equal(row.sentence.startUtf16, 0);
    assert.equal(row.sentence.endUtf16, text.length);
    assertSpan(text, row.sentence, "sentence");
    assertSpan(text, row.experiencerSpan, "experiencerSpan");
    assertSpan(text, row.sensoryExpressionSpan, "sensoryExpressionSpan");
    assertSpan(text, row.sensoryCueSpan, "sensoryCueSpan");
    assertSpan(text, row.stimulusSpan, "stimulusSpan");
    contains(row.sensoryExpressionSpan, row.sensoryCueSpan, "sensory cue");
    contains(row.sensoryExpressionSpan, row.stimulusSpan, "stimulus");
    assert.ok(row.analysisNoteEs && row.analysisNoteEs.length > 0);

    if (row.sampleKind === "tactile") {
      assert.equal(row.senseModality, "tactile");
      assertSpan(text, row.bodyLocationSpan, "bodyLocationSpan");
      contains(row.sensoryExpressionSpan, row.bodyLocationSpan, "body location");
      assert.ok(row.analysisNoteEs.includes("Imagen táctil candidata"));
    } else if (row.sampleKind === "olfactory") {
      assert.equal(row.senseModality, "olfactory");
      assert.equal(row.bodyLocationSpan, undefined);
      assert.ok(row.analysisNoteEs.includes("Imagen olfativa candidata"));
    } else {
      assert.fail("unexpected sample kind: " + row.sampleKind);
    }

    perLanguage.set(row.languageCode, (perLanguage.get(row.languageCode) ?? 0) + 1);
    perKind.set(row.sampleKind, (perKind.get(row.sampleKind) ?? 0) + 1);
  }

  for (const code of CODES) {
    assert.equal(perLanguage.get(code), 2, "expected two sensory examples for " + code);
    const pair = rows.filter(row => row.languageCode === code);
    assert.equal(pair.filter(row => row.sampleKind === "tactile").length, 1);
    assert.equal(pair.filter(row => row.sampleKind === "olfactory").length, 1);
  }
  assert.equal(perKind.get("tactile"), 30);
  assert.equal(perKind.get("olfactory"), 30);
  assert.equal(perKind.size, 2);

  return {
    records: rows.length,
    languages: perLanguage.size,
    tactile: perKind.get("tactile"),
    olfactory: perKind.get("olfactory"),
    uniqueIds: new Set(ids).size,
    uniqueExamples: new Set(sentences).size,
    verifiedUtf16Spans: rows.reduce((sum, row) => sum + (row.sampleKind === "tactile" ? 6 : 5), 0)
  };
}

export async function verifyFile() {
  return validateBatch(await readFile(DATA_URL, "utf8"));
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  try {
    const result = await verifyFile();
    console.log("OWN-BASE-SENSORY-IMAGERY-TACTILE-OLFACTORY-60: " + result.records + " records across " + result.languages + "/30 languages; valid.");
  } catch (error) {
    console.error(error instanceof Error ? error.message : String(error));
    process.exitCode = 1;
  }
}
