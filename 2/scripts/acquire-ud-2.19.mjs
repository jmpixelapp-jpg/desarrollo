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
import {join,resolve,basename,relative} from "node:path";
import {pipeline} from "node:stream/promises";
import {Readable} from "node:stream";
import {execFile} from "node:child_process";
import {promisify} from "node:util";
const exec=promisify(execFile);
const HANDLE="https://hdl.handle.net/11234/1-6316";
const REGISTRY=resolve("2/data/source-corpus-intake/target-registry.json");
const MAX_ROWS_PER_TASK_SPLIT={train:2500,dev:500,test:500};
const LANGUAGE_ALIASES={english:"en",chinese:"zh",mandarin:"zh",spanish:"es",french:"fr",german:"de",russian:"ru",japanese:"ja",portuguese:"pt",italian:"it",arabic:"ar",korean:"ko",dutch:"nl",hindi:"hi",bengali:"bn",urdu:"ur",turkish:"tr",polish:"pl",swedish:"sv",persian:"fa",indonesian:"id",vietnamese:"vi",greek:"el",hebrew:"he",ukrainian:"uk",romanian:"ro",czech:"cs",thai:"th",danish:"da",norwegian:"no",tamil:"ta"};
const LANDING="https://universaldependencies.org/download.html";
const ARCHIVE="ud-treebanks-v2.19.tgz";
const OUT=resolve(process.env.DATA30_ACQUISITION_DIR??"2/.private-training-corpus/sources/ud-v2.19");
const hash=async p=>{const h=createHash("sha256");for await(const b of createReadStream(p))h.update(b);return h.digest("hex");};
async function findArchive(){
 const api=new URL("https://lindat.mff.cuni.cz/repository/server/api/core/metadatabitstreams/search/byHandle");
 api.searchParams.set("handle","11234/1-6316");
 api.searchParams.set("fileGrpType","ORIGINAL");
 api.searchParams.set("size","200");
 const r=await fetch(api,{redirect:"follow",headers:{"accept":"application/json","user-agent":"DATA-30-UD-acquisition/1.1"}});
 if(!r.ok)throw new Error("LINDAT bitstream metadata API HTTP "+r.status);
 const payload=await r.json();
 const items=payload?._embedded?.metadatabitstreams??[];
 const candidates=items.filter(item=>typeof item.name==="string"&&item.name.startsWith("ud-treebanks-v2.19.")&&item.id!==undefined&&item.id!==null&&String(item.id).length>0);
 const selected=candidates.sort((x,y)=>{
  const rank=v=>v.name.endsWith(".tgz")||v.name.endsWith(".tar.gz")?0:v.name.endsWith(".zip")?1:2;
  return rank(x)-rank(y);
 })[0];
 if(!selected)throw new Error("La API oficial de LINDAT no devolvió un bitstream de treebanks v2.19 para el handle 11234/1-6316.");
 const url="https://lindat.mff.cuni.cz/repository/server/api/core/bitstreams/"+encodeURIComponent(String(selected.id))+"/content";
 return {url,landingUrl:api.toString(),archiveName:selected.name,bitstreamId:selected.id};
}
function safePaths(list){for(const raw of list.split(/\r?\n/u).filter(Boolean)){const p=raw.replace(/\\/gu,"/");if(p.startsWith("/")||/^[A-Za-z]:/u.test(p)||p.split("/").includes(".."))throw new Error("Ruta insegura en tar: "+p);}}
function readLicense(readme,license){
 const m=readme.match(/^\s*(?:\*\*)?License(?:\*\*)?\s*:\s*(.+?)\s*$/imu);
 const readmeValue=m?.[1]?.trim()??"";
 const licenseText=license.trim().slice(0,12000);
 const label=(readmeValue||licenseText.split(/\r?\n/u).slice(0,16).join(" ")).trim();
 const normalized=label.toLowerCase();
 let classification="REVIEW_REQUIRED";
 if(/\b(?:nc|non[ -]?commercial|nd|no[ -]?derivatives)\b/iu.test(normalized))classification="EXCLUDED_RESTRICTIVE_OR_NONCOMMERCIAL";
 else if(/^(?:public domain|public-domain|pd|cc0(?:[- ]1\.0)?(?: universal)?|creative commons zero)$/iu.test(normalized))classification="AUTO_ADMISSIBLE_PD_CC0";
 else if(/^cc by 4\.0(?:\s|$)/iu.test(normalized))classification="AUTO_ADMISSIBLE_CC_BY_4";
 else if(/^cc by(?:-sa)? [234]\.0(?:\s|$)/iu.test(normalized))classification="REVIEW_REQUIRED_ATTRIBUTION_OR_SHAREALIKE";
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

function languageTagForTreebank(directory, languageLabel, baseTags) {
 const candidates=[languageLabel??"",directory.replace(/^UD_/u,"").split("-")[0].replace(/_/gu," "),directory.replace(/^UD_/u,"")];
 for(const raw of candidates){const key=raw.toLowerCase().replace(/[^\p{L}]+/gu," ").trim();const code=LANGUAGE_ALIASES[key];if(code&&baseTags.has(code))return code;}
 return null;
}
function conlluSentences(text) {
 const out=[];
 for(const block of text.split(/\r?\n\s*\r?\n/u)){
  const lines=block.split(/\r?\n/u), tokenLines=lines.filter(x=>x&&!x.startsWith("#")), words=[];
  for(const line of tokenLines){const cols=line.split("\t");if(cols.length!==10||/^\d+-\d+$/u.test(cols[0])||/^\d+\.\d+$/u.test(cols[0]))continue;words.push(cols);}
  if(!words.length)continue;
  const textLine=lines.find(x=>x.startsWith("# text = "));
  const sentence=(textLine?textLine.slice(9):words.map(x=>x[1]).join(" ")).trim();
  if(!sentence)continue;
  out.push({sentence,morphology:words.map(x=>[x[1],x[2],x[3],x[4],x[5]].join("|")).join("\n"),syntax:words.map(x=>[x[0],x[1],x[6],x[7],x[8]].join("|")).join("\n"),raw:block});
 }
 return out;
}
function sampleRows(rows,cap,seed){
 let state=parseInt(createHash("sha256").update(seed).digest("hex").slice(0,8),16)>>>0;
 const random=()=>{state=(Math.imul(state,1664525)+1013904223)>>>0;return state/0x100000000;};
 const kept=[];
 for(let i=0;i<rows.length;i++){if(i<cap)kept.push(rows[i]);else{const j=Math.floor(random()*(i+1));if(j<cap)kept[j]=rows[i];}}
 return kept;
}
async function importSourceAnnotations(treebanks, root) {
 const registry=JSON.parse(await readFile(REGISTRY,"utf8")), baseTags=new Set(registry.languages.map(x=>x.baseLanguage));
 const rows={train:{morphology:[],syntax:[]},dev:{morphology:[],syntax:[]},test:{morphology:[],syntax:[]}},coverage={};
 for(const tb of treebanks){
  if(!["AUTO_ADMISSIBLE_PD_CC0","AUTO_ADMISSIBLE_CC_BY_4"].includes(tb.classification))continue;
  const tag=languageTagForTreebank(tb.directory,tb.languageLabel,baseTags);
  coverage[tb.directory]={languageLabel:tb.languageLabel,matchedBaseTag:tag,counts:{}};
  if(!tag)continue;
  const folder=join(root,tb.relativePath??tb.directory),files=await readdir(folder);
  for(const split of ["train","dev","test"]){
   const file=files.find(x=>x.toLowerCase().endsWith("-ud-"+split+".conllu"));if(!file)continue;
   const raw=await readFile(join(folder,file),"utf8"),fileHash=createHash("sha256").update(raw).digest("hex"),sentences=conlluSentences(raw);
   for(let i=0;i<sentences.length;i++){
    const s=sentences[i],documentId=tb.directory+"/"+file+"#sentence-"+(i+1),sha256=createHash("sha256").update(s.raw).digest("hex");
    const provenance={rightsBasis:tb.classification==="AUTO_ADMISSIBLE_CC_BY_4"?"CC-BY-4.0":/cc0/iu.test(tb.readmeLicense)?"CC0-1.0":"public-domain",rightsEvidence:"Treebank-specific README License: "+(tb.readmeLicense||"not stated")+"; source LICENSE file retained in inventory. "+(tb.classification==="AUTO_ADMISSIBLE_CC_BY_4"?"CC BY 4.0 requires attribution; preserve treebank and contributor attribution.":"Explicit public-domain/CC0 declaration."),sourceUrl:HANDLE,sourceId:"UD-2.19:"+tb.directory,documentId,sha256,sourceFileSha256:fileHash,split};
    rows[split].morphology.push({task:"morphology",sourceLanguageTag:tag,targetLanguageTag:tag,inputText:s.sentence,targetText:s.morphology,provenance,supervision:{kind:"morphological-analysis",reviewStatus:"source-annotated",definition:"Source CoNLL-U FORM, LEMMA, UPOS, XPOS and FEATS annotations.",annotationSource:"Universal Dependencies 2.19 "+file}});
    rows[split].syntax.push({task:"syntax",sourceLanguageTag:tag,targetLanguageTag:tag,inputText:s.sentence,targetText:s.syntax,provenance,supervision:{kind:"syntactic-analysis",reviewStatus:"source-annotated",definition:"Source CoNLL-U ID, FORM, HEAD, DEPREL and DEPS annotations.",annotationSource:"Universal Dependencies 2.19 "+file}});
   }
   coverage[tb.directory].counts[split]={sentences:sentences.length,file,sha256:fileHash};
  }
 }
 const outputDir=join(OUT,"source-annotated");await mkdir(outputDir,{recursive:true,mode:0o700});
 const totals={};
 for(const split of ["train","dev","test"]){
  const combined=[];
  for(const task of ["morphology","syntax"]){
   const selected=sampleRows(rows[split][task],MAX_ROWS_PER_TASK_SPLIT[split],"UD-2.19:"+split+":"+task);
   const file=join(outputDir,split+"-"+task+".jsonl"),body=selected.map(x=>JSON.stringify(x)).join("\n")+(selected.length?"\n":"");
   await writeFile(file,body,{mode:0o600});combined.push(...selected);totals[split]??={};totals[split][task]={available:rows[split][task].length,selected:selected.length};
  }
  await writeFile(join(outputDir,split+".jsonl"),combined.map(x=>JSON.stringify(x)).join("\n")+(combined.length?"\n":""),{mode:0o600});
 }
 return {coverage,totals,outputDirectory:outputDir};
}

async function main(){
 await mkdir(OUT,{recursive:true,mode:0o700});
 const {url,landingUrl,archiveName,bitstreamId}=await findArchive(),archive=join(OUT,archiveName);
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
  treebanks.push({directory:dir.name,relativePath:relative(root,dir.path),languageLabel:lang,readmeFile:readmeName??null,licenseFile:licenseName??null,...lic,splits});
 }
 const imported=await importSourceAnnotations(treebanks,root);
 const summary={dataset:"Universal Dependencies 2.19",releaseDate:"2026-11-15",officialLandingPage:LANDING,officialHandle:HANDLE,resolvedLandingUrl:landingUrl,archiveUrl:url,archive:{name:archiveName,bitstreamId,bytes:archiveBytes,sha256:await hash(archive)},acquiredAt:new Date().toISOString(),treebankCount:treebanks.length,languageLabelCount:new Set(treebanks.map(x=>x.languageLabel).filter(Boolean)).size,licenseCounts:Object.fromEntries([...new Set(treebanks.map(x=>x.classification))].map(k=>[k,treebanks.filter(x=>x.classification===k).length])),sourceAnnotatedImport:imported,treebanks,limitations:["UD source language tags are mapped only to exact base tags in DATA-30; this does not establish regional BCP-47 coverage.","CoNLL-U source annotations supervise morphology and syntax only.","Only explicit PD/CC0 and CC BY 4.0 treebanks are imported; CC BY 4.0 attribution is retained. CC BY-SA and custom licenses require review; NC and ND are excluded.","Source-provided annotations are not independent human verification by DATA-30.","Original train/dev/test splits are preserved; evaluation splits are never merged into train."]};
 await writeFile(join(OUT,"UD-2.19-INVENTORY.json"),JSON.stringify(summary,null,2)+"\n",{flag:"wx",mode:0o600});
 process.stdout.write(JSON.stringify({status:"DOWNLOADED_INVENTORIED_AND_IMPORTED_SOURCE_ANNOTATIONS",outputDirectory:OUT,archive:summary.archive,treebankCount:summary.treebankCount,languageLabelCount:summary.languageLabelCount,licenseCounts:summary.licenseCounts,autoAdmissiblePdCc0:summary.licenseCounts.AUTO_ADMISSIBLE_PD_CC0??0,autoAdmissibleCcBy4:summary.licenseCounts.AUTO_ADMISSIBLE_CC_BY_4??0,sourceAnnotatedImport:imported,trainingReadiness:"MORPHOLOGY_SYNTAX_SOURCE_ANNOTATED_SUBSET_ONLY"},null,2)+"\n");
}
main().catch(e=>{process.stderr.write("UD ACQUISITION FAILED: "+(e?.stack??String(e))+"\n");process.exitCode=1;});
