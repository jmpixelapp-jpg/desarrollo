#!/usr/bin/env node
/** Kit auditable de revisión humana doble para word-segmentation. Nunca aprueba gold. */
import { createHash } from "node:crypto";
import { mkdir, readFile, realpath, rm, stat, writeFile } from "node:fs/promises";
import { dirname, isAbsolute, relative, resolve, sep } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
const ROOT=resolve(dirname(fileURLToPath(import.meta.url)),"..");
const SOURCE=resolve(ROOT,"data/own-language-packs/drafts/word-segmentation-97-v0.1.0");
const OUTPUT=resolve(ROOT,"data/own-language-packs/drafts/word-segmentation-review-kit-v0.1.0");
const WORD=/[\p{L}\p{N}]/u,GAP=/^[\s\p{P}\p{S}\p{Z}]*$/u,REF=/^[A-Za-z0-9][A-Za-z0-9._:/-]{1,255}$/u;
const REVIEW_KEYS=new Set(["recordType","schemaVersion","sampleId","variantTag","sourceTextSha256","reviewerReference","competenceEvidenceReference","reviewedAt","independenceDeclaration","decision","wordSpans","reviewEvidenceReference"]);
const ADJ_KEYS=new Set(["recordType","schemaVersion","sampleId","variantTag","sourceTextSha256","adjudicatorReference","competenceEvidenceReference","adjudicatedAt","outcome","wordSpans","reason","evidenceReference"]);
const sha=value=>createHash("sha256").update(Buffer.from(value,"utf8")).digest("hex");
const fail=message=>{throw new Error(message);};
const ref=value=>typeof value==="string"&&REF.test(value)&&!/^(pending|todo|placeholder|example):/iu.test(value);
const utc=value=>typeof value==="string"&&/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}\.\d{3}Z$/u.test(value)&&Number.isFinite(Date.parse(value))&&new Date(value).toISOString()===value;
function boundary(text,n){if(n<=0||n>=text.length)return true;const a=text.charCodeAt(n-1),b=text.charCodeAt(n);return !(a>=0xd800&&a<=0xdbff&&b>=0xdc00&&b<=0xdfff);}
function same(a,b){return JSON.stringify(a.map(x=>[x.startUtf16,x.endUtf16,x.text]))===JSON.stringify(b.map(x=>[x.startUtf16,x.endUtf16,x.text]));}
function spans(text,input,label){
 if(!Array.isArray(input)||!input.length)fail(label+" requiere al menos una palabra.");
 let end=0;const result=[];
 for(const item of input){
  if(!item||!Number.isSafeInteger(item.startUtf16)||!Number.isSafeInteger(item.endUtf16)||typeof item.text!=="string"||!item.text)fail(label+" contiene un span inválido.");
  if(item.startUtf16<end||item.endUtf16<=item.startUtf16||item.endUtf16>text.length||!boundary(text,item.startUtf16)||!boundary(text,item.endUtf16))fail(label+" contiene offsets solapados, externos o dentro de un par sustituto.");
  if(!GAP.test(text.slice(end,item.startUtf16)))fail(label+" deja letras o números sin clasificar entre palabras.");
  if(text.slice(item.startUtf16,item.endUtf16)!==item.text||!WORD.test(item.text))fail(label+" no coincide con el texto o no contiene letras/números.");
  result.push({startUtf16:item.startUtf16,endUtf16:item.endUtf16,text:item.text});end=item.endUtf16;
 }
 if(!GAP.test(text.slice(end)))fail(label+" deja letras o números sin clasificar al final.");
 return result;
}
function jsonl(value,label){
 if(!value)return [];
 const lines=value.split("\n");if(lines.at(-1)!=="")fail(label+" debe terminar en LF.");lines.pop();
 if(lines.some(x=>!x))fail(label+" contiene líneas vacías.");
 return lines.map((x,i)=>{try{const v=JSON.parse(x);if(!v||typeof v!=="object"||Array.isArray(v))fail(label+" línea "+(i+1)+" no es objeto.");return v;}catch(e){fail(label+" línea "+(i+1)+" JSON inválido: "+e.message);}});
}
function sourceSamples(sourceText,sourceRegistryText){
 let registry;try{registry=JSON.parse(sourceRegistryText);}catch{fail("Registro fuente JSON inválido.");}
 if(registry.registryId!=="own-word-segmentation-drafts-v0.1.0-97"||registry.languageCount!==30||registry.variantCount!==97||registry.totalSamples!==194||registry.goldStatus!=="not-gold"||registry.empiricalCorpusStatus!=="not-empirical-corpus"||registry.packageIntegration!==false)fail("El registro no describe el borrador esperado 30/97/194.");
 if(Buffer.byteLength(sourceText,"utf8")!==registry.dataFileByteLength||sha(sourceText)!==registry.dataFileSha256)fail("El JSONL fuente no coincide con byteLength/SHA-256.");
 if(!Array.isArray(registry.variants)||registry.variants.length!==97)fail("El registro fuente debe enumerar las 97 variantes exactas.");
 const variantSpecs=new Map();
 for(const item of registry.variants){
  if(!item||typeof item.variantTag!=="string"||typeof item.baseLanguage!=="string"||item.sampleCount!==2||typeof item.tokenizationMode!=="string"||variantSpecs.has(item.variantTag))fail("El registro contiene una variante duplicada o incompleta.");
  variantSpecs.set(item.variantTag,item);
 }
 const registryLanguages=new Set([...variantSpecs.values()].map(item=>item.baseLanguage));
 if(registryLanguages.size!==30)fail("El registro fuente no cubre exactamente 30 idiomas base.");
 const rows=jsonl(sourceText,"samples.jsonl"),map=new Map(),tags=new Map(),languages=new Set();
 if(rows.length!==194)fail("Se requieren 194 muestras fuente.");
 for(const row of rows){
  if(row.schemaVersion!=="0.1.0"||typeof row.sampleId!=="string"||typeof row.languageCode!=="string"||typeof row.variantTag!=="string"||typeof row.text!=="string"||typeof row.tokenizationMode!=="string")fail("Muestra fuente incompleta.");
  const variantSpec=variantSpecs.get(row.variantTag);
  if(!variantSpec||variantSpec.baseLanguage!==row.languageCode||variantSpec.tokenizationMode!==row.tokenizationMode)fail("La muestra no coincide con el idioma/variante/tokenización declarados en el registro: "+row.sampleId);
  if(map.has(row.sampleId))fail("sampleId duplicado: "+row.sampleId);
  if(row.authorship!=="assistant-generated-original-draft"||row.sourcePolicy!=="no-third-party-dataset-used"||row.reviewStatus!=="pending-native-speaker-review"||row.goldStatus!=="not-gold"||row.empiricalCorpusStatus!=="not-empirical-corpus"||row.humanAdjudicationRequired!==true||row.packageIntegration!==false||row.regionalDifferenceClaimed!==false)fail("Procedencia/estado incorrecto en "+row.sampleId);
  const candidate=spans(row.text,row.candidateWordSpans,"Candidato "+row.sampleId);
  if(JSON.stringify(candidate.map(x=>x.text))!==JSON.stringify(row.candidateWords))fail("candidateWords difiere de spans en "+row.sampleId);
  const sample={sampleId:row.sampleId,languageCode:row.languageCode,variantTag:row.variantTag,text:row.text,textSha256:sha(row.text),textUtf8ByteLength:Buffer.byteLength(row.text,"utf8"),textLengthUtf16:row.text.length,tokenizationMode:row.tokenizationMode,candidateWordSpans:candidate};
  map.set(sample.sampleId,sample);languages.add(sample.languageCode);tags.set(sample.variantTag,(tags.get(sample.variantTag)||0)+1);
 }
 if(languages.size!==30||tags.size!==97||variantSpecs.size!==97||[...tags].some(([tag,n])=>n!==2||!variantSpecs.has(tag))||[...variantSpecs.keys()].some(tag=>!tags.has(tag))||[...languages].some(code=>!registryLanguages.has(code))||[...registryLanguages].some(code=>!languages.has(code)))fail("No hay correspondencia exacta entre los 30 idiomas, las 97 variantes y sus dos muestras por variante.");
 return {map};
}
export function buildWordSegmentationReviewKit({sourceText,sourceRegistryText}){
 const source=sourceSamples(sourceText,sourceRegistryText);
 const templates=[...source.map.values()].map(s=>({
  recordType:"word-segmentation-human-review-template",schemaVersion:"1.0.0",
  sampleId:s.sampleId,languageCode:s.languageCode,variantTag:s.variantTag,
  sourceTextSha256:s.textSha256,sourceTextUtf8ByteLength:s.textUtf8ByteLength,
  sourceTextLengthUtf16:s.textLengthUtf16,sourceText:s.text,tokenizationMode:s.tokenizationMode,
  candidateWordSpans:s.candidateWordSpans,requiredIndependentReviewerCount:2,
  reviewerSlots:[{slotId:"reviewer-1",state:"awaiting-human-review"},{slotId:"reviewer-2",state:"awaiting-human-review"}],
  reviewRequirements:{decisionCodes:["accept","revise","reject"],requireIndependenceDeclaration:true,requireCompetenceEvidenceReference:true,requireReviewEvidenceReference:true,timestampFormat:"YYYY-MM-DDTHH:mm:ss.sssZ",spanOffsets:"UTF-16 code units",noPersonalIdentifiers:true},
  authorship:"assistant-generated-original-draft",goldStatus:"not-gold",empiricalCorpusStatus:"not-empirical-corpus",packageIntegration:false,gData30Effect:"none"
 }));
 const text=templates.map(x=>JSON.stringify(x)).join("\n")+"\n",bytes=Buffer.from(text,"utf8");
 const registry={schemaVersion:"1.0.0",kitId:"word-segmentation-human-review-kit-v0.1.0",createdAt:"2026-12-01",status:"empty-review-template",
  sourceFile:"../word-segmentation-97-v0.1.0/samples.jsonl",sourceFileSha256:sha(sourceText),sourceFileByteLength:Buffer.byteLength(sourceText,"utf8"),sourceRegistrySha256:sha(sourceRegistryText),
  templateFile:"review-templates.jsonl",templateCount:194,languageCount:30,variantCount:97,requiredIndependentReviewersPerSample:2,reviewerSlotsTotal:388,
  templateFileByteLength:bytes.length,templateFileSha256:createHash("sha256").update(bytes).digest("hex"),humanReviewsReceived:0,approvedGoldCount:0,
  goldStatus:"not-gold",empiricalCorpusStatus:"not-empirical-corpus",packageIntegration:false,gData30Effect:"none",
  notice:"Empty slots are not human reviews. This kit contains no approval and cannot promote samples to gold."};
 return {templates,text,registry,samples:source.map};
}
function validateReview(record,sample){
 if(!record||typeof record!=="object"||Array.isArray(record)||Object.keys(record).some(k=>!REVIEW_KEYS.has(k)))fail("La revisión contiene campos inesperados.");
 if(record.recordType!=="review"||record.schemaVersion!=="1.0.0"||record.sampleId!==sample.sampleId||record.variantTag!==sample.variantTag||record.sourceTextSha256!==sample.textSha256)fail("Revisión ligada a ID/variante/hash incorrectos.");
 if(!ref(record.reviewerReference)||!ref(record.competenceEvidenceReference)||!ref(record.reviewEvidenceReference))fail("Faltan referencias reales de revisor, competencia o evidencia.");
 if(!utc(record.reviewedAt)||record.independenceDeclaration!==true||!["accept","revise","reject"].includes(record.decision))fail("Fecha, independencia o decisión inválida.");
 if(record.decision==="reject"){if(record.wordSpans!==undefined&&(!Array.isArray(record.wordSpans)||record.wordSpans.length))fail("reject no puede incluir spans.");return {...record,wordSpans:[]};}
 const result=spans(sample.text,record.wordSpans,"Revisión "+sample.sampleId);
 if(record.decision==="accept"&&!same(result,sample.candidateWordSpans))fail("accept debe conservar exactamente los spans candidatos; usa revise para corregir.");
 return {...record,wordSpans:result};
}
function validateAdjudication(record,sample,reviews){
 if(!record||typeof record!=="object"||Array.isArray(record)||Object.keys(record).some(k=>!ADJ_KEYS.has(k)))fail("La adjudicación contiene campos inesperados.");
 if(record.recordType!=="adjudication"||record.schemaVersion!=="1.0.0"||record.sampleId!==sample.sampleId||record.variantTag!==sample.variantTag||record.sourceTextSha256!==sample.textSha256)fail("Adjudicación ligada a hash/variante incorrectos.");
 if(!ref(record.adjudicatorReference)||!ref(record.competenceEvidenceReference)||!ref(record.evidenceReference)||typeof record.reason!=="string"||record.reason.trim().length<12||record.reason.length>4000||!utc(record.adjudicatedAt))fail("Adjudicación sin competencia/evidencia/fecha/razón válida.");
 if(reviews.some(x=>x.reviewerReference===record.adjudicatorReference))fail("El adjudicador debe ser distinto de ambos revisores.");
 if(!["accept","revise","reject"].includes(record.outcome))fail("Resultado de adjudicación inválido.");
 if(record.outcome==="reject"){if(record.wordSpans!==undefined&&(!Array.isArray(record.wordSpans)||record.wordSpans.length))fail("reject adjudicado no debe incluir spans.");return {...record,wordSpans:[]};}
 const result=spans(sample.text,record.wordSpans,"Adjudicación "+sample.sampleId);
 if(record.outcome==="accept"&&!same(result,sample.candidateWordSpans))fail("accept adjudicado debe conservar los spans originales; usa revise para corregir.");
 return {...record,wordSpans:result};
}
export function auditWordSegmentationReviews({sourceText,sourceRegistryText,reviewsText="",adjudicationsText=""}){
 const kit=buildWordSegmentationReviewKit({sourceText,sourceRegistryText}),reviews=new Map(),adjudications=new Map();
 for(const row of jsonl(reviewsText,"reviews.jsonl")){
  const sample=kit.samples.get(row.sampleId);if(!sample)fail("Review de muestra desconocida: "+row.sampleId);
  const value=validateReview(row,sample),group=reviews.get(sample.sampleId)||[];
  if(group.some(x=>x.reviewerReference===value.reviewerReference)||group.length>=2)fail("Revisor duplicado o más de dos revisiones para "+sample.sampleId);
  group.push(value);reviews.set(sample.sampleId,group);
 }
 for(const row of jsonl(adjudicationsText,"adjudications.jsonl")){if(adjudications.has(row.sampleId))fail("Adjudicación duplicada: "+row.sampleId);adjudications.set(row.sampleId,row);}
 const details=[];let consensus=0,awaiting=0,needs=0,done=0;
 for(const sample of kit.samples.values()){
  const group=reviews.get(sample.sampleId)||[],adj=adjudications.get(sample.sampleId);
  const disagreement=group.length===2&&(group[0].decision!==group[1].decision||!same(group[0].wordSpans,group[1].wordSpans));
  let status;
  if(group.length<2){if(adj)fail("No se adjudica sin dos revisiones: "+sample.sampleId);status="awaiting-two-independent-reviews";awaiting++;}
  else if(!disagreement){if(adj)fail("No se adjudica un consenso: "+sample.sampleId);status="two-reviewer-consensus-awaiting-project-acceptance";consensus++;}
  else if(!adj){status="adjudication-required";needs++;}
  else{const value=validateAdjudication(adj,sample,group);status="adjudicated-awaiting-project-acceptance";done++;details.push({sampleId:sample.sampleId,languageCode:sample.languageCode,variantTag:sample.variantTag,reviewCount:2,status,adjudicationOutcome:value.outcome});continue;}
  details.push({sampleId:sample.sampleId,languageCode:sample.languageCode,variantTag:sample.variantTag,reviewCount:group.length,status});
 }
 const summarize=(key)=>{
  const groups=new Map();
  for(const item of details){
   const id=item[key],group=groups.get(id)||{
    ...(key==="variantTag"?{variantTag:id,languageCode:item.languageCode}:{languageCode:id}),
    sampleCount:0,reviewSlotsRequired:0,reviewSlotsFilled:0,independentlyReviewedSampleCount:0,
    awaitingTwoIndependentReviews:0,consensusCount:0,adjudicationRequired:0,
    adjudicatedAwaitingProjectAcceptance:0
   };
   group.sampleCount++;
   group.reviewSlotsRequired+=2;
   group.reviewSlotsFilled+=item.reviewCount;
   if(item.reviewCount===2)group.independentlyReviewedSampleCount++;
   if(item.status==="awaiting-two-independent-reviews")group.awaitingTwoIndependentReviews++;
   else if(item.status==="two-reviewer-consensus-awaiting-project-acceptance")group.consensusCount++;
   else if(item.status==="adjudication-required")group.adjudicationRequired++;
   else if(item.status==="adjudicated-awaiting-project-acceptance")group.adjudicatedAwaitingProjectAcceptance++;
   groups.set(id,group);
  }
  return [...groups.values()].map(group=>({
   ...group,
   reviewSlotsRemaining:group.reviewSlotsRequired-group.reviewSlotsFilled,
   reviewCoverageStatus:group.reviewSlotsFilled===0?"not-started":
    group.reviewSlotsFilled===group.reviewSlotsRequired?"two-independent-reviews-complete":"in-progress",
   projectAcceptancePendingSampleCount:group.consensusCount+group.adjudicationRequired+group.adjudicatedAwaitingProjectAcceptance,
   approvedGoldCount:0
  })).sort((a,b)=>{
   const left=key==="variantTag"?a.variantTag:a.languageCode;
   const right=key==="variantTag"?b.variantTag:b.languageCode;
   return left<right?-1:left>right?1:0;
  });
 };
 const coverageByVariant=summarize("variantTag");
 const coverageByLanguage=summarize("languageCode");
 if(coverageByVariant.length!==97||coverageByLanguage.length!==30)fail("La cobertura debe materializar exactamente 97 variantes y 30 idiomas.");
 return {schemaVersion:"1.0.0",status:"human-review-pending-project-acceptance",languageCount:30,variantCount:97,sampleCount:194,
  receivedReviewCount:jsonl(reviewsText,"reviews.jsonl").length,independentlyReviewedSampleCount:[...reviews.values()].filter(x=>x.length===2).length,
  consensusCount:consensus,awaitingTwoIndependentReviews:awaiting,adjudicationRequired:needs,adjudicatedAwaitingProjectAcceptance:done,
  coverageByLanguage,coverageByVariant,approvedGoldCount:0,packageIntegration:false,gData30Effect:"none",details};
}
async function safeInput(path){
 if(!path)fail("Falta ruta de entrada.");const abs=resolve(ROOT,path),rel=relative(ROOT,abs);
 if(rel===".."||rel.startsWith(".."+sep)||isAbsolute(rel))fail("La ruta debe permanecer dentro de 1/.");
 const actual=await realpath(abs),actualRel=relative(ROOT,actual);
 if(actualRel===".."||actualRel.startsWith(".."+sep)||isAbsolute(actualRel)||!(await stat(actual)).isFile())fail("La ruta real debe ser un archivo dentro de 1/.");
 return readFile(actual,"utf8");
}
async function writeKit(kit){
 const dataPath=resolve(OUTPUT,"review-templates.jsonl"),registryPath=resolve(OUTPUT,"registry.json");let data=null,registry=null;
 try{data=await readFile(dataPath,"utf8");}catch(e){if(e.code!=="ENOENT")throw e;}
 try{registry=await readFile(registryPath,"utf8");}catch(e){if(e.code!=="ENOENT")throw e;}
 const expected=JSON.stringify(kit.registry,null,2)+"\n";
 if(data!==null&&registry!==null){if(data!==kit.text||registry!==expected)fail("Kit existente divergente; no se sobrescribió.");return "already-current";}
 if(data!==null||registry!==null)fail("Kit incompleto; no se sobrescribió.");
 await mkdir(OUTPUT,{recursive:true});
 try{await writeFile(dataPath,kit.text,{flag:"wx"});await writeFile(registryPath,expected,{flag:"wx"});}catch(e){await rm(dataPath,{force:true});throw e;}
 return "created";
}
async function main(){
 const args=process.argv.slice(2);
 if(args.includes("--help")||!args.length){process.stdout.write("Crear: node scripts/word-segmentation-review-intake.mjs --create-template\nAuditar: node scripts/word-segmentation-review-intake.mjs --audit [--reviews ruta] [--adjudications ruta]\n");return;}
 const options={};for(let i=0;i<args.length;i++){const a=args[i];if(a==="--create-template"||a==="--audit"){options[a]=true;continue;}if(a==="--reviews"||a==="--adjudications"){if(!args[i+1]||args[i+1].startsWith("--"))fail("Falta valor para "+a);options[a]=args[++i];continue;}fail("Argumento desconocido: "+a);}
 if(Boolean(options["--create-template"])===Boolean(options["--audit"]))fail("Selecciona --create-template o --audit.");
 const sourceText=await readFile(resolve(SOURCE,"samples.jsonl"),"utf8"),sourceRegistryText=await readFile(resolve(SOURCE,"registry.json"),"utf8");
 const kit=buildWordSegmentationReviewKit({sourceText,sourceRegistryText});
 if(options["--create-template"]){const status=await writeKit(kit);process.stdout.write(JSON.stringify({status,templates:194,reviewerSlots:388,approvedGoldCount:0,gData30Effect:"none"},null,2)+"\n");return;}
 const reviewsText=options["--reviews"]?await safeInput(options["--reviews"]):"",adjudicationsText=options["--adjudications"]?await safeInput(options["--adjudications"]):"";
 process.stdout.write(JSON.stringify(auditWordSegmentationReviews({sourceText,sourceRegistryText,reviewsText,adjudicationsText}),null,2)+"\n");
}
if(process.argv[1]&&import.meta.url===pathToFileURL(resolve(process.argv[1])).href)main().catch(error=>{process.stderr.write("Word segmentation review intake failed: "+(error instanceof Error?error.message:String(error))+"\n");process.exitCode=1;});
