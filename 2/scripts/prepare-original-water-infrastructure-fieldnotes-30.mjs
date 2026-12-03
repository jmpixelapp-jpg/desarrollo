#!/usr/bin/env node
import { createHash } from "node:crypto";
import { lstat, readFile, realpath, mkdir, writeFile } from "node:fs/promises";
import { basename, dirname, isAbsolute, relative, resolve, sep } from "node:path";
import { fileURLToPath } from "node:url";
import { acquireSourceText } from "./observe-source-text.mjs";
import { loadArea2SourceCorpusTargetCatalog } from "./source-corpus-target-catalog.mjs";

const HERE=dirname(fileURLToPath(import.meta.url));
const DATA=resolve(HERE,"../data/original-written-water-infrastructure-fieldnotes-30/water-infrastructure-fieldnotes-data107.jsonl");
const CORPUS=resolve(HERE,"../data/original-written-corpus-30");
const SHARDS=["written-corpus-30.jsonl",...Array.from({length:14},(_,i)=>"written-corpus-30-data"+(i+64)+".jsonl")];
const PRIOR=[
 "../data/original-written-supplement-30/written-diary-supplement-30-data92.jsonl",
 "../data/original-written-dialogue-supplement-30/written-dialogue-supplement-30-data93.jsonl",
 "../data/original-written-procedure-supplement-30/written-procedure-supplement-30-data94.jsonl",
 "../data/original-written-microstory-supplement-30/written-microstory-supplement-30-data95.jsonl",
 "../data/original-written-letter-supplement-30/written-letter-supplement-30-data96.jsonl",
 "../data/original-written-argumentative-essay-supplement-30/written-argumentative-essay-supplement-30-data97.jsonl",
 "../data/original-written-interview-supplement-30/written-interview-supplement-30-data98.jsonl",
 "../data/original-written-memoir-supplement-30/written-memoir-supplement-30-data99.jsonl",
 "../data/original-written-base-supplement-30/written-base-supplement-30-data100.jsonl",
 "../data/original-written-cjk-residual-supplement-30/written-cjk-residual-supplement-data101.jsonl",
 "../data/original-written-cjk-regional-supplement-30/written-cjk-regional-supplement-data102.jsonl",
 "../data/original-written-field-investigation-supplement-30/written-field-investigation-supplement-data103.jsonl",
 "../data/original-written-regional-field-supplement-30/written-regional-field-supplement-data104.jsonl",
 "../data/original-written-oral-history-supplement-30/written-oral-history-supplement-data105.jsonl"
].map(path=>resolve(HERE,path));
const REPORT=resolve(HERE,"../reports/data107-original-water-infrastructure-fieldnotes-acquisition-summary.json");
const DATASET_ID="AREA2-DATA107-ORIGINAL-WATER-INFRASTRUCTURE-FIELDNOTES-30";
const sha=value=>createHash("sha256").update(value).digest("hex");
const fail=message=>{throw new Error("DATA-107: "+message);};
const within=(root,path)=>{const value=relative(root,path);return value===""||(value!==".."&&!value.startsWith(".."+sep)&&!isAbsolute(value));};

async function readJsonl(file,maxBytes=32*1024*1024){
 const root=await realpath(dirname(file)),path=resolve(root,basename(file));
 if(!within(root,path))fail("ruta fuera del directorio autorizado.");
 const info=await lstat(path,{bigint:true});
 if(info.isSymbolicLink()||!info.isFile()||info.size===0n||info.size>BigInt(maxBytes))fail("archivo ausente, vacío, simbólico o fuera de tamaño: "+basename(file));
 const actual=await realpath(path);
 if(!within(root,actual))fail("resolución fuera del directorio.");
 const bytes=await readFile(actual);let content;
 try{content=new TextDecoder("utf-8",{fatal:true}).decode(bytes);}catch{fail("UTF-8 inválido: "+basename(file));}
 if(content.startsWith("\uFEFF"))fail("BOM no permitido: "+basename(file));
 const lines=content.replace(/\n+$/u,"").split("\n");
 if(!lines.length||lines.some(line=>!line.trim()))fail("línea JSONL vacía: "+basename(file));
 return {bytes,records:lines.map((line,index)=>{try{return JSON.parse(line);}catch{fail("JSON inválido en "+basename(file)+" línea "+(index+1));}})};
}
function aggregate(items){
 const sum=fn=>items.reduce((total,item)=>total+(Number.isFinite(fn(item))?fn(item):0),0);
 const graphemes=sum(item=>item.signals.graphemes.clusterCount),unresolved=sum(item=>item.signals.textUnits.unresolvedGraphemeCount);
 return {
  documents:items.length,completeDocuments:items.filter(item=>item.status==="complete").length,
  partialDocuments:items.filter(item=>item.status!=="complete").length,
  codePoints:sum(item=>item.signals.source.codePoints),graphemeClusters:graphemes,
  textUnits:sum(item=>item.signals.textUnits.units),
  provisionalLexiconCandidates:sum(item=>item.signals.textUnits.wordCandidates),
  unresolvedGraphemes:unresolved,
  unresolvedGraphemesPer1000Graphemes:graphemes?Number((unresolved*1000/graphemes).toFixed(2)):0,
  unresolvedRuns:sum(item=>item.signals.textUnits.unresolvedRuns),
  scriptMismatches:items.filter(item=>item.scriptFit==="mismatch").length,
  directionMismatches:items.filter(item=>item.directionFit==="mismatch").length
 };
}
export async function prepareOriginalWaterInfrastructureFieldnotes30({writeReport=true,reportPath=REPORT}={}){
 const {bytes,records}=await readJsonl(DATA,4*1024*1024);
 if(records.length!==30)fail("se esperaban exactamente 30 escritos base.");
 const catalog=await loadArea2SourceCorpusTargetCatalog();
 const targets=new Map(catalog.targets.map(item=>[item.languageTag,item]));
 const languages=[...catalog.packages.keys()];
 if(languages.length!==30||catalog.targets.length!==97)fail("el catálogo no contiene 30 idiomas y 97 tags.");
 const priorHashes=new Set(),newHashes=new Set(),documentIds=new Set(),sourceIds=new Set();
 let priorDocumentCount=0;
 for(const file of [...SHARDS.map(name=>resolve(CORPUS,name)),...PRIOR]){
  const old=await readJsonl(file);
  priorDocumentCount+=old.records.length;
  for(const record of old.records){
   if(typeof record?.text!=="string")fail("registro previo sin texto.");
   priorHashes.add(sha(Buffer.from(record.text,"utf8")));
  }
 }
 const expectedTags=new Set(languages);
 const seenTags=new Set();
 for(const record of records){
  const language=record?.baseLanguage,tag=record?.variantTag,target=targets.get(tag);
  const paragraphs=typeof record?.text==="string"?record.text.split(/\r?\n\s*\r?\n/u):[];
  if(!target||target.baseLanguage!==language||!languages.includes(language)||tag!==language)fail("se esperaba un tag base catalogado: "+String(tag));
  if(seenTags.has(tag))fail("idioma base repetido: "+tag);
  seenTags.add(tag);
  const isBase=tag===language;
  if(!isBase)fail("DATA-107 solo admite un escrito por idioma base: "+tag);
  if(record.schemaVersion!=="1.0.0"||record.datasetId!==DATASET_ID||
    record.family!=="literary-corpus"||record.genre!=="original-water-infrastructure-fieldnotes-107"||
    typeof record.text!=="string"||record.text.trim()!==record.text||
    Array.from(record.text).length<150||paragraphs.length!==3||
    paragraphs.some(paragraph=>paragraph.split(/\r?\n/u).length!==1||Array.from(paragraph).length<35))
    fail("esquema, longitud o estructura de tres párrafos inválida para "+tag);
  if(typeof record.documentId!=="string"||!record.documentId.trim()||documentIds.has(record.documentId)||
     typeof record.sourceId!=="string"||!record.sourceId.trim()||sourceIds.has(record.sourceId))fail("ID ausente o duplicado.");
  documentIds.add(record.documentId);sourceIds.add(record.sourceId);
  if(record.authorshipClass!=="assistant-generated-original-project-writing"||
     record.creatorReference!=="assistant:openai-gpt-6"||record.origin!=="project-created"||
     record.humanAuthored!==false||record.thirdPartyContentUsed!==false||
     record.translationSource!==null||record.sharedSeedReference!==null||
     record.goldStatus!=="not-gold"||record.productIntakeEligible!==false)
    fail("procedencia incompleta o alterada para "+tag);
  if(isBase){
   if(record.baseWritingStatus!=="original-base-language-draft"||Object.hasOwn(record,"variantWritingStatus"))
    fail("clasificación de escrito base inválida para "+tag);
  }else if(record.variantWritingStatus!=="original-variant-specific-draft"||Object.hasOwn(record,"baseWritingStatus"))
    fail("clasificación regional inválida para "+tag);
  const textHash=sha(Buffer.from(record.text,"utf8"));
  if(priorHashes.has(textHash)||newHashes.has(textHash))fail("texto duplicado contra corpus previo o dentro del lote para "+tag);
  newHashes.add(textHash);
 }
 if(seenTags.size!==30||[...expectedTags].some(tag=>!seenTags.has(tag))||
   documentIds.size!==30||sourceIds.size!==30||newHashes.size!==30)
  fail("la cobertura no contiene exactamente los 30 idiomas base.");
 const baseCount=records.filter(record=>record.variantTag===record.baseLanguage).length;
 if(baseCount!==30||records.length-baseCount!==0)fail("el lote debe contener 30 escritos base y ninguna variante regional.");
 const observations=[];
 for(const record of records){
  const result=await acquireSourceText({
   language:record.baseLanguage,variantTag:record.variantTag,projectId:DATASET_ID,
   documentId:record.documentId,revision:record.revision,text:record.text,includeSpans:false
  });
  if(result.status!=="complete"||result.languageFit.status==="mismatch"||
     result.languageFit.scriptStatus==="mismatch"||result.languageFit.directionStatus==="mismatch")
   fail("adquisición incompleta o perfil incompatible en "+record.variantTag);
  if(result.sourceTextIncluded!==false||result.sourceSurfacesIncluded!==false)
   fail("la observación incluyó contenido fuente.");
  if(record.direction!==result.languageFit.expectedDirection)fail("dirección no coincide en "+record.variantTag);
  observations.push({
   language:record.baseLanguage,variantTag:record.variantTag,status:result.status,
   scriptFit:result.languageFit.scriptStatus,directionFit:result.languageFit.directionStatus,
   signals:result.signals
  });
 }
 const perTag=records.map(record=>({
  language:record.baseLanguage,variantTag:record.variantTag,
  ...aggregate(observations.filter(item=>item.variantTag===record.variantTag))
 }));
 const perLanguage=languages.map(language=>({
  language,...aggregate(observations.filter(item=>item.language===language))
 }));
 const report={
  schemaVersion:"1.0.0",reportId:"AREA2-DATA107-WATER-INFRASTRUCTURE-FIELDNOTES-30-ACQUISITION",
  datasetId:DATASET_ID,datasetSha256:sha(bytes),datasetBytes:bytes.byteLength,
  languageCount:30,targetTagCount:30,baseDocumentCount:baseCount,
  regionalVariantDocumentCount:records.length-baseCount,documentCount:30,
  completeDocuments:observations.filter(item=>item.status==="complete").length,
  partialDocuments:observations.filter(item=>item.status!=="complete").length,
  uniqueDocumentIds:documentIds.size,uniqueSourceIds:sourceIds.size,uniqueTexts:newHashes.size,
  priorDocumentCount,acquisitionSignals:aggregate(observations),languages:perLanguage,tags:perTag,
  provenance:{authorshipClass:"assistant-generated-original-project-writing",humanAuthored:false,
   thirdPartyContentUsed:false,goldStatus:"not-gold",productIntakeEligible:false},
  privacy:{sourceTextIncluded:false,sourceSurfacesIncluded:false,documentIdsIncluded:false,individualTextHashesIncluded:false},
  gateEffect:"none",interpretation:"not-started"
 };
 if(writeReport){await mkdir(dirname(resolve(reportPath)),{recursive:true});await writeFile(resolve(reportPath),JSON.stringify(report,null,2)+"\n","utf8");}
 return report;
}
if(process.argv[1]&&resolve(process.argv[1])===fileURLToPath(import.meta.url)){
 prepareOriginalWaterInfrastructureFieldnotes30().then(report=>process.stdout.write(JSON.stringify({
  status:"processed",languages:report.languageCount,tags:report.targetTagCount,
  base:report.baseDocumentCount,regional:report.regionalVariantDocumentCount,
  documents:report.documentCount,complete:report.completeDocuments,partial:report.partialDocuments,
  priorDocuments:report.priorDocumentCount,uniqueTexts:report.uniqueTexts,
  codePoints:report.acquisitionSignals.codePoints,graphemes:report.acquisitionSignals.graphemeClusters,
  textUnits:report.acquisitionSignals.textUnits,unresolvedGraphemes:report.acquisitionSignals.unresolvedGraphemes,
  scriptMismatches:report.acquisitionSignals.scriptMismatches,
  directionMismatches:report.acquisitionSignals.directionMismatches,report:REPORT,gateEffect:"none"
 })+"\n")).catch(error=>{
  process.stderr.write(JSON.stringify({error:error instanceof Error?error.message:String(error)})+"\n");
  process.exitCode=2;
 });
}
