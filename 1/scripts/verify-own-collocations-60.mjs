import {readFile} from "node:fs/promises";
import {createHash} from "node:crypto";
const dataUrl=new URL("../data/own-language-packs/drafts/own-original-collocations-60-v0.1.0.jsonl",import.meta.url);
const expected=[["en","English",["Latn"],"ltr"],["zh","Chinese Mandarin",["Hani"],"ltr"],["es","Spanish",["Latn"],"ltr"],["fr","French",["Latn"],"ltr"],["de","German",["Latn"],"ltr"],["ru","Russian",["Cyrl"],"ltr"],["ja","Japanese",["Hani","Hira","Kana"],"ltr"],["pt","Portuguese",["Latn"],"ltr"],["it","Italian",["Latn"],"ltr"],["ar","Arabic",["Arab"],"rtl"],["ko","Korean",["Hang","Hani"],"ltr"],["nl","Dutch",["Latn"],"ltr"],["hi","Hindi",["Deva"],"ltr"],["bn","Bengali",["Beng"],"ltr"],["ur","Urdu",["Arab"],"rtl"],["tr","Turkish",["Latn"],"ltr"],["pl","Polish",["Latn"],"ltr"],["sv","Swedish",["Latn"],"ltr"],["fa","Persian",["Arab"],"rtl"],["id","Indonesian",["Latn"],"ltr"],["vi","Vietnamese",["Latn"],"ltr"],["el","Greek",["Grek"],"ltr"],["he","Hebrew",["Hebr"],"rtl"],["uk","Ukrainian",["Cyrl"],"ltr"],["ro","Romanian",["Latn"],"ltr"],["cs","Czech",["Latn"],"ltr"],["th","Thai",["Thai"],"ltr"],["da","Danish",["Latn"],"ltr"],["no","Norwegian",["Latn"],"ltr"],["ta","Tamil",["Taml"],"ltr"]];
const catalogue=new Map(expected.map(([code,name,scripts,direction])=>[code,{name,scripts,direction}]));
function validSpan(sentence,span){return !!span&&typeof span.text==="string"&&span.text.length>0&&Number.isInteger(span.startUtf16)&&Number.isInteger(span.endUtf16)&&span.endUtf16-span.startUtf16===span.text.length&&sentence.slice(span.startUtf16,span.endUtf16)===span.text;}
export function auditCollocations(rows){
 const errors=[],ids=new Set(),sentences=new Set(),perLanguage=new Map(),counts={verb:0,adjective:0};
 if(rows.length!==60)errors.push("expected 60 rows");
 for(const r of rows){
  const lang=catalogue.get(r.languageCode);if(!lang){errors.push("unsupported language "+r.languageCode);continue;}
  if(ids.has(r.entryId))errors.push(r.entryId+": duplicate ID");ids.add(r.entryId);
  const group=perLanguage.get(r.languageCode)||[];group.push(r);perLanguage.set(r.languageCode,group);
  if(r.languageName!==lang.name||r.languageTag!==r.languageCode||r.variantTag!==r.languageCode)errors.push(r.entryId+": language metadata");
  if(JSON.stringify(r.scriptCodes)!==JSON.stringify(lang.scripts)||r.direction!==lang.direction)errors.push(r.entryId+": script/direction");
  if(r.schemaVersion!=="0.1.0"||r.batchId!=="OWN-BASE-COLLOCATIONS-60-2026-12-02"||r.family!=="lexical-phraseology")errors.push(r.entryId+": schema/family");
  const isVerb=r.conceptId==="MAP_FOLDING_COLLOCATION";
  const isAdjective=r.conceptId==="DENSE_FOG_COLLOCATION";
  if(!isVerb&&!isAdjective)errors.push(r.entryId+": unknown concept");
  if(isVerb)counts.verb++;if(isAdjective)counts.adjective++;
  if(r.annotationStatus!=="candidate"||r.packageIntegration!==false||r.offsetUnit!=="utf16")errors.push(r.entryId+": approval status");
  if(r.authorship?.status!=="assistant-authored-original-draft"||r.authorship?.writtenDirectlyInTargetLanguage!==true||r.authorship?.translatedFrom!==null||r.authorship?.externalTextCopied!==false||r.sourcePolicy!=="no-third-party-dataset-used")errors.push(r.entryId+": provenance");
  if(r.review?.nativeSpeakerStatus!=="pending"||r.review?.rightsStatus!=="pending-human-review"||r.review?.privacyStatus!=="pending"||r.review?.goldStatus!=="not-gold"||r.review?.empiricalCorpusStatus!=="not-empirical-corpus")errors.push(r.entryId+": review state");
  if(typeof r.sentence!=="string"||!r.sentence.length)errors.push(r.entryId+": empty sentence");
  const key=r.languageCode+":"+r.sentence;if(sentences.has(key))errors.push(r.entryId+": duplicate sentence");sentences.add(key);
  if(!validSpan(r.sentence,r.sentenceSpan)||r.sentenceSpan.startUtf16!==0||r.sentenceSpan.endUtf16!==r.sentence.length)errors.push(r.entryId+": sentence span");
  const expectedRoles=isVerb?["verb","object"]:["adjective","noun"];
  if(r.collocationParts?.length!==2||JSON.stringify(r.collocationParts.map(x=>x.role).sort())!==JSON.stringify(expectedRoles.slice().sort()))errors.push(r.entryId+": collocation parts");
  for(const p of r.collocationParts||[])if(!validSpan(r.sentence,p))errors.push(r.entryId+": invalid "+p.role+" span");
  if(r.collocationParts?.length===2&&r.collocationParts[0].startUtf16>r.collocationParts[1].startUtf16)errors.push(r.entryId+": parts are not in surface order");
  const rolesByPosition=(r.collocationParts||[]).slice().sort((a,b)=>a.startUtf16-b.startUtf16).map(x=>x.role).join("-");
  if(r.partOrder!==rolesByPosition)errors.push(r.entryId+": part order mismatch");
  if(isVerb&&(r.sampleKind!=="verb-object-collocation"||r.relationType!=="verb-object-collocation"))errors.push(r.entryId+": verb-object classification");
  if(isAdjective&&(r.sampleKind!=="adjective-noun-collocation"||r.relationType!=="adjective-noun-collocation"))errors.push(r.entryId+": adjective-noun classification");
 }
 for(const [code] of expected){const group=perLanguage.get(code)||[];if(group.length!==2||new Set(group.map(x=>x.conceptId)).size!==2)errors.push(code+": expected one of each collocation type");}
 if(ids.size!==60||sentences.size!==60||counts.verb!==30||counts.adjective!==30)errors.push("totals/uniqueness mismatch");
 return {ok:errors.length===0,errors,summary:{rows:rows.length,languages:perLanguage.size,verbObject:counts.verb,adjectiveNoun:counts.adjective,uniqueIds:ids.size,uniqueSentences:sentences.size}};
}
const source=await readFile(dataUrl,"utf8");
const rows=source.trimEnd().split(/\r?\n/).map((line,i)=>{try{return JSON.parse(line)}catch(e){throw new Error("Invalid JSONL line "+(i+1)+": "+e.message)}});
const audit=auditCollocations(rows);if(!audit.ok)throw new Error(audit.errors.join("\n"));
const bytes=Buffer.from(source,"utf8"),sha=createHash("sha256").update(bytes).digest("hex");
process.stdout.write("PASS own collocations: "+audit.summary.rows+" rows; "+audit.summary.languages+"/30 languages; verb-object="+audit.summary.verbObject+"; adjective-noun="+audit.summary.adjectiveNoun+"; UTF-8="+bytes.length+" bytes; SHA-256="+sha+"\n");
