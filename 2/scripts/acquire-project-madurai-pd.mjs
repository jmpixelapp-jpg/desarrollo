#!/usr/bin/env node
/**
 * Curated Project Madurai Tamil public-domain intake.
 * Keeps original HTML headers/credits intact in the private archive and uses
 * only a short allowlist of ancient works with explicit free-distribution terms.
 */
import { createHash } from "node:crypto";
import { mkdir, writeFile } from "node:fs/promises";
import { resolve, join } from "node:path";

const SOURCES = Object.freeze([
  {id:"pmuni0001",title:"Tirukkural",author:"Tiruvalluvar",split:"train",url:"https://projectmadurai.org/pm_etexts/utf8/pmuni0001.html",marker:"tiruvaLLuvar"},
  {id:"pmuni0002",title:"Auvaiyar works: Aticuti, Konraiventan, Muturai and Nalvazi",author:"Auvaiyar",split:"train",url:"https://projectmadurai.org/pm_etexts/utf8/pmuni0002.html",marker:"auvaiyar"},
  {id:"pmuni0004",title:"Tirumantiram, part I",author:"Tirumular",split:"dev",url:"https://projectmadurai.org/pm_etexts/utf8/pmuni0004.html",marker:"tirumUlar"},
  {id:"pmuni0150",title:"Campantar Tevaram, part I",author:"Tirugnanasambandar",split:"test",url:"https://projectmadurai.org/pm_etexts/utf8/pmuni0150.html",marker:"campantar"}
]);
const SPLITS=["train","dev","test"];
const CAPS=Object.freeze({train:2000,dev:500,test:500});
const sha256=value=>createHash("sha256").update(value).digest("hex");
function seeded(seed){let state=Number.parseInt(sha256(seed).slice(0,8),16)>>>0;return()=>{state=(Math.imul(state,1664525)+1013904223)>>>0;return state/0x100000000;};}
function reservoirPush(state,seen,random,row,split){seen[split]++;const cap=CAPS[split],bucket=state[split];if(bucket.length<cap)bucket.push(row);else{const index=Math.floor(random[split]()*seen[split]);if(index<cap)bucket[index]=row;}}
function decodeHtml(value){return value.replace(/&#x([0-9a-f]+);/giu,(_,h)=>String.fromCodePoint(Number.parseInt(h,16))).replace(/&#([0-9]+);/gu,(_,d)=>String.fromCodePoint(Number.parseInt(d,10))).replace(/&nbsp;/giu," ").replace(/&amp;/giu,"&").replace(/&lt;/giu,"<").replace(/&gt;/giu,">").replace(/&quot;/giu,'"').replace(/&#39;/gu,"'").replace(/&apos;/giu,"'");}

export function extractTamilBlocks(html){
  const body=html.match(/<body\b[^>]*>([\s\S]*?)<\/body>/iu)?.[1]??html;
  const text=decodeHtml(body.replace(/<script\b[\s\S]*?<\/script>/giu," ").replace(/<style\b[\s\S]*?<\/style>/giu," ").replace(/<!--([\s\S]*?)-->/gu," ").replace(/<br\s*\/?\s*>/giu,"\n").replace(/<\/(?:p|div|li|h[1-6]|pre|tr)>/giu,"\n").replace(/<[^>]+>/gu," "));
  const lines=text.split(/\r?\n/u).map(line=>line.replace(/[\u00a0\s]+/gu," ").trim()).filter(line=>line.length>=4&&line.length<=1200&&/[\u0B80-\u0BFF]/u.test(line));
  const blocks=[];
  for(let i=0;i<lines.length;i+=4){const block=lines.slice(i,i+4).join(" ");if(block.length>=20)blocks.push(block);}
  return blocks;
}

export function buildTamilContinuationRows({html,source}){
  if(!source?.id||!source?.url||!source?.author||!SPLITS.includes(source.split))return [];
  const lower=html.toLocaleLowerCase("en");
  if(!lower.includes("project madurai")||!lower.includes("freely distribute this file")||!lower.includes("header page is kept intact")||!lower.includes(source.marker.toLocaleLowerCase("en")))return [];
  const blocks=extractTamilBlocks(html);
  if(blocks.length<2)return [];
  const htmlHash=sha256(Buffer.from(html,"utf8"));
  const rightsEvidence="Project Madurai source page permits free redistribution of this exact file only when its original header page is kept intact. This does not expressly grant derivative-use or machine-learning rights for the electronic edition; candidate is held out pending confirmation: "+source.url;
  const rows=[];
  for(let i=1;i<blocks.length;i++){
    const inputText=blocks.slice(Math.max(0,i-2),i).join("\n"),targetText=blocks[i];
    if(inputText.length<20||targetText.length<20)continue;
    rows.push({
      task:"generation",sourceLanguageTag:"ta",targetLanguageTag:"ta",inputText,targetText,
      provenance:{
        rightsBasis:"permission-to-redistribute-candidate",sourceUrl:source.url,sourceId:"Project-Madurai-curated-classical-tamil",
        documentId:source.id,sha256:htmlHash,rightsEvidence,split:source.split,
        collectionLicense:"Project Madurai free-distribution terms; original header and credits preserved",
        attribution:source.title+" by "+source.author+"; Project Madurai; original HTML header retained in source archive."
      },
      supervision:{
        kind:"continuation",reviewStatus:"machine-derived",
        definition:"Next-block continuation from a classical Tamil public-domain text; weak autoregressive objective, not expert semantic annotation.",
        annotationSource:"Unicode Tamil block order from the Project Madurai source page; no human task label supplied."
      }
    });
  }
  return rows;
}

async function fetchHtml(source){
  const response=await fetch(source.url,{signal:AbortSignal.timeout(45000),headers:{"user-agent":"DATA-30-authorized-public-domain-corpus-intake/1.0"}});
  if(!response.ok)throw new Error("HTTP "+response.status+" for "+source.id);
  const bytes=new Uint8Array(await response.arrayBuffer());
  if(bytes.byteLength>8*1024*1024)throw new Error("Source page exceeds 8 MiB: "+source.id);
  return Buffer.from(bytes).toString("utf8");
}
async function main(){
  const outputArg=process.argv.slice(2).find(x=>!x.startsWith("--"));
  if(!outputArg||process.argv.includes("--help")){process.stdout.write("Uso: node scripts/acquire-project-madurai-pd.mjs <directorio-salida-privado>\n");if(!outputArg)process.exitCode=2;return;}
  const outputDir=resolve(outputArg),rawDir=join(outputDir,"raw");
  const state=Object.fromEntries(SPLITS.map(s=>[s,[]])),seen=Object.fromEntries(SPLITS.map(s=>[s,0])),random=Object.fromEntries(SPLITS.map(s=>[s,seeded("Project-Madurai:"+s)]));
  const report={schemaVersion:"1.0.0",source:"Project-Madurai-curated-classical-tamil",rightsBasis:"permission-to-redistribute-candidate",documentsAttempted:SOURCES.length,documentsAccepted:0,documentsQuarantined:0,examplesBySplit:{train:0,dev:0,test:0},selectedExamplesBySplit:{train:0,dev:0,test:0},caps:CAPS,quarantinedReasons:{},rawHeadersPreserved:true,rawTextIncluded:false};
  await mkdir(rawDir,{recursive:true,mode:0o700});
  for(const source of SOURCES){
    try{
      const html=await fetchHtml(source);
      const rows=buildTamilContinuationRows({html,source});
      if(!rows.length)throw new Error("PD header/author marker/Unicode Tamil text check failed");
      await writeFile(join(rawDir,source.id+".html"),html,{mode:0o600});
      report.documentsAccepted++;
      report.examplesBySplit[source.split]+=rows.length;
      for(const row of rows)reservoirPush(state,seen,random,row,source.split);
    }catch(error){
      report.documentsQuarantined++;
      const reason=source.id+": "+(error?.message??String(error));
      report.quarantinedReasons[reason]=(report.quarantinedReasons[reason]??0)+1;
    }
  }
  for(const split of SPLITS)report.selectedExamplesBySplit[split]=state[split].length;
  if(!report.documentsAccepted)throw new Error("No Project Madurai work passed the PD/header gate.");
  if(SPLITS.some(split=>state[split].length===0))throw new Error("Tamil train/dev/test split is empty: "+JSON.stringify(report.selectedExamplesBySplit));
  await mkdir(outputDir,{recursive:true,mode:0o700});
  for(const split of SPLITS){const body=state[split].map(row=>JSON.stringify(row)).join("\n")+"\n";await writeFile(join(outputDir,split+".jsonl"),body,{mode:0o600});}
  await writeFile(join(outputDir,"PROJECT-MADURAI-INTAKE-MANIFEST.json"),JSON.stringify(report,null,2)+"\n",{mode:0o600});
  process.stdout.write(JSON.stringify({...report,outputDirectory:outputDir},null,2)+"\n");
}
if(process.argv[1]&&resolve(process.argv[1])===new URL(import.meta.url).pathname)main().catch(error=>{process.stderr.write("PROJECT MADURAI PD INTAKE FAILED: "+(error?.stack??String(error))+"\n");process.exitCode=1;});
