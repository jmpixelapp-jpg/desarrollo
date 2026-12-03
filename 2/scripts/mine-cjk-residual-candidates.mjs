#!/usr/bin/env node
import { createHash } from "node:crypto";
import { lstat, readFile, realpath, mkdir, writeFile } from "node:fs/promises";
import { basename, dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { observeNarrativeTextUnits } from "../dist/index.js";

const HERE=dirname(fileURLToPath(import.meta.url));
const REPORT=resolve(HERE,"../reports/cjk-residual-ngram-candidates.json");
const TARGET_LANGUAGES=Object.freeze(["zh","ja","th"]);
const GRAPHEME_SEGMENTER=new Intl.Segmenter("und",{granularity:"grapheme"});
const fail=message=>{throw new Error("CJK residual miner: "+message);};

export function stableDocumentBucket(documentId,partitionCount=5){
 if(typeof documentId!=="string"||!documentId.trim())throw new TypeError("documentId inválido.");
 if(!Number.isSafeInteger(partitionCount)||partitionCount<2||partitionCount>100)throw new RangeError("partitionCount inválido.");
 return Number.parseInt(createHash("sha256").update(documentId,"utf8").digest("hex").slice(0,8),16)%partitionCount;
}

function graphemeClusters(value){
 return Array.from(GRAPHEME_SEGMENTER.segment(value),item=>item.segment);
}
function isLetterCluster(cluster){
 return /^\p{L}/u.test(cluster);
}
const ZH_CONNECTOR_START=new Set(["的","了","在","是","和","与","把","被","为","于","从","向","对","将","而","但","或","如","若","一"]);
const ZH_CONNECTOR_END=new Set(["的","了","着","过","吗","呢","吧","啊","在","也","就","而","与","和","把","被","一"]);
export function isCjkNgramCandidateAllowed(language,candidate){
 if(!TARGET_LANGUAGES.includes(language)||typeof candidate!=="string"||!candidate)return false;
 const clusters=graphemeClusters(candidate);
 if(!clusters.every(isLetterCluster))return false;
 if(language==="zh"){
  if(clusters.length<3)return false;
  if(ZH_CONNECTOR_START.has(clusters[0])||ZH_CONNECTOR_END.has(clusters.at(-1)))return false;
  if(new Set(["上的","了一","再把","一个","一個"]).has(candidate))return false;
 }
 if(language==="ja"){
  const lexicalCluster=cluster=>/[\p{Script=Han}\p{Script=Katakana}]/u.test(cluster);
  if(!lexicalCluster(clusters[0])||!lexicalCluster(clusters.at(-1)))return false;
 }
 if(language==="th"&&clusters.length<4)return false;
 return true;
}

/**
 * Minería conservadora de secuencias recurrentes en unresolved-script-run.
 * Mantiene documentos completos en una partición documental determinista;
 * nunca introduce automáticamente los candidatos en el léxico de producción.
 */
export function mineCjkResidualNgramCandidates(documents,{
 minNgramGraphemes=2,maxNgramGraphemes=6,partitionCount=5,holdoutBucket=0,
 minTrainDocuments=3,minTrainOccurrences=6,minHoldoutDocuments=2,minHoldoutOccurrences=2,
 maxCandidatesPerLanguage=150
}={}){
 if(!Array.isArray(documents))throw new TypeError("documents debe ser una lista.");
 for(const [name,value,min,max] of [
  ["minNgramGraphemes",minNgramGraphemes,2,5],
  ["maxNgramGraphemes",maxNgramGraphemes,2,8],
  ["partitionCount",partitionCount,2,100],
  ["minTrainDocuments",minTrainDocuments,1,1000000],
  ["minTrainOccurrences",minTrainOccurrences,1,1000000],
  ["minHoldoutDocuments",minHoldoutDocuments,1,1000000],
  ["minHoldoutOccurrences",minHoldoutOccurrences,1,1000000],
  ["maxCandidatesPerLanguage",maxCandidatesPerLanguage,1,10000]
 ])if(!Number.isSafeInteger(value)||value<min||value>max)throw new RangeError(name+" fuera de rango.");
 if(minNgramGraphemes>maxNgramGraphemes)throw new RangeError("rango n-grama invertido.");
 if(!Number.isSafeInteger(holdoutBucket)||holdoutBucket<0||holdoutBucket>=partitionCount)throw new RangeError("holdoutBucket inválido.");
 const seenIds=new Set();
 const states=new Map(TARGET_LANGUAGES.map(language=>[language,{
  documents:0,trainDocuments:0,holdoutDocuments:0,candidates:new Map(),partialDocuments:0
 }]));
 for(const document of documents){
  if(!document||typeof document!=="object"||!TARGET_LANGUAGES.includes(document.language)||
     typeof document.documentId!=="string"||!document.documentId.trim()||
     typeof document.text!=="string"||!document.text.trim())throw new TypeError("Documento CJK inválido.");
  if(seenIds.has(document.documentId))throw new Error("documentId duplicado: "+document.documentId);
  seenIds.add(document.documentId);
  const state=states.get(document.language);
  const observation=observeNarrativeTextUnits({
   projectId:"AREA2-CJK-RESIDUAL-NGRAM-MINER",
   documentId:document.documentId,
   revision:Number.isSafeInteger(document.revision)&&document.revision>=0?document.revision:0,
   language:document.language,
   text:document.text
  });
  state.documents+=1;
  if(observation.status!=="complete"){state.partialDocuments+=1;continue;}
  const isHoldout=stableDocumentBucket(document.documentId,partitionCount)===holdoutBucket;
  if(isHoldout)state.holdoutDocuments+=1;else state.trainDocuments+=1;
  const perDocument=new Map();
  for(const run of observation.unresolvedRuns){
   const clusters=graphemeClusters(run.surface);
   const languageMinimum=document.language==="th"?Math.max(4,minNgramGraphemes):
    document.language==="zh"?Math.max(3,minNgramGraphemes):minNgramGraphemes;
   for(let n=languageMinimum;n<=maxNgramGraphemes;n+=1){
    for(let i=0;i+n<=clusters.length;i+=1){
     const candidate=clusters.slice(i,i+n).join("");
     if(!isCjkNgramCandidateAllowed(document.language,candidate))continue;
     const evidence=perDocument.get(candidate)||{occurrences:0,leftContexts:new Set(),rightContexts:new Set()};
     evidence.occurrences+=1;
     evidence.leftContexts.add(clusters[i-1]||"^");
     evidence.rightContexts.add(clusters[i+n]||"$");
     perDocument.set(candidate,evidence);
    }
   }
  }
  for(const [candidate,evidence] of perDocument){
   const item=state.candidates.get(candidate)||{
    trainDocuments:0,trainOccurrences:0,holdoutDocuments:0,holdoutOccurrences:0,
    trainLeftContexts:new Set(),trainRightContexts:new Set(),holdoutLeftContexts:new Set(),holdoutRightContexts:new Set()
   };
   if(isHoldout){
    item.holdoutDocuments+=1;item.holdoutOccurrences+=evidence.occurrences;
    for(const value of evidence.leftContexts)item.holdoutLeftContexts.add(value);
    for(const value of evidence.rightContexts)item.holdoutRightContexts.add(value);
   }else{
    item.trainDocuments+=1;item.trainOccurrences+=evidence.occurrences;
    for(const value of evidence.leftContexts)item.trainLeftContexts.add(value);
    for(const value of evidence.rightContexts)item.trainRightContexts.add(value);
   }
   state.candidates.set(candidate,item);
  }
 }
 const languages=TARGET_LANGUAGES.map(language=>{
  const state=states.get(language);
  const candidates=[...state.candidates.entries()].filter(([,item])=>
   item.trainDocuments>=minTrainDocuments&&item.trainOccurrences>=minTrainOccurrences&&
   item.holdoutDocuments>=minHoldoutDocuments&&item.holdoutOccurrences>=minHoldoutOccurrences
  ).map(([surface,item])=>{
   const trainDocumentSupportRate=Number((item.trainDocuments/Math.max(1,state.trainDocuments)).toFixed(6));
   const holdoutDocumentSupportRate=Number((item.holdoutDocuments/Math.max(1,state.holdoutDocuments)).toFixed(6));
   const leftContextDiversity=item.trainLeftContexts.size+item.holdoutLeftContexts.size;
   const rightContextDiversity=item.trainRightContexts.size+item.holdoutRightContexts.size;
   const contextDiversity=Math.min(1,(leftContextDiversity+rightContextDiversity)/8);
   const score=Number((0.35*trainDocumentSupportRate+0.45*holdoutDocumentSupportRate+0.20*contextDiversity).toFixed(6));
   const evidenceTier=item.trainDocuments>=6&&item.holdoutDocuments>=3&&
    leftContextDiversity>=3&&rightContextDiversity>=3?"recurrent-diverse":
    item.trainDocuments>=minTrainDocuments&&item.holdoutDocuments>=minHoldoutDocuments?"recurrent":"exploratory";
   return {surface,trainDocuments:item.trainDocuments,trainOccurrences:item.trainOccurrences,
    holdoutDocuments:item.holdoutDocuments,holdoutOccurrences:item.holdoutOccurrences,
    trainDocumentSupportRate,holdoutDocumentSupportRate,leftContextDiversity,rightContextDiversity,
    contextDiversityScore:Number(contextDiversity.toFixed(6)),rankScore:score,evidenceTier};
  })
   .sort((a,b)=>b.rankScore-a.rankScore||b.holdoutDocuments-a.holdoutDocuments||
    b.trainDocuments-a.trainDocuments||b.trainOccurrences-a.trainOccurrences||a.surface.localeCompare(b.surface))
   .slice(0,maxCandidatesPerLanguage);
  return {
   language,documents:state.documents,trainDocuments:state.trainDocuments,
   holdoutDocuments:state.holdoutDocuments,partialDocuments:state.partialDocuments,
   eligibleCandidateCount:candidates.length,candidates
  };
 });
 return {
  schemaVersion:"1.0.0",algorithm:"document-partitioned-unresolved-run-grapheme-ngram-mining-v3-context-diversity-ranking",
  partition:{method:"sha256(documentId) first-32-bits modulo partitionCount",partitionCount,holdoutBucket},
  thresholds:{minNgramGraphemes,maxNgramGraphemes,languageMinimums:{zh:Math.max(3,minNgramGraphemes),ja:minNgramGraphemes,th:Math.max(4,minNgramGraphemes)},minTrainDocuments,minTrainOccurrences,
   minHoldoutDocuments,minHoldoutOccurrences,maxCandidatesPerLanguage},
  languages,
  policy:{automaticLexiconInsertion:false,manualReviewRequired:true,partialDocumentsExcluded:true,
   fullSourceDocumentsIncluded:false,candidateSurfacesAreSourceDerived:true,contextCountsOnly:true,rankingUsesDocumentSupportAndContextDiversity:true}
 };
}

const CORPUS_FILES=[
 "data/original-written-corpus-30/written-corpus-30.jsonl",
 ...Array.from({length:14},(_,i)=>"data/original-written-corpus-30/written-corpus-30-data"+(64+i)+".jsonl"),
 "data/original-written-supplement-30/written-diary-supplement-30-data92.jsonl",
 "data/original-written-dialogue-supplement-30/written-dialogue-supplement-30-data93.jsonl",
 "data/original-written-procedure-supplement-30/written-procedure-supplement-30-data94.jsonl",
 "data/original-written-microstory-supplement-30/written-microstory-supplement-30-data95.jsonl",
 "data/original-written-letter-supplement-30/written-letter-supplement-30-data96.jsonl",
 "data/original-written-argumentative-essay-supplement-30/written-argumentative-essay-supplement-30-data97.jsonl",
 "data/original-written-interview-supplement-30/written-interview-supplement-30-data98.jsonl",
 "data/original-written-memoir-supplement-30/written-memoir-supplement-30-data99.jsonl",
 "data/original-written-base-supplement-30/written-base-supplement-30-data100.jsonl",
 "data/original-written-cjk-residual-supplement-30/written-cjk-residual-supplement-data101.jsonl",
 "data/original-written-cjk-regional-supplement-30/written-cjk-regional-supplement-data102.jsonl",
 "data/original-written-field-investigation-supplement-30/written-field-investigation-supplement-data103.jsonl",
 "data/original-written-regional-field-supplement-30/written-regional-field-supplement-data104.jsonl",
 "data/original-written-oral-history-supplement-30/written-oral-history-supplement-data105.jsonl",
 "data/original-written-soundscape-supplement-30/soundscape-supplement-data106.jsonl",
 "data/original-written-soundscape-supplement-30/soundscape-supplement-data106.jsonl"
];

async function readJsonl(file){
 const absolute=resolve(HERE,"..",file),root=await realpath(dirname(absolute));
 const info=await lstat(absolute);
 if(info.isSymbolicLink()||!info.isFile()||info.size<=0||info.size>32*1024*1024)fail("archivo de corpus inseguro o fuera de tamaño: "+file);
 const actual=await realpath(absolute);
 if(dirname(actual)!==root)fail("ruta de corpus resuelta fuera de su directorio: "+file);
 const text=new TextDecoder("utf-8",{fatal:true}).decode(await readFile(actual));
 if(text.startsWith("\uFEFF"))fail("BOM no permitido: "+file);
 return text.trimEnd().split("\n").filter(Boolean).map((line,index)=>{
  try{return JSON.parse(line);}catch{fail("JSONL inválido: "+file+" línea "+(index+1));}
 });
}

export async function runCjkResidualMiner({writeReport=true,reportPath=REPORT}={}){
 const documents=[],seen=new Set(),sourceFiles=[];
 for(const file of CORPUS_FILES){
  const records=await readJsonl(file);
  sourceFiles.push({path:file,records:records.length});
  for(const record of records){
   if(!TARGET_LANGUAGES.includes(record?.baseLanguage))continue;
   if(seen.has(record.documentId))fail("documentId duplicado en corpus: "+record.documentId);
   seen.add(record.documentId);
   documents.push({language:record.baseLanguage,documentId:record.documentId,revision:record.revision,text:record.text});
  }
 }
 const result=mineCjkResidualNgramCandidates(documents);
 const report={
  ...result,
  reportId:"AREA2-CJK-RESIDUAL-NGRAM-CANDIDATES",
  generatedAt:new Date().toISOString(),
  sourceDocumentCount:documents.length,
  sourceFileCount:sourceFiles.length,
  sourceFiles,
  privacy:{fullSourceTextIncluded:false,documentIdsIncluded:false,candidateSurfacesAreSourceDerived:true},
  gateEffect:"none",interpretation:"not-started"
 };
 if(writeReport){await mkdir(dirname(resolve(reportPath)),{recursive:true});await writeFile(resolve(reportPath),JSON.stringify(report,null,2)+"\n","utf8");}
 return report;
}

if(process.argv[1]&&resolve(process.argv[1])===fileURLToPath(import.meta.url)){
 runCjkResidualMiner().then(report=>process.stdout.write(JSON.stringify({
  sourceDocuments:report.sourceDocumentCount,
  languages:report.languages.map(item=>({language:item.language,documents:item.documents,
   train:item.trainDocuments,holdout:item.holdoutDocuments,eligibleCandidates:item.eligibleCandidateCount,
   suggestions:item.candidates.slice(0,20)})),
  report:REPORT,automaticLexiconInsertion:false
 })+"\n")).catch(error=>{
  process.stderr.write((error instanceof Error?error.message:String(error))+"\n");
  process.exitCode=2;
 });
}
