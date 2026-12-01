#!/usr/bin/env node
/**
 * Crea muestras originales de puntuación en escritura china tradicional.
 * Se mantiene fuera de los paquetes activos y no afirma diferencias entre
 * Taiwán/Hong Kong ni convenciones editoriales normativas.
 */
import { createHash } from "node:crypto";
import { mkdir, readFile, rm, writeFile } from "node:fs/promises";
import { dirname, resolve } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { validateLanguagePunctuationJsonl } from "../dist/language-punctuation-jsonl.js";

const areaRoot=resolve(dirname(fileURLToPath(import.meta.url)),"..");
const dataRoot=resolve(areaRoot,"data/own-language-packs");
const outputRoot=resolve(dataRoot,"drafts/punctuation-traditional-chinese-v0.1.0");
const TARGET_VARIANTS=["zh-Hant","zh-Hant-TW","zh-Hant-HK","zh-TW","zh-HK"];
const SAMPLE_TYPES=["statement","question","quotation","dialogue","number-date","ellipsis"];
const ORIGINAL_SAMPLES=[
 {sampleType:"statement",text:"雨停了，遠處的鐘聲才響起。",noteEs:"Muestra original en escritura tradicional con coma y cierre de enunciado; no establece una norma regional."},
 {sampleType:"question",text:"你把鑰匙放在窗邊了嗎？",noteEs:"Muestra original en escritura tradicional con interrogación de cierre; revisión local pendiente."},
 {sampleType:"quotation",text:"怡安寫道：「東側的門已經打開。」",noteEs:"Muestra original en escritura tradicional con comillas angulares chinas; no fija una convención editorial."},
 {sampleType:"dialogue",text:"「留在窗邊，」湯姆說，「注意那條路。」",noteEs:"Muestra original en escritura tradicional con intervención dialogada; uso tipográfico pendiente."},
 {sampleType:"number-date",text:"登記簿記錄了 1,248.50 件物品，日期是 2026-12-01。",noteEs:"Muestra original en escritura tradicional con cifra decimal y fecha; formato regional pendiente."},
 {sampleType:"ellipsis",text:"「我以為那道光正在移動……」她停了下來。",noteEs:"Muestra original en escritura tradicional con puntos suspensivos; valor pragmático pendiente de revisión."}
];
function sha256(bytes){return createHash("sha256").update(bytes).digest("hex");}
function buildRows(){
 return TARGET_VARIANTS.flatMap(variantTag=>ORIGINAL_SAMPLES.map((sample,index)=>{
  const codePoints=Array.from(sample.text,ch=>"U+"+ch.codePointAt(0).toString(16).toUpperCase().padStart(4,"0"));
  return {
   schemaVersion:"1.0.0",sampleId:variantTag+"-punct-"+String(index+1).padStart(3,"0"),
   languageTag:"zh",variantTag,observedScripts:["Hani"],direction:"ltr",
   sampleType:sample.sampleType,text:sample.text,noteEs:sample.noteEs,
   codePointCount:codePoints.length,codePoints,
   authorship:"assistant-generated-original-sample",
   sourcePolicy:"no-third-party-dataset-used",
   reviewStatus:"pending-native-speaker-review",
   rightsReviewStatus:"pending-formal-human-confirmation"
  };
 }));
}
export function buildTraditionalChinesePunctuationDraft(){
 const rows=buildRows();
 const text=rows.map(row=>JSON.stringify(row)).join("\n")+"\n";
 const validationByVariant=TARGET_VARIANTS.map(variantTag=>{
  const subset=rows.filter(row=>row.variantTag===variantTag);
  const checked=validateLanguagePunctuationJsonl({
   text:subset.map(row=>JSON.stringify(row)).join("\n")+"\n",
   baseLanguage:"zh",targetVariantTags:[variantTag]
  });
  if(checked.status!=="valid"||checked.sampleCount!==6){
   throw new Error(variantTag+" no cumple el contrato: "+
    (checked.status==="rejected"?checked.error.code:"sample-count"));
  }
  return {variantTag,sampleCount:checked.sampleCount,sampleTypes:SAMPLE_TYPES,observedScripts:["Hani"],direction:"ltr"};
 });
 const bytes=Buffer.from(text,"utf8");
 const registry={
  schemaVersion:"1.0.0",registryId:"own-traditional-chinese-punctuation-v0.1.0",
  createdAt:"2026-12-01",status:"unregistered-draft",
  candidateFamily:"punctuation-typography",baseLanguage:"zh",
  sourcePolicy:"no-third-party-dataset-used",
  authorship:"assistant-generated-original-sample",
  reviewStatus:"pending-native-speaker-review",
  rightsReviewStatus:"pending-formal-human-confirmation",
  writingSystem:"Hant",observedScripts:["Hani"],direction:"ltr",
  variantCount:TARGET_VARIANTS.length,samplesPerVariant:6,totalSamples:rows.length,
  sampleTypes:SAMPLE_TYPES,
  regionalOrEditorialDifferenceClaimed:false,
  empiricalStatus:"not-empirical-corpus",
  packageIntegration:false,gData30Effect:"none",
  dataFile:"samples.jsonl",dataFileByteLength:bytes.byteLength,dataFileSha256:sha256(bytes),
  variants:validationByVariant,
  exclusionResolution:"This is an independent Hant sample set; it does not reuse the Hans/Simplified source."
 };
 return {text,rows,registry};
}
async function main(){
 const baseRegistry=JSON.parse(await readFile(resolve(dataRoot,"registry.json"),"utf8"));
 if(!baseRegistry.packages.some(entry=>entry.baseLanguage==="zh"))throw new Error("El idioma zh no está en el registro maestro.");
 const result=buildTraditionalChinesePunctuationDraft();
 await mkdir(outputRoot,{recursive:true});
 const created=[];
 try{
  const dataPath=resolve(outputRoot,"samples.jsonl");
  await writeFile(dataPath,result.text,{flag:"wx"});created.push(dataPath);
  const indexPath=resolve(outputRoot,"registry.json");
  await writeFile(indexPath,JSON.stringify(result.registry,null,2)+"\n",{flag:"wx"});created.push(indexPath);
 }catch(error){
  await Promise.all(created.map(path=>rm(path,{force:true})));
  throw error;
 }
 process.stdout.write(JSON.stringify({
  status:"unregistered-draft-created",variants:result.registry.variantCount,
  samples:result.registry.totalSamples,byteLength:result.registry.dataFileByteLength,
  sha256:result.registry.dataFileSha256
 },null,2)+"\n");
}
if(process.argv[1]&&import.meta.url===pathToFileURL(resolve(process.argv[1])).href){
 main().catch(error=>{
  process.stderr.write("Traditional Chinese punctuation draft failed: "+
   (error instanceof Error?error.message:String(error))+"\n");
  process.exitCode=1;
 });
}
