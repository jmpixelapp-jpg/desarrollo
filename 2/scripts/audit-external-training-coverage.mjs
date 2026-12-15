#!/usr/bin/env node
/**
 * Resume recibos de corpus externo aprobado y mide brechas frente a 30/97.
 * No lee ni conserva texto fuente, identificadores de frases o hashes exportados.
 */
import { createHash } from "node:crypto";
import { lstat, mkdir, readFile, readdir, realpath, writeFile } from "node:fs/promises";
import { dirname, isAbsolute, relative, resolve, sep } from "node:path";
import { fileURLToPath } from "node:url";
import { loadArea2SourceCorpusTargetCatalog } from "./source-corpus-target-catalog.mjs";

const HERE=dirname(fileURLToPath(import.meta.url));
export const DEFAULT_EXTERNAL_REGISTRY=resolve(HERE,"../data/external-training-sources/registry.json");
export const DEFAULT_EXTERNAL_COVERAGE_REPORT=resolve(HERE,"../reports/external-training-coverage-readiness.json");
export const DEFAULT_TATOEBA_LANGUAGE_DISTRIBUTION_REPORT=resolve(HERE,"../reports/tatoeba-cc0-language-distribution-2026-12-03.json");
export const DEFAULT_PRIVATE_TRAINING_ROOT=resolve(HERE,"../.private-training-corpus");
const MAX_WIKISOURCE_PRIVATE_FILE_BYTES=512*1024*1024;
const MAX_WIKISOURCE_RECORDS=100_000;
const ALLOWED_WIKISOURCE_WORK_LICENSES=new Set(["public-domain","cc0-1.0"]);
const ALLOWED_WIKISOURCE_TRANSCRIPTION_LICENSES=new Set([
 "cc0-1.0","cc-by-3.0","cc-by-4.0","cc-by-sa-3.0","cc-by-sa-4.0"
]);
const WIKISOURCE_EDITION_BASE_ALIASES=Object.freeze({nb:"no",nn:"no"});

function fail(message){throw new Error("Auditor de cobertura externa: "+message);}
function within(root,candidate){const path=relative(root,candidate);return path===""||(path!==".."&&!path.startsWith(".."+sep)&&!isAbsolute(path));}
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
async function readPrivateCommonCorpusPreparationReport(path,privateTrainingRoot){
 const rootPath=resolve(privateTrainingRoot);
 const rootInfo=await lstat(rootPath);
 if(rootInfo.isSymbolicLink()||!rootInfo.isDirectory())fail("la raíz privada de Common Corpus debe ser un directorio regular, no un enlace.");
 const root=await realpath(rootPath);
 const candidate=resolve(path);
 if(!within(rootPath,candidate))fail("el recibo Common Corpus debe permanecer bajo .private-training-corpus/.");
 const relativePath=relative(rootPath,candidate);
 let cursor=rootPath;
 for(const segment of relativePath.split(sep).filter(Boolean)){
  cursor=resolve(cursor,segment);
  const component=await lstat(cursor);
  if(component.isSymbolicLink())fail("la ruta privada de Common Corpus no admite enlaces simbólicos.");
 }
 const info=await lstat(candidate);
 if(info.isSymbolicLink()||!info.isFile()||info.size<=0||info.size>256*1024)
  fail("el recibo Common Corpus debe ser un archivo regular privado de hasta 256 KiB.");
 const actual=await realpath(candidate);
 if(!within(root,actual))fail("el recibo Common Corpus debe permanecer bajo .private-training-corpus/.");
 const bytes=await readFile(actual);
 let text;
 try{text=new TextDecoder("utf-8",{fatal:true}).decode(bytes);}catch{fail("el recibo Common Corpus no es UTF-8 válido.");}
 if(text.startsWith("\uFEFF"))fail("el recibo Common Corpus no admite BOM.");
 let report;
 try{report=JSON.parse(text);}catch{fail("el recibo Common Corpus no contiene JSON válido.");}
 if(!isPlainRecord(report)||report.datasetId!=="pleias-common-corpus"||
    typeof report.datasetVersion!=="string"||! /^[a-z0-9][a-z0-9._-]{0,100}$/iu.test(report.datasetVersion))
  fail("el recibo Common Corpus no identifica un dataset/version admitido.");
 return report;
}
function verifyCommonCorpusReport(report,source,targetCatalog){
 const expectedLanguages=[...targetCatalog.packages.keys()].sort();
 const targetTags=targetCatalog.targets.map(item=>item.languageTag).sort();
 const allowedLicenses=new Set(["public-domain","cc0-1.0","cc-by-4.0","odc-by-1.0"]);
 if(source.datasetUrl!=="https://huggingface.co/datasets/PleIAs/common_corpus"||
    source.status!=="approved-with-row-level-license-filter"||
    source.rightsStrategy!=="per-document-license-filter"||
    !Array.isArray(source.defaultAllowedLicenses)||
    [...source.defaultAllowedLicenses].sort().join("|")!=="cc0-1.0|public-domain"||
    !Array.isArray(source.optionalAttributionLicenses)||
    [...source.optionalAttributionLicenses].sort().join("|")!=="cc-by-4.0|odc-by-1.0"||
    !Array.isArray(source.requires)||
    !["document-license","original-source-url","language","source-record-id","creator-and-title-when-attribution-applies"].every(value=>source.requires.includes(value)))
  fail("Common Corpus debe conservar filtro de licencia por documento y metadatos de procedencia obligatorios.");
 const integerFields=["acceptedDocuments","rejectedDocuments","duplicateTexts","inputRecords","languageCount",
  "targetLanguageTagCount","representedTargetLanguageTagCount","explicitLanguageTagDocuments",
  "explicitRegionalVariantDocuments","baseLanguageFallbackDocuments","attributionRequiredDocuments"];
 for(const field of integerFields){
  if(!Number.isSafeInteger(report[field])||report[field]<0)fail("recibo Common Corpus: "+field+" debe ser entero no negativo.");
 }
 if(report.acceptedDocuments<1||report.inputRecords>100000||
    report.datasetUrl!=="https://huggingface.co/datasets/PleIAs/common_corpus"||
    report.inputRecords!==report.acceptedDocuments+report.rejectedDocuments+report.duplicateTexts||
    report.languageCount>expectedLanguages.length||
    report.targetLanguageTagCount!==targetTags.length||
    report.acceptedDocuments!==report.explicitLanguageTagDocuments+report.baseLanguageFallbackDocuments||
    report.explicitRegionalVariantDocuments>report.explicitLanguageTagDocuments)
  fail("los totales agregados Common Corpus no concilian o la preparación no contiene documentos aceptados.");
 if(report.trainingOnly!==true||report.audioIncluded!==false||
    report.speakerIdentifiersIncluded!==false||report.demographicMetadataIncluded!==false||
    report.sourceTextIncludedInReport!==false||report.gateEffect!=="none"||
    report.data30InventoryEffect!=="none"||report.productCorpusEffect!=="none")
  fail("el recibo Common Corpus no acredita separación, privacidad y uso exclusivo auxiliar.");
 if(!isPlainRecord(report.languages)||!isPlainRecord(report.languageTags)||!isPlainRecord(report.licenses))
  fail("el recibo Common Corpus requiere conteos por idioma, tag y licencia.");
 const languageKeys=Object.keys(report.languages).sort();
 const tagKeys=Object.keys(report.languageTags).sort();
 const licenseKeys=Object.keys(report.licenses).sort();
 const allowedLanguages=new Set(expectedLanguages),allowedTags=new Set(targetTags);
 if(languageKeys.some(value=>!allowedLanguages.has(value))||tagKeys.some(value=>!allowedTags.has(value))||
    licenseKeys.some(value=>!allowedLicenses.has(value)))
  fail("el recibo Common Corpus contiene un idioma, tag o licencia fuera de las listas autorizadas.");
 const languageTotal=Object.values(report.languages).reduce((sum,value)=>{
  if(!Number.isSafeInteger(value)||value<=0)fail("conteo por idioma Common Corpus inválido.");
  return sum+value;
 },0);
 const tagTotal=Object.values(report.languageTags).reduce((sum,value)=>{
  if(!Number.isSafeInteger(value)||value<=0)fail("conteo por tag Common Corpus inválido.");
  return sum+value;
 },0);
 const licenseTotal=Object.values(report.licenses).reduce((sum,value)=>{
  if(!Number.isSafeInteger(value)||value<=0)fail("conteo por licencia Common Corpus inválido.");
  return sum+value;
 },0);
 if(languageTotal!==report.acceptedDocuments||tagTotal!==report.acceptedDocuments||
    licenseTotal!==report.acceptedDocuments||languageKeys.length!==report.languageCount||
    tagKeys.length!==report.representedTargetLanguageTagCount)
  fail("los subtotales por idioma, tag y licencia no suman los documentos aceptados.");
 const baseForTag=new Map(targetCatalog.targets.map(item=>[item.languageTag,item.baseLanguage]));
 const languageTotalsFromTags={};
 for(const [tag,count] of Object.entries(report.languageTags)){
  const base=baseForTag.get(tag);
  languageTotalsFromTags[base]=(languageTotalsFromTags[base]??0)+count;
 }
 for(const language of expectedLanguages){
  if((report.languages[language]??0)!==(languageTotalsFromTags[language]??0))
   fail("los conteos Common Corpus por idioma y tag no concilian en "+language+".");
 }
 const expectedRegionalCount=targetCatalog.targets
  .filter(item=>item.languageTag!==item.baseLanguage)
  .reduce((sum,item)=>sum+(report.languageTags[item.languageTag]??0),0);
 if(expectedRegionalCount!==report.explicitRegionalVariantDocuments)
  fail("las variantes regionales Common Corpus deben tener tag exacto explícito.");
 const missingTags=targetTags.filter(tag=>!Object.hasOwn(report.languageTags,tag));
 const declaredMissing=uniqueKnown(report.missingTargetLanguageTags??[],allowedTags,"Common Corpus missingTargetLanguageTags");
 if(declaredMissing.join("|")!==missingTags.join("|"))
  fail("Common Corpus missingTargetLanguageTags no coincide con los tags no representados.");
 const requiredAttribution=(report.licenses["cc-by-4.0"]??0)+(report.licenses["odc-by-1.0"]??0);
 if(report.attributionRequiredDocuments!==requiredAttribution)
  fail("el recuento de atribución requerido no coincide con CC-BY/ODC-By.");
 return {
  datasetId:source.datasetId,datasetVersion:report.datasetVersion,
  licenseStrategy:"per-document-license-filter",importStatus:"imported",
  acceptedDocuments:report.acceptedDocuments,rejectedDocuments:report.rejectedDocuments,duplicateTexts:report.duplicateTexts,
  representedLanguages:languageKeys,representedLanguageCount:languageKeys.length,
  missingBaseLanguages:expectedLanguages.filter(value=>!languageKeys.includes(value)),
  missingLanguageCount:expectedLanguages.length-languageKeys.length,
  documentsByBaseLanguage:Object.fromEntries(expectedLanguages.map(value=>[value,report.languages[value]??0])),
  representedTargetTags:tagKeys,representedTagCount:tagKeys.length,missingTargetTags:missingTags,missingTagCount:missingTags.length,
  documentsByTargetTag:Object.fromEntries(targetTags.map(value=>[value,report.languageTags[value]??0])),
  licenses:Object.fromEntries(licenseKeys.map(value=>[value,report.licenses[value]])),
  attributionRequiredDocuments:report.attributionRequiredDocuments,
  explicitLanguageTagDocuments:report.explicitLanguageTagDocuments,
  explicitRegionalVariantDocuments:report.explicitRegionalVariantDocuments,
  baseLanguageFallbackDocuments:report.baseLanguageFallbackDocuments,
  reportPathIsPrivate:true,sourceTextIncluded:false,sourceRecordIdsIncluded:false,sourceHashesIncluded:false,
  data30InventoryEffect:"none",productCorpusEffect:"none",trainingStatus:"auxiliary-only"
 };
}
function verifyCommonCorpus(source,targetCatalog,report=null){
 const expectedLanguages=[...targetCatalog.packages.keys()].sort();
 const targetTags=targetCatalog.targets.map(item=>item.languageTag).sort();
 if(source.datasetUrl!=="https://huggingface.co/datasets/PleIAs/common_corpus"||
    source.use!=="long-form model training only"||
    source.rightsStrategy!=="per-document-license-filter"||
    !Array.isArray(source.defaultAllowedLicenses)||!Array.isArray(source.optionalAttributionLicenses))
  fail("la definición de PleIAs Common Corpus no conserva la política de licencias por documento.");
 if(!report){
  return {
   datasetId:source.datasetId,importStatus:"awaiting-private-preparation-report",
   acceptedDocuments:0,rejectedDocuments:0,duplicateTexts:0,
   representedLanguages:[],representedLanguageCount:0,missingBaseLanguages:expectedLanguages,missingLanguageCount:expectedLanguages.length,
   documentsByBaseLanguage:Object.fromEntries(expectedLanguages.map(value=>[value,0])),
   representedTargetTags:[],representedTagCount:0,missingTargetTags:targetTags,missingTagCount:targetTags.length,
   documentsByTargetTag:Object.fromEntries(targetTags.map(value=>[value,0])),
   licenses:{},attributionRequiredDocuments:0,explicitLanguageTagDocuments:0,explicitRegionalVariantDocuments:0,
   baseLanguageFallbackDocuments:0,
   nextAction:"Importar JSONL prefiltrado con --format common-corpus-jsonl; luego ejecutar el auditor con --common-corpus-report dentro de 2/.private-training-corpus/.",
   data30InventoryEffect:"none",productCorpusEffect:"none"
  };
 }
 return verifyCommonCorpusReport(report,source,targetCatalog);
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
export function summarizeCommonVoiceReleaseDiscovery(source, targetCatalog) {
 if (!source || source.verifiedRelease !== "v27.0" || !targetCatalog ||
     !Array.isArray(targetCatalog.targets) || !source.releaseDiscovery ||
     source.releaseDiscovery.release !== "v27.0" ||
     source.releaseDiscovery.verifiedAt !== "2026-12-03" ||
     !Array.isArray(source.releaseDiscovery.verifiedPublishedLocales)) {
  fail("la evidencia de publicación Common Voice v27 debe incluir un snapshot de catálogo verificable.");
 }
 const targetByTag = new Map(targetCatalog.targets.map(item => [item.languageTag, item.baseLanguage]));
 const seen = new Set();
 const entries = source.releaseDiscovery.verifiedPublishedLocales.map((item, index) => {
  if (!isPlainRecord(item) || typeof item.languageTag !== "string" ||
      !targetByTag.has(item.languageTag) || seen.has(item.languageTag) ||
      item.baseLanguage !== targetByTag.get(item.languageTag) ||
      item.release !== "v27.0" || item.license !== "CC0-1.0" ||
      item.imported !== false || item.verifiedAt !== "2026-12-03" ||
      typeof item.title !== "string" || !item.title.trim() ||
      typeof item.evidenceKind !== "string") {
   fail("la evidencia Common Voice v27 contiene una locale duplicada, ajena al catálogo o mal declarada (entrada " + index + ").");
  }
  seen.add(item.languageTag);
  let evidenceUrl;
  const urlText = item.evidenceKind === "dataset-detail" ? item.datasetUrl : item.catalogUrl;
  try { evidenceUrl = new URL(urlText); } catch { fail("la URL de evidencia Common Voice es inválida para " + item.languageTag + "."); }
  if (evidenceUrl.protocol !== "https:" || evidenceUrl.hostname !== "mozilladatacollective.com" ||
      evidenceUrl.username || evidenceUrl.password) {
   fail("la evidencia Common Voice debe proceder de Mozilla Data Collective.");
  }
  const pathParts = evidenceUrl.pathname.split("/").filter(Boolean);
  const sizeParts = typeof item.packageSize === "string" ? item.packageSize.split(" ") : [];
  const packageSizeValid = sizeParts.length === 2 && Number.isFinite(Number(sizeParts[0])) &&
      Number(sizeParts[0]) > 0 && ["KB", "MB", "GB"].includes(sizeParts[1]);
  if (item.evidenceKind === "dataset-detail") {
   if (pathParts.length !== 2 || pathParts[0] !== "datasets" ||
       !/^[A-Za-z0-9_-]+$/u.test(pathParts[1]) || evidenceUrl.search || evidenceUrl.hash ||
       item.datasetId !== pathParts[1] || !packageSizeValid ||
       !Number.isSafeInteger(item.validatedSentenceCount) || item.validatedSentenceCount < 0) {
    fail("la evidencia de detalle Common Voice debe vincular el ID, página, tamaño y recuento validado de " + item.languageTag + ".");
   }
  } else if (item.evidenceKind === "catalog-listing") {
   if (evidenceUrl.pathname !== "/datasets" || item.datasetId !== null || !packageSizeValid) {
    fail("la evidencia de catálogo Common Voice debe declararse como listado, sin fingir una página de dataset para " + item.languageTag + ".");
   }
  } else {
   fail("tipo de evidencia Common Voice no admitido para " + item.languageTag + ".");
  }
  return {
   languageTag: item.languageTag, baseLanguage: item.baseLanguage, title: item.title,
   evidenceKind: item.evidenceKind, license: item.license, release: item.release,
   verifiedAt: item.verifiedAt,
   datasetUrl: item.evidenceKind === "dataset-detail" ? evidenceUrl.href : null,
   catalogUrl: item.evidenceKind === "catalog-listing" ? evidenceUrl.href : null,
   datasetId: item.datasetId, packageSize: item.packageSize,
   validatedSentenceCount: item.validatedSentenceCount ?? null,
   readyForPerLocaleAttestation: item.evidenceKind === "dataset-detail"
  };
 });
 const tags = [...seen].sort();
 const expectedTags = targetCatalog.targets.map(item => item.languageTag).sort();
 const baseLanguages = [...new Set(entries.map(item => item.baseLanguage))].sort();
 const excludedCandidates = source.releaseDiscovery.nonEquivalentCandidates ?? [];
 if (!Array.isArray(excludedCandidates)) {
  fail("los candidatos no equivalentes deben ser una lista explícita y separada de las locales v27.");
 }
 const excludedKeys = new Set();
 const excludedCandidateEvidence = excludedCandidates.map((item, index) => {
  if (!isPlainRecord(item) || typeof item.languageTag !== "string" ||
      !targetByTag.has(item.languageTag) ||
      typeof item.title !== "string" || !item.title.trim() ||
      item.evidenceKind !== "catalog-search-result" ||
      typeof item.datasetVersion !== "string" || !item.datasetVersion.trim() ||
      item.datasetVersion === "v27.0" ||
      item.license !== "CC0-1.0" ||
      item.excludedFromScriptedSpeechV27 !== true ||
      typeof item.reason !== "string" || !item.reason.trim()) {
   fail("el candidato no equivalente " + index + " debe estar excluido explícitamente y ser de otra versión.");
  }
  const key = [item.languageTag, item.datasetVersion, item.title].join("|");
  if (excludedKeys.has(key)) fail("hay candidatos no equivalentes duplicados.");
  excludedKeys.add(key);
  let url;
  try { url = new URL(item.catalogUrl); } catch {
   fail("la URL del candidato no equivalente " + index + " no es válida.");
  }
  if (url.protocol !== "https:" || url.hostname !== "mozilladatacollective.com" ||
      url.username || url.password || url.pathname !== "/datasets") {
   fail("la referencia del candidato no equivalente debe ser un listado oficial de Mozilla Data Collective.");
  }
  return {
   languageTag: item.languageTag,
   title: item.title,
   evidenceKind: item.evidenceKind,
   datasetVersion: item.datasetVersion,
   license: item.license,
   catalogUrl: url.href,
   excludedFromScriptedSpeechV27: true,
   reason: item.reason
  };
 });
 return {
  status: "partial-official-catalog-evidence", release: "v27.0", verifiedAt: "2026-12-03",
  verifiedPublishedTargetTags: tags, verifiedPublishedTargetTagCount: tags.length,
  verifiedBaseLanguages: baseLanguages, verifiedBaseLanguageCount: baseLanguages.length,
  verifiedRegionalTags: entries.filter(item => item.languageTag !== item.baseLanguage).map(item => item.languageTag).sort(),
  detailPageVerifiedTags: entries.filter(item => item.readyForPerLocaleAttestation).map(item => item.languageTag).sort(),
  listingOnlyTags: entries.filter(item => !item.readyForPerLocaleAttestation).map(item => item.languageTag).sort(),
  notYetVerifiedTargetTags: expectedTags.filter(tag => !seen.has(tag)),
  excludedNonEquivalentCandidateCount: excludedCandidateEvidence.length,
  excludedNonEquivalentCandidates: excludedCandidateEvidence,
  localeEvidence: entries
 };
}
function verifyCommonVoice(source,expectedLanguages,targetTags,targetCatalog){
 if(source.license!=="CC0-1.0"||source.verifiedRelease!=="v27.0"||
    !Array.isArray(source.importFields)||source.importFields.join("|")!=="sentence"||
    !Array.isArray(source.excludedFields)||
    !["client_id","path","age","gender","accents","audio"].every(value=>source.excludedFields.includes(value))||
    !String(source.restriction??"").toLowerCase().includes("never attempt to identify speakers")) {
  fail("Common Voice debe quedar limitado a texto CC0 y excluir identificadores/audio/demografía.");
 }
 const releaseDiscovery=summarizeCommonVoiceReleaseDiscovery(source,targetCatalog);
 const receipt=source.lastImport;
 if(!receipt){
  return {
   datasetId:source.datasetId,verifiedRelease:source.verifiedRelease,license:source.license,
   releaseDiscovery,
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
  releaseDiscovery,
  importStatus:"imported",
  acceptedDocuments:receipt.acceptedDocuments,
  representedLanguages:representedLanguages,representedLanguageCount:representedLanguages.length,
  missingBaseLanguages:missingLanguages,missingLanguageCount:missingLanguages.length,
  representedTargetTags:representedTags,representedTagCount:representedTags.length,
  missingTargetTags:missingTags,missingTagCount:missingTags.length,
  data30InventoryEffect:"none",productCorpusEffect:"none"
 };
}

function sha256Text(value){
 return createHash("sha256").update(value,"utf8").digest("hex");
}
function isHttps(value){
 try{return new URL(value).protocol==="https:";}catch{return false;}
}
function validDate(value){
 if(typeof value!=="string"||!/^\d{4}-\d{2}-\d{2}$/u.test(value))return false;
 const parsed=new Date(value+"T00:00:00.000Z");
 return Number.isFinite(parsed.valueOf())&&parsed.toISOString().slice(0,10)===value;
}
function isWellFormedWikisourceText(value){
 for(let index=0;index<value.length;index+=1){
  const code=value.charCodeAt(index);
  if(code>=0xd800&&code<=0xdbff){
   if(index+1>=value.length)return false;
   const next=value.charCodeAt(index+1);
   if(next<0xdc00||next>0xdfff)return false;
   index+=1;
  }else if(code>=0xdc00&&code<=0xdfff)return false;
 }
 return true;
}
function validSafeReference(value){
 return typeof value==="string"&&/^[A-Za-z0-9][A-Za-z0-9._-]{0,127}$/u.test(value);
}
function validateWikisourcePrivateRecord(record,datasetVersion,targetByTag,lineNumber){
 if(!isPlainRecord(record)||record.schemaVersion!=="1.0.0"||
    record.datasetId!=="wikimedia-wikisource"||record.datasetVersion!==datasetVersion||
    record.textType!=="document"||record.collection!=="wikisource-page-html-extract"||
    record.languageTagWasExplicit!==true||record.speakerMetadataIncluded!==false||
    record.audioIncluded!==false||record.attributionRequired!==(
      ["cc-by-3.0","cc-by-4.0","cc-by-sa-3.0","cc-by-sa-4.0"].includes(record.license)
    )){
  fail("Wikisource contiene un registro fuera del esquema de preparación privada (línea "+lineNumber+").");
 }
 const target=targetByTag.get(record.languageTag);
 if(!target||target.baseLanguage!==record.baseLanguage||
    record.sourceLanguageCode!==target.baseLanguage){
  fail("Wikisource no declara un tag exacto del catálogo 30/97 (línea "+lineNumber+").");
 }
 if(!validSafeReference(record.documentId)||!validSafeReference(record.sourceRecordId)||
    typeof record.title!=="string"||!record.title.trim()||
    typeof record.creator!=="string"||!record.creator.trim()||
    typeof record.text!=="string"||!record.text.trim()||
    Array.from(record.text).length>2_000_000||
    typeof record.textSha256!=="string"||!/^[a-f0-9]{64}$/u.test(record.textSha256)||
    sha256Text(record.text)!==record.textSha256){
  fail("Wikisource tiene texto, identidad o SHA-256 inconsistentes (línea "+lineNumber+").");
 }
 if(!ALLOWED_WIKISOURCE_TRANSCRIPTION_LICENSES.has(record.license)||
    !ALLOWED_WIKISOURCE_WORK_LICENSES.has(record.wikisource?.workLicense)){
  fail("Wikisource contiene una licencia de transcripción u obra no admitida (línea "+lineNumber+").");
 }
 const transcriptionLicensePaths={
  "cc0-1.0":"/publicdomain/zero/1.0/",
  "cc-by-3.0":"/licenses/by/3.0/",
  "cc-by-4.0":"/licenses/by/4.0/",
  "cc-by-sa-3.0":"/licenses/by-sa/3.0/",
  "cc-by-sa-4.0":"/licenses/by-sa/4.0/"
 };
 let sourceUrl,platformLicenseUrl;
 try{sourceUrl=new URL(record.sourceUrl);}catch{fail("Wikisource sourceUrl no es HTTPS válida (línea "+lineNumber+").");}
 const metadata=record.wikisource;
 try{platformLicenseUrl=new URL(metadata?.platformLicenseUrl);}catch{fail("Wikisource platformLicenseUrl no es HTTPS válida (línea "+lineNumber+").");}
 if(sourceUrl.protocol!=="https:"||sourceUrl.search||sourceUrl.hash||sourceUrl.username||sourceUrl.password||
    !sourceUrl.pathname.startsWith("/wiki/")||
    platformLicenseUrl.protocol!=="https:"||platformLicenseUrl.hostname!=="creativecommons.org"||
    platformLicenseUrl.pathname!==transcriptionLicensePaths[record.license]||
    platformLicenseUrl.search||platformLicenseUrl.hash||platformLicenseUrl.username||platformLicenseUrl.password){
  fail("Wikisource URL de obra o licencia de transcripción no coincide con los metadatos canónicos (línea "+lineNumber+").");
 }
 if(record.attributionRequired){
  const attribution=record.attribution;
  if(!isPlainRecord(attribution)||attribution.creator!==record.creator||
     attribution.title!==record.title||attribution.sourceUrl!==record.sourceUrl||
     attribution.license!==record.license){
   fail("Wikisource requiere atribución completa y coincidente para CC BY/CC BY-SA (línea "+lineNumber+").");
  }
 }else if(record.attribution!==null){
  fail("Wikisource no debe adjuntar una atribución incompleta o inesperada (línea "+lineNumber+").");
 }
 if(typeof record.text!=="string"||!record.text.trim()||
    !isWellFormedWikisourceText(record.text)){
  fail("Wikisource contiene texto Unicode mal formado (línea "+lineNumber+").");
 }
 if(record.sourceRecordId!=="ws-"+metadata?.sourceEdition+"-"+metadata?.pageId+"-"+metadata?.revisionId||
    record.documentId!=="wikimedia-wikisource-"+datasetVersion+"-"+record.sourceRecordId){
  fail("Wikisource IDs no concilian con la edición y revisión de origen (línea "+lineNumber+").");
 }
 if(!isPlainRecord(metadata)||!Number.isSafeInteger(metadata.pageId)||metadata.pageId<1||
    !Number.isSafeInteger(metadata.revisionId)||metadata.revisionId<1||
    typeof metadata.revisionTimestamp!=="string"||!Number.isFinite(Date.parse(metadata.revisionTimestamp))||
    metadata.platformLicenseId!==record.license||metadata.transcriptionLicense!==record.license||
    !isHttps(metadata.workLicenseEvidenceUrl)||
    metadata.rightsReview?.status!=="approved"||
    typeof metadata.rightsReview?.jurisdiction!=="string"||!metadata.rightsReview.jurisdiction.trim()||
    !validSafeReference(metadata.rightsReview?.reviewerReference)||
    !validDate(metadata.rightsReview?.reviewedAt)||!isHttps(metadata.rightsReview?.evidenceUrl)||
    typeof metadata.rightsReview?.evidenceReference!=="string"||!metadata.rightsReview.evidenceReference.trim()){
  fail("Wikisource carece de page/revision o revisión de derechos por obra (línea "+lineNumber+").");
 }
 const sourceEdition=metadata.sourceEdition??(record.languageTag===record.baseLanguage?record.baseLanguage:null);
 if(typeof sourceEdition!=="string"||!/^[a-z][a-z0-9-]{0,24}$/u.test(sourceEdition)||
    sourceUrl.protocol!=="https:"||sourceUrl.hostname!==sourceEdition+".wikisource.org"||
    sourceUrl.username||sourceUrl.password){
  fail("Wikisource sourceEdition y URL de origen no concilian (línea "+lineNumber+").");
 }
 const editionPrimary=sourceEdition.split("-")[0];
 const editionBase=WIKISOURCE_EDITION_BASE_ALIASES[editionPrimary]??editionPrimary;
 if(editionBase!==record.baseLanguage){
  fail("Wikisource sourceEdition no pertenece al idioma base del tag (línea "+lineNumber+").");
 }
 let variantReviewMethod=null;
 if(record.languageTag!==record.baseLanguage){
  const review=metadata.variantReview;
  const commonReviewValid=isPlainRecord(review)&&review.status==="approved"&&
   review.languageTag===record.languageTag&&validSafeReference(review.reviewerReference)&&
   validDate(review.reviewedAt)&&isHttps(review.evidenceUrl)&&
   typeof review.evidenceReference==="string"&&review.evidenceReference.trim();
  const humanReview=commonReviewValid&&review.method==="human-native-language-review"&&
   metadata.variantReviewAssurance==="operator-attested-not-authenticated";
  const assistantAiReview=commonReviewValid&&review.method==="assistant-ai-locale-evidence-review"&&
   review.reviewerReference==="assistant-ai"&&review.sourceEdition===sourceEdition&&
   review.sourceEditionLanguageTag===record.languageTag&&review.confidence==="high"&&
   typeof review.jurisdiction==="string"&&review.jurisdiction.trim().length>0&&
   typeof review.reviewBasis==="string"&&review.reviewBasis.trim().length>0&&
   metadata.variantReviewAssurance==="assistant-ai-locale-reviewed-not-human-speaker-certification";
  if(!humanReview&&!assistantAiReview){
   fail("Wikisource requiere revisión humana o revisión IA de evidencia regional exacta, con garantía explícita y confianza alta (línea "+lineNumber+").");
  }
  variantReviewMethod=humanReview?"human-native-language-review":"assistant-ai-locale-evidence-review";
 }else if(metadata.variantReview!==null&&metadata.variantReview!==undefined){
  fail("Wikisource no debe aplicar una atestación regional a un tag base (línea "+lineNumber+").");
 }
 return {baseLanguage:target.baseLanguage,languageTag:target.languageTag,sourceEdition,pageId:metadata.pageId,
  revisionId:metadata.revisionId,sourceRecordId:record.sourceRecordId,textSha256:record.textSha256,variantReviewMethod};
}
function emptyWikisourceCoverage(targetCatalog){
 const languages=[...targetCatalog.packages.keys()].sort();
 const tags=targetCatalog.targets.map(item=>item.languageTag).sort();
 return {
  datasetId:"wikimedia-wikisource",importStatus:"awaiting-local-rights-reviewed-preparations",
  acceptedDocuments:0,representedLanguages:[],representedLanguageCount:0,
  missingBaseLanguages:languages,missingLanguageCount:languages.length,
  documentsByBaseLanguage:Object.fromEntries(languages.map(language=>[language,0])),
  representedTargetTags:[],representedTagCount:0,missingTargetTags:tags,missingTagCount:tags.length,
  documentsByTargetTag:Object.fromEntries(tags.map(tag=>[tag,0])),
  documentsByTargetTagReviewMethod:Object.fromEntries(tags.map(tag=>[tag,{human:0,assistantAi:0}])),
  regionalVariantAttestedDocuments:0,regionalVariantReviewMethods:{human:0,assistantAi:0},preparedDatasetVersions:[],
  sourceTextIncludedInReport:false,sourceRecordIdsIncluded:false,sourceHashesIncluded:false,
  data30InventoryEffect:"none",productCorpusEffect:"none",trainingStatus:"auxiliary-only"
 };
}
async function readWikisourcePrivateCoverage(source,targetCatalog,privateTrainingRoot){
 if(source?.datasetId!=="wikimedia-wikisource"||
    source.status!=="approved-with-per-work-license-review"||
    source.data30InventoryEffect!=="none"||source.productRuntimeIntake!==false||
    !Array.isArray(source.defaultAllowedLicenses)||
    [...source.defaultAllowedLicenses].sort().join("|")!=="cc0-1.0|public-domain"){
  fail("Wikisource debe permanecer aprobado solo para entrenamiento auxiliar y revisión por obra.");
 }
 const rootPath=resolve(privateTrainingRoot);
 let rootInfo;
 try{rootInfo=await lstat(rootPath);}catch(error){
  if(error?.code==="ENOENT")return emptyWikisourceCoverage(targetCatalog);
  throw error;
 }
 if(rootInfo.isSymbolicLink()||!rootInfo.isDirectory())fail("la raíz privada Wikisource debe ser un directorio regular.");
 const root=await realpath(rootPath);
 const datasetPath=resolve(root,"wikimedia-wikisource");
 let datasetInfo;
 try{datasetInfo=await lstat(datasetPath);}catch(error){
  if(error?.code==="ENOENT")return emptyWikisourceCoverage(targetCatalog);
  throw error;
 }
 if(datasetInfo.isSymbolicLink()||!datasetInfo.isDirectory()||
    !within(root,await realpath(datasetPath)))fail("la carpeta Wikisource privada no es segura.");
 const languages=[...targetCatalog.packages.keys()].sort();
 const targetTags=targetCatalog.targets.map(item=>item.languageTag).sort();
 const targetByTag=new Map(targetCatalog.targets.map(item=>[item.languageTag,item]));
 const documentsByBaseLanguage=Object.fromEntries(languages.map(language=>[language,0]));
 const documentsByTargetTag=Object.fromEntries(targetTags.map(tag=>[tag,0]));
 const documentsByTargetTagReviewMethod=Object.fromEntries(targetTags.map(tag=>[tag,{human:0,assistantAi:0}]));
 const seenDocumentIds=new Set(),seenSourceRecordIds=new Set(),seenPageRevisions=new Map(),seenTextHashes=new Map();
 const preparedDatasetVersions=[];
 let acceptedDocuments=0,regionalVariantAttestedDocuments=0;
 const regionalVariantReviewMethods={human:0,assistantAi:0};
 const versionEntries=await readdir(datasetPath,{withFileTypes:true});
 for(const entry of versionEntries.sort((a,b)=>a.name.localeCompare(b.name))){
  if(entry.isSymbolicLink())fail("no se admiten enlaces simbólicos en snapshots Wikisource.");
  if(!entry.isDirectory())continue;
  if(!/^[A-Za-z0-9][A-Za-z0-9._-]{0,100}$/u.test(entry.name))fail("versión Wikisource privada con nombre no seguro.");
  const versionDirectory=resolve(datasetPath,entry.name);
  if(!within(datasetPath,await realpath(versionDirectory)))fail("un snapshot Wikisource sale del workspace privado.");
  const preparedPath=resolve(versionDirectory,"prepared-training.jsonl");
  let preparedInfo;
  try{preparedInfo=await lstat(preparedPath);}catch(error){
   if(error?.code==="ENOENT")continue;
   throw error;
  }
  if(preparedInfo.isSymbolicLink()||!preparedInfo.isFile()||
     preparedInfo.size<=0||preparedInfo.size>MAX_WIKISOURCE_PRIVATE_FILE_BYTES||
     !within(versionDirectory,await realpath(preparedPath))){
   fail("prepared-training.jsonl Wikisource debe ser archivo regular privado de hasta 512 MiB.");
  }
  const bytes=await readFile(preparedPath);
  let content;
  try{content=new TextDecoder("utf-8",{fatal:true}).decode(bytes);}catch{fail("un preparado Wikisource no es UTF-8 válido.");}
  if(content.startsWith("\uFEFF"))fail("un preparado Wikisource no admite BOM.");
  let lineNumber=0,versionAccepted=0;
  for(const line of content.split(/\r?\n/u)){
   if(!line)continue;
   lineNumber+=1;
   if(line.length>8*1024*1024)fail("una línea Wikisource supera el máximo permitido.");
   if(acceptedDocuments+1>MAX_WIKISOURCE_RECORDS)fail("el corpus Wikisource supera el máximo de registros auditables.");
   let record;
   try{record=JSON.parse(line);}catch{fail("JSONL Wikisource inválido en "+entry.name+":"+lineNumber+".");}
   const validated=validateWikisourcePrivateRecord(record,entry.name,targetByTag,lineNumber);
   const pageKey=validated.sourceEdition+":"+validated.pageId+":"+validated.revisionId;
   const priorTag=seenPageRevisions.get(pageKey);
   if(priorTag&&priorTag!==validated.languageTag){
    fail("una misma página/revisión Wikisource no puede cubrir dos tags regionales diferentes.");
   }
   if(priorTag===validated.languageTag)continue;
   if(seenDocumentIds.has(record.documentId)||seenSourceRecordIds.has(validated.sourceRecordId)){
    fail("Wikisource repite documentId o sourceRecordId entre snapshots.");
   }
   const textKey=validated.baseLanguage+":"+validated.textSha256;
   if(seenTextHashes.has(textKey)){
    fail("Wikisource reutiliza el mismo texto entre tags o snapshots del mismo idioma base.");
   }
   seenPageRevisions.set(pageKey,validated.languageTag);
   seenDocumentIds.add(record.documentId);
   seenSourceRecordIds.add(validated.sourceRecordId);
   seenTextHashes.set(textKey,validated.languageTag);
   documentsByBaseLanguage[validated.baseLanguage]+=1;
   documentsByTargetTag[validated.languageTag]+=1;
   acceptedDocuments+=1;
   versionAccepted+=1;
   if(validated.languageTag!==validated.baseLanguage){
    regionalVariantAttestedDocuments+=1;
    const method=validated.variantReviewMethod==="human-native-language-review"?"human":"assistantAi";
    regionalVariantReviewMethods[method]+=1;
    documentsByTargetTagReviewMethod[validated.languageTag][method]+=1;
   }
  }
  if(versionAccepted>0)preparedDatasetVersions.push({datasetVersion:entry.name,acceptedDocuments:versionAccepted});
 }
 const representedLanguages=languages.filter(language=>documentsByBaseLanguage[language]>0);
 const missingBaseLanguages=languages.filter(language=>documentsByBaseLanguage[language]===0);
 const representedTargetTags=targetTags.filter(tag=>documentsByTargetTag[tag]>0);
 const missingTargetTags=targetTags.filter(tag=>documentsByTargetTag[tag]===0);
 return {
  datasetId:"wikimedia-wikisource",
  importStatus:acceptedDocuments>0?"imported":"awaiting-local-rights-reviewed-preparations",
  acceptedDocuments,representedLanguages,representedLanguageCount:representedLanguages.length,
  missingBaseLanguages,missingLanguageCount:missingBaseLanguages.length,
  documentsByBaseLanguage,
  representedTargetTags,representedTagCount:representedTargetTags.length,
  missingTargetTags,missingTagCount:missingTargetTags.length,
  documentsByTargetTag,documentsByTargetTagReviewMethod,regionalVariantAttestedDocuments,regionalVariantReviewMethods,
  preparedDatasetVersions,
  sourceTextIncludedInReport:false,sourceRecordIdsIncluded:false,sourceHashesIncluded:false,
  data30InventoryEffect:"none",productCorpusEffect:"none",trainingStatus:"auxiliary-only"
 };
}

function buildExternalSourceCoverageMatrix(targetCatalog,tatoeba,commonVoice,commonCorpus,wikisource) {
 const localeEvidence=commonVoice.releaseDiscovery?.localeEvidence??[];
 const localeByTag=new Map(localeEvidence.map(item=>[item.languageTag,item]));
 const excludedCandidates=commonVoice.releaseDiscovery?.excludedNonEquivalentCandidates??[];
 const cvImportedLanguages=new Set(Array.isArray(commonVoice.representedLanguages)?commonVoice.representedLanguages:[]);
 const cvImportedTags=new Set(Array.isArray(commonVoice.representedTargetTags)?commonVoice.representedTargetTags:[]);
 const byBaseLanguage=[...targetCatalog.packages.keys()].sort().map(baseLanguage=>{
  const tatoebaDocuments=tatoeba.sentencesByBaseLanguage[baseLanguage]??0;
  const commonCorpusDocuments=commonCorpus.documentsByBaseLanguage[baseLanguage]??0;
  const wikisourceDocuments=wikisource.documentsByBaseLanguage[baseLanguage]??0;
  const publishedLocales=localeEvidence.filter(item=>item.baseLanguage===baseLanguage);
  const detailTags=publishedLocales.filter(item=>item.evidenceKind==="dataset-detail").map(item=>item.languageTag).sort();
  const listingTags=publishedLocales.filter(item=>item.evidenceKind==="catalog-listing").map(item=>item.languageTag).sort();
  const importedDocumentSources=[];
  if(tatoebaDocuments>0)importedDocumentSources.push("tatoeba-cc0");
  if(commonCorpusDocuments>0)importedDocumentSources.push("pleias-common-corpus");
  if(wikisourceDocuments>0)importedDocumentSources.push("wikimedia-wikisource");
  return {
   baseLanguage,
   tatoeba:{
    acceptedSentenceDocuments:tatoebaDocuments,
    volumeStatus:tatoeba.volumeStatusByBaseLanguage[baseLanguage],
    hasProvisionalTrainingProfile:tatoeba.volumeStatusByBaseLanguage[baseLanguage]==="trained-provisional",
    tagSpecificCountsAvailable:false
   },
   commonVoice:{
    verifiedPublishedTags:publishedLocales.map(item=>item.languageTag).sort(),
    individualDatasetPageTags:detailTags,
    catalogueListingOnlyTags:listingTags,
    localImportStatus:commonVoice.importStatus,
    presentInLocalImportReceipt:cvImportedLanguages.has(baseLanguage)
   },
   pleiasCommonCorpus:{
    localImportStatus:commonCorpus.importStatus,
    acceptedDocuments:commonCorpusDocuments
   },
   wikimediaWikisource:{
    localImportStatus:wikisource.importStatus,
    acceptedDocuments:wikisourceDocuments,
    exactTagReviewRequired:true
   },
   importedDocumentSources,
   importedBaseLanguageMembershipSources:[
    ...(tatoebaDocuments>0?["tatoeba-cc0"]:[]),
    ...(cvImportedLanguages.has(baseLanguage)?["mozilla-common-voice"]:[]),
    ...(commonCorpusDocuments>0?["pleias-common-corpus"]:[]),
    ...(wikisourceDocuments>0?["wikimedia-wikisource"]:[])
   ]
  };
 });
 const byTargetTag=targetCatalog.targets.map(target=>{
  const cvEvidence=localeByTag.get(target.languageTag)??null;
  const pleiasDocuments=commonCorpus.documentsByTargetTag[target.languageTag]??0;
  const tatoebaBaseDocuments=tatoeba.sentencesByBaseLanguage[target.baseLanguage]??0;
  const cvReceiptIncludesTag=cvImportedTags.has(target.languageTag);
  const wikisourceDocuments=wikisource.documentsByTargetTag[target.languageTag]??0;
  return {
   languageTag:target.languageTag,
   baseLanguage:target.baseLanguage,
   tatoeba:{
    baseLanguageSentenceDocuments:tatoebaBaseDocuments,
    tagSpecificSentenceDocuments:null,
    tagSpecificCoverage:"not-provided-by-the-base-language-export"
   },
   commonVoice:{
    releaseEvidenceLevel:cvEvidence?.evidenceKind??"not-verified-in-current-snapshot",
    datasetPageVerified:cvEvidence?.evidenceKind==="dataset-detail",
    catalogueListingOnly:cvEvidence?.evidenceKind==="catalog-listing",
    localImportStatus:commonVoice.importStatus,
    presentInLocalImportReceipt:cvReceiptIncludesTag
   },
   pleiasCommonCorpus:{
    localImportStatus:commonCorpus.importStatus,
    acceptedDocumentsForExactTag:pleiasDocuments
   },
   wikimediaWikisource:{
    localImportStatus:wikisource.importStatus,
    acceptedDocumentsForExactTag:wikisourceDocuments,
    tagReviewStatus:wikisourceDocuments===0?"not-received":
     (wikisource.documentsByTargetTagReviewMethod?.[target.languageTag]?.assistantAi??0)>0?
      "assistant-ai-locale-evidence-reviewed-not-human-certified":"explicit-human-variant-review-present",
    tagReviewMethods:wikisource.documentsByTargetTagReviewMethod?.[target.languageTag]??{human:0,assistantAi:0}
   },
   exactTagDocumentCounts:{
    tatoeba:null,
    commonVoice:null,
    pleiasCommonCorpus:pleiasDocuments,
    wikimediaWikisource:wikisourceDocuments
   },
   exactTagDocumentCountSources:[
    ...(pleiasDocuments>0?["pleias-common-corpus"]:[]),
    ...(wikisourceDocuments>0?["wikimedia-wikisource"]:[])
   ],
   importedTagMembershipSources:[
    ...(cvReceiptIncludesTag?["mozilla-common-voice"]:[]),
    ...(pleiasDocuments>0?["pleias-common-corpus"]:[]),
    ...(wikisourceDocuments>0?["wikimedia-wikisource"]:[])
   ],
   excludedNonEquivalentCandidates:excludedCandidates
    .filter(item=>item.languageTag===target.languageTag)
    .map(item=>({title:item.title,datasetVersion:item.datasetVersion,reason:item.reason}))
  };
 });
 const commonVoiceDetailTags=localeEvidence.filter(item=>item.evidenceKind==="dataset-detail").map(item=>item.languageTag);
 const commonVoiceListingTags=localeEvidence.filter(item=>item.evidenceKind==="catalog-listing").map(item=>item.languageTag);
 return {
  semantics:{
   sourcesAreNotInterchangeable:true,
   tatoebaCountsAreBaseLanguageOnly:true,
   commonVoiceCatalogueEvidenceDoesNotMeanDownloadedOrImported:true,
   pleiasTagCountsRequireAnAttestedPrivatePreparationReport:true,
   wikisourceRegionalTagsRequirePerWorkHumanOrAiEvidenceReview:true,
   assistantAiLocaleReviewIsNotHumanNativeSpeakerCertification:true,
   absentMeansAbsentFromThisSourceSnapshotOnly:true
  },
  summary:{
   baseLanguageRows:byBaseLanguage.length,
   targetTagRows:byTargetTag.length,
   tatoebaBaseLanguagesWithDocuments:byBaseLanguage.filter(item=>item.tatoeba.acceptedSentenceDocuments>0).length,
   tatoebaBaseLanguagesWithProvisionalProfiles:tatoeba.trainedLanguageCount,
   tatoebaBaseLanguagesBelowTrainingVolume:tatoeba.lowVolumeLanguageCount,
   tatoebaBaseLanguagesAbsentFromTatoeba:tatoeba.absentLanguageCount,
   commonVoiceIndividualDatasetPageTags:commonVoiceDetailTags.sort(),
   commonVoiceCatalogueListingOnlyTags:commonVoiceListingTags.sort(),
   commonVoiceLocallyImportedTags:[...cvImportedTags].sort(),
   pleiasExactTagDocumentCount:byTargetTag.reduce((sum,item)=>sum+item.pleiasCommonCorpus.acceptedDocumentsForExactTag,0),
   wikisourceExactTagDocumentCount:byTargetTag.reduce((sum,item)=>sum+item.wikimediaWikisource.acceptedDocumentsForExactTag,0),
   wikisourceRegionalVariantAttestedDocuments:wikisource.regionalVariantAttestedDocuments
  },
  byBaseLanguage,
  byTargetTag
 };
}

function verifyHeldCandidateSources(untrusted,expectedLanguages){
 if(!Array.isArray(untrusted))fail("candidateSources debe ser una lista; no puede ocultar candidatos con esquema inválido.");
 const expectedLanguageSet=new Set(expectedLanguages);
 const seen=new Set();
 return untrusted.map((item,index)=>{
  if(!isPlainRecord(item)||typeof item.candidateId!=="string"||
     !/^[a-z0-9][a-z0-9-]{2,80}$/u.test(item.candidateId)||
     seen.has(item.candidateId))fail("candidateSources contiene un candidato inválido o duplicado (entrada "+index+").");
  seen.add(item.candidateId);
  if(item.candidateId!=="mc4-multilingual-c4"||
     item.displayName!=="Multilingual C4 (mC4)"||
     item.sourceApprovalStatus!=="candidate-hold") {
   fail("mC4 debe seguir identificado como candidato no aprobado.");
  }
  const baseLanguages=uniqueKnown(item.candidateBaseLanguages,expectedLanguageSet,"los idiomas base del candidato mC4");
  const expectedCandidateLanguages=["el","fa","id","ko","ro","ta","th","tr","ur","vi"];
  if(baseLanguages.join("|")!==expectedCandidateLanguages.join("|")) {
   fail("mC4 debe conservar solo los 10 idiomas candidatos verificados contra el catálogo 30/30.");
  }
  if(!Array.isArray(item.targetVariantTags)||item.targetVariantTags.length!==0||
     item.exactTargetTagEvidenceAvailable!==false) {
   fail("mC4 no aporta evidencia de variante regional exacta y no puede reclamar tags objetivo.");
  }
  const catalogue=item.catalogueEvidence;
  if(!isPlainRecord(catalogue)||
     catalogue.provider!=="TensorFlow Datasets"||
     catalogue.variantName!=="multilingual"||
     catalogue.configuredLanguageCount!==101||
     catalogue.commonCrawlDumpCount!==86||
     catalogue.catalogueSize!=="38.49 TiB"||
     catalogue.snapshotDate!=="2026-12-03") {
   fail("el snapshot mC4 debe identificar exactamente la configuración multilingual observada y su fecha.");
  }
  let catalogueUrl;
  try{catalogueUrl=new URL(catalogue.datasetUrl);}catch{fail("la URL de catálogo TFDS de mC4 no es válida.");}
  if(catalogueUrl.protocol!=="https:"||catalogueUrl.hostname!=="github.com"||
     catalogueUrl.pathname!=="/tensorflow/datasets/blob/master/docs/catalog/c4.md"||
     catalogueUrl.search||catalogueUrl.hash) {
   fail("mC4 requiere la URL HTTPS exacta del catálogo TensorFlow Datasets.");
  }
  const hosted=item.hostedComparisonReference;
  if(!isPlainRecord(hosted)||
     hosted.provider!=="Hugging Face"||
     hosted.licenseLabel!=="ODC-BY"||
     hosted.variantRelationship!=="separate-hosted-representation-not-asserted-identical-to-tfds-mc4") {
   fail("la ficha Hugging Face debe quedar separada de la configuración TFDS y limitar la afirmación de licencia.");
  }
  let hostedUrl,termsUrl;
  try{hostedUrl=new URL(hosted.datasetUrl);}catch{fail("la referencia Hugging Face de mC4 no es válida.");}
  try{termsUrl=new URL(item.commonCrawlTermsUrl);}catch{fail("la URL de términos Common Crawl no es válida.");}
  if(hostedUrl.protocol!=="https:"||hostedUrl.hostname!=="huggingface.co"||
     hostedUrl.pathname!=="/datasets/allenai/c4"||hostedUrl.search||hostedUrl.hash||
     termsUrl.protocol!=="https:"||termsUrl.hostname!=="commoncrawl.org"||
     termsUrl.pathname!=="/terms-of-use"||termsUrl.search||termsUrl.hash) {
   fail("mC4 requiere enlaces HTTPS oficiales al catálogo alojado y a los términos Common Crawl.");
  }
  if(item.datasetLevelLicenseScope!=="huggingface-card-only-not-per-document-rights"||
     item.rightsReviewStatus!=="hold-per-document-rights-review"||
     item.privacyReviewStatus!=="hold-project-wide-pii-and-sensitive-content-audit"||
     item.attributionReviewStatus!=="hold-source-level-attribution-review"||
     item.commonCrawlTermsReviewStatus!=="pending-review"||
     item.perDocumentRightsVerified!==false||
     item.documentLevelProvenanceVerified!==false||
     item.projectPrivacyAuditPassed!==false||
     item.attributionAuditPassed!==false||
     item.commonCrawlTermsReviewed!==false) {
   fail("mC4 debe permanecer en hold hasta demostrar derechos y procedencia por documento y completar las revisiones.");
  }
  if(item.ingestEligible!==false||item.trainingEligible!==false||item.productEligible!==false||
     item.importedDocuments!==0||item.acceptedDocuments!==0||
     item.exactTagDocumentCount!==0||item.targetTagDocumentCountsAvailable!==false) {
   fail("mC4 no puede estar ingerido, aprobado para entrenamiento/producto ni reclamar conteos de tag mientras siga en hold.");
  }
  if(typeof item.holdReason!=="string"||item.holdReason.trim().length<40) {
   fail("mC4 debe explicar por qué los derechos y la privacidad siguen pendientes.");
  }
  return {
   candidateId:item.candidateId,
   displayName:item.displayName,
   sourceApprovalStatus:"candidate-hold",
   catalogueEvidence:{
    provider:catalogue.provider,
    variantName:catalogue.variantName,
    datasetUrl:catalogueUrl.href,
    snapshotDate:catalogue.snapshotDate,
    configuredLanguageCount:catalogue.configuredLanguageCount,
    commonCrawlDumpCount:catalogue.commonCrawlDumpCount,
    catalogueSize:catalogue.catalogueSize
   },
   hostedComparisonReference:{
    provider:hosted.provider,
    datasetUrl:hostedUrl.href,
    licenseLabel:hosted.licenseLabel,
    variantRelationship:hosted.variantRelationship
   },
   commonCrawlTermsUrl:termsUrl.href,
   candidateBaseLanguages:baseLanguages,
   targetVariantTags:[],
   exactTargetTagEvidenceAvailable:false,
   rightsReviewStatus:item.rightsReviewStatus,
   privacyReviewStatus:item.privacyReviewStatus,
   attributionReviewStatus:item.attributionReviewStatus,
   commonCrawlTermsReviewStatus:item.commonCrawlTermsReviewStatus,
   perDocumentRightsVerified:false,
   documentLevelProvenanceVerified:false,
   projectPrivacyAuditPassed:false,
   attributionAuditPassed:false,
   commonCrawlTermsReviewed:false,
   ingestEligible:false,
   trainingEligible:false,
   productEligible:false,
   importedDocuments:0,
   acceptedDocuments:0,
   exactTagDocumentCount:0,
   targetTagDocumentCountsAvailable:false,
   holdReason:item.holdReason
  };
 });
}

export async function auditExternalTrainingCoverage({
 registryPath=DEFAULT_EXTERNAL_REGISTRY,
 tatoebaDistributionReportPath=DEFAULT_TATOEBA_LANGUAGE_DISTRIBUTION_REPORT,
 commonCorpusPreparationReportPath=null,
 privateTrainingRoot=DEFAULT_PRIVATE_TRAINING_ROOT,
 reportPath=DEFAULT_EXTERNAL_COVERAGE_REPORT,
 writeReport=false,
 catalog=null
}={}){
 const targetCatalog=catalog??await loadArea2SourceCorpusTargetCatalog();
 const expectedLanguages=[...targetCatalog.packages.keys()].sort();
 const targetTags=targetCatalog.targets.map(item=>item.languageTag).sort();
 if(expectedLanguages.length!==30||targetTags.length!==97)fail("el catálogo debe ser 30/97.");
 const registry=await readRegistry(resolve(registryPath));
 const heldCandidateSources=verifyHeldCandidateSources(registry.candidateSources??[],expectedLanguages);
 const tatoebaDistributionReport=await readTatoebaLanguageDistribution(resolve(tatoebaDistributionReportPath));
 const byId=new Map(registry.sources.map(source=>[source.datasetId,source]));
 if(byId.size!==registry.sources.length)fail("el registro contiene datasetId duplicados.");
 const tatoeba=byId.get("tatoeba-cc0"),commonVoice=byId.get("mozilla-common-voice"),
  pleias=byId.get("pleias-common-corpus"),wikisource=byId.get("wikimedia-wikisource");
 if(!tatoeba||!commonVoice||!pleias||!wikisource)fail("faltan las fuentes registradas Tatoeba CC0, Mozilla Common Voice, PleIAs Common Corpus o Wikisource.");
 const tatoebaCoverage=verifyTatoeba(tatoeba,expectedLanguages,tatoebaDistributionReport);
 const commonVoiceCoverage=verifyCommonVoice(commonVoice,expectedLanguages,targetTags,targetCatalog);
 const commonCorpusReport=commonCorpusPreparationReportPath
  ?await readPrivateCommonCorpusPreparationReport(commonCorpusPreparationReportPath,privateTrainingRoot):null;
 const commonCorpusCoverage=verifyCommonCorpus(pleias,targetCatalog,commonCorpusReport);
 const wikisourceCoverage=await readWikisourcePrivateCoverage(wikisource,targetCatalog,privateTrainingRoot);
 const sourceCoverageMatrix=buildExternalSourceCoverageMatrix(targetCatalog,tatoebaCoverage,commonVoiceCoverage,commonCorpusCoverage,wikisourceCoverage);
 const externalReceiptDocuments=tatoebaCoverage.acceptedDocuments+commonVoiceCoverage.acceptedDocuments+
  commonCorpusCoverage.acceptedDocuments+wikisourceCoverage.acceptedDocuments;
 const representedBaseLanguages=new Set([
  ...Object.entries(tatoebaCoverage.sentencesByBaseLanguage??{}).filter(([,count])=>count>0).map(([language])=>language),
  ...expectedLanguages.filter(language=>!commonVoiceCoverage.missingBaseLanguages.includes(language)),
  ...(commonCorpusCoverage.representedLanguages??[]),
  ...(wikisourceCoverage.representedLanguages??[])
 ]);
 const representedTargetTags=new Set([
  ...expectedLanguages.filter(language=>(tatoebaCoverage.sentencesByBaseLanguage?.[language]??0)>0),
  ...targetTags.filter(tag=>!commonVoiceCoverage.missingTargetTags.includes(tag)),
  ...(commonCorpusCoverage.representedTargetTags??[]),
  ...(wikisourceCoverage.representedTargetTags??[])
 ]);
 const missingCombinedLanguages=expectedLanguages.filter(language=>!representedBaseLanguages.has(language));
 const missingCombinedTags=targetTags.filter(tag=>!representedTargetTags.has(tag));
 const commonVoiceComplete=commonVoiceCoverage.importStatus==="imported"&&
  commonVoiceCoverage.missingLanguageCount===0&&commonVoiceCoverage.missingTagCount===0;
 const all30LanguageExternalCoverage=missingCombinedLanguages.length===0;
 const all97TargetTagExternalCoverage=missingCombinedTags.length===0;
 const sourcesNeedingCoverage=[
  ...(tatoebaCoverage.representedLanguages<expectedLanguages.length?[tatoebaCoverage.datasetId]:[]),
  ...(!commonVoiceComplete?[commonVoiceCoverage.datasetId]:[]),
  ...(commonCorpusCoverage.missingLanguageCount>0||commonCorpusCoverage.missingTagCount>0?[commonCorpusCoverage.datasetId]:[]),
  ...(wikisourceCoverage.missingLanguageCount>0||wikisourceCoverage.missingTagCount>0?[wikisourceCoverage.datasetId]:[])
 ];
 const report={
  schemaVersion:"1.0.0",
  reportId:"AREA2-EXTERNAL-TRAINING-COVERAGE-READINESS",
  generatedAt:new Date().toISOString(),
  target:{baseLanguageCount:expectedLanguages.length,targetVariantCount:targetTags.length},
  sources:[tatoebaCoverage,commonVoiceCoverage,commonCorpusCoverage,wikisourceCoverage],
  heldCandidateSources,
  sourceCoverageMatrix,
  combinedCoverage:{
   representedBaseLanguages:[...representedBaseLanguages].sort(),missingBaseLanguages:missingCombinedLanguages,
   representedTargetTags:[...representedTargetTags].sort(),missingTargetTags:missingCombinedTags,
   representedBaseLanguageCount:representedBaseLanguages.size,representedTargetTagCount:representedTargetTags.size
  },
  summary:{
   approvedExternalSources:4,
   importedSources:[tatoebaCoverage.datasetId,...(commonVoiceCoverage.importStatus==="imported"?[commonVoiceCoverage.datasetId]:[]),...(commonCorpusCoverage.importStatus==="imported"?[commonCorpusCoverage.datasetId]:[]),...(wikisourceCoverage.importStatus==="imported"?[wikisourceCoverage.datasetId]:[])],
   awaitingSources:[...(commonVoiceCoverage.importStatus==="awaiting-local-data-collective-download"?[commonVoiceCoverage.datasetId]:[]),...(commonCorpusCoverage.importStatus!=="imported"?[commonCorpusCoverage.datasetId]:[]),...(wikisourceCoverage.importStatus!=="imported"?[wikisourceCoverage.datasetId]:[])],
   sourcesNeedingCoverage,
   reportedExternalSentenceDocuments:tatoebaCoverage.acceptedDocuments+commonVoiceCoverage.acceptedDocuments,
   reportedExternalDocumentCount:externalReceiptDocuments,
   all30LanguageExternalCoverage,
   all97TargetTagExternalCoverage,
   readinessStatus:all30LanguageExternalCoverage&&all97TargetTagExternalCoverage?"complete":all30LanguageExternalCoverage?"base-languages-covered-regional-tags-incomplete":"incomplete"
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
  else if(token==="--output"||token==="--common-corpus-report"){
   const value=argv[index+1];
   if(!value||value.startsWith("--"))throw new Error("Falta el valor para "+token+".");
   if(token==="--output")options.reportPath=resolve(value);
   else options.commonCorpusPreparationReportPath=resolve(value);
   index+=1;
  }else if(token==="--help")options.help=true;
  else throw new Error("Opción no admitida: "+token);
 }
 return options;
}
export async function runExternalTrainingCoverageCli(argv=process.argv.slice(2),io=process){
 const options=parseArguments(argv);
 if(options.help){
  io.stdout.write("Auditor de cobertura externa — Área 2\nUso: node scripts/audit-external-training-coverage.mjs [--common-corpus-report PATH] [--output PATH] [--no-report]\n");
  return 0;
 }
 const report=await auditExternalTrainingCoverage(options);
 io.stdout.write(JSON.stringify(report,null,2)+"\n");
 return report.summary.all30LanguageExternalCoverage&&report.summary.all97TargetTagExternalCoverage?0:2;
}
const invokedPath=process.argv[1]?resolve(process.argv[1]):"";
if(invokedPath===fileURLToPath(import.meta.url)){
 runExternalTrainingCoverageCli().then(code=>{process.exitCode=code;}).catch(error=>{
  process.stderr.write(JSON.stringify({error:error instanceof Error?error.message:"Error de cobertura externa desconocido."})+"\n");
  process.exitCode=2;
 });
}
