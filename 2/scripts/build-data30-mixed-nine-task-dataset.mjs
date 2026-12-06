#!/usr/bin/env node
/**
 * Build a single balanced, traceable DATA-30 nine-objective training corpus.
 * Seven owned-corpus objectives are explicitly machine-derived proxies;
 * UD morphology/syntax, UN translation and Wikidata structured relations retain
 * their source-annotated status. This is initial mixed pretraining, not gold.
 */
import {createHash} from "node:crypto";
import {lstat,mkdir,readFile,writeFile} from "node:fs/promises";
import {resolve,join} from "node:path";
import {loadArea2SourceCorpusTargetCatalog} from "./source-corpus-target-catalog.mjs";
const TASKS=["language-recognition","morphology","syntax","semantics","context","comprehension","generation","translation","regional-variant"];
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
function proxyRow(row,partition){
 const task=row.task,seed=[task,row.languageTag,row.inputText,row.targetText].join("\u0000");
 const kind={"language-recognition":"language-label","morphology":"masked-word-form-reconstruction-proxy","syntax":"shuffled-token-order-recovery-proxy","context":"adjacent-sentence-prediction-proxy","comprehension":"cloze-span-recovery-proxy","generation":"autoregressive-continuation","regional-variant":"metadata-variant-label"}[task];
 return {...row,provenance:{rightsBasis:"project-owned-original",rightsEvidence:"Original project-owned text corpus; assistant-generated, no third-party text imported. This is not human-authored or gold.",sourceUrl:"https://github.com/jmpixelapp-jpg/desarrollo",sourceId:"AREA2-DATA30-ORIGINAL-WRITTEN-CORPUS",documentId:sha("DATA30-PROXY-DOC-v1:"+seed),sha256:sha(row.inputText+"\u0000"+row.targetText),split:partition==="development"?"train":partition==="validation"?"dev":"test",sourcePartition:partition},supervision:{kind,reviewStatus:"machine-derived",definition:"Weak self-supervised/metadata-derived objective; not expert annotation or gold task supervision.",annotationSource:"2/scripts/prepare-owned-multitask-proxies.mjs; see its manifest for objective-specific limitations."}};
}
function reservoir(state,row,task,split){
 const cap=capFor(split,task),bucket=state[split][task];state.counts[split][task]++;
 if(bucket.length<cap)bucket.push(row);
 else{const j=Math.floor(state.rng[split][task]()*state.counts[split][task]);if(j<cap)bucket[j]=row;}
}
async function main(){
 const [proxyDir,udDir,unDir,wikidataDir,outDir,mcvDirArg,lexemeDirArg,mcdDirArg]=process.argv.slice(2);
 const [proxyRoot,udRoot,unRoot,wikiRoot,outRoot]=[proxyDir,udDir,unDir,wikidataDir,outDir].map(x=>x?resolve(x):null);
 const mcvRoot=mcvDirArg?resolve(mcvDirArg):null;
 const lexemeRoot=lexemeDirArg?resolve(lexemeDirArg):null;
 const mcdRoot=mcdDirArg?resolve(mcdDirArg):null;
 if([proxyRoot,udRoot,unRoot,wikiRoot,outRoot].some(x=>!x))throw new Error("Usage: <proxy-dir> <ud-source-annotated-dir> <un-translation-dir> <wikidata-semantic-dir> <output-dir> [optional-mcv-lid-dir] [optional-wikidata-lexeme-dir] [optional-mcd-cc0-dir]");
 const catalog=await loadArea2SourceCorpusTargetCatalog(),allowed=new Set(catalog.targets.map(x=>x.languageTag));
 const state={};for(const split of Object.keys(CAPS)){state[split]=Object.fromEntries(TASKS.map(t=>[t,[]]));}
 const counts={};for(const split of Object.keys(CAPS))counts[split]=Object.fromEntries(TASKS.map(t=>[t,0]));
 const rng={};for(const split of Object.keys(CAPS)){rng[split]=Object.fromEntries(TASKS.map(t=>[t,rngFor("DATA30-MIXED-v1:"+split+":"+t)]));}
 state.counts=counts;state.rng=rng;
 const sourceTotals={};
 async function ingest(path,expectedSplit,sourceName,proxyPartition=null){
  const rows=await readJsonl(path);sourceTotals[sourceName]??={available:0,selectedByTask:{}};
  for(const raw of rows){
   const row=proxyPartition?proxyRow(raw,proxyPartition):raw;
   const task=row.task,split=expectedSplit;
   if(!TASKS.includes(task))throw new Error("Unexpected task in "+sourceName+": "+task);
   if(!allowed.has(row.sourceLanguageTag)||!allowed.has(row.targetLanguageTag))throw new Error("Tag outside exact DATA-30 registry in "+sourceName+": "+row.sourceLanguageTag+" -> "+row.targetLanguageTag);
   if(typeof row.inputText!=="string"||!row.inputText.trim()||typeof row.targetText!=="string"||!row.targetText.trim())continue;
   if(!row.provenance||row.provenance.split!==split||!row.provenance.sourceId||!row.provenance.documentId||!/^[a-f0-9]{64}$/u.test(row.provenance.sha256))throw new Error("Missing or mismatched provenance/split in "+sourceName);
   if(!row.supervision||!["source-annotated","machine-derived"].includes(row.supervision.reviewStatus))throw new Error("Supervision status must remain source-annotated or machine-derived in "+sourceName);
   reservoir(state,row,task,split);sourceTotals[sourceName].available++;
  }
 }
 for(const [part,split] of [["development","train"],["validation","dev"],["test","test"]]){
  await ingest(join(proxyRoot,part+".jsonl"),split,"owned-corpus-proxies",part);
 }
 for(const split of ["train","dev","test"])await ingest(join(udRoot,split+".jsonl"),split,"universal-dependencies-2.19");
 for(const split of ["train"])await ingest(join(unRoot,split+".jsonl"),split,"united-nations-parallel-corpus-v1");
 for(const split of ["train","dev","test"])await ingest(join(wikiRoot,split+".jsonl"),split,"wikidata-cc0-structured-relations");
 if(mcvRoot){for(const split of ["train","dev","test"])await ingest(join(mcvRoot,split+".jsonl"),split,"mozilla-common-voice-lid-cc0");}
 if(lexemeRoot){for(const split of ["train","dev","test"])await ingest(join(lexemeRoot,split+".jsonl"),split,"wikidata-cc0-lexeme-morphology");}
 if(mcdRoot){for(const split of ["train","dev","test"])await ingest(join(mcdRoot,split+".jsonl"),split,"mozilla-data-collective-cc0-text-corpora");}
 const missing=TASKS.filter(task=>!state.train[task].length);
 if(missing.length)throw new Error("Cannot start joint nine-objective training; missing real/proxy objective data: "+missing.join(", "));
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
  await mkdir(outRoot,{recursive:true,mode:0o700});
  await writeFile(join(outRoot,split+".jsonl"),body,{mode:0o600});
  selected[split].total=all.length;selected[split].sha256=sha(body);
 }
 const manifest={schemaVersion:"1.0.0",status:"MIXED_NINE_OBJECTIVE_DATASET_READY_FOR_INITIAL_JOINT_PRETRAINING",objective:"One shared model; all nine objective tasks interleaved in the same training plan.",tasks:TASKS,sourceTotals,selected,tagCoverage,supervisionProfile,limits:{defaultMaxTrainRowsPerTask:CAPS.train,semanticsAndTranslationTrainRows:3000,defaultMaxValidationRowsPerTask:CAPS.dev,semanticsValidationAndTestRows:1000,maxTestRowsPerTask:CAPS.test},importantLimitations:["This is mixed initial pretraining, not a gold-quality nine-skill dataset.","Several objectives still rely on weak machine-derived or metadata proxies; CC0 source text can improve generation/context but does not turn those derived pairs into expert labels.","UD morphology/syntax, UN translation, Wikidata relations/Lexemes, optional Common Voice and optional MCD CC0 text sources have uneven coverage and do not establish 97/97 regional-tag coverage.","Wikidata supervision is structured RDF relation prediction, not contextual semantics.","UN supervision covers six official base languages only; the official test/dev archive is preserved separately and not merged into train.","No claim of full linguistic competence or 97/97 per-task coverage is made."]};
 await writeFile(join(outRoot,"MIXED-NINE-TASK-MANIFEST.json"),JSON.stringify(manifest,null,2)+"\n",{mode:0o600});
 process.stdout.write(JSON.stringify({status:manifest.status,train:selected.train,validation:selected.dev,test:selected.test,activeTasks:TASKS,supervisionProfile,outputDirectory:outRoot},null,2)+"\n");
}
main().catch(e=>{process.stderr.write("DATA30 MIXED DATASET BUILD FAILED: "+(e?.stack??String(e))+"\n");process.exitCode=1;});
