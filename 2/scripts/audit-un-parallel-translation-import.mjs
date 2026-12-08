#!/usr/bin/env node
/**
 * Verify the DATA-30 UN parallel-corpus training sample before publication.
 * The official UN dev/test archive is deliberately not imported here.
 */
import {createHash} from "node:crypto";
import {readFile,stat} from "node:fs/promises";
import {join,resolve} from "node:path";

const ROOT=resolve(process.argv[2]??"2/.private-training-corpus/sources/un-parallel-corpus-v1/translation-source-annotated");
const LANGS=["ar","en","es","fr","ru","zh"];
const hash=value=>createHash("sha256").update(value,"utf8").digest("hex");
const fail=message=>{throw new Error("UN translation import audit failed: "+message);};

async function main(){
 const manifest=JSON.parse(await readFile(join(ROOT,"MANIFEST.json"),"utf8"));
 const trainPath=join(ROOT,"train.jsonl"),raw=await readFile(trainPath,"utf8");
 const rows=raw.split(/\r?\n/u).filter(Boolean).map((line,index)=>{try{return JSON.parse(line);}catch{fail("invalid JSONL line "+(index+1));}});
 if(manifest.rights!=="public-domain"||manifest.supervision!=="source-annotated manual translations")fail("rights/supervision metadata mismatch");
 if(manifest.sourceAlignedRowsObserved<1||manifest.alignedRowsSampled!==2000)fail("unexpected aligned source sample size");
 if(manifest.translationDirections!==30||manifest.examples!==60000||rows.length!==60000)fail("expected 30 directions and 60,000 examples");
 if(manifest.split!=="train only; official 2015 development/test archive remains separate and untouched")fail("official UN evaluation split policy changed");
 if(manifest.trainFileSha256!==hash(raw))fail("train JSONL checksum mismatch");
 const counts=new Map();
 const seen=new Set();
 for(const [i,row] of rows.entries()){
  const source=row.sourceLanguageTag,target=row.targetLanguageTag;
  if(row.task!=="translation"||!LANGS.includes(source)||!LANGS.includes(target)||source===target)fail("invalid task or direction at row "+(i+1));
  if(!row.inputText?.trim()||!row.targetText?.trim())fail("empty translation at row "+(i+1));
  if(row.provenance?.rightsBasis!=="public-domain"||row.provenance?.sourceId!=="UN-Parallel-Corpus-v1.0-6way"||row.provenance?.split!=="train"||!/^[a-f0-9]{64}$/u.test(row.provenance?.sha256??""))fail("invalid source provenance at row "+(i+1));
  if(row.supervision?.reviewStatus!=="source-annotated"||row.supervision?.kind!=="parallel-translation")fail("source annotation metadata lost at row "+(i+1));
  const key=source+"->"+target;counts.set(key,(counts.get(key)??0)+1);
  const id=row.provenance.documentId;
  if(seen.has(id))fail("duplicate source pair "+id);
  seen.add(id);
 }
 if(counts.size!==30||[...counts.values()].some(count=>count!==2000))fail("each of the 30 directions must contain exactly 2,000 rows");
 const result={status:"UN_TRANSLATION_IMPORT_AUDIT_PASSED",sourceAlignedRowsObserved:manifest.sourceAlignedRowsObserved,alignedRowsSampled:manifest.alignedRowsSampled,languageTags:LANGS,translationDirections:counts.size,examples:rows.length,examplesPerDirection:2000,trainSha256:hash(raw),evaluationLeakage:"official UN dev/test archive was not imported"};
 process.stdout.write(JSON.stringify(result,null,2)+"\n");
}
main().catch(error=>{process.stderr.write((error?.stack??String(error))+"\n");process.exitCode=1;});
