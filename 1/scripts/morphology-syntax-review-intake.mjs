#!/usr/bin/env node
/** Revisión auditable de los borradores propios de morfología/sintaxis. No modifica fuentes ni integra datos. */
import {createHash} from "node:crypto";
import {lstat,mkdir,readFile,realpath,rm,writeFile} from "node:fs/promises";
import {dirname,isAbsolute,relative,resolve,sep} from "node:path";
import {fileURLToPath,pathToFileURL} from "node:url";
const ROOT=resolve(dirname(fileURLToPath(import.meta.url)),"..");
const DATA=resolve(ROOT,"data/own-language-packs");
const BASE=resolve(DATA,"drafts/own-original-morphology-syntax-120-v0.1.0.jsonl");
const REGIONAL=resolve(DATA,"drafts/own-regional-morphology-syntax-134-v0.1.0.jsonl");
const OUT=resolve(DATA,"reviews/morphology-syntax-review-kit-v0.1.0");
const LANGS=["en","zh","es","fr","de","ru","ja","pt","it","ar","ko","nl","hi","bn","ur","tr","pl","sv","fa","id","vi","el","he","uk","ro","cs","th","da","no","ta"];
const ID_KEYS=["reviewItemId","sourceFileId","sourceFileSha256","sourceEntrySha256","entryId","batchId","languageCode","languageTag","variantTag","family"];
const NATIVE_KEYS=new Set(["recordType","schemaVersion",...ID_KEYS,"reviewerReference","competenceEvidenceReference","reviewEvidenceReference","reviewedAt","independenceDeclaration","decision","suggestedCorrection","reason"]);
const REGIONAL_KEYS=new Set(["recordType","schemaVersion",...ID_KEYS,"reviewerReference","competenceEvidenceReference","regionalExpertiseEvidenceReference","reviewEvidenceReference","reviewedAt","independenceDeclaration","decision","suggestedCorrection","reason"]);
const RIGHTS_KEYS=new Set(["recordType","schemaVersion",...ID_KEYS,"reviewerReference","authorityEvidenceReference","rightsEvidenceReference","reviewedAt","independenceDeclaration","decision","reason"]);
const REF=/^[A-Za-z0-9][A-Za-z0-9._:/-]{1,255}$/u;
const sha=s=>createHash("sha256").update(s,"utf8").digest("hex");
const fail=s=>{throw new Error(s);};
const validRef=v=>typeof v==="string"&&REF.test(v)&&!/^(?:pending|todo|placeholder|example):/iu.test(v);
const validText=(v,max=4000)=>typeof v==="string"&&v.length>0&&v.length<=max&&v.trim()===v&&!/[\u0000-\u001f\u007f]/u.test(v);
const validUtc=v=>typeof v==="string"&&/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}\.\d{3}Z$/u.test(v)&&Number.isFinite(Date.parse(v))&&new Date(Date.parse(v)).toISOString()===v;
const inside=(root,path)=>{const r=relative(root,path);return r===""||(r!==".."&&!r.startsWith(".."+sep)&&!isAbsolute(r));};
function parseJsonl(text,label){
 if(typeof text!=="string"||!text.length||!text.endsWith("\n"))fail(label+" debe terminar en LF y no estar vacío.");
 return text.slice(0,-1).split("\n").map((line,i)=>{if(!line)fail(label+" contiene línea vacía.");let value;try{value=JSON.parse(line);}catch{fail(label+" JSON inválido, línea "+(i+1));}if(!value||typeof value!=="object"||Array.isArray(value))fail(label+" requiere objetos JSON.");return {line,value,lineNumber:i+1};});
}
function boundary(text,n){return n===0||n===text.length||!(text.charCodeAt(n-1)>=0xd800&&text.charCodeAt(n-1)<=0xdbff&&text.charCodeAt(n)>=0xdc00&&text.charCodeAt(n)<=0xdfff);}
function validateSpans(row){
 function walk(v){
  if(Array.isArray(v)){for(const x of v)walk(x);return;}
  if(!v||typeof v!=="object")return;
  const hasA=Object.hasOwn(v,"startUtf16"),hasB=Object.hasOwn(v,"endUtf16");
  if(hasA!==hasB)fail("Offsets incompletos en "+row.entryId);
  if(hasA&&(typeof row.sentence!=="string"||!Number.isSafeInteger(v.startUtf16)||!Number.isSafeInteger(v.endUtf16)||v.startUtf16<0||v.endUtf16<=v.startUtf16||v.endUtf16>row.sentence.length||!boundary(row.sentence,v.startUtf16)||!boundary(row.sentence,v.endUtf16)||typeof v.text!=="string"||row.sentence.slice(v.startUtf16,v.endUtf16)!==v.text))fail("Span UTF-16 no coincide con el texto fuente en "+row.entryId);
  for(const x of Object.values(v))walk(x);
 }
 walk(row);
}
function validateRow(r,source){
 if(r.schemaVersion!=="0.1.0"||typeof r.entryId!=="string"||!r.entryId||typeof r.batchId!=="string"||!LANGS.includes(r.languageCode)||r.languageTag!==r.variantTag||typeof r.variantTag!=="string"||!r.variantTag||typeof r.languageName!=="string"||!r.languageName.trim())fail("Identidad/idioma/variante inválidos: "+String(r?.entryId));
 if(!["morphology","syntax"].includes(r.family)||typeof r.sampleKind!=="string"||!r.sampleKind)fail("Familia o fenómeno inválidos: "+r.entryId);
 if(!Array.isArray(r.scriptCodes)||!r.scriptCodes.length||r.scriptCodes.some(x=>typeof x!=="string"||!/^[A-Z][a-z]{3}$/u.test(x))||!["ltr","rtl"].includes(r.direction))fail("Perfil de escritura inválido: "+r.entryId);
 if(r.annotationStatus!=="candidate"||r.sourcePolicy!=="no-third-party-dataset-used"||r.packageIntegration!==false)fail("Estado de borrador/procedencia inválido: "+r.entryId);
 const a=r.authorship,q=r.review;
 if(!a||a.status!=="assistant-authored-original-draft"||a.writtenSpecificallyFor!=="Motor Literario"||a.writtenDirectlyInTargetLanguage!==true||a.translatedFrom!==null||a.externalTextCopied!==false)fail("Procedencia original incompleta: "+r.entryId);
 if(!q||q.nativeSpeakerStatus!=="pending"||q.rightsStatus!=="pending-human-review"||q.goldStatus!=="not-gold"||q.empiricalCorpusStatus!=="not-empirical-corpus")fail("Estado de revisión/gold inválido: "+r.entryId);
 if(r.family==="syntax"){if(typeof r.sentence!=="string"||!r.sentence.trim())fail("Falta oración: "+r.entryId);validateSpans(r);}
 else{
  const forms=Array.isArray(r.forms)&&r.forms.length>=2&&r.forms.every(x=>x&&typeof x.form==="string"&&typeof x.features==="string"&&typeof x.exampleText==="string");
  const derived=typeof r.baseForm==="string"&&typeof r.derivedForm==="string"&&typeof r.process==="string"&&typeof r.exampleText==="string";
  if(!forms&&!derived)fail("Faltan formas morfológicas: "+r.entryId);
 }
 if(typeof r.analysisNoteEs!=="string"||!r.analysisNoteEs.trim())fail("Falta nota de análisis: "+r.entryId);
 if(source==="regional"&&typeof r.regionalDifferenceClaimed!=="boolean")fail("Falta declaración de diferencia regional: "+r.entryId);
}
export function buildMorphologySyntaxReviewKit({baseText,regionalText}){
 const base=parseJsonl(baseText,"lote base"),regional=parseJsonl(regionalText,"lote regional");
 if(base.length!==120||regional.length!==134)fail("Se requieren 120 entradas base y 134 regionales.");
 const baseCounts=new Map(LANGS.map(x=>[x,{morphology:0,syntax:0,total:0}]));
 const regionalCounts=new Map(LANGS.map(x=>[x,{morphology:0,syntax:0,total:0}]));
 const variants=new Map(),seen=new Set(),files=[
  {sourceFileId:"base",batch:"OWN-MORPH-SYNTAX-120-2026-12-01",path:"drafts/own-original-morphology-syntax-120-v0.1.0.jsonl",text:baseText,rows:base},
  {sourceFileId:"regional",batch:"OWN-REGIONAL-MORPH-SYNTAX-134-2026-12-01",path:"drafts/own-regional-morphology-syntax-134-v0.1.0.jsonl",text:regionalText,rows:regional}
 ],templates=[];
 for(const f of files){
  if(f.rows.some(x=>x.value.batchId!==f.batch))fail("batchId incorrecto en "+f.sourceFileId);
  f.sha256=sha(f.text);
  for(const item of f.rows){
   const r=item.value;validateRow(r,f.sourceFileId);
   const key=f.sourceFileId+"/"+r.entryId;if(seen.has(key))fail("entryId duplicado: "+key);seen.add(key);
   if(f.sourceFileId==="base"&&r.variantTag!==r.languageCode)fail("El lote base requiere tag de idioma exacto: "+r.entryId);
   const counts=(f.sourceFileId==="base"?baseCounts:regionalCounts).get(r.languageCode);counts[r.family]++;counts.total++;
   if(f.sourceFileId==="regional"){
    const v=variants.get(r.variantTag)??{languageCode:r.languageCode,morphology:0,syntax:0,total:0};
    if(v.languageCode!==r.languageCode)fail("Un tag regional referencia dos idiomas base: "+r.variantTag);
    v[r.family]++;v.total++;variants.set(r.variantTag,v);
   }
   templates.push(Object.freeze({
    recordType:"morphology-syntax-review-template",schemaVersion:"1.0.0",
    reviewItemId:f.sourceFileId+"/"+r.entryId,sourceFileId:f.sourceFileId,sourceRelativePath:f.path,
    sourceFileSha256:f.sha256,sourceEntrySha256:sha(item.line),sourceLineNumber:item.lineNumber,
    batchId:r.batchId,entryId:r.entryId,languageCode:r.languageCode,languageTag:r.languageTag,variantTag:r.variantTag,
    family:r.family,sampleKind:r.sampleKind,sample:Object.freeze(JSON.parse(item.line)),
    requiredReviewTracks:Object.freeze({native:true,regional:f.sourceFileId==="regional",rights:true}),
    reviewerSlots:Object.freeze({
     native:Object.freeze([{slotId:"native-1",state:"awaiting-human-review"},{slotId:"native-2",state:"awaiting-human-review"}]),
     regional:Object.freeze(f.sourceFileId==="regional"?[{slotId:"regional-1",state:"awaiting-regional-expert-review"},{slotId:"regional-2",state:"awaiting-regional-expert-review"}]:[]),
     rights:Object.freeze([{slotId:"rights-1",state:"awaiting-formal-rights-review"},{slotId:"rights-2",state:"awaiting-formal-rights-review"}])
    }),
    initialReviewStatus:Object.freeze({...r.review}),authorship:Object.freeze({...r.authorship}),
    sourcePolicy:r.sourcePolicy,packageIntegration:false,gData30Effect:"none"
   }));
  }
 }
 for(const [code,c] of baseCounts)if(c.total!==4||c.morphology!==2||c.syntax!==2)fail("El lote base necesita 2 entradas de cada familia por idioma: "+code);
 if([...regionalCounts.values()].some(c=>!c.total)||variants.size!==67||[...variants.values()].some(c=>c.total!==2||c.morphology!==1||c.syntax!==1))fail("El lote regional necesita 67 tags con una entrada por familia y cobertura 30/30.");
 templates.sort((a,b)=>a.sourceFileId.localeCompare(b.sourceFileId)||a.languageCode.localeCompare(b.languageCode)||a.variantTag.localeCompare(b.variantTag)||a.entryId.localeCompare(b.entryId));
 const text=templates.map(x=>JSON.stringify(x)).join("\n")+"\n",native=templates.length*2,regionalSlots=regional.length*2,rights=templates.length*2;
 const registry=Object.freeze({
  schemaVersion:"1.0.0",kitId:"own-morphology-syntax-review-kit-v0.1.0",status:"empty-review-template",
  sourcePolicy:"project-original-only-no-third-party-data",
  sourceFiles:Object.freeze(files.map(f=>Object.freeze({sourceFileId:f.sourceFileId,path:f.path,entryCount:f.rows.length,utf16Length:f.text.length,sha256:f.sha256}))),
  baseLanguageCount:30,baseEntryCount:120,regionalLanguageCount:30,regionalVariantCount:67,regionalEntryCount:134,totalEntryCount:254,
  nativeSlotsRequired:native,regionalSlotsRequired:regionalSlots,rightsSlotsRequired:rights,totalSlotsRequired:native+regionalSlots+rights,
  reviewerSlotsFilled:0,templateFile:"review-templates.jsonl",templateFileByteLength:Buffer.byteLength(text,"utf8"),
  templateFileSha256:sha(text),packageIntegration:false,gData30Effect:"none",
  notice:"Candidate drafts are not empirical corpus, approved gold or runtime package data. Empty slots are not human reviews."
 });
 const coverageByLanguage=[...baseCounts].map(([languageCode,c])=>Object.freeze({
  languageCode,baseEntries:c.total,baseMorphology:c.morphology,baseSyntax:c.syntax,
  regionalEntries:regionalCounts.get(languageCode).total,regionalMorphology:regionalCounts.get(languageCode).morphology,
  regionalSyntax:regionalCounts.get(languageCode).syntax
 }));
 const coverageByVariant=[...variants].sort(([a],[b])=>a.localeCompare(b)).map(([variantTag,c])=>Object.freeze({variantTag,...c}));
 const coverageByFamily=["morphology","syntax"].map(family=>Object.freeze({family,entryCount:templates.filter(item=>item.family===family).length}));
 return Object.freeze({templates:Object.freeze(templates),text,registry,coverageByLanguage:Object.freeze(coverageByLanguage),coverageByVariant:Object.freeze(coverageByVariant),coverageByFamily:Object.freeze(coverageByFamily)});
}
function validateIdentity(row,sample,label){for(const k of ID_KEYS)if(row[k]!==sample[k])fail(label+" no coincide con la fuente/hash: "+k);}
function validateReview(row,sample,track){
 const keys=track==="native"?NATIVE_KEYS:track==="regional"?REGIONAL_KEYS:RIGHTS_KEYS;
 if(!row||typeof row!=="object"||Array.isArray(row)||Object.keys(row).some(k=>!keys.has(k)))fail("La revisión "+track+" contiene campos inesperados.");
 validateIdentity(row,sample,"La revisión "+track);
 const type=track==="native"?"native-review":track==="regional"?"regional-review":"rights-review";
 if(row.recordType!==type||row.schemaVersion!=="1.0.0"||!validRef(row.reviewerReference)||(track!=="rights"&&!validRef(row.reviewEvidenceReference))||!validUtc(row.reviewedAt)||row.independenceDeclaration!==true)fail("Faltan identidad, evidencia, fecha o independencia en "+track);
 if(track==="native"&&!validRef(row.competenceEvidenceReference))fail("La revisión nativa requiere evidencia de competencia.");
 if(track==="regional"&&(!validRef(row.competenceEvidenceReference)||!validRef(row.regionalExpertiseEvidenceReference)))fail("La revisión regional requiere competencia y especialización regional.");
 if(track==="rights"&&(!validRef(row.authorityEvidenceReference)||!validRef(row.rightsEvidenceReference)))fail("La revisión de derechos requiere autoridad y evidencia formal.");
 if(track==="regional"&&sample.sourceFileId!=="regional")fail("La revisión regional no se aplica a muestras base.");
 if(track!=="rights"){
  if(!["accept","revise","reject"].includes(row.decision))fail("Decisión lingüística inválida.");
  if(row.decision==="accept"&&(row.suggestedCorrection!==undefined||row.reason!==undefined))fail("accept no admite correcciones.");
  if(row.decision==="revise"&&(!validText(row.suggestedCorrection)||!validText(row.reason)))fail("revise requiere corrección sugerida y razón.");
  if(row.decision==="reject"&&!validText(row.reason))fail("reject requiere razón.");
 }else{
  if(!["confirm","reject"].includes(row.decision))fail("Decisión de derechos inválida.");
  if(row.decision==="confirm"&&row.reason!==undefined)fail("confirm no admite razón de rechazo.");
  if(row.decision==="reject"&&!validText(row.reason))fail("reject requiere razón.");
 }
 return Object.freeze({reviewerReference:row.reviewerReference,decision:row.decision,suggestedCorrection:row.suggestedCorrection,reason:row.reason});
}
function parseReviewRows(text,label){
 if(text===""||text===undefined)return [];
 if(typeof text!=="string"||!text.endsWith("\n"))fail(label+" debe ser JSONL y terminar en LF.");
 return text.slice(0,-1).split("\n").map((line,i)=>{if(!line)fail(label+" línea vacía.");try{return JSON.parse(line);}catch{fail(label+" JSON inválido, línea "+(i+1));}});
}
function same(a,b,track){return a.decision===b.decision&&a.suggestedCorrection===b.suggestedCorrection&&(a.decision==="accept"||a.decision==="confirm"||a.reason===b.reason);}
function auditTrack(samples,text,track){
 const groups=new Map();
 for(const row of parseReviewRows(text,track+"-reviews.jsonl")){
  const sample=samples.get(row?.reviewItemId);if(!sample)fail("Revisión "+track+" desconocida: "+String(row?.reviewItemId));
  const value=validateReview(row,sample,track),g=groups.get(sample.reviewItemId)??[];
  if(g.length>=2||g.some(x=>x.reviewerReference===value.reviewerReference))fail("Revisor duplicado o más de dos revisiones "+track+" en "+sample.reviewItemId);
  g.push(value);groups.set(sample.reviewItemId,g);
 }
 let required=0,filled=0,awaitingTwo=0,awaitingSecond=0,acceptedConsensus=0,revisionConsensus=0,rejectedConsensus=0,disagreement=0;
 const statuses=new Map();
 for(const s of samples.values()){
  if(track==="regional"&&s.sourceFileId!=="regional")continue;
  required+=2;const g=groups.get(s.reviewItemId)??[];filled+=g.length;
  let status=g.length===0?"awaiting-two-independent-reviewers":g.length===1?"awaiting-second-independent-reviewer":"two-reviewer-consensus-awaiting-project-acceptance";
  if(g.length===0)awaitingTwo++;else if(g.length===1)awaitingSecond++;
  else if(same(g[0],g[1],track)){
   if(g[0].decision==="accept"||g[0].decision==="confirm")acceptedConsensus++;
   else if(g[0].decision==="revise"){revisionConsensus++;status="two-reviewer-revision-consensus-awaiting-project-acceptance";}
   else{rejectedConsensus++;status="two-reviewer-rejection-awaiting-project-action";}
  }else{disagreement++;status="adjudication-required";}
  statuses.set(s.reviewItemId,status);
 }
 return Object.freeze({required,filled,remaining:required-filled,awaitingTwo,awaitingSecond,acceptedConsensus,revisionConsensus,rejectedConsensus,disagreement,statuses,groups});
}
export function auditMorphologySyntaxReviews({baseText,regionalText,nativeReviewsText="",regionalReviewsText="",rightsReviewsText=""}){
 const kit=buildMorphologySyntaxReviewKit({baseText,regionalText}),samples=new Map(kit.templates.map(x=>[x.reviewItemId,x]));
 const native=auditTrack(samples,nativeReviewsText,"native"),regional=auditTrack(samples,regionalReviewsText,"regional"),rights=auditTrack(samples,rightsReviewsText,"rights");
 // A single reviewer reference cannot occupy two review tracks for the same
 // source item. This prevents one declared identity from satisfying both a
 // linguistic/variant decision and the formal rights check.
 for(const sample of kit.templates){
  const reviewerTracks=new Map();
  for(const [track,audit] of [["native",native],["regional",regional],["rights",rights]]){
   for(const review of audit.groups.get(sample.reviewItemId)??[]){
    const previous=reviewerTracks.get(review.reviewerReference);
    if(previous!==undefined&&previous!==track)fail("El mismo revisor no puede cubrir dos carriles para la misma muestra ("+previous+" y "+track+"): "+sample.reviewItemId);
    reviewerTracks.set(review.reviewerReference,track);
   }
  }
 }
 const details=kit.templates.map(s=>Object.freeze({reviewItemId:s.reviewItemId,sourceFileId:s.sourceFileId,languageCode:s.languageCode,variantTag:s.variantTag,family:s.family,
  nativeStatus:native.statuses.get(s.reviewItemId),regionalStatus:s.sourceFileId==="regional"?regional.statuses.get(s.reviewItemId):"not-required",rightsStatus:rights.statuses.get(s.reviewItemId)}));
 const coverageByLanguage=kit.coverageByLanguage.map(item=>{
  const rows=kit.templates.filter(x=>x.languageCode===item.languageCode),slots=(track,eligible)=>rows.filter(eligible).reduce((sum,x)=>sum+(track.groups.get(x.reviewItemId)?.length??0),0);
  return Object.freeze({...item,nativeSlotsRequired:rows.length*2,nativeSlotsFilled:slots(native,()=>true),
   regionalSlotsRequired:rows.filter(x=>x.sourceFileId==="regional").length*2,regionalSlotsFilled:slots(regional,x=>x.sourceFileId==="regional"),
   rightsSlotsRequired:rows.length*2,rightsSlotsFilled:slots(rights,()=>true)});
 });
 const coverageByFamily=["morphology","syntax"].map(family=>{
  const rows=kit.templates.filter(x=>x.family===family),filled=(track,eligible)=>rows.filter(eligible).reduce((n,x)=>n+(track.groups.get(x.reviewItemId)?.length??0),0);
  return Object.freeze({family,entryCount:rows.length,nativeSlotsRequired:rows.length*2,nativeSlotsFilled:filled(native,()=>true),
   regionalSlotsRequired:rows.filter(x=>x.sourceFileId==="regional").length*2,regionalSlotsFilled:filled(regional,x=>x.sourceFileId==="regional"),
   rightsSlotsRequired:rows.length*2,rightsSlotsFilled:filled(rights,()=>true)});
 });
 const summary=x=>Object.freeze({slotsRequired:x.required,slotsFilled:x.filled,slotsRemaining:x.remaining,awaitingTwoReviewers:x.awaitingTwo,awaitingSecondReviewer:x.awaitingSecond,
  acceptedConsensus:x.acceptedConsensus,revisionConsensus:x.revisionConsensus,rejectedConsensus:x.rejectedConsensus,disagreement:x.disagreement});
 return Object.freeze({schemaVersion:"1.0.0",kitId:kit.registry.kitId,status:"review-intake-only",baseLanguageCount:30,baseEntryCount:120,regionalVariantCount:67,regionalEntryCount:134,totalEntryCount:254,
  native:summary(native),regional:summary(regional),rights:summary(rights),
  totalReviewSlotsRequired:native.required+regional.required+rights.required,totalReviewSlotsFilled:native.filled+regional.filled+rights.filled,
  totalReviewSlotsRemaining:native.remaining+regional.remaining+rights.remaining,projectAcceptedEntryCount:0,projectRightsConfirmedEntryCount:0,
  packageIntegration:false,gData30Effect:"none",coverageByLanguage:Object.freeze(coverageByLanguage),coverageByFamily:Object.freeze(coverageByFamily),details:Object.freeze(details)});
}
async function regularFile(path,label){const info=await lstat(path);if(info.isSymbolicLink()||!info.isFile())fail(label+" debe ser archivo regular sin enlace simbólico.");if(await realpath(path)!==resolve(path))fail(label+" resuelve fuera de su ruta.");}
async function safeRead(path,label){await regularFile(path,label);return readFile(path,"utf8");}
async function loadSources(){return {baseText:await safeRead(BASE,"lote base"),regionalText:await safeRead(REGIONAL,"lote regional")};}
async function safeInput(rel){const path=resolve(ROOT,rel);if(!inside(ROOT,path))fail("El JSONL de revisión debe estar dentro del área 1.");return safeRead(path,"archivo de revisión");}
async function createTemplate(kit){
 await mkdir(OUT,{recursive:true});const files=[[resolve(OUT,"review-templates.jsonl"),kit.text],[resolve(OUT,"registry.json"),JSON.stringify(kit.registry,null,2)+"\n"]],seen=[];
 for(const [path,content] of files){try{seen.push([path,await readFile(path,"utf8"),content]);}catch(e){if(e?.code!=="ENOENT")throw e;seen.push([path,null,content]);}}
 if(seen.every(([,old,next])=>old===next))return "already-current";
 if(seen.some(([,old])=>old!==null))fail("Kit divergente o incompleto; no se sobrescribió.");
 try{for(const [path,,content] of seen)await writeFile(path,content,{flag:"wx",mode:0o600});}catch(e){await Promise.all(seen.map(([p])=>rm(p,{force:true})));throw e;}
 return "created";
}
async function main(){
 const args=process.argv.slice(2);if(!args.length||args.includes("--help")){process.stdout.write("Crear: node scripts/morphology-syntax-review-intake.mjs --create-template\nAuditar: node scripts/morphology-syntax-review-intake.mjs --audit [--native-reviews ruta] [--regional-reviews ruta] [--rights-reviews ruta]\n");return;}
 const opt={};for(let i=0;i<args.length;i++){const a=args[i];if(a==="--create-template"||a==="--audit")opt[a]=true;else if(["--native-reviews","--regional-reviews","--rights-reviews"].includes(a)){if(!args[i+1]||args[i+1].startsWith("--"))fail("Falta valor de "+a);opt[a]=args[++i];}else fail("Argumento desconocido: "+a);}
 if(Boolean(opt["--create-template"])===Boolean(opt["--audit"]))fail("Selecciona --create-template o --audit.");
 const sources=await loadSources(),kit=buildMorphologySyntaxReviewKit(sources);
 if(opt["--create-template"]){const status=await createTemplate(kit);process.stdout.write(JSON.stringify({status,baseEntries:120,regionalEntries:134,languages:30,regionalVariants:67,nativeReviewSlots:kit.registry.nativeSlotsRequired,regionalReviewSlots:kit.registry.regionalSlotsRequired,rightsReviewSlots:kit.registry.rightsSlotsRequired,totalReviewSlots:kit.registry.totalSlotsRequired,packageIntegration:false},null,2)+"\n");return;}
 const nativeReviewsText=opt["--native-reviews"]?await safeInput(opt["--native-reviews"]):"",regionalReviewsText=opt["--regional-reviews"]?await safeInput(opt["--regional-reviews"]):"",rightsReviewsText=opt["--rights-reviews"]?await safeInput(opt["--rights-reviews"]):"";
 process.stdout.write(JSON.stringify(auditMorphologySyntaxReviews({...sources,nativeReviewsText,regionalReviewsText,rightsReviewsText}),null,2)+"\n");
}
if(process.argv[1]&&import.meta.url===pathToFileURL(resolve(process.argv[1])).href)main().catch(e=>{process.stderr.write("Morphology/syntax review intake failed: "+(e instanceof Error?e.message:String(e))+"\n");process.exitCode=1;});
