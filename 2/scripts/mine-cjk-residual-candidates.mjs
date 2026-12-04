#!/usr/bin/env node
import { createHash } from "node:crypto";
import { lstat, readFile, realpath, mkdir, writeFile } from "node:fs/promises";
import { basename, dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { loadArea2SourceCorpusTargetCatalog } from "./source-corpus-target-catalog.mjs";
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

/**
 * Devuelve secuencias que coinciden con límites de palabras del texto de origen.
 * Puede unir segmentos consecutivos sin separadores; nunca corta un segmento ICU.
 */
function buildCjkWordBoundaryRanges(language,text,{
 minGraphemes=language==="th"?4:language==="zh"?3:2,
 maxGraphemes=6
}={}){
 if(!TARGET_LANGUAGES.includes(language)||typeof text!=="string")
  throw new TypeError("language/text no válido para límites CJK.");
 if(!Number.isSafeInteger(minGraphemes)||minGraphemes<1||
    !Number.isSafeInteger(maxGraphemes)||maxGraphemes<minGraphemes||maxGraphemes>12)
  throw new RangeError("rango de grafemas inválido para límites CJK.");
 const segmenter=new Intl.Segmenter(language,{granularity:"word"});
 const words=[...segmenter.segment(text)].filter(item=>item.isWordLike).map(item=>({
  surface:item.segment,start:item.index,end:item.index+item.segment.length
 }));
 const ranges=new Set();
 for(let start=0;start<words.length;start+=1){
  let surface="";
  for(let end=start;end<words.length;end+=1){
   if(end>start&&words[end].start!==words[end-1].end)break;
   surface+=words[end].surface;
   const graphemeCount=graphemeClusters(surface).length;
   if(graphemeCount>maxGraphemes)break;
   if(graphemeCount>=minGraphemes&&isCjkNgramCandidateAllowed(language,surface))
    ranges.add(words[start].start+":"+words[end].end);
  }
 }
 return ranges;
}

export function buildCjkWordBoundaryCandidateSpans(language,text,options={}){
 const ranges=buildCjkWordBoundaryRanges(language,text,options);
 return Object.freeze([...ranges].map(key=>{
  const [start,end]=key.split(":").map(Number);
  return Object.freeze({start,end,surface:text.slice(start,end)});
 }));
}

export function buildCjkWordBoundaryCandidates(language,text,options={}){
 return new Set(buildCjkWordBoundaryCandidateSpans(language,text,options).map(item=>item.surface));
}

/**
 * Extrae segmentos word-like completos de ICU contenidos literalmente en tramos
 * no resueltos. No combina segmentos adyacentes ni parte una palabra de ICU.
 */
export function buildCjkResidualWholeWordCandidates(language,text,unresolvedRuns,{
 maxGraphemes=24,
 icuWordSegments
}={}){
 if(!TARGET_LANGUAGES.includes(language)||typeof text!=="string"||!Array.isArray(unresolvedRuns))
  throw new TypeError("language/text/unresolvedRuns no válido para candidatos ICU.");
 if(!Number.isSafeInteger(maxGraphemes)||maxGraphemes<4||maxGraphemes>64)
  throw new RangeError("maxGraphemes fuera de rango para candidatos ICU.");
 let previousRunEnd=0;
 for(const run of unresolvedRuns){
  if(!run||!Number.isSafeInteger(run.start)||!Number.isSafeInteger(run.end)||
     run.start<previousRunEnd||run.end<=run.start||run.end>text.length||
     typeof run.surface!=="string"||text.slice(run.start,run.end)!==run.surface)
   throw new TypeError("unresolvedRuns deben estar ordenados, no superpuestos y coincidir con los offsets del texto fuente.");
  previousRunEnd=run.end;
 }
 const minGraphemes=language==="th"?4:2;
 let segments;
 if(icuWordSegments===undefined){
  segments=[...new Intl.Segmenter(language,{granularity:"word"}).segment(text)];
 }else{
  if(!Array.isArray(icuWordSegments))throw new TypeError("icuWordSegments debe ser una lista.");
  let previousEnd=0;
  segments=icuWordSegments.map(item=>{
   if(!item||!Number.isSafeInteger(item.start)||!Number.isSafeInteger(item.end)||
      item.start<previousEnd||item.end<=item.start||item.end>text.length||
      typeof item.surface!=="string"||text.slice(item.start,item.end)!==item.surface)
    throw new TypeError("icuWordSegments contiene offsets o superficies que no coinciden con el texto fuente.");
   previousEnd=item.end;
   return {index:item.start,segment:item.surface,isWordLike:true};
  });
 }
 const result=[];
 let unresolvedIndex=0;
 for(const segment of segments){
  if(!segment.isWordLike)continue;
  const start=segment.index,end=start+segment.segment.length;
  while(unresolvedIndex<unresolvedRuns.length&&unresolvedRuns[unresolvedIndex].end<=start)
   unresolvedIndex+=1;
  const unresolved=unresolvedRuns[unresolvedIndex];
  if(!unresolved||start<unresolved.start||end>unresolved.end)continue;
  const length=graphemeClusters(segment.segment).length;
  if(length<minGraphemes||length>maxGraphemes||
     !isCjkWholeWordCandidateAllowed(language,segment.segment))continue;
  result.push(Object.freeze({start,end,surface:segment.segment,graphemes:length,source:"icu-wordlike-whole-segment"}));
 }
 return Object.freeze(result);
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

/** Filtro de segmentos ICU completos; permite palabras chinas de dos grafemas,
 * que la política de n-gramas residuales v4 excluye deliberadamente. */
export function isCjkWholeWordCandidateAllowed(language,candidate){
 if(!TARGET_LANGUAGES.includes(language)||typeof candidate!=="string"||!candidate)return false;
 const clusters=graphemeClusters(candidate);
 if(!clusters.every(isLetterCluster))return false;
 if(language==="zh"){
  if(clusters.length<2)return false;
  if(ZH_CONNECTOR_START.has(clusters[0])||ZH_CONNECTOR_END.has(clusters.at(-1)))return false;
  if(new Set(["一个","一個","一些","以上","以下"]).has(candidate))return false;
 }
 if(language==="ja"){
  if(clusters.length<2)return false;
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
 maxCandidatesPerLanguage=150,maxIcuWordCandidateGraphemes=24,
 maxCandidatesPerTag=maxCandidatesPerLanguage,targetTagsByLanguage=null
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
  ["maxCandidatesPerLanguage",maxCandidatesPerLanguage,1,10000],
  ["maxCandidatesPerTag",maxCandidatesPerTag,1,10000],
  ["maxIcuWordCandidateGraphemes",maxIcuWordCandidateGraphemes,4,64]
 ])if(!Number.isSafeInteger(value)||value<min||value>max)throw new RangeError(name+" fuera de rango.");
 if(minNgramGraphemes>maxNgramGraphemes)throw new RangeError("rango n-grama invertido.");
 if(!Number.isSafeInteger(holdoutBucket)||holdoutBucket<0||holdoutBucket>=partitionCount)throw new RangeError("holdoutBucket inválido.");
 const seenIds=new Set();
 const createState=()=>({
  documents:0,trainDocuments:0,holdoutDocuments:0,candidates:new Map(),
  wholeWordCandidates:new Map(),partialDocuments:0
 });
 const tagLists=new Map(TARGET_LANGUAGES.map(language=>{
  const configured=targetTagsByLanguage===null?null:targetTagsByLanguage?.[language];
  if(targetTagsByLanguage!==null&&(!Array.isArray(configured)||configured.length===0||
     configured.some(tag=>typeof tag!=="string"||!tag.trim()||
      (tag!==language&&!tag.startsWith(language+"-")))||
     new Set(configured).size!==configured.length)){
   throw new TypeError("El registro de tags CJK no es válido para "+language+".");
  }
  return [language,configured??[language]];
 }));
 const states=new Map(TARGET_LANGUAGES.map(language=>[language,createState()]));
 const statesByTag=new Map([...tagLists.entries()].flatMap(([language,tags])=>
  tags.map(tag=>[tag,{...createState(),tag,baseLanguage:language}])
 ));
 for(const document of documents){
  if(!document||typeof document!=="object"||!TARGET_LANGUAGES.includes(document.language)||
     typeof document.documentId!=="string"||!document.documentId.trim()||
     typeof document.text!=="string"||!document.text.trim())throw new TypeError("Documento CJK inválido.");
  if(seenIds.has(document.documentId))throw new Error("documentId duplicado: "+document.documentId);
  seenIds.add(document.documentId);
  const variantTag=document.variantTag??document.language;
  if(typeof variantTag!=="string"||!tagLists.get(document.language).includes(variantTag))
   throw new TypeError("variantTag CJK ausente o no registrado para "+document.language+".");
  const state=states.get(document.language);
  const tagState=statesByTag.get(variantTag);
  const observation=observeNarrativeTextUnits({
   projectId:"AREA2-CJK-RESIDUAL-NGRAM-MINER",
   documentId:document.documentId,
   revision:Number.isSafeInteger(document.revision)&&document.revision>=0?document.revision:0,
   language:document.language,
   text:document.text
  });
  state.documents+=1;
  tagState.documents+=1;
  if(observation.status!=="complete"){
   state.partialDocuments+=1;
   tagState.partialDocuments+=1;
   continue;
  }
  const isHoldout=stableDocumentBucket(document.documentId,partitionCount)===holdoutBucket;
  if(isHoldout){
   state.holdoutDocuments+=1;
   tagState.holdoutDocuments+=1;
  }else{
   state.trainDocuments+=1;
   tagState.trainDocuments+=1;
  }
  const perDocument=new Map();
  const perDocumentWholeWords=new Map();
  const languageMinimum=document.language==="th"?Math.max(4,minNgramGraphemes):
   document.language==="zh"?Math.max(3,minNgramGraphemes):minNgramGraphemes;
  const wholeWordSpans=buildCjkResidualWholeWordCandidates(document.language,document.text,observation.unresolvedRuns,{
   maxGraphemes:maxIcuWordCandidateGraphemes,
   icuWordSegments:observation.icuWordSegments
  });
  for(const span of wholeWordSpans){
   perDocumentWholeWords.set(span.surface,(perDocumentWholeWords.get(span.surface)||0)+1);
  }
  const wordBoundaryRanges=buildCjkWordBoundaryRanges(document.language,document.text,{
   minGraphemes:languageMinimum,maxGraphemes:maxNgramGraphemes
  });
  for(const run of observation.unresolvedRuns){
   const segments=[...GRAPHEME_SEGMENTER.segment(run.surface)];
   const clusters=segments.map(item=>item.segment);
   for(let n=languageMinimum;n<=maxNgramGraphemes;n+=1){
    for(let i=0;i+n<=clusters.length;i+=1){
     const candidate=clusters.slice(i,i+n).join("");
     const start=run.start+segments[i].index;
     const end=run.start+segments[i+n-1].index+segments[i+n-1].segment.length;
     if(!isCjkNgramCandidateAllowed(document.language,candidate)||
        !wordBoundaryRanges.has(start+":"+end))continue;
     perDocument.set(candidate,(perDocument.get(candidate)||0)+1);
    }
   }
  }
  for(const candidateState of [state,tagState]){
   for(const [candidate,occurrences] of perDocument){
    const item=candidateState.candidates.get(candidate)||{trainDocuments:0,trainOccurrences:0,holdoutDocuments:0,holdoutOccurrences:0};
    if(isHoldout){item.holdoutDocuments+=1;item.holdoutOccurrences+=occurrences;}
    else{item.trainDocuments+=1;item.trainOccurrences+=occurrences;}
    candidateState.candidates.set(candidate,item);
   }
   for(const [candidate,occurrences] of perDocumentWholeWords){
    const item=candidateState.wholeWordCandidates.get(candidate)||{trainDocuments:0,trainOccurrences:0,holdoutDocuments:0,holdoutOccurrences:0};
    if(isHoldout){item.holdoutDocuments+=1;item.holdoutOccurrences+=occurrences;}
    else{item.trainDocuments+=1;item.trainOccurrences+=occurrences;}
    candidateState.wholeWordCandidates.set(candidate,item);
   }
  }
 }
 const formatState=(state,limit)=>{
  const eligible=(source)=>[...source.entries()].filter(([,item])=>
   item.trainDocuments>=minTrainDocuments&&item.trainOccurrences>=minTrainOccurrences&&
   item.holdoutDocuments>=minHoldoutDocuments&&item.holdoutOccurrences>=minHoldoutOccurrences
  ).map(([surface,item])=>({surface,...item}))
   .sort((a,b)=>b.holdoutDocuments-a.holdoutDocuments||b.trainDocuments-a.trainDocuments||
    b.trainOccurrences-a.trainOccurrences||a.surface.localeCompare(b.surface))
   .slice(0,limit);
  const candidates=eligible(state.candidates);
  const wholeWordCandidates=eligible(state.wholeWordCandidates);
  return {
   documents:state.documents,trainDocuments:state.trainDocuments,
   holdoutDocuments:state.holdoutDocuments,partialDocuments:state.partialDocuments,
   eligibleCandidateCount:candidates.length,candidates,
   eligibleWholeWordCandidateCount:wholeWordCandidates.length,wholeWordCandidates
  };
 };
 const languages=TARGET_LANGUAGES.map(language=>({
  language,...formatState(states.get(language),maxCandidatesPerLanguage)
 }));
 const byTag=[...statesByTag.values()].sort((a,b)=>a.tag.localeCompare(b.tag)).map(state=>({
  tag:state.tag,baseLanguage:state.baseLanguage,...formatState(state,maxCandidatesPerTag)
 }));
 return {
  schemaVersion:"1.0.0",algorithm:"document-partitioned-unresolved-run-ngram-mining-v5-icu-wordlike-whole-segments-plus-v4-exact-source-span-ngram",
  partition:{method:"sha256(documentId) first-32-bits modulo partitionCount",partitionCount,holdoutBucket},
  thresholds:{minNgramGraphemes,maxNgramGraphemes,languageMinimums:{zh:Math.max(3,minNgramGraphemes),ja:minNgramGraphemes,th:Math.max(4,minNgramGraphemes)},minTrainDocuments,minTrainOccurrences,
   minHoldoutDocuments,minHoldoutOccurrences,maxCandidatesPerLanguage,maxCandidatesPerTag,maxIcuWordCandidateGraphemes},
  languages,byTag,
  policy:{automaticLexiconInsertion:false,manualReviewRequired:true,partialDocumentsExcluded:true,
   fullSourceDocumentsIncluded:false,candidateSurfacesAreSourceDerived:true,
   candidateMustAlignWithSourceWordBoundaries:true,wholeWordCandidatesRequireExactIcuWordlikeSegments:true,
   wholeWordCandidateSource:"Intl.Segmenter language word-like segments fully contained in unresolved runs",
   wordBoundaryMethod:"Intl.Segmenter language word boundaries; adjacent contiguous word-like segments may combine"}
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
 "data/original-written-water-infrastructure-fieldnotes-30/water-infrastructure-fieldnotes-data107.jsonl",
 "data/original-written-community-archive-restoration-notes-30/community-archive-restoration-notes-data136.jsonl",
 "data/original-written-community-service-stories-30/community-service-stories-data110.jsonl"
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
 const catalog=await loadArea2SourceCorpusTargetCatalog();
 const targetTagsByLanguage=Object.fromEntries(TARGET_LANGUAGES.map(language=>[
  language,[...catalog.packages.get(language).targetVariantTags]
 ]));
 for(const file of CORPUS_FILES){
  const records=await readJsonl(file);
  sourceFiles.push({path:file,records:records.length});
  for(const record of records){
   if(!TARGET_LANGUAGES.includes(record?.baseLanguage))continue;
   if(seen.has(record.documentId))fail("documentId duplicado en corpus: "+record.documentId);
   seen.add(record.documentId);
   const validTags=targetTagsByLanguage[record.baseLanguage];
   const variantTag=record.variantTag??record.baseLanguage;
   if(!validTags.includes(variantTag))fail("variantTag CJK no registrado para "+record.baseLanguage+": "+variantTag);
   documents.push({language:record.baseLanguage,variantTag,documentId:record.documentId,revision:record.revision,text:record.text});
  }
 }
 const result=mineCjkResidualNgramCandidates(documents,{targetTagsByLanguage});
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
   suggestions:item.candidates.slice(0,20),
   eligibleWholeWordCandidates:item.eligibleWholeWordCandidateCount,
   wholeWordSuggestions:item.wholeWordCandidates.slice(0,20)})),
  byTag:report.byTag.map(item=>({tag:item.tag,documents:item.documents,train:item.trainDocuments,
   holdout:item.holdoutDocuments,eligibleCandidates:item.eligibleCandidateCount,
   eligibleWholeWordCandidates:item.eligibleWholeWordCandidateCount})),
  report:REPORT,automaticLexiconInsertion:false
 })+"\n")).catch(error=>{
  process.stderr.write((error instanceof Error?error.message:String(error))+"\n");
  process.exitCode=2;
 });
}
