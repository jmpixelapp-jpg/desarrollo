#!/usr/bin/env node
/** Honest audit for mixed source-annotated + machine-derived nine-objective pretraining. */
import {lstat,readFile} from "node:fs/promises";
import {resolve,join} from "node:path";
import {fileURLToPath} from "node:url";
import {exampleFingerprint} from "./build-data30-mixed-nine-task-dataset.mjs";
import {loadArea2SourceCorpusTargetCatalog} from "./source-corpus-target-catalog.mjs";
const TASKS=["language-recognition","morphology","syntax","semantics","context","comprehension","generation","translation","regional-variant"];
const fail=m=>{throw new Error(m);};
async function main(){
 const dir=resolve(process.argv[2]??"");
 const info=await lstat(dir);if(info.isSymbolicLink()||!info.isDirectory())fail("Expected dataset directory.");
 const manifest=JSON.parse(await readFile(join(dir,"MIXED-NINE-TASK-MANIFEST.json"),"utf8"));
 if(manifest.status!=="MIXED_NINE_OBJECTIVE_PD_CC0_DATASET_READY_FOR_JOINT_PRETRAINING")fail("Dataset manifest status mismatch.");
 const catalog=await loadArea2SourceCorpusTargetCatalog(),allowed=new Set(catalog.targets.map(x=>x.languageTag)),baseByTag=new Map(catalog.targets.map(x=>[x.languageTag,x.baseLanguage]));
 const counts={};const coverage={};const docs=new Map();const statuses={};const fingerprints=new Map();
 for(const split of ["train","dev","test"]){
  const path=join(dir,split+".jsonl"),fi=await lstat(path);
  if(fi.isSymbolicLink()||!fi.isFile()||fi.size>256*1024*1024)fail("Invalid dataset split file "+path);
  counts[split]=Object.fromEntries(TASKS.map(t=>[t,0]));coverage[split]=Object.fromEntries(TASKS.map(t=>[t,{source:new Set(),target:new Set()}]));
  const lines=(await readFile(path,"utf8")).split(/\r?\n/u).filter(Boolean);
  for(let i=0;i<lines.length;i++){
   let row;try{row=JSON.parse(lines[i]);}catch{fail("Invalid JSON "+path+":"+(i+1));}
   if(!TASKS.includes(row.task)||!allowed.has(row.sourceLanguageTag)||!allowed.has(row.targetLanguageTag))fail("Invalid task/tag in "+path+":"+(i+1));
   if(typeof row.inputText!=="string"||!row.inputText.trim()||typeof row.targetText!=="string"||!row.targetText.trim())fail("Empty input or target.");
   const p=row.provenance,s=row.supervision;
   if(!p||p.split!==split||!p.sourceId||!p.documentId||!/^[a-f0-9]{64}$/u.test(p.sha256)||!p.sourceUrl?.startsWith("https://")||!p.rightsEvidence)fail("Incomplete provenance in "+path+":"+(i+1));
   if(!s||!["source-annotated","machine-derived"].includes(s.reviewStatus)||!s.kind||!s.annotationSource)fail("Missing honest supervision status in "+path+":"+(i+1));
   if(!["public-domain","CC0-1.0"].includes(p.rightsBasis))fail("Every training record, including machine-derived rows, must originate from public-domain or CC0 source material.");
   const fingerprint=exampleFingerprint(row),priorFingerprint=fingerprints.get(fingerprint);
   if(priorFingerprint)fail("Duplicate exact example across or within splits: "+fingerprint+" (first="+priorFingerprint+", current="+split+")");
   fingerprints.set(fingerprint,split);
   const key=p.sourceId+"::"+p.documentId,prior=docs.get(key);if(prior&&prior!==split)fail("Cross-split document leakage: "+key);docs.set(key,split);
   counts[split][row.task]++;coverage[split][row.task].source.add(row.sourceLanguageTag);coverage[split][row.task].target.add(row.targetLanguageTag);
   statuses[s.reviewStatus]=(statuses[s.reviewStatus]??0)+1;
  }
 }
 const missing=TASKS.filter(t=>counts.train[t]===0);if(missing.length)fail("Missing tasks in joint training: "+missing.join(", "));
 const exactTagCoverage=Object.fromEntries(TASKS.map(t=>[t,{source:[...coverage.train[t].source].sort(),target:[...coverage.train[t].target].sort()}]));
 const baseLanguageCoverage=Object.fromEntries(TASKS.map(t=>[t,{
  source:[...new Set([...coverage.train[t].source].map(tag=>baseByTag.get(tag)))].sort(),
  target:[...new Set([...coverage.train[t].target].map(tag=>baseByTag.get(tag)))].sort()
 }]));
 const regionalVariantExactTags=[...new Set([...coverage.train["regional-variant"].source,...coverage.train["regional-variant"].target].filter(tag=>baseByTag.get(tag)!==tag))].sort();
 const result={status:"AUDITED_FOR_INITIAL_SHARED_NINE_OBJECTIVE_PRETRAINING_NOT_GOLD",counts,deduplication:{uniqueExactExamples:fingerprints.size,duplicatesFound:0},exactTagCoverage,baseLanguageCoverage,regionalVariantExactTags,baseLanguageGate:"30 base languages per objective is checked by audit-data30-nine-task-launch-readiness.mjs",supervisionStatuses:statuses,uniqueSourceDocuments:docs.size,allNineObjectivesPresent:true,goldCompetence:"not established"};
 process.stdout.write(JSON.stringify(result,null,2)+"\n");
}
if(process.argv[1]&&resolve(process.argv[1])===fileURLToPath(import.meta.url)){
 main().catch(e=>{process.stderr.write("DATA30 MIXED NINE-TASK AUDIT FAILED: "+(e?.stack??String(e))+"\n");process.exitCode=1;});
}
