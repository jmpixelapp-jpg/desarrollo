#!/usr/bin/env node
import { createHash } from "node:crypto";
import { lstat, readFile, realpath, mkdir, writeFile } from "node:fs/promises";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { acquireSourceText } from "./observe-source-text.mjs";
import { auditOwnedWrittenCorpus } from "./audit-owned-written-corpus.mjs";
import { loadArea2SourceCorpusTargetCatalog } from "./source-corpus-target-catalog.mjs";

const HERE=dirname(fileURLToPath(import.meta.url));
const DATA=resolve(HERE,"../data/original-written-community-archive-notes-30/community-archive-notes-data115.jsonl");
const REPORT=resolve(HERE,"../reports/data115-community-archive-notes-acquisition-summary.json");
const DATASET_ID="AREA2-DATA115-ORIGINAL-COMMUNITY-ARCHIVE-NOTES-30";
const sha=value=>createHash("sha256").update(value).digest("hex");
const fail=message=>{throw new Error("DATA-115: "+message);};

async function readDataset(){
 const info=await lstat(DATA);
 if(info.isSymbolicLink()||!info.isFile()||info.size===0||info.size>4*1024*1024)
  fail("el JSONL debe ser un archivo regular, no vacío y menor de 4 MiB.");
 const directory=await realpath(dirname(DATA));
 const actual=await realpath(DATA);
 if(directory!==dirname(DATA)||actual!==DATA)
  fail("la ruta real del JSONL no coincide con la ruta autorizada.");
 const bytes=await readFile(actual);
 let decoded;
 try{decoded=new TextDecoder("utf-8",{fatal:true}).decode(bytes);}
 catch{fail("el JSONL contiene UTF-8 inválido.");}
 if(decoded.startsWith("\uFEFF"))fail("BOM UTF-8 no permitido.");
 const lines=decoded.replace(/\n+$/u,"").split("\n");
 if(lines.length!==30||lines.some(line=>!line.trim()))
  fail("se esperaban 30 líneas JSONL no vacías.");
 const records=lines.map((line,index)=>{
  try{
   const value=JSON.parse(line);
   if(!value||typeof value!=="object"||Array.isArray(value))throw new Error();
   return value;
  }catch{fail("registro JSON inválido en línea "+(index+1)+".");}
 });
 return {bytes,records};
}

function aggregate(items){
 const sum=select=>items.reduce((total,item)=>total+(select(item)||0),0);
 return {
  documents:items.length,
  completeDocuments:items.filter(item=>item.status==="complete").length,
  partialDocuments:items.filter(item=>item.status!=="complete").length,
  codePoints:sum(item=>item.signals.source.codePoints),
  graphemes:sum(item=>item.signals.graphemes.clusterCount),
  textUnits:sum(item=>item.signals.textUnits.units),
  unresolvedGraphemes:sum(item=>item.signals.textUnits.unresolvedGraphemeCount),
  scriptMismatches:items.filter(item=>item.scriptFit==="mismatch").length,
  directionMismatches:items.filter(item=>item.directionFit==="mismatch").length
 };
}

export async function prepareOriginalCommunityArchiveNotes30({writeReport=true,reportPath=REPORT}={}){
 const {bytes,records}=await readDataset();
 const catalog=await loadArea2SourceCorpusTargetCatalog();
 const languages=[...catalog.packages.keys()];
 if(languages.length!==30||catalog.targets.length!==97)
  fail("el catálogo local debe declarar 30 idiomas y 97 tags.");
 const expected=new Set(languages);
 const seenTags=new Set(),seenDocuments=new Set(),seenSources=new Set(),seenTexts=new Set();
 for(const record of records){
  const tag=record.variantTag,language=record.baseLanguage;
  if(!expected.has(language)||tag!==language)
   fail("DATA-115 debe contener únicamente los 30 tags base: "+String(tag));
  if(seenTags.has(tag))fail("tag base duplicado: "+tag);
  seenTags.add(tag);
  if(record.schemaVersion!=="1.0.0"||record.datasetId!==DATASET_ID||
    record.family!=="literary-corpus"||record.genre!=="original-community-archive-stewardship-note-115"||
    record.partition!=="development"||record.revision!==0||
    typeof record.text!=="string"||record.text.trim()!==record.text||
    Array.from(record.text).length<180)
   fail("esquema, familia, género o longitud inválida para "+tag);
  const paragraphs=record.text.split(/\r?\n\s*\r?\n/u);
  if(paragraphs.length!==3||paragraphs.some(paragraph=>Array.from(paragraph).length<45))
   fail("cada escrito debe contener tres párrafos sustanciales: "+tag);
  if(typeof record.documentId!=="string"||!record.documentId.trim()||seenDocuments.has(record.documentId)||
    typeof record.sourceId!=="string"||!record.sourceId.trim()||seenSources.has(record.sourceId))
   fail("ID de documento/fuente ausente o duplicado: "+tag);
  const textHash=sha(Buffer.from(record.text,"utf8"));
  if(seenTexts.has(textHash))fail("texto duplicado dentro del lote: "+tag);
  seenDocuments.add(record.documentId);
  seenSources.add(record.sourceId);
  seenTexts.add(textHash);
  if(record.authorshipClass!=="assistant-generated-original-project-writing"||
    record.creatorReference!=="assistant:openai-gpt-6"||record.origin!=="project-created"||
    record.humanAuthored!==false||record.thirdPartyContentUsed!==false||
    record.translationSource!==null||record.sharedSeedReference!==null||
    record.goldStatus!=="not-gold"||record.productIntakeEligible!==false||
    record.baseWritingStatus!=="original-base-language-draft"||
    Object.hasOwn(record,"variantWritingStatus"))
   fail("procedencia o clasificación sintética inválida: "+tag);
 }
 if(seenTags.size!==30||[...expected].some(tag=>!seenTags.has(tag))||
  seenDocuments.size!==30||seenSources.size!==30||seenTexts.size!==30)
  fail("la cobertura no contiene exactamente 30 idiomas base únicos.");

 // Cross-dataset audit checks ids, exact-text hashes, provenance, UTF-8 and 97 tags.
 // The audit report omits source text, spans, document IDs and source IDs.
 const inventory=await auditOwnedWrittenCorpus({writeReport:false,acquireDocuments:false});
 if(inventory.status!=="passed"||inventory.totalDocuments<30||
  inventory.uniqueDocumentIds!==inventory.totalDocuments||
  inventory.uniqueSourceIds!==inventory.totalDocuments||
  inventory.uniqueTexts!==inventory.totalDocuments)
  fail("la auditoría global de inventario/procedencia no pasó.");

 const observations=[];
 for(const record of records){
  const result=await acquireSourceText({
   language:record.baseLanguage,variantTag:record.variantTag,
   projectId:DATASET_ID,documentId:record.documentId,
   revision:record.revision,text:record.text,includeSpans:false
  });
  if(result.status!=="complete"||result.languageFit.scriptStatus==="mismatch"||
   result.languageFit.directionStatus==="mismatch")
   fail("adquisición incompleta o perfil incompatible: "+record.variantTag);
  if(result.languageFit.expectedDirection!==record.direction)
   fail("dirección declarada distinta de la esperada: "+record.variantTag);
  if(result.sourceTextIncluded!==false||result.sourceSurfacesIncluded!==false)
   fail("la observación incluyó superficies fuente.");
  observations.push({
   language:record.baseLanguage,variantTag:record.variantTag,status:result.status,
   scriptFit:result.languageFit.scriptStatus,directionFit:result.languageFit.directionStatus,
   signals:result.signals
  });
 }
 const perLanguage=records.map(record=>({
  language:record.baseLanguage,
  ...aggregate(observations.filter(item=>item.language===record.baseLanguage))
 }));
 const report={
  schemaVersion:"1.0.0",
  reportId:"AREA2-DATA115-COMMUNITY-ARCHIVE-NOTES-ACQUISITION",
  datasetId:DATASET_ID,
  datasetSha256:sha(bytes),
  datasetBytes:bytes.byteLength,
  languageCount:30,
  targetTagCount:30,
  regionalVariantDocumentCount:0,
  documentCount:30,
  completeDocuments:observations.filter(item=>item.status==="complete").length,
  partialDocuments:observations.filter(item=>item.status!=="complete").length,
  uniqueDocumentIds:seenDocuments.size,
  uniqueSourceIds:seenSources.size,
  uniqueTexts:seenTexts.size,
  previousGlobalDocuments:inventory.totalDocuments-30,
  globalInventoryDocuments:inventory.totalDocuments,
  globalInventoryLanguages:inventory.representedLanguageCount,
  globalInventoryTags:inventory.representedTagCount,
  acquisition:aggregate(observations),
  languages:perLanguage,
  provenance:{
   authorshipClass:"assistant-generated-original-project-writing",
   humanAuthored:false,thirdPartyContentUsed:false,goldStatus:"not-gold",
   nativeReviewAuthenticated:false,productIntakeEligible:false
  },
  privacy:{
   sourceTextIncluded:false,sourceSurfacesIncluded:false,
   documentIdsIncluded:false,sourceIdsIncluded:false,
   individualTextHashesIncluded:false
  },
  gateEffect:"none",
  interpretation:"not-started"
 };
 if(writeReport){
  await mkdir(dirname(resolve(reportPath)),{recursive:true});
  await writeFile(resolve(reportPath),JSON.stringify(report,null,2)+"\n","utf8");
 }
 return report;
}

if(process.argv[1]&&resolve(process.argv[1])===fileURLToPath(import.meta.url)){
 prepareOriginalCommunityArchiveNotes30().then(report=>{
  process.stdout.write(JSON.stringify({
   status:"processed",languages:report.languageCount,tags:report.targetTagCount,
   documents:report.documentCount,complete:report.completeDocuments,partial:report.partialDocuments,
   previousGlobalDocuments:report.previousGlobalDocuments,globalInventoryDocuments:report.globalInventoryDocuments,
   uniqueTexts:report.uniqueTexts,codePoints:report.acquisition.codePoints,
   graphemes:report.acquisition.graphemes,textUnits:report.acquisition.textUnits,
   unresolvedGraphemes:report.acquisition.unresolvedGraphemes,
   scriptMismatches:report.acquisition.scriptMismatches,
   directionMismatches:report.acquisition.directionMismatches,
   report:REPORT,gateEffect:"none",interpretation:"not-started"
  })+"\n");
 }).catch(error=>{
  process.stderr.write(JSON.stringify({error:error instanceof Error?error.message:String(error)})+"\n");
  process.exitCode=2;
 });
}
