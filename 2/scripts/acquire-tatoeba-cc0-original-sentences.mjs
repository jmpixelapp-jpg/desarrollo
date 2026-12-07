#!/usr/bin/env node
/**
 * Acquire only Tatoeba's official CC0-only original-sentence export.
 * Never uses the general CC-BY export, translations, audio, usernames or
 * contributor metadata. ISO 639-3 -> DATA-30 base-tag mappings are explicit;
 * regional tags are never inferred.
 */
import {createHash} from "node:crypto";
import {execFileSync} from "node:child_process";
import {mkdtemp,mkdir,readFile,rm,stat,writeFile} from "node:fs/promises";
import {tmpdir} from "node:os";
import {join,resolve} from "node:path";
import {loadArea2SourceCorpusTargetCatalog} from "./source-corpus-target-catalog.mjs";
import {assertArea2ExternalDatasetAllowed} from "./external-training-source-policy.mjs";

const INDEX_URL="https://downloads.tatoeba.org/exports/";
const ARCHIVE_URL="https://downloads.tatoeba.org/exports/sentences_CC0.tar.bz2";
const EXPORT_NAME="sentences_CC0.csv";
const OUT=resolve("2/.private-training-corpus/sources/tatoeba-cc0-original-sentences");
const USER_AGENT="DATA-30-Tatoeba-CC0-Original-Sentences/1.0";
const MAX_ARCHIVE_BYTES=50*1024*1024,MAX_EXPORT_BYTES=200*1024*1024;
// Initial fast CPU validation cap; increase only after measured time/memory and held-out quality.
export const MAX_SENTENCES_PER_BASE_LANGUAGE=500;
export const MIN_LANGUAGE_RECOGNITION_SENTENCES_PER_BASE_LANGUAGE=100;
export const MAX_LANGUAGE_RECOGNITION_SENTENCES_PER_BASE_LANGUAGE=200;
const ISO6393_TO_BASE=Object.freeze({
 eng:"en",zho:"zh",cmn:"zh",spa:"es",fra:"fr",fre:"fr",deu:"de",ger:"de",
 rus:"ru",jpn:"ja",por:"pt",ita:"it",ara:"ar",kor:"ko",nld:"nl",dut:"nl",
 hin:"hi",ben:"bn",urd:"ur",tur:"tr",pol:"pl",swe:"sv",fas:"fa",per:"fa",
 ind:"id",vie:"vi",ell:"el",gre:"el",heb:"he",ukr:"uk",ron:"ro",rum:"ro",
 ces:"cs",cze:"cs",tha:"th",dan:"da",nor:"no",nob:"no",nno:"no",tam:"ta"
});
const hash=value=>createHash("sha256").update(value,"utf8").digest("hex");
const seed=value=>Number.parseInt(hash(value).slice(0,8),16)>>>0;
const sleep=ms=>new Promise(resolve=>setTimeout(resolve,ms));
const fail=message=>{throw new Error("DATA-30 Tatoeba CC0: "+message);};

export function validateTatoebaArchiveListing(nameListing,verboseListing){
 const names=String(nameListing).split(/\r?\n/u).filter(Boolean);
 const details=String(verboseListing).split(/\r?\n/u).filter(Boolean);
 if(names.length!==1||names[0]!==EXPORT_NAME)throw new Error("El archivo Tatoeba debe contener exclusivamente "+EXPORT_NAME+".");
 if(details.length!==1||!details[0].startsWith("-")||!details[0].endsWith(" "+EXPORT_NAME))
  throw new Error("La entrada Tatoeba debe ser un archivo regular; se rechazan enlaces y tipos especiales.");
 return true;
}

function splitForId(id){const bucket=seed(id)%100;return bucket<90?"train":bucket<95?"dev":"test";}
function wordSegments(text,tag){return [...new Intl.Segmenter(tag,{granularity:"word"}).segment(text)].filter(item=>item.isWordLike);}
function shuffle(items,seedText){
 const values=[...items];let state=seed(seedText)||1;
 for(let i=values.length-1;i>0;i--){state=(Math.imul(state,1664525)+1013904223)>>>0;const j=state%(i+1);[values[i],values[j]]=[values[j],values[i]];}
 return values;
}

export function selectBalancedSentences(groups,limit=MAX_SENTENCES_PER_BASE_LANGUAGE){
 if(!(groups instanceof Map)||!Number.isSafeInteger(limit)||limit<1)throw new Error("Se requiere mapa de idiomas y límite positivo.");
 return new Map([...groups].sort(([a],[b])=>a.localeCompare(b,"und")).map(([base,rows])=>{
  const ordered=[...rows].sort((a,b)=>hash(a.id).localeCompare(hash(b.id)));
  return [base,ordered.slice(0,limit)];
 }));
}
export function selectBalancedLanguageRecognitionSentences(
 groups,
 minimum=MIN_LANGUAGE_RECOGNITION_SENTENCES_PER_BASE_LANGUAGE,
 limit=MAX_LANGUAGE_RECOGNITION_SENTENCES_PER_BASE_LANGUAGE
){
 if(!(groups instanceof Map)||!Number.isSafeInteger(minimum)||minimum<1||!Number.isSafeInteger(limit)||limit<1){
  throw new Error("Se requiere mapa de idiomas y límites positivos para clasificación.");
 }
 const eligible=new Map([...groups].filter(([,rows])=>Array.isArray(rows)&&rows.length>=minimum));
 return selectBalancedSentences(eligible,limit);
}
function provenance(id,text,split,archiveSha,lastModified){
 return {
  rightsBasis:"CC0-1.0",
  rightsEvidence:"Official Tatoeba CC0-only sentence export; the CC0 contribution policy restricts CC0 sentences to original sentences, not translations. https://tatoeba.org/en/downloads ; https://en.wiki.tatoeba.org/articles/show/cc0-contributions ; archive SHA-256 "+archiveSha,
  sourceUrl:ARCHIVE_URL,sourceId:"Tatoeba-CC0-original-sentences",
  documentId:id,sha256:hash(text),split,sourceLastModified:lastModified
 };
}
function createRow(task,tag,input,target,prov,kind,status,definition,annotationSource){
 if(!input?.trim()||!target?.trim())return null;
 return {
  task,sourceLanguageTag:tag,targetLanguageTag:tag,
  inputText:input.trim().slice(0,8192),targetText:target.trim().slice(0,8192),
  provenance:prov,
  supervision:{kind,reviewStatus:status,definition,annotationSource}
 };
}
function makeExamples(id,tag,text,split,archiveSha,lastModified){
 const rows=[],prov=provenance(id,text,split,archiveSha,lastModified);
 rows.push(createRow("language-recognition",tag,text,tag,prov,"language-label","source-annotated",
  "Classify the base language from the source-provided ISO 639-3 language code using the explicit DATA-30 mapping table.",
  "Tatoeba sentences_CC0.csv Lang field (ISO 639-3) mapped by a fixed ISO 639-3 to DATA-30 base-tag table."));
 const words=wordSegments(text,tag);
 if(words.length>=5&&words.length<=80){
  rows.push(createRow("syntax",tag,shuffle(words.map(x=>x.segment),id+":syntax").join(" "),text,prov,
   "word-order-reconstruction","machine-derived",
   "Reconstruct the original CC0 sentence from shuffled lexical tokens; weak self-supervision, not a gold parse.",
   "Deterministic token permutation of the original Tatoeba CC0 sentence."));
  const start=Math.max(1,Math.floor(words.length/2)-1),end=Math.min(words.length-1,start+(words.length>=12?2:1));
  const from=words[start].index,to=words[end-1].index+words[end-1].segment.length;
  const answer=text.slice(from,to),masked=text.slice(0,from)+"〔MASK〕"+text.slice(to);
  rows.push(createRow("comprehension",tag,masked,answer,prov,"cloze-completion","machine-derived",
   "Recover a contiguous source span removed from its original sentence; weak cloze supervision, not expert-authored QA.",
   "Deterministic masked-span transformation of the original Tatoeba CC0 sentence."));
  const pivot=words[Math.floor(words.length/2)].index;
  rows.push(createRow("generation",tag,text.slice(0,pivot),text.slice(pivot),prov,"continuation","machine-derived",
   "Continue the original CC0 sentence from its preceding prefix.",
   "Deterministic prefix/continuation split of the original Tatoeba CC0 sentence."));
  const boundary=[...text.matchAll(/[,;:—]/gu)].find(match=>{
   const position=match.index??-1;
   const before=words.filter(word=>word.index<position).length;
   const after=words.filter(word=>word.index>position).length;
   return before>=3&&after>=3;
  });
  if(boundary){
   const clause=boundary.index??-1;
   rows.push(createRow("context",tag,text.slice(0,clause+1),text.slice(clause+1),prov,
    "intra-sentence-clause-continuation","machine-derived",
    "Predict the following clause from a source-present comma, semicolon, colon or em dash within the same original sentence; not document-level discourse context.",
    "Deterministic split at source punctuation with at least three lexical tokens on each side."));
  }
 }
 return rows.filter(Boolean);
}
function parseLine(line){
 const first=line.indexOf("\t"),second=line.indexOf("\t",first+1),last=line.lastIndexOf("\t");
 if(first<1||second<=first+1||last<=second)return null;
 const id=line.slice(0,first).trim(),iso=line.slice(first+1,second).trim().toLowerCase();
 const text=line.slice(second+1,last).trim(),lastModified=line.slice(last+1).trim();
 if(!/^[1-9]\d*$/u.test(id)||!/^[a-z]{3}$/u.test(iso)||!text||!lastModified)return null;
 return {id,iso,text,lastModified};
}
async function main(){
 if(process.argv.slice(2).includes("--help")){
  process.stdout.write("Acquire official Tatoeba CC0-only original sentences; no translations, audio, usernames or regional inference.\\n");
  return;
 }
 assertArea2ExternalDatasetAllowed("tatoeba-cc0","training-cc0-export");
 const catalog=await loadArea2SourceCorpusTargetCatalog(),allowed=new Set(catalog.packages.keys());
 const indexResponse=await fetch(INDEX_URL,{headers:{accept:"text/html","user-agent":USER_AGENT},signal:AbortSignal.timeout(30_000)});
 if(!indexResponse.ok)fail("official exports index HTTP "+indexResponse.status);
 const indexHtml=await indexResponse.text();
 if(!indexHtml.includes("sentences_CC0.tar.bz2"))fail("official exports index does not list the dedicated CC0 archive.");
 const response=await fetch(ARCHIVE_URL,{headers:{accept:"application/octet-stream","user-agent":USER_AGENT},redirect:"follow",signal:AbortSignal.timeout(5*60*1000)});
 if(!response.ok)fail("CC0 archive HTTP "+response.status);
 const finalUrl=new URL(response.url);
 if(finalUrl.protocol!=="https:"||finalUrl.hostname!=="downloads.tatoeba.org")fail("archive redirected outside downloads.tatoeba.org.");
 const contentLengthHeader=response.headers.get("content-length");
 const declared=contentLengthHeader?Number(contentLengthHeader):NaN;
 const archive=Buffer.from(await response.arrayBuffer());
 if(!archive.length||archive.length>MAX_ARCHIVE_BYTES||(Number.isFinite(declared)&&declared!==archive.length))fail("archive size/content-length is invalid.");
 const archiveSha=hash(archive),lastModified=response.headers.get("last-modified")??"unknown";
 const temp=await mkdtemp(join(tmpdir(),"data30-tatoeba-"));
 try{
  const archivePath=join(temp,"sentences_CC0.tar.bz2");
  await writeFile(archivePath,archive,{mode:0o600});
  const names=execFileSync("tar",["--quoting-style=escape","-tjf",archivePath],{encoding:"utf8",maxBuffer:1024*1024});
  const details=execFileSync("tar",["--quoting-style=escape","-tvjf",archivePath],{encoding:"utf8",maxBuffer:1024*1024});
  try{validateTatoebaArchiveListing(names,details);}catch(error){fail(error.message+" Listing: "+details.trim());}
  execFileSync("tar",["-xjf",archivePath,"-C",temp,"--no-same-owner","--no-same-permissions"],{stdio:"pipe"});
  const csvPath=join(temp,EXPORT_NAME),info=await stat(csvPath);
  if(!info.isFile()||info.size<=0||info.size>MAX_EXPORT_BYTES)fail("extracted CC0 export size is invalid.");
  const raw=await readFile(csvPath,"utf8");
  const groups=new Map(),unmappedCodes=Object.create(null),duplicateKeys=new Set();
  let sourceRows=0,rejectedRows=0,duplicateRows=0,headerRows=0;
  for(const line of raw.split(/\r?\n/u)){
   if(!line)continue;
   sourceRows++;
   if(/^id\tlang\ttext\t/u.test(line)){headerRows++;continue;}
   const parsed=parseLine(line);
   if(!parsed){rejectedRows++;continue;}
   const base=ISO6393_TO_BASE[parsed.iso];
   if(!base||!allowed.has(base)){unmappedCodes[parsed.iso]=(unmappedCodes[parsed.iso]??0)+1;continue;}
   const key=base+"\u0000"+hash(parsed.text);
   if(duplicateKeys.has(key)){duplicateRows++;continue;}
   duplicateKeys.add(key);
   if(!groups.has(base))groups.set(base,[]);
   groups.get(base).push(parsed);
  }
  const eligibleSentenceCountsByBaseLanguage=Object.fromEntries([...groups].map(([base,rows])=>[base,rows.length]));
  const selectedGroups=selectBalancedSentences(groups);
  const selected=[...selectedGroups.values()].flat();
  // Keep all eligible original sentences for sequence tasks, but train the
  // language classifier only on classes with enough real examples for splits.
  const languageRecognitionGroups=selectBalancedLanguageRecognitionSentences(selectedGroups);
  const languageRecognitionIds=new Set([...languageRecognitionGroups.values()].flat().map(row=>row.id));
  const output={train:[],dev:[],test:[]};
  const taskCounts=Object.fromEntries(["language-recognition","syntax","comprehension","generation","context"].map(task=>[task,{train:0,dev:0,test:0}]));
  const languageCounts=Object.fromEntries([...selectedGroups.keys()].sort().map(tag=>[tag,selectedGroups.get(tag).length]));
  for(const [base,rows] of selectedGroups){
   for(const sentence of rows){
    const split=splitForId(sentence.id);
    for(const row of makeExamples(sentence.id,base,sentence.text,split,archiveSha,sentence.lastModified)){
     if(row.task==="language-recognition"&&!languageRecognitionIds.has(sentence.id))continue;
     output[split].push(row);taskCounts[row.task][split]++;
    }
   }
  }
  await mkdir(OUT,{recursive:true,mode:0o700});
  for(const split of ["train","dev","test"]){
   const body=output[split].map(row=>JSON.stringify(row)).join("\n")+(output[split].length?"\n":"");
   await writeFile(join(OUT,split+".jsonl"),body,{mode:0o600});
  }
  const manifest={
   status:"TATOEBA_CC0_ORIGINAL_SENTENCES_ACQUIRED",
   source:"Official Tatoeba CC0-only weekly export",
   indexUrl:INDEX_URL,archiveUrl:ARCHIVE_URL,archiveFile:"sentences_CC0.tar.bz2",
   extractedFile:EXPORT_NAME,archiveBytes:archive.length,archiveSha256:archiveSha,
   archiveLastModified:lastModified,extractedBytes:info.size,
   rightsBasis:"CC0-1.0",
   rightsEvidence:["https://tatoeba.org/en/downloads","https://en.wiki.tatoeba.org/articles/show/cc0-contributions"],
   cc0Scope:"Original sentences only; translations are not used; no audio or contributor metadata is used.",
   sourceRows,headerRows,sourceEligibleOriginalSentences:[...groups.values()].reduce((sum,rows)=>sum+rows.length,0),acceptedOriginalSentences:selected.length,maxSentencesPerBaseLanguage:MAX_SENTENCES_PER_BASE_LANGUAGE,eligibleSentenceCountsByBaseLanguage,selectedSentenceCountsByBaseLanguage:languageCounts,rejectedRows,duplicateRows,
   baseLanguagesRepresented:[...groups.keys()].sort(),baseLanguageCount:groups.size,
   missingBaseLanguages:[...allowed].filter(tag=>!groups.has(tag)).sort(),
   sentenceCountsByBaseLanguage:languageCounts,unmappedIso6393Codes:unmappedCodes,
   taskCounts,
   languageRecognitionSampling:{
    minimumSentencesPerBaseLanguage:MIN_LANGUAGE_RECOGNITION_SENTENCES_PER_BASE_LANGUAGE,
    maximumSentencesPerBaseLanguage:MAX_LANGUAGE_RECOGNITION_SENTENCES_PER_BASE_LANGUAGE,
    baseLanguageCount:languageRecognitionGroups.size,
    sentenceCountsByBaseLanguage:Object.fromEntries([...languageRecognitionGroups].map(([tag,rows])=>[tag,rows.length])),
    excludedLowResourceLanguages:[...selectedGroups.keys()].filter(tag=>!languageRecognitionGroups.has(tag)).sort()
   },
   regionalTagsInferred:false,translationsIncluded:false,audioIncluded:false,
   supervision:{
    sourceAnnotated:["language-recognition"],
    machineDerived:["syntax","comprehension","generation","context"],
    goldAnnotationsClaimed:false
   },
   limitations:[
    "The export provides original CC0 sentences, not translated pairs.",
    "ISO 639-3 values are mapped only to DATA-30 base tags through the explicit mapping table; no regional tag is inferred.",
    "Syntax is weak word-order reconstruction, comprehension is cloze, generation is sentence continuation, and context is only intra-sentence clause continuation.",
    "This source does not provide expert morphology or semantic annotations."
   ],
   outputSplits:Object.fromEntries(["train","dev","test"].map(split=>[split,{rows:output[split].length,sha256:hash(output[split].map(row=>JSON.stringify(row)).join("\n")+(output[split].length?"\n":""))}]))
  };
  await writeFile(join(OUT,"ACQUISITION-MANIFEST.json"),JSON.stringify(manifest,null,2)+"\n",{mode:0o600});
  process.stdout.write(JSON.stringify({...manifest,outputDirectory:"private"},null,2)+"\n");
 }finally{await rm(temp,{recursive:true,force:true});}
}
main().catch(error=>{process.stderr.write("DATA-30 TATOEBA CC0 ACQUISITION FAILED: "+(error?.stack??String(error))+"\n");process.exitCode=1;});
