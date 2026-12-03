#!/usr/bin/env node
import {createHash} from "node:crypto";
import {lstat,readFile,realpath,mkdir,writeFile} from "node:fs/promises";
import {basename,dirname,isAbsolute,relative,resolve,sep} from "node:path";
import {fileURLToPath} from "node:url";
import {acquireSourceText} from "./observe-source-text.mjs";
import {loadArea2SourceCorpusTargetCatalog} from "./source-corpus-target-catalog.mjs";
const HERE=dirname(fileURLToPath(import.meta.url));
const DATA=resolve(HERE,"../data/original-written-argumentative-essay-supplement-30/written-argumentative-essay-supplement-30-data97.jsonl");
const PRIOR=[
 resolve(HERE,"../data/original-written-supplement-30/written-diary-supplement-30-data92.jsonl"),
 resolve(HERE,"../data/original-written-dialogue-supplement-30/written-dialogue-supplement-30-data93.jsonl"),
 resolve(HERE,"../data/original-written-procedure-supplement-30/written-procedure-supplement-30-data94.jsonl"),
 resolve(HERE,"../data/original-written-microstory-supplement-30/written-microstory-supplement-30-data95.jsonl"),
 resolve(HERE,"../data/original-written-letter-supplement-30/written-letter-supplement-30-data96.jsonl")
];
const CORPUS=resolve(HERE,"../data/original-written-corpus-30");
const SHARDS=["written-corpus-30.jsonl",...Array.from({length:14},(_,i)=>"written-corpus-30-data"+(64+i)+".jsonl")];
const REPORT=resolve(HERE,"../reports/data97-original-argumentative-essay-supplement-acquisition.json");
const ID="AREA2-DATA97-ORIGINAL-ARGUMENTATIVE-ESSAY-SUPPLEMENT",sha=b=>createHash("sha256").update(b).digest("hex"),fail=m=>{throw new Error("DATA-97: "+m)};
const within=(root,path)=>{const p=relative(root,path);return p===""||(p!==".."&&!p.startsWith(".."+sep)&&!isAbsolute(p));};
async function readJsonl(file,maxBytes=4*1024*1024){
 const root=await realpath(dirname(file)),path=resolve(root,basename(file));
 if(!within(root,path))fail("ruta fuera del directorio autorizado.");
 const st=await lstat(path,{bigint:true});
 if(st.isSymbolicLink()||!st.isFile()||st.size===0n||st.size>BigInt(maxBytes))fail("archivo ausente, vacío, simbólico o demasiado grande: "+basename(file));
 const actual=await realpath(path);if(!within(root,actual))fail("resolución fuera del directorio.");
 const bytes=await readFile(actual);let text;
 try{text=new TextDecoder("utf-8",{fatal:true}).decode(bytes);}catch{fail("UTF-8 inválido: "+basename(file));}
 if(text.startsWith("\uFEFF"))fail("BOM no permitido.");
 const lines=text.replace(/\n+$/,"").split("\n");
 if(!lines.length||lines.some(x=>!x.trim()))fail("línea JSONL vacía.");
 return {bytes,records:lines.map((line,i)=>{try{return JSON.parse(line);}catch{fail("JSON inválido en "+basename(file)+" línea "+(i+1));}})};
}
const baseForTag=tag=>{const p=tag.split("-")[0].toLowerCase();return p==="nb"||p==="nn"?"no":p;};
const aggregate=items=>{
 const sum=f=>items.reduce((n,x)=>n+(Number.isFinite(f(x))?f(x):0),0);
 const graphemes=sum(x=>x.signals.graphemes.clusterCount),unknown=sum(x=>x.signals.textUnits.unresolvedGraphemeCount);
 return {documents:items.length,completeDocuments:items.filter(x=>x.status==="complete").length,partialDocuments:items.filter(x=>x.status!=="complete").length,
 codePoints:sum(x=>x.signals.source.codePoints),graphemeClusters:graphemes,textUnits:sum(x=>x.signals.textUnits.units),
 provisionalLexiconCandidates:sum(x=>x.signals.textUnits.wordCandidates),
 unresolvedGraphemes:unknown,unresolvedGraphemesPer1000Graphemes:graphemes?Number((unknown*1000/graphemes).toFixed(2)):0,
 unresolvedGraphemesPercent:graphemes?Number((unknown*100/graphemes).toFixed(2)):0,
 unresolvedRuns:sum(x=>x.signals.textUnits.unresolvedRuns),scriptMismatches:items.filter(x=>x.scriptFit==="mismatch").length,
 directionMismatches:items.filter(x=>x.directionFit==="mismatch").length};
};
export async function prepareOriginalArgumentativeEssaySupplement30({writeReport=true,reportPath=REPORT}={}){
 const {bytes,records}=await readJsonl(DATA,2*1024*1024);if(records.length!==97)fail("se esperaban 97 ensayos.");
 const catalog=await loadArea2SourceCorpusTargetCatalog(),targets=new Map(catalog.targets.map(x=>[x.languageTag,x]));
 const priorHashes=new Set(),newHashes=new Set(),documentIds=new Set(),sourceIds=new Set();let priorDocumentCount=0;
 for(const file of [...SHARDS.map(name=>resolve(CORPUS,name)),...PRIOR]){
  const old=await readJsonl(file);priorDocumentCount+=old.records.length;
  for(const rec of old.records){if(typeof rec?.text!=="string")fail("registro previo sin texto.");priorHashes.add(sha(Buffer.from(rec.text,"utf8")));}
 }
 for(const rec of records){
  const target=targets.get(rec.variantTag),regional=rec.variantTag!==rec.baseLanguage;
  if(!target||target.baseLanguage!==rec.baseLanguage||baseForTag(rec.variantTag)!==rec.baseLanguage)fail("idioma/tag inconsistente: "+String(rec.variantTag));
  const genre=regional?"original-variant-argumentative-essay-1":"original-argumentative-essay-1";
  if(rec.schemaVersion!=="1.0.0"||rec.datasetId!==ID||rec.family!=="literary-corpus"||rec.genre!==genre||
   rec.argumentFormat!=="position-reason-counterpoint-and-practical-proposal"||typeof rec.text!=="string"||rec.text.trim()!==rec.text||
   Array.from(rec.text).length<80||rec.text.split(/\r?\n\s*\r?\n/).filter(x=>x.trim()).length!==2)
   fail("esquema, género o estructura inválida: "+String(rec.variantTag));
  if(typeof rec.documentId!=="string"||documentIds.has(rec.documentId)||typeof rec.sourceId!=="string"||sourceIds.has(rec.sourceId))fail("ID ausente o duplicado.");
  documentIds.add(rec.documentId);sourceIds.add(rec.sourceId);
  if(rec.authorshipClass!=="assistant-generated-original-project-writing"||rec.creatorReference!=="assistant:openai-gpt-6"||
   rec.origin!=="project-created"||rec.humanAuthored!==false||rec.thirdPartyContentUsed!==false||
   rec.translationSource!==null||rec.sharedSeedReference!==null||rec.goldStatus!=="not-gold"||rec.productIntakeEligible!==false)
   fail("procedencia alterada: "+rec.variantTag);
  if(regional&&rec.variantWritingStatus!=="original-variant-specific-draft")fail("falta marca regional: "+rec.variantTag);
  if(!regional&&Object.hasOwn(rec,"variantWritingStatus"))fail("tag base con marca regional.");
  const hash=sha(Buffer.from(rec.text,"utf8"));if(priorHashes.has(hash)||newHashes.has(hash))fail("texto duplicado contra DATA-30/DATA-92/DATA-93/DATA-94/DATA-95/DATA-96 o DATA-97: "+rec.variantTag);
  newHashes.add(hash);
 }
 if(documentIds.size!==97||sourceIds.size!==97||new Set(records.map(x=>x.variantTag)).size!==97||
  new Set(records.map(x=>x.baseLanguage)).size!==30||records.filter(x=>x.variantTag===x.baseLanguage).length!==30||
  records.filter(x=>x.variantTag!==x.baseLanguage).length!==67)fail("cobertura distinta de 30 idiomas/97 tags (30 base/67 regionales).");
 const observations=[];
 for(const rec of records){
  const result=await acquireSourceText({language:rec.baseLanguage,variantTag:rec.variantTag,projectId:ID,documentId:rec.documentId,revision:rec.revision,text:rec.text,includeSpans:false});
  if(result.status!=="complete"||result.languageFit.status==="mismatch"||result.languageFit.scriptStatus==="mismatch"||result.languageFit.directionStatus==="mismatch")
   fail("adquisición incompleta o mismatch en "+rec.variantTag);
  if(result.sourceTextIncluded!==false||result.sourceSurfacesIncluded!==false)fail("observación expuso texto/superficies.");
  if(rec.direction!==result.languageFit.expectedDirection)fail("dirección declarada no coincide: "+rec.variantTag);
  observations.push({language:rec.baseLanguage,variant:rec.variantTag,status:result.status,scriptFit:result.languageFit.scriptStatus,directionFit:result.languageFit.directionStatus,signals:result.signals});
 }
 const languages=[...catalog.packages.keys()].map(language=>({language,...aggregate(observations.filter(x=>x.language===language))}));
 const variants=catalog.targets.map(t=>({language:t.baseLanguage,variant:t.languageTag,...aggregate(observations.filter(x=>x.variant===t.languageTag))}));
 const report={schemaVersion:"1.0.0",reportId:"AREA2-DATA97-ORIGINAL-ARGUMENTATIVE-ESSAY-SUPPLEMENT-ACQUISITION",datasetId:ID,
  datasetSha256:sha(bytes),datasetBytes:bytes.byteLength,languageCount:30,variantCount:97,documentCount:97,baseDocumentCount:30,
  regionalVariantDocumentCount:67,uniqueTextCount:newHashes.size,priorDocumentCount,completeDocuments:observations.filter(x=>x.status==="complete").length,
  partialDocuments:observations.filter(x=>x.status!=="complete").length,acquisitionSignals:aggregate(observations),languages,variants,
  provenance:{authorshipClass:"assistant-generated-original-project-writing",humanAuthored:false,thirdPartyContentUsed:false,goldStatus:"not-gold",productIntakeEligible:false},
  privacy:{sourceTextIncluded:false,sourceSurfacesIncluded:false,documentIdsIncluded:false},gateEffect:"none",interpretation:"not-started"};
 if(writeReport){await mkdir(dirname(resolve(reportPath)),{recursive:true});await writeFile(resolve(reportPath),JSON.stringify(report,null,2)+"\n","utf8");}
 return report;
}
if(process.argv[1]&&resolve(process.argv[1])===fileURLToPath(import.meta.url)){
 prepareOriginalArgumentativeEssaySupplement30().then(r=>process.stdout.write(JSON.stringify({status:"processed",languages:r.languageCount,variants:r.variantCount,documents:r.documentCount,
 complete:r.completeDocuments,partial:r.partialDocuments,priorDocuments:r.priorDocumentCount,uniqueTexts:r.uniqueTextCount,
 unresolvedGraphemes:r.acquisitionSignals.unresolvedGraphemes,unresolvedGraphemesPer1000:r.acquisitionSignals.unresolvedGraphemesPer1000Graphemes,
 scriptMismatches:r.acquisitionSignals.scriptMismatches,directionMismatches:r.acquisitionSignals.directionMismatches,report:REPORT,gateEffect:"none"})+"\n"))
 .catch(e=>{process.stderr.write(JSON.stringify({error:e instanceof Error?e.message:String(e)})+"\n");process.exitCode=2;});
}
