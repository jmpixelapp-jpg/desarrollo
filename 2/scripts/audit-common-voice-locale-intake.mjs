#!/usr/bin/env node
/** DATA-136: preflight de Common Voice por locale exacto, CC0 y texto-only. */
import { lstat, mkdir, readFile, realpath, writeFile } from "node:fs/promises";
import { dirname, basename, resolve, relative, sep, isAbsolute } from "node:path";
import { fileURLToPath } from "node:url";
import { assertExternalCorpusOperationDisabled } from "../../1/scripts/external-corpus-policy.mjs";
import {
  findCommonVoiceValidatedSentencesTsvFiles, parseCommonVoiceValidatedSentencesTsv,
  prepareExternalTrainingRecords, validateCommonVoiceLicenseManifest, MAX_RECORDS
} from "./prepare-external-training-corpus.mjs";
import { loadArea2SourceCorpusTargetCatalog } from "./source-corpus-target-catalog.mjs";

const HERE=dirname(fileURLToPath(import.meta.url));
export const DEFAULT_REPORT=resolve(HERE,"../reports/data136-common-voice-exact-locale-readiness.json");
const fail=message=>{throw new Error("DATA-136 Common Voice preflight: "+message);};
const within=(root,candidate)=>{const value=relative(root,candidate);return value===""||(value!==".."&&!value.startsWith(".."+sep)&&!isAbsolute(value));};

async function readRegularFile(path,{maxBytes,root=null,label}){
 const absolute=resolve(path);let info;
 try{info=await lstat(absolute);}catch{fail(label+": archivo inaccesible.");}
 if(info.isSymbolicLink()||!info.isFile()||info.size<1||info.size>maxBytes)fail(label+": debe ser archivo regular, no vacío y dentro del límite.");
 let actual;try{actual=await realpath(absolute);}catch{fail(label+": ruta real inaccesible.");}
 if(root&&!within(root,actual))fail(label+": resuelve fuera del directorio de entrada.");
 let bytes;try{bytes=await readFile(actual);}catch{fail(label+": error de lectura.");}
 let content;try{content=new TextDecoder("utf-8",{fatal:true}).decode(bytes);}catch{fail(label+": UTF-8 inválido.");}
 return content;
}

function reasonCounts(items){
 const counts={};for(const item of items){const reason=item?.reason??"unspecified";counts[reason]=(counts[reason]??0)+1;}
 return Object.fromEntries(Object.entries(counts).sort(([a],[b])=>a.localeCompare(b)));
}

export async function auditCommonVoiceLocaleIntake({
 inputDirectory,manifestPath,datasetVersion="v27.0",catalog=null,writeReport=false,reportPath=DEFAULT_REPORT
}={}){
 assertExternalCorpusOperationDisabled("auditCommonVoiceLocaleIntake");
 if(typeof inputDirectory!=="string"||!inputDirectory.trim())throw new TypeError("inputDirectory es obligatorio.");
 if(typeof manifestPath!=="string"||!manifestPath.trim())throw new TypeError("manifestPath es obligatorio.");
 const targetCatalog=catalog??await loadArea2SourceCorpusTargetCatalog();
 if(!targetCatalog||!Array.isArray(targetCatalog.targets)||!(targetCatalog.packages instanceof Map)||
    targetCatalog.targets.length<1||targetCatalog.packages.size<1)throw new TypeError("catálogo de 30 idiomas/97 tags obligatorio.");
 if(typeof datasetVersion!=="string"||!/^[a-z0-9][a-z0-9._-]{0,100}$/iu.test(datasetVersion))throw new TypeError("datasetVersion inválida.");
 const targets=[...targetCatalog.targets].sort((a,b)=>a.languageTag.localeCompare(b.languageTag));
 const targetByTag=new Map();
 for(const item of targets){
  if(!item||typeof item.languageTag!=="string"||typeof item.baseLanguage!=="string"||targetByTag.has(item.languageTag))
   fail("catálogo con tag duplicado o registro inválido.");
  targetByTag.set(item.languageTag,item);
 }
 const manifestText=await readRegularFile(manifestPath,{maxBytes:1024*1024,label:"Manifiesto CC0"});
 let manifest;try{manifest=JSON.parse(manifestText);}catch{fail("manifiesto JSON inválido.");}
 let attestations;
 try{attestations=validateCommonVoiceLicenseManifest(manifest,{catalog:targetCatalog,datasetVersion,requiredTags:[]});}
 catch(error){fail("atestación CC0 rechazada: "+(error instanceof Error?error.message:"estructura inválida."));}

 const rootCandidate=resolve(inputDirectory);let rootInfo;
 try{rootInfo=await lstat(rootCandidate);}catch{fail("directorio de entrada ausente.");}
 if(rootInfo.isSymbolicLink()||!rootInfo.isDirectory())fail("el directorio de entrada debe ser una carpeta real.");
 const inputRoot=await realpath(rootCandidate);
 let discovered;
 try{discovered=await findCommonVoiceValidatedSentencesTsvFiles(inputRoot,targetCatalog);}
 catch(error){fail("no se pudo inspeccionar el directorio: "+(error instanceof Error?error.message:"error de lectura."));}

 const fileByTag=new Map();
 for(const file of discovered){
  const target=targetByTag.get(file.languageTag);
  if(!target||target.baseLanguage!==file.baseLanguage)fail("scanner devolvió locale fuera del catálogo.");
  const folder=basename(dirname(file.path)).replaceAll("_","-");
  if(folder.toLowerCase()!==file.languageTag.toLowerCase())fail("el directorio no coincide con el tag canónico "+file.languageTag+".");
  if(fileByTag.has(file.languageTag))fail("más de un validated_sentences.tsv para el tag "+file.languageTag+".");
  fileByTag.set(file.languageTag,file);
 }

 const totals={filesFound:discovered.length,attestedTags:attestations.size,tagsWithAcceptedRows:0,
  selectedRows:0,acceptedDocuments:0,rejectedDocuments:0,duplicateTexts:0,rejectedReasons:{}};
 const acceptedByBase=new Map(),perTag=[];
 for(const target of targets){
  const file=fileByTag.get(target.languageTag),attestation=attestations.get(target.languageTag);
  let status,selectedRows=0,acceptedDocuments=0,rejectedDocuments=0,duplicateTexts=0,rejectedReasons={};
  if(!file&&!attestation)status="missing-file-and-license-attestation";
  else if(!file)status="license-attested-no-local-file";
  else if(!attestation)status="blocked-file-without-cc0-attestation";
  else{
   const text=await readRegularFile(file.path,{maxBytes:512*1024*1024,root:inputRoot,label:"Common Voice "+target.languageTag});
   let rows;
   try{rows=parseCommonVoiceValidatedSentencesTsv(text,{language:target.languageTag,datasetVersion,
    sourceNamespace:file.relativePath,sourceUrl:attestation.datasetUrl});}
   catch(error){fail("TSV inválido para "+target.languageTag+": "+(error instanceof Error?error.message:"esquema rechazado."));}
   if(rows.length>MAX_RECORDS)fail("el TSV de "+target.languageTag+" supera el máximo de registros.");
   const prepared=prepareExternalTrainingRecords(rows,{datasetId:"mozilla-common-voice",datasetVersion,catalog:targetCatalog});
   if(prepared.accepted.some(record=>record.languageTag!==target.languageTag||record.baseLanguage!==target.baseLanguage||
      record.license!=="cc0-1.0"||record.audioIncluded!==false||record.speakerMetadataIncluded!==false))
    fail("la preparación alteró tag, licencia o exclusión de audio/metadata.");
   selectedRows=rows.length;acceptedDocuments=prepared.accepted.length;
   rejectedDocuments=prepared.rejected.length;duplicateTexts=prepared.duplicates.length;
   rejectedReasons=reasonCounts(prepared.rejected);
   status=acceptedDocuments?"ready-for-import":"attested-empty-after-filters";
   totals.selectedRows+=selectedRows;totals.acceptedDocuments+=acceptedDocuments;
   totals.rejectedDocuments+=rejectedDocuments;totals.duplicateTexts+=duplicateTexts;
   if(acceptedDocuments){totals.tagsWithAcceptedRows+=1;acceptedByBase.set(target.baseLanguage,
    (acceptedByBase.get(target.baseLanguage)??0)+acceptedDocuments);}
   for(const [reason,count] of Object.entries(rejectedReasons))
    totals.rejectedReasons[reason]=(totals.rejectedReasons[reason]??0)+count;
  }
  perTag.push({languageTag:target.languageTag,baseLanguage:target.baseLanguage,filePresent:Boolean(file),
   licenseAttested:Boolean(attestation),licenseAttestationIndependentlyVerified:false,status,selectedRows,acceptedDocuments,rejectedDocuments,duplicateTexts,rejectedReasons});
 }
 totals.rejectedReasons=Object.fromEntries(Object.entries(totals.rejectedReasons).sort(([a],[b])=>a.localeCompare(b)));
 const bases=[...targetCatalog.packages.keys()].sort();
 const representedBases=bases.filter(language=>(acceptedByBase.get(language)??0)>0);
 const readyTags=perTag.filter(item=>item.status==="ready-for-import").length;
 const report={
  schemaVersion:"1.0.0",reportId:"AREA2-DATA136-COMMON-VOICE-EXACT-LOCALE-READINESS",generatedAt:new Date().toISOString(),
  dataset:{datasetId:"mozilla-common-voice",datasetVersion,mode:"read-only-preflight-not-an-import",
   inputLocaleFiles:discovered.length,attestedLocaleCount:attestations.size,
   licenseEvidence:"manifest-declared-not-independently-verified"},
  target:{baseLanguageCount:bases.length,targetTagCount:targets.length},perTag,
  baseLanguageCoverage:bases.map(baseLanguage=>({baseLanguage,acceptedDocuments:acceptedByBase.get(baseLanguage)??0,
   hasAcceptedRows:(acceptedByBase.get(baseLanguage)??0)>0})),
  summary:{...totals,representedBaseLanguageCount:representedBases.length,
   missingBaseLanguages:bases.filter(language=>!representedBases.includes(language)),readyTagCount:readyTags,
   missingOrBlockedTags:perTag.filter(item=>item.status!=="ready-for-import").map(item=>item.languageTag),
   allBaseLanguagesHaveAcceptedRows:representedBases.length===bases.length,allTargetTagsReady:readyTags===targets.length},
  privacy:{sourceTextIncluded:false,sourceRecordIdsIncluded:false,sourceHashesIncluded:false,sourceFilePathsIncluded:false,
   speakerIdentifiersIncluded:false,demographicMetadataIncluded:false,audioIncluded:false},
  policy:{textOnly:true,cc0Only:true,exactLocaleDirectoryRequired:true,baseLanguageFallbackForbidden:true,
   duplicateLocaleFilesRejected:true,rightsIndependentlyVerified:false,rawCorpusWritten:false,
   externalTrainingOnly:true,mergedIntoData30:false,productEligible:false},
  gateEffect:"none",interpretation:"not-started"
 };
 if(writeReport){const destination=resolve(reportPath);await mkdir(dirname(destination),{recursive:true});
  await writeFile(destination,JSON.stringify(report,null,2)+"\n",{encoding:"utf8",flag:"w"});}
 return report;
}

function parseArguments(argv){
 const options={datasetVersion:"v27.0",writeReport:true,reportPath:DEFAULT_REPORT};
 for(let i=0;i<argv.length;i++){
  const token=argv[i];
  if(["--input","--manifest","--release","--output"].includes(token)){
   const value=argv[i+1];if(!value||value.startsWith("--"))throw new Error("Falta el valor para "+token+".");
   if(token==="--input")options.inputDirectory=resolve(value);
   else if(token==="--manifest")options.manifestPath=resolve(value);
   else if(token==="--release")options.datasetVersion=value;
   else options.reportPath=resolve(value);
   i++;
  }else if(token==="--no-report")options.writeReport=false;
  else if(token==="--help")options.help=true;
  else throw new Error("Opción no admitida: "+token+".");
 }
 return options;
}
export async function runCommonVoiceLocaleIntakeCli(argv=process.argv.slice(2),io=process){
 assertExternalCorpusOperationDisabled("runCommonVoiceLocaleIntakeCli");
 const options=parseArguments(argv);
 if(options.help){io.stdout.write("DATA-136 — preflight Common Voice por locale exacto\nUso: node 2/scripts/audit-common-voice-locale-intake.mjs --input DIRECTORY --manifest PRIVATE_JSON [--release v27.0] [--output PATH] [--no-report]\n");return 0;}
 const report=await auditCommonVoiceLocaleIntake(options);io.stdout.write(JSON.stringify(report,null,2)+"\n");return 0;
}
if(process.argv[1]&&resolve(process.argv[1])===fileURLToPath(import.meta.url)){
 runCommonVoiceLocaleIntakeCli().then(code=>{process.exitCode=code;}).catch(error=>{
  process.stderr.write(JSON.stringify({error:error instanceof Error?error.message:"Error de preflight Common Voice."})+"\n");process.exitCode=2;
 });
}
