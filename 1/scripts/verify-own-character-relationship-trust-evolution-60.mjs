import assert from "node:assert/strict";
import {readFile} from "node:fs/promises";
import {pathToFileURL} from "node:url";

export const DATA_URL = new URL("../data/own-language-packs/drafts/own-original-character-relationship-trust-evolution-60-v0.1.0.jsonl", import.meta.url);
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
  const sentences = rows.map(row => row.sentence);
  assert.equal(new Set(ids).size, 60, "duplicate IDs");
  assert.equal(new Set(sentences).size, 60, "duplicate example texts");
  assert.deepEqual([...new Set(rows.map(row => row.languageCode))].sort(), [...CODES].sort(), "missing language");

  const perLanguage = new Map();
  const perKind = new Map();
  const byLanguage = new Map();
  for (const row of rows) {
    assert.equal(row.schemaVersion, "0.1.0");
    assert.equal(row.batchId, "OWN-BASE-CHARACTER-RELATIONSHIP-TRUST-60-2026-12-02");
    assert.equal(row.family, "narrative-character-relationships");
    assert.equal(row.annotationStatus, "candidate");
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
    assert.equal(row.relationshipType, "professional");
    assert.equal(row.perspective, "observer-character-only");
    assert.notEqual(row.observerCharacterId, row.otherCharacterId, "self-relationship is not allowed");
    assert.ok(typeof row.relationshipId === "string" && row.relationshipId.length > 0);
    assert.ok(typeof row.timelineId === "string" && row.timelineId.length > 0);
    assert.ok(typeof row.sentence === "string" && row.sentence.length > 0);
    assertSpan(row.sentence, row.sentenceSpan, "sentenceSpan");
    assertSpan(row.sentence, row.observerSpan, "observerSpan");
    assertSpan(row.sentence, row.otherSpan, "otherSpan");
    assertSpan(row.sentence, row.eventEvidenceSpan, "eventEvidenceSpan");
    assert.equal(row.observerSpan.text, row.observerCharacterName);
    assert.equal(row.otherSpan.text, row.otherCharacterName);
    assert.ok(typeof row.interpretationNoteEs === "string" && row.interpretationNoteEs.length > 0);

    if (row.sampleKind === "relationship-established") {
      assert.equal(row.eventType, "established");
      assert.equal(row.chronologyOrder, 100);
      assert.ok(row.interpretationNoteEs.includes("No implica que Asha comparta"));
    } else if (row.sampleKind === "relationship-weakened") {
      assert.equal(row.eventType, "weakened");
      assert.equal(row.chronologyOrder, 200);
      assert.ok(row.interpretationNoteEs.includes("no prueba reciprocidad"));
    } else {
      assert.fail("unexpected sample kind: " + row.sampleKind);
    }

    perLanguage.set(row.languageCode, (perLanguage.get(row.languageCode) ?? 0) + 1);
    perKind.set(row.sampleKind, (perKind.get(row.sampleKind) ?? 0) + 1);
    const pair = byLanguage.get(row.languageCode) ?? [];
    pair.push(row);
    byLanguage.set(row.languageCode, pair);
  }

  for (const code of CODES) {
    assert.equal(perLanguage.get(code), 2, "expected two records for " + code);
    const pair = byLanguage.get(code);
    assert.equal(pair.length, 2);
    const established = pair.find(row => row.sampleKind === "relationship-established");
    const weakened = pair.find(row => row.sampleKind === "relationship-weakened");
    assert.ok(established && weakened, "missing relationship events for " + code);
    assert.equal(established.relationshipId, weakened.relationshipId);
    assert.equal(established.timelineId, weakened.timelineId);
    assert.equal(established.observerCharacterId, weakened.observerCharacterId);
    assert.equal(established.otherCharacterId, weakened.otherCharacterId);
    assert.ok(established.chronologyOrder < weakened.chronologyOrder);
  }
  assert.equal(perKind.get("relationship-established"), 30);
  assert.equal(perKind.get("relationship-weakened"), 30);
  assert.equal(perKind.size, 2);

  return {
    records: rows.length,
    languages: perLanguage.size,
    established: perKind.get("relationship-established"),
    weakened: perKind.get("relationship-weakened"),
    linkedRelationshipPairs: byLanguage.size,
    uniqueIds: new Set(ids).size,
    uniqueExamples: new Set(sentences).size,
    verifiedUtf16Spans: rows.length * 4
  };
}

export async function verifyFile() {
  return validateBatch(await readFile(DATA_URL, "utf8"));
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  try {
    const result = await verifyFile();
    console.log("OWN-BASE-CHARACTER-RELATIONSHIP-TRUST-60: " + result.records + " records across " + result.languages + "/30 languages; valid.");
  } catch (error) {
    console.error(error instanceof Error ? error.message : String(error));
    process.exitCode = 1;
  }
}
