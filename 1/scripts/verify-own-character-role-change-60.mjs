import assert from "node:assert/strict";
import {readFile} from "node:fs/promises";
import {pathToFileURL} from "node:url";
export const DATA_URL=new URL("../data/own-language-packs/drafts/own-original-character-role-change-60-v0.1.0.jsonl",import.meta.url);
export const CODES=["en","zh","es","fr","de","ru","ja","pt","it","ar","ko","nl","hi","bn","ur","tr","pl","sv","fa","id","vi","el","he","uk","ro","cs","th","da","no","ta"];
const SCRIPTS={en:"Latn",zh:"Hans",es:"Latn",fr:"Latn",de:"Latn",ru:"Cyrl",ja:"Jpan",pt:"Latn",it:"Latn",ar:"Arab",ko:"Hang",nl:"Latn",hi:"Deva",bn:"Beng",ur:"Arab",tr:"Latn",pl:"Latn",sv:"Latn",fa:"Arab",id:"Latn",vi:"Latn",el:"Grek",he:"Hebr",uk:"Cyrl",ro:"Latn",cs:"Latn",th:"Thai",da:"Latn",no:"Latn",ta:"Taml"};
const RTL=new Set(["ar","ur","fa","he"]);
function span(text,s,label){assert.ok(s&&typeof s.text==="string"&&s.text.length>0,label+": missing");assert.ok(Number.isInteger(s.startUtf16)&&Number.isInteger(s.endUtf16)&&s.startUtf16>=0&&s.endUtf16>s.startUtf16,label+": range");assert.equal(text.slice(s.startUtf16,s.endUtf16),s.text,label+": UTF-16 span does not match");}
export function validateBatch(raw){
 const rows=raw.split(/\r?\n/u).filter(Boolean).map((line,i)=>{try{return JSON.parse(line)}catch(e){throw new Error("JSONL "+(i+1)+": "+e.message)}});
 assert.equal(rows.length,60,"expected 60 records");
 const ids=rows.map(x=>x.entryId),sentences=rows.map(x=>x.sentence);
 assert.equal(new Set(ids).size,60,"duplicate IDs");assert.equal(new Set(sentences).size,60,"duplicate examples");
 assert.deepEqual([...new Set(rows.map(x=>x.languageCode))].sort(),[...CODES].sort());
 const pairs=new Map(),kinds={};
 for(const r of rows){
  assert.equal(r.schemaVersion,"0.1.0");assert.equal(r.batchId,"OWN-BASE-CHARACTER-ROLE-CHANGE-60-2026-12-02");
  assert.equal(r.family,"narrative-character-roles");assert.equal(r.annotationStatus,"candidate");
  assert.equal(r.languageTag,r.languageCode);assert.equal(r.variantTag,r.languageCode);
  assert.deepEqual(r.scriptCodes,[SCRIPTS[r.languageCode]]);assert.equal(r.direction,RTL.has(r.languageCode)?"rtl":"ltr");
  assert.equal(r.offsetUnit,"utf16");assert.equal(r.packageIntegration,false);
  assert.equal(r.authorship?.status,"assistant-authored-original-draft");assert.equal(r.authorship?.writtenDirectlyInTargetLanguage,true);
  assert.equal(r.authorship?.translatedFrom,null);assert.equal(r.authorship?.externalTextCopied,false);assert.equal(r.sourcePolicy,"no-third-party-dataset-used");
  assert.equal(r.review?.nativeSpeakerStatus,"pending");assert.equal(r.review?.rightsStatus,"pending-human-review");assert.equal(r.review?.privacyStatus,"pending");
  assert.equal(r.review?.goldStatus,"not-gold");assert.equal(r.review?.empiricalCorpusStatus,"not-empirical-corpus");
  assert.equal(r.roleAssertion,"explicit-textual-statement");assert.ok(r.entityId&&r.roleId&&r.roleLabel&&r.timelineId);
  span(r.sentence,r.sentenceSpan,"sentenceSpan");span(r.sentence,r.characterSpan,"characterSpan");span(r.sentence,r.roleEvidenceSpan,"roleEvidenceSpan");
  assert.equal(r.characterSpan.text,r.characterName);
  if(r.sampleKind==="initial-role"){assert.equal(r.roleId,"archive-keeper");assert.equal(r.priorRoleId,null);assert.equal(r.sourceOrder,100);assert.equal(r.transitionInterpretation,"role-held-before-change");}
  else if(r.sampleKind==="replacement-role"){assert.equal(r.roleId,"bridge-repair-coordinator");assert.equal(r.priorRoleId,"archive-keeper");assert.equal(r.sourceOrder,200);assert.equal(r.transitionInterpretation,"explicitly-replaces-previous-role");}
  else assert.fail("unexpected sample kind "+r.sampleKind);
  kinds[r.sampleKind]=(kinds[r.sampleKind]||0)+1;
  const p=pairs.get(r.languageCode)||[];p.push(r);pairs.set(r.languageCode,p);
 }
 for(const c of CODES){assert.equal(pairs.get(c)?.length,2,"expected role pair for "+c);const p=pairs.get(c),a=p.find(x=>x.sampleKind==="initial-role"),b=p.find(x=>x.sampleKind==="replacement-role");assert.ok(a&&b);assert.equal(a.entityId,b.entityId);assert.equal(a.timelineId,b.timelineId);assert.notEqual(a.roleId,b.roleId);assert.equal(b.priorRoleId,a.roleId);assert.ok(a.sourceOrder<b.sourceOrder);}
 assert.equal(kinds["initial-role"],30);assert.equal(kinds["replacement-role"],30);
 return {records:rows.length,languages:pairs.size,initialRoles:30,replacementRoles:30,linkedRoleTimelines:pairs.size,uniqueIds:60,uniqueExamples:60,verifiedUtf16Spans:180};
}
export async function verifyFile(){return validateBatch(await readFile(DATA_URL,"utf8"));}
if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href){try{const r=await verifyFile();console.log("OWN-BASE-CHARACTER-ROLE-CHANGE-60: "+r.records+" records across "+r.languages+"/30 languages; valid.");}catch(e){console.error(e instanceof Error?e.message:String(e));process.exitCode=1;}}
