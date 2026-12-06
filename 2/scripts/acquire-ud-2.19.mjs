#!/usr/bin/env node
/**
 * Download UD 2.19 from the official LINDAT handle, inventory every treebank,
 * read its own README/LICENSE and preserve official CoNLL-U splits. Only
 * public-domain/CC0 treebanks are marked automatically admissible; other
 * licenses are reported for review and never silently included.
 */
import {createHash} from "node:crypto";
import {createWriteStream,createReadStream} from "node:fs";
import {mkdir,readFile,readdir,stat,writeFile} from "node:fs/promises";
import {join,resolve,basename} from "node:path";
import {pipeline} from "node:stream/promises";
import {Readable} from "node:stream";
import {execFile} from "node:child_process";
import {promisify} from "node:util";
const exec=promisify(execFile);
const HANDLE="https://hdl.handle.net/11234/1-6316";
const LANDING="https://universaldependencies.org/download.html";
const ARCHIVE="ud-treebanks-v2.19.tgz";
const OUT=resolve(process.env.DATA30_ACQUISITION_DIR??"2/.private-training-corpus/sources/ud-v2.19");
const hash=async p=>{const h=createHash("sha256");for await(const b of createReadStream(p))h.update(b);return h.digest("hex");};
async function findArchive(){
 const r=await fetch(HANDLE,{redirect:"follow",headers:{"user-agent":"DATA-30-UD-acquisition/1.0"}});
 if(!r.ok)throw new Error("LINDAT handle HTTP "+r.status);
 const html=await r.text();
 const candidates=[...html.matchAll(/(?:href|src)\s*=\s*["']([^"']+)["']/giu)].map(x=>new URL(x[1].replace(/&amp;/gu,"&"),r.url).href);
 const found=candidates.find(u=>decodeURIComponent(u).includes(ARCHIVE));
 if(!found)throw new Error("No se encontró el enlace exacto "+ARCHIVE+" en el registro oficial LINDAT; no se adivina una URL.");
 return {url:found,landingUrl:r.url};
}
function safePaths(list){for(const raw of list.split(/\r?\n/u).filter(Boolean)){const p=raw.replace(/\\/gu,"/");if(p.startsWith("/")||/^[A-Za-z]:/u.test(p)||p.split("/").includes(".."))throw new Error("Ruta insegura en tar: "+p);}}
function readLicense(readme,license){
 const m=readme.match(/^\s*License\s*:\s*(.+?)\s*$/imu);
 const readmeValue=m?.[1]?.trim()??"";
 const licenseText=license.trim().slice(0,12000);
 const combined=(readmeValue+" "+licenseText).toLowerCase();
 let classification="REVIEW_REQUIRED";
 if(/\b(public domain|public-domain|cc0(?:-1\.0)?|creative commons zero)\b/iu.test(combined))classification="AUTO_ADMISSIBLE_PD_CC0";
 else if(/\b(nc|non[- ]commercial|nd|no[- ]derivatives)\b/iu.test(combined))classification="EXCLUDED_RESTRICTIVE_OR_NONCOMMERCIAL";
 else if(/\b(cc[- ]by(?:-sa)?(?:[- ][234]\.0)?|cc by(?:-sa)? [234]\.0)\b/iu.test(combined))classification="REVIEW_REQUIRED_ATTRIBUTION_OR_SHAREALIKE";
 return {readmeLicense:readmeValue,licenseFileExcerpt:licenseText,classification};
}
function parseConllu(text){
 let sentences=0,tokens=0,annotated=0;
 for(const block of text.split(/\r?\n\s*\r?\n/u)){
  const lines=block.split(/\r?\n/u).filter(x=>x&&!x.startsWith("#"));
  if(!lines.length)continue;sentences++;
  for(const line of lines){const c=line.split("\t");if(c.length!==10||/^\d+-\d+$/u.test(c[0])||/^\d+\.\d+$/u.test(c[0]))continue;tokens++;if(c[3]!=="_"||c[5]!=="_"||c[7]!=="_")annotated++;}
 }
 return {sentences,tokens,annotatedTokens:annotated};
}
async function findTreebankDirectories(root){
 const found=[];
 async function walk(dir,depth){
  if(depth>3)return;
  for(const entry of await readdir(dir,{withFileTypes:true})){
   if(entry.isSymbolicLink())continue;
   const path=join(dir,entry.name);
   if(entry.isDirectory()&&entry.name.startsWith("UD_")){found.push({name:entry.name,path});continue;}
   if(entry.isDirectory())await walk(path,depth+1);
  }
 }
 await walk(root,0);return found;
}
async function main(){
 await mkdir(OUT,{recursive:true,mode:0o700});
 const {url,landingUrl}=await findArchive(),archive=join(OUT,ARCHIVE);
 const response=await fetch(url,{redirect:"follow",headers:{"user-agent":"DATA-30-UD-acquisition/1.0"}});
 if(!response.ok||!response.body)throw new Error("UD archive download HTTP "+response.status);
 await pipeline(Readable.fromWeb(response.body),createWriteStream(archive,{flags:"wx",mode:0o600}));
 const archiveBytes=(await stat(archive)).size;if(!archiveBytes)throw new Error("Empty UD archive");
 const {stdout}=await exec("tar",["-tzf",archive],{maxBuffer:256*1024*1024});safePaths(stdout);
 const root=join(OUT,"extracted");await mkdir(root,{recursive:true,mode:0o700});
 await exec("tar",["-xzf",archive,"-C",root,"--no-same-owner","--no-same-permissions"],{maxBuffer:32*1024*1024});
 const dirs=await findTreebankDirectories(root),treebanks=[];
 for(const dir of dirs){
  const folder=dir.path,files=await readdir(folder);
  const readmeName=files.find(x=>/^README(?:\.md|\.txt)?$/iu.test(x)),licenseName=files.find(x=>/^LICENSE(?:\.txt|\.md)?$/iu.test(x));
  const readme=readmeName?await readFile(join(folder,readmeName),"utf8"):"";
  const license=licenseName?await readFile(join(folder,licenseName),"utf8"):"";
  const lic=readLicense(readme,license);
  const splits={};
  for(const split of ["train","dev","test"]){
   const file=files.find(x=>x.toLowerCase().endsWith("-ud-"+split+".conllu"));
   if(file){const text=await readFile(join(folder,file),"utf8");splits[split]={file,...parseConllu(text),sha256:createHash("sha256").update(text).digest("hex")};}
  }
  const lang=readme.match(/^Language\s*:\s*(.+?)\s*$/imu)?.[1]?.trim()??null;
  treebanks.push({directory:dir.name,languageLabel:lang,readmeFile:readmeName??null,licenseFile:licenseName??null,...lic,splits});
 }
 const summary={dataset:"Universal Dependencies 2.19",releaseDate:"2026-11-15",officialLandingPage:LANDING,officialHandle:HANDLE,resolvedLandingUrl:landingUrl,archiveUrl:url,archive:{name:ARCHIVE,bytes:archiveBytes,sha256:await hash(archive)},acquiredAt:new Date().toISOString(),treebankCount:treebanks.length,languageLabelCount:new Set(treebanks.map(x=>x.languageLabel).filter(Boolean)).size,licenseCounts:Object.fromEntries([...new Set(treebanks.map(x=>x.classification))].map(k=>[k,treebanks.filter(x=>x.classification===k).length])),treebanks,limitations:["A UD treebank language code is not evidence of regional BCP-47 tag coverage.","CoNLL-U provides morphology and syntax annotations where populated; it does not supervise all nine DATA-30 tasks.","Only PD/CC0 treebanks are automatically admissible. Other license classes require individual rights review; NC and ND are excluded.","Source-provided annotations are not independent human verification by DATA-30.","Preserve original README, LICENSE and train/dev/test splits; do not merge evaluation splits into training."]};
 await writeFile(join(OUT,"UD-2.19-INVENTORY.json"),JSON.stringify(summary,null,2)+"\n",{flag:"wx",mode:0o600});
 process.stdout.write(JSON.stringify({status:"DOWNLOADED_AND_INVENTORIED",outputDirectory:OUT,archive:summary.archive,treebankCount:summary.treebankCount,languageLabelCount:summary.languageLabelCount,licenseCounts:summary.licenseCounts,autoAdmissible:summary.licenseCounts.AUTO_ADMISSIBLE_PD_CC0??0,trainingReadiness:"INVENTORY_ONLY_NOT_YET_IMPORTED"},null,2)+"\n");
}
main().catch(e=>{process.stderr.write("UD ACQUISITION FAILED: "+(e?.stack??String(e))+"\n");process.exitCode=1;});
