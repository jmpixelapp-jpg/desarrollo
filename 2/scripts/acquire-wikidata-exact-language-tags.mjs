#!/usr/bin/env node
/**
 * DATA-30: exact BCP-47 language-tag supervision from Wikidata CC0 labels.
 * No Mozilla account, token, speech metadata or inferred locale is used.
 * Regional-variant rows are emitted only when Wikidata itself stores the
 * literal with that exact language tag.
 */
import {createHash} from "node:crypto";
import {mkdir,writeFile} from "node:fs/promises";
import {join,resolve} from "node:path";
import {fileURLToPath} from "node:url";
import {loadArea2SourceCorpusTargetCatalog} from "./source-corpus-target-catalog.mjs";
import {assertArea2ExternalDatasetAllowed} from "./external-training-source-policy.mjs";

const ENDPOINT="https://query.wikidata.org/sparql";
const OUT=resolve("2/.private-training-corpus/sources/wikidata-language-tags");
const USER_AGENT="DATA-30-Wikidata-CC0-Language-Tags/1.0 (multilingual corpus research)";
const RIGHTS_URL="https://www.wikidata.org/wiki/Wikidata:Licensing";
const TASKS=["language-recognition","regional-variant"];

export function classificationTargets(target) {
 if (!target || typeof target.baseLanguage !== "string" || typeof target.languageTag !== "string") fail("target DATA-30 incompleto para clasificación.");
 return { languageRecognition: target.baseLanguage, regionalVariant: target.languageTag };
}
const hash=value=>createHash("sha256").update(value,"utf8").digest("hex");
const sleep=ms=>new Promise(resolve=>setTimeout(resolve,ms));
const fail=message=>{throw new Error("DATA-30 Wikidata language tags: "+message);};

export async function queryTags(tags){
 if(!Array.isArray(tags)||tags.length<1||tags.some(tag=>typeof tag!=="string"||!/^[A-Za-z]{2,3}(?:-[A-Za-z0-9]{2,8})*$/u.test(tag))) fail("tags BCP-47 inválidos.");
 const values=tags.map(tag=>'"'+tag+'"').join(" ");
 const query='SELECT ?tag ?item ?label ?description WHERE { VALUES ?tag { '+values+' } ?item rdfs:label ?label . FILTER(LCASE(LANG(?label)) = LCASE(STR(?tag))) OPTIONAL { ?item schema:description ?description . FILTER(LCASE(LANG(?description)) = LCASE(STR(?tag))) } } LIMIT '+(tags.length*30);
 const url=ENDPOINT+"?query="+encodeURIComponent(query)+"&format=json";
 for(let attempt=0;attempt<4;attempt++){
  let response;
  try{
   response=await fetch(url,{headers:{accept:"application/sparql-results+json","user-agent":USER_AGENT},signal:AbortSignal.timeout(30_000)});
  }catch(error){
   if(attempt===3)throw error;
   await sleep(Math.min(30_000,2500*(attempt+1)*(attempt+1)));continue;
  }
  if(response.ok)return await response.json();
  const detail=(await response.text()).slice(0,300);
  if(![408,425,429,500,502,503,504,509].includes(response.status)||attempt===3){
   fail("SPARQL HTTP "+response.status+" para "+tags.join(", ")+": "+detail);
  }
  const retry=Number(response.headers.get("retry-after"));
  await sleep(Number.isFinite(retry)&&retry>0?Math.min(30_000,retry*1000):Math.min(30_000,2500*(attempt+1)*(attempt+1)));
 }
 fail("se agotaron los reintentos para "+tags.join(", "));
}
export async function queryTag(tag){
 if(typeof tag!=="string") fail("tag BCP-47 inválido: "+String(tag));
 return queryTags([tag]);
}

function splitForEntity(entityId){
 const value=Number.parseInt(hash(entityId).slice(0,8),16)>>>0;
 const bucket=value%100;
 return bucket<90?"train":bucket<95?"dev":"test";
}

async function main(){
 if (process.argv.slice(2).includes("--help")) {
  process.stdout.write("DATA-30 exact BCP-47 language labels and regional tags from Wikidata CC0.\n");
  return;
 }
 assertArea2ExternalDatasetAllowed("wikidata-exact-language-tags","training");
 const catalog=await loadArea2SourceCorpusTargetCatalog();
 const output={train:[],dev:[],test:[]};
 const tagCounts=Object.fromEntries(catalog.targets.map(target=>[target.languageTag,0]));
 const taskCounts=Object.fromEntries(TASKS.map(task=>[task,{train:0,dev:0,test:0}]));
 const errors={};
 let queriesCompleted=0;
 const targets=catalog.targets;
 const targetsByBase=new Map();
 for(const target of targets){const group=targetsByBase.get(target.baseLanguage)??[];group.push(target);targetsByBase.set(target.baseLanguage,group);}
 const groups=[...targetsByBase.values()];
 const CONCURRENCY=2;
 for(let offset=0;offset<groups.length;offset+=CONCURRENCY){
  const batch=groups.slice(offset,offset+CONCURRENCY);
  await Promise.all(batch.map(async group=>{
   const tags=group.map(target=>target.languageTag);
   let data;
   try{data=await queryTags(tags);}
   catch(error){errors[group[0].baseLanguage]=String(error?.message??error);return;}
   queriesCompleted++;
   const bindings=data?.results?.bindings??[];
   const perTagCounts=new Map();
   for(const binding of bindings){
    const item=binding.item?.value,label=binding.label?.value,rawTag=binding.label?.["xml:lang"];
    const target=group.find(candidate=>candidate.languageTag.toLowerCase()===String(rawTag??"").toLowerCase());
    if(!target||typeof item!=="string"||!/^https:\/\/www\.wikidata\.org\/entity\/Q[1-9]\d*$/u.test(item)||
       typeof label!=="string"||!label.trim()||typeof rawTag!=="string")continue;
    const seen=perTagCounts.get(target.languageTag)??0;if(seen>=30)continue;perTagCounts.set(target.languageTag,seen+1);
    const description=binding.description?.value;
    const inputText=(label+(typeof description==="string"&&description.trim()?" — "+description:"")).slice(0,1200);
    const split=splitForEntity(item),documentId=item.split("/").at(-1);
    const digest=hash(target.languageTag+"\u0000"+inputText);
    const labels=classificationTargets(target);
   const common={
     sourceLanguageTag:target.languageTag,targetLanguageTag:target.languageTag,
     inputText,targetText:labels.languageRecognition,
     provenance:{
      rightsBasis:"CC0-1.0",
      rightsEvidence:"Wikidata structured data and labels are dedicated to the public domain under CC0-1.0; exact RDF literal language tag matched "+target.languageTag+"; "+RIGHTS_URL,
      sourceUrl:item,sourceId:"Wikidata-CC0-exact-language-tag-labels",
      documentId,sha256:digest,split
     },
     supervision:{
      reviewStatus:"source-annotated",
      annotationSource:"Wikidata RDF rdfs:label literal with exact xml:lang="+rawTag+(description?" and matching schema:description":""),
      definition:"Language label classification using the exact language tag recorded in the source."
     }
    };
    output[split].push({...common,task:"language-recognition",supervision:{...common.supervision,kind:"language-label"}});
    taskCounts["language-recognition"][split]++;
    tagCounts[target.languageTag]++;
    if(target.languageTag!==target.baseLanguage){
     output[split].push({...common,targetText:labels.regionalVariant,task:"regional-variant",supervision:{...common.supervision,kind:"regional-attestation",definition:"Exact regional BCP-47 language-tag classification; source RDF language tag is the label, no regional inference."}});
     taskCounts["regional-variant"][split]++;
    }
   }
  }));
  await sleep(2000);
 }
 await mkdir(OUT,{recursive:true,mode:0o700});
 for(const split of ["train","dev","test"]){
  const rows=output[split],body=rows.map(row=>JSON.stringify(row)).join("\n")+(rows.length?"\n":"");
  await writeFile(join(OUT,split+".jsonl"),body,{mode:0o600});
 }
 const exactTags=Object.entries(tagCounts).filter(([,count])=>count>0).map(([tag])=>tag).sort();
 const regionalTags=exactTags.filter(tag=>catalog.targets.find(target=>target.languageTag===tag)?.baseLanguage!==tag);
 const trainRows=taskCounts["language-recognition"].train+taskCounts["regional-variant"].train;
 if(trainRows===0) fail("ningún registro de entrenamiento fue adquirido; no se publicará un manifiesto de éxito. Consultas agrupadas completadas: "+queriesCompleted+"/"+groups.length+". Errores por idioma base: "+JSON.stringify(errors));
 const manifest={
  status:"WIKIDATA_CC0_EXACT_LANGUAGE_TAGS_ACQUIRED",
  source:"Wikidata RDF labels and descriptions",
  sourceUrl:ENDPOINT,rightsBasis:"CC0-1.0",rightsEvidence:RIGHTS_URL,
  baseLanguageCount:catalog.baseLanguageCount,targetVariantCount:catalog.targetVariantCount,
  exactTagQueriesCompleted:queriesCompleted,maxLabelsPerExactTag:30,exactTagsRepresented:exactTags,
  exactRegionalTagsRepresented:regionalTags,
  missingExactTags:Object.keys(tagCounts).filter(tag=>tagCounts[tag]===0).sort(),
  recordsByExactTag:tagCounts,taskCounts,queryErrors:errors,
  sourceAnnotated:true,regionalTagsInferred:false,rawLabelsIncludedInManifest:false,
  limitations:[
   "Wikidata labels/descriptions are short lexical metadata, not long-form prose.",
   "Only exact RDF language tags are used; base-language labels are never upgraded to regional variants.",
   "This supervises language-tag recognition, not dialect generation or native-speaker quality."
  ]
 };
 await writeFile(join(OUT,"ACQUISITION-MANIFEST.json"),JSON.stringify(manifest,null,2)+"\n",{mode:0o600});
 process.stdout.write(JSON.stringify({...manifest,outputDirectory:"private"},null,2)+"\n");
}
if(process.argv[1]&&resolve(process.argv[1])===fileURLToPath(import.meta.url)){
 main().catch(error=>{process.stderr.write("DATA-30 WIKIDATA TAG ACQUISITION FAILED: "+(error?.stack??String(error))+ "\n");process.exitCode=1;});
}
