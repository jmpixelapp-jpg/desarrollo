import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { pathToFileURL } from "node:url";
export const DATA_URL = new URL("../data/own-language-packs/drafts/own-original-apology-gratitude-60-v0.1.0.jsonl", import.meta.url);
export const EXPECTED_CODES = ["en","zh","es","fr","de","ru","ja","pt","it","ar","ko","nl","hi","bn","ur","tr","pl","sv","fa","id","vi","el","he","uk","ro","cs","th","da","no","ta"];
function assertSpan(sentence, span, field) {
  assert.ok(span && typeof span.text === "string", field + ": span inválido");
  assert.ok(Number.isInteger(span.startUtf16) && Number.isInteger(span.endUtf16), field + ": offsets inválidos");
  assert.ok(span.startUtf16 >= 0 && span.endUtf16 >= span.startUtf16, field + ": rango inválido");
  assert.equal(sentence.slice(span.startUtf16, span.endUtf16), span.text, field + ": span UTF-16 distinto de la subcadena");
}
export function validateBatch(raw) {
  assert.equal(typeof raw, "string");
  const rows=raw.split(/\r?\n/u).filter(Boolean).map((line,index)=>{try{return JSON.parse(line)}catch(error){throw new Error("JSONL inválido en línea "+(index+1)+": "+error.message)}});
  assert.equal(rows.length,60);
  const ids=rows.map(x=>x.entryId);assert.equal(new Set(ids).size,60,"IDs duplicados");
  assert.deepEqual([...new Set(rows.map(x=>x.languageCode))].sort(),[...EXPECTED_CODES].sort());
  const count=new Map(),kinds=new Map(),sentences=new Set();
  for(const r of rows){
    assert.equal(r.schemaVersion,"0.1.0");assert.equal(r.batchId,"OWN-BASE-APOLOGY-GRATITUDE-60-2026-12-02");
    assert.equal(r.languageTag,r.languageCode);assert.equal(r.variantTag,r.languageCode);assert.equal(r.annotationStatus,"candidate");assert.equal(r.offsetUnit,"utf16");assert.equal(r.packageIntegration,false);
    assert.equal(r.authorship?.status,"assistant-authored-original-draft");assert.equal(r.authorship?.writtenDirectlyInTargetLanguage,true);assert.equal(r.authorship?.translatedFrom,null);assert.equal(r.authorship?.externalTextCopied,false);
    assert.equal(r.sourcePolicy,"no-third-party-dataset-used");assert.equal(r.review?.nativeSpeakerStatus,"pending");assert.equal(r.review?.rightsStatus,"pending-human-review");assert.equal(r.review?.privacyStatus,"pending");assert.equal(r.review?.goldStatus,"not-gold");assert.equal(r.review?.empiricalCorpusStatus,"not-empirical-corpus");
    assert.ok(typeof r.sentence==="string"&&r.sentence.length);assert.ok(!sentences.has(r.sentence));sentences.add(r.sentence);assertSpan(r.sentence,r.sentenceSpan,"sentenceSpan");
    count.set(r.languageCode,(count.get(r.languageCode)??0)+1);kinds.set(r.sampleKind,(kinds.get(r.sampleKind)??0)+1);
    if(r.sampleKind==="apology-with-repair-commitment"){
      assert.equal(r.semanticRole,"speaker-acknowledges-an-offense-and-commits-to-repair");
      assertSpan(r.sentence,r.speechActMarkerSpan,"speechActMarkerSpan");assertSpan(r.sentence,r.accountabilitySpan,"accountabilitySpan");assertSpan(r.sentence,r.repairCommitmentSpan,"repairCommitmentSpan");
    }else if(r.sampleKind==="gratitude-for-assistance"){
      assert.equal(r.semanticRole,"speaker-recognizes-a-beneficial-action-by-another");
      assertSpan(r.sentence,r.gratitudeMarkerSpan,"gratitudeMarkerSpan");assertSpan(r.sentence,r.recognizedBenefitSpan,"recognizedBenefitSpan");
    }else assert.fail("Clase inesperada: "+r.sampleKind);
  }
  for(const code of EXPECTED_CODES)assert.equal(count.get(code),2,"Idioma "+code+" debe tener dos filas");
  assert.equal(kinds.get("apology-with-repair-commitment"),30);assert.equal(kinds.get("gratitude-for-assistance"),30);assert.equal(kinds.size,2);
  return {records:rows.length,languages:count.size,apologies:30,gratitude:30,uniqueIds:ids.length,uniqueSentences:sentences.size};
}
export async function verifyFile(){return validateBatch(await readFile(DATA_URL,"utf8"));}
if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href){try{const r=await verifyFile();console.log("OWN-BASE-APOLOGY-GRATITUDE-60: "+r.records+" filas, "+r.languages+"/30 idiomas; válido.")}catch(error){console.error(error instanceof Error?error.message:String(error));process.exitCode=1}}
