import {readFile} from "node:fs/promises";
import {createHash} from "node:crypto";
const dataUrl=new URL("../data/own-language-packs/drafts/own-original-definiteness-reference-60-v0.1.0.jsonl",import.meta.url);
const expected=[["en","English",["Latn"],"ltr"],["zh","Chinese Mandarin",["Hani"],"ltr"],["es","Spanish",["Latn"],"ltr"],["fr","French",["Latn"],"ltr"],["de","German",["Latn"],"ltr"],["ru","Russian",["Cyrl"],"ltr"],["ja","Japanese",["Hani","Hira","Kana"],"ltr"],["pt","Portuguese",["Latn"],"ltr"],["it","Italian",["Latn"],"ltr"],["ar","Arabic",["Arab"],"rtl"],["ko","Korean",["Hang","Hani"],"ltr"],["nl","Dutch",["Latn"],"ltr"],["hi","Hindi",["Deva"],"ltr"],["bn","Bengali",["Beng"],"ltr"],["ur","Urdu",["Arab"],"rtl"],["tr","Turkish",["Latn"],"ltr"],["pl","Polish",["Latn"],"ltr"],["sv","Swedish",["Latn"],"ltr"],["fa","Persian",["Arab"],"rtl"],["id","Indonesian",["Latn"],"ltr"],["vi","Vietnamese",["Latn"],"ltr"],["el","Greek",["Grek"],"ltr"],["he","Hebrew",["Hebr"],"rtl"],["uk","Ukrainian",["Cyrl"],"ltr"],["ro","Romanian",["Latn"],"ltr"],["cs","Czech",["Latn"],"ltr"],["th","Thai",["Thai"],"ltr"],["da","Danish",["Latn"],"ltr"],["no","Norwegian",["Latn"],"ltr"],["ta","Tamil",["Taml"],"ltr"]];
const catalogue=new Map(expected.map(([code,name,scripts,direction])=>[code,{name,scripts,direction}]));
function validSpan(sentence,span){return !!span&&typeof span.text==="string"&&span.text.length>0&&Number.isInteger(span.startUtf16)&&Number.isInteger(span.endUtf16)&&span.endUtf16-span.startUtf16===span.text.length&&sentence.slice(span.startUtf16,span.endUtf16)===span.text;}
export function auditDefiniteness(rows){
 const errors=[],ids=new Set(),sentences=new Set(),pairs=new Map(),counts={definite:0,indefinite:0},strategies=new Set();
 if(rows.length!==60)errors.push("expected 60 rows");
 for(const r of rows){
  const lang=catalogue.get(r.languageCode);if(!lang){errors.push("unsupported language "+r.languageCode);continue;}
  if(ids.has(r.entryId))errors.push(r.entryId+": duplicate ID");ids.add(r.entryId);
  const pair=pairs.get(r.languageCode)||[];pair.push(r);pairs.set(r.languageCode,pair);
  if(r.languageName!==lang.name||r.languageTag!==r.languageCode||r.variantTag!==r.languageCode)errors.push(r.entryId+": language metadata");
  if(JSON.stringify(r.scriptCodes)!==JSON.stringify(lang.scripts)||r.direction!==lang.direction)errors.push(r.entryId+": script/direction");
  if(r.schemaVersion!=="0.1.0"||r.batchId!=="OWN-BASE-DEFINITENESS-REFERENCE-60-2026-12-02"||r.family!=="reference-grammar")errors.push(r.entryId+": schema/family");
  if(r.annotationStatus!=="candidate"||r.packageIntegration!==false||r.offsetUnit!=="utf16")errors.push(r.entryId+": approval state");
  if(r.authorship?.status!=="assistant-authored-original-draft"||r.authorship?.writtenDirectlyInTargetLanguage!==true||r.authorship?.translatedFrom!==null||r.authorship?.externalTextCopied!==false||r.sourcePolicy!=="no-third-party-dataset-used")errors.push(r.entryId+": provenance");
  if(r.review?.nativeSpeakerStatus!=="pending"||r.review?.rightsStatus!=="pending-human-review"||r.review?.privacyStatus!=="pending"||r.review?.goldStatus!=="not-gold"||r.review?.empiricalCorpusStatus!=="not-empirical-corpus")errors.push(r.entryId+": review state");
  if(typeof r.sentence!=="string"||!r.sentence.length)errors.push(r.entryId+": empty sentence");
  const sentenceKey=r.languageCode+":"+r.sentence;if(sentences.has(sentenceKey))errors.push(r.entryId+": duplicate sentence");sentences.add(sentenceKey);
  if(!validSpan(r.sentence,r.sentenceSpan)||r.sentenceSpan.startUtf16!==0||r.sentenceSpan.endUtf16!==r.sentence.length)errors.push(r.entryId+": sentence span");
  if(!validSpan(r.sentence,r.nounPhraseSpan))errors.push(r.entryId+": noun phrase span");
  if(r.referentialMarkerSpan!==null){
   if(!validSpan(r.sentence,r.referentialMarkerSpan))errors.push(r.entryId+": marker span");
   else if(r.referentialMarkerSpan.startUtf16<r.nounPhraseSpan.startUtf16||r.referentialMarkerSpan.endUtf16>r.nounPhraseSpan.endUtf16)errors.push(r.entryId+": marker outside noun phrase");
  }
  if(!["overt-definiteness-signal","overt-indefiniteness-signal","zero-marking"].includes(r.markerRole))errors.push(r.entryId+": marker role");
  if(r.conceptId==="IDENTIFIABLE_LANTERN"){
   counts.definite++;
   if(r.sampleKind!=="definite-identifiable-noun-phrase"||r.referenceStatus!=="definite-identifiable"||r.discourseStatus!=="referent-presumed-identifiable")errors.push(r.entryId+": definite classification");
   if(r.markerRole==="overt-indefiniteness-signal")errors.push(r.entryId+": wrong definite marker role");
  }else if(r.conceptId==="NEW_LANTERN"){
   counts.indefinite++;
   if(r.sampleKind!=="indefinite-new-noun-phrase"||r.referenceStatus!=="indefinite-new"||r.discourseStatus!=="new-discourse-referent")errors.push(r.entryId+": indefinite classification");
   if(r.markerRole==="overt-definiteness-signal")errors.push(r.entryId+": wrong indefinite marker role");
  }else errors.push(r.entryId+": unknown concept");
  strategies.add(r.markingStrategy);
 }
 for(const [code] of expected){
  const group=pairs.get(code)||[];
  if(group.length!==2||new Set(group.map(x=>x.conceptId)).size!==2)errors.push(code+": expected one definite and one indefinite sample");
  if(group.length===2&&group[0].pairId!==group[1].pairId)errors.push(code+": pair ID mismatch");
 }
 if(ids.size!==60||sentences.size!==60||counts.definite!==30||counts.indefinite!==30)errors.push("totals/uniqueness mismatch");
 return {ok:errors.length===0,errors,summary:{rows:rows.length,languages:pairs.size,definite:counts.definite,indefinite:counts.indefinite,uniqueIds:ids.size,uniqueSentences:sentences.size,strategies:[...strategies].sort()}};
}
const source=await readFile(dataUrl,"utf8");
const rows=source.trimEnd().split(/\r?\n/).map((line,i)=>{try{return JSON.parse(line)}catch(e){throw new Error("Invalid JSONL line "+(i+1)+": "+e.message)}});
const audit=auditDefiniteness(rows);if(!audit.ok)throw new Error(audit.errors.join("\n"));
const bytes=Buffer.from(source,"utf8"),sha=createHash("sha256").update(bytes).digest("hex");
process.stdout.write("PASS own definiteness/reference: "+audit.summary.rows+" rows; "+audit.summary.languages+"/30 languages; definite="+audit.summary.definite+"; indefinite="+audit.summary.indefinite+"; UTF-8="+bytes.length+" bytes; SHA-256="+sha+"\n");
