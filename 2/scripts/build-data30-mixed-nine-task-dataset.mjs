#!/usr/bin/env node
/**
 * Build one shared nine-objective dataset exclusively from verified
 * public-domain or CC0 sources. No project-owned/generated corpus is admitted.
 * Machine-derived objectives remain labelled as such and are not gold.
 */
import {createHash} from "node:crypto";
import {lstat,mkdir,readFile,writeFile} from "node:fs/promises";
import {resolve,join} from "node:path";
import {fileURLToPath} from "node:url";
import {loadArea2SourceCorpusTargetCatalog} from "./source-corpus-target-catalog.mjs";
export const TASKS=["language-recognition","morphology","syntax","semantics","context","comprehension","generation","translation","regional-variant"];

const normalizeFingerprintText=value=>String(value).normalize("NFC").trim().replace(/\s+/gu," ");
export function exampleFingerprint(row){
 if(!row||typeof row!=="object"||!TASKS.includes(row.task)||
    typeof row.sourceLanguageTag!=="string"||typeof row.targetLanguageTag!=="string"||
    typeof row.inputText!=="string"||typeof row.targetText!=="string"){
  throw new TypeError("No se puede calcular fingerprint de un ejemplo DATA-30 inválido.");
 }
 const canonical=[row.task,row.sourceLanguageTag,row.targetLanguageTag,
  normalizeFingerprintText(row.inputText),normalizeFingerprintText(row.targetText)];
 return sha(JSON.stringify(canonical));
}
export function createExampleDeduplicator(){
 const seen=new Map();
 const counts={
  test:{kept:0,duplicatesDropped:0,sameSplitDuplicates:0,crossSplitDuplicates:0},
  dev:{kept:0,duplicatesDropped:0,sameSplitDuplicates:0,crossSplitDuplicates:0},
  train:{kept:0,duplicatesDropped:0,sameSplitDuplicates:0,crossSplitDuplicates:0}
 };
 return {
  keep(row,split){
   if(!Object.hasOwn(counts,split))throw new Error("Split DATA-30 inválido para deduplicación: "+split);
   const fingerprint=exampleFingerprint(row),prior=seen.get(fingerprint);
   if(prior){
    counts[split].duplicatesDropped++;
    if(prior.split===split)counts[split].sameSplitDuplicates++;
    else counts[split].crossSplitDuplicates++;
    return false;
   }
   seen.set(fingerprint,{split,sourceId:row.provenance?.sourceId??null,documentId:row.provenance?.documentId??null});
   counts[split].kept++;
   return true;
  },
  summary(){
   const bySplit=Object.fromEntries(Object.entries(counts).map(([split,value])=>[split,{...value}]));
   const duplicatesDropped=Object.values(counts).reduce((sum,value)=>sum+value.duplicatesDropped,0);
   return {strategy:"sha256(task, exact source/target BCP-47 tags, NFC+whitespace-normalized input/target)",splitPriority:["test","dev","train"],uniqueExampleFingerprints:seen.size,duplicatesDropped,bySplit};
  }
 };
}
const CAPS={train:2000,dev:500,test:500};
const TASK_CAPS={train:{semantics:3000,translation:3000},dev:{semantics:1000},test:{semantics:1000}};
const capFor=(split,task)=>TASK_CAPS[split]?.[task]??CAPS[split];
const sha=s=>createHash("sha256").update(s,"utf8").digest("hex");
const rngFor=seed=>{let n=parseInt(sha(seed).slice(0,8),16)>>>0;return()=>{n=(Math.imul(n,1664525)+1013904223)>>>0;return n/0x100000000};};
async function readJsonl(path){
 const info=await lstat(path);if(info.isSymbolicLink()||!info.isFile()||info.size>512*1024*1024)throw new Error("Invalid dataset file: "+path);
 const raw=await readFile(path,"utf8"),rows=[];
 for(const [i,line] of raw.split(/\r?\n/u).entries()){if(!line.trim())continue;try{rows.push(JSON.parse(line));}catch{throw new Error("Invalid JSONL at "+path+":"+(i+1));}}
 return rows;
}
function reservoir(state,row,task,split){
 const cap=capFor(split,task),bucket=state[split][task];state.counts[split][task]++;
 if(bucket.length<cap)bucket.push(row);
 else{const j=Math.floor(state.rng[split][task]()*state.counts[split][task]);if(j<cap)bucket[j]=row;}
}
async function main(){
 const [udDir,unDir,wikidataDir,outDir,wikidataTagsArg,lexemeDir,pleiasArg,tatoebaArg,bibleArg,midvashArg]=process.argv.slice(2);
 const wikidataTagsDir=wikidataTagsArg&&wikidataTagsArg!=="-"?wikidataTagsArg:null,pleiasDir=pleiasArg&&pleiasArg!=="-"?pleiasArg:null,tatoebaDir=tatoebaArg&&tatoebaArg!=="-"?tatoebaArg:null,bibleDir=bibleArg&&bibleArg!=="-"?bibleArg:null,midvashDir=midvashArg&&midvashArg!=="-"?midvashArg:null;
 const [udRoot,unRoot,wikiRoot,outRoot,wikidataTagsRoot,lexemeRoot,pleiasRoot,tatoebaRoot,bibleRoot,midvashRoot]=[udDir,unDir,wikidataDir,outDir,wikidataTagsDir,lexemeDir,pleiasDir,tatoebaDir,bibleDir,midvashDir].map(x=>x?resolve(x):null);
 if([udRoot,unRoot,wikiRoot,outRoot,lexemeRoot].some(x=>!x))throw new Error("Usage: <ud-inventory-dir> <un-translation-dir> <wikidata-semantic-dir> <output-dir> <wikidata-exact-tags-dir-or-dash> <wikidata-lexeme-dir> <pleias-pd-cc0-dir-or-dash> <tatoeba-dir-or-dash> <pd-bible-dir-or-dash> <midvash-pd-dir-or-dash>");
 const catalog=await loadArea2SourceCorpusTargetCatalog(),allowed=new Set(catalog.targets.map(x=>x.languageTag));
 const state={};for(const split of Object.keys(CAPS))state[split]=Object.fromEntries(TASKS.map(t=>[t,[]]));
 const counts={};for(const split of Object.keys(CAPS))counts[split]=Object.fromEntries(TASKS.map(t=>[t,0]));
 const rng={};for(const split of Object.keys(CAPS))rng[split]=Object.fromEntries(TASKS.map(t=>[t,rngFor("DATA30-MIXED-PDCC0-v2:"+split+":"+t)]));
 state.counts=counts;state.rng=rng;
 const sourceTotals={};
 const deduplicator=createExampleDeduplicator();
 async function ingest(path,expectedSplit,sourceName){
  const rows=await readJsonl(path);sourceTotals[sourceName]??={observed:0,available:0,duplicateRowsDropped:0,selectedByTask:{}};
  for(const row of rows){
   const task=row.task,split=expectedSplit;
   sourceTotals[sourceName].observed++;
   if(!TASKS.includes(task))throw new Error("Unexpected task in "+sourceName+": "+task);
   if(!allowed.has(row.sourceLanguageTag)||!allowed.has(row.targetLanguageTag))throw new Error("Tag outside exact DATA-30 registry in "+sourceName+": "+row.sourceLanguageTag+" -> "+row.targetLanguageTag);
   if(typeof row.inputText!=="string"||!row.inputText.trim()||typeof row.targetText!=="string"||!row.targetText.trim())continue;
   if(!row.provenance||!["public-domain","CC0-1.0"].includes(row.provenance.rightsBasis))throw new Error("Non-PD/CC0 material rejected from "+sourceName+": "+JSON.stringify(row.provenance?.rightsBasis));
   if(row.provenance.split!==split||!row.provenance.sourceId||!row.provenance.documentId||!/^[a-f0-9]{64}$/u.test(row.provenance.sha256))throw new Error("Missing or mismatched provenance/split in "+sourceName);
   if(!row.supervision||!["source-annotated","machine-derived"].includes(row.supervision.reviewStatus))throw new Error("Supervision status must remain source-annotated or machine-derived in "+sourceName);
   if(!deduplicator.keep(row,split)){sourceTotals[sourceName].duplicateRowsDropped++;continue;}
   reservoir(state,row,task,split);sourceTotals[sourceName].available++;sourceTotals[sourceName].selectedByTask[task]=(sourceTotals[sourceName].selectedByTask[task]??0)+1;
  }
 }
 // Keep holdout duplicates rather than letting a training copy win:
 // process test, then dev, then train across every source.
 for(const split of ["test","dev","train"]){
  await ingest(join(udRoot,split+".jsonl"),split,"universal-dependencies-2.19-pd-cc0-only");
  if(split==="train")await ingest(join(unRoot,"train.jsonl"),"train","united-nations-parallel-corpus-v1-public-domain");
  await ingest(join(wikiRoot,split+".jsonl"),split,"wikidata-cc0-structured-relations");
  if(wikidataTagsRoot)await ingest(join(wikidataTagsRoot,split+".jsonl"),split,"wikidata-cc0-exact-language-tags");
  await ingest(join(lexemeRoot,split+".jsonl"),split,"wikidata-cc0-lexeme-morphology");
  if(pleiasRoot)await ingest(join(pleiasRoot,split+".jsonl"),split,"pleias-common-corpus-cc0-parquet");
  if(tatoebaRoot)await ingest(join(tatoebaRoot,split+".jsonl"),split,"tatoeba-cc0-original-sentences");
  if(bibleRoot)await ingest(join(bibleRoot,split+".jsonl"),split,"pd-text-corpus-bible-per-edition-pd-cc0");
  if(midvashRoot)await ingest(join(midvashRoot,split+".jsonl"),split,"midvash-bible-data-source-verified-pd");
 }
 const missing=TASKS.filter(task=>!state.train[task].length);
 if(missing.length)throw new Error("Joint training blocked: missing PD/CC0-only train data for tasks: "+missing.join(", "));
 const selected={},tagCoverage={},supervisionProfile={};
 for(const split of Object.keys(CAPS)){
  const all=[];
  for(const task of TASKS){
   const rows=state[split][task];all.push(...rows);
   selected[split]??={};selected[split][task]={available:counts[split][task],selected:rows.length};
   if(split==="train"){
    tagCoverage[task]={source:[...new Set(rows.map(x=>x.sourceLanguageTag))].sort(),target:[...new Set(rows.map(x=>x.targetLanguageTag))].sort()};
    supervisionProfile[task]={statuses:[...new Set(rows.map(x=>x.supervision.reviewStatus))],kinds:[...new Set(rows.map(x=>x.supervision.kind))]};
   }
  }
  const body=all.map(x=>JSON.stringify(x)).join("\n")+(all.length?"\n":"");
  await mkdir(outRoot,{recursive:true,mode:0o700});await writeFile(join(outRoot,split+".jsonl"),body,{mode:0o600});
  selected[split].total=all.length;selected[split].sha256=sha(body);
 }
 const manifest={schemaVersion:"2.1.0",status:"MIXED_NINE_OBJECTIVE_PD_CC0_DATASET_READY_FOR_JOINT_PRETRAINING",deduplication:deduplicator.summary(),objective:"One shared model; all nine objective tasks interleaved in the same training plan.",rightsPolicy:"Only public-domain or verifiable CC0-1.0 source materials are admitted; project-owned generated text and all non-PD/CC0 sources are excluded.",tasks:TASKS,sourceTotals,selected,tagCoverage,supervisionProfile,limits:{defaultMaxTrainRowsPerTask:CAPS.train,semanticsAndTranslationTrainRows:3000,defaultMaxValidationRowsPerTask:CAPS.dev,semanticsValidationAndTestRows:1000,maxTestRowsPerTask:CAPS.test},importantLimitations:["This is initial mixed pretraining, not a gold-quality nine-skill dataset.","Machine-derived syntax, cloze and continuation objectives are weak proxies from CC0 source sentences, not expert annotations.","PleIAs contributes machine-derived adjacent-segment, cloze and continuation objectives only from individually Public Domain/CC0-licensed documents; Tatoeba contributes CC0 original-sentence language labels, word-order reconstruction, cloze, continuation and intra-sentence clause continuation, not translations or regional tags. Semantic facts remain structured relations, not full contextual inference.","UD 2.19 currently has no PD/CC0 treebank that maps to DATA-30 tags; its empty inventory is retained without admitting incompatible corpora.","UN translation covers six official base languages only; official test/dev material is kept separate until an explicit importer validates it.","The PD Bible sources are scripture-domain supplements; they do not establish general narrative coverage. No claim of full linguistic competence or 30/30 base-language coverage per task is made."]};
 await writeFile(join(outRoot,"MIXED-NINE-TASK-MANIFEST.json"),JSON.stringify(manifest,null,2)+"\n",{mode:0o600});
 process.stdout.write(JSON.stringify({status:manifest.status,train:selected.train,validation:selected.dev,test:selected.test,activeTasks:TASKS,sourceTotals,supervisionProfile,outputDirectory:outRoot},null,2)+"\n");
}
if(process.argv[1]&&resolve(process.argv[1])===fileURLToPath(import.meta.url)){
 main().catch(e=>{process.stderr.write("DATA30 MIXED DATASET BUILD FAILED: "+(e?.stack??String(e))+"\n");process.exitCode=1;});
}
