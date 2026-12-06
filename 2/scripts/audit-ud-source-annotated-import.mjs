#!/usr/bin/env node
/**
 * Audit DATA-30 source-annotated UD subset. This is not the strict nine-task gate.
 * Accepts source-annotated labels without falsely claiming independent verification.
 */
import {lstat,readFile,readdir} from "node:fs/promises";
import {resolve,join} from "node:path";
import {loadArea2SourceCorpusTargetCatalog} from "./source-corpus-target-catalog.mjs";
const fail=m=>{throw new Error(m);};
async function main(){
 const dir=resolve(process.argv[2]??"");
 const info=await lstat(dir);
 if(info.isSymbolicLink()||!info.isDirectory())fail("Expected a regular source-annotated directory.");
 const root=resolve(dir,".."),inventory=JSON.parse(await readFile(join(root,"UD-2.19-INVENTORY.json"),"utf8"));
 const eligible=new Set(inventory.treebanks.filter(x=>x.classification==="AUTO_ADMISSIBLE_PD_CC0").map(x=>"UD-2.19:"+x.directory));
 const catalog=await loadArea2SourceCorpusTargetCatalog(),allowed=new Set(catalog.targets.map(x=>x.languageTag));
 const counts={train:{morphology:0,syntax:0},dev:{morphology:0,syntax:0},test:{morphology:0,syntax:0}},tags={morphology:new Set(),syntax:new Set()},docs=new Map(),files=await readdir(dir);
 for(const split of ["train","dev","test"]){
  for(const task of ["morphology","syntax"]){
   const path=join(dir,split+"-"+task+".jsonl"),fileInfo=await lstat(path);
   if(fileInfo.isSymbolicLink()||!fileInfo.isFile()||fileInfo.size>256*1024*1024)fail("Invalid source subset file: "+path);
   const lines=(await readFile(path,"utf8")).split(/\r?\n/u).filter(Boolean);
   for(let i=0;i<lines.length;i++){
    let row;try{row=JSON.parse(lines[i]);}catch{fail("Invalid JSON "+path+":"+(i+1));}
    if(row.task!==task||!allowed.has(row.sourceLanguageTag)||row.targetLanguageTag!==row.sourceLanguageTag)fail("Invalid task or DATA-30 base language tag in "+path+":"+(i+1));
    if(typeof row.inputText!=="string"||!row.inputText.trim()||typeof row.targetText!=="string"||!row.targetText.trim())fail("Empty source/target text.");
    const p=row.provenance,s=row.supervision;
    if(!p||!["public-domain","CC0-1.0"].includes(p.rightsBasis)||!eligible.has(p.sourceId)||p.split!==split||!/^https:\/\//u.test(p.sourceUrl)||!p.documentId||!/^[a-f0-9]{64}$/u.test(p.sha256))fail("Rights, source, hash or split provenance failure in "+path+":"+(i+1));
    if(!s||s.reviewStatus!=="source-annotated"||s.kind!==(task==="morphology"?"morphological-analysis":"syntactic-analysis")||!s.annotationSource)fail("Source annotation status/type mismatch.");
    const key=p.sourceId+"::"+p.documentId,prior=docs.get(key);
    if(prior&&prior!==split)fail("Document leakage across splits: "+key);
    docs.set(key,split);counts[split][task]++;tags[task].add(row.sourceLanguageTag);
   }
  }
 }
 const admittedTreebanks=eligible.size;
 const matchedSourceTags={morphology:[...tags.morphology].sort(),syntax:[...tags.syntax].sort()};
 const status=counts.train.morphology&&counts.train.syntax
  ?"SOURCE_ANNOTATED_SUBSET_AUDITED_NOT_NINE_TASK_READY"
  :"NO_DATA30_TAG_MATCHING_PD_CC0_TREEBANKS";
 process.stdout.write(JSON.stringify({status,counts,admittedTreebanks,sourceTagsByTask:matchedSourceTags,sourceTagCoverageIsBaseLanguageOnly:true,reviewStatus:"source-annotated",rights:"only explicit public-domain/CC0 treebanks",documents:docs.size,strictNineTaskGate:"unchanged-and-still-required-for-nine-task-run",limitation:"An empty eligible subset is a documented source-coverage result, not permission to substitute non-PD/CC0 data."},null,2)+"\n");
}
main().catch(e=>{process.stderr.write("UD SOURCE-ANNOTATION AUDIT FAILED: "+(e?.stack??String(e))+"\n");process.exitCode=1;});
