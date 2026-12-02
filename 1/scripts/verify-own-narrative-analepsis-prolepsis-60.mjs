import { readFile } from "node:fs/promises";
import { createHash } from "node:crypto";
const dataUrl=new URL("../data/own-language-packs/drafts/own-original-narrative-analepsis-prolepsis-60-v0.1.0.jsonl",import.meta.url);
const expected=[["en","English",["Latn"],"ltr"],["zh","Chinese Mandarin",["Hani"],"ltr"],["es","Spanish",["Latn"],"ltr"],["fr","French",["Latn"],"ltr"],["de","German",["Latn"],"ltr"],["ru","Russian",["Cyrl"],"ltr"],["ja","Japanese",["Hani","Hira","Kana"],"ltr"],["pt","Portuguese",["Latn"],"ltr"],["it","Italian",["Latn"],"ltr"],["ar","Arabic",["Arab"],"rtl"],["ko","Korean",["Hang","Hani"],"ltr"],["nl","Dutch",["Latn"],"ltr"],["hi","Hindi",["Deva"],"ltr"],["bn","Bengali",["Beng"],"ltr"],["ur","Urdu",["Arab"],"rtl"],["tr","Turkish",["Latn"],"ltr"],["pl","Polish",["Latn"],"ltr"],["sv","Swedish",["Latn"],"ltr"],["fa","Persian",["Arab"],"rtl"],["id","Indonesian",["Latn"],"ltr"],["vi","Vietnamese",["Latn"],"ltr"],["el","Greek",["Grek"],"ltr"],["he","Hebrew",["Hebr"],"rtl"],["uk","Ukrainian",["Cyrl"],"ltr"],["ro","Romanian",["Latn"],"ltr"],["cs","Czech",["Latn"],"ltr"],["th","Thai",["Thai"],"ltr"],["da","Danish",["Latn"],"ltr"],["no","Norwegian",["Latn"],"ltr"],["ta","Tamil",["Taml"],"ltr"]];
const byCode=new Map(expected.map(([code,name,scripts,direction])=>[code,{name,scripts,direction}]));
export function auditNarrativeTemporality(rows){
 const errors=[],ids=new Set(),counts=new Map(),families={analepsis:0,prolepsis:0};
 if(rows.length!==60)errors.push("expected 60 rows");
 for(const r of rows){
  const lang=byCode.get(r.languageCode);if(!lang){errors.push("unsupported language "+r.languageCode);continue;}
  if(ids.has(r.entryId))errors.push(r.entryId+": duplicate ID");ids.add(r.entryId);
  counts.set(r.languageCode,(counts.get(r.languageCode)||0)+1);
  if(r.languageName!==lang.name||r.languageTag!==r.languageCode||r.variantTag!==r.languageCode)errors.push(r.entryId+": language metadata");
  if(JSON.stringify(r.scriptCodes)!==JSON.stringify(lang.scripts)||r.direction!==lang.direction)errors.push(r.entryId+": script/direction");
  const kind=r.temporalRelation==="embedded-event-before-current-scene"?"analepsis":r.temporalRelation==="anticipated-event-after-current-scene"?"prolepsis":null;
  if(!kind)errors.push(r.entryId+": temporal relation");else families[kind]++;
  if(r.family!=="narrative-temporality"||r.schemaVersion!=="0.1.0"||r.batchId!=="OWN-BASE-NARRATIVE-ANALEPSIS-PROLEPSIS-60-2026-12-02")errors.push(r.entryId+": family/schema/batch");
  if(r.sampleKind!==(kind==="analepsis"?"analepsis-flashback":"prolepsis-explicit-anticipation"))errors.push(r.entryId+": sample kind");
  if(r.annotationStatus!=="candidate"||r.packageIntegration!==false||r.offsetUnit!=="utf16")errors.push(r.entryId+": approval status");
  if(r.authorship?.status!=="assistant-authored-original-draft"||r.authorship?.writtenDirectlyInTargetLanguage!==true||r.authorship?.translatedFrom!==null||r.authorship?.externalTextCopied!==false||r.sourcePolicy!=="no-third-party-dataset-used")errors.push(r.entryId+": provenance");
  if(r.review?.nativeSpeakerStatus!=="pending"||r.review?.rightsStatus!=="pending-human-review"||r.review?.privacyStatus!=="pending"||r.review?.goldStatus!=="not-gold"||r.review?.empiricalCorpusStatus!=="not-empirical-corpus")errors.push(r.entryId+": review state");
  if(typeof r.text!=="string"||!r.text.length){errors.push(r.entryId+": empty text");continue;}
  if(r.textSpan?.text!==r.text||r.textSpan?.startUtf16!==0||r.textSpan?.endUtf16!==r.text.length||r.text.slice(r.textSpan.startUtf16,r.textSpan.endUtf16)!==r.text)errors.push(r.entryId+": whole-text span");
  const spans=[r.temporalCue,r.embeddedEvent,...(r.frameReturn?[r.frameReturn]:[])];
  for(const s of spans){const start=r.text.indexOf(s.text);if(typeof s.text!=="string"||!s.text||start<0||r.text.indexOf(s.text,start+s.text.length)!==-1||s.startUtf16!==start||s.endUtf16!==start+s.text.length||r.text.slice(s.startUtf16,s.endUtf16)!==s.text)errors.push(r.entryId+": annotation span mismatch");}
  if(kind==="analepsis"&&!r.frameReturn)errors.push(r.entryId+": missing frame return");
  if(kind==="prolepsis"&&r.frameReturn!==null)errors.push(r.entryId+": unexpected frame return");
 }
 for(const [code] of expected)if(counts.get(code)!==2)errors.push(code+": expected two samples");
 if(families.analepsis!==30||families.prolepsis!==30||ids.size!==60)errors.push("family/ID totals mismatch");
 return {ok:errors.length===0,errors,summary:{rows:rows.length,languages:counts.size,analepsis:families.analepsis,prolepsis:families.prolepsis,uniqueIds:ids.size}};
}
const source=await readFile(dataUrl,"utf8");
const rows=source.trimEnd().split(/\r?\n/).map((line,i)=>{try{return JSON.parse(line)}catch(e){throw new Error("Invalid JSONL line "+(i+1)+": "+e.message)}});
const audit=auditNarrativeTemporality(rows);if(!audit.ok)throw new Error(audit.errors.join("\n"));
const bytes=Buffer.from(source,"utf8"),sha=createHash("sha256").update(bytes).digest("hex");
process.stdout.write("PASS own narrative analepsis/prolepsis: "+audit.summary.rows+" rows; "+audit.summary.languages+"/30 languages; analepsis="+audit.summary.analepsis+"; prolepsis="+audit.summary.prolepsis+"; UTF-8="+bytes.length+" bytes; SHA-256="+sha+"\n");
