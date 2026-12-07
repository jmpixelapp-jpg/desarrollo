#!/usr/bin/env node
/**
 * Import a deterministic sample from the official UN six-way aligned corpus.
 * The corpus has six source-provided aligned language streams plus sentence IDs.
 * Only the 6-way training archive is used here; official test/dev remains separate.
 */
import {createHash} from "node:crypto";
import {createReadStream} from "node:fs";
import {mkdir,readFile,readdir,writeFile} from "node:fs/promises";
import {join,resolve} from "node:path";
import readline from "node:readline";
import {loadArea2SourceCorpusTargetCatalog} from "./source-corpus-target-catalog.mjs";
export const LANGS=Object.freeze(["en","fr","es","ru","zh","ar"]);
export const MAX_ALIGNED_SENTENCES=Number.parseInt(process.env.DATA30_UN_MAX_ALIGNED_SENTENCES??"1200",10);
if(!Number.isSafeInteger(MAX_ALIGNED_SENTENCES)||MAX_ALIGNED_SENTENCES<120||MAX_ALIGNED_SENTENCES>10000)
 throw new RangeError("DATA30_UN_MAX_ALIGNED_SENTENCES must be an integer from 120 to 10000.");
export function splitAlignedId(id){
 if(typeof id!=="string"||!id.trim())throw new TypeError("UN aligned sentence ID is required.");
 const bucket=Number.parseInt(hash(id).slice(0,8),16)%100;
 return bucket<90?"train":bucket<95?"dev":"test";
}
export function createTranslationExamples(item,split){
 if(!item||typeof item.id!=="string"||!item.sentences||!["train","dev","test"].includes(split))throw new TypeError("Invalid aligned UN row or split.");
 const rows=[];
 for(const source of LANGS)for(const target of LANGS){
  if(source===target)continue;
  const inputText=item.sentences[source],targetText=item.sentences[target];
  if(typeof inputText!=="string"||!inputText.trim()||typeof targetText!=="string"||!targetText.trim())continue;
  const documentId=item.id+":"+source+"-"+target;
  rows.push({task:"translation",sourceLanguageTag:source,targetLanguageTag:target,inputText,targetText,
   provenance:{rightsBasis:"public-domain",rightsEvidence:"Official UN Parallel Corpus consists of United Nations official records and parliamentary documents in the public domain; preserve the UN disclaimer and required attribution.",
    sourceUrl:"https://www.un.org/dgacm/en/content/uncorpus",sourceId:"UN-Parallel-Corpus-v1.0-6way",documentId,
    sha256:hash(item.id+"\u0000"+inputText+"\u0000"+targetText),split},
   supervision:{kind:"parallel-translation",reviewStatus:"source-annotated",
    definition:"Source-provided manually translated sentence pair aligned in the official six-way corpus.",
    annotationSource:"UNv1.0.6way."+source+" / UNv1.0.6way."+target+" aligned by UNv1.0.6way.ids"}});
 }
 return rows;
}
const OUT=resolve(process.argv[3]??"2/.private-training-corpus/sources/un-parallel-corpus-v1/translation-source-annotated");
const hash=s=>createHash("sha256").update(s,"utf8").digest("hex");
const seedRandom=seed=>{let n=parseInt(hash(seed).slice(0,8),16)>>>0;return()=>{n=(Math.imul(n,1664525)+1013904223)>>>0;return n/0x100000000;};};
async function walk(root){
 const found=[];
 async function visit(dir,depth){if(depth>5)return;for(const entry of await readdir(dir,{withFileTypes:true})){if(entry.isSymbolicLink())continue;const p=join(dir,entry.name);if(entry.isDirectory())await visit(p,depth+1);else found.push(p);}}
 await visit(root,0);return found;
}
async function main(){
 const root=resolve(process.argv[2]??"2/.private-training-corpus/sources/un-parallel-corpus-v1/six-way-source");
 const files=await walk(root),byName=new Map(files.map(p=>[p.split(/[\\/]/u).at(-1),p]));
 const languageFiles=Object.fromEntries(LANGS.map(lang=>[lang,byName.get("UNv1.0.6way."+lang)]));
 const idsFile=byName.get("UNv1.0.6way.ids");
 if(LANGS.some(lang=>!languageFiles[lang])||!idsFile)throw new Error("Could not locate six aligned UNv1.0.6way language files and IDs. Found: "+files.map(p=>p.split(/[\\/]/u).at(-1)).filter(x=>x.includes("UNv1.0.6way")).join(", "));
 const catalog=await loadArea2SourceCorpusTargetCatalog(),baseTags=new Set(catalog.targets.map(x=>x.baseLanguage));
 for(const lang of LANGS)if(!baseTags.has(lang))throw new Error("UN language is not an exact DATA-30 base tag: "+lang);
 const paths=[...LANGS.map(x=>languageFiles[x]),idsFile],readers=paths.map(p=>readline.createInterface({input:createReadStream(p,{encoding:"utf8"}),crlfDelay:Infinity})),iters=readers.map(r=>r[Symbol.asyncIterator]());
 const rng=seedRandom("DATA30-UN-6WAY-v1"),sample=[];let seen=0;
 try{
  while(true){
   const next=await Promise.all(iters.map(it=>it.next()));
   if(next.every(x=>x.done))break;
   if(next.some(x=>x.done))throw new Error("UN aligned streams have different line counts near line "+(seen+1));
   const id=next[6].value.trim(),sentences=Object.fromEntries(LANGS.map((lang,i)=>[lang,next[i].value.trim()]));
   seen++;
   if(!id||LANGS.some(lang=>!sentences[lang]))continue;
   const item={id,sentences};
   if(sample.length<MAX_ALIGNED_SENTENCES)sample.push(item);
   else{const j=Math.floor(rng()*seen);if(j<MAX_ALIGNED_SENTENCES)sample[j]=item;}
  }
 }finally{for(const r of readers)r.close();}
 const bySplit={train:[],dev:[],test:[]};
 for(const item of sample){
  const split=splitAlignedId(item.id);
  bySplit[split].push(...createTranslationExamples(item,split));
 }
 await mkdir(OUT,{recursive:true,mode:0o700});
 const fileHashes={};
 for(const split of ["train","dev","test"]){
  const body=bySplit[split].map(x=>JSON.stringify(x)).join("\n")+(bySplit[split].length?"\n":"");
  if(!body)throw new Error("UN split is empty: "+split);
  await writeFile(join(OUT,split+".jsonl"),body,{mode:0o600});
  fileHashes[split]=hash(body);
 }
 const alignedBySplit={train:0,dev:0,test:0};
 for(const item of sample)alignedBySplit[splitAlignedId(item.id)]++;
 const totalExamples=Object.values(bySplit).reduce((sum,rows)=>sum+rows.length,0);
 const manifest={dataset:"United Nations Parallel Corpus v1.0 fully aligned six-way subcorpus",sourceDirectory:root,rights:"public-domain",attribution:"Acknowledge the United Nations and cite Ziemski, Junczys-Dowmunt and Pouliquen (LREC 2016). Retain official disclaimer.",languageTags:LANGS,sourceAlignedRowsObserved:seen,alignedRowsSampled:sample.length,sampling:"deterministic reservoir sample of "+sample.length+" six-way aligned rows; held-out split is grouped by aligned sentence ID before creating translation directions",alignedRowsBySplit:alignedBySplit,translationDirections:LANGS.length*(LANGS.length-1),examplesBySplit:Object.fromEntries(Object.entries(bySplit).map(([split,rows])=>[split,rows.length])),totalExamples,fileSha256BySplit:fileHashes,split:"90/5/5 deterministic train/dev/test by aligned source sentence ID; official 2015 development/test archive remains separate and untouched",supervision:"source-annotated manual translations",limitations:["Only six official base languages are covered; this does not prove regional tag coverage.","This supervises translation only, not semantic reasoning or comprehension.","The bounded reservoir sample is a CPU-sized experiment, not a replacement for full-corpus training.","Dev/test are held-out from the sampled training archive, not the official UN testset."]};
 await writeFile(join(OUT,"MANIFEST.json"),JSON.stringify(manifest,null,2)+"\n",{mode:0o600});
 process.stdout.write(JSON.stringify({status:"UN_TRANSLATION_SOURCE_ANNOTATIONS_IMPORTED",sourceAlignedRowsObserved:seen,alignedRowsSampled:sample.length,alignedRowsBySplit:alignedBySplit,translationDirections:manifest.translationDirections,examplesBySplit:manifest.examplesBySplit,totalExamples,outputDirectory:OUT},null,2)+"\n");
}
if(process.argv[1]&&resolve(process.argv[1])===new URL(import.meta.url).pathname)main().catch(e=>{process.stderr.write("UN TRANSLATION IMPORT FAILED: "+(e?.stack??String(e))+"\n");process.exitCode=1;});
