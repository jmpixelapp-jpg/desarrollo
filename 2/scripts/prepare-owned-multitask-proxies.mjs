#!/usr/bin/env node
/**
 * DATA-30 multi-objective proxy preparer.
 * Only metadata-grounded labels and explicit text-denoising proxies are emitted.
 * It does NOT fabricate semantic, comprehension, or translation gold labels.
 */
import { createHash } from "node:crypto";
import { lstat, mkdir, readFile, writeFile } from "node:fs/promises";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { loadArea2SourceCorpusTargetCatalog } from "./source-corpus-target-catalog.mjs";

const HERE=dirname(fileURLToPath(import.meta.url));
const DATA=resolve(HERE,"../data/original-written-corpus-30");
const OUT=resolve(HERE,"../.private-training-corpus/neural-engine/multitask-proxies");
const SHARDS=["written-corpus-30.jsonl",...Array.from({length:14},(_,i)=>`written-corpus-30-data${64+i}.jsonl`)];
const DATASET="AREA2-DATA30-ORIGINAL-WRITTEN-CORPUS";
const AUTHORSHIP="assistant-generated-original-project-writing";
const sha256=s=>createHash("sha256").update(s,"utf8").digest("hex");
const rngFor=seed=>{let n=Number.parseInt(sha256(seed).slice(0,8),16)>>>0;return()=>{n=(Math.imul(n,1664525)+1013904223)>>>0;return n/0x100000000}};
function words(text,tag){return [...new Intl.Segmenter(tag,{granularity:"word"}).segment(text)].filter(x=>x.isWordLike).map(x=>({text:x.segment,start:x.index,end:x.index+x.segment.length}));}
function sentences(text,tag){return [...new Intl.Segmenter(tag,{granularity:"sentence"}).segment(text)].map(x=>x.segment.trim()).filter(Boolean);}
export function createExamplesForDocument(doc){
 const tag=doc.variantTag, text=doc.text.normalize("NFC").trim(), examples=[];
 const tokens=words(text,tag), rng=rngFor(doc.documentId);
 const add=(task,inputText,targetText,objective)=>{if(inputText?.trim()&&targetText?.trim())examples.push({task,languageTag:tag,sourceLanguageTag:tag,targetLanguageTag:tag,inputText:inputText.trim(),targetText:targetText.trim(),objective});};
 // Metadata-supervised: label comes from the corpus record, not inferred from prose.
 add("language-recognition",text,doc.baseLanguage,"metadata-label-language-base");
 add("regional-variant",text,tag,"metadata-label-exact-regional-tag");
 // Standard autoregressive continuation.
 if(tokens.length>=5){const cut=tokens[Math.max(1,Math.floor(tokens.length*.6))-1].end;add("generation",text.slice(0,cut),text.slice(cut),"autoregressive-continuation");}
 // Explicitly weak denoising proxy: recover a masked observed word from its context.
 if(tokens.length>=5){const ix=Math.floor(rng()*tokens.length),w=tokens[ix];add("morphology",text.slice(0,w.start)+"<MASK>"+text.slice(w.end),w.text,"masked-word-form-reconstruction-proxy-not-morphological-analysis");}
 // Word-order recovery proxy; the target preserves the source sentence.
 if(tokens.length>=6){const chosen=tokens.slice(0,Math.min(tokens.length,18)).map(x=>x.text);for(let i=chosen.length-1;i>0;i--){const j=Math.floor(rng()*(i+1));[chosen[i],chosen[j]]=[chosen[j],chosen[i]];}if(new Set(chosen).size>1)add("syntax",chosen.join(" "),text.slice(0,tokens[Math.min(tokens.length,18)-1].end),"shuffled-token-order-recovery-proxy");}
 // Cloze-style span recovery; not open-ended comprehension or reasoning.
 if(tokens.length>=8){const start=Math.floor(tokens.length*.35),end=Math.min(tokens.length-1,start+Math.max(1,Math.floor(tokens.length*.12)));const a=tokens[start],b=tokens[end];add("comprehension",text.slice(0,a.start)+"<MASK>"+text.slice(b.end),text.slice(a.start,b.end),"cloze-span-recovery-proxy-not-comprehension-gold");}
 // Adjacent-sentence prediction gives a limited discourse-context objective.
 const sents=sentences(text,tag);if(sents.length>=2){for(let i=0;i<sents.length-1;i++)add("context",sents.slice(Math.max(0,i-1),i+1).join(" "),sents[i+1],"adjacent-sentence-context-prediction");}
 return examples;
}
async function main(){
 const registry=JSON.parse(await readFile(resolve(DATA,"registry.json"),"utf8"));
 const catalog=await loadArea2SourceCorpusTargetCatalog(),targetByTag=new Map(catalog.targets.map(x=>[x.languageTag,x]));
 if(registry.datasetId!==DATASET||registry.documentCount!==1940||registry.variantCount!==97||registry.languageCount!==30)throw new Error("Registro del corpus no coincide.");
 const docs=[],ids=new Set(),sources=new Set(),hashes=new Set();
 for(const shard of SHARDS){const raw=await readFile(resolve(DATA,shard),"utf8");for(const [lineNo,line] of raw.split(/\r?\n/u).entries()){
  if(!line.trim())continue;let d;try{d=JSON.parse(line)}catch{throw new Error(`JSON inválido ${shard}:${lineNo+1}`)}
  if(d.datasetId!==DATASET||d.authorshipClass!==AUTHORSHIP||d.humanAuthored!==false||d.thirdPartyContentUsed!==false||d.goldStatus!=="not-gold"||d.productIntakeEligible!==false)throw new Error(`Procedencia no admisible: ${d.documentId}`);
  const target=targetByTag.get(d.variantTag);if(!target||d.baseLanguage!==target.baseLanguage)throw new Error(`Tag/idioma base no coincide con el catálogo: ${d.documentId} (${d.baseLanguage}/${d.variantTag})`);
  if(!d.documentId||!d.sourceId||typeof d.text!=="string"||!d.text.trim())throw new Error("Documento incompleto.");
  if(ids.has(d.documentId)||sources.has(d.sourceId))throw new Error(`ID/fuente duplicado: ${d.documentId}`);
  ids.add(d.documentId);sources.add(d.sourceId);
  const h=sha256(d.text.normalize("NFC"));if(hashes.has(h))throw new Error(`Texto duplicado: ${d.documentId}`);hashes.add(h);
  docs.push({...d,shard,textSha256:h});
 }}
 if(docs.length!==1940||new Set(docs.map(d=>d.variantTag)).size!==97)throw new Error("Cobertura del inventario no coincide.");
 const byTag=new Map();for(const d of docs){if(!byTag.has(d.variantTag))byTag.set(d.variantTag,[]);byTag.get(d.variantTag).push(d);}
 const partitions={development:[],validation:[],test:[]},records=[];
 for(const [tag,list] of byTag){if(list.length!==20)throw new Error(`Se esperaban 20 documentos para ${tag}`);
  list.sort((a,b)=>sha256("DATA213-v1|"+a.documentId).localeCompare(sha256("DATA213-v1|"+b.documentId)));
  for(const [i,d] of list.entries()){const partition=i<14?"development":i<17?"validation":"test";const examples=createExamplesForDocument(d);if(!examples.length)throw new Error(`Sin ejemplos derivados: ${d.documentId}`);
   partitions[partition].push(...examples.map(({objective,...example})=>example));
   records.push({documentId:d.documentId,sourceId:d.sourceId,shard:d.shard,partition,languageTag:tag,baseLanguage:d.baseLanguage,genre:d.genre,sha256:d.textSha256,exampleCount:examples.length,objectives:[...new Set(examples.map(x=>x.objective))]});
  }
 }
 await mkdir(OUT,{recursive:true,mode:0o700});const di=await lstat(OUT);if(di.isSymbolicLink()||!di.isDirectory())throw new Error("Workspace privado inseguro.");
 const outputs={};for(const [part,examples] of Object.entries(partitions)){const body=examples.map(x=>JSON.stringify(x)).join("\n")+"\n";const p=resolve(OUT,part+".jsonl");await writeFile(p,body,{encoding:"utf8",mode:0o600});outputs[part]={path:p,examples:examples.length,sha256:sha256(body),tasks:Object.fromEntries(["language-recognition","morphology","syntax","semantics","context","comprehension","generation","translation","regional-variant"].map(t=>[t,examples.filter(x=>x.task===t).length]))};}
 const blockedTasks=["semantics","translation"];
 const manifest={schemaVersion:"1.0.0",datasetId:DATASET,authorship:AUTHORSHIP,humanAuthored:false,goldStatus:"not-gold",productIntakeEligible:false,splitPolicy:"DATA213-v1 deterministic stratified by exact tag: 14/3/3 documents per tag; split before deriving examples.",objective:"shared-parameter multi-objective proxy training",trainedObjectives:["language-recognition","morphology","syntax","context","comprehension","generation","regional-variant"],blockedObjectives:blockedTasks,limitations:["Morphology, syntax and cloze examples are weak denoising proxies, not expert annotations or gold competence tests.","Recognition and regional-variant targets are metadata labels and may be learned from dataset/source cues; they require held-out source-balanced evaluation.","Context predicts adjacent sentences and does not establish discourse understanding.","No valid parallel corpus is available here for translation.","No validated semantic annotations/pairs are available here for semantics.","AI-assisted texts are not human-authored and not gold; they cannot serve as independent evaluation."],documentCount:docs.length,tagCount:97,partitions:outputs,records};
 const mp=resolve(OUT,"manifest.json");await writeFile(mp,JSON.stringify(manifest,null,2)+"\n",{encoding:"utf8",mode:0o600});
 process.stdout.write(JSON.stringify({status:"prepared-not-trained",outputDirectory:OUT,manifestPath:mp,documents:docs.length,tags:97,partitions:Object.fromEntries(Object.entries(outputs).map(([k,v])=>[k,{examples:v.examples,tasks:v.tasks}])),trainedObjectives:manifest.trainedObjectives,blockedObjectives:blockedTasks,warning:"No training is launched by this preparation command. Proxy objectives are not evidence of full linguistic skills."},null,2)+"\n");
}
if(process.argv[1]&&resolve(process.argv[1])===fileURLToPath(import.meta.url))main().catch(e=>{process.stderr.write((e?.stack??String(e))+"\n");process.exitCode=1;});
