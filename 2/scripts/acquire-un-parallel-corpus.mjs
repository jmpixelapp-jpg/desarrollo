#!/usr/bin/env node
/**
 * Acquire official UN Parallel Corpus v1.0 six-way archive.
 * Preserve original chunks, SHA-256, source URLs, official evaluation split,
 * attribution and rights evidence. Acquisition only; no fabricated task labels.
 */
import { createHash } from "node:crypto";
import { createWriteStream, createReadStream } from "node:fs";
import { mkdir, stat, writeFile } from "node:fs/promises";
import { join, resolve } from "node:path";
import { pipeline } from "node:stream/promises";
import { Readable } from "node:stream";
import { execFile } from "node:child_process";
import { promisify } from "node:util";
const exec=promisify(execFile);
const PAGE="https://www.un.org/dgacm/content/uncorpus/Download";
const OUT=resolve(process.env.DATA30_ACQUISITION_DIR??"2/.private-training-corpus/sources/un-parallel-corpus-v1");
const CHUNKS=["UNv1.0.6way.tar.gz.00","UNv1.0.6way.tar.gz.01","UNv1.0.6way.tar.gz.02","UNv1.0.6way.tar.gz.03"];
async function digest(path){const h=createHash("sha256");for await(const b of createReadStream(path))h.update(b);return h.digest("hex");}
function checkTarPaths(list){for(const raw of list.split(/\r?\n/u).filter(Boolean)){const p=raw.replace(/\\/gu,"/");if(p.startsWith("/")||/^[A-Za-z]:/u.test(p)||p.split("/").includes(".."))throw new Error("Unsafe archive path: "+p);}}
async function discover(){
 const r=await fetch(PAGE,{redirect:"follow",headers:{"user-agent":"DATA-30-corpus-acquisition/1.0"}});
 if(!r.ok)throw new Error("Official UN download page HTTP "+r.status);
 const html=await r.text(),found=new Map();
 for(const m of html.matchAll(/href\s*=\s*["']([^"']+)["']/giu)){
  const href=m[1].replace(/&amp;/gu,"&"),name=decodeURIComponent(href.split(/[/?#]/u).filter(Boolean).at(-1)??"");
  if(CHUNKS.includes(name)||name==="UNv1.0.testsets.tar.gz")found.set(name,new URL(href,PAGE).href);
 }
 for(const n of [...CHUNKS,"UNv1.0.testsets.tar.gz"])if(!found.has(n))throw new Error("Missing official archive link: "+n);
 return found;
}
async function download(url,path){
 try{const info=await stat(path);if(info.size>0)return {url,finalUrl:url,bytes:info.size,sha256:await digest(path),reusedExistingFile:true};}catch{}
 const r=await fetch(url,{redirect:"follow",headers:{"user-agent":"DATA-30-corpus-acquisition/1.0"}});
 if(!r.ok||!r.body)throw new Error("Download HTTP "+r.status+" for "+url);
 await pipeline(Readable.fromWeb(r.body),createWriteStream(path,{flags:"wx",mode:0o600}));
 const bytes=(await stat(path)).size;if(!bytes)throw new Error("Empty download: "+url);
 return {url,finalUrl:r.url,bytes,sha256:await digest(path)};
}
async function concatenate(parts,target){
 const out=createWriteStream(target,{flags:"wx",mode:0o600});
 for(const part of parts)await pipeline(createReadStream(part),out,{end:false});
 out.end();await new Promise((ok,bad)=>{out.once("finish",ok);out.once("error",bad);});
}
async function extract(archive,target){
 await mkdir(target,{recursive:true,mode:0o700});
 const {stdout}=await exec("tar",["-tzf",archive],{maxBuffer:128*1024*1024});
 checkTarPaths(stdout);
 await exec("tar",["-xzf",archive,"-C",target,"--no-same-owner","--no-same-permissions"],{maxBuffer:16*1024*1024});
}
async function main(){
 await mkdir(OUT,{recursive:true,mode:0o700});const links=await discover();
 const partDir=join(OUT,"download-parts");await mkdir(partDir,{recursive:true,mode:0o700});
 const manifest={dataset:"United Nations Parallel Corpus v1.0",sourcePage:PAGE,acquiredAt:new Date().toISOString(),rightsBasis:"public-domain",rightsEvidence:"Official UN corpus page identifies official records and parliamentary documents as public domain; retain the UN disclaimer.",requiredAttribution:"Ziemski, M., Junczys-Dowmunt, M., and Pouliquen, B. (2016), The United Nations Parallel Corpus, LREC'16. Acknowledge the United Nations as source.",parts:[],archives:[],limitations:["Six official languages only: ar, zh, en, fr, ru, es.","Manually translated parallel text supports translation-pair supervision only; it does not supply verified labels for all nine DATA-30 tasks.","Does not establish coverage of the 97 exact DATA-30 tags.","Official test/dev archive is evaluation-only and must never be merged into training."]};
 const paths=[];
 for(const n of CHUNKS){const p=join(partDir,n);manifest.parts.push({name:n,...await download(links.get(n),p)});paths.push(p);}
 const archive=join(OUT,"UNv1.0.6way.tar.gz");try{const info=await stat(archive);if(!info.size)throw new Error("Empty existing archive");}catch{await concatenate(paths,archive);}
 manifest.archives.push({name:"UNv1.0.6way.tar.gz",bytes:(await stat(archive)).size,sha256:await digest(archive),role:"source corpus; no inferred task labels"});
 await extract(archive,join(OUT,"six-way-source"));
 const test=join(OUT,"UNv1.0.testsets.tar.gz");
 manifest.archives.push({name:"UNv1.0.testsets.tar.gz",...await download(links.get("UNv1.0.testsets.tar.gz"),test),role:"official evaluation only; never train"});
 await extract(test,join(OUT,"official-test-dev"));
 await writeFile(join(OUT,"ACQUISITION-MANIFEST.json"),JSON.stringify(manifest,null,2)+"\n",{flag:"wx",mode:0o600});
 process.stdout.write(JSON.stringify({status:"ACQUIRED_AND_HASHED",outputDirectory:OUT,parts:manifest.parts.length,archives:manifest.archives,trainingReadiness:"NOT_READY_FOR_NINE_TASK_TRAINING"},null,2)+"\n");
}
main().catch(e=>{process.stderr.write("UN ACQUISITION FAILED: "+(e?.stack??String(e))+"\n");process.exitCode=1;});
