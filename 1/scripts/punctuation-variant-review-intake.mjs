#!/usr/bin/env node
/** Revisión independiente de 62 variantes de puntuación y cinco tags Hant. Solo datos originales locales. */
import {createHash} from "node:crypto";
import {lstat,mkdir,readFile,realpath,rm,writeFile} from "node:fs/promises";
import {dirname,isAbsolute,relative,resolve,sep} from "node:path";
import {fileURLToPath,pathToFileURL} from "node:url";
const ROOT=resolve(dirname(fileURLToPath(import.meta.url)),"..");
const DATA=resolve(ROOT,"data/own-language-packs/drafts");
const REGIONAL_DIR=resolve(DATA,"punctuation-regional-variants-67-v0.1.0");
const HANT_DIR=resolve(DATA,"punctuation-traditional-chinese-v0.1.0");
const OUT=resolve(ROOT,"data/own-language-packs/reviews/punctuation-variant-review-kit-v0.1.0");
const TYPES=["statement","question","quotation","dialogue","number-date","ellipsis"];
const LANGS=["en","zh","es","fr","de","ru","ja","pt","it","ar","ko","nl","hi","bn","ur","tr","pl","sv","fa","id","vi","el","he","uk","ro","cs","th","da","no","ta"];
const ID_KEYS=["reviewItemId","sourceFileId","sourceFileSha256","sourceEntrySha256","sampleId","baseLanguage","languageTag","variantTag"];
const NATIVE_KEYS=new Set(["recordType","schemaVersion",...ID_KEYS,"reviewerReference","competenceEvidenceReference","reviewEvidenceReference","reviewedAt","independenceDeclaration","decision","suggestedText","suggestedNoteEs","reason"]);
const VARIANT_KEYS=new Set(["recordType","schemaVersion",...ID_KEYS,"reviewerReference","competenceEvidenceReference","variantExpertiseEvidenceReference","reviewEvidenceReference","reviewedAt","independenceDeclaration","decision","suggestedText","suggestedNoteEs","reason"]);
const RIGHTS_KEYS=new Set(["recordType","schemaVersion",...ID_KEYS,"reviewerReference","authorityEvidenceReference","rightsEvidenceReference","reviewedAt","independenceDeclaration","decision","reason"]);
const REF=/^[A-Za-z0-9][A-Za-z0-9._:/-]{1,255}$/u;
const sha=s=>createHash("sha256").update(s,"utf8").digest("hex");
const fail=s=>{throw new Error(s);};
const validRef=v=>typeof v==="string"&&REF.test(v)&&!/^(?:pending|todo|placeholder|example):/iu.test(v);
const validText=(v,max=4096)=>typeof v==="string"&&v.length>0&&v.length<=max&&v.trim()===v&&!/[\u0000-\u001f\u007f]/u.test(v);
const validUtc=v=>typeof v==="string"&&/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}\.\d{3}Z$/u.test(v)&&Number.isFinite(Date.parse(v))&&new Date(Date.parse(v)).toISOString()===v;
const inside=(root,path)=>{const r=relative(root,path);return r===""||(r!==".."&&!r.startsWith(".."+sep)&&!isAbsolute(r));};
function parseJsonl(text,label){
 if(typeof text!=="string"||!text.length||!text.endsWith("\n"))fail(label+" debe terminar en LF y no estar vacío.");
 return text.slice(0,-1).split("\n").map((line,i)=>{if(!line)fail(label+" contiene línea vacía.");let value;try{value=JSON.parse(line);}catch{fail(label+" JSON inválido, línea "+(i+1));}if(!value||typeof value!=="object"||Array.isArray(value))fail(label+" requiere objetos JSON.");return {line,value,lineNumber:i+1};});
}
function validateSample(row,baseLanguage,variantTag){
 if(row.schemaVersion!=="1.0.0"||typeof row.sampleId!=="string"||!row.sampleId||row.languageTag!==baseLanguage||row.variantTag!==variantTag)fail("Identidad/idioma/variante inválidos: "+String(row?.sampleId));
 if(!Array.isArray(row.observedScripts)||row.observedScripts.length===0||row.observedScripts.some(x=>typeof x!=="string"||!/^[A-Z][a-z]{3}$/u.test(x))||new Set(row.observedScripts).size!==row.observedScripts.length||!["ltr","rtl"].includes(row.direction))fail("Perfil de escritura/dirección inválido: "+row.sampleId);
 if(!TYPES.includes(row.sampleType)||!validText(row.text)||!validText(row.noteEs))fail("Tipo/texto/nota inválidos: "+row.sampleId);
 const points=Array.from(row.text,c=>"U+"+c.codePointAt(0).toString(16).toUpperCase().padStart(4,"0"));
 if(!Array.isArray(row.codePoints)||row.codePointCount!==points.length||row.codePoints.length!==points.length||points.some((p,i)=>row.codePoints[i]!==p))fail("Code points no coinciden con el texto: "+row.sampleId);
 if(row.authorship!=="assistant-generated-original-sample"||row.sourcePolicy!=="no-third-party-dataset-used"||row.reviewStatus!=="pending-native-speaker-review"||row.rightsReviewStatus!=="pending-formal-human-confirmation")fail("Procedencia/estados de revisión incorrectos: "+row.sampleId);
}
function loadRegistry(text,label){
 let registry;try{registry=JSON.parse(text);}catch{fail(label+" no es JSON válido.");}
 if(!registry||typeof registry!=="object"||registry.status!=="unregistered-draft"||registry.sourcePolicy!=="no-third-party-dataset-used"||registry.packageIntegration!==false||registry.empiricalStatus!=="not-empirical-corpus")fail(label+" no declara estado de borrador/no integración.");
 return registry;
}
export function buildPunctuationVariantReviewKit({regionalRegistryText,regionalParts,hantRegistryText,hantText}){
 const rr=loadRegistry(regionalRegistryText,"Registro regional"),hr=loadRegistry(hantRegistryText,"Registro Hant");
 if(rr.registryId!=="own-regional-punctuation-draft-v0.1.0"||rr.baseLanguageCount!==30||rr.additionalVariantCount!==62||rr.excludedVariantCount!==5||rr.totalSamples!==372||!Array.isArray(rr.variants)||rr.variants.length!==62)fail("Registro regional no coincide con 30 idiomas/62 variantes/372 muestras.");
 if(hr.registryId!=="own-traditional-chinese-punctuation-v0.1.0"||hr.baseLanguage!=="zh"||hr.variantCount!==5||hr.totalSamples!==30||!Array.isArray(hr.variants)||hr.variants.length!==5)fail("Registro Hant no coincide con 5 variantes/30 muestras.");
 const variantSpecs=new Map();
 for(const v of [...rr.variants,...hr.variants]){
  const baseLanguage=v.baseLanguage??(rr.variants.includes(v)?null:"zh");
  const language=baseLanguage??(rr.variants===undefined?null:v.baseLanguage);
  if(!v||typeof v.variantTag!=="string"||!v.variantTag||variantSpecs.has(v.variantTag))fail("Tag duplicado o inválido: "+String(v?.variantTag));
  const resolvedBase=language??(hr.variants.includes(v)?"zh":null);
  if(!LANGS.includes(resolvedBase)||v.sampleCount!==6||!Array.isArray(v.sampleTypes)||TYPES.some(t=>!v.sampleTypes.includes(t)))fail("Metadatos de variante incompletos: "+v.variantTag);
  variantSpecs.set(v.variantTag,{baseLanguage:resolvedBase,variantTag:v.variantTag,inheritedFromVariantTag:v.inheritedFromVariantTag??null,lexicalOrEditorialDifferenceClaimed:v.lexicalOrEditorialDifferenceClaimed??false,sourceSet:rr.variants.includes(v)?"regional":"traditional-chinese"});
 }
 if(variantSpecs.size!==67)fail("Se requieren 67 tags regionales/Hant únicos.");
 const files=[];
 const regionalByName=new Map((rr.files??[]).map(f=>[f.fileName,f]));
 if(regionalByName.size!==2)fail("El registro regional debe enumerar dos archivos.");
 for(const item of regionalParts){
  const meta=regionalByName.get(item.fileName);
  if(!meta||meta.byteLength!==Buffer.byteLength(item.text,"utf8")||meta.sha256!==sha(item.text))fail("ByteLength/SHA-256 regional incorrecto: "+item.fileName);
  files.push({sourceFileId:"regional/"+item.fileName,text:item.text,rows:parseJsonl(item.text,item.fileName),sha256:meta.sha256});
 }
 if(files.reduce((n,f)=>n+f.rows.length,0)!==372)fail("Los archivos regionales deben sumar 372 muestras.");
 if(hr.dataFileByteLength!==Buffer.byteLength(hantText,"utf8")||hr.dataFileSha256!==sha(hantText))fail("ByteLength/SHA-256 de chino tradicional incorrecto.");
 files.push({sourceFileId:"traditional-chinese/"+hr.dataFile,text:hantText,rows:parseJsonl(hantText,hr.dataFile),sha256:hr.dataFileSha256});
 if(files.at(-1).rows.length!==30)fail("El lote Hant debe contener 30 muestras.");
 const seenIds=new Set(),variantCounts=new Map(),languages=new Set(),templates=[];
 for(const f of files){
  for(const item of f.rows){
   const row=item.value,spec=variantSpecs.get(row.variantTag);
   if(!spec)fail("La muestra usa un tag no declarado: "+String(row.variantTag));
   validateSample(row,spec.baseLanguage,spec.variantTag);
   if(seenIds.has(row.sampleId))fail("sampleId duplicado: "+row.sampleId);
   seenIds.add(row.sampleId);languages.add(spec.baseLanguage);
   const counts=variantCounts.get(spec.variantTag)??new Set();
   if(counts.has(row.sampleType))fail("sampleType duplicado en "+spec.variantTag);
   counts.add(row.sampleType);variantCounts.set(spec.variantTag,counts);
   const key=f.sourceFileId+"/"+row.sampleId;
   templates.push(Object.freeze({
    recordType:"punctuation-variant-review-template",schemaVersion:"1.0.0",
    reviewItemId:key,sourceFileId:f.sourceFileId,sourceFileSha256:f.sha256,sourceEntrySha256:sha(item.line),
    sourceLineNumber:item.lineNumber,sampleId:row.sampleId,baseLanguage:spec.baseLanguage,
    languageTag:row.languageTag,variantTag:spec.variantTag,
    variantMetadata:Object.freeze({...spec}),
    sample:Object.freeze(JSON.parse(item.line)),
    requiredReviewTracks:Object.freeze({native:true,variant:true,rights:true}),
    reviewerSlots:Object.freeze({
     native:Object.freeze([{slotId:"native-1",state:"awaiting-human-review"},{slotId:"native-2",state:"awaiting-human-review"}]),
     variant:Object.freeze([{slotId:"variant-1",state:"awaiting-variant-expert-review"},{slotId:"variant-2",state:"awaiting-variant-expert-review"}]),
     rights:Object.freeze([{slotId:"rights-1",state:"awaiting-formal-rights-review"},{slotId:"rights-2",state:"awaiting-formal-rights-review"}])
    }),
    packageIntegration:false,gData30Effect:"none"
   }));
  }
 }
 if(languages.size!==30||[...variantCounts].length!==67||[...variantCounts.values()].some(x=>x.size!==6))fail("La cobertura debe ser 30 idiomas y seis tipos por cada uno de los 67 tags.");
 if([...rr.variants].some(v=>variantCounts.get(v.variantTag)?.size!==6)||[...hr.variants].some(v=>variantCounts.get(v.variantTag)?.size!==6))fail("Faltan muestras para una variante declarada.");
 templates.sort((a,b)=>a.variantTag.localeCompare(b.variantTag)||a.sampleId.localeCompare(b.sampleId));
 const text=templates.map(x=>JSON.stringify(x)).join("\n")+"\n";
 const registry=Object.freeze({
  schemaVersion:"1.0.0",kitId:"own-punctuation-variant-review-kit-v0.1.0",status:"empty-review-template",
  sourcePolicy:"project-original-only-no-third-party-data",baseLanguageCount:30,
  regionalVariantCount:62,traditionalChineseVariantCount:5,totalVariantCount:67,
  regionalSampleCount:372,traditionalChineseSampleCount:30,totalSampleCount:402,
  nativeSlotsRequired:804,variantExpertSlotsRequired:804,rightsSlotsRequired:804,totalSlotsRequired:2412,
  reviewerSlotsFilled:0,sourceFiles:Object.freeze(files.map(f=>Object.freeze({sourceFileId:f.sourceFileId,entryCount:f.rows.length,byteLength:Buffer.byteLength(f.text,"utf8"),sha256:f.sha256}))),
  templateFile:"review-templates.jsonl",templateFileByteLength:Buffer.byteLength(text,"utf8"),templateFileSha256:sha(text),
  packageIntegration:false,gData30Effect:"none",notice:"The samples are original candidates. Shared baselines do not establish local regional conventions; no review slot is an approval."
 });
 const coverageByLanguage=LANGS.map(baseLanguage=>{
  const rows=templates.filter(x=>x.baseLanguage===baseLanguage);
  return Object.freeze({baseLanguage,sampleCount:rows.length,variantCount:new Set(rows.map(x=>x.variantTag)).size});
 }).filter(x=>x.sampleCount>0);
 return Object.freeze({templates:Object.freeze(templates),text,registry,coverageByLanguage:Object.freeze(coverageByLanguage),coverageByVariant:Object.freeze([...variantCounts].map(([variantTag,sampleTypes])=>Object.freeze({variantTag,sampleCount:sampleTypes.size})))});
}
function identity(row,sample,label){for(const k of ID_KEYS)if(row[k]!==sample[k])fail(label+" no coincide con muestra/hash: "+k);}
function validateReview(row,sample,track){
 const keys=track==="native"?NATIVE_KEYS:track==="variant"?VARIANT_KEYS:RIGHTS_KEYS;
 if(!row||typeof row!=="object"||Array.isArray(row)||Object.keys(row).some(k=>!keys.has(k)))fail("Revisión "+track+" con campos inesperados.");
 identity(row,sample,"Revisión "+track);
 const type=track==="native"?"native-review":track==="variant"?"variant-review":"rights-review";
 if(row.recordType!==type||row.schemaVersion!=="1.0.0"||!validRef(row.reviewerReference)||(track!=="rights"&&!validRef(row.reviewEvidenceReference))||!validUtc(row.reviewedAt)||row.independenceDeclaration!==true)fail("Faltan referencias, evidencia, fecha o independencia en "+track);
 if(track==="native"&&!validRef(row.competenceEvidenceReference))fail("Revisión nativa sin evidencia de competencia.");
 if(track==="variant"&&(!validRef(row.competenceEvidenceReference)||!validRef(row.variantExpertiseEvidenceReference)))fail("Revisión de variante sin evidencia de competencia local.");
 if(track==="rights"&&(!validRef(row.authorityEvidenceReference)||!validRef(row.rightsEvidenceReference)))fail("Revisión formal de derechos incompleta.");
 if(track!=="rights"){
  if(!["accept","revise","reject"].includes(row.decision))fail("Decisión lingüística inválida.");
  if(row.decision==="accept"&&(row.suggestedText!==undefined||row.suggestedNoteEs!==undefined||row.reason!==undefined))fail("accept no admite sugerencias.");
  if(row.decision==="revise"&&(!validText(row.suggestedText)||!validText(row.reason)))fail("revise requiere texto sugerido y razón.");
  if(row.decision==="reject"&&!validText(row.reason))fail("reject requiere razón.");
 }else{
  if(!["confirm","reject"].includes(row.decision))fail("Decisión de derechos inválida.");
  if(row.decision==="confirm"&&row.reason!==undefined)fail("confirm no admite razón.");
  if(row.decision==="reject"&&!validText(row.reason))fail("reject requiere razón.");
 }
 return Object.freeze({reviewerReference:row.reviewerReference,decision:row.decision,suggestedText:row.suggestedText,suggestedNoteEs:row.suggestedNoteEs,reason:row.reason});
}
function readRows(text,label){
 if(text===""||text===undefined)return [];
 if(typeof text!=="string"||!text.endsWith("\n"))fail(label+" debe ser JSONL y terminar en LF.");
 return text.slice(0,-1).split("\n").map((line,i)=>{if(!line)fail(label+" contiene línea vacía.");try{return JSON.parse(line);}catch{fail(label+" JSON inválido, línea "+(i+1));}});
}
function same(a,b){return a.decision===b.decision&&a.suggestedText===b.suggestedText&&a.suggestedNoteEs===b.suggestedNoteEs&&(a.decision==="accept"||a.decision==="confirm"||a.reason===b.reason);}
function auditTrack(samples,text,track){
 const groups=new Map();
 for(const row of readRows(text,track+"-reviews.jsonl")){
  const sample=samples.get(row?.reviewItemId);if(!sample)fail("Revisión "+track+" de muestra desconocida.");
  const item=validateReview(row,sample,track),group=groups.get(sample.reviewItemId)??[];
  if(group.length>=2||group.some(x=>x.reviewerReference===item.reviewerReference))fail("Revisor duplicado o más de dos revisiones "+track+" en "+sample.reviewItemId);
  group.push(item);groups.set(sample.reviewItemId,group);
 }
 let required=0,filled=0,awaitingTwo=0,awaitingSecond=0,accepted=0,revisions=0,rejected=0,disagreement=0;const statuses=new Map();
 for(const sample of samples.values()){
  required+=2;const group=groups.get(sample.reviewItemId)??[];filled+=group.length;
  let status=group.length===0?"awaiting-two-independent-reviewers":group.length===1?"awaiting-second-independent-reviewer":"two-reviewer-consensus-awaiting-project-acceptance";
  if(group.length===0)awaitingTwo++;else if(group.length===1)awaitingSecond++;
  else if(same(group[0],group[1])){
   if(group[0].decision==="accept"||group[0].decision==="confirm")accepted++;
   else if(group[0].decision==="revise"){revisions++;status="two-reviewer-revision-consensus-awaiting-project-acceptance";}
   else{rejected++;status="two-reviewer-rejection-awaiting-project-action";}
  }else{disagreement++;status="adjudication-required";}
  statuses.set(sample.reviewItemId,status);
 }
 return Object.freeze({required,filled,remaining:required-filled,awaitingTwo,awaitingSecond,accepted,revisions,rejected,disagreement,statuses,groups});
}
export function auditPunctuationVariantReviews({regionalRegistryText,regionalParts,hantRegistryText,hantText,nativeReviewsText="",variantReviewsText="",rightsReviewsText=""}){
 const kit=buildPunctuationVariantReviewKit({regionalRegistryText,regionalParts,hantRegistryText,hantText}),samples=new Map(kit.templates.map(x=>[x.reviewItemId,x]));
 const native=auditTrack(samples,nativeReviewsText,"native"),variant=auditTrack(samples,variantReviewsText,"variant"),rights=auditTrack(samples,rightsReviewsText,"rights");
 const detail=kit.templates.map(s=>Object.freeze({reviewItemId:s.reviewItemId,baseLanguage:s.baseLanguage,variantTag:s.variantTag,nativeStatus:native.statuses.get(s.reviewItemId),variantStatus:variant.statuses.get(s.reviewItemId),rightsStatus:rights.statuses.get(s.reviewItemId)}));
 const coverageByLanguage=kit.coverageByLanguage.map(item=>{
  const rows=kit.templates.filter(x=>x.baseLanguage===item.baseLanguage),filled=track=>rows.reduce((n,x)=>n+(track.groups.get(x.reviewItemId)?.length??0),0);
  return Object.freeze({...item,nativeSlotsRequired:rows.length*2,nativeSlotsFilled:filled(native),variantSlotsRequired:rows.length*2,variantSlotsFilled:filled(variant),rightsSlotsRequired:rows.length*2,rightsSlotsFilled:filled(rights)});
 });
 const summary=t=>Object.freeze({slotsRequired:t.required,slotsFilled:t.filled,slotsRemaining:t.remaining,awaitingTwoReviewers:t.awaitingTwo,awaitingSecondReviewer:t.awaitingSecond,acceptedConsensus:t.accepted,revisionConsensus:t.revisions,rejectedConsensus:t.rejected,disagreement:t.disagreement});
 return Object.freeze({
  schemaVersion:"1.0.0",kitId:kit.registry.kitId,status:"review-intake-only",baseLanguageCount:30,variantCount:67,sampleCount:402,
  native:summary(native),variant:summary(variant),rights:summary(rights),
  totalSlotsRequired:2412,totalSlotsFilled:native.filled+variant.filled+rights.filled,totalSlotsRemaining:native.remaining+variant.remaining+rights.remaining,
  projectAcceptedSampleCount:0,projectRightsConfirmedSampleCount:0,packageIntegration:false,gData30Effect:"none",
  coverageByLanguage:Object.freeze(coverageByLanguage),coverageByVariant:kit.coverageByVariant,details:Object.freeze(detail)
 });
}
async function regular(path,label){const i=await lstat(path);if(i.isSymbolicLink()||!i.isFile())fail(label+" debe ser archivo regular.");if(await realpath(path)!==resolve(path))fail(label+" fuera de ruta.");}
async function readFileSafe(path,label){await regular(path,label);return readFile(path,"utf8");}
async function sources(){
 const rrText=await readFileSafe(resolve(REGIONAL_DIR,"registry.json"),"registro regional"),hrText=await readFileSafe(resolve(HANT_DIR,"registry.json"),"registro Hant");
 const rr=JSON.parse(rrText),parts=[];
 for(const file of rr.files??[])parts.push({fileName:file.fileName,text:await readFileSafe(resolve(REGIONAL_DIR,file.fileName),file.fileName)});
 const hantText=await readFileSafe(resolve(HANT_DIR,"samples.jsonl"),"muestras Hant");
 return {regionalRegistryText:rrText,regionalParts:parts,hantRegistryText:hrText,hantText};
}
async function safeInput(rel){const path=resolve(ROOT,rel);if(!inside(ROOT,path))fail("Archivo de revisión fuera del área 1.");return readFileSafe(path,"revisión");}
async function createTemplate(kit){
 await mkdir(OUT,{recursive:true});const files=[[resolve(OUT,"review-templates.jsonl"),kit.text],[resolve(OUT,"registry.json"),JSON.stringify(kit.registry,null,2)+"\n"]],seen=[];
 for(const [path,content] of files){try{seen.push([path,await readFile(path,"utf8"),content]);}catch(e){if(e?.code!=="ENOENT")throw e;seen.push([path,null,content]);}}
 if(seen.every(([,old,next])=>old===next))return "already-current";
 if(seen.some(([,old])=>old!==null))fail("Kit divergente o incompleto; no se sobrescribió.");
 try{for(const [path,,content] of seen)await writeFile(path,content,{flag:"wx",mode:0o600});}catch(e){await Promise.all(seen.map(([p])=>rm(p,{force:true})));throw e;}
 return "created";
}
async function main(){
 const args=process.argv.slice(2);if(!args.length||args.includes("--help")){process.stdout.write("Crear: node scripts/punctuation-variant-review-intake.mjs --create-template\nAuditar: node scripts/punctuation-variant-review-intake.mjs --audit [--native-reviews ruta] [--variant-reviews ruta] [--rights-reviews ruta]\n");return;}
 const opt={};for(let i=0;i<args.length;i++){const a=args[i];if(a==="--create-template"||a==="--audit")opt[a]=true;else if(["--native-reviews","--variant-reviews","--rights-reviews"].includes(a)){if(!args[i+1]||args[i+1].startsWith("--"))fail("Falta valor para "+a);opt[a]=args[++i];}else fail("Argumento desconocido: "+a);}
 if(Boolean(opt["--create-template"])===Boolean(opt["--audit"]))fail("Selecciona --create-template o --audit.");
 const input=await sources(),kit=buildPunctuationVariantReviewKit(input);
 if(opt["--create-template"]){const status=await createTemplate(kit);process.stdout.write(JSON.stringify({status,languages:30,regionalVariants:62,traditionalChineseVariants:5,totalVariants:67,samples:402,nativeReviewSlots:804,variantExpertSlots:804,rightsReviewSlots:804,totalSlots:2412,packageIntegration:false},null,2)+"\n");return;}
 const nativeReviewsText=opt["--native-reviews"]?await safeInput(opt["--native-reviews"]):"",variantReviewsText=opt["--variant-reviews"]?await safeInput(opt["--variant-reviews"]):"",rightsReviewsText=opt["--rights-reviews"]?await safeInput(opt["--rights-reviews"]):"";
 process.stdout.write(JSON.stringify(auditPunctuationVariantReviews({...input,nativeReviewsText,variantReviewsText,rightsReviewsText}),null,2)+"\n");
}
if(process.argv[1]&&import.meta.url===pathToFileURL(resolve(process.argv[1])).href)main().catch(e=>{process.stderr.write("Punctuation variant review intake failed: "+(e instanceof Error?e.message:String(e))+"\n");process.exitCode=1;});
