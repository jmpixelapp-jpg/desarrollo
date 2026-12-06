#!/usr/bin/env node
import {createHash} from "node:crypto";
import {mkdir,readFile,rename,writeFile} from "node:fs/promises";
import {join,resolve} from "node:path";
const ENDPOINT="https://query.wikidata.org/sparql";
const OUT=resolve(process.env.DATA30_ACQUISITION_DIR??"2/.private-training-corpus/sources/wikidata-structured");
const ENABLE_LEXEMES=process.env.DATA30_ACQUIRE_WIKIDATA_LEXEMES==="1";
const LANGS=["en","zh","es","fr","de","ru","ja","pt","it","ar","ko","nl","hi","bn","ur","tr","pl","sv","fa","id","vi","el","he","uk","ro","cs","th","da","no","ta"];
const PROPS=["P31","P279","P361","P17","P131"];
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
async function query(q){
 const url=ENDPOINT+"?query="+encodeURIComponent(q)+"&format=json";
 for(let attempt=0;attempt<3;attempt++){
  let r;try{r=await fetch(url,{headers:{accept:"application/sparql-results+json","user-agent":"DATA-30-Wikidata-CC0-acquisition/1.2 (research corpus)"},signal:AbortSignal.timeout(45000)});}catch(error){if(attempt===2)throw error;const delay=Math.min(60000,3000*(attempt+1)*(attempt+1));process.stderr.write("Wikidata SPARQL network/timeout error; retrying in "+delay+" ms.\\n");await sleep(delay);continue;}
  if(r.ok)return await r.json();
  const body=(await r.text()).slice(0,500);
  const transient=[429,500,502,503,504,509].includes(r.status)||/rate.?limit|too many requests|query timeout/iu.test(body);
  if(!transient)throw new Error("Wikidata SPARQL HTTP "+r.status+": "+body);
  const retryAfter=Number(r.headers.get("retry-after"));
  const delay=Number.isFinite(retryAfter)&&retryAfter>0?Math.min(60000,retryAfter*1000):Math.min(60000,3000*(attempt+1)*(attempt+1));
  process.stderr.write("Wikidata SPARQL transient HTTP "+r.status+"; retrying in "+delay+" ms (attempt "+(attempt+1)+"/8).\n");
  await sleep(delay);
 }
 throw new Error("Wikidata SPARQL retry limit reached after transient rate limiting.");
}
const val=x=>x?.value??null;
async function writeAtomic(path,text){
 const temp=path+"."+process.pid+".tmp";
 await writeFile(temp,text,{flag:"w",mode:0o600});
 await rename(temp,path);
}
async function main(){
 await mkdir(OUT,{recursive:true,mode:0o700});
 const entityDir=join(OUT,"entity-relations-by-language"),lexemeDir=join(OUT,"lexemes-by-language");
 await mkdir(entityDir,{recursive:true,mode:0o700});
 await mkdir(lexemeDir,{recursive:true,mode:0o700});
 const manifestPath=join(OUT,"WIKIDATA-CC0-MANIFEST.json");
 let manifest={dataset:"Wikidata structured data and Lexeme namespace",endpoint:ENDPOINT,queryLanguageCodes:LANGS,properties:PROPS,lexemeAcquisitionEnabled:ENABLE_LEXEMES,acquiredAt:new Date().toISOString(),rightsBasis:"CC0-1.0",rightsEvidence:"Wikidata official licensing policy: structured data in main, Property, Lexeme and EntitySchema namespaces is public domain under CC0.",attribution:"Wikidata / Wikimedia contributors; preserve entity URIs and query snapshot timestamp.",status:"ACQUISITION_IN_PROGRESS",completedLanguages:[],coverage:{},lexemeQueryErrors:{},limitations:["Structured entity relations are not contextual sentence-level semantic annotations.","Lexeme availability is uneven; zero retrieved rows does not mean a language has no lexemes.","ISO base language codes do not establish coverage of all 97 exact regional BCP-47 tags.","This snapshot does not provide human-annotated discourse context, evidence-grounded QA or natural-language continuations.","Do not convert triples into fabricated sentences; preserve structured records until a faithful adapter and task-specific evaluation exist."]};
 try{manifest=JSON.parse(await readFile(manifestPath,"utf8"));}catch{}
 const completed=new Set(manifest.completedLanguages??[]);manifest.errors??={};manifest.processedLanguages??=[];
 for(const lang of LANGS){
  const entityFile=join(entityDir,lang+".jsonl"),lexemeFile=join(lexemeDir,lang+".jsonl");
  if(completed.has(lang)){
   try{await readFile(entityFile);await readFile(lexemeFile);continue;}catch{completed.delete(lang);}
  }
  const entityQuery='SELECT ?item ?label ?description ?property ?value ?valueLabel WHERE { ?item ?property ?value . VALUES ?property { wdt:P31 wdt:P279 wdt:P361 wdt:P17 wdt:P131 } ?item rdfs:label ?label . FILTER(LANG(?label)="'+lang+'") OPTIONAL { ?item schema:description ?description . FILTER(LANG(?description)="'+lang+'") } OPTIONAL { ?value rdfs:label ?valueLabel . FILTER(LANG(?valueLabel)="'+lang+'") } } LIMIT 30';
  const lexemeQuery='SELECT ?lexeme ?lemma WHERE { ?lexeme a ontolex:LexicalEntry; wikibase:lemma ?lemma; dct:language/wdt:P218 "'+lang+'" . } LIMIT 300';
  let entities;
  try{entities=await query(entityQuery);}catch(error){
   manifest.errors[lang]=String(error?.message??error);
   await writeAtomic(entityFile,"");await writeAtomic(lexemeFile,"");
   manifest.processedLanguages=[...new Set([...manifest.processedLanguages,lang])];
   await writeAtomic(manifestPath,JSON.stringify(manifest,null,2)+"\\n");
   process.stderr.write("Wikidata entity query failed for "+lang+"; continuing: "+manifest.errors[lang]+"\\n");
   continue;
  }
  let lexemes={results:{bindings:[]}};if(ENABLE_LEXEMES){await sleep(2000);try{lexemes=await query(lexemeQuery);}catch(error){manifest.lexemeQueryErrors??={};manifest.lexemeQueryErrors[lang]=String(error?.message??error);process.stderr.write("Optional lexeme query failed for "+lang+"; retaining entity relations: "+manifest.lexemeQueryErrors[lang]+"\\n");}}else{manifest.lexemeQueryErrors??={};manifest.lexemeQueryErrors[lang]="Lexeme acquisition disabled by default to reduce endpoint load."; }
  const e=entities.results.bindings,l=lexemes.results.bindings;
  const entityRows=e.map(row=>({languageCode:lang,entityId:val(row.item)?.split("/").at(-1),entityUri:val(row.item),label:val(row.label),description:val(row.description),propertyUri:val(row.property),propertyId:val(row.property)?.split("/").at(-1),valueUri:val(row.value),valueId:val(row.value)?.split("/").at(-1),valueLabel:val(row.valueLabel),source:"Wikidata structured data",rights:"CC0-1.0"}));
  const lexemeRows=l.map(row=>({languageCode:lang,lexemeId:val(row.lexeme)?.split("/").at(-1),lexemeUri:val(row.lexeme),lemma:val(row.lemma),source:"Wikidata Lexeme namespace",rights:"CC0-1.0"}));
  const toJsonl=rows=>rows.map(x=>JSON.stringify(x)).join("\n")+(rows.length?"\n":"");
  await writeAtomic(entityFile,toJsonl(entityRows));
  await writeAtomic(lexemeFile,toJsonl(lexemeRows));
  completed.add(lang);delete manifest.errors[lang];
  manifest.processedLanguages=[...new Set([...manifest.processedLanguages,lang])];
  manifest.completedLanguages=[...completed].sort();
  manifest.coverage[lang]={entityRelationRows:e.length,lexemeRows:l.length};manifest.lexemeQueryErrors??={};
  manifest.entityRelationRows=Object.values(manifest.coverage).reduce((n,x)=>n+x.entityRelationRows,0);
  manifest.lexemeRows=Object.values(manifest.coverage).reduce((n,x)=>n+x.lexemeRows,0);
  manifest.status="ACQUISITION_IN_PROGRESS";
  await writeAtomic(manifestPath,JSON.stringify(manifest,null,2)+"\n");
  await sleep(5000);
 }
 const combine=async dir=>{
  const chunks=[];
  for(const lang of LANGS)chunks.push(await readFile(join(dir,lang+".jsonl"),"utf8"));
  return chunks.join("");
 };
 const entityText=await combine(entityDir),lexemeText=await combine(lexemeDir);
 await writeAtomic(join(OUT,"entity-relations.jsonl"),entityText);
 await writeAtomic(join(OUT,"lexemes.jsonl"),lexemeText);
 manifest.status=Object.keys(manifest.errors??{}).length?"ACQUIRED_CC0_STRUCTURED_SNAPSHOT_PARTIAL":"ACQUIRED_CC0_STRUCTURED_SNAPSHOT";
 manifest.acquiredAt=new Date().toISOString();
 manifest.completedLanguages=[...completed].sort();
 manifest.entityRelationRows=entityText.split("\n").filter(Boolean).length;
 manifest.lexemeRows=lexemeText.split("\n").filter(Boolean).length;
 manifest.sha256={entityRelations:createHash("sha256").update(entityText).digest("hex"),lexemes:createHash("sha256").update(lexemeText).digest("hex")};
 await writeAtomic(manifestPath,JSON.stringify(manifest,null,2)+"\n");
 process.stdout.write(JSON.stringify({status:manifest.status,outputDirectory:OUT,completedLanguages:manifest.completedLanguages.length,processedLanguages:manifest.processedLanguages.length,entityRelationRows:manifest.entityRelationRows,lexemeRows:manifest.lexemeRows,coverage:manifest.coverage,trainingReadiness:"SOURCE_DATA_ONLY_NOT_NINE_TASK_TRAINING"},null,2)+"\n");
}
main().catch(e=>{process.stderr.write("WIKIDATA ACQUISITION FAILED: "+(e?.stack??String(e))+"\n");process.exitCode=1;});
