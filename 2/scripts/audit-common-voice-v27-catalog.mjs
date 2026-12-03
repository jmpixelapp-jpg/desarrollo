#!/usr/bin/env node
import { readFile, writeFile, mkdir } from "node:fs/promises";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { loadArea2SourceCorpusTargetCatalog } from "./source-corpus-target-catalog.mjs";

const HERE=dirname(fileURLToPath(import.meta.url));
const CATALOG_PATH=resolve(HERE,"../data/external-training-sources/common-voice-v27-locale-catalog.json");
const TARGET_PATH=resolve(HERE,"../data/source-corpus-intake/target-registry.json");
const REPORT_PATH=resolve(HERE,"../reports/common-voice-v27-locale-catalog-coverage.json");

export function auditCommonVoiceV27LocaleCatalog(catalog,targetCatalog){
 if(!catalog||catalog.release!=="v27.0"||!Array.isArray(catalog.availableLocales)||!Array.isArray(catalog.unverifiedProjectLanguages))
  throw new TypeError("Catálogo Common Voice v27 inválido.");
 if(!targetCatalog||!Array.isArray(targetCatalog.targets)||!(targetCatalog.packages instanceof Map))
  throw new TypeError("Catálogo de targets 30/97 inválido.");
 const requiredLanguages=[...targetCatalog.packages.keys()].sort();
 if(requiredLanguages.length!==30||targetCatalog.targets.length!==97)throw new Error("El catálogo objetivo debe contener 30 idiomas y 97 tags.");
 const localesSeen=new Set(),matchedBases=new Set(),verifiedBases=new Set(),verifiedTargetTags=new Set();
 const localeRows=catalog.availableLocales.map(item=>{
  if(item.license!=="CC0-1.0"||!["confirmed-in-official-index","confirmed-in-live-unfiltered-official-catalog"].includes(item.catalogEntryStatus)||
     typeof item.locale!=="string"||!item.locale.trim()||typeof item.baseLanguage!=="string"||
     !requiredLanguages.includes(item.baseLanguage))throw new Error("Entrada de catálogo oficial no válida.");
  if(item.catalogEntryStatus==="confirmed-in-live-unfiltered-official-catalog"){
    if(!/^[a-z0-9]{25}$/u.test(item.datasetId??"")||
       item.datasetUrl!=="https://mozilladatacollective.com/datasets/"+item.datasetId||
       item.catalogEntryUrl!==item.datasetUrl||
       !Number.isSafeInteger(item.catalogDiscoveryWorkflowRunId)||
       !/^Common Voice Scripted Speech 27\.0 - /u.test(item.datasetName??"")){
      throw new Error("La entrada live requiere ID de dataset, URL oficial exacta, release v27.0 y workflow de descubrimiento.");
    }
  }
  if(localesSeen.has(item.locale))throw new Error("Locale Common Voice duplicado: "+item.locale);
  localesSeen.add(item.locale);matchedBases.add(item.baseLanguage);
  if(item.locale.toLowerCase()===item.baseLanguage.toLowerCase())verifiedBases.add(item.baseLanguage);
  const exactTarget=targetCatalog.targets.find(target=>target.languageTag.toLowerCase()===item.locale.toLowerCase());
  if(exactTarget&&exactTarget.baseLanguage!==item.baseLanguage)throw new Error("Locale asociado a idioma base incorrecto: "+item.locale);
  if(exactTarget)verifiedTargetTags.add(exactTarget.languageTag);
  return {baseLanguage:item.baseLanguage,locale:item.locale,languageName:item.languageName,
   license:item.license,archiveDownloaded:item.archiveDownloaded===true,
   acceptedSentenceRows:Number.isSafeInteger(item.acceptedSentenceRows)?item.acceptedSentenceRows:null,
   exactTargetTag:exactTarget?.languageTag??null,
   ...(typeof item.datasetId==="string"?{datasetId:item.datasetId}:{}),
   ...(typeof item.datasetUrl==="string"?{datasetUrl:item.datasetUrl}:{}),
   ...(Number.isSafeInteger(item.catalogDiscoveryWorkflowRunId)?{catalogDiscoveryWorkflowRunId:item.catalogDiscoveryWorkflowRunId}:{})};
 });
 const unverified=catalog.unverifiedProjectLanguages.map(item=>{
  if(!requiredLanguages.includes(item.baseLanguage)||verifiedBases.has(item.baseLanguage))
   throw new Error("Idioma pendiente repetido o desconocido: "+item.baseLanguage);
  if(item.catalogEntryStatus!=="not-yet-confirmed-in-retrieved-official-index"||item.archiveDownloaded!==false)
   throw new Error("Un idioma no confirmado no debe presentarse como ausente ni descargado.");
  return item.baseLanguage;
 });
 const overlap=unverified.filter(language=>verifiedBases.has(language));
 if(overlap.length)throw new Error("Idioma con estado simultáneo verificado/no confirmado.");
 const missing=requiredLanguages.filter(language=>!verifiedBases.has(language));
 if(missing.length!==unverified.length||missing.some(language=>!unverified.includes(language)))
  throw new Error("Los estados del catálogo no cubren exactamente los 30 idiomas objetivo.");
 return {
  schemaVersion:"1.0.0",reportId:"AREA2-COMMON-VOICE-V27-CATALOG-COVERAGE",
  release:catalog.release,verifiedAt:catalog.verifiedAt,
  requiredBaseLanguageCount:30,confirmedCatalogBaseLanguages:verifiedBases.size,
  languagesWithAnyConfirmedLocale:matchedBases.size,
  baseLanguagesWithRegionalOnlyLocales:[...matchedBases].filter(language=>!verifiedBases.has(language)).sort(),
  notYetConfirmedBaseLanguages:unverified.length,confirmedLocales:localeRows.length,
  exactProjectTargetTagsWithLocale: [...verifiedTargetTags].sort(),
  exactTargetTagCount:verifiedTargetTags.size,
  catalogLanguages: [...verifiedBases].sort(),notYetConfirmedLanguages:unverified.sort(),
  localeRows:localeRows.sort((a,b)=>a.baseLanguage.localeCompare(b.baseLanguage)||a.locale.localeCompare(b.locale)),
  archivesDownloaded:localeRows.filter(item=>item.archiveDownloaded).length,
  acceptedSentenceRows:localeRows.reduce((sum,item)=>sum+(item.acceptedSentenceRows??0),0),
  trainingRecordCount:0,trainingProfilesBuilt:0,
  sourceEvidence:{officialCatalogUrl:catalog.officialCatalogUrl,officialDocumentationUrl:catalog.officialDatasetDocumentationUrl,
   archiveStructureUrl:catalog.officialArchiveStructureUrl,releaseAnnouncementUrl:catalog.releaseAnnouncementUrl},
  licensePolicy:catalog.licensePolicy,
  privacy:{sentenceTextPublished:false,participantMetadataImported:false,audioImported:false},
  status:"catalog-metadata-only-no-archives-downloaded",
  gateEffect:"none",data30InventoryEffect:"none",productCorpusEffect:"none"
 };
}

async function main(){
 const catalog=JSON.parse(await readFile(CATALOG_PATH,"utf8"));
 const targetCatalog=await loadArea2SourceCorpusTargetCatalog();
 const report=auditCommonVoiceV27LocaleCatalog(catalog,targetCatalog);
 await mkdir(dirname(REPORT_PATH),{recursive:true});
 await writeFile(REPORT_PATH,JSON.stringify(report,null,2)+"\n","utf8");
 process.stdout.write(JSON.stringify(report,null,2)+"\n");
}
if(process.argv[1]&&resolve(process.argv[1])===fileURLToPath(import.meta.url)){
 main().catch(error=>{process.stderr.write((error instanceof Error?error.message:String(error))+"\n");process.exitCode=2;});
}
