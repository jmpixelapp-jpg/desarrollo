import {readFile} from "node:fs/promises";
import {createHash} from "node:crypto";
const dataUrl=new URL("../data/own-language-packs/drafts/own-original-lexical-polysemy-open-60-v0.1.0.jsonl",import.meta.url);
const expected=[["en","English",["Latn"],"ltr"],["zh","Chinese Mandarin",["Hani"],"ltr"],["es","Spanish",["Latn"],"ltr"],["fr","French",["Latn"],"ltr"],["de","German",["Latn"],"ltr"],["ru","Russian",["Cyrl"],"ltr"],["ja","Japanese",["Hani","Hira","Kana"],"ltr"],["pt","Portuguese",["Latn"],"ltr"],["it","Italian",["Latn"],"ltr"],["ar","Arabic",["Arab"],"rtl"],["ko","Korean",["Hang","Hani"],"ltr"],["nl","Dutch",["Latn"],"ltr"],["hi","Hindi",["Deva"],"ltr"],["bn","Bengali",["Beng"],"ltr"],["ur","Urdu",["Arab"],"rtl"],["tr","Turkish",["Latn"],"ltr"],["pl","Polish",["Latn"],"ltr"],["sv","Swedish",["Latn"],"ltr"],["fa","Persian",["Arab"],"rtl"],["id","Indonesian",["Latn"],"ltr"],["vi","Vietnamese",["Latn"],"ltr"],["el","Greek",["Grek"],"ltr"],["he","Hebrew",["Hebr"],"rtl"],["uk","Ukrainian",["Cyrl"],"ltr"],["ro","Romanian",["Latn"],"ltr"],["cs","Czech",["Latn"],"ltr"],["th","Thai",["Thai"],"ltr"],["da","Danish",["Latn"],"ltr"],["no","Norwegian",["Latn"],"ltr"],["ta","Tamil",["Taml"],"ltr"]];
const byCode=new Map(expected.map(([code,name,scripts,direction])=>[code,{name,scripts,direction}]));
export function auditOpenPolysemy(rows){
 const errors=[],ids=new Set(),sentences=new Set(),groups=new Map(),senseCounts={"physical-opening":0,"institutional-commencement":0};
 if(rows.length!==60)errors.push("expected 60 rows");
 for(const r of rows){
  const lang=byCode.get(r.languageCode);if(!lang){errors.push("unsupported language "+r.languageCode);continue;}
  if(ids.has(r.entryId))errors.push(r.entryId+": duplicate ID");ids.add(r.entryId);
  const sentenceKey=r.languageCode+":"+r.sentence;if(sentences.has(sentenceKey))errors.push(r.entryId+": duplicate sentence");sentences.add(sentenceKey);
  if(r.languageName!==lang.name||r.languageTag!==r.languageCode||r.variantTag!==r.languageCode)errors.push(r.entryId+": language metadata");
  if(JSON.stringify(r.scriptCodes)!==JSON.stringify(lang.scripts)||r.direction!==lang.direction)errors.push(r.entryId+": script/direction");
  if(r.family!=="lexical-semantics"||r.sampleKind!=="contextual-polysemy"||r.relationType!=="polysemy"||r.conceptId!=="OPENING"||r.schemaVersion!=="0.1.0"||r.batchId!=="OWN-BASE-LEXICAL-POLYSEMY-OPEN-60-2026-12-02")errors.push(r.entryId+": schema/semantic family");
  if(!Object.hasOwn(senseCounts,r.senseId))errors.push(r.entryId+": invalid sense");else senseCounts[r.senseId]++;
  if(r.senseType!==(r.senseId==="physical-opening"?"concrete-barrier-opening":"institutional-event-commencement"))errors.push(r.entryId+": sense type");
  if(r.annotationStatus!=="candidate"||r.packageIntegration!==false||r.offsetUnit!=="utf16")errors.push(r.entryId+": approval status");
  if(r.authorship?.status!=="assistant-authored-original-draft"||r.authorship?.writtenDirectlyInTargetLanguage!==true||r.authorship?.translatedFrom!==null||r.authorship?.externalTextCopied!==false||r.sourcePolicy!=="no-third-party-dataset-used")errors.push(r.entryId+": provenance");
  if(r.review?.nativeSpeakerStatus!=="pending"||r.review?.rightsStatus!=="pending-human-review"||r.review?.privacyStatus!=="pending"||r.review?.goldStatus!=="not-gold"||r.review?.empiricalCorpusStatus!=="not-empirical-corpus")errors.push(r.entryId+": review status");
  if(typeof r.sentence!=="string"||!r.sentence.length)errors.push(r.entryId+": empty sentence");
  if(r.sentenceSpan?.text!==r.sentence||r.sentenceSpan?.startUtf16!==0||r.sentenceSpan?.endUtf16!==r.sentence.length||r.sentence.slice(r.sentenceSpan.startUtf16,r.sentenceSpan.endUtf16)!==r.sentence)errors.push(r.entryId+": sentence span");
  const s=r.surfaceSpan,start=r.sentence.indexOf(r.surfaceForm);
  if(typeof r.surfaceForm!=="string"||!r.surfaceForm||start<0||r.sentence.indexOf(r.surfaceForm,start+r.surfaceForm.length)!==-1||s?.text!==r.surfaceForm||s?.startUtf16!==start||s?.endUtf16!==start+r.surfaceForm.length||r.sentence.slice(s.startUtf16,s.endUtf16)!==r.surfaceForm)errors.push(r.entryId+": surface span");
  if(r.contextEvidence!==(r.senseId==="physical-opening"?"door-or-barrier-object":"meeting-or-session-object"))errors.push(r.entryId+": context evidence");
  const g=groups.get(r.languageCode)||[];g.push(r);groups.set(r.languageCode,g);
 }
 for(const [code,g] of groups)if(g.length!==2||new Set(g.map(x=>x.senseId)).size!==2||new Set(g.map(x=>x.lemma)).size!==1||new Set(g.map(x=>x.polysemyGroupId)).size!==1)errors.push(code+": paired polysemy contexts mismatch");
 for(const [code] of expected)if((groups.get(code)||[]).length!==2)errors.push(code+": expected two contexts");
 if(ids.size!==60||sentences.size!==60||senseCounts["physical-opening"]!==30||senseCounts["institutional-commencement"]!==30)errors.push("totals/uniqueness mismatch");
 return {ok:errors.length===0,errors,summary:{rows:rows.length,languages:groups.size,physicalOpening:senseCounts["physical-opening"],institutionalCommencement:senseCounts["institutional-commencement"],uniqueIds:ids.size}};
}
const source=await readFile(dataUrl,"utf8");
const rows=source.trimEnd().split(/\r?\n/).map((line,i)=>{try{return JSON.parse(line)}catch(e){throw new Error("Invalid JSONL line "+(i+1)+": "+e.message)}});
const audit=auditOpenPolysemy(rows);if(!audit.ok)throw new Error(audit.errors.join("\n"));
const bytes=Buffer.from(source,"utf8"),sha=createHash("sha256").update(bytes).digest("hex");
process.stdout.write("PASS own lexical polysemy (physical/institutional opening): "+audit.summary.rows+" rows; "+audit.summary.languages+"/30 languages; physical="+audit.summary.physicalOpening+"; institutional="+audit.summary.institutionalCommencement+"; UTF-8="+bytes.length+" bytes; SHA-256="+sha+"\n");
