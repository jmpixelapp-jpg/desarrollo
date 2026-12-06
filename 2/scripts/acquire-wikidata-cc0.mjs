#!/usr/bin/env node
import {createHash} from "node:crypto";
import {mkdir,writeFile} from "node:fs/promises";
import {join,resolve} from "node:path";
const ENDPOINT="https://query.wikidata.org/sparql";
const OUT=resolve(process.env.DATA30_ACQUISITION_DIR??"2/.private-training-corpus/sources/wikidata-structured");
const LANGS=["en","zh","es","fr","de","ru","ja","pt","it","ar","ko","nl","hi","bn","ur","tr","pl","sv","fa","id","vi","el","he","uk","ro","cs","th","da","no","ta"];
const PROPS=["P31","P279","P361","P17","P131"];
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
async function query(q){
 const url=ENDPOINT+"?query="+encodeURIComponent(q)+"&format=json";
 for(let attempt=0;attempt<5;attempt++){
  const r=await fetch(url,{headers:{accept:"application/sparql-results+json","user-agent":"DATA-30-Wikidata-CC0-acquisition/1.0 (research corpus)"}});
  if(r.status===429||r.status>=500){await sleep(1500*(attempt+1));continue;}
  if(!r.ok)throw new Error("Wikidata SPARQL HTTP "+r.status);
  return await r.json();
 }
 throw new Error("Wikidata SPARQL retry limit reached");
}
const val=x=>x?.value??null;
async function main(){
 await mkdir(OUT,{recursive:true,mode:0o700});
 const entityRows=[],lexemeRows=[],coverage={};
 for(const lang of LANGS){
  const entityQuery='SELECT ?item ?label ?description ?property ?value ?valueLabel WHERE { ?item ?property ?value . VALUES ?property { wdt:P31 wdt:P279 wdt:P361 wdt:P17 wdt:P131 } ?item rdfs:label ?label . FILTER(LANG(?label)="'+lang+'") OPTIONAL { ?item schema:description ?description . FILTER(LANG(?description)="'+lang+'") } OPTIONAL { ?value rdfs:label ?valueLabel . FILTER(LANG(?valueLabel)="'+lang+'") } } LIMIT 1500';
  const lexemeQuery='SELECT ?lexeme ?lemma WHERE { ?lexeme a ontolex:LexicalEntry; wikibase:lemma ?lemma; dct:language/wdt:P218 "'+lang+'" . } LIMIT 1000';
  const [entities,lexemes]=await Promise.all([query(entityQuery),query(lexemeQuery)]);
  const e=entities.results.bindings,l=lexemes.results.bindings;
  for(const row of e)entityRows.push({languageCode:lang,entityId:val(row.item)?.split("/").at(-1),entityUri:val(row.item),label:val(row.label),description:val(row.description),propertyUri:val(row.property),propertyId:val(row.property)?.split("/").at(-1),valueUri:val(row.value),valueId:val(row.value)?.split("/").at(-1),valueLabel:val(row.valueLabel),source:"Wikidata structured data",rights:"CC0-1.0"});
  for(const row of l)lexemeRows.push({languageCode:lang,lexemeId:val(row.lexeme)?.split("/").at(-1),lexemeUri:val(row.lexeme),lemma:val(row.lemma),source:"Wikidata Lexeme namespace",rights:"CC0-1.0"});
  coverage[lang]={entityRelationRows:e.length,lexemeRows:l.length};
  await sleep(1100);
 }
 const toJsonl=rows=>rows.map(x=>JSON.stringify(x)).join("\n")+"\n";
 const entityText=toJsonl(entityRows),lexemeText=toJsonl(lexemeRows);
 await writeFile(join(OUT,"entity-relations.jsonl"),entityText,{flag:"wx",mode:0o600});
 await writeFile(join(OUT,"lexemes.jsonl"),lexemeText,{flag:"wx",mode:0o600});
 const manifest={dataset:"Wikidata structured data and Lexeme namespace",endpoint:ENDPOINT,queryLanguageCodes:LANGS,properties:PROPS,acquiredAt:new Date().toISOString(),rightsBasis:"CC0-1.0",rightsEvidence:"Wikidata official licensing policy: structured data in main, Property, Lexeme and EntitySchema namespaces is public domain under CC0.",attribution:"Wikidata / Wikimedia contributors; preserve entity URIs and query snapshot timestamp.",entityRelationRows:entityRows.length,lexemeRows:lexemeRows.length,coverage,sha256:{entityRelations:createHash("sha256").update(entityText).digest("hex"),lexemes:createHash("sha256").update(lexemeText).digest("hex")},limitations:["Structured entity relations are not contextual sentence-level semantic annotations.","Lexeme availability is uneven; zero retrieved rows does not mean a language has no lexemes.","ISO base language codes do not establish coverage of all 97 exact regional BCP-47 tags.","This snapshot does not provide human-annotated discourse context, evidence-grounded QA or natural-language continuations.","Do not convert triples into fabricated sentences; preserve structured records until a faithful adapter and task-specific evaluation exist."]};
 await writeFile(join(OUT,"WIKIDATA-CC0-MANIFEST.json"),JSON.stringify(manifest,null,2)+"\n",{flag:"wx",mode:0o600});
 process.stdout.write(JSON.stringify({status:"ACQUIRED_CC0_STRUCTURED_SNAPSHOT",outputDirectory:OUT,entityRelationRows:entityRows.length,lexemeRows:lexemeRows.length,coverage,trainingReadiness:"SOURCE_DATA_ONLY_NOT_NINE_TASK_TRAINING"},null,2)+"\n");
}
main().catch(e=>{process.stderr.write("WIKIDATA ACQUISITION FAILED: "+(e?.stack??String(e))+"\n");process.exitCode=1;});
