import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { pathToFileURL } from "node:url";

export const DATA_URL = new URL("../data/own-language-packs/drafts/own-original-recipient-benefactive-60-v0.1.0.jsonl", import.meta.url);
export const EXPECTED_CODES = ["en","zh","es","fr","de","ru","ja","pt","it","ar","ko","nl","hi","bn","ur","tr","pl","sv","fa","id","vi","el","he","uk","ro","cs","th","da","no","ta"];

function assertSpan(sentence, span, field) {
  assert.ok(span && typeof span.text === "string", field + ": span inválido");
  assert.ok(Number.isInteger(span.startUtf16) && Number.isInteger(span.endUtf16), field + ": offsets inválidos");
  assert.ok(span.startUtf16 >= 0 && span.endUtf16 >= span.startUtf16, field + ": rango inválido");
  assert.equal(sentence.slice(span.startUtf16, span.endUtf16), span.text, field + ": span UTF-16 distinto de la subcadena");
}

export function validateBatch(raw) {
  assert.equal(typeof raw, "string");
  const rows = raw.split(/\r?\n/u).filter(Boolean).map((line,index) => {
    try { return JSON.parse(line); }
    catch (error) { throw new Error("JSONL inválido en línea " + (index + 1) + ": " + error.message); }
  });
  assert.equal(rows.length, 60);
  const ids = rows.map(row => row.entryId);
  assert.equal(new Set(ids).size, 60, "Hay IDs duplicados");
  assert.deepEqual([...new Set(rows.map(row => row.languageCode))].sort(), [...EXPECTED_CODES].sort());
  const counts = new Map();
  const kinds = new Map();
  const sentences = new Set();
  for (const row of rows) {
    assert.equal(row.schemaVersion, "0.1.0");
    assert.equal(row.batchId, "OWN-BASE-RECIPIENT-BENEFACTIVE-60-2026-12-02");
    assert.equal(row.languageTag, row.languageCode);
    assert.equal(row.variantTag, row.languageCode);
    assert.equal(row.annotationStatus, "candidate");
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
    assert.ok(!sentences.has(row.sentence), "Oración duplicada");
    sentences.add(row.sentence);
    assertSpan(row.sentence, row.sentenceSpan, "sentenceSpan");
    counts.set(row.languageCode, (counts.get(row.languageCode) ?? 0) + 1);
    kinds.set(row.sampleKind, (kinds.get(row.sampleKind) ?? 0) + 1);
    if (row.sampleKind === "recipient-of-transfer") {
      assert.equal(row.semanticRole, "intended-recipient-of-transferred-theme");
      assert.ok(typeof row.markingStrategy === "string" && row.markingStrategy.length > 0);
      for (const field of ["transferPredicateSpan","transferredThemeSpan","recipientSpan","recipientMarkerSpan"]) assertSpan(row.sentence,row[field],field);
    } else if (row.sampleKind === "benefactive-participant") {
      assert.equal(row.semanticRole, "beneficiary-for-whom-an-action-is-performed");
      assert.ok(typeof row.markingStrategy === "string" && row.markingStrategy.length > 0);
      for (const field of ["agentSpan","predicateSpan","affectedThemeSpan","beneficiarySpan","beneficiaryMarkerSpan"]) assertSpan(row.sentence,row[field],field);
    } else assert.fail("Clase inesperada: " + row.sampleKind);
  }
  for (const code of EXPECTED_CODES) assert.equal(counts.get(code),2,"El idioma "+code+" debe tener dos filas");
  assert.equal(kinds.get("recipient-of-transfer"),30);
  assert.equal(kinds.get("benefactive-participant"),30);
  assert.equal(kinds.size,2);
  return {records:rows.length,languages:counts.size,recipientExamples:30,benefactiveExamples:30,uniqueIds:ids.length,uniqueSentences:sentences.size};
}
export async function verifyFile() { return validateBatch(await readFile(DATA_URL,"utf8")); }
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  try { const r=await verifyFile(); console.log("OWN-BASE-RECIPIENT-BENEFACTIVE-60: "+r.records+" filas, "+r.languages+"/30 idiomas, 30 destinatarios y 30 benefactivos; válido."); }
  catch(error) { console.error(error instanceof Error?error.message:String(error)); process.exitCode=1; }
}
