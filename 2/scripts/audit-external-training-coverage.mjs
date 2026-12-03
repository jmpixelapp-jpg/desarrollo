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
export const DEFAULT_TATOEBA_LANGUAGE_DISTRIBUTION_REPORT=resolve(HERE,"../reports/tatoeba-cc0-language-distribution-2026-12-03.json");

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
async function readTatoebaLanguageDistribution(path){
 const info=await lstat(path);
 if(info.isSymbolicLink()||!info.isFile()||info.size<=0||info.size>256*1024)
  fail("el recibo agregado de distribución Tatoeba debe ser un archivo regular de hasta 256 KiB.");
 const bytes=await readFile(path);
 let content;
 try{content=new TextDecoder("utf-8",{fatal:true}).decode(bytes);}catch{fail("el recibo de distribución Tatoeba no es UTF-8 válido.");}
 if(content.startsWith("\uFEFF"))fail("el recibo de distribución Tatoeba no admite BOM.");
 let report;
 try{report=JSON.parse(content);}catch{fail("el recibo de distribución Tatoeba no contiene JSON válido.");}
 if(!isPlainRecord(report)||report.schemaVersion!=="1.0.0"||
    report.reportId!=="AREA2-TATOEBA-CC0-LANGUAGE-DISTRIBUTION"||
    report.datasetId!=="tatoeba-cc0"||report.datasetVersion!=="2026-12-03"||
    !Number.isSafeInteger(report.workflowRunId)||report.workflowRunId<1||report.sourceExport!=="sentences_CC0.csv"||
    report.license!=="CC0-1.0"||!isPlainRecord(report.acceptedSentencesByBaseLanguage)||
    !isPlainRecord(report.holdoutEvaluation)||report.holdoutEvaluation.status!=="evaluated-provisional"||
    report.provenance?.externalCorpusMergedIntoDATA30!==false||
    report.provenance?.productRuntimeEnabled!==false||
    report.privacy?.sourceTextIncluded!==false||
    report.privacy?.sourceSentenceIdsIncluded!==false||
    report.privacy?.sourceSha256Included!==false)
  fail("el recibo agregado Tatoeba no cumple el esquema CC0/provisional esperado.");
 return report;
}
function verifyTatoebaDistribution(report,receipt,source,coverage,expectedLanguages){
 const counts=report.acceptedSentencesByBaseLanguage;
 const keys=Object.keys(counts).sort();
 if(report.datasetVersion!==receipt.datasetVersion||
    report.workflowRunId!==receipt.workflowRunId||
    report.license!==source.license)
  fail("el recibo de distribución Tatoeba no coincide con versión, workflow y licencia del registro.");
 const allowed=new Set(expectedLanguages);
 if(keys.some(language=>!allowed.has(language))||
    keys.length!==receipt.acceptedLanguageCount||
    Object.values(counts).some(value=>!Number.isSafeInteger(value)||value<=0)||
    Object.values(counts).reduce((sum,value)=>sum+value,0)!==receipt.acceptedDocuments||
    report.acceptedDocuments!==receipt.acceptedDocuments||
    report.rejectedDocuments!==475361||
    report.duplicateTexts!==0||
    report.languageCount!==receipt.acceptedLanguageCount||
    report.sourceBytes!==41873338)
  fail("los recuentos Tatoeba por idioma no coinciden con el recibo de importación.");
 const trained=[...report.trainedBaseLanguages].sort();
 const low=[...report.lowVolumeBaseLanguages].sort();
 const absent=[...report.absentBaseLanguages].sort();
 if(JSON.stringify(trained)!==JSON.stringify(coverage.trained)||
    JSON.stringify(low)!==JSON.stringify(coverage.lowVolume)||
    JSON.stringify(absent)!==JSON.stringify(coverage.absent)||
    keys.length!==trained.length+low.length||
    expectedLanguages.filter(language=>!Object.hasOwn(counts,language)).sort().join("|")!==absent.join("|"))
  fail("las categorías por volumen Tatoeba no coinciden con los idiomas que tienen frases.");
 const holdout=report.holdoutEvaluation;
 const overall=holdout.overall;
 if(holdout.partition!=="deterministic-10-percent-holdout"||
    holdout.comparisonLanguageCount!==trained.length||
    !Number.isSafeInteger(holdout.eligibleHoldoutDocuments)||
    !Number.isSafeInteger(overall.evaluatedDocuments)||
    !Number.isSafeInteger(overall.correctTop1)||
    !Number.isFinite(overall.top1Accuracy)||overall.top1Accuracy<0||overall.top1Accuracy>1||
    !Number.isFinite(overall.macroAverageTop1Accuracy)||overall.macroAverageTop1Accuracy<0||
    overall.macroAverageTop1Accuracy>1||
    !isPlainRecord(holdout.byLanguage))
  fail("la evaluación holdout de Tatoeba no cumple el esquema provisional esperado.");
 const evaluated=[];
 for(const language of trained){
  const item=holdout.byLanguage[language];
  if(!isPlainRecord(item)||item.status!=="evaluated-provisional"||
     !Number.isSafeInteger(item.holdoutDocuments)||!Number.isSafeInteger(item.scoredDocuments)||
     item.scoredDocuments<1||!Number.isSafeInteger(item.correctTop1)||
     item.correctTop1<0||item.correctTop1>item.scoredDocuments||
     !Number.isFinite(item.top1Accuracy)||item.top1Accuracy<0||item.top1Accuracy>1)
   fail("falta la evaluación holdout válida para "+language+".");
  evaluated.push(item);
 }
 const scored=evaluated.reduce((sum,item)=>sum+item.scoredDocuments,0);
 const correct=evaluated.reduce((sum,item)=>sum+item.correctTop1,0);
 if(scored!==overall.evaluatedDocuments||correct!==overall.correctTop1||
    Number((correct/scored).toFixed(6))!==overall.top1Accuracy)
  fail("las métricas holdout por idioma no suman al resultado global.");
 const volumeStatus=Object.fromEntries(expectedLanguages.map(language=>[
  language,coverage.trained.includes(language)?"trained-provisional":
   coverage.lowVolume.includes(language)?"low-volume":"absent"
 ]));
 return {
  sentencesByBaseLanguage:Object.fromEntries(expectedLanguages.map(language=>[language,counts[language]??0])),
  volumeStatusByBaseLanguage:volumeStatus,
  trainingEligibilityRule:"trainDocuments >= 10 && trainCodePoints >= 10000",
  acceptedLanguageCount:keys.length,
  trainedLanguageCount:trained.length,
  lowVolumeLanguageCount:low.length,
  absentLanguageCount:absent.length,
  rejectedDocuments:report.rejectedDocuments,
  duplicateTexts:report.duplicateTexts,
  sourceBytes:report.sourceBytes,
  modelEvaluation:{
   modelType:"character-ngram-frequency-profile",
   status:"evaluated-provisional",
   partition:holdout.partition,
   comparisonLanguageCount:holdout.comparisonLanguageCount,
   eligibleHoldoutDocuments:holdout.eligibleHoldoutDocuments,
   overall:{
    evaluatedDocuments:overall.evaluatedDocuments,
    correctTop1:overall.correctTop1,
    top1Accuracy:overall.top1Accuracy,
    macroAverageTop1Accuracy:overall.macroAverageTop1Accuracy,
    meanScoreMargin:overall.meanScoreMargin,
    meanMatchedNgramRatio:overall.meanMatchedNgramRatio
   },
   byLanguage:Object.fromEntries(trained.map(language=>[language,{
    scoredDocuments:holdout.byLanguage[language].scoredDocuments,
    correctTop1:holdout.byLanguage[language].correctTop1,
    top1Accuracy:holdout.byLanguage[language].top1Accuracy
   }]))
  },
  sourceReportId:report.reportId,
  sourceWorkflowRunId:report.workflowRunId,
  provisionalOnly:true
 };
}

function verifyTatoeba(source,expectedLanguages,distributionReport){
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
 const distribution=verifyTatoebaDistribution(distributionReport,receipt,source,coverage,expectedLanguages);
 return {
  datasetId:source.datasetId,datasetVersion:receipt.datasetVersion,
  license:source.license,acceptedDocuments:receipt.acceptedDocuments,
  representedLanguages:receipt.acceptedLanguageCount,
  representedLanguageCoveragePercent:Number((receipt.acceptedLanguageCount*100/expectedLanguages.length).toFixed(1)),
  trainedBaseLanguages:coverage.trained,trainedLanguageCount:coverage.trained.length,
  lowVolumeBaseLanguages:coverage.lowVolume,lowVolumeLanguageCount:coverage.lowVolume.length,
  absentBaseLanguages:coverage.absent,absentLanguageCount:coverage.absent.length,
  importWorkflowRunId:receipt.workflowRunId,
  ...distribution,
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
   nextAction:"Download only the required locale archives from Mozilla Data Collective, extract validated_sentences.tsv, then run npm run prepare:common-voice-30 -- --dataset-version v27.0 --input-dir PATH",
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
 tatoebaDistributionReportPath=DEFAULT_TATOEBA_LANGUAGE_DISTRIBUTION_REPORT,
 reportPath=DEFAULT_EXTERNAL_COVERAGE_REPORT,
 writeReport=false,
 catalog=null
}={}){
 const targetCatalog=catalog??await loadArea2SourceCorpusTargetCatalog();
 const expectedLanguages=[...targetCatalog.packages.keys()].sort();
 const targetTags=targetCatalog.targets.map(item=>item.languageTag).sort();
 if(expectedLanguages.length!==30||targetTags.length!==97)fail("el catálogo debe ser 30/97.");
 const registry=await readRegistry(resolve(registryPath));
 const tatoebaDistributionReport=await readTatoebaLanguageDistribution(resolve(tatoebaDistributionReportPath));
 const byId=new Map(registry.sources.map(source=>[source.datasetId,source]));
 if(byId.size!==registry.sources.length)fail("el registro contiene datasetId duplicados.");
 const tatoeba=byId.get("tatoeba-cc0"),commonVoice=byId.get("mozilla-common-voice");
 if(!tatoeba||!commonVoice)fail("faltan las fuentes aprobadas Tatoeba CC0 o Mozilla Common Voice.");
 const tatoebaCoverage=verifyTatoeba(tatoeba,expectedLanguages,tatoebaDistributionReport);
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
