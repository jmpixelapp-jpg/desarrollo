import assert from "node:assert/strict";
import {readFile} from "node:fs/promises";
import {pathToFileURL} from "node:url";
export const DATA_URL=new URL("../data/own-language-packs/drafts/own-original-distributive-collective-60-v0.1.0.jsonl",import.meta.url);
export const CODES=["en","zh","es","fr","de","ru","ja","pt","it","ar","ko","nl","hi","bn","ur","tr","pl","sv","fa","id","vi","el","he","uk","ro","cs","th","da","no","ta"];
export const SCRIPTS={en:"Latn",zh:"Hans",es:"Latn",fr:"Latn",de:"Latn",ru:"Cyrl",ja:"Jpan",pt:"Latn",it:"Latn",ar:"Arab",ko:"Hang",nl:"Latn",hi:"Deva",bn:"Beng",ur:"Arab",tr:"Latn",pl:"Latn",sv:"Latn",fa:"Arab",id:"Latn",vi:"Latn",el:"Grek",he:"Hebr",uk:"Cyrl",ro:"Latn",cs:"Latn",th:"Thai",da:"Latn",no:"Latn",ta:"Taml"};
function assertSpan(sentence,span,key){assert.ok(span&&typeof span.text==="string",key+": invalid span");assert.ok(Number.isInteger(span.startUtf16)&&Number.isInteger(span.endUtf16),key+": invalid offsets");assert.ok(span.startUtf16>=0&&span.endUtf16>=span.startUtf16,key+": invalid range");assert.equal(sentence.slice(span.startUtf16,span.endUtf16),span.text,key+": UTF-16 span does not match");}
export function validateBatch(raw){
 assert.equal(typeof raw,"string");
 const rows=raw.split(/\r?\n/u).filter(Boolean).map((line,i)=>{try{return JSON.parse(line)}catch(e){throw new Error("invalid JSONL line "+(i+1)+": "+e.message)}});
 assert.equal(rows.length,60,"expected 60 records");
 const ids=rows.map(r=>r.entryId),sentences=rows.map(r=>r.sentence);
 assert.equal(new Set(ids).size,60,"duplicate IDs");assert.equal(new Set(sentences).size,60,"duplicate sentences");
 assert.deepEqual([...new Set(rows.map(r=>r.languageCode))].sort(),[...CODES].sort(),"missing language");
 const byLanguage=new Map(),byKind=new Map();
 for(const r of rows){
  assert.equal(r.schemaVersion,"0.1.0");assert.equal(r.batchId,"OWN-BASE-DISTRIBUTIVE-COLLECTIVE-60-2026-12-02");assert.equal(r.family,"semantics-pragmatics");assert.equal(r.annotationStatus,"candidate");
  assert.equal(r.languageTag,r.languageCode);assert.equal(r.variantTag,r.languageCode);assert.deepEqual(r.scriptCodes,[SCRIPTS[r.languageCode]]);
  assert.equal(r.direction,["ar","ur","fa","he"].includes(r.languageCode)?"rtl":"ltr");assert.equal(r.offsetUnit,"utf16");assert.equal(r.packageIntegration,false);
  assert.equal(r.authorship?.status,"assistant-authored-original-draft");assert.equal(r.authorship?.writtenDirectlyInTargetLanguage,true);assert.equal(r.authorship?.translatedFrom,null);assert.equal(r.authorship?.externalTextCopied,false);assert.equal(r.sourcePolicy,"no-third-party-dataset-used");
  assert.equal(r.review?.nativeSpeakerStatus,"pending");assert.equal(r.review?.rightsStatus,"pending-human-review");assert.equal(r.review?.privacyStatus,"pending");assert.equal(r.review?.goldStatus,"not-gold");assert.equal(r.review?.empiricalCorpusStatus,"not-empirical-corpus");
  assert.ok(typeof r.sentence==="string"&&r.sentence.length>0);
  for(const k of ["sentenceSpan","participantGroupSpan","predicateSpan"])assertSpan(r.sentence,r[k],k);
  byLanguage.set(r.languageCode,(byLanguage.get(r.languageCode)??0)+1);byKind.set(r.sampleKind,(byKind.get(r.sampleKind)??0)+1);
  if(r.sampleKind==="distributive-event-reading"){assert.equal(r.semanticRole,"distributes-relevant-event-participation-across-group-members");assertSpan(r.sentence,r.distributiveMarkerSpan,"distributiveMarkerSpan");assert.equal(r.collectiveMarkerSpan,undefined);}
  else if(r.sampleKind==="collective-event-reading"){assert.equal(r.semanticRole,"presents-event-as-a-joint-group-action");assertSpan(r.sentence,r.collectiveMarkerSpan,"collectiveMarkerSpan");assert.equal(r.distributiveMarkerSpan,undefined);}
  else assert.fail("unexpected sample kind "+r.sampleKind);
 }
 for(const c of CODES)assert.equal(byLanguage.get(c),2,"expected two rows for "+c);
 assert.equal(byKind.get("distributive-event-reading"),30);assert.equal(byKind.get("collective-event-reading"),30);assert.equal(byKind.size,2);
 return{records:rows.length,languages:byLanguage.size,distributive:30,collective:30,uniqueIds:new Set(ids).size,uniqueSentences:new Set(sentences).size};
}
export async function verifyFile(){return validateBatch(await readFile(DATA_URL,"utf8"));}
if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href){try{const v=await verifyFile();console.log("OWN-BASE-DISTRIBUTIVE-COLLECTIVE-60: "+v.records+" records across "+v.languages+"/30 languages; valid.");}catch(e){console.error(e instanceof Error?e.message:String(e));process.exitCode=1;}}
