import assert from "node:assert/strict";
import {readFile} from "node:fs/promises";
import {pathToFileURL} from "node:url";
export const DATA_URL=new URL("../data/own-language-packs/drafts/own-original-congratulation-condolence-60-v0.1.0.jsonl",import.meta.url);
export const EXPECTED_CODES=["en","zh","es","fr","de","ru","ja","pt","it","ar","ko","nl","hi","bn","ur","tr","pl","sv","fa","id","vi","el","he","uk","ro","cs","th","da","no","ta"];
export const EXPECTED_SCRIPTS={"en":"Latn","zh":"Hans","es":"Latn","fr":"Latn","de":"Latn","ru":"Cyrl","ja":"Jpan","pt":"Latn","it":"Latn","ar":"Arab","ko":"Hang","nl":"Latn","hi":"Deva","bn":"Beng","ur":"Arab","tr":"Latn","pl":"Latn","sv":"Latn","fa":"Arab","id":"Latn","vi":"Latn","el":"Grek","he":"Hebr","uk":"Cyrl","ro":"Latn","cs":"Latn","th":"Thai","da":"Latn","no":"Latn","ta":"Taml"};
function assertSpan(sentence,span,field){assert.ok(span&&typeof span.text==="string",field+": missing span");assert.ok(Number.isInteger(span.startUtf16)&&Number.isInteger(span.endUtf16),field+": invalid offsets");assert.ok(span.startUtf16>=0&&span.endUtf16>=span.startUtf16,field+": invalid range");assert.equal(sentence.slice(span.startUtf16,span.endUtf16),span.text,field+": UTF-16 span mismatch");assert.equal(span.endUtf16-span.startUtf16,span.text.length,field+": span length mismatch");}
export function validateBatch(raw){
 assert.equal(typeof raw,"string");
 const rows=raw.split(/\r?\n/u).filter(Boolean).map((line,i)=>{try{return JSON.parse(line)}catch(e){throw new Error("Invalid JSONL line "+(i+1)+": "+e.message)}});
 assert.equal(rows.length,60);
 const ids=rows.map(r=>r.entryId),sentences=rows.map(r=>r.languageCode+":"+r.sentence);
 assert.equal(new Set(ids).size,60,"duplicate IDs");assert.equal(new Set(sentences).size,60,"duplicate language/sentence");
 assert.deepEqual([...new Set(rows.map(r=>r.languageCode))].sort(),[...EXPECTED_CODES].sort());
 const perLanguage=new Map(),perKind=new Map();
 for(const r of rows){
  assert.equal(r.schemaVersion,"0.1.0");assert.equal(r.batchId,"OWN-BASE-CONGRATULATION-CONDOLENCE-60-2026-12-02");
  assert.equal(r.languageTag,r.languageCode);assert.equal(r.variantTag,r.languageCode);
  assert.deepEqual(r.scriptCodes,[EXPECTED_SCRIPTS[r.languageCode]]);
  assert.equal(r.annotationStatus,"candidate");assert.equal(r.offsetUnit,"utf16");assert.equal(r.packageIntegration,false);
  assert.equal(r.family,"semantics-pragmatics-speech-acts");
  assert.equal(r.authorship?.status,"assistant-authored-original-draft");assert.equal(r.authorship?.writtenDirectlyInTargetLanguage,true);assert.equal(r.authorship?.translatedFrom,null);assert.equal(r.authorship?.externalTextCopied,false);
  assert.equal(r.sourcePolicy,"no-third-party-dataset-used");assert.equal(r.review?.nativeSpeakerStatus,"pending");assert.equal(r.review?.rightsStatus,"pending-human-review");assert.equal(r.review?.privacyStatus,"pending");assert.equal(r.review?.goldStatus,"not-gold");assert.equal(r.review?.empiricalCorpusStatus,"not-empirical-corpus");
  assert.ok(typeof r.sentence==="string"&&r.sentence.length>0);assertSpan(r.sentence,r.sentenceSpan,"sentenceSpan");
  perLanguage.set(r.languageCode,(perLanguage.get(r.languageCode)||0)+1);perKind.set(r.sampleKind,(perKind.get(r.sampleKind)||0)+1);
  if(r.sampleKind==="congratulation-for-achievement"){
   assert.equal(r.semanticRole,"speaker-recognizes-another-persons-achievement-and-expresses-approval");
   for(const k of ["congratulationMarkerSpan","achievementSpan","positiveRecognitionSpan"])assertSpan(r.sentence,r[k],k);
  }else if(r.sampleKind==="condolence-for-bereavement"){
   assert.equal(r.semanticRole,"speaker-acknowledges-another-persons-bereavement-and-offers-presence");
   for(const k of ["condolenceMarkerSpan","bereavementSpan","supportOfferSpan"])assertSpan(r.sentence,r[k],k);
  }else assert.fail("Unexpected speech act: "+r.sampleKind);
 }
 for(const code of EXPECTED_CODES)assert.equal(perLanguage.get(code),2,"expected two rows for "+code);
 assert.deepEqual(Object.fromEntries([...perKind].sort()),{"condolence-for-bereavement":30,"congratulation-for-achievement":30});
 return {records:rows.length,languages:perLanguage.size,congratulations:30,condolences:30,uniqueIds:ids.length,uniqueSentences:sentences.length};
}
export async function verifyFile(){return validateBatch(await readFile(DATA_URL,"utf8"));}
if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href){try{const r=await verifyFile();console.log("OWN-BASE-CONGRATULATION-CONDOLENCE-60: "+r.records+" rows; "+r.languages+"/30 languages; congratulations="+r.congratulations+"; condolences="+r.condolences+"; PASS")}catch(e){console.error(e instanceof Error?e.message:String(e));process.exitCode=1}}
