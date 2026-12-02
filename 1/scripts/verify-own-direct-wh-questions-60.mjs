import {readFile} from "node:fs/promises";
import {createHash} from "node:crypto";
const dataUrl=new URL("../data/own-language-packs/drafts/own-original-direct-wh-questions-60-v0.1.0.jsonl",import.meta.url);
const expected=[{"code":"en","name":"English","tag":"en","scripts":["Latn"],"direction":"ltr"},{"code":"zh","name":"Chinese Mandarin","tag":"zh","scripts":["Hans"],"direction":"ltr"},{"code":"es","name":"Spanish","tag":"es","scripts":["Latn"],"direction":"ltr"},{"code":"fr","name":"French","tag":"fr","scripts":["Latn"],"direction":"ltr"},{"code":"de","name":"German","tag":"de","scripts":["Latn"],"direction":"ltr"},{"code":"ru","name":"Russian","tag":"ru","scripts":["Cyrl"],"direction":"ltr"},{"code":"ja","name":"Japanese","tag":"ja","scripts":["Hani","Hira","Kana"],"direction":"ltr"},{"code":"pt","name":"Portuguese","tag":"pt","scripts":["Latn"],"direction":"ltr"},{"code":"it","name":"Italian","tag":"it","scripts":["Latn"],"direction":"ltr"},{"code":"ar","name":"Arabic","tag":"ar","scripts":["Arab"],"direction":"rtl"},{"code":"ko","name":"Korean","tag":"ko","scripts":["Hang"],"direction":"ltr"},{"code":"nl","name":"Dutch","tag":"nl","scripts":["Latn"],"direction":"ltr"},{"code":"hi","name":"Hindi","tag":"hi","scripts":["Deva"],"direction":"ltr"},{"code":"bn","name":"Bengali","tag":"bn","scripts":["Beng"],"direction":"ltr"},{"code":"ur","name":"Urdu","tag":"ur","scripts":["Arab"],"direction":"rtl"},{"code":"tr","name":"Turkish","tag":"tr","scripts":["Latn"],"direction":"ltr"},{"code":"pl","name":"Polish","tag":"pl","scripts":["Latn"],"direction":"ltr"},{"code":"sv","name":"Swedish","tag":"sv","scripts":["Latn"],"direction":"ltr"},{"code":"fa","name":"Persian","tag":"fa","scripts":["Arab"],"direction":"rtl"},{"code":"id","name":"Indonesian","tag":"id","scripts":["Latn"],"direction":"ltr"},{"code":"vi","name":"Vietnamese","tag":"vi","scripts":["Latn"],"direction":"ltr"},{"code":"el","name":"Greek","tag":"el","scripts":["Grek"],"direction":"ltr"},{"code":"he","name":"Hebrew","tag":"he","scripts":["Hebr"],"direction":"rtl"},{"code":"uk","name":"Ukrainian","tag":"uk","scripts":["Cyrl"],"direction":"ltr"},{"code":"ro","name":"Romanian","tag":"ro","scripts":["Latn"],"direction":"ltr"},{"code":"cs","name":"Czech","tag":"cs","scripts":["Latn"],"direction":"ltr"},{"code":"th","name":"Thai","tag":"th","scripts":["Thai"],"direction":"ltr"},{"code":"da","name":"Danish","tag":"da","scripts":["Latn"],"direction":"ltr"},{"code":"no","name":"Norwegian Bokmål","tag":"no","scripts":["Latn"],"direction":"ltr"},{"code":"ta","name":"Tamil","tag":"ta","scripts":["Taml"],"direction":"ltr"}];
const profiles=new Map(expected.map(p=>[p.code,p]));
function validSpan(sentence,span){return !!span&&typeof span.text==="string"&&span.text.length>0&&Number.isInteger(span.startUtf16)&&Number.isInteger(span.endUtf16)&&span.endUtf16-span.startUtf16===span.text.length&&sentence.slice(span.startUtf16,span.endUtf16)===span.text;}
export function auditDirectWh(rows){
 const errors=[],ids=new Set(),sentences=new Set(),byLanguage=new Map(),counts={agent:0,location:0};
 if(rows.length!==60)errors.push("expected 60 rows");
 for(const r of rows){
  const p=profiles.get(r.languageCode);if(!p){errors.push("unexpected language "+r.languageCode);continue;}
  if(ids.has(r.entryId))errors.push(r.entryId+": duplicate ID");ids.add(r.entryId);
  const group=byLanguage.get(r.languageCode)||[];group.push(r);byLanguage.set(r.languageCode,group);
  const sk=r.languageCode+":"+r.sentence;if(sentences.has(sk))errors.push(r.entryId+": duplicate sentence");sentences.add(sk);
  if(r.languageName!==p.name||r.languageTag!==p.tag||r.variantTag!==p.tag)errors.push(r.entryId+": language profile mismatch");
  if(JSON.stringify(r.scriptCodes)!==JSON.stringify(p.scripts)||r.direction!==p.direction)errors.push(r.entryId+": script/direction mismatch");
  if(r.schemaVersion!=="0.1.0"||r.batchId!=="OWN-BASE-DIRECT-WH-QUESTIONS-60-2026-12-02"||r.family!=="syntax"||r.sampleKind!=="direct-wh-content-question"||r.questionType!=="constituent-wh")errors.push(r.entryId+": schema/type mismatch");
  if(!validSpan(r.sentence,r.sentenceSpan)||r.sentenceSpan.startUtf16!==0||r.sentenceSpan.endUtf16!==r.sentence.length)errors.push(r.entryId+": sentence span mismatch");
  if(!validSpan(r.sentence,r.interrogativePhraseSpan))errors.push(r.entryId+": interrogative span mismatch");
  if(r.interrogativePhraseSpan&&r.interrogativePhraseSpan.text!==r.interrogativePhrase)errors.push(r.entryId+": interrogative phrase text mismatch");
  if(!["initial","medial","final"].includes(r.whSurfacePosition))errors.push(r.entryId+": invalid surface position");
  if(r.semanticRole==="agent"){
   counts.agent++;
   if(r.expectedAnswerType!=="person-or-agent")errors.push(r.entryId+": agent answer type");
  }else if(r.semanticRole==="location"){
   counts.location++;
   if(r.expectedAnswerType!=="place-or-location")errors.push(r.entryId+": location answer type");
  }else errors.push(r.entryId+": unknown semantic role");
  if(r.annotationStatus!=="candidate"||r.packageIntegration!==false||r.offsetUnit!=="utf16")errors.push(r.entryId+": approval state");
  if(r.authorship?.status!=="assistant-authored-original-draft"||r.authorship?.writtenDirectlyInTargetLanguage!==true||r.authorship?.translatedFrom!==null||r.authorship?.externalTextCopied!==false||r.sourcePolicy!=="no-third-party-dataset-used")errors.push(r.entryId+": provenance");
  if(r.review?.nativeSpeakerStatus!=="pending"||r.review?.rightsStatus!=="pending-human-review"||r.review?.privacyStatus!=="pending"||r.review?.goldStatus!=="not-gold"||r.review?.empiricalCorpusStatus!=="not-empirical-corpus")errors.push(r.entryId+": review state");
 }
 for(const p of expected){
  const g=byLanguage.get(p.code)||[];
  if(g.length!==2||new Set(g.map(x=>x.semanticRole)).size!==2||!g.some(x=>x.semanticRole==="agent")||!g.some(x=>x.semanticRole==="location"))errors.push(p.code+": expected one agent and one location question");
 }
 if(ids.size!==60||sentences.size!==60||counts.agent!==30||counts.location!==30||byLanguage.size!==30)errors.push("totals or uniqueness mismatch");
 return {ok:errors.length===0,errors,summary:{rows:rows.length,languages:byLanguage.size,agentQuestions:counts.agent,locationQuestions:counts.location,uniqueIds:ids.size,uniqueSentences:sentences.size,rtlLanguages:[...byLanguage.keys()].filter(c=>profiles.get(c)?.direction==="rtl").sort()}};
}
const source=await readFile(dataUrl,"utf8");
const rows=source.trimEnd().split(/\r?\n/).map((line,i)=>{try{return JSON.parse(line)}catch(e){throw new Error("Invalid JSONL line "+(i+1)+": "+e.message)}});
const audit=auditDirectWh(rows);if(!audit.ok)throw new Error(audit.errors.join("\n"));
const bytes=Buffer.from(source,"utf8"),sha=createHash("sha256").update(bytes).digest("hex");
process.stdout.write("PASS direct WH questions: "+audit.summary.rows+" rows; "+audit.summary.languages+"/30 languages; agent="+audit.summary.agentQuestions+"; location="+audit.summary.locationQuestions+"; UTF-8="+bytes.length+" bytes; SHA-256="+sha+"\n");
