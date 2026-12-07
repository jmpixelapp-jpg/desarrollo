#!/usr/bin/env node
/**
 * Acquire pinned MOT v1.11 public-domain VOA articles for eight DATA-30
 * base languages. The MOT collection is CC BY 4.0; source text is PD.
 * Article-level splits, SHA-256 provenance, weak continuation only.
 */
import {createHash} from "node:crypto";
import {createWriteStream} from "node:fs";
import {mkdir,readFile,readdir,stat,writeFile,rm} from "node:fs/promises";
import {resolve,join,relative,sep} from "node:path";
import {spawnSync} from "node:child_process";
import {pipeline} from "node:stream/promises";
import {Readable} from "node:stream";

const RELEASE="v1.11";
const README_URL="https://github.com/bltlab/mot/blob/main/README.md";
const PAPER_URL="https://aclanthology.org/2022.lrec-1.224/";
export const MOT_SOURCES=[
 {tag:"el",iso3:"ell",asset:"ell_gr_voanews.tgz",size:43205160},
 {tag:"fa",iso3:"fas",asset:"fas_ir_voanews.tgz",size:384135156},
 {tag:"id",iso3:"ind",asset:"ind_voaindonesia.tgz",size:287744924},
 {tag:"ko",iso3:"kor",asset:"kor_voakorea.tgz",size:343095260},
 {tag:"th",iso3:"tha",asset:"tha_voathai.tgz",size:60610755},
 {tag:"tr",iso3:"tur",asset:"tur_amerikaninsesi.tgz",size:219280046},
 {tag:"ur",iso3:"urd",asset:"urd_urduvoa.tgz",size:267439194},
 {tag:"vi",iso3:"vie",asset:"vie_voatiengviet.tgz",size:356287673}
];
export const MOT_SPLITS=["train","dev","test"],MOT_CAPS={train:2000,dev:500,test:500};
const MAX_ARCHIVE=450*1024*1024,MAX_JSON=16*1024*1024,MAX_FILES=500000;
const sha=b=>createHash("sha256").update(b).digest("hex");
function rng(seed){let n=Number.parseInt(sha(seed).slice(0,8),16)>>>0;return()=>{n=(Math.imul(n,1664525)+1013904223)>>>0;return n/0x100000000;};}
export function splitFor(id){const n=Number.parseInt(sha(id).slice(0,8),16)%10;return n===0?"dev":n===1?"test":"train";}
function pushReservoir(state,seen,random,split,row){seen[split]++;const cap=MOT_CAPS[split],bucket=state[split];if(bucket.length<cap)bucket.push(row);else{const j=Math.floor(random[split]()*seen[split]);if(j<cap)bucket[j]=row;}}
async function download(url,path,expectedSize){
 const response=await fetch(url,{signal:AbortSignal.timeout(30*60*1000),headers:{"user-agent":"DATA-30-MOT-v1.11-authorized-corpus-intake/1.0"}});
 if(!response.ok)throw new Error("HTTP "+response.status+" downloading "+url);
 const length=Number(response.headers.get("content-length")||0);
 if(length&&length!==expectedSize)throw new Error("Unexpected content length "+length+" for "+url);
 if(length>MAX_ARCHIVE)throw new Error("Archive exceeds configured size cap: "+length);
 await pipeline(Readable.fromWeb(response.body),createWriteStream(path,{flags:"wx",mode:0o600}));
 const info=await stat(path);if(info.size!==expectedSize)throw new Error("Downloaded size mismatch: "+info.size+" != "+expectedSize);
}
export function parseAndHashDocumentBytes(rawBytes) {
 const bytes = Buffer.from(rawBytes);
 let text;
 try { text = new TextDecoder("utf-8", {fatal:true}).decode(bytes); }
 catch { throw new Error("MOT JSON document contains invalid UTF-8 bytes."); }
 return {document:JSON.parse(text),sha256:sha(bytes)};
}
export function validateTarListing(verboseLines, entryCount = verboseLines.length) {
 if (!Array.isArray(verboseLines) || verboseLines.length !== entryCount) throw new Error("Tar verbose listing count mismatch.");
 for (const line of verboseLines) {
  const type = line[0];
  // Only regular files and directories are needed by the JSON corpus adapter.
  // Reject symlinks, hard links, devices, FIFOs and other special entries before extraction.
  if (type !== "-" && type !== "d") throw new Error("Unsafe tar entry type (links/special files are forbidden): " + line);
 }
 return true;
}
function listTar(archive){
 const result=spawnSync("tar",["--quoting-style=escape","-tzf",archive],{encoding:"utf8",maxBuffer:256*1024*1024});
 if(result.status!==0)throw new Error("Cannot list archive: "+(result.stderr||result.error?.message||result.status));
 const entries=result.stdout.split(/\r?\n/u).filter(Boolean);
 if(entries.length>MAX_FILES)throw new Error("Archive exceeds file-count cap: "+entries.length);
 for(const name of entries){
  if(name.startsWith("/")||name.split("/").some(part=>part===".."||part==="."))throw new Error("Unsafe tar path: "+name);
 }
 const verbose=spawnSync("tar",["--quoting-style=escape","-tvzf",archive],{encoding:"utf8",maxBuffer:256*1024*1024});
 if(verbose.status!==0)throw new Error("Cannot inspect archive entry types: "+(verbose.stderr||verbose.error?.message||verbose.status));
 validateTarListing(verbose.stdout.split(/\r?\n/u).filter(Boolean),entries.length);
 return entries;
}
async function walk(dir){
 const out=[],stack=[dir];
 while(stack.length){const current=stack.pop();for(const entry of await readdir(current,{withFileTypes:true})){const path=join(current,entry.name);if(entry.isSymbolicLink())continue;if(entry.isDirectory())stack.push(path);else if(entry.isFile()&&entry.name.endsWith(".json"))out.push(path);}}
 return out.sort();
}
export function buildRows(doc,source,documentId,rawHash){
 if(doc.content_type!=="article"||doc.site_language!==source.iso3||!Array.isArray(doc.paragraphs)||doc.paragraphs.length<2)return null;
 const paragraphs=doc.paragraphs.map(x=>typeof x==="string"?x.replace(/\s+/gu," ").trim():"").filter(x=>x.length>=80&&x.length<=12000);
 if(paragraphs.length<2)return null;
 const split=splitFor(source.tag+":"+documentId);
 const rows=[];
 for(let i=1;i<paragraphs.length;i++){
  const inputText=paragraphs.slice(Math.max(0,i-2),i).join("\n"),targetText=paragraphs[i];
  if(inputText.length<80||targetText.length<80)continue;
  rows.push({task:"generation",sourceLanguageTag:source.tag,targetLanguageTag:source.tag,inputText,targetText,provenance:{
   rightsBasis:"public-domain",sourceId:"MOT-"+RELEASE+"-"+source.asset,documentId,sha256:rawHash,
   sourceUrl:typeof doc.url==="string"&&/^https?:\/\//u.test(doc.url)?doc.url:null,
   collectionLicense:"CC BY 4.0",attribution:"Palen-Michel, C., Kim, J., & Lignos, C. (2022). Multilingual Open Text Release 1. Public Domain News in 44 Languages. VOA source material; MOT collection CC BY 4.0.",
   rightsEvidence:"MOT README states VOA source material is public domain and collection is CC BY 4.0: "+README_URL+"; release pinned to "+RELEASE+". Paper: "+PAPER_URL,
   split
  },supervision:{kind:"continuation",reviewStatus:"machine-derived",definition:"Adjacent article-paragraph continuation objective; weak autoregressive signal, not expert semantic annotation.",annotationSource:"Original paragraph order in the MOT v1.11 JSON article document."}});
 }
 return {split,rows};
}
async function main(){
 const outputArg=process.argv.slice(2).find(x=>!x.startsWith("--"));
 if(!outputArg||process.argv.includes("--help")){process.stdout.write("Uso: node scripts/acquire-mot-pd-multilingual.mjs <directorio-privado>\n");if(!outputArg)process.exitCode=2;return;}
 const out=resolve(outputArg),archiveDir=join(out,"archives"),extractDir=join(out,"extracted");
 await mkdir(archiveDir,{recursive:true,mode:0o700});await mkdir(extractDir,{recursive:true,mode:0o700});
 const report={schemaVersion:"1.0.0",release:RELEASE,source:"Multilingual Open Text (MOT)",rightsBasis:"public-domain",collectionLicense:"CC BY 4.0",languages:{},rawTextIncluded:false,documentsRead:0,documentsUsed:0,examplesByLanguage:{}};
 for(const source of MOT_SOURCES){
  const archive=join(archiveDir,source.asset),dest=join(extractDir,source.tag);
  try{
   const url="https://github.com/bltlab/mot/releases/download/"+RELEASE+"/"+source.asset;
   await download(url,archive,source.size);
   const archiveHash=sha(await readFile(archive));
   const entries=listTar(archive);
   await mkdir(dest,{recursive:true,mode:0o700});
   const extracted=spawnSync("tar",["-xzf",archive,"-C",dest,"--no-same-owner","--no-same-permissions"],{encoding:"utf8",maxBuffer:16*1024*1024});
   if(extracted.status!==0)throw new Error("Extraction failed: "+(extracted.stderr||extracted.error?.message||extracted.status));
   const files=await walk(dest);
   const state=Object.fromEntries(MOT_SPLITS.map(s=>[s,[]])),seen=Object.fromEntries(MOT_SPLITS.map(s=>[s,0])),random=Object.fromEntries(MOT_SPLITS.map(s=>[s,rng("MOT-v1.11:"+source.tag+":"+s)]));
   let documentsRead=0,documentsUsed=0,examples=0;
   for(const file of files){
    const info=await stat(file);if(info.size>MAX_JSON)continue;
    let parsed;try{parsed=parseAndHashDocumentBytes(await readFile(file));}catch{continue;}
    const {document:doc,sha256:rawHash}=parsed;
    documentsRead++;
    if(doc.content_type!=="article"||doc.site_language!==source.iso3)continue;
    const rel=relative(dest,file).split(sep).join("/");
    const built=buildRows(doc,source,rel,rawHash);if(!built||!built.rows.length)continue;
    documentsUsed++;examples+=built.rows.length;
    for(const row of built.rows)pushReservoir(state,seen,random,built.split,{...row,provenance:{...row.provenance,sourceArchiveSha256:archiveHash}});
   }
   for(const split of MOT_SPLITS)await writeFile(join(out,source.tag+"-"+split+".jsonl"),state[split].map(x=>JSON.stringify(x)).join("\n")+(state[split].length?"\n":""),{mode:0o600});
   const selected=Object.fromEntries(MOT_SPLITS.map(s=>[s,state[s].length]));
   if(!selected.train||!selected.dev||!selected.test)throw new Error("Insufficient documents for article-level train/dev/test split: "+JSON.stringify(selected));
   report.languages[source.tag]={iso6393:source.iso3,asset:source.asset,assetBytes:source.size,archiveSha256:archiveHash,archiveEntries:entries.length,documentsRead,documentsUsed,examples,selectedBySplit:selected};
   report.documentsRead+=documentsRead;report.documentsUsed+=documentsUsed;report.examplesByLanguage[source.tag]={available:examples,selectedBySplit:selected};
   await rm(archive,{force:true});
   await rm(dest,{recursive:true,force:true});
  }catch(error){report.languages[source.tag]={status:"quarantined",asset:source.asset,error:error?.message??String(error)};await writeFile(join(out,"MOT-V1.11-INTAKE-MANIFEST.json"),JSON.stringify(report,null,2)+"\n",{mode:0o600});throw new Error("MOT acquisition failed for "+source.tag+": "+(error?.message??String(error)));}
 }
 await writeFile(join(out,"MOT-V1.11-INTAKE-MANIFEST.json"),JSON.stringify(report,null,2)+"\n",{mode:0o600});
 process.stdout.write(JSON.stringify({status:"MOT_PD_CC_BY_4_0_MULTILINGUAL_ACQUISITION_READY",release:RELEASE,documentsRead:report.documentsRead,documentsUsed:report.documentsUsed,examplesByLanguage:report.examplesByLanguage,outputDirectory:out},null,2)+"\n");
}
if(process.argv[1]&&resolve(process.argv[1])===new URL(import.meta.url).pathname)main().catch(error=>{process.stderr.write("MOT PD MULTILINGUAL INTAKE FAILED: "+(error?.stack??String(error))+"\n");process.exitCode=1;});
