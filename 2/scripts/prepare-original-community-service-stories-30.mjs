#!/usr/bin/env node
import { createHash } from "node:crypto";
import { lstat, readFile, writeFile, mkdir } from "node:fs/promises";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { acquireSourceText } from "./observe-source-text.mjs";
import { loadArea2SourceCorpusTargetCatalog } from "./source-corpus-target-catalog.mjs";
import { auditOwnedWrittenCorpus } from "./audit-owned-written-corpus.mjs";

const HERE=dirname(fileURLToPath(import.meta.url));
const DATA=resolve(HERE,"../data/original-written-community-service-stories-30/community-service-stories-data110.jsonl");
const REPORT=resolve(HERE,"../reports/data110-community-service-stories-acquisition-summary.json");
const DATASET_ID="AREA2-DATA110-ORIGINAL-COMMUNITY-SERVICE-STORIES-30";
const sha=value=>createHash("sha256").update(value).digest("hex");
const fail=message=>{throw new Error("DATA-110: "+message);};

async function readDataset(){
 const info=await lstat(DATA);
 if(info.isSymbolicLink()||!info.isFile()||info.size<=0||info.size>4*1024*1024)fail("JSONL ausente, vacío, simbólico o fuera del límite.");
 const bytes=await readFile(DATA);let source;
 try{source=new TextDecoder("utf-8",{fatal:true}).decode(bytes);}catch{fail("UTF-8 inválido.");}
 if(source.startsWith("\uFEFF"))fail("BOM UTF-8 no permitido.");
 const lines=source.replace(/\\n+$/u,"").split("\\n");
 if(!lines.length||lines.some(line=>!line.trim()))fail("línea JSONL vacía.");
 const records=lines.map((line,index)=>{try{return JSON.parse(line);}catch{fail("JSON inválido en línea "+(index+1));}});
 return {bytes,records};
}
function aggregate(items){
 const sum=fn=>items.reduce((n,item)=>n+(Number.isFinite(fn(item))?fn(item):0),0);
 return {
  documents:items.length,
  completeDocuments:items.filter(item=>item.status==="complete").length,
  partialDocuments:items.filter(item=>item.status!=="complete").length,
  codePoints:sum(item=>item.signals.source.codePoints),
  graphemeClusters:sum(item=>item.signals.graphemes.clusterCount),
  textUnits:sum(item=>item.signals.textUnits.units),
  unresolvedGraphemes:sum(item=>item.signals.textUnits.unresolvedGraphemeCount),
  unresolvedRuns:sum(item=>item.signals.textUnits.unresolvedRuns),
  scriptMismatches:items.filter(item=>item.scriptFit==="mismatch").length,
  directionMismatches:items.filter(item=>item.directionFit==="mismatch").length
 };
}
export async function prepareOriginalCommunityServiceStories30({writeReport=true,reportPath=REPORT}={}){
 const {bytes,records}=await readDataset();
 const catalog=await loadArea2SourceCorpusTargetCatalog();
 if(records.length!==30||catalog.baseLanguageCount!==30||catalog.targetVariantCount!==97)fail("cobertura esperada: 30 escritos base, 30 idiomas y catálogo de 97 tags.");
 const expected=[...catalog.packages.keys()];
 const seenLanguages=new Set(),documentIds=new Set(),sourceIds=new Set(),textHashes=new Set();
 for(const record of records){
  const language=record?.baseLanguage,paragraphs=typeof record?.text==="string"?record.text.split(/\\r?\\n\\s*\\r?\\n/u):[];
  if(!expected.includes(language)||record.variantTag!==language)fail("idioma base no catalogado o tag incorrecto: "+String(language));
  if(seenLanguages.has(language))fail("idioma duplicado: "+language);
  seenLanguages.add(language);
  if(record.schemaVersion!=="1.0.0"||record.datasetId!==DATASET_ID||
     record.family!=="literary-corpus"||record.genre!=="original-community-service-stories-110"||
     record.partition!=="development"||record.revision!==0||
     typeof record.text!=="string"||record.text.trim()!==record.text||
     Array.from(record.text).length<180||paragraphs.length!==3||
     paragraphs.some(paragraph=>paragraph.split(/\\r?\\n/u).length!==1||Array.from(paragraph).length<35))
    fail("esquema, longitud o estructura de tres párrafos inválida para "+language);
  if(typeof record.documentId!=="string"||!record.documentId.trim()||documentIds.has(record.documentId)||
     typeof record.sourceId!=="string"||!record.sourceId.trim()||sourceIds.has(record.sourceId))
    fail("ID ausente o duplicado para "+language);
  documentIds.add(record.documentId);sourceIds.add(record.sourceId);
  if(record.authorshipClass!=="assistant-generated-original-project-writing"||
     record.creatorReference!=="assistant:openai-gpt-6"||record.origin!=="project-created"||
     record.humanAuthored!==false||record.thirdPartyContentUsed!==false||
     record.translationSource!==null||record.sharedSeedReference!==null||
     record.goldStatus!=="not-gold"||record.productIntakeEligible!==false||
     record.baseWritingStatus!=="original-base-language-draft")
    fail("procedencia incompleta o no permitida para "+language);
  const hash=sha(Buffer.from(record.text,"utf8"));
  if(textHashes.has(hash))fail("texto duplicado dentro del lote: "+language);
  textHashes.add(hash);
 }
 if(seenLanguages.size!==30||expected.some(language=>!seenLanguages.has(language))||
    documentIds.size!==30||sourceIds.size!==30||textHashes.size!==30)
  fail("faltan idiomas o hay colisiones de identidad/texto.");
 const globalAudit=await auditOwnedWrittenCorpus({writeReport:false,acquireDocuments:false,catalog});
 if(globalAudit.status!=="passed")fail("la auditoría global de corpus no ha pasado.");
 const observations=[];
 for(const record of records){
  const result=await acquireSourceText({
   language:record.baseLanguage,variantTag:record.variantTag,projectId:DATASET_ID,
   documentId:record.documentId,revision:record.revision,text:record.text,
   includeSpans:false,catalog
  });
  if(!result||result.status!=="complete"||!result.languageFit||
     result.languageFit.scriptStatus==="mismatch"||
     result.languageFit.directionStatus==="mismatch"||
     result.sourceTextIncluded!==false||result.sourceSurfacesIncluded!==false)
    fail("adquisición incompleta, perfil incompatible o fuga de texto en "+record.baseLanguage);
  if(record.direction!==result.languageFit.expectedDirection)
    fail("dirección declarada no coincide en "+record.baseLanguage);
  observations.push({
   language:record.baseLanguage,variantTag:record.variantTag,status:result.status,
   scriptFit:result.languageFit.scriptStatus,directionFit:result.languageFit.directionStatus,
   signals:result.signals
  });
 }
 const perLanguage=expected.map(language=>({
  language,...aggregate(observations.filter(item=>item.language===language))
 }));
 const report={
  schemaVersion:"1.0.0",reportId:"AREA2-DATA110-COMMUNITY-SERVICE-STORIES-ACQUISITION",
  datasetId:DATASET_ID,datasetSha256:sha(bytes),datasetBytes:bytes.byteLength,
  languageCount:30,targetTagCount:30,documentCount:records.length,
  completeDocuments:observations.filter(item=>item.status==="complete").length,
  partialDocuments:observations.filter(item=>item.status!=="complete").length,
  uniqueDocumentIds:documentIds.size,uniqueSourceIds:sourceIds.size,uniqueTexts:textHashes.size,
  priorGlobalDocuments:globalAudit.totalDocuments-records.length,
  globalDocumentsAfterBatch:globalAudit.totalDocuments,
  acquisitionSignals:aggregate(observations),languages:perLanguage,
  provenance:{authorshipClass:"assistant-generated-original-project-writing",
   humanAuthored:false,thirdPartyContentUsed:false,goldStatus:"not-gold",
   nativeSpeakerReview:"not-performed"},
  privacy:{sourceTextIncluded:false,sourceSurfacesIncluded:false,
   documentIdsIncluded:false,sourceIdsIncluded:false,textHashesIncluded:false},
  gateEffect:"none",interpretation:"not-started"
 };
 if(writeReport){await mkdir(dirname(resolve(reportPath)),{recursive:true});await writeFile(resolve(reportPath),JSON.stringify(report,null,2)+"\n","utf8");}
 return report;
}
if(process.argv[1]&&resolve(process.argv[1])===fileURLToPath(import.meta.url)){
 prepareOriginalCommunityServiceStories30().then(report=>process.stdout.write(JSON.stringify({
  status:"processed",datasetId:report.datasetId,languages:report.languageCount,
  documents:report.documentCount,complete:report.completeDocuments,partial:report.partialDocuments,
  priorDocuments:report.priorGlobalDocuments,globalDocuments:report.globalDocumentsAfterBatch,
  codePoints:report.acquisitionSignals.codePoints,graphemes:report.acquisitionSignals.graphemeClusters,
  textUnits:report.acquisitionSignals.textUnits,unresolvedGraphemes:report.acquisitionSignals.unresolvedGraphemes,
  scriptMismatches:report.acquisitionSignals.scriptMismatches,
  directionMismatches:report.acquisitionSignals.directionMismatches,report:REPORT,
  gateEffect:"none"
 })+"\n")).catch(error=>{process.stderr.write(JSON.stringify({error:error instanceof Error?error.message:String(error)})+"\n");process.exitCode=2;});
}
