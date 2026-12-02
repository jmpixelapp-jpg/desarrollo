import {readFile} from "node:fs/promises";
import {createHash} from "node:crypto";
const dataUrl=new URL("../data/own-language-packs/drafts/own-original-lexical-near-synonymy-60-v0.1.0.jsonl",import.meta.url);
const expected=[["en","English",["Latn"],"ltr"],["zh","Chinese Mandarin",["Hani"],"ltr"],["es","Spanish",["Latn"],"ltr"],["fr","French",["Latn"],"ltr"],["de","German",["Latn"],"ltr"],["ru","Russian",["Cyrl"],"ltr"],["ja","Japanese",["Hani","Hira","Kana"],"ltr"],["pt","Portuguese",["Latn"],"ltr"],["it","Italian",["Latn"],"ltr"],["ar","Arabic",["Arab"],"rtl"],["ko","Korean",["Hang","Hani"],"ltr"],["nl","Dutch",["Latn"],"ltr"],["hi","Hindi",["Deva"],"ltr"],["bn","Bengali",["Beng"],"ltr"],["ur","Urdu",["Arab"],"rtl"],["tr","Turkish",["Latn"],"ltr"],["pl","Polish",["Latn"],"ltr"],["sv","Swedish",["Latn"],"ltr"],["fa","Persian",["Arab"],"rtl"],["id","Indonesian",["Latn"],"ltr"],["vi","Vietnamese",["Latn"],"ltr"],["el","Greek",["Grek"],"ltr"],["he","Hebrew",["Hebr"],"rtl"],["uk","Ukrainian",["Cyrl"],"ltr"],["ro","Romanian",["Latn"],"ltr"],["cs","Czech",["Latn"],"ltr"],["th","Thai",["Thai"],"ltr"],["da","Danish",["Latn"],"ltr"],["no","Norwegian",["Latn"],"ltr"],["ta","Tamil",["Taml"],"ltr"]];
const byCode=new Map(expected.map(([code,name,scripts,direction])=>[code,{name,scripts,direction}]));
export function auditNearSynonymy(rows){
 const errors=[],ids=new Set(),sentences=new Set(),byLanguage=new Map(),counts={JOURNEY_COMMENCEMENT:0,TASK_COMPLETION:0};
 if(rows.length!==60)errors.push("expected 60 rows");
 for(const r of rows){
  const lang=byCode.get(r.languageCode);if(!lang){errors.push("unsupported language "+r.languageCode);continue;}
  if(ids.has(r.entryId))errors.push(r.entryId+": duplicate ID");ids.add(r.entryId);
  const g=byLanguage.get(r.languageCode)||[];g.push(r);byLanguage.set(r.languageCode,g);
  if(r.languageName!==lang.name||r.languageTag!==r.languageCode||r.variantTag!==r.languageCode)errors.push(r.entryId+": language metadata");
  if(JSON.stringify(r.scriptCodes)!==JSON.stringify(lang.scripts)||r.direction!==lang.direction)errors.push(r.entryId+": script/direction");
  if(r.schemaVersion!=="0.1.0"||r.batchId!=="OWN-BASE-LEXICAL-NEAR-SYNONYMY-60-2026-12-02"||r.family!=="lexical-semantics"||r.sampleKind!=="contextual-near-synonym-pair"||r.relationType!=="contextual-near-synonymy")errors.push(r.entryId+": schema/family/relation");
  if(!Object.hasOwn(counts,r.conceptId))errors.push(r.entryId+": invalid frame");else counts[r.conceptId]++;
  if(r.annotationStatus!=="candidate"||r.packageIntegration!==false||r.offsetUnit!=="utf16")errors.push(r.entryId+": approval status");
  if(r.authorship?.status!=="assistant-authored-original-draft"||r.authorship?.writtenDirectlyInTargetLanguage!==true||r.authorship?.translatedFrom!==null||r.authorship?.externalTextCopied!==false||r.sourcePolicy!=="no-third-party-dataset-used")errors.push(r.entryId+": provenance");
  if(r.review?.nativeSpeakerStatus!=="pending"||r.review?.rightsStatus!=="pending-human-review"||r.review?.privacyStatus!=="pending"||r.review?.goldStatus!=="not-gold"||r.review?.empiricalCorpusStatus!=="not-empirical-corpus")errors.push(r.entryId+": review status");
  if(!Array.isArray(r.pairExpressions)||r.pairExpressions.length!==2||!Array.isArray(r.exampleVariants)||r.exampleVariants.length!==2||r.expressionRoles?.join("|")!=="near-synonym-a|near-synonym-b")errors.push(r.entryId+": pair structure");
  if(r.pairExpressions?.[0]!==r.exampleVariants?.[0]?.surfaceForm||r.pairExpressions?.[1]!==r.exampleVariants?.[1]?.surfaceForm)errors.push(r.entryId+": example/form linkage");
  for(const ex of r.exampleVariants||[]){
   if(!ex.sentence||!ex.surfaceForm){errors.push(r.entryId+": empty example");continue;}
   const key=r.languageCode+":"+ex.sentence;if(sentences.has(key))errors.push(r.entryId+": duplicate sentence");sentences.add(key);
   if(ex.sentenceSpan?.text!==ex.sentence||ex.sentenceSpan?.startUtf16!==0||ex.sentenceSpan?.endUtf16!==ex.sentence.length||ex.sentence.slice(ex.sentenceSpan.startUtf16,ex.sentenceSpan.endUtf16)!==ex.sentence)errors.push(r.entryId+": sentence offset");
   const start=ex.sentence.indexOf(ex.surfaceForm);
   if(start<0||ex.sentence.indexOf(ex.surfaceForm,start+ex.surfaceForm.length)!==-1||ex.surfaceSpan?.text!==ex.surfaceForm||ex.surfaceSpan?.startUtf16!==start||ex.surfaceSpan?.endUtf16!==start+ex.surfaceForm.length||ex.sentence.slice(ex.surfaceSpan.startUtf16,ex.surfaceSpan.endUtf16)!==ex.surfaceForm)errors.push(r.entryId+": surface offset");
  }
 }
 for(const [code] of expected){const g=byLanguage.get(code)||[];if(g.length!==2||new Set(g.map(x=>x.conceptId)).size!==2)errors.push(code+": expected one pair per concept");}
 if(ids.size!==60||sentences.size!==120||counts.JOURNEY_COMMENCEMENT!==30||counts.TASK_COMPLETION!==30)errors.push("totals/uniqueness mismatch");
 return {ok:errors.length===0,errors,summary:{rows:rows.length,languages:byLanguage.size,journey:counts.JOURNEY_COMMENCEMENT,completion:counts.TASK_COMPLETION,uniqueIds:ids.size,sentences:sentences.size}};
}
const source=await readFile(dataUrl,"utf8");
const rows=source.trimEnd().split(/\r?\n/).map((line,i)=>{try{return JSON.parse(line)}catch(e){throw new Error("Invalid JSONL line "+(i+1)+": "+e.message)}});
const audit=auditNearSynonymy(rows);if(!audit.ok)throw new Error(audit.errors.join("\n"));
const bytes=Buffer.from(source,"utf8"),sha=createHash("sha256").update(bytes).digest("hex");
process.stdout.write("PASS own contextual near-synonymy: "+audit.summary.rows+" rows; "+audit.summary.languages+"/30 languages; journey="+audit.summary.journey+"; task-completion="+audit.summary.completion+"; example-sentences="+audit.summary.sentences+"; UTF-8="+bytes.length+" bytes; SHA-256="+sha+"\n");
