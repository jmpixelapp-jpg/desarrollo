import {readFile} from "node:fs/promises";
import {createHash} from "node:crypto";
const dataUrl=new URL("../data/own-language-packs/drafts/own-original-conditional-relative-clauses-60-v0.1.0.jsonl",import.meta.url);
const expected=[["en","English",["Latn"],"ltr"],["zh","Chinese Mandarin",["Hani"],"ltr"],["es","Spanish",["Latn"],"ltr"],["fr","French",["Latn"],"ltr"],["de","German",["Latn"],"ltr"],["ru","Russian",["Cyrl"],"ltr"],["ja","Japanese",["Hani","Hira","Kana"],"ltr"],["pt","Portuguese",["Latn"],"ltr"],["it","Italian",["Latn"],"ltr"],["ar","Arabic",["Arab"],"rtl"],["ko","Korean",["Hang","Hani"],"ltr"],["nl","Dutch",["Latn"],"ltr"],["hi","Hindi",["Deva"],"ltr"],["bn","Bengali",["Beng"],"ltr"],["ur","Urdu",["Arab"],"rtl"],["tr","Turkish",["Latn"],"ltr"],["pl","Polish",["Latn"],"ltr"],["sv","Swedish",["Latn"],"ltr"],["fa","Persian",["Arab"],"rtl"],["id","Indonesian",["Latn"],"ltr"],["vi","Vietnamese",["Latn"],"ltr"],["el","Greek",["Grek"],"ltr"],["he","Hebrew",["Hebr"],"rtl"],["uk","Ukrainian",["Cyrl"],"ltr"],["ro","Romanian",["Latn"],"ltr"],["cs","Czech",["Latn"],"ltr"],["th","Thai",["Thai"],"ltr"],["da","Danish",["Latn"],"ltr"],["no","Norwegian",["Latn"],"ltr"],["ta","Tamil",["Taml"],"ltr"]];
const byCode=new Map(expected.map(([code,name,scripts,direction])=>[code,{name,scripts,direction}]));
function validSpan(sentence,span){return !!span&&typeof span.text==="string"&&span.text.length>0&&Number.isInteger(span.startUtf16)&&Number.isInteger(span.endUtf16)&&span.endUtf16-span.startUtf16===span.text.length&&sentence.slice(span.startUtf16,span.endUtf16)===span.text;}
export function auditConditionalRelative(rows){
 const errors=[],ids=new Set(),sentences=new Set(),byLanguage=new Map(),counts={OPEN_CONDITIONAL:0,RESTRICTIVE_RELATIVE_CLAUSE:0};
 if(rows.length!==60)errors.push("expected 60 rows");
 for(const r of rows){
  const lang=byCode.get(r.languageCode);if(!lang){errors.push("unsupported language "+r.languageCode);continue;}
  if(ids.has(r.entryId))errors.push(r.entryId+": duplicate ID");ids.add(r.entryId);
  const group=byLanguage.get(r.languageCode)||[];group.push(r);byLanguage.set(r.languageCode,group);
  if(r.languageName!==lang.name||r.languageTag!==r.languageCode||r.variantTag!==r.languageCode)errors.push(r.entryId+": language metadata");
  if(JSON.stringify(r.scriptCodes)!==JSON.stringify(lang.scripts)||r.direction!==lang.direction)errors.push(r.entryId+": script/direction");
  if(r.schemaVersion!=="0.1.0"||r.batchId!=="OWN-BASE-CONDITIONAL-RELATIVE-CLAUSES-60-2026-12-02"||r.family!=="clause-structure")errors.push(r.entryId+": schema/family");
  if(!Object.hasOwn(counts,r.conceptId))errors.push(r.entryId+": invalid concept");else counts[r.conceptId]++;
  if(r.annotationStatus!=="candidate"||r.packageIntegration!==false||r.offsetUnit!=="utf16")errors.push(r.entryId+": approval state");
  if(r.authorship?.status!=="assistant-authored-original-draft"||r.authorship?.writtenDirectlyInTargetLanguage!==true||r.authorship?.translatedFrom!==null||r.authorship?.externalTextCopied!==false||r.sourcePolicy!=="no-third-party-dataset-used")errors.push(r.entryId+": provenance");
  if(r.review?.nativeSpeakerStatus!=="pending"||r.review?.rightsStatus!=="pending-human-review"||r.review?.privacyStatus!=="pending"||r.review?.goldStatus!=="not-gold"||r.review?.empiricalCorpusStatus!=="not-empirical-corpus")errors.push(r.entryId+": review state");
  if(typeof r.sentence!=="string"||!r.sentence.length)errors.push(r.entryId+": empty sentence");
  const sentenceKey=r.languageCode+":"+r.sentence;if(sentences.has(sentenceKey))errors.push(r.entryId+": duplicate sentence");sentences.add(sentenceKey);
  if(r.conceptId==="OPEN_CONDITIONAL"){
   if(r.sampleKind!=="open-conditional-clause"||r.relationType!=="open-conditional")errors.push(r.entryId+": conditional classification");
   const s=r.spans||{};
   for(const key of ["conditionClause","conditionalMarker","consequenceClause"])if(!validSpan(r.sentence,s[key]))errors.push(r.entryId+": invalid "+key+" UTF-16 span");
   if(s.conditionClause&&s.conditionalMarker&&(s.conditionalMarker.startUtf16<s.conditionClause.startUtf16||s.conditionalMarker.endUtf16>s.conditionClause.endUtf16))errors.push(r.entryId+": marker is outside condition clause");
   if(s.conditionClause&&s.consequenceClause&&s.consequenceClause.startUtf16<s.conditionClause.endUtf16)errors.push(r.entryId+": consequence precedes condition end");
   if(!/no se etiqueta como contrafactual/.test(r.interpretationNoteEs||""))errors.push(r.entryId+": missing open-condition limitation");
  }else if(r.conceptId==="RESTRICTIVE_RELATIVE_CLAUSE"){
   if(r.sampleKind!=="restrictive-relative-clause"||r.relationType!=="restrictive-relative-clause")errors.push(r.entryId+": relative classification");
   const s=r.spans||{};
   for(const key of ["relativeClause","antecedent"])if(!validSpan(r.sentence,s[key]))errors.push(r.entryId+": invalid "+key+" UTF-16 span");
   if(s.relativeClause&&s.antecedent){
    const actual=s.relativeClause.startUtf16<s.antecedent.startUtf16?"prenominal":"postnominal";
    if(r.relativeOrder!==actual)errors.push(r.entryId+": relative order mismatch");
    if(s.relativeClause.startUtf16===s.antecedent.startUtf16)errors.push(r.entryId+": clause and antecedent overlap");
   }
  }
 }
 for(const [code] of expected){const group=byLanguage.get(code)||[];if(group.length!==2||new Set(group.map(x=>x.conceptId)).size!==2)errors.push(code+": expected one sample of each clause type");}
 if(ids.size!==60||sentences.size!==60||counts.OPEN_CONDITIONAL!==30||counts.RESTRICTIVE_RELATIVE_CLAUSE!==30)errors.push("totals/uniqueness mismatch");
 return {ok:errors.length===0,errors,summary:{rows:rows.length,languages:byLanguage.size,openConditionals:counts.OPEN_CONDITIONAL,restrictiveRelatives:counts.RESTRICTIVE_RELATIVE_CLAUSE,uniqueIds:ids.size,uniqueSentences:sentences.size}};
}
const source=await readFile(dataUrl,"utf8");
const rows=source.trimEnd().split(/\r?\n/).map((line,i)=>{try{return JSON.parse(line)}catch(e){throw new Error("Invalid JSONL line "+(i+1)+": "+e.message)}});
const audit=auditConditionalRelative(rows);if(!audit.ok)throw new Error(audit.errors.join("\n"));
const bytes=Buffer.from(source,"utf8"),sha=createHash("sha256").update(bytes).digest("hex");
process.stdout.write("PASS own conditional/relative clauses: "+audit.summary.rows+" rows; "+audit.summary.languages+"/30 languages; open-conditionals="+audit.summary.openConditionals+"; restrictive-relatives="+audit.summary.restrictiveRelatives+"; UTF-8="+bytes.length+" bytes; SHA-256="+sha+"\n");
