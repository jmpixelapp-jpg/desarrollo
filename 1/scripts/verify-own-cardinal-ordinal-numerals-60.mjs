import {readFile} from "node:fs/promises";
import {createHash} from "node:crypto";
const dataUrl=new URL("../data/own-language-packs/drafts/own-original-cardinal-ordinal-numerals-60-v0.1.0.jsonl",import.meta.url);
const expected=[["en","English",["Latn"],"ltr"],["zh","Chinese Mandarin",["Hani"],"ltr"],["es","Spanish",["Latn"],"ltr"],["fr","French",["Latn"],"ltr"],["de","German",["Latn"],"ltr"],["ru","Russian",["Cyrl"],"ltr"],["ja","Japanese",["Hani","Hira","Kana"],"ltr"],["pt","Portuguese",["Latn"],"ltr"],["it","Italian",["Latn"],"ltr"],["ar","Arabic",["Arab"],"rtl"],["ko","Korean",["Hang","Hani"],"ltr"],["nl","Dutch",["Latn"],"ltr"],["hi","Hindi",["Deva"],"ltr"],["bn","Bengali",["Beng"],"ltr"],["ur","Urdu",["Arab"],"rtl"],["tr","Turkish",["Latn"],"ltr"],["pl","Polish",["Latn"],"ltr"],["sv","Swedish",["Latn"],"ltr"],["fa","Persian",["Arab"],"rtl"],["id","Indonesian",["Latn"],"ltr"],["vi","Vietnamese",["Latn"],"ltr"],["el","Greek",["Grek"],"ltr"],["he","Hebrew",["Hebr"],"rtl"],["uk","Ukrainian",["Cyrl"],"ltr"],["ro","Romanian",["Latn"],"ltr"],["cs","Czech",["Latn"],"ltr"],["th","Thai",["Thai"],"ltr"],["da","Danish",["Latn"],"ltr"],["no","Norwegian",["Latn"],"ltr"],["ta","Tamil",["Taml"],"ltr"]];
const catalogue=new Map(expected.map(([code,name,scripts,direction])=>[code,{name,scripts,direction}]));
function validSpan(sentence,span){return !!span&&typeof span.text==="string"&&span.text.length>0&&Number.isInteger(span.startUtf16)&&Number.isInteger(span.endUtf16)&&span.endUtf16-span.startUtf16===span.text.length&&sentence.slice(span.startUtf16,span.endUtf16)===span.text;}
export function auditNumerals(rows){
 const errors=[],ids=new Set(),sentences=new Set(),byLanguage=new Map(),counts={cardinal:0,ordinal:0},classifierLanguages=new Set();
 if(rows.length!==60)errors.push("expected 60 rows");
 for(const r of rows){
  const lang=catalogue.get(r.languageCode);if(!lang){errors.push("unsupported language "+r.languageCode);continue;}
  if(ids.has(r.entryId))errors.push(r.entryId+": duplicate ID");ids.add(r.entryId);
  const group=byLanguage.get(r.languageCode)||[];group.push(r);byLanguage.set(r.languageCode,group);
  if(r.languageName!==lang.name||r.languageTag!==r.languageCode||r.variantTag!==r.languageCode)errors.push(r.entryId+": language metadata");
  if(JSON.stringify(r.scriptCodes)!==JSON.stringify(lang.scripts)||r.direction!==lang.direction)errors.push(r.entryId+": script/direction");
  if(r.schemaVersion!=="0.1.0"||r.batchId!=="OWN-BASE-CARDINAL-ORDINAL-NUMERALS-60-2026-12-02"||r.family!=="numeral-grammar")errors.push(r.entryId+": schema/family");
  if(r.annotationStatus!=="candidate"||r.packageIntegration!==false||r.offsetUnit!=="utf16")errors.push(r.entryId+": approval state");
  if(r.authorship?.status!=="assistant-authored-original-draft"||r.authorship?.writtenDirectlyInTargetLanguage!==true||r.authorship?.translatedFrom!==null||r.authorship?.externalTextCopied!==false||r.sourcePolicy!=="no-third-party-dataset-used")errors.push(r.entryId+": provenance");
  if(r.review?.nativeSpeakerStatus!=="pending"||r.review?.rightsStatus!=="pending-human-review"||r.review?.privacyStatus!=="pending"||r.review?.goldStatus!=="not-gold"||r.review?.empiricalCorpusStatus!=="not-empirical-corpus")errors.push(r.entryId+": review state");
  if(typeof r.sentence!=="string"||!r.sentence.length)errors.push(r.entryId+": empty sentence");
  const key=r.languageCode+":"+r.sentence;if(sentences.has(key))errors.push(r.entryId+": duplicate sentence");sentences.add(key);
  if(!validSpan(r.sentence,r.sentenceSpan)||r.sentenceSpan.startUtf16!==0||r.sentenceSpan.endUtf16!==r.sentence.length)errors.push(r.entryId+": sentence span");
  if(r.conceptId==="COUNT_FOUR_LANTERNS"){
   counts.cardinal++;
   if(r.sampleKind!=="cardinal-count-expression"||r.relationType!=="cardinal-count"||r.cardinalValue!==4)errors.push(r.entryId+": cardinal classification/value");
   for(const k of ["numeralSpan","countedNounSpan","numberExpression"])if(!validSpan(r.sentence,r[k]))errors.push(r.entryId+": invalid "+k+" span");
   if(r.classifierSpan!==null){if(!validSpan(r.sentence,r.classifierSpan))errors.push(r.entryId+": invalid classifier span");else classifierLanguages.add(r.languageCode);}
   const actual=[{role:"numeral",...r.numeralSpan},...(r.classifierSpan?[{role:"classifier",...r.classifierSpan}]:[]),{role:"counted-noun",...r.countedNounSpan}].sort((a,b)=>a.startUtf16-b.startUtf16).map(x=>x.role);
   if(JSON.stringify(r.componentOrder)!==JSON.stringify(actual))errors.push(r.entryId+": cardinal component order");
   if(!["numeral-noun","numeral-classifier-noun-or-bound-classifier"].includes(r.countingStrategy))errors.push(r.entryId+": counting strategy");
  }else if(r.conceptId==="THIRD_LANTERN_RANK"){
   counts.ordinal++;
   if(r.sampleKind!=="ordinal-rank-expression"||r.relationType!=="ordinal-rank"||r.ordinalValue!==3)errors.push(r.entryId+": ordinal classification/value");
   for(const k of ["ordinalExpressionSpan","rankedNounSpan"])if(!validSpan(r.sentence,r[k]))errors.push(r.entryId+": invalid "+k+" span");
   if(r.formationStrategy!=="language-specific-ordinal-form")errors.push(r.entryId+": ordinal formation");
  }else errors.push(r.entryId+": unknown concept");
 }
 for(const [code] of expected){const group=byLanguage.get(code)||[];if(group.length!==2||new Set(group.map(x=>x.conceptId)).size!==2)errors.push(code+": expected one cardinal and one ordinal");}
 if(ids.size!==60||sentences.size!==60||counts.cardinal!==30||counts.ordinal!==30)errors.push("totals/uniqueness mismatch");
 return {ok:errors.length===0,errors,summary:{rows:rows.length,languages:byLanguage.size,cardinal:counts.cardinal,ordinal:counts.ordinal,classifierLanguages:[...classifierLanguages].sort(),uniqueIds:ids.size,uniqueSentences:sentences.size}};
}
const source=await readFile(dataUrl,"utf8");
const rows=source.trimEnd().split(/\r?\n/).map((line,i)=>{try{return JSON.parse(line)}catch(e){throw new Error("Invalid JSONL line "+(i+1)+": "+e.message)}});
const audit=auditNumerals(rows);if(!audit.ok)throw new Error(audit.errors.join("\n"));
const bytes=Buffer.from(source,"utf8"),sha=createHash("sha256").update(bytes).digest("hex");
process.stdout.write("PASS own cardinal/ordinal numerals: "+audit.summary.rows+" rows; "+audit.summary.languages+"/30 languages; cardinal="+audit.summary.cardinal+"; ordinal="+audit.summary.ordinal+"; classifiers annotated="+audit.summary.classifierLanguages.length+"; UTF-8="+bytes.length+" bytes; SHA-256="+sha+"\n");
