#!/usr/bin/env node
import { createHash } from "node:crypto";
import { lstat, readFile, realpath, mkdir, writeFile } from "node:fs/promises";
import { basename, dirname, isAbsolute, relative, resolve, sep } from "node:path";
import { fileURLToPath } from "node:url";
import { acquireSourceText } from "./observe-source-text.mjs";
import { loadArea2SourceCorpusTargetCatalog } from "./source-corpus-target-catalog.mjs";

const HERE = dirname(fileURLToPath(import.meta.url));
const DATA = resolve(HERE, "../data/original-written-cjk-regional-supplement-30/written-cjk-regional-supplement-data102.jsonl");
const CORPUS = resolve(HERE, "../data/original-written-corpus-30");
const SHARDS = ["written-corpus-30.jsonl", ...Array.from({length:14}, (_,i) => "written-corpus-30-data" + (64+i) + ".jsonl")];
const PRIOR = [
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
].map(path => resolve(HERE,path));
const REPORT = resolve(HERE, "../reports/data102-cjk-regional-acquisition.json");
const DATASET_ID = "AREA2-DATA102-ORIGINAL-CJK-REGIONAL-VARIANT-SUPPLEMENT";
const sha = value => createHash("sha256").update(value).digest("hex");
const fail = message => { throw new Error("DATA-102: " + message); };
const within = (root,path) => {
 const value=relative(root,path);
 return value==="" || (value!==".." && !value.startsWith(".."+sep) && !isAbsolute(value));
};
const SCRIPT_TAGS = Object.freeze({"en":"Latn","zh":"Hans","es":"Latn","fr":"Latn","de":"Latn","ru":"Cyrl","ja":"Jpan","pt":"Latn","it":"Latn","ar":"Arab","ko":"Kore","nl":"Latn","hi":"Deva","bn":"Beng","ur":"Arab","tr":"Latn","pl":"Latn","sv":"Latn","fa":"Arab","id":"Latn","vi":"Latn","el":"Grek","he":"Hebr","uk":"Cyrl","ro":"Latn","cs":"Latn","th":"Thai","da":"Latn","no":"Latn","ta":"Taml"});
const DIRECTIONS = Object.freeze({"en":"ltr","zh":"ltr","es":"ltr","fr":"ltr","de":"ltr","ru":"ltr","ja":"ltr","pt":"ltr","it":"ltr","ar":"rtl","ko":"ltr","nl":"ltr","hi":"ltr","bn":"ltr","ur":"rtl","tr":"ltr","pl":"ltr","sv":"ltr","fa":"rtl","id":"ltr","vi":"ltr","el":"ltr","he":"rtl","uk":"ltr","ro":"ltr","cs":"ltr","th":"ltr","da":"ltr","no":"ltr","ta":"ltr"});

async function readJsonl(file,maxBytes=8*1024*1024) {
 const root=await realpath(dirname(file)),path=resolve(root,basename(file));
 if(!within(root,path))fail("ruta fuera del directorio autorizado.");
 const info=await lstat(path,{bigint:true});
 if(info.isSymbolicLink()||!info.isFile()||info.size===0n||info.size>BigInt(maxBytes))fail("archivo ausente, vacío, simbólico o demasiado grande: "+basename(file));
 const actual=await realpath(path);
 if(!within(root,actual))fail("resolución fuera del directorio.");
 const bytes=await readFile(actual);
 let content;
 try { content=new TextDecoder("utf-8",{fatal:true}).decode(bytes); }
 catch { fail("UTF-8 inválido: "+basename(file)); }
 if(content.startsWith("\uFEFF"))fail("BOM no permitido.");
 const lines=content.replace(/\n+$/u,"").split("\n");
 if(!lines.length||lines.some(line=>!line.trim()))fail("línea JSONL vacía.");
 return {bytes,records:lines.map((line,index)=>{try{return JSON.parse(line);}catch{fail("JSON inválido en "+basename(file)+" línea "+(index+1));}})};
}
function aggregate(items) {
 const sum=fn=>items.reduce((total,item)=>total+(Number.isFinite(fn(item))?fn(item):0),0);
 const graphemes=sum(item=>item.signals.graphemes.clusterCount);
 const unresolved=sum(item=>item.signals.textUnits.unresolvedGraphemeCount);
 return {
  documents:items.length,
  completeDocuments:items.filter(item=>item.status==="complete").length,
  partialDocuments:items.filter(item=>item.status!=="complete").length,
  codePoints:sum(item=>item.signals.source.codePoints),
  graphemeClusters:graphemes,
  textUnits:sum(item=>item.signals.textUnits.units),
  provisionalLexiconCandidates:sum(item=>item.signals.textUnits.wordCandidates),
  unresolvedGraphemes:unresolved,
  unresolvedGraphemesPer1000Graphemes:graphemes?Number((unresolved*1000/graphemes).toFixed(2)):0,
  unresolvedGraphemesPercent:graphemes?Number((unresolved*100/graphemes).toFixed(2)):0,
  unresolvedRuns:sum(item=>item.signals.textUnits.unresolvedRuns),
  scriptMismatches:items.filter(item=>item.scriptFit==="mismatch").length,
  directionMismatches:items.filter(item=>item.directionFit==="mismatch").length
 };
}
export async function prepareCjkRegionalSupplement({writeReport=true,reportPath=REPORT}={}) {
 const {bytes,records}=await readJsonl(DATA,2*1024*1024);
 if(records.length!==10)fail("se esperaban exactamente 10 escritos regionales CJK.");
 const catalog=await loadArea2SourceCorpusTargetCatalog();
 const targets=new Map(catalog.targets.map(item=>[item.languageTag,item]));
 const expectedLanguages=["zh","ja","th"];
 const expectedTags=["zh-Hans","zh-Hant","zh-Hans-CN","zh-Hant-TW","zh-Hant-HK","zh-CN","zh-TW","zh-HK","ja-JP","th-TH"];
 const SCRIPT_BY_TAG=Object.freeze({"zh-Hans":"Hans","zh-Hant":"Hant","zh-Hans-CN":"Hans","zh-Hant-TW":"Hant","zh-Hant-HK":"Hant","zh-CN":"Hans","zh-TW":"Hant","zh-HK":"Hant","ja-JP":"Jpan","th-TH":"Thai"});
 const priorHashes=new Set(),newHashes=new Set(),documentIds=new Set(),sourceIds=new Set();
 let priorDocumentCount=0;
 for(const file of [...SHARDS.map(name=>resolve(CORPUS,name)),...PRIOR]) {
  const old=await readJsonl(file);
  priorDocumentCount+=old.records.length;
  for(const record of old.records) {
   if(typeof record?.text!=="string")fail("registro previo sin texto.");
   priorHashes.add(sha(Buffer.from(record.text,"utf8")));
  }
 }
 for(const record of records) {
  const language=record.baseLanguage;
  const target=targets.get(record.variantTag);
  const paragraphs=typeof record.text==="string"?record.text.split(/\r?\n\s*\r?\n/u):[];
  if(!expectedLanguages.includes(language)||!expectedTags.includes(record.variantTag)||!target||target.baseLanguage!==language)
   fail("falta o no coincide el tag regional: "+String(record.variantTag));
  if(record.schemaVersion!=="1.0.0"||record.datasetId!==DATASET_ID||record.family!=="literary-corpus"||
     record.genre!=="original-variant-cjk-observational-narrative-1"||typeof record.text!=="string"||record.text.trim()!==record.text||
     Array.from(record.text).length<300||paragraphs.length!==3||
     paragraphs.some(paragraph=>paragraph.split(/\r?\n/u).length!==1||Array.from(paragraph).length<20))
   fail("esquema o estructura de tres párrafos inválida para "+language);
  if(typeof record.documentId!=="string"||documentIds.has(record.documentId)||
     typeof record.sourceId!=="string"||sourceIds.has(record.sourceId))fail("ID ausente o duplicado.");
  documentIds.add(record.documentId);sourceIds.add(record.sourceId);
  if(record.variantWritingStatus!=="original-variant-specific-draft"||
     record.authorshipClass!=="assistant-generated-original-project-writing"||
     record.creatorReference!=="assistant:openai-gpt-6"||record.origin!=="project-created"||
     record.humanAuthored!==false||record.thirdPartyContentUsed!==false||
     record.translationSource!==null||record.sharedSeedReference!==null||
     record.goldStatus!=="not-gold"||record.productIntakeEligible!==false)
   fail("procedencia incompleta o alterada para "+language);
  if(record.scriptTag!==SCRIPT_BY_TAG[record.variantTag]||record.direction!=="ltr")
   fail("script o dirección no coinciden con el perfil declarado para "+language);
  const textHash=sha(Buffer.from(record.text,"utf8"));
  if(priorHashes.has(textHash)||newHashes.has(textHash))fail("texto duplicado contra corpus previo o dentro del lote para "+language);
  newHashes.add(textHash);
 }
 if(documentIds.size!==10||sourceIds.size!==10||newHashes.size!==10||
    new Set(records.map(record=>record.variantTag)).size!==10||
    expectedTags.some(tag=>records.filter(record=>record.variantTag===tag).length!==1)||
    new Set(records.map(record=>record.baseLanguage)).size!==3||
    records.filter(record=>record.baseLanguage==="zh").length!==8||
    records.filter(record=>record.baseLanguage==="ja").length!==1||
    records.filter(record=>record.baseLanguage==="th").length!==1)
  fail("la cobertura no contiene los diez tags regionales CJK requeridos.");
 const observations=[];
 for(const record of records) {
  const result=await acquireSourceText({
   language:record.baseLanguage,variantTag:record.variantTag,projectId:DATASET_ID,
   documentId:record.documentId,revision:record.revision,text:record.text,includeSpans:false
  });
  if(result.status!=="complete"||result.languageFit.status==="mismatch"||
     result.languageFit.scriptStatus==="mismatch"||result.languageFit.directionStatus==="mismatch")
   fail("adquisición incompleta o perfil incompatible en "+record.baseLanguage);
  if(result.sourceTextIncluded!==false||result.sourceSurfacesIncluded!==false)
   fail("la observación incluyó contenido fuente.");
  if(record.direction!==result.languageFit.expectedDirection)
   fail("dirección esperada no coincide en "+record.baseLanguage);
  observations.push({
   language:record.baseLanguage,variant:record.variantTag,status:result.status,
   scriptFit:result.languageFit.scriptStatus,directionFit:result.languageFit.directionStatus,
   signals:result.signals
  });
 }
 const languages=expectedLanguages.map(language=>({language,...aggregate(observations.filter(item=>item.language===language))}));
 const report={
  schemaVersion:"1.0.0",
  reportId:"AREA2-DATA102-ORIGINAL-CJK-REGIONAL-VARIANT-SUPPLEMENT-ACQUISITION",
  datasetId:DATASET_ID,
  datasetSha256:sha(bytes),
  datasetBytes:bytes.byteLength,
  languageCount:3,
  documentCount:10,
  variantCount:10,
  regionalVariantDocumentCount:10,
  completeDocuments:observations.filter(item=>item.status==="complete").length,
  partialDocuments:observations.filter(item=>item.status!=="complete").length,
  uniqueDocumentIds:documentIds.size,
  uniqueSourceIds:sourceIds.size,
  uniqueTexts:newHashes.size,
  priorDocumentCount,
  acquisitionSignals:aggregate(observations),
  languages,
  variants:expectedTags.map(variant=>({variant,...aggregate(observations.filter(item=>item.variant===variant))})),
  provenance:{authorshipClass:"assistant-generated-original-project-writing",humanAuthored:false,
   thirdPartyContentUsed:false,goldStatus:"not-gold",productIntakeEligible:false},
  privacy:{sourceTextIncluded:false,sourceSurfacesIncluded:false,documentIdsIncluded:false},
  gateEffect:"none",interpretation:"not-started"
 };
 if(writeReport){await mkdir(dirname(resolve(reportPath)),{recursive:true});await writeFile(resolve(reportPath),JSON.stringify(report,null,2)+"\n","utf8");}
 return report;
}
if(process.argv[1]&&resolve(process.argv[1])===fileURLToPath(import.meta.url)) {
 prepareCjkRegionalSupplement().then(report=>process.stdout.write(JSON.stringify({
  status:"processed",languages:report.languageCount,variants:report.variantCount,documents:report.documentCount,
  complete:report.completeDocuments,partial:report.partialDocuments,
  priorDocuments:report.priorDocumentCount,uniqueTexts:report.uniqueTexts,
  codePoints:report.acquisitionSignals.codePoints,
  graphemes:report.acquisitionSignals.graphemeClusters,
  textUnits:report.acquisitionSignals.textUnits,
  unresolvedGraphemes:report.acquisitionSignals.unresolvedGraphemes,
  scriptMismatches:report.acquisitionSignals.scriptMismatches,
  directionMismatches:report.acquisitionSignals.directionMismatches,
  report:REPORT,gateEffect:"none"
 })+"\n")).catch(error=>{
  process.stderr.write(JSON.stringify({error:error instanceof Error?error.message:String(error)})+"\n");
  process.exitCode=2;
 });
}
