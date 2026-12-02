import assert from "node:assert/strict";
import {readFile} from "node:fs/promises";
import {pathToFileURL} from "node:url";

export const DATA_URL = new URL("../data/own-language-packs/drafts/own-original-simile-metaphor-60-v0.1.0.jsonl", import.meta.url);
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
    assert.equal(row.batchId, "OWN-BASE-SIMILE-METAPHOR-60-2026-12-02");
    assert.equal(row.family, "literary-figurative-language");
    assert.equal(row.annotationStatus, "candidate");
    assert.equal(row.figurativeReading, "non-literal-candidate");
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
    assert.equal(row.sentence?.startUtf16, 0);
    const text = row.sentence?.text;
    assert.ok(typeof text === "string" && text.length > 0, "missing sentence text");
    assert.equal(row.sentence.endUtf16, text.length);
    assertSpan(text, row.sentence, "sentence");
    assertSpan(text, row.figurativeSpan, "figurativeSpan");
    assertSpan(text, row.tenorSpan, "tenorSpan");
    assertSpan(text, row.vehicleSpan, "vehicleSpan");
    assert.ok(row.figurativeSpan.startUtf16 <= row.vehicleSpan.startUtf16);
    assert.ok(row.figurativeSpan.endUtf16 >= row.vehicleSpan.endUtf16);
    assert.ok(row.analysisNoteEs && row.analysisNoteEs.length > 0);

    if (row.sampleKind === "simile") {
      assertSpan(text, row.comparisonMarkerSpan, "comparisonMarkerSpan");
      assert.ok(row.figurativeSpan.startUtf16 <= row.comparisonMarkerSpan.startUtf16);
      assert.ok(row.figurativeSpan.endUtf16 >= row.comparisonMarkerSpan.endUtf16);
      assert.ok(row.analysisNoteEs.includes("Comparación explícita"));
    } else if (row.sampleKind === "metaphor") {
      assert.equal(row.comparisonMarkerSpan, undefined, "metaphor should not require an explicit comparison marker");
      assert.ok(row.analysisNoteEs.includes("Metáfora candidata"));
    } else {
      assert.fail("unexpected sample kind: " + row.sampleKind);
    }

    perLanguage.set(row.languageCode, (perLanguage.get(row.languageCode) ?? 0) + 1);
    perKind.set(row.sampleKind, (perKind.get(row.sampleKind) ?? 0) + 1);
  }

  for (const code of CODES) {
    assert.equal(perLanguage.get(code), 2, "expected two figurative examples for " + code);
    const pair = rows.filter(row => row.languageCode === code);
    assert.equal(pair.filter(row => row.sampleKind === "simile").length, 1);
    assert.equal(pair.filter(row => row.sampleKind === "metaphor").length, 1);
  }
  assert.equal(perKind.get("simile"), 30);
  assert.equal(perKind.get("metaphor"), 30);
  assert.equal(perKind.size, 2);

  return {
    records: rows.length,
    languages: perLanguage.size,
    similes: perKind.get("simile"),
    metaphors: perKind.get("metaphor"),
    uniqueIds: new Set(ids).size,
    uniqueExamples: new Set(sentences).size,
    verifiedUtf16Spans: rows.reduce((sum, row) => sum + (row.sampleKind === "simile" ? 5 : 4), 0)
  };
}

export async function verifyFile() {
  return validateBatch(await readFile(DATA_URL, "utf8"));
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  try {
    const result = await verifyFile();
    console.log("OWN-BASE-SIMILE-METAPHOR-60: " + result.records + " records across " + result.languages + "/30 languages; valid.");
  } catch (error) {
    console.error(error instanceof Error ? error.message : String(error));
    process.exitCode = 1;
  }
}
