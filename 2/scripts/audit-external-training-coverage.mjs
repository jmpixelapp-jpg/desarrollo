#!/usr/bin/env node
/**
 * Resume recibos de corpus externo aprobado y mide brechas frente a 30/97.
 * No lee ni conserva texto fuente, identificadores de frases o hashes exportados.
 */
import { lstat, mkdir, readFile, writeFile } from "node:fs/promises";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { loadArea2SourceCorpusTargetCatalog } from "./source-corpus-target-catalog.mjs";

const HERE=dirname(fileURLToPath(import.meta.url));
export const DEFAULT_EXTERNAL_REGISTRY=resolve(HERE,"../data/external-training-sources/registry.json");
export const DEFAULT_EXTERNAL_COVERAGE_REPORT=resolve(HERE,"../reports/external-training-coverage-readiness.json");

function fail(message){throw new Error("Auditor de cobertura externa: "+message);}
function isPlainRecord(value){return typeof value==="object"&&value!==null&&!Array.isArray(value);}
function uniqueKnown(values,known,label){
 if(!Array.isArray(values)||values.some(value=>typeof value!=="string"||!known.has(value))||
    new Set(values).size!==values.length)fail(label+" contiene códigos desconocidos o duplicados.");
 return [...values].sort();
}
async function readRegistry(path){
 const info=await lstat(path);
 if(info.isSymbolicLink()||!info.isFile()||info.size<=0||info.size>2*1024*1024)fail("el registro externo debe ser un archivo regular de hasta 2 MiB.");
 const bytes=await readFile(path);
 let content;
 try{content=new TextDecoder("utf-8",{fatal:true}).decode(bytes);}catch{fail("el registro externo no es UTF-8 válido.");}
 if(content.startsWith("\uFEFF"))fail("el registro externo no admite BOM.");
 let value;
 try{value=JSON.parse(content);}catch{fail("el registro externo no contiene JSON válido.");}
 if(!isPlainRecord(value)||value.schemaVersion!=="1.0.0"||
    value.registryId!=="AREA2-EXTERNAL-TRAINING-SOURCES"||
    value.purpose!=="training-only-not-product-corpus"||
    !Array.isArray(value.sources))fail("el registro externo no cumple el esquema esperado.");
 return value;
}
function partitionLanguageCoverage(receipt,expectedLanguages,label){
 const expected=new Set(expectedLanguages);
 const trained=uniqueKnown(receipt.trainedBaseLanguages??[],expected,label+" trainedBaseLanguages");
 const low=uniqueKnown(receipt.lowVolumeBaseLanguages??[],expected,label+" lowVolumeBaseLanguages");
 const absent=uniqueKnown(receipt.absentBaseLanguages??[],expected,label+" absentBaseLanguages");
 const all=[...trained,...low,...absent];
 if(new Set(all).size!==all.length)fail(label+" contiene idiomas en más de una categoría.");
 if(all.length!==expectedLanguages.length||expectedLanguages.some(language=>!all.includes(language))) {
  fail(label+" no particiona exactamente los 30 idiomas base.");
 }
 if(receipt.acceptedLanguageCount!==trained.length+low.length)fail(label+" acceptedLanguageCount no coincide con los idiomas con frases.");
 return {trained,lowVolume:low,absent};
}
function verifyTatoeba(source,expectedLanguages){
 if(source.license!=="CC0-1.0"||!Array.isArray(source.fields)||
    source.fields.join("|")!=="sentence id|ISO 639-3 language code|sentence text|last modified date"||
    !Array.isArray(source.restrictions)||!source.restrictions.some(value=>String(value).includes("CC0-only"))) {
  fail("la definición Tatoeba debe limitarse al export sentences_CC0 y su procedencia.");
 }
 const receipt=source.lastImport;
 if(!isPlainRecord(receipt)||!Number.isSafeInteger(receipt.acceptedDocuments)||receipt.acceptedDocuments<1||
    !Number.isSafeInteger(receipt.acceptedLanguageCount)||receipt.acceptedLanguageCount<1||
    !/^[a-f0-9]{64}$/u.test(receipt.exportSha256??"")||
    !Number.isSafeInteger(receipt.workflowRunId)||receipt.workflowRunId<1||
    receipt.data30InventoryEffect!=="none")fail("el recibo Tatoeba carece de evidencia de importación verificable.");
 const coverage=partitionLanguageCoverage(receipt,expectedLanguages,"Tatoeba CC0");
 return {
  datasetId:source.datasetId,datasetVersion:receipt.datasetVersion,
  license:source.license,acceptedDocuments:receipt.acceptedDocuments,
  representedLanguages:receipt.acceptedLanguageCount,
  representedLanguageCoveragePercent:Number((receipt.acceptedLanguageCount*100/expectedLanguages.length).toFixed(1)),
  trainedBaseLanguages:coverage.trained,trainedLanguageCount:coverage.trained.length,
  lowVolumeBaseLanguages:coverage.lowVolume,lowVolumeLanguageCount:coverage.lowVolume.length,
  absentBaseLanguages:coverage.absent,absentLanguageCount:coverage.absent.length,
  importWorkflowRunId:receipt.workflowRunId,
  trainingStatus:"provisional-only",
  data30InventoryEffect:"none",
  productCorpusEffect:"none"
 };
}
function verifyCommonVoice(source,expectedLanguages,targetTags){
 if(source.license!=="CC0-1.0"||source.verifiedRelease!=="v27.0"||
    !Array.isArray(source.importFields)||source.importFields.join("|")!=="sentence"||
    !Array.isArray(source.excludedFields)||
    !["client_id","path","age","gender","accents","audio"].every(value=>source.excludedFields.includes(value))||
    !String(source.restriction??"").toLowerCase().includes("never attempt to identify speakers")) {
  fail("Common Voice debe quedar limitado a texto CC0 y excluir identificadores/audio/demografía.");
 }
 const receipt=source.lastImport;
 if(!receipt){
  return {
   datasetId:source.datasetId,verifiedRelease:source.verifiedRelease,license:source.license,
   importStatus:"awaiting-local-data-collective-download",
   acceptedDocuments:0,representedLanguages:0,representedLanguageCount:0,
   missingBaseLanguages:expectedLanguages,missingLanguageCount:expectedLanguages.length,
   representedTargetTags:[],representedTagCount:0,
   missingTargetTags:targetTags,missingTagCount:targetTags.length,
   nextAction:"Download only the required locale archives from Mozilla Data Collective, extract validated.tsv, then run npm run prepare:common-voice-30 -- --dataset-version v27.0 --input-dir PATH",
   data30InventoryEffect:"none",productCorpusEffect:"none"
  };
 }
 if(!isPlainRecord(receipt)||!Number.isSafeInteger(receipt.acceptedDocuments)||receipt.acceptedDocuments<0) {
  fail("el recibo Common Voice no es válido.");
 }
 const representedLanguages=uniqueKnown(receipt.presentLanguages??[],new Set(expectedLanguages),"Common Voice presentLanguages");
 const missingLanguages=uniqueKnown(receipt.missingLanguages??[],new Set(expectedLanguages),"Common Voice missingLanguages");
 const representedTags=uniqueKnown(receipt.presentTargetTags??[],new Set(targetTags),"Common Voice presentTargetTags");
 const missingTags=uniqueKnown(receipt.missingTargetTags??[],new Set(targetTags),"Common Voice missingTargetTags");
 if(new Set([...representedLanguages,...missingLanguages]).size!==expectedLanguages.length||
    expectedLanguages.some(value=>!representedLanguages.includes(value)&&!missingLanguages.includes(value))||
    new Set([...representedTags,...missingTags]).size!==targetTags.length||
    targetTags.some(value=>!representedTags.includes(value)&&!missingTags.includes(value))) {
  fail("la cobertura Common Voice no particiona exactamente los idiomas/tags del catálogo.");
 }
 return {
  datasetId:source.datasetId,verifiedRelease:source.verifiedRelease,license:source.license,
  importStatus:"imported",
  acceptedDocuments:receipt.acceptedDocuments,
  representedLanguages:representedLanguages,representedLanguageCount:representedLanguages.length,
  missingBaseLanguages:missingLanguages,missingLanguageCount:missingLanguages.length,
  representedTargetTags:representedTags,representedTagCount:representedTags.length,
  missingTargetTags:missingTags,missingTagCount:missingTags.length,
  data30InventoryEffect:"none",productCorpusEffect:"none"
 };
}

export async function auditExternalTrainingCoverage({
 registryPath=DEFAULT_EXTERNAL_REGISTRY,
 reportPath=DEFAULT_EXTERNAL_COVERAGE_REPORT,
 writeReport=false,
 catalog=null
}={}){
 const targetCatalog=catalog??await loadArea2SourceCorpusTargetCatalog();
 const expectedLanguages=[...targetCatalog.packages.keys()].sort();
 const targetTags=targetCatalog.targets.map(item=>item.languageTag).sort();
 if(expectedLanguages.length!==30||targetTags.length!==97)fail("el catálogo debe ser 30/97.");
 const registry=await readRegistry(resolve(registryPath));
 const byId=new Map(registry.sources.map(source=>[source.datasetId,source]));
 if(byId.size!==registry.sources.length)fail("el registro contiene datasetId duplicados.");
 const tatoeba=byId.get("tatoeba-cc0"),commonVoice=byId.get("mozilla-common-voice");
 if(!tatoeba||!commonVoice)fail("faltan las fuentes aprobadas Tatoeba CC0 o Mozilla Common Voice.");
 const tatoebaCoverage=verifyTatoeba(tatoeba,expectedLanguages);
 const commonVoiceCoverage=verifyCommonVoice(commonVoice,expectedLanguages,targetTags);
 const externalReceiptDocuments=tatoebaCoverage.acceptedDocuments+commonVoiceCoverage.acceptedDocuments;
 const commonVoiceComplete=commonVoiceCoverage.importStatus==="imported"&&
  commonVoiceCoverage.missingLanguageCount===0&&commonVoiceCoverage.missingTagCount===0;
 const all30LanguageExternalCoverage=commonVoiceComplete||tatoebaCoverage.representedLanguages===expectedLanguages.length;
 const sourcesNeedingCoverage=[
  ...(tatoebaCoverage.representedLanguages<expectedLanguages.length?[tatoebaCoverage.datasetId]:[]),
  ...(!commonVoiceComplete?[commonVoiceCoverage.datasetId]:[])
 ];
 const report={
  schemaVersion:"1.0.0",
  reportId:"AREA2-EXTERNAL-TRAINING-COVERAGE-READINESS",
  generatedAt:new Date().toISOString(),
  target:{baseLanguageCount:expectedLanguages.length,targetVariantCount:targetTags.length},
  sources:[tatoebaCoverage,commonVoiceCoverage],
  summary:{
   approvedExternalSources:2,
   importedSources:[tatoebaCoverage.datasetId,...(commonVoiceCoverage.importStatus==="imported"?[commonVoiceCoverage.datasetId]:[])],
   awaitingSources:commonVoiceCoverage.importStatus==="imported"?[]:[commonVoiceCoverage.datasetId],
   sourcesNeedingCoverage,
   reportedExternalSentenceDocuments:externalReceiptDocuments,
   all30LanguageExternalCoverage,
   readinessStatus:all30LanguageExternalCoverage?"complete":"incomplete"
  },
  policy:{
   externalSourcesTrainingOnly:true,
   externalTextMergedIntoOriginalWrittenCorpus:false,
   externalTextEnabledForProductRuntime:false,
   speakerIdentifiersIncluded:false,
   audioIncluded:false,
   demographicMetadataIncluded:false
  },
  privacy:{
   sourceTextIncluded:false,sourceRecordIdsIncluded:false,sourceHashesIncluded:false,
   speakerIdentifiersIncluded:false,demographicMetadataIncluded:false
  },
  gateEffect:"none",
  interpretation:"not-started"
 };
 if(writeReport){
  await mkdir(dirname(resolve(reportPath)),{recursive:true});
  await writeFile(resolve(reportPath),JSON.stringify(report,null,2)+"\n",{flag:"w"});
 }
 return report;
}

function parseArguments(argv){
 const options={writeReport:true,reportPath:DEFAULT_EXTERNAL_COVERAGE_REPORT};
 for(let index=0;index<argv.length;index+=1){
  const token=argv[index];
  if(token==="--no-report")options.writeReport=false;
  else if(token==="--output"){
   const value=argv[index+1];
   if(!value||value.startsWith("--"))throw new Error("Falta el valor para --output.");
   options.reportPath=resolve(value);index+=1;
  }else if(token==="--help")options.help=true;
  else throw new Error("Opción no admitida: "+token);
 }
 return options;
}
export async function runExternalTrainingCoverageCli(argv=process.argv.slice(2),io=process){
 const options=parseArguments(argv);
 if(options.help){
  io.stdout.write("Auditor de cobertura externa — Área 2\nUso: node scripts/audit-external-training-coverage.mjs [--output PATH] [--no-report]\n");
  return 0;
 }
 const report=await auditExternalTrainingCoverage(options);
 io.stdout.write(JSON.stringify(report,null,2)+"\n");
 return report.summary.all30LanguageExternalCoverage?0:2;
}
const invokedPath=process.argv[1]?resolve(process.argv[1]):"";
if(invokedPath===fileURLToPath(import.meta.url)){
 runExternalTrainingCoverageCli().then(code=>{process.exitCode=code;}).catch(error=>{
  process.stderr.write(JSON.stringify({error:error instanceof Error?error.message:"Error de cobertura externa desconocido."})+"\n");
  process.exitCode=2;
 });
}
