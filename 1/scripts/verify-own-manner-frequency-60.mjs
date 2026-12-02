import assert from "node:assert/strict";
import {readFile} from "node:fs/promises";
import {pathToFileURL} from "node:url";
export const DATA_URL=new URL("../data/own-language-packs/drafts/own-original-manner-frequency-60-v0.1.0.jsonl",import.meta.url);
export const EXPECTED_CODES=["en","zh","es","fr","de","ru","ja","pt","it","ar","ko","nl","hi","bn","ur","tr","pl","sv","fa","id","vi","el","he","uk","ro","cs","th","da","no","ta"];
export const EXPECTED_SCRIPTS={en:"Latn",zh:"Hans",es:"Latn",fr:"Latn",de:"Latn",ru:"Cyrl",ja:"Jpan",pt:"Latn",it:"Latn",ar:"Arab",ko:"Hang",nl:"Latn",hi:"Deva",bn:"Beng",ur:"Arab",tr:"Latn",pl:"Latn",sv:"Latn",fa:"Arab",id:"Latn",vi:"Latn",el:"Grek",he:"Hebr",uk:"Cyrl",ro:"Latn",cs:"Latn",th:"Thai",da:"Latn",no:"Latn",ta:"Taml"};
function assertSpan(s,v,k){assert.ok(v&&typeof v.text==="string",k+": invalid span");assert.ok(Number.isInteger(v.startUtf16)&&Number.isInteger(v.endUtf16),k+": invalid offsets");assert.ok(v.startUtf16>=0&&v.endUtf16>=v.startUtf16,k+": invalid range");assert.equal(s.slice(v.startUtf16,v.endUtf16),v.text,k+": UTF-16 span does not match substring");}
export function validateBatch(raw){
 assert.equal(typeof raw,"string");
 const rows=raw.split(/\r?\n/u).filter(Boolean).map((line,i)=>{try{return JSON.parse(line)}catch(e){throw new Error("invalid JSONL line "+(i+1)+": "+e.message)}});
 assert.equal(rows.length,60,"expected 60 records");
 const ids=rows.map(r=>r.entryId),sentences=rows.map(r=>r.sentence);
 assert.equal(new Set(ids).size,60,"duplicate IDs");assert.equal(new Set(sentences).size,60,"duplicate sentences");
 assert.deepEqual([...new Set(rows.map(r=>r.languageCode))].sort(),[...EXPECTED_CODES].sort(),"missing language");
 const byLanguage=new Map(),byKind=new Map();
 for(const r of rows){
  assert.equal(r.schemaVersion,"0.1.0");assert.equal(r.batchId,"OWN-BASE-MANNER-EVENT-FREQUENCY-60-2026-12-02");assert.equal(r.annotationStatus,"candidate");assert.equal(r.family,"syntax-semantics");
  assert.equal(r.languageTag,r.languageCode);assert.equal(r.variantTag,r.languageCode);assert.deepEqual(r.scriptCodes,[EXPECTED_SCRIPTS[r.languageCode]]);
  assert.equal(r.direction,["ar","ur","fa","he"].includes(r.languageCode)?"rtl":"ltr");assert.equal(r.offsetUnit,"utf16");assert.equal(r.packageIntegration,false);
  assert.equal(r.authorship?.status,"assistant-authored-original-draft");assert.equal(r.authorship?.writtenDirectlyInTargetLanguage,true);assert.equal(r.authorship?.translatedFrom,null);assert.equal(r.authorship?.externalTextCopied,false);assert.equal(r.sourcePolicy,"no-third-party-dataset-used");
  assert.equal(r.review?.nativeSpeakerStatus,"pending");assert.equal(r.review?.rightsStatus,"pending-human-review");assert.equal(r.review?.privacyStatus,"pending");assert.equal(r.review?.goldStatus,"not-gold");assert.equal(r.review?.empiricalCorpusStatus,"not-empirical-corpus");
  assert.ok(typeof r.sentence==="string"&&r.sentence.length>0);assertSpan(r.sentence,r.sentenceSpan,"sentenceSpan");assertSpan(r.sentence,r.predicateSpan,"predicateSpan");
  byLanguage.set(r.languageCode,(byLanguage.get(r.languageCode)??0)+1);byKind.set(r.sampleKind,(byKind.get(r.sampleKind)??0)+1);
  if(r.sampleKind==="manner-adverbial-modification"){assert.equal(r.semanticRole,"specifies-how-an-event-is-performed");assertSpan(r.sentence,r.mannerExpressionSpan,"mannerExpressionSpan");assert.equal(r.frequencyExpressionSpan,undefined);}
  else if(r.sampleKind==="event-frequency-adverbial"){assert.equal(r.semanticRole,"quantifies-recurrence-of-an-event-over-repeated-occasions");assertSpan(r.sentence,r.frequencyExpressionSpan,"frequencyExpressionSpan");assert.equal(r.mannerExpressionSpan,undefined);}
  else assert.fail("unexpected sample kind "+r.sampleKind);
 }
 for(const c of EXPECTED_CODES)assert.equal(byLanguage.get(c),2,"expected two rows for "+c);
 assert.equal(byKind.get("manner-adverbial-modification"),30);assert.equal(byKind.get("event-frequency-adverbial"),30);assert.equal(byKind.size,2);
 return{records:rows.length,languages:byLanguage.size,manner:30,eventFrequency:30,uniqueIds:new Set(ids).size,uniqueSentences:new Set(sentences).size};
}
export async function verifyFile(){return validateBatch(await readFile(DATA_URL,"utf8"));}
if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href){try{const r=await verifyFile();console.log("OWN-BASE-MANNER-EVENT-FREQUENCY-60: "+r.records+" records, "+r.languages+"/30 languages; valid.");}catch(e){console.error(e instanceof Error?e.message:String(e));process.exitCode=1;}}
