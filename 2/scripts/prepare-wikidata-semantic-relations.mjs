#!/usr/bin/env node
/**
 * Convert Wikidata CC0 RDF statements into structured semantic-relation examples.
 * The representation remains structured JSON; it does not invent prose or
 * claim contextual natural-language semantics.
 */
import {createHash} from "node:crypto";
import {lstat,mkdir,readFile,writeFile} from "node:fs/promises";
import {resolve,join} from "node:path";
import {loadArea2SourceCorpusTargetCatalog} from "./source-corpus-target-catalog.mjs";
const sha=s=>createHash("sha256").update(s,"utf8").digest("hex");
const splitFor=id=>{const n=parseInt(sha("DATA30-WIKIDATA-SPLIT-v1:"+id).slice(0,8),16)%100;return n<90?"train":n<95?"dev":"test";};
async function main(){
 const input=resolve(process.argv[2]??"2/.private-training-corpus/sources/wikidata-structured/entity-relations.jsonl");
 const output=resolve(process.argv[3]??"2/.private-training-corpus/sources/wikidata-structured/semantic-relations");
 const info=await lstat(input);if(info.isSymbolicLink()||!info.isFile())throw new Error("Expected a regular entity-relations.jsonl file.");
 const catalog=await loadArea2SourceCorpusTargetCatalog(),allowed=new Set(catalog.languages.map(x=>x.baseLanguage));
 const raw=await readFile(input,"utf8"),groups={train:[],dev:[],test:[]},seen=new Set(),coverage={};
 for(const [index,line] of raw.split(/\r?\n/u).entries()){
  if(!line.trim())continue;
  let row;try{row=JSON.parse(line);}catch{throw new Error("Invalid JSONL line "+(index+1));}
  const tag=row.languageCode;
  if(!allowed.has(tag)||!row.entityId||!row.propertyId||!row.valueId||!row.label||!row.valueLabel)continue;
  const documentId=[row.entityId,row.propertyId,row.valueId,tag].join(":");
  if(seen.has(documentId))continue;seen.add(documentId);
  const split=splitFor(row.entityId);
  const inputText=JSON.stringify({entity_label:row.label,entity_description:row.description??null,relation_property:row.propertyId},null,0);
  const targetText=JSON.stringify({related_entity_label:row.valueLabel,related_entity_id:row.valueId},null,0);
  const sourceRecord={entityUri:row.entityUri,propertyUri:row.propertyUri,valueUri:row.valueUri,languageCode:tag};
  groups[split].push({task:"semantics",sourceLanguageTag:tag,targetLanguageTag:tag,inputText,targetText,provenance:{rightsBasis:"CC0-1.0",rightsEvidence:"Wikidata official licensing policy places structured data in the main namespace under CC0-1.0.",sourceUrl:"https://www.wikidata.org/wiki/Wikidata:Licensing",sourceId:"Wikidata-CC0-structured-relations",documentId,sha256:sha(JSON.stringify(sourceRecord)),split},supervision:{kind:"semantic-relation",reviewStatus:"source-annotated",definition:"Predict the object label and identifier from a source-provided RDF subject label, optional description and property identifier.",annotationSource:"Wikidata structured RDF statement; properties P31, P279, P361, P17 or P131."}});
  coverage[tag]??={train:0,dev:0,test:0};coverage[tag][split]++;
 }
 await mkdir(output,{recursive:true,mode:0o700});
 const counts={};
 for(const split of ["train","dev","test"]){const path=join(output,split+".jsonl"),body=groups[split].map(x=>JSON.stringify(x)).join("\n")+(groups[split].length?"\n":"");await writeFile(path,body,{mode:0o600});counts[split]=groups[split].length;}
 const manifest={dataset:"Wikidata CC0 structured relation examples",sourceFile:input,sourceFileSha256:sha(raw),rights:"CC0-1.0",task:"semantics",representation:"structured JSON relations, not fabricated natural-language sentences",splitPolicy:"deterministic 90/5/5 by subject entity ID to prevent entity leakage",counts,coverage,limitations:["This is structured relational semantics supervision only; it does not prove contextual word/sentence meaning.","Only base language labels with both subject and object labels are included.","This does not cover all 97 regional tags.","Source-provided RDF statements are source-annotated, not independently human-reviewed."]};
 await writeFile(join(output,"MANIFEST.json"),JSON.stringify(manifest,null,2)+"\n",{mode:0o600});
 process.stdout.write(JSON.stringify({status:"PREPARED_STRUCTURED_SEMANTIC_RELATIONS",output,counts,languageTags:Object.keys(coverage).length,reviewStatus:"source-annotated",scope:"structured-relations-only"},null,2)+"\n");
}
main().catch(e=>{process.stderr.write("WIKIDATA SEMANTIC PREPARATION FAILED: "+(e?.stack??String(e))+"\n");process.exitCode=1;});
