import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { pathToFileURL } from "node:url";
export const DATA_URL=new URL("../data/own-language-packs/drafts/own-original-reflexive-causative-60-v0.1.0.jsonl",import.meta.url);
export const EXPECTED_CODES=["en","zh","es","fr","de","ru","ja","pt","it","ar","ko","nl","hi","bn","ur","tr","pl","sv","fa","id","vi","el","he","uk","ro","cs","th","da","no","ta"];
function assertSpan(sentence,span,field){
 assert.ok(span&&typeof span.text==="string",field+": span inválido");
 assert.ok(Number.isInteger(span.startUtf16)&&Number.isInteger(span.endUtf16),field+": offsets inválidos");
 assert.ok(span.startUtf16>=0&&span.endUtf16>=span.startUtf16,field+": rango inválido");
 assert.equal(sentence.slice(span.startUtf16,span.endUtf16),span.text,field+": span UTF-16 distinto de la subcadena");
}
export function validateBatch(raw){
 assert.equal(typeof raw,"string","La entrada debe ser texto");
 const lines=raw.split(/\r?\n/u).filter(Boolean);
 const rows=lines.map((line,i)=>{try{return JSON.parse(line)}catch(e){throw new Error("JSONL inválido en línea "+(i+1)+": "+e.message)}});
 assert.equal(rows.length,60,"El lote debe contener exactamente 60 filas");
 const ids=rows.map(x=>x.entryId);assert.equal(new Set(ids).size,60,"Hay IDs duplicados");
 const codes=new Set(rows.map(x=>x.languageCode));assert.deepEqual([...codes].sort(),[...EXPECTED_CODES].sort(),"Cobertura distinta de 30 idiomas");
 const perCode=new Map(),kinds=new Map(),sentences=new Set();
 for(const row of rows){
  assert.equal(row.schemaVersion,"0.1.0");assert.equal(row.batchId,"OWN-BASE-REFLEXIVE-CAUSATIVE-60-2026-12-02");
  assert.equal(row.languageTag,row.languageCode);assert.equal(row.variantTag,row.languageCode);assert.equal(row.annotationStatus,"candidate");assert.equal(row.offsetUnit,"utf16");assert.equal(row.packageIntegration,false);
  assert.equal(row.authorship?.status,"assistant-authored-original-draft");assert.equal(row.authorship?.writtenDirectlyInTargetLanguage,true);
  assert.equal(row.authorship?.translatedFrom,null);assert.equal(row.authorship?.externalTextCopied,false);assert.equal(row.sourcePolicy,"no-third-party-dataset-used");
  assert.equal(row.review?.nativeSpeakerStatus,"pending");assert.equal(row.review?.rightsStatus,"pending-human-review");assert.equal(row.review?.privacyStatus,"pending");
  assert.equal(row.review?.goldStatus,"not-gold");assert.equal(row.review?.empiricalCorpusStatus,"not-empirical-corpus");
  assert.ok(typeof row.sentence==="string"&&row.sentence.length>0);assert.ok(!sentences.has(row.sentence),"Oración duplicada");sentences.add(row.sentence);
  assertSpan(row.sentence,row.sentenceSpan,"sentenceSpan");
  perCode.set(row.languageCode,(perCode.get(row.languageCode)||0)+1);kinds.set(row.sampleKind,(kinds.get(row.sampleKind)||0)+1);
  if(row.sampleKind==="reflexive-event"){
   assert.equal(row.family,"syntax");assert.equal(row.reflexiveType,"subject-object-coreference");
   assert.ok(typeof row.reflexiveStrategy==="string"&&row.reflexiveStrategy.length>0);
   assertSpan(row.sentence,row.reflexiveSubject,"reflexiveSubject");assertSpan(row.sentence,row.reflexiveMarker,"reflexiveMarker");assertSpan(row.sentence,row.reflexivePredicate,"reflexivePredicate");
  }else if(row.sampleKind==="causative-event"){
   assert.equal(row.family,"syntax");assert.equal(row.causativeRelation,"causer-caused-event");
   assert.ok(typeof row.causativeStrategy==="string"&&row.causativeStrategy.length>0);
   assertSpan(row.sentence,row.causativeMarker,"causativeMarker");assertSpan(row.sentence,row.causerSpan,"causerSpan");
   assertSpan(row.sentence,row.causeeSpan,"causeeSpan");assertSpan(row.sentence,row.causedPredicate,"causedPredicate");
  }else assert.fail("Clase inesperada: "+row.sampleKind);
 }
 for(const code of EXPECTED_CODES)assert.equal(perCode.get(code),2,"El idioma "+code+" debe tener dos filas");
 assert.equal(kinds.get("reflexive-event"),30);assert.equal(kinds.get("causative-event"),30);assert.equal(kinds.size,2);
 return {records:60,languages:codes.size,reflexive:30,causative:30,uniqueIds:60};
}
export async function verifyFile(){return validateBatch(await readFile(DATA_URL,"utf8"));}
if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href){try{const r=await verifyFile();console.log("OWN-BASE-REFLEXIVE-CAUSATIVE-60: "+r.records+" filas, "+r.languages+"/30 idiomas, "+r.reflexive+" reflexivas, "+r.causative+" causativas; válido.");}catch(e){console.error(e instanceof Error?e.message:String(e));process.exitCode=1;}}