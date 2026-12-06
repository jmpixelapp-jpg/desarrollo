#!/usr/bin/env node
/**
 * DATA-30 owned-corpus self-supervised continuation example preparer.
 * This is text-continuation pretraining only, not gold supervision for the
 * other eight linguistic objectives and not evidence of language competence.
 */
import { createHash } from "node:crypto";
import { lstat, mkdir, readFile, writeFile } from "node:fs/promises";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { loadArea2SourceCorpusTargetCatalog } from "./source-corpus-target-catalog.mjs";

const HERE = dirname(fileURLToPath(import.meta.url));
const DATA = resolve(HERE, "../data/original-written-corpus-30");
const REGISTRY_PATH = resolve(DATA, "registry.json");
const OUTPUT = resolve(HERE, "../.private-training-corpus/neural-engine/owned-text-continuation");
const SHARDS = ["written-corpus-30.jsonl", ...Array.from({length:14},(_,i)=>`written-corpus-30-data${64+i}.jsonl`)];
const DATASET = "AREA2-DATA30-ORIGINAL-WRITTEN-CORPUS";
const AUTHORSHIP = "assistant-generated-original-project-writing";
const sha256 = value => createHash("sha256").update(value,"utf8").digest("hex");

function splitText(text, languageTag) {
  const normalized = text.normalize("NFC");
  if (typeof Intl.Segmenter === "function") {
    const parts = [...new Intl.Segmenter(languageTag,{granularity:"word"}).segment(normalized)];
    const wordIndexes = parts.map((part,index)=>part.isWordLike?index:-1).filter(index=>index>=0);
    if(wordIndexes.length<4) return null;
    const cutWord = Math.max(1,Math.min(wordIndexes.length-1,Math.floor(wordIndexes.length*0.6)));
    const cutIndex = wordIndexes[cutWord-1];
    const cut = parts[cutIndex].index + parts[cutIndex].segment.length;
    const inputText=normalized.slice(0,cut).trimEnd(), targetText=normalized.slice(cut).trimStart();
    return inputText && targetText ? {inputText,targetText,wordCount:wordIndexes.length} : null;
  }
  const matches=[...normalized.matchAll(/[\p{L}\p{M}\p{N}]+/gu)];
  if(matches.length<4)return null;
  const cutMatch=matches[Math.floor(matches.length*0.6)-1];
  const cut=cutMatch.index+cutMatch[0].length;
  const inputText=normalized.slice(0,cut).trimEnd(),targetText=normalized.slice(cut).trimStart();
  return inputText&&targetText?{inputText,targetText,wordCount:matches.length}:null;
}

async function main(){
  const registry=JSON.parse(await readFile(REGISTRY_PATH,"utf8"));
  const catalog=await loadArea2SourceCorpusTargetCatalog();
  if(registry.datasetId!==DATASET||registry.documentCount!==1940||registry.variantCount!==97||registry.languageCount!==30)throw new Error("Registro de corpus no coincide con el inventario aprobado.");
  const allowedTags=new Set(catalog.targets.map(x=>x.languageTag));
  const docs=[], ids=new Set(), sources=new Map(), hashes=new Set();
  for(const shard of SHARDS){
    const raw=await readFile(resolve(DATA,shard),"utf8");
    for(const [lineIndex,line] of raw.split(/\r?\n/u).entries()){
      if(!line.trim())continue;
      let doc;try{doc=JSON.parse(line)}catch{throw new Error(`JSON inválido: ${shard}:${lineIndex+1}`)}
      if(doc.datasetId!==DATASET||doc.authorshipClass!==AUTHORSHIP||doc.humanAuthored!==false||doc.thirdPartyContentUsed!==false||doc.goldStatus!=="not-gold"||doc.productIntakeEligible!==false)throw new Error(`Procedencia no admisible: ${doc.documentId??shard}`);
      if(!allowedTags.has(doc.variantTag)||doc.baseLanguage!==doc.variantTag.split("-")[0])throw new Error(`Tag/baseLanguage inválido: ${doc.documentId}`);
      if(!["development","validation","test"].includes(doc.partition))throw new Error(`Partición desconocida: ${doc.documentId}`);
      if(typeof doc.text!=="string"||!doc.text.trim()||!doc.documentId||!doc.sourceId)throw new Error(`Registro incompleto: ${doc.documentId??shard}`);
      if(ids.has(doc.documentId))throw new Error(`documentId duplicado: ${doc.documentId}`);
      ids.add(doc.documentId);
      const previous=sources.get(doc.sourceId);
      if(previous&&previous!==doc.partition)throw new Error(`Fuga de sourceId entre particiones: ${doc.sourceId}`);
      sources.set(doc.sourceId,doc.partition);
      const textHash=sha256(doc.text.normalize("NFC"));
      if(hashes.has(textHash))throw new Error(`Texto duplicado detectado: ${doc.documentId}`);
      hashes.add(textHash);
      const pair=splitText(doc.text,doc.variantTag);
      if(!pair)throw new Error(`Texto demasiado corto para continuación: ${doc.documentId}`);
      docs.push({doc,pair,textHash,shard});
    }
  }
  if(docs.length!==registry.documentCount||new Set(docs.map(x=>x.doc.variantTag)).size!==97)throw new Error("La cobertura documental/tag no coincide con el registro.");
  // Rebuild a fresh, deterministic stratified split. The repository's legacy
  // partition field puts regional tags only in validation/test, so it cannot
  // be reused for a 97-tag training run.
  const byTag=new Map();
  for(const item of docs){const tag=item.doc.variantTag;if(!byTag.has(tag))byTag.set(tag,[]);byTag.get(tag).push(item);}
  const partitions={development:[],validation:[],test:[]};
  const manifestRecords=[];
  for(const [tag,items] of byTag){
    if(items.length!==20)throw new Error(`El tag ${tag} no tiene exactamente veinte documentos.`);
    items.sort((a,b)=>sha256("DATA212-v1|"+a.doc.documentId).localeCompare(sha256("DATA212-v1|"+b.doc.documentId)));
    for(const [index,item] of items.entries()){
      const splitName=index<14?"development":index<17?"validation":"test";
      const {doc,pair,textHash,shard}=item;
      partitions[splitName].push({task:"generation",languageTag:doc.variantTag,sourceLanguageTag:doc.variantTag,targetLanguageTag:doc.variantTag,inputText:pair.inputText,targetText:pair.targetText});
      manifestRecords.push({documentId:doc.documentId,sourceId:doc.sourceId,shard,partition:splitName,originalPartition:doc.partition,languageTag:doc.variantTag,baseLanguage:doc.baseLanguage,genre:doc.genre,documentSha256:textHash,authorshipClass:doc.authorshipClass,goldStatus:doc.goldStatus,wordCount:pair.wordCount,objective:"autoregressive-text-continuation"});
    }
  }
  for(const [sourceId,split] of new Map(manifestRecords.map(record=>[record.sourceId,record.partition])))if(!["development","validation","test"].includes(split))throw new Error("Partición inválida.");
  if(!partitions.development.length||!partitions.validation.length||!partitions.test.length)throw new Error("Se requiere contenido en las tres particiones.");
  await mkdir(OUTPUT,{recursive:true,mode:0o700});
  const dirInfo=await lstat(OUTPUT);if(dirInfo.isSymbolicLink()||!dirInfo.isDirectory())throw new Error("Workspace privado inválido.");
  const outputs={};
  for(const [partition,examples] of Object.entries(partitions)){
    const path=resolve(OUTPUT,`${partition}.jsonl`);
    const body=examples.map(x=>JSON.stringify(x)).join("\n")+"\n";
    await writeFile(path,body,{encoding:"utf8",mode:0o600});
    outputs[partition]={path,examples:examples.length,sha256:sha256(body)};
  }
  const manifest={schemaVersion:"1.0.0",createdAt:new Date().toISOString(),datasetId:DATASET,registrySha256:sha256(JSON.stringify(registry)),datasetAuthorship:AUTHORSHIP,humanAuthored:false,goldStatus:"not-gold",productIntakeEligible:false,splitPolicy:"DATA212-v1 deterministic stratified per exact languageTag: 14 train / 3 validation / 3 test documents per each of 97 tags; legacy partition field retained as originalPartition only.",objective:"autoregressive-text-continuation-only",warning:"AI-assisted project writings; not human/gold; this objective does not supervise comprehension, translation, morphology, syntax, semantics, context, recognition, or regional competence.",documentCount:docs.length,tagCount:new Set(docs.map(x=>x.doc.variantTag)).size,partitions:outputs,records:manifestRecords};
  const manifestPath=resolve(OUTPUT,"manifest.json");
  await writeFile(manifestPath,JSON.stringify(manifest,null,2)+"\n",{encoding:"utf8",mode:0o600});
  process.stdout.write(JSON.stringify({status:"prepared-not-trained",outputDirectory:OUTPUT,manifestPath,documentCount:docs.length,tagCount:manifest.tagCount,partitions:Object.fromEntries(Object.entries(outputs).map(([k,v])=>[k,{examples:v.examples,sha256:v.sha256}])),trainingInput:outputs.development.path,validationAndTestExcludedFromTraining:true,warning:manifest.warning},null,2)+"\n");
}
main().catch(error=>{process.stderr.write((error?.stack??String(error))+"\n");process.exitCode=1;});
