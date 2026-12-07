#!/usr/bin/env node
/**
 * Select only per-row CC-0 Tamil records from the Mozhi Tamil Corpus.
 * The enclosing Hugging Face dataset is CC-BY-SA; non-CC0 rows are rejected.
 * Upstream IndicCorpV2 independently declares its created datasets CC0.
 */
import {createHash} from "node:crypto";
import {createWriteStream} from "node:fs";
import {mkdir,readFile,rm,stat,writeFile} from "node:fs/promises";
import {resolve,join} from "node:path";
import {pipeline} from "node:stream/promises";
import {Readable} from "node:stream";
import {asyncBufferFromFile,parquetReadObjects} from "hyparquet";

export const DATASET="mozhi-ai/tamil-corpus";
export const REVISION="a800e57";
const START="2026-03-29",END="2026-05-30";
const SOURCE="hf:ai4bharat/IndicCorpV2";
const UPSTREAM="https://huggingface.co/datasets/ai4bharat/IndicCorpV2";
const CARD="https://huggingface.co/datasets/mozhi-ai/tamil-corpus";
const SPLITS=["train","dev","test"],CAPS={train:2000,dev:500,test:500};
const MAX_SHARD_BYTES=20*1024*1024;
const sha=value=>createHash("sha256").update(value).digest("hex");
function seeded(seed){let n=Number.parseInt(sha(seed).slice(0,8),16)>>>0;return()=>{n=(Math.imul(n,1664525)+1013904223)>>>0;return n/0x100000000;};}
export function splitFor(documentId){const n=Number.parseInt(sha("mozhi-ta:"+documentId).slice(0,8),16)%10;return n===0?"dev":n===1?"test":"train";}
function push(state,seen,random,split,row){seen[split]++;const cap=CAPS[split],bucket=state[split];if(bucket.length<cap)bucket.push(row);else{const j=Math.floor(random[split]()*seen[split]);if(j<cap)bucket[j]=row;}}
function splitText(text){
 const normalized=text.replace(/\r\n?/gu,"\n").replace(/[\u00a0\t]+/gu," ").trim();
 let segments=normalized.split(/\n{2,}/u).map(x=>x.replace(/\s+/gu," ").trim()).filter(x=>x.length>=40);
 if(segments.length<2){
  segments=normalized.split(/(?<=[.!?।])\s+/u).map(x=>x.trim()).filter(x=>x.length>=40);
 }
 if(segments.length<2){
  const words=normalized.split(/\s+/u),chunks=[];
  for(let i=0;i<words.length;i+=100){const chunk=words.slice(i,i+100).join(" ");if(chunk.length>=40)chunks.push(chunk);}
  segments=chunks;
 }
 return segments.filter(x=>x.length<=12000);
}
export function buildTamilRows(row,shardName,shardHash){
 const license=String(row?.license??"").trim().toLowerCase().replace(/[_\s]+/gu,"-");
 if(row?.source!==SOURCE||!["cc-0","cc0","cc-0-1.0","cc0-1.0"].includes(license))return null;
 if(typeof row.text!=="string"||row.text.length<100||row.text.length>100000)return null;
 const tamilChars=(row.text.match(/[\u0B80-\u0BFF]/gu)||[]).length;
 const nonSpace=(row.text.match(/\S/gu)||[]).length;
 if(nonSpace===0||tamilChars/nonSpace<0.45)return null;
 const documentId=typeof row.id==="string"&&/^[a-f0-9]{64}$/iu.test(row.id)?row.id:sha(row.text);
 const segments=splitText(row.text);if(segments.length<2)return null;
 const split=splitFor(documentId),docHash=sha(row.text),rows=[];
 for(let i=1;i<segments.length;i++){
  const inputText=segments.slice(Math.max(0,i-2),i).join("\n"),targetText=segments[i];
  if(inputText.length<40||targetText.length<40)continue;
  rows.push({task:"generation",sourceLanguageTag:"ta",targetLanguageTag:"ta",inputText,targetText,provenance:{
   rightsBasis:"CC0-1.0",sourceId:"mozhi-ai-tamil-corpus-CC0-IndicCorpV2-only",documentId,sha256:docHash,
   sourceUrl:typeof row.url==="string"&&/^https?:\/\//u.test(row.url)?row.url:UPSTREAM,
   shard:shardName,shardSha256:shardHash,upstreamDataset:UPSTREAM,curatedDataset:CARD,pinnedRevision:REVISION,
   collectionLicense:"CC-BY-SA-4.0 dataset; only individual rows marked CC-0 from IndicCorpV2 are admitted",
   attribution:"Doddapaneni et al. (2023), IndicCorp v2; Mozhi Tamil Corpus row-level provenance; AI4Bharat declares its created datasets CC0.",
   rightsEvidence:"The source row is required to have source="+SOURCE+" and license=CC-0. AI4Bharat IndicCorpV2 card and IndicBERT README state created datasets are CC0: "+UPSTREAM+" ; curated row metadata: "+CARD,
   split
  },supervision:{kind:"continuation",reviewStatus:"machine-derived",definition:"Adjacent paragraph/sentence continuation from an individual CC0 Tamil document; weak autoregressive signal, not expert semantic annotation.",annotationSource:"Original document sequence; no human task label supplied."}});
 }
 return rows.length?{split,rows}:null;
}
function dateRange(){
 const dates=[];let cursor=new Date(START+"T00:00:00Z"),end=new Date(END+"T00:00:00Z");
 while(cursor<=end){dates.push(cursor.toISOString().slice(0,10));cursor.setUTCDate(cursor.getUTCDate()+1);}
 return dates;
}
async function downloadShard(date,path){
 const url="https://huggingface.co/datasets/"+DATASET+"/resolve/"+REVISION+"/data/"+date+".parquet";
 const response=await fetch(url,{signal:AbortSignal.timeout(120000),headers:{"user-agent":"DATA-30-authorized-CC0-Tamil-intake/1.0"}});
 if(response.status===404)return null;
 if(!response.ok)throw new Error("HTTP "+response.status+" downloading "+date);
 const length=Number(response.headers.get("content-length")||0);
 if(length>MAX_SHARD_BYTES)throw new Error("Tamil shard exceeds 20 MiB: "+date+" "+length);
 await pipeline(Readable.fromWeb(response.body),createWriteStream(path,{flags:"wx",mode:0o600}));
 const info=await stat(path);if(info.size===0||info.size>MAX_SHARD_BYTES)throw new Error("Invalid shard size for "+date);
 return {url,bytes:info.size,commit:response.headers.get("x-repo-commit")||null};
}
async function main(){
 const outputArg=process.argv.slice(2).find(x=>!x.startsWith("--"));
 if(!outputArg||process.argv.includes("--help")){process.stdout.write("Uso: node scripts/acquire-mozhi-tamil-cc0.mjs <directorio-privado>\n");if(!outputArg)process.exitCode=2;return;}
 const out=resolve(outputArg),tmp=join(out,"shards");await mkdir(tmp,{recursive:true,mode:0o700});
 const state=Object.fromEntries(SPLITS.map(s=>[s,[]])),seen=Object.fromEntries(SPLITS.map(s=>[s,0])),random=Object.fromEntries(SPLITS.map(s=>[s,seeded("mozhi-tamil:"+s)]));
 const report={schemaVersion:"1.0.0",dataset:DATASET,revision:REVISION,upstreamDataset:UPSTREAM,upstreamLicense:"CC0-1.0",wrapperDatasetLicense:"CC-BY-SA-4.0",filter:{source:SOURCE,license:["CC-0","CC0","CC-0-1.0","CC0-1.0"]},shardsFound:0,rowsRead:0,rowsRejectedRights:0,documentsEligible:0,examplesAvailable:{train:0,dev:0,test:0},examplesSelected:{train:0,dev:0,test:0},shards:[],rawTextIncluded:false};
 try{
  for(const date of dateRange()){
   const path=join(tmp,date+".parquet");
   try{
    const downloaded=await downloadShard(date,path);if(!downloaded)continue;
    report.shardsFound++;
    const shardHash=sha(await readFile(path));
    const file=await asyncBufferFromFile(path);
    // The pinned Parquet files omit the card-documented `id` field; buildTamilRows derives a stable SHA-256 document ID from text.
    const rows=await parquetReadObjects({file,columns:["text","source","url","license","date_collected","language_score","quality_score","domain","register"]});
    report.rowsRead+=rows.length;
    let eligible=0;
    for(const row of rows){
     if(row.source!==SOURCE||!["CC-0","CC0","CC-0-1.0","CC0-1.0"].includes(String(row.license??"").trim())){report.rowsRejectedRights++;continue;}
     const built=buildTamilRows(row,date+".parquet",shardHash);if(!built)continue;
     eligible++;
     for(const item of built.rows)push(state,seen,random,built.split,item);
    }
    report.documentsEligible+=eligible;
    report.shards.push({date,file:date+".parquet",bytes:downloaded.bytes,sha256:shardHash,commit:downloaded.commit,rows:rows.length,eligibleCC0Documents:eligible});
   }finally{await rm(path,{force:true});}
  }
  for(const split of SPLITS){report.examplesAvailable[split]=seen[split];report.examplesSelected[split]=state[split].length;}
  if(!report.shardsFound||!report.documentsEligible||SPLITS.some(s=>!state[s].length))throw new Error("Tamil CC0 intake did not produce all document-level splits: "+JSON.stringify({shards:report.shardsFound,documents:report.documentsEligible,selected:report.examplesSelected}));
  await mkdir(out,{recursive:true,mode:0o700});
  for(const split of SPLITS)await writeFile(join(out,split+".jsonl"),state[split].map(x=>JSON.stringify(x)).join("\n")+"\n",{mode:0o600});
  await writeFile(join(out,"MOZHI-TAMIL-CC0-INTAKE-MANIFEST.json"),JSON.stringify(report,null,2)+"\n",{mode:0o600});
  process.stdout.write(JSON.stringify({...report,outputDirectory:out},null,2)+"\n");
 }catch(error){
  await writeFile(join(out,"MOZHI-TAMIL-CC0-INTAKE-MANIFEST.json"),JSON.stringify({...report,error:error?.message??String(error)},null,2)+"\n",{mode:0o600});
  throw error;
 }finally{await rm(tmp,{recursive:true,force:true});}
}
if(process.argv[1]&&resolve(process.argv[1])===new URL(import.meta.url).pathname)main().catch(error=>{process.stderr.write("MOZHI TAMIL CC0 INTAKE FAILED: "+(error?.stack??String(error))+"\n");process.exitCode=1;});
