#!/usr/bin/env node
import {createHash} from "node:crypto";
import {lstat,readFile,realpath,mkdir,writeFile} from "node:fs/promises";
import {basename,dirname,isAbsolute,relative,resolve,sep} from "node:path";
import {fileURLToPath} from "node:url";
import {acquireSourceText} from "./observe-source-text.mjs";
import {loadArea2SourceCorpusTargetCatalog} from "./source-corpus-target-catalog.mjs";

const HERE=dirname(fileURLToPath(import.meta.url));
const DATA=resolve(HERE,"../data/original-written-field-case-supplement-30/written-field-case-supplement-30-data106.jsonl");
const PRIOR=[
 resolve(HERE,"../data/original-written-supplement-30/written-diary-supplement-30-data92.jsonl"),
 resolve(HERE,"../data/original-written-dialogue-supplement-30/written-dialogue-supplement-30-data93.jsonl"),
 resolve(HERE,"../data/original-written-procedure-supplement-30/written-procedure-supplement-30-data94.jsonl"),
 resolve(HERE,"../data/original-written-microstory-supplement-30/written-microstory-supplement-30-data95.jsonl"),
 resolve(HERE,"../data/original-written-letter-supplement-30/written-letter-supplement-30-data96.jsonl"),
 resolve(HERE,"../data/original-written-argumentative-essay-supplement-30/written-argumentative-essay-supplement-30-data97.jsonl"),
 resolve(HERE,"../data/original-written-interview-supplement-30/written-interview-supplement-30-data98.jsonl"),
 resolve(HERE,"../data/original-written-memoir-supplement-30/written-memoir-supplement-30-data99.jsonl"),
 resolve(HERE,"../data/original-written-base-supplement-30/written-base-supplement-30-data100.jsonl"),
 resolve(HERE,"../data/original-written-cjk-residual-supplement-30/written-cjk-residual-supplement-data101.jsonl"),
 resolve(HERE,"../data/original-written-cjk-regional-supplement-30/written-cjk-regional-supplement-data102.jsonl"),
 resolve(HERE,"../data/original-written-field-investigation-supplement-30/written-field-investigation-supplement-data103.jsonl"),
 resolve(HERE,"../data/original-written-regional-field-supplement-30/written-regional-field-supplement-data104.jsonl"),
 resolve(HERE,"../data/original-written-oral-history-supplement-30/written-oral-history-supplement-data105.jsonl")
];
const CORPUS=resolve(HERE,"../data/original-written-corpus-30");
const SHARDS=["written-corpus-30.jsonl",...Array.from({length:14},(_,i)=>"written-corpus-30-data"+(64+i)+".jsonl")];
const REPORT=resolve(HERE,"../reports/data106-original-field-study-case-note-acquisition.json");
const ID="AREA2-DATA106-ORIGINAL-FIELD-STUDY-CASE-NOTES";
const sha=bytes=>createHash("sha256").update(bytes).digest("hex");
const fail=message=>{throw new Error("DATA-106: "+message);};
const within=(root,path)=>{const p=relative(root,path);return p===""||(p!==".."&&!p.startsWith(".."+sep)&&!isAbsolute(p));};

async function readJsonl(file,maxBytes=4*1024*1024){
 const root=await realpath(dirname(file)),path=resolve(root,basename(file));
 if(!within(root,path))fail("ruta fuera del directorio autorizado.");
 const st=await lstat(path,{bigint:true});
 if(st.isSymbolicLink()||!st.isFile()||st.size===0n||st.size>BigInt(maxBytes))fail("archivo ausente, vacío, simbólico o demasiado grande: "+basename(file));
 const actual=await realpath(path);
 if(!within(root,actual))fail("resolución fuera del directorio.");
 const bytes=await readFile(actual);
 let text;
 try{text=new TextDecoder("utf-8",{fatal:true}).decode(bytes);}catch{fail("UTF-8 inválido: "+basename(file));}
 if(text.startsWith("\uFEFF"))fail("BOM no permitido.");
 const lines=text.replace(/\n+$/,"").split("\n");
 if(!lines.length||lines.some(line=>!line.trim()))fail("línea JSONL vacía.");
 return {bytes,records:lines.map((line,index)=>{try{return JSON.parse(line);}catch{fail("JSON inválido en "+basename(file)+" línea "+(index+1));}})};
}

const baseForTag=tag=>{const prefix=tag.split("-")[0].toLowerCase();return prefix==="nb"||prefix==="nn"?"no":prefix;};
const SCRIPT_TAGS=Object.freeze({
 en:"Latn",es:"Latn",fr:"Latn",de:"Latn",ru:"Cyrl",ja:"Jpan",pt:"Latn",it:"Latn",
 ar:"Arab",ko:"Kore",nl:"Latn",hi:"Deva",bn:"Beng",ur:"Arab",tr:"Latn",pl:"Latn",
 sv:"Latn",fa:"Arab",id:"Latn",vi:"Latn",el:"Grek",he:"Hebr",uk:"Cyrl",ro:"Latn",
 cs:"Latn",th:"Thai",da:"Latn",no:"Latn",ta:"Taml"
});
const expectedScriptTag=(language,tag)=>language==="zh"
 ?(tag.includes("Hant")||tag==="zh-TW"||tag==="zh-HK"?"Hant":"Hans")
 :SCRIPT_TAGS[language];
const aggregate=items=>{
 const sum=read=>items.reduce((total,item)=>total+(Number.isFinite(read(item))?read(item):0),0);
 const graphemes=sum(item=>item.signals.graphemes.clusterCount);
 const unknown=sum(item=>item.signals.textUnits.unresolvedGraphemeCount);
 return {
  documents:items.length,
  completeDocuments:items.filter(item=>item.status==="complete").length,
  partialDocuments:items.filter(item=>item.status!=="complete").length,
  codePoints:sum(item=>item.signals.source.codePoints),
  graphemeClusters:graphemes,
  textUnits:sum(item=>item.signals.textUnits.units),
  provisionalLexiconCandidates:sum(item=>item.signals.textUnits.wordCandidates),
  unresolvedGraphemes:unknown,
  unresolvedGraphemesPer1000Graphemes:graphemes?Number((unknown*1000/graphemes).toFixed(2)):0,
  unresolvedGraphemesPercent:graphemes?Number((unknown*100/graphemes).toFixed(2)):0,
  unresolvedRuns:sum(item=>item.signals.textUnits.unresolvedRuns),
  scriptMismatches:items.filter(item=>item.scriptFit==="mismatch").length,
  directionMismatches:items.filter(item=>item.directionFit==="mismatch").length
 };
};

export async function prepareOriginalFieldStudyCaseNotes30({writeReport=true,reportPath=REPORT}={}){
 const {bytes,records}=await readJsonl(DATA,2*1024*1024);
 if(records.length!==97)fail("se esperaban 97 notas de caso.");
 const catalog=await loadArea2SourceCorpusTargetCatalog();
 const targets=new Map(catalog.targets.map(item=>[item.languageTag,item]));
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
 for(const record of records){
  const target=targets.get(record.variantTag);
  const regional=record.variantTag!==record.baseLanguage;
  if(!target||target.baseLanguage!==record.baseLanguage||baseForTag(record.variantTag)!==record.baseLanguage)
   fail("idioma/tag inconsistente: "+String(record.variantTag));
  const expectedGenre=regional?"original-variant-field-study-case-note-1":"original-field-study-case-note-1";
  const paragraphs=typeof record.text==="string"?record.text.split(/\r?\n\s*\r?\n/):[];
  if(record.schemaVersion!=="1.0.0"||record.datasetId!==ID||record.family!=="literary-corpus"||
     record.genre!==expectedGenre||record.fieldCaseFormat!=="three-paragraph-controlled-observation-case-note"||
     typeof record.text!=="string"||record.text.trim()!==record.text||Array.from(record.text).length<150||
     paragraphs.length!==3||paragraphs.some(paragraph=>paragraph.split(/\r?\n/).length!==1||Array.from(paragraph).length<25))
   fail("esquema, género o estructura de tres párrafos inválida: "+String(record.variantTag));
  if(typeof record.documentId!=="string"||!record.documentId.trim()||documentIds.has(record.documentId)||
     typeof record.sourceId!=="string"||!record.sourceId.trim()||sourceIds.has(record.sourceId)||
     !Number.isSafeInteger(record.revision)||record.revision<1)
   fail("ID ausente/duplicado o revisión inválida.");
  documentIds.add(record.documentId);sourceIds.add(record.sourceId);
  if(record.authorshipClass!=="assistant-generated-original-project-writing"||
     record.creatorReference!=="assistant:openai-gpt-6"||record.origin!=="project-created"||
     record.humanAuthored!==false||record.thirdPartyContentUsed!==false||
     record.translationSource!==null||record.sharedSeedReference!==null||
     record.goldStatus!=="not-gold"||record.productIntakeEligible!==false)
   fail("procedencia alterada: "+record.variantTag);
  if(regional&&record.variantWritingStatus!=="original-variant-specific-draft")
   fail("falta marca regional: "+record.variantTag);
  if(!regional&&Object.hasOwn(record,"variantWritingStatus"))
   fail("tag base con marca regional.");
  const hash=sha(Buffer.from(record.text,"utf8"));
  if(priorHashes.has(hash)||newHashes.has(hash))
   fail("texto duplicado contra DATA-30/DATA-92/DATA-93/DATA-94/DATA-95/DATA-96/DATA-97/DATA-98/DATA-99/DATA-100/DATA-101/DATA-102/DATA-103/DATA-104/DATA-105 o dentro de DATA-106: "+record.variantTag);
  newHashes.add(hash);
 }
 if(documentIds.size!==97||sourceIds.size!==97||new Set(records.map(record=>record.variantTag)).size!==97||
    new Set(records.map(record=>record.baseLanguage)).size!==30||
    records.filter(record=>record.variantTag===record.baseLanguage).length!==30||
    records.filter(record=>record.variantTag!==record.baseLanguage).length!==67)
  fail("cobertura distinta de 30 idiomas/97 tags (30 base/67 regionales).");
 const observations=[];
 for(const record of records){
  const result=await acquireSourceText({
   language:record.baseLanguage,variantTag:record.variantTag,projectId:ID,
   documentId:record.documentId,revision:record.revision,text:record.text,includeSpans:false
  });
  if(result.status!=="complete"||result.languageFit.status==="mismatch"||
     result.languageFit.scriptStatus==="mismatch"||result.languageFit.directionStatus==="mismatch")
   fail("adquisición incompleta o mismatch en "+record.variantTag);
  if(result.sourceTextIncluded!==false||result.sourceSurfacesIncluded!==false)
   fail("observación expuso texto/superficies.");
  if(record.direction!==result.languageFit.expectedDirection||record.scriptTag!==expectedScriptTag(record.baseLanguage,record.variantTag))
   fail("script o dirección declarados no coinciden con el perfil lingüístico: "+record.variantTag);
  observations.push({
   language:record.baseLanguage,variant:record.variantTag,status:result.status,
   scriptFit:result.languageFit.scriptStatus,directionFit:result.languageFit.directionStatus,
   signals:result.signals
  });
 }
 const languages=[...catalog.packages.keys()].map(language=>({language,...aggregate(observations.filter(item=>item.language===language))}));
 const variants=catalog.targets.map(target=>({
  language:target.baseLanguage,variant:target.languageTag,
  ...aggregate(observations.filter(item=>item.variant===target.languageTag))
 }));
 const report={
  schemaVersion:"1.0.0",reportId:"AREA2-DATA106-ORIGINAL-FIELD-STUDY-CASE-NOTES-ACQUISITION",
  datasetId:ID,datasetSha256:sha(bytes),datasetBytes:bytes.byteLength,
  languageCount:30,variantCount:97,documentCount:97,baseDocumentCount:30,
  regionalVariantDocumentCount:67,uniqueTextCount:newHashes.size,priorDocumentCount,
  completeDocuments:observations.filter(item=>item.status==="complete").length,
  partialDocuments:observations.filter(item=>item.status!=="complete").length,
  acquisitionSignals:aggregate(observations),languages,variants,
  provenance:{
   authorshipClass:"assistant-generated-original-project-writing",humanAuthored:false,
   thirdPartyContentUsed:false,goldStatus:"not-gold",productIntakeEligible:false
  },
  privacy:{sourceTextIncluded:false,sourceSurfacesIncluded:false,documentIdsIncluded:false},
  gateEffect:"none",interpretation:"not-started"
 };
 if(writeReport){
  await mkdir(dirname(resolve(reportPath)),{recursive:true});
  await writeFile(resolve(reportPath),JSON.stringify(report,null,2)+"\n","utf8");
 }
 return report;
}

if(process.argv[1]&&resolve(process.argv[1])===fileURLToPath(import.meta.url)){
 prepareOriginalFieldStudyCaseNotes30().then(report=>process.stdout.write(JSON.stringify({
  status:"processed",languageCount:report.languageCount,variants:report.variantCount,
  documents:report.documentCount,complete:report.completeDocuments,partial:report.partialDocuments,
  priorDocuments:report.priorDocumentCount,uniqueTexts:report.uniqueTextCount,
  unresolvedGraphemes:report.acquisitionSignals.unresolvedGraphemes,
  unresolvedGraphemesPer1000:report.acquisitionSignals.unresolvedGraphemesPer1000Graphemes,
  scriptMismatches:report.acquisitionSignals.scriptMismatches,
  directionMismatches:report.acquisitionSignals.directionMismatches,
  report:REPORT,gateEffect:"none"
 })+"\n")).catch(error=>{
  process.stderr.write(JSON.stringify({error:error instanceof Error?error.message:String(error)})+"\n");
  process.exitCode=2;
 });
}
