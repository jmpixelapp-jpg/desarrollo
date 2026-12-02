import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { pathToFileURL } from "node:url";
export const DATA_URL=new URL("../data/own-language-packs/drafts/own-original-negation-reciprocity-60-v0.1.0.jsonl",import.meta.url);
export const EXPECTED_CODES=["en","zh","es","fr","de","ru","ja","pt","it","ar","ko","nl","hi","bn","ur","tr","pl","sv","fa","id","vi","el","he","uk","ro","cs","th","da","no","ta"];
function assertSpan(sentence,value,field){
 assert.ok(value&&typeof value.text==="string",`${field}: span inválido`);
 assert.ok(Number.isInteger(value.startUtf16)&&Number.isInteger(value.endUtf16),`${field}: offsets inválidos`);
 assert.ok(value.startUtf16>=0&&value.endUtf16>=value.startUtf16,`${field}: rango inválido`);
 assert.equal(sentence.slice(value.startUtf16,value.endUtf16),value.text,`${field}: span UTF-16 distinto de la subcadena`);
}
export function validateBatch(raw){
 assert.equal(typeof raw,"string","La entrada debe ser texto UTF-8");
 const lines=raw.split(/\r?\n/u).filter(Boolean);
 const rows=lines.map((line,index)=>{try{return JSON.parse(line)}catch(error){throw new Error(`JSONL inválido en línea ${index+1}: ${error.message}`)}});
 assert.equal(rows.length,60,"El lote debe contener exactamente 60 filas");
 const ids=rows.map(x=>x.entryId);assert.equal(new Set(ids).size,60,"Hay IDs duplicados");
 const codes=new Set(rows.map(x=>x.languageCode));assert.deepEqual([...codes].sort(),[...EXPECTED_CODES].sort(),"Cobertura distinta de los 30 idiomas");
 const counts=new Map(),kinds=new Map(),sentences=new Set();
 for(const row of rows){
  assert.equal(row.schemaVersion,"0.1.0");assert.equal(row.batchId,"OWN-BASE-NEGATION-RECIPROCITY-60-2026-12-02");
  assert.equal(row.languageTag,row.languageCode);assert.equal(row.variantTag,row.languageCode);assert.equal(row.annotationStatus,"candidate");assert.equal(row.offsetUnit,"utf16");assert.equal(row.packageIntegration,false);
  assert.equal(row.authorship?.status,"assistant-authored-original-draft");assert.equal(row.authorship?.writtenDirectlyInTargetLanguage,true);assert.equal(row.authorship?.translatedFrom,null);assert.equal(row.authorship?.externalTextCopied,false);assert.equal(row.sourcePolicy,"no-third-party-dataset-used");
  assert.equal(row.review?.nativeSpeakerStatus,"pending");assert.equal(row.review?.rightsStatus,"pending-human-review");assert.equal(row.review?.privacyStatus,"pending");assert.equal(row.review?.goldStatus,"not-gold");assert.equal(row.review?.empiricalCorpusStatus,"not-empirical-corpus");
  assert.ok(typeof row.sentence==="string"&&row.sentence.length>0);assert.ok(!sentences.has(row.sentence),"Hay oraciones repetidas");sentences.add(row.sentence);
  assertSpan(row.sentence,row.sentenceSpan,"sentenceSpan");counts.set(row.languageCode,(counts.get(row.languageCode)??0)+1);kinds.set(row.sampleKind,(kinds.get(row.sampleKind)??0)+1);
  if(row.sampleKind==="clausal-negation"){
   assert.equal(row.family,"syntax");assert.equal(row.negationType,"clausal-negation");assert.ok(typeof row.negationStrategy==="string"&&row.negationStrategy.length>0);
   assertSpan(row.sentence,row.negationMarker,"negationMarker");assertSpan(row.sentence,row.negationScope,"negationScope");
  }else if(row.sampleKind==="reciprocal-event"){
   assert.equal(row.family,"semantics-pragmatics");assert.equal(row.reciprocalRelation,"mutual-action-between-two-participants");assert.ok(typeof row.reciprocalStrategy==="string"&&row.reciprocalStrategy.length>0);
   assertSpan(row.sentence,row.participantsSpan,"participantsSpan");assertSpan(row.sentence,row.reciprocalMarker,"reciprocalMarker");assertSpan(row.sentence,row.reciprocalEventClause,"reciprocalEventClause");
  }else assert.fail(`Clase inesperada: ${row.sampleKind}`);
 }
 for(const code of EXPECTED_CODES)assert.equal(counts.get(code),2,`El idioma ${code} debe tener dos filas`);
 assert.equal(kinds.get("clausal-negation"),30);assert.equal(kinds.get("reciprocal-event"),30);assert.equal(kinds.size,2);
 return {records:60,languages:codes.size,clausalNegation:30,reciprocalEvents:30,uniqueIds:60};
}
export async function verifyFile(){return validateBatch(await readFile(DATA_URL,"utf8"));}
if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href){try{const result=await verifyFile();console.log(`OWN-BASE-NEGATION-RECIPROCITY-60: ${result.records} filas, ${result.languages}/30 idiomas, ${result.clausalNegation} negaciones, ${result.reciprocalEvents} recíprocas; válido.`);}catch(error){console.error(error instanceof Error?error.message:String(error));process.exitCode=1;}}