import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { pathToFileURL } from "node:url";

export const DATA_URL = new URL("../data/own-language-packs/drafts/own-original-nominalization-apposition-60-v0.1.0.jsonl", import.meta.url);
export const EXPECTED_CODES = ["en","zh","es","fr","de","ru","ja","pt","it","ar","ko","nl","hi","bn","ur","tr","pl","sv","fa","id","vi","el","he","uk","ro","cs","th","da","no","ta"];
export const EXPECTED_SCRIPTS = {en:"Latn",zh:"Hans",es:"Latn",fr:"Latn",de:"Latn",ru:"Cyrl",ja:"Jpan",pt:"Latn",it:"Latn",ar:"Arab",ko:"Hang",nl:"Latn",hi:"Deva",bn:"Beng",ur:"Arab",tr:"Latn",pl:"Latn",sv:"Latn",fa:"Arab",id:"Latn",vi:"Latn",el:"Grek",he:"Hebr",uk:"Cyrl",ro:"Latn",cs:"Latn",th:"Thai",da:"Latn",no:"Latn",ta:"Taml"};

function assertSpan(sentence, value, field) {
  assert.ok(value && typeof value.text === "string", field + ": span inválido");
  assert.ok(Number.isInteger(value.startUtf16) && Number.isInteger(value.endUtf16), field + ": offsets inválidos");
  assert.ok(value.startUtf16 >= 0 && value.endUtf16 >= value.startUtf16, field + ": rango inválido");
  assert.equal(sentence.slice(value.startUtf16, value.endUtf16), value.text, field + ": span UTF-16 distinto de la subcadena");
}

export function validateBatch(raw) {
  assert.equal(typeof raw, "string");
  const rows = raw.split(/\\r?\\n/u).filter(Boolean).map((line,index) => {
    try { return JSON.parse(line); }
    catch (error) { throw new Error("JSONL inválido en línea " + (index + 1) + ": " + error.message); }
  });
  assert.equal(rows.length, 60, "deben existir exactamente 60 filas");
  const ids = rows.map(row => row.entryId);
  const sentences = rows.map(row => row.sentence);
  assert.equal(new Set(ids).size, 60, "IDs duplicados");
  assert.equal(new Set(sentences).size, 60, "oraciones duplicadas");
  assert.deepEqual([...new Set(rows.map(row => row.languageCode))].sort(), [...EXPECTED_CODES].sort(), "cobertura de idiomas incompleta");
  const perLanguage = new Map();
  const perKind = new Map();
  for (const row of rows) {
    assert.equal(row.schemaVersion, "0.1.0");
    assert.equal(row.batchId, "OWN-BASE-NOMINALIZATION-APPOSITION-60-2026-12-02");
    assert.equal(row.annotationStatus, "candidate");
    assert.equal(row.family, "morphology-syntax");
    assert.equal(row.languageTag, row.languageCode);
    assert.equal(row.variantTag, row.languageCode);
    assert.deepEqual(row.scriptCodes, [EXPECTED_SCRIPTS[row.languageCode]]);
    assert.equal(row.direction, ["ar","ur","fa","he"].includes(row.languageCode) ? "rtl" : "ltr");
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
    assert.ok(typeof row.sentence === "string" && row.sentence.length > 0);
    assertSpan(row.sentence, row.sentenceSpan, "sentenceSpan");
    perLanguage.set(row.languageCode, (perLanguage.get(row.languageCode) ?? 0) + 1);
    perKind.set(row.sampleKind, (perKind.get(row.sampleKind) ?? 0) + 1);
    if (row.sampleKind === "event-nominalization") {
      assert.equal(row.semanticRole, "event-or-process-expressed-as-a-nominal-constituent");
      assertSpan(row.sentence, row.nominalizationSpan, "nominalizationSpan");
      assert.equal(row.appositiveSpan, undefined);
    } else if (row.sampleKind === "appositive-identification") {
      assert.equal(row.semanticRole, "referent-identified-by-an-appositive-nominal-descriptor");
      assertSpan(row.sentence, row.appositiveSpan, "appositiveSpan");
      assert.equal(row.nominalizationSpan, undefined);
    } else {
      assert.fail("clase de muestra inesperada: " + row.sampleKind);
    }
  }
  for (const code of EXPECTED_CODES) assert.equal(perLanguage.get(code), 2, "cada idioma debe tener dos registros: " + code);
  assert.equal(perKind.get("event-nominalization"), 30);
  assert.equal(perKind.get("appositive-identification"), 30);
  assert.equal(perKind.size, 2);
  return {records:rows.length,languages:perLanguage.size,nominalizations:30,appositions:30,uniqueIds:new Set(ids).size,uniqueSentences:new Set(sentences).size};
}

export async function verifyFile() { return validateBatch(await readFile(DATA_URL, "utf8")); }
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  try {
    const result = await verifyFile();
    console.log("OWN-BASE-NOMINALIZATION-APPOSITION-60: " + result.records + " filas, " + result.languages + "/30 idiomas; válido.");
  } catch (error) {
    console.error(error instanceof Error ? error.message : String(error));
    process.exitCode = 1;
  }
}
