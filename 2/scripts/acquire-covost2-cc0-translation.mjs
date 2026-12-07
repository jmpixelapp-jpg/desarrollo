#!/usr/bin/env node
/**
 * Acquire text-only CoVoST 2 parallel examples for DATA-30.
 * Rights: CoVoST data CC0-1.0 + Common Voice 4 language transcripts CC0-1.0.
 * Audio, speaker IDs, demographics and contributor metadata are never retained.
 * The archived Common Voice release is read only to join the source sentence
 * to the CoVoST CC0 translation TSV. Raw text remains in private staging.
 */
import {createHash} from "node:crypto";
import {createWriteStream} from "node:fs";
import {mkdir,readFile,rm,stat,writeFile} from "node:fs/promises";
import {tmpdir} from "node:os";
import {join,resolve} from "node:path";
import {execFileSync} from "node:child_process";
import {pipeline} from "node:stream/promises";
import {Readable} from "node:stream";
import {loadArea2SourceCorpusTargetCatalog} from "./source-corpus-target-catalog.mjs";
import {assertArea2ExternalDatasetAllowed} from "./external-training-source-policy.mjs";

export const COVOST_PIN="4cddf32dedd6bfef86ca3a40f49b27e252650f3f";
export const COVOST_LICENSE_URL="https://github.com/facebookresearch/covost/blob/"+COVOST_PIN+"/LICENSE";
export const COVOST_README_URL="https://github.com/facebookresearch/covost/blob/"+COVOST_PIN+"/README.md";
export const COMMON_VOICE_TERMS_URL="https://commonvoice.mozilla.org/en/terms";
export const COMMON_VOICE_RELEASE="cv-corpus-4-2019-12-10";
export const LOCALES=Object.freeze(["en","fa","id","ta","tr"]);
export const DIRECTIONS=Object.freeze([
 ["fa","en"],["id","en"],["ta","en"],["tr","en"],
 ["en","fa"],["en","id"],["en","ta"],["en","tr"]
]);
const OUT=resolve(process.env.DATA30_ACQUISITION_DIR??"2/.private-training-corpus/sources/covost2-cc0-translation");
const CV_HOST="voice-prod-bundler-ee1969a6ce8178826482b88e843c335139bd3fb4.s3.amazonaws.com";
const COVOST_HOST="dl.fbaipublicfiles.com";
const MAX_CV_ARCHIVE=8*1024*1024*1024,MAX_TRANSLATION_ARCHIVE=512*1024*1024,MAX_TSV=1024*1024*1024;
const USER_AGENT="DATA-30-CoVoST2-CC0-Text-Only/1.0";
const hash=value=>createHash("sha256").update(value).digest("hex");
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
const fail=message=>{throw new Error("DATA-30 CoVoST2 CC0: "+message);};

export function parseEscapedTsvLine(line){
 const fields=[];let value="";
 for(let i=0;i<line.length;i++){
  const char=line[i];
  if(char==="\\"){
   if(i+1<line.length)value+=line[++i];
   else value+="\\";
  }else if(char==="\t"){
   fields.push(value);value="";
  }else value+=char;
 }
 fields.push(value);return fields;
}
export function normalizeCoVoSTSplit(value){
 if(value==="train"||value==="train_covost")return "train";
 if(value==="dev"||value==="test")return value;
 return null;
}
export function makeTranslationRow({sourceTag,targetTag,sourceText,targetText,split,documentId,sourceArchiveSha,translationArchiveSha}){
 if(!sourceTag||!targetTag||sourceTag===targetTag||!sourceText?.trim()||!targetText?.trim()||!["train","dev","test"].includes(split))throw new Error("Invalid CoVoST translation row input.");
 const content=sourceTag+"\u0000"+sourceText.trim()+"\u0000"+targetTag+"\u0000"+targetText.trim();
 return {
  task:"translation",sourceLanguageTag:sourceTag,targetLanguageTag:targetTag,
  inputText:sourceText.trim().slice(0,8192),targetText:targetText.trim().slice(0,8192),
  provenance:{
   rightsBasis:"CC0-1.0",
   rightsEvidence:"CoVoST 2 dataset CC0-1.0 at pinned upstream revision "+COVOST_PIN+" ("+COVOST_LICENSE_URL+"); source transcript from Mozilla Common Voice "+COMMON_VOICE_RELEASE+" CC0-1.0 ("+COMMON_VOICE_TERMS_URL+"). Only the CoVoST translation TSV and validated transcript text are used; no audio or contributor metadata.",
   sourceUrl:"https://dl.fbaipublicfiles.com/covost/covost_v2."+sourceTag+"_"+targetTag+".tsv.tar.gz",
   sourceId:"CoVoST-2-CC0+Common-Voice-4-CC0",
   documentId,sha256:hash(content),sourceArchiveSha256:sourceArchiveSha,translationArchiveSha256:translationArchiveSha,split
  },
  supervision:{
   kind:"parallel-translation",reviewStatus:"source-annotated",
   definition:"Translate the source transcript into the target language using the corresponding source-provided CoVoST 2 CC0 translation.",
   annotationSource:"CoVoST 2 CC0 translation TSV joined by audio path to the Common Voice 4 validated.tsv transcript; client_id and all audio fields discarded."
  }
 };
}
async function download(url,destination,allowedHost,maxBytes){
 let lastError;
 for(let attempt=0;attempt<4;attempt++){
  try{
   const response=await fetch(url,{headers:{accept:"application/octet-stream","user-agent":USER_AGENT},redirect:"follow",signal:AbortSignal.timeout(30*60*1000)});
   if(!response.ok)throw new Error("HTTP "+response.status+" for "+url);
   const final=new URL(response.url);
   if(final.protocol!=="https:"||final.hostname!==allowedHost)throw new Error("Unexpected download redirect host: "+final.hostname);
   const declared=Number(response.headers.get("content-length")??0);
   if(declared>maxBytes)throw new Error("Declared download size exceeds limit: "+declared);
   if(!response.body)throw new Error("Empty response body.");
   const digest=createHash("sha256");let bytes=0;
   const meter=new TransformStream({transform(chunk,controller){bytes+=chunk.byteLength;if(bytes>maxBytes)throw new Error("Download exceeded size limit.");digest.update(Buffer.from(chunk));controller.enqueue(chunk);}});
   await pipeline(Readable.fromWeb(response.body.pipeThrough(meter)),createWriteStream(destination,{flags:"w",mode:0o600}));
   if(!bytes||(declared&&declared!==bytes))throw new Error("Download length mismatch.");
   return {bytes,sha256:digest.digest("hex"),url:final.href};
  }catch(error){lastError=error;await rm(destination,{force:true});if(attempt<3)await sleep(2000*(attempt+1));}
 }
 throw lastError;
}
function tarMember(archive,pattern){
 const listing=execFileSync("tar",["-tzf",archive,"--wildcards","--no-anchored",pattern],{encoding:"utf8",maxBuffer:1024*1024}).trim().split(/\r?\n/u).filter(Boolean);
 if(listing.length!==1)fail("Expected exactly one archive member matching "+pattern+", found "+listing.length);
 const member=listing[0];
 if(member.startsWith("/")||member.split("/").includes(".."))fail("Unsafe tar member path.");
 return member;
}
function readTarMember(archive,member){
 return execFileSync("tar",["-xOzf",archive,member],{encoding:"utf8",maxBuffer:MAX_TSV});
}
function readTsv(raw,requiredColumns,label){
 const lines=raw.replace(/^\uFEFF/u,"").split(/\r?\n/u).filter(Boolean);
 if(!lines.length)fail(label+" is empty.");
 const headers=parseEscapedTsvLine(lines[0]),index=Object.fromEntries(headers.map((h,i)=>[h,i]));
 for(const column of requiredColumns)if(!(column in index))fail(label+" lacks column "+column+".");
 const rows=[];
 for(let line=1;line<lines.length;line++){
  const values=parseEscapedTsvLine(lines[line]);
  if(values.length!==headers.length)continue;
  rows.push(Object.fromEntries(requiredColumns.map(key=>[key,values[index[key]]??""])));
 }
 return rows;
}
async function main(){
 if(process.argv.includes("--help")){process.stdout.write("Acquire CoVoST 2 CC0 parallel text pairs for fa/id/ta/tr <-> en. Downloads CV4 archives only to read validated.tsv; discards audio and contributor metadata.\n");return;}
 assertArea2ExternalDatasetAllowed("covost2-cc0","training-cc0-parallel-translation");
 const catalog=await loadArea2SourceCorpusTargetCatalog();
 const allowed=new Set(catalog.packages.keys());
 for(const tag of LOCALES)if(!allowed.has(tag))fail("DATA-30 catalog lacks base language "+tag);
 const temp=await import("node:fs/promises").then(m=>m.mkdtemp(join(tmpdir(),"data30-covost2-")));
 try{
  const cvMaps={},cvEvidence={},translationEvidence={},outputs={train:[],dev:[],test:[]};
  const sourceSplits=new Map(),seenPairs=new Set(),directionStats={};
  for(const locale of LOCALES){
   const archive=join(temp,"commonvoice-"+locale+".tar.gz");
   const url="https://"+CV_HOST+"/"+COMMON_VOICE_RELEASE+"/"+locale+".tar.gz";
   cvEvidence[locale]=await download(url,archive,CV_HOST,MAX_CV_ARCHIVE);
   const member=tarMember(archive,"validated.tsv");
   if(!member.endsWith("/"+locale+"/validated.tsv"))fail("Unexpected Common Voice validated.tsv path for "+locale+": "+member);
   const rows=readTsv(readTarMember(archive,member),["path","sentence"],"Common Voice "+locale+" validated.tsv");
   const map=new Map();
   for(const row of rows){
    const path=row.path.trim(),sentence=row.sentence.trim();
    if(!path||path.includes("/")||path.includes("\\")||path==="."||path===".."||!sentence)continue;
    if(!map.has(path))map.set(path,sentence);
   }
   if(!map.size)fail("No validated source transcripts found for "+locale);
   cvMaps[locale]=map;
   await rm(archive,{force:true});
  }
  for(const [sourceTag,targetTag] of DIRECTIONS){
   const archive=join(temp,"covost-"+sourceTag+"-"+targetTag+".tar.gz");
   const url="https://"+COVOST_HOST+"/covost/covost_v2."+sourceTag+"_"+targetTag+".tsv.tar.gz";
   translationEvidence[sourceTag+"-"+targetTag]=await download(url,archive,COVOST_HOST,MAX_TRANSLATION_ARCHIVE);
   const member=tarMember(archive,"covost_v2."+sourceTag+"_"+targetTag+".tsv");
   const rows=readTsv(readTarMember(archive,member),["path","translation","split"],"CoVoST "+sourceTag+"-"+targetTag+" TSV");
   let accepted=0,missingTranscript=0,emptyTranslation=0,duplicate=0;
   for(const row of rows){
    const path=row.path.trim(),targetText=row.translation.trim(),split=normalizeCoVoSTSplit(row.split.trim());
    if(!path||path.includes("/")||path.includes("\\")||path==="."||path==="..")continue;
    if(!targetText){emptyTranslation++;continue;}
    if(!split)continue;
    const sourceText=cvMaps[sourceTag].get(path);
    if(!sourceText){missingTranscript++;continue;}
    const sourceKey=sourceTag+":"+path,previous=sourceSplits.get(sourceKey);
    if(previous&&previous!==split)fail("Source clip crosses train/dev/test splits: "+sourceKey);
    sourceSplits.set(sourceKey,split);
    const pairKey=sourceTag+":"+targetTag+":"+path;
    if(seenPairs.has(pairKey)){duplicate++;continue;}
    seenPairs.add(pairKey);
    outputs[split].push(makeTranslationRow({
     sourceTag,targetTag,sourceText,targetText,split,documentId:pairKey,
     sourceArchiveSha:cvEvidence[sourceTag].sha256,translationArchiveSha:translationEvidence[sourceTag+"-"+targetTag].sha256
    }));
    accepted++;
   }
   const total=rows.length;
   if(total>0&&missingTranscript/total>0.05)fail("More than 5% of CoVoST rows lack matching validated transcript for "+sourceTag+"-"+targetTag);
   directionStats[sourceTag+"-"+targetTag]={sourceLanguage:sourceTag,targetLanguage:targetTag,accepted,missingTranscript,emptyTranslation,duplicate,rowsRead:rows.length,splitCounts:Object.fromEntries(["train","dev","test"].map(split=>[split,outputs[split].filter(x=>x.sourceLanguageTag===sourceTag&&x.targetLanguageTag===targetTag).length]))};
   await rm(archive,{force:true});
  }
  const taskCounts=Object.fromEntries(["train","dev","test"].map(split=>[split,outputs[split].length]));
  if(!taskCounts.train||!taskCounts.dev||!taskCounts.test)fail("Translation acquisition must provide non-empty train/dev/test splits.");
  await mkdir(OUT,{recursive:true,mode:0o700});
  for(const split of ["train","dev","test"]){
   const body=outputs[split].map(row=>JSON.stringify(row)).join("\n")+"\n";
   await writeFile(join(OUT,split+".jsonl"),body,{mode:0o600});
  }
  const manifest={
   status:"COVOST2_CC0_PARALLEL_TRANSLATION_ACQUIRED",
   dataset:"CoVoST 2",datasetRevision:COVOST_PIN,repository:"https://github.com/facebookresearch/covost",
   rightsBasis:"CC0-1.0",
   rightsEvidence:[COVOST_LICENSE_URL,COVOST_README_URL,COMMON_VOICE_TERMS_URL,"https://common-voice.github.io/common-voice-docs/en/datasets/data-rights/"],
   sourceTranscriptDataset:"Mozilla Common Voice "+COMMON_VOICE_RELEASE,
   sourceTranscriptRights:"CC0-1.0",
   translationDataRights:"CC0-1.0",
   locales:LOCALES,directions:DIRECTIONS.map(([a,b])=>a+"-"+b),
   commonVoiceArchives:Object.fromEntries(Object.entries(cvEvidence).map(([k,v])=>[k,{bytes:v.bytes,sha256:v.sha256,url:v.url}])),
   translationArchives:Object.fromEntries(Object.entries(translationEvidence).map(([k,v])=>[k,{bytes:v.bytes,sha256:v.sha256,url:v.url}])),
   task:"translation",taskCounts,directionStats,
   acceptedPairs:taskCounts.train+taskCounts.dev+taskCounts.test,
   sourceLanguageCoverage:[...new Set(outputs.train.map(x=>x.sourceLanguageTag))].sort(),
   targetLanguageCoverage:[...new Set(outputs.train.map(x=>x.targetLanguageTag))].sort(),
   regionalTagsInferred:false,audioRetained:false,speakerIdsRetained:false,demographicMetadataRetained:false,
   splitPolicy:"Use CoVoST-provided train/dev/test split; train_covost is normalized to train. Reject any source clip observed in more than one split.",
   privateStaging:true,rawTextArtifactPublished:false,
   limitations:[
    "This acquisition covers only English <-> Persian, Indonesian, Tamil and Turkish; it does not establish 30-language or 97-variant translation coverage.",
    "Common Voice validated.tsv is used only to recover the source transcript by path; audio, client_id, demographics and clip paths are not retained in model examples.",
    "Source transcripts are community-contributed CC0 text; translation targets are CoVoST CC0 translations. This is source-annotated parallel supervision, not a human quality guarantee for every pair.",
    "The archived Common Voice 4 release is retained only as transient input to this acquisition; do not publish or mirror its dataset archives."
   ],
   acquiredAt:new Date().toISOString()
  };
  await writeFile(join(OUT,"ACQUISITION-MANIFEST.json"),JSON.stringify(manifest,null,2)+"\n",{mode:0o600});
  process.stdout.write(JSON.stringify({status:manifest.status,acceptedPairs:manifest.acceptedPairs,taskCounts,directions:directionStats,sourceLanguageCoverage:manifest.sourceLanguageCoverage,targetLanguageCoverage:manifest.targetLanguageCoverage,rawTextArtifactPublished:false},null,2)+"\n");
 }finally{await rm(temp,{recursive:true,force:true});}
}
if(process.argv[1]&&resolve(process.argv[1])===new URL(import.meta.url).pathname)main().catch(error=>{process.stderr.write((error?.stack??String(error))+"\n");process.exitCode=1;});
