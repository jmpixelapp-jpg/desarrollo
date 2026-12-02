import { readFile } from "node:fs/promises";
import { createHash } from "node:crypto";
const dataUrl=new URL("../data/own-language-packs/drafts/own-original-lexical-hyponymy-cohyponymy-60-v0.1.0.jsonl",import.meta.url);
const expected=[["en","English",["Latn"],"ltr"],["zh","Chinese Mandarin",["Hani"],"ltr"],["es","Spanish",["Latn"],"ltr"],["fr","French",["Latn"],"ltr"],["de","German",["Latn"],"ltr"],["ru","Russian",["Cyrl"],"ltr"],["ja","Japanese",["Hani","Hira","Kana"],"ltr"],["pt","Portuguese",["Latn"],"ltr"],["it","Italian",["Latn"],"ltr"],["ar","Arabic",["Arab"],"rtl"],["ko","Korean",["Hang","Hani"],"ltr"],["nl","Dutch",["Latn"],"ltr"],["hi","Hindi",["Deva"],"ltr"],["bn","Bengali",["Beng"],"ltr"],["ur","Urdu",["Arab"],"rtl"],["tr","Turkish",["Latn"],"ltr"],["pl","Polish",["Latn"],"ltr"],["sv","Swedish",["Latn"],"ltr"],["fa","Persian",["Arab"],"rtl"],["id","Indonesian",["Latn"],"ltr"],["vi","Vietnamese",["Latn"],"ltr"],["el","Greek",["Grek"],"ltr"],["he","Hebrew",["Hebr"],"rtl"],["uk","Ukrainian",["Cyrl"],"ltr"],["ro","Romanian",["Latn"],"ltr"],["cs","Czech",["Latn"],"ltr"],["th","Thai",["Thai"],"ltr"],["da","Danish",["Latn"],"ltr"],["no","Norwegian",["Latn"],"ltr"],["ta","Tamil",["Taml"],"ltr"]];
const byCode=new Map(expected.map(([code,name,scripts,direction])=>[code,{name,scripts,direction}]));
export function auditLexicalTaxonomy(rows){
 const errors=[],ids=new Set(),sentences=new Set(),counts=new Map(),relations={hyponymy:0,"co-hyponymy":0};
 if(rows.length!==60)errors.push("expected 60 rows");
 for(const r of rows){
  const lang=byCode.get(r.languageCode);if(!lang){errors.push("unsupported language "+r.languageCode);continue;}
  if(ids.has(r.entryId))errors.push(r.entryId+": duplicate ID");ids.add(r.entryId);
  const sentenceKey=r.languageCode+":"+r.sentence;if(sentences.has(sentenceKey))errors.push(r.entryId+": duplicate sentence");sentences.add(sentenceKey);
  counts.set(r.languageCode,(counts.get(r.languageCode)||0)+1);
  if(r.languageName!==lang.name||r.languageTag!==r.languageCode||r.variantTag!==r.languageCode)errors.push(r.entryId+": language metadata");
  if(JSON.stringify(r.scriptCodes)!==JSON.stringify(lang.scripts)||r.direction!==lang.direction)errors.push(r.entryId+": script/direction");
  if(!Object.hasOwn(relations,r.relationType))errors.push(r.entryId+": invalid relation type");else relations[r.relationType]++;
  if(r.family!=="lexical-semantics"||r.schemaVersion!=="0.1.0"||r.batchId!=="OWN-BASE-LEXICAL-HYPONYMY-COHYPONYMY-60-2026-12-02")errors.push(r.entryId+": schema/family/batch");
  const isHyper=r.relationType==="hyponymy";
  if(r.sampleKind!==(isHyper?"hypernym-hyponym-example":"co-hyponym-pair"))errors.push(r.entryId+": sample kind");
  if(r.annotationStatus!=="candidate"||r.packageIntegration!==false||r.offsetUnit!=="utf16")errors.push(r.entryId+": approval status");
  if(r.authorship?.status!=="assistant-authored-original-draft"||r.authorship?.writtenDirectlyInTargetLanguage!==true||r.authorship?.translatedFrom!==null||r.authorship?.externalTextCopied!==false||r.sourcePolicy!=="no-third-party-dataset-used")errors.push(r.entryId+": provenance");
  if(r.review?.nativeSpeakerStatus!=="pending"||r.review?.rightsStatus!=="pending-human-review"||r.review?.privacyStatus!=="pending"||r.review?.goldStatus!=="not-gold"||r.review?.empiricalCorpusStatus!=="not-empirical-corpus")errors.push(r.entryId+": review status");
  if(typeof r.sentence!=="string"||!r.sentence.length){errors.push(r.entryId+": empty sentence");continue;}
  if(r.sentenceSpan?.text!==r.sentence||r.sentenceSpan?.startUtf16!==0||r.sentenceSpan?.endUtf16!==r.sentence.length||r.sentence.slice(r.sentenceSpan.startUtf16,r.sentenceSpan.endUtf16)!==r.sentence)errors.push(r.entryId+": sentence span");
  if(!Array.isArray(r.relationExpressions)||r.relationExpressions.length!==2||!Array.isArray(r.expressionSpans)||r.expressionSpans.length!==2||!Array.isArray(r.expressionRoles)||r.expressionRoles.length!==2){errors.push(r.entryId+": expected two expressions/roles/spans");continue;}
  for(let i=0;i<2;i++){
   const e=r.relationExpressions[i],s=r.expressionSpans[i],start=r.sentence.indexOf(e);
   if(typeof e!=="string"||!e||start<0||r.sentence.indexOf(e,start+e.length)!==-1)errors.push(r.entryId+": expression missing/repeated");
   if(s?.text!==e||s?.startUtf16!==start||s?.endUtf16!==start+e.length||r.sentence.slice(s.startUtf16,s.endUtf16)!==e)errors.push(r.entryId+": expression offset mismatch");
  }
  if(isHyper&&(r.expressionRoles.join("|")!=="hypernym|hyponym"||r.conceptPair?.join("|")!=="fruit-category|pear"||r.sharedHypernym!==null))errors.push(r.entryId+": hypernym/hyponym semantics");
  if(!isHyper&&(r.expressionRoles.join("|")!=="co-hyponym-a|co-hyponym-b"||r.conceptPair?.join("|")!=="pear|apple"||r.sharedHypernym!=="fruit-category"))errors.push(r.entryId+": co-hyponym semantics");
 }
 for(const [code] of expected)if(counts.get(code)!==2)errors.push(code+": expected two rows");
 if(relations.hyponymy!==30||relations["co-hyponymy"]!==30||ids.size!==60||sentences.size!==60)errors.push("relation/ID totals mismatch");
 return {ok:errors.length===0,errors,summary:{rows:rows.length,languages:counts.size,hyponymy:relations.hyponymy,coHyponymy:relations["co-hyponymy"],uniqueIds:ids.size}};
}
const source=await readFile(dataUrl,"utf8");
const rows=source.trimEnd().split(/\r?\n/).map((line,i)=>{try{return JSON.parse(line)}catch(e){throw new Error("Invalid JSONL line "+(i+1)+": "+e.message)}});
const audit=auditLexicalTaxonomy(rows);if(!audit.ok)throw new Error(audit.errors.join("\n"));
const bytes=Buffer.from(source,"utf8"),sha=createHash("sha256").update(bytes).digest("hex");
process.stdout.write("PASS own lexical hyponymy/co-hyponymy: "+audit.summary.rows+" rows; "+audit.summary.languages+"/30 languages; hyponymy="+audit.summary.hyponymy+"; co-hyponymy="+audit.summary.coHyponymy+"; UTF-8="+bytes.length+" bytes; SHA-256="+sha+"\n");
