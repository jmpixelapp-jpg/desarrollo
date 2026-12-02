import { readFile } from "node:fs/promises";
import { createHash } from "node:crypto";
const url=new URL("../data/own-language-packs/drafts/own-original-spatial-temporal-deixis-60-v0.1.0.jsonl",import.meta.url);
const expected=[["en","English",["Latn"],"ltr"],["zh","Chinese Mandarin",["Hani"],"ltr"],["es","Spanish",["Latn"],"ltr"],["fr","French",["Latn"],"ltr"],["de","German",["Latn"],"ltr"],["ru","Russian",["Cyrl"],"ltr"],["ja","Japanese",["Hani","Hira","Kana"],"ltr"],["pt","Portuguese",["Latn"],"ltr"],["it","Italian",["Latn"],"ltr"],["ar","Arabic",["Arab"],"rtl"],["ko","Korean",["Hang","Hani"],"ltr"],["nl","Dutch",["Latn"],"ltr"],["hi","Hindi",["Deva"],"ltr"],["bn","Bengali",["Beng"],"ltr"],["ur","Urdu",["Arab"],"rtl"],["tr","Turkish",["Latn"],"ltr"],["pl","Polish",["Latn"],"ltr"],["sv","Swedish",["Latn"],"ltr"],["fa","Persian",["Arab"],"rtl"],["id","Indonesian",["Latn"],"ltr"],["vi","Vietnamese",["Latn"],"ltr"],["el","Greek",["Grek"],"ltr"],["he","Hebrew",["Hebr"],"rtl"],["uk","Ukrainian",["Cyrl"],"ltr"],["ro","Romanian",["Latn"],"ltr"],["cs","Czech",["Latn"],"ltr"],["th","Thai",["Thai"],"ltr"],["da","Danish",["Latn"],"ltr"],["no","Norwegian",["Latn"],"ltr"],["ta","Tamil",["Taml"],"ltr"]];
const byCode=new Map(expected.map(([code,name,scripts,direction])=>[code,{name,scripts,direction}]));
export function auditDeixisRows(rows){
 const errors=[],ids=new Set(),sentences=new Set(),lc=new Map(),fc={"spatial-deixis":0,"temporal-deixis":0};
 if(rows.length!==60)errors.push("expected 60 rows");
 for(const r of rows){
  const lang=byCode.get(r.languageCode);if(!lang){errors.push("unsupported language "+r.languageCode);continue;}
  if(ids.has(r.entryId))errors.push(r.entryId+": duplicate id");ids.add(r.entryId);
  if(sentences.has(r.sentence))errors.push(r.entryId+": duplicate sentence");sentences.add(r.sentence);
  lc.set(r.languageCode,(lc.get(r.languageCode)||0)+1);
  if(r.languageName!==lang.name||r.languageTag!==r.languageCode||r.variantTag!==r.languageCode)errors.push(r.entryId+": language metadata");
  if(JSON.stringify(r.scriptCodes)!==JSON.stringify(lang.scripts)||r.direction!==lang.direction)errors.push(r.entryId+": script/direction");
  if(!Object.hasOwn(fc,r.family))errors.push(r.entryId+": family");else fc[r.family]++;
  if(r.annotationStatus!=="candidate"||r.packageIntegration!==false||r.offsetUnit!=="utf16")errors.push(r.entryId+": approval status");
  if(r.authorship?.status!=="assistant-authored-original-draft"||r.authorship?.writtenDirectlyInTargetLanguage!==true||r.authorship?.translatedFrom!==null||r.authorship?.externalTextCopied!==false||r.sourcePolicy!=="no-third-party-dataset-used")errors.push(r.entryId+": provenance");
  if(r.review?.nativeSpeakerStatus!=="pending"||r.review?.rightsStatus!=="pending-human-review"||r.review?.privacyStatus!=="pending"||r.review?.goldStatus!=="not-gold"||r.review?.empiricalCorpusStatus!=="not-empirical-corpus")errors.push(r.entryId+": review status");
  if(typeof r.sentence!=="string"||!r.sentence.length){errors.push(r.entryId+": empty sentence");continue;}
  if(r.sentenceSpan?.text!==r.sentence||r.sentenceSpan?.startUtf16!==0||r.sentenceSpan?.endUtf16!==r.sentence.length)errors.push(r.entryId+": sentence span");
  if(!Array.isArray(r.deicticMarkers)||!Array.isArray(r.deicticMarkerSpans)||!r.deicticMarkers.length||r.deicticMarkers.length!==r.deicticMarkerSpans.length){errors.push(r.entryId+": marker arrays");continue;}
  for(let i=0;i<r.deicticMarkers.length;i++){
   const m=r.deicticMarkers[i],s=r.deicticMarkerSpans[i],start=r.sentence.indexOf(m);
   if(typeof m!=="string"||!m||start<0||r.sentence.indexOf(m,start+m.length)!==-1)errors.push(r.entryId+": missing/repeated marker");
   if(s?.text!==m||s?.startUtf16!==start||s?.endUtf16!==start+m.length||r.sentence.slice(s.startUtf16,s.endUtf16)!==m)errors.push(r.entryId+": marker offset mismatch");
  }
  if(r.deicticCenter!==(r.family==="spatial-deixis"?"speaker-location":"moment-of-utterance"))errors.push(r.entryId+": deictic center");
 }
 for(const [code] of expected)if(lc.get(code)!==2)errors.push(code+": expected two rows");
 if(fc["spatial-deixis"]!==30||fc["temporal-deixis"]!==30)errors.push("expected 30 records per family");
 if(ids.size!==60||sentences.size!==60)errors.push("IDs/sentences not unique");
 return {ok:!errors.length,errors,summary:{rows:rows.length,languages:lc.size,spatial:fc["spatial-deixis"],temporal:fc["temporal-deixis"],uniqueIds:ids.size,uniqueSentences:sentences.size}};
}
const source=await readFile(url,"utf8");
const rows=source.trimEnd().split(/\r?\n/).map((line,i)=>{try{return JSON.parse(line)}catch(e){throw new Error("Invalid JSONL line "+(i+1)+": "+e.message)}});
const a=auditDeixisRows(rows);if(!a.ok)throw new Error(a.errors.join("\n"));
const bytes=Buffer.from(source,"utf8"),sha=createHash("sha256").update(bytes).digest("hex");
process.stdout.write("PASS own spatial/temporal deixis: "+a.summary.rows+" rows; "+a.summary.languages+"/30 languages; spatial="+a.summary.spatial+"; temporal="+a.summary.temporal+"; UTF-8="+bytes.length+" bytes; SHA-256="+sha+"\n");
