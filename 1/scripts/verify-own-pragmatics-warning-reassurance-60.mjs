import assert from "node:assert/strict";
import {readFile} from "node:fs/promises";
import {pathToFileURL} from "node:url";

export const DATA_URL = new URL("../data/own-language-packs/drafts/own-original-pragmatics-warning-reassurance-60-v0.1.0.jsonl", import.meta.url);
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
  const rows = raw.split(/\r?\n/u).filter(Boolean).map((line, index) => {
    try { return JSON.parse(line); }
    catch (error) { throw new Error("invalid JSONL line " + (index + 1) + ": " + error.message); }
  });
  assert.equal(rows.length, 60, "expected 60 records");
  const ids = rows.map(row => row.entryId);
  const utterances = rows.map(row => row.utterance?.text);
  assert.equal(new Set(ids).size, 60, "duplicate entry IDs");
  assert.equal(new Set(utterances).size, 60, "duplicate utterances");
  assert.deepEqual([...new Set(rows.map(row => row.languageCode))].sort(), [...CODES].sort(), "missing language");

  const pairs = new Map();
  const perKind = new Map();
  for (const row of rows) {
    assert.equal(row.schemaVersion, "0.1.0");
    assert.equal(row.batchId, "OWN-BASE-PRAGMATICS-WARNING-REASSURANCE-60-2026-12-02");
    assert.equal(row.family, "literary-pragmatics-speech-acts");
    assert.equal(row.annotationStatus, "candidate");
    assert.equal(row.speechActStatus, "pragmatic-reading-candidate");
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
    assert.ok(row.situationContext && row.situationContext.length > 0);
    assert.equal(row.dialoguePairId, "own-20261202-west-shelf-" + row.languageCode);
    const text = row.utterance?.text;
    assert.ok(typeof text === "string" && text.length > 0, "missing utterance");
    assert.equal(row.utterance.startUtf16, 0);
    assert.equal(row.utterance.endUtf16, text.length);
    assertSpan(text, row.utterance, "utterance");
    assertSpan(text, row.actMarkerSpan, "actMarkerSpan");
    assert.ok(row.analysisNoteEs && row.analysisNoteEs.length > 0);

    if (row.sampleKind === "warning") {
      assert.equal(row.readingStatus, "warning-with-risk-candidate");
      assertSpan(text, row.targetSpan, "targetSpan");
      assertSpan(text, row.riskCauseSpan, "riskCauseSpan");
      assertSpan(text, row.riskConsequenceSpan, "riskConsequenceSpan");
      assert.ok(row.analysisNoteEs.includes("Advertencia candidata"));
    } else if (row.sampleKind === "reassurance") {
      assert.equal(row.readingStatus, "reassurance-with-evidence-candidate");
      assertSpan(text, row.safetyClaimSpan, "safetyClaimSpan");
      assertSpan(text, row.supportingEvidenceSpan, "supportingEvidenceSpan");
      assert.ok(row.analysisNoteEs.includes("Tranquilización candidata"));
    } else {
      assert.fail("unexpected sample kind: " + row.sampleKind);
    }

    const pair = pairs.get(row.dialoguePairId) ?? [];
    pair.push(row);
    pairs.set(row.dialoguePairId, pair);
    perKind.set(row.sampleKind, (perKind.get(row.sampleKind) ?? 0) + 1);
  }

  assert.equal(pairs.size, 30, "expected 30 paired situations");
  for (const code of CODES) {
    const pair = pairs.get("own-20261202-west-shelf-" + code) ?? [];
    assert.equal(pair.length, 2, "expected warning and reassurance for " + code);
    assert.equal(pair.filter(row => row.sampleKind === "warning").length, 1);
    assert.equal(pair.filter(row => row.sampleKind === "reassurance").length, 1);
    assert.equal(pair[0].situationContext, pair[1].situationContext, "situationContext mismatch for " + code);
  }
  assert.equal(perKind.get("warning"), 30);
  assert.equal(perKind.get("reassurance"), 30);
  assert.equal(perKind.size, 2);

  return {
    records: rows.length,
    languages: new Set(rows.map(row => row.languageCode)).size,
    pairedSituations: pairs.size,
    warnings: perKind.get("warning"),
    reassurances: perKind.get("reassurance"),
    uniqueIds: new Set(ids).size,
    uniqueUtterances: new Set(utterances).size,
    verifiedUtf16Spans: rows.reduce((sum, row) => sum + (row.sampleKind === "warning" ? 5 : 4), 0)
  };
}

export async function verifyFile() {
  return validateBatch(await readFile(DATA_URL, "utf8"));
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  try {
    const result = await verifyFile();
    console.log("OWN-BASE-PRAGMATICS-WARNING-REASSURANCE-60: " + result.records + " records across " + result.languages + "/30 languages; valid.");
  } catch (error) {
    console.error(error instanceof Error ? error.message : String(error));
    process.exitCode = 1;
  }
}
