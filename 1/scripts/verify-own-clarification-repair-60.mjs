import assert from "node:assert/strict";
import {readFile} from "node:fs/promises";
import {pathToFileURL} from "node:url";
export const DATA_URL=new URL("../data/own-language-packs/drafts/own-original-clarification-repair-60-v0.1.0.jsonl",import.meta.url);
export const EXPECTED=[["en","Latn","ltr"],["zh","Hans","ltr"],["es","Latn","ltr"],["fr","Latn","ltr"],["de","Latn","ltr"],["ru","Cyrl","ltr"],["ja","Jpan","ltr"],["pt","Latn","ltr"],["it","Latn","ltr"],["ar","Arab","rtl"],["ko","Hang","ltr"],["nl","Latn","ltr"],["hi","Deva","ltr"],["bn","Beng","ltr"],["ur","Arab","rtl"],["tr","Latn","ltr"],["pl","Latn","ltr"],["sv","Latn","ltr"],["fa","Arab","rtl"],["id","Latn","ltr"],["vi","Latn","ltr"],["el","Grek","ltr"],["he","Hebr","rtl"],["uk","Cyrl","ltr"],["ro","Latn","ltr"],["cs","Latn","ltr"],["th","Thai","ltr"],["da","Latn","ltr"],["no","Latn","ltr"],["ta","Taml","ltr"]];
export function validateBatch(raw){
 const rows=raw.split(/\r?\n/u).filter(Boolean).map((line,i)=>{try{return JSON.parse(line)}catch(e){throw new Error("Invalid JSONL line "+(i+1)+": "+e.message)}});
 assert.equal(rows.length,60,"expected 60 records");
 const ids=rows.map(r=>r.entryId);assert.equal(new Set(ids).size,60,"duplicate IDs");
 const counts=new Map(),kinds=new Map();
 for(const r of rows){
  const p=EXPECTED.find(x=>x[0]===r.languageCode);assert.ok(p,"unexpected language "+r.languageCode);
  assert.equal(r.schemaVersion,"0.1.0");assert.equal(r.batchId,"OWN-BASE-CLARIFICATION-REPAIR-60-2026-12-02");
  assert.equal(r.languageTag,r.languageCode);assert.equal(r.variantTag,r.languageCode);assert.deepEqual(r.scriptCodes,[p[1]]);assert.equal(r.direction,p[2]);
  assert.equal(r.family,"literary-pragmatics-conversational-repair");assert.equal(r.annotationStatus,"candidate");assert.equal(r.packageIntegration,false);assert.equal(r.offsetUnit,"utf16");
  assert.equal(r.authorship.status,"assistant-authored-original-draft");assert.equal(r.authorship.writtenDirectlyInTargetLanguage,true);assert.equal(r.authorship.translatedFrom,null);assert.equal(r.authorship.externalTextCopied,false);
  assert.equal(r.sourcePolicy,"no-third-party-dataset-used");assert.equal(r.review.nativeSpeakerStatus,"pending");assert.equal(r.review.rightsStatus,"pending-human-review");assert.equal(r.review.privacyStatus,"pending");assert.equal(r.review.goldStatus,"not-gold");assert.equal(r.review.empiricalCorpusStatus,"not-empirical-corpus");
  assert.equal(r.sentenceSpan.text,r.sentence);assert.equal(r.sentenceSpan.startUtf16,0);assert.equal(r.sentenceSpan.endUtf16,r.sentence.length);assert.equal(r.sentence.slice(r.sentenceSpan.startUtf16,r.sentenceSpan.endUtf16),r.sentence);
  assert.ok(["speaker-clarification","listener-repair-uptake"].includes(r.sampleKind));counts.set(r.languageCode,(counts.get(r.languageCode)||0)+1);kinds.set(r.sampleKind,(kinds.get(r.sampleKind)||0)+1);
 }
 assert.equal(counts.size,30);for(const p of EXPECTED)assert.equal(counts.get(p[0]),2,"expected two records for "+p[0]);
 assert.deepEqual(Object.fromEntries([...kinds].sort()),{"listener-repair-uptake":30,"speaker-clarification":30});
 return {records:60,languages:30,clarifications:30,repairUptakes:30,uniqueIds:60};
}
export async function verifyFile(){return validateBatch(await readFile(DATA_URL,"utf8"));}
if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href){try{const r=await verifyFile();console.log("DATA-79: "+r.records+" records; "+r.languages+"/30 languages; PASS")}catch(e){console.error(e);process.exitCode=1}}
