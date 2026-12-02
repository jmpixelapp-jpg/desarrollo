import assert from "node:assert/strict";
import {readFile} from "node:fs/promises";
import {pathToFileURL} from "node:url";

export const DATA_URL = new URL("../data/own-language-packs/drafts/own-original-onomatopoeia-syntactic-parallelism-60-v0.1.0.jsonl", import.meta.url);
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
    assert.equal(row.batchId, "OWN-BASE-PHONOSTYLISTICS-ONOMATOPOEIA-PARALLELISM-60-2026-12-02");
    assert.equal(row.family, "literary-phonostylistics-and-syntax");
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
    const text = row.sentence?.text;
    assert.ok(typeof text === "string" && text.length > 0, "missing sentence text");
    assert.equal(row.sentence.startUtf16, 0);
    assert.equal(row.sentence.endUtf16, text.length);
    assertSpan(text, row.sentence, "sentence");

    if (row.sampleKind === "onomatopoeia") {
      assert.equal(row.readingStatus, "sound-symbolic-expression-candidate");
      assertSpan(text, row.soundImitationSpan, "soundImitationSpan");
      assertSpan(text, row.soundSourceSpan, "soundSourceSpan");
      assertSpan(text, row.soundEventSpan, "soundEventSpan");
      assertSpan(text, row.observerSpan, "observerSpan");
      assert.ok(row.analysisNoteEs.includes("reproduce gráficamente un sonido"));
    } else if (row.sampleKind === "syntactic-parallelism") {
      assert.equal(row.readingStatus, "parallel-structure-candidate");
      assert.equal(row.parallelUnitCount, 3);
      assert.ok(Array.isArray(row.parallelUnitSpans) && row.parallelUnitSpans.length === 3);
      assert.ok(Array.isArray(row.repeatedElementSpans) && row.repeatedElementSpans.length === 3);
      for (const [i, span] of row.parallelUnitSpans.entries()) assertSpan(text, span, "parallelUnitSpan[" + i + "]");
      for (const [i, span] of row.repeatedElementSpans.entries()) {
        assertSpan(text, span, "repeatedElementSpan[" + i + "]");
        assert.equal(span.text, row.repeatedElement);
      }
      assert.ok(row.analysisNoteEs.includes("tres unidades coordinadas"));
    } else {
      assert.fail("unexpected sample kind: " + row.sampleKind);
    }

    perLanguage.set(row.languageCode, (perLanguage.get(row.languageCode) ?? 0) + 1);
    perKind.set(row.sampleKind, (perKind.get(row.sampleKind) ?? 0) + 1);
  }

  for (const code of CODES) {
    assert.equal(perLanguage.get(code), 2, "expected two style examples for " + code);
    const pair = rows.filter(row => row.languageCode === code);
    assert.equal(pair.filter(row => row.sampleKind === "onomatopoeia").length, 1);
    assert.equal(pair.filter(row => row.sampleKind === "syntactic-parallelism").length, 1);
  }
  assert.equal(perKind.get("onomatopoeia"), 30);
  assert.equal(perKind.get("syntactic-parallelism"), 30);
  assert.equal(perKind.size, 2);

  return {
    records: rows.length,
    languages: perLanguage.size,
    onomatopoeia: perKind.get("onomatopoeia"),
    syntacticParallelism: perKind.get("syntactic-parallelism"),
    uniqueIds: new Set(ids).size,
    uniqueExamples: new Set(sentences).size,
    verifiedUtf16Spans: rows.reduce((sum, row) => sum + (row.sampleKind === "onomatopoeia" ? 5 : 7), 0)
  };
}

export async function verifyFile() {
  return validateBatch(await readFile(DATA_URL, "utf8"));
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  try {
    const result = await verifyFile();
    console.log("OWN-BASE-PHONOSTYLISTICS-ONOMATOPOEIA-PARALLELISM-60: " + result.records + " records across " + result.languages + "/30 languages; valid.");
  } catch (error) {
    console.error(error instanceof Error ? error.message : String(error));
    process.exitCode = 1;
  }
}
