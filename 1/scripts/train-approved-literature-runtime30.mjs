#!/usr/bin/env node
import {createHash} from "node:crypto";
import {access,mkdir,readFile,rename,rm,writeFile} from "node:fs/promises";
import path from "node:path";
import {tmpdir} from "node:os";
import {fileURLToPath,pathToFileURL} from "node:url";
import {processLanguageDocument} from "../dist/index.js";
import {
  createCharacterNgramAccumulator,
  addCharacterNgramRecord,
  finalizeCharacterNgramModel
} from "./train-character-ngram-profiles.mjs";
import {
  assertApprovedTrainingSource,
  EXTERNAL_CORPUS_POLICY_ID
} from "./external-corpus-policy.mjs";
import {
  validateApprovedLiteratureRuntime30
} from "./acquire-train-approved-literature-runtime30.mjs";

const AREA=path.resolve(path.dirname(fileURLToPath(import.meta.url)),"..");
const REPOSITORY_ROOT=path.resolve(AREA,"..");
const OWNER_ALLOWLIST=path.join(AREA,"data","external-corpus","authorized-literature-sources-v1.json");
const DEFAULT_OUTPUT=path.join(process.env.RUNNER_TEMP??tmpdir(),"runtime30-approved-training","runtime30-character-ngram-profile.json");
const EXPECTED_LANGUAGES=["en","zh","es","fr","de","ru","ja","pt","it","ar","ko","nl","hi","bn","ur","tr","pl","sv","fa","id","vi","el","he","uk","ro","cs","th","da","no","ta"];
const DEFAULT_MAX_CODE_POINTS=4000;
const MAX_TRAINING_CODE_POINTS=6000;
const RECORD_CHUNK_CODE_POINTS=1000;
const MIN_CODE_POINTS=4000;
const sha256=value=>createHash("sha256").update(value).digest("hex");
const fail=(message,code="RUNTIME30_TRAINING_FAILED")=>{throw Object.assign(new Error(message),{code});};
function isWithin(parent,candidate){
 const relative=path.relative(path.resolve(parent),path.resolve(candidate));
 return relative===""||(relative!==".."&&!relative.startsWith(".."+path.sep)&&!path.isAbsolute(relative));
}
export function parseApprovedTrainingOptions(args){
 let output=DEFAULT_OUTPUT,maxCodePoints=DEFAULT_MAX_CODE_POINTS,overwrite=false,help=false;
 const seen=new Set();
 for(const arg of args){
  if(arg==="--overwrite"){if(overwrite)fail("Duplicate --overwrite option.","INVALID_ARGUMENT");overwrite=true;continue;}
  if(arg==="--help"){help=true;continue;}
  const match=/^--(output|max-code-points)=(.*)$/u.exec(arg);
  if(!match||seen.has(match[1]))fail("Unsupported or duplicate option: "+arg,"INVALID_ARGUMENT");
  seen.add(match[1]);
  if(match[1]==="output")output=path.resolve(match[2]);
  else maxCodePoints=Number(match[2]);
 }
 if(!Number.isSafeInteger(maxCodePoints)||maxCodePoints<MIN_CODE_POINTS||maxCodePoints>MAX_TRAINING_CODE_POINTS)fail("max-code-points must be between 4000 and 6000.","INVALID_ARGUMENT");
 if(!output||path.extname(output).toLowerCase()!==".json")fail("Output must be a .json file.","INVALID_ARGUMENT");
 if(isWithin(REPOSITORY_ROOT,output))fail("Derived profile must be written outside the Git repository.","OUTPUT_PATH_INSIDE_REPOSITORY");
 return Object.freeze({outputPath:output,reportPath:output.replace(/\.json$/iu,".report.json"),maxCodePoints,overwrite,help});
}
function sourceMetadata(source,acquired){
 return {
  languageBase:source.languageBase,
  iso6393:source.iso6393,
  languageName:source.languageName,
  locale:source.locale??source.expectedLanguage??source.languageBase,
  sourceId:source.sourceId,
  title:source.title,
  author:source.author,
  sourceType:source.sourceType,
  workLicense:source.workLicense,
  collectionLicense:source.collectionLicense??null,
  jurisdiction:source.rightsJurisdiction??"United States",
  sourceUrl:acquired.sourceUrl,
  rightsProofUrl:acquired.proofUrl,
  rawSourceSha256:acquired.rawSha256,
  normalizedTextSha256:acquired.textSha256,
  sampleSha256:acquired.sampleSha256,
  rawSourceBytes:acquired.rawBytes,
  sampledCodePoints:acquired.sampledCodePoints,
  ocr:acquired.ocr??null
 };
}
async function writePrivateFile(target,content,overwrite){
 const directory=path.dirname(target);
 await mkdir(directory,{recursive:true,mode:0o700});
 const stat=await import("node:fs/promises").then(fs=>fs.lstat(directory));
 if(!stat.isDirectory()||stat.isSymbolicLink())fail("Private output directory is not a real directory.","OUTPUT_DIRECTORY_INVALID");
 try{await access(target);if(!overwrite)fail("Output already exists; use --overwrite.","OUTPUT_ALREADY_EXISTS");}
 catch(error){if(error?.code!=="ENOENT")throw error;}
 const temporary=target+".tmp-"+process.pid;
 try{
  await writeFile(temporary,content,{encoding:"utf8",flag:"wx",mode:0o600});
  await rename(temporary,target);
 }catch(error){await rm(temporary,{force:true});throw error;}
}
export async function trainApprovedLiteratureRuntime30(options={},dependencies={}){
 const parsed=options.outputPath?options:parseApprovedTrainingOptions([]);
 const outputPath=path.resolve(options.outputPath??parsed.outputPath);
 const reportPath=path.resolve(options.reportPath??outputPath.replace(/\.json$/iu,".report.json"));
 const maxCodePoints=options.maxCodePoints??parsed.maxCodePoints??DEFAULT_MAX_CODE_POINTS;
 if(!Number.isSafeInteger(maxCodePoints)||maxCodePoints<MIN_CODE_POINTS||maxCodePoints>MAX_TRAINING_CODE_POINTS)fail("maxCodePoints must be between 4000 and 6000.","INVALID_ARGUMENT");
 const overwrite=options.overwrite??parsed.overwrite??false;
 if(isWithin(REPOSITORY_ROOT,outputPath)||isWithin(REPOSITORY_ROOT,reportPath))fail("Profile and report must remain outside the repository.","OUTPUT_PATH_INSIDE_REPOSITORY");
 if(outputPath===reportPath)fail("Profile and provenance report must be separate files.","OUTPUT_PATH_COLLISION");
 const ownerRegistry=JSON.parse(await readFile(OWNER_ALLOWLIST,"utf8"));
 if(ownerRegistry?.policyId!==EXTERNAL_CORPUS_POLICY_ID||ownerRegistry.registryId!=="RUNTIME-30-LITERATURE-TRAINING-2026-12-05"||ownerRegistry.trainingAllowed!==true||ownerRegistry.rawTextPersistenceAllowed!==false||ownerRegistry.rawTextUploadedAllowed!==false||ownerRegistry.rawTextCommittedAllowed!==false||ownerRegistry.requiredLanguageCount!==30||ownerRegistry.sources?.length!==30)fail("Canonical owner training allowlist is invalid.","SOURCE_REGISTRY_INVALID");
 if(EXPECTED_LANGUAGES.some((language,index)=>ownerRegistry.sources[index]?.languageBase!==language))fail("Canonical owner training allowlist language sequence is invalid.","SOURCE_LANGUAGE_COVERAGE_INVALID");
 const allowedSources=new Map(ownerRegistry.sources.map(source=>[source.sourceId,source]));
 if(allowedSources.size!==30)fail("Canonical owner training allowlist contains duplicate or missing source IDs.","SOURCE_REGISTRY_INVALID");
 const accumulator=createCharacterNgramAccumulator();
 const sourceRows=[];
 const probeSamples=new Map();
 const languageSeen=new Set();
 const runtimeProbe=dependencies.runtimeProfileProbe??processLanguageDocument;
 const runtimeOptions={
  maxCodePoints,
  onAcquiredSample:async(source,sample,acquired)=>{
   const canonicalSource=allowedSources.get(source?.sourceId);
   if(!canonicalSource||JSON.stringify(canonicalSource)!==JSON.stringify(source))fail("Source is not an exact entry of the owner allowlist.","SOURCE_NOT_ALLOWLISTED");
   if(!assertApprovedTrainingSource(source))fail("Source rights/provenance validation failed.","SOURCE_NOT_ALLOWLISTED");
   if(languageSeen.has(source.languageBase))fail("Duplicate source language: "+source.languageBase,"DUPLICATE_SOURCE_LANGUAGE");
   if(!EXPECTED_LANGUAGES.includes(source.languageBase)||!source.iso6393)fail("Source language or ISO 639-3 code missing.","SOURCE_LANGUAGE_INVALID");
   const license=source.collectionLicense??source.workLicense;
   if(!license)fail("Source license missing.","SOURCE_LICENSE_MISSING");
   const sampleCodePoints=Array.from(sample).length;
   if(sampleCodePoints<MIN_CODE_POINTS||sampleCodePoints>maxCodePoints||acquired.sampledCodePoints!==sampleCodePoints)fail("Sample length or provenance count mismatch for "+source.languageBase,"SOURCE_SAMPLE_SIZE_INVALID");
   const sampleHash=sha256(new TextEncoder().encode(sample));
   sourceRows.push(sourceMetadata(source,{...acquired,sampleSha256:sampleHash}));
   const codePoints=Array.from(sample);
   for(let offset=0,chunkIndex=0;offset<codePoints.length;offset+=RECORD_CHUNK_CODE_POINTS,chunkIndex++){
    const chunk=codePoints.slice(offset,offset+RECORD_CHUNK_CODE_POINTS).join("");
    if(chunk.length===0)continue;
    addCharacterNgramRecord(accumulator,{
     languageBase:source.languageBase,
     sourceLanguageCode:source.iso6393,
     text:chunk,
     source:source.sourceId,
     license
    });
   }
   const probe=Array.from(sample).slice(0,Math.min(2000,Array.from(sample).length)).join("");
   probeSamples.set(source.languageBase,probe);
   languageSeen.add(source.languageBase);
  }
 };
 const validation=await (dependencies.validateImpl??validateApprovedLiteratureRuntime30)({maxCodePoints}, {
  ...dependencies.validationDependencies,
  onAcquiredSample:runtimeOptions.onAcquiredSample
 });
 if(validation.languagesRuntimeValidated!==30||validation.languagesWithTemporaryText!==30||validation.trainingPerformed!==false)fail("Source ingestion did not complete the 30-language validation pass.","RUNTIME30_ACQUISITION_INCOMPLETE");
 if(languageSeen.size!==30||sourceRows.length!==30||accumulator.languages.size!==30)fail("Training input coverage is not exactly 30/30.","RUNTIME30_TRAINING_COVERAGE_INCOMPLETE");
 for(let index=0;index<EXPECTED_LANGUAGES.length;index++){
  if(sourceRows[index]?.languageBase!==EXPECTED_LANGUAGES[index])fail("Training source order/coverage mismatch.","RUNTIME30_TRAINING_COVERAGE_INVALID");
 }
 const metadataCanonical=JSON.stringify(sourceRows);
 const provenanceSha256=sha256(metadataCanonical);
 const profile=finalizeCharacterNgramModel(accumulator,{alpha:0.1,manifestSha256:provenanceSha256});
 const profileJson=JSON.stringify(profile,null,2)+"\n";
 const profileSha256=sha256(profileJson);
 const profileBytes=Buffer.byteLength(profileJson,"utf8");
 const runtimeProfileChecks=[];
 for(const languageBase of EXPECTED_LANGUAGES){
  const probeText=probeSamples.get(languageBase);
  if(typeof probeText!=="string"||probeText.length===0)fail("Missing transient runtime probe for "+languageBase,"RUNTIME_PROFILE_PROBE_MISSING");
  const result=runtimeProbe({
   projectId:"runtime30-trained-profile-validation",
   documentId:"runtime30-profile-"+languageBase,
   revision:1,
   fileName:"transient-profile-probe.txt",
   bytes:new TextEncoder().encode(probeText),
   languageTag:languageBase,
   characterNgramProfileJson:profileJson,
   characterNgramProfileSha256:profileSha256
  });
  if(!result||!["complete","partial"].includes(result.status)||!Array.isArray(result.characterNgramEvidenceProfiles)||result.characterNgramEvidenceProfiles.length===0)fail("Trained profile was not consumed by runtime for "+languageBase,"RUNTIME_PROFILE_NOT_CONSUMED");
  const evidence=result.characterNgramEvidenceProfiles.map(item=>item?.evidence?.status);
  if(evidence.some(status=>status!=="complete"))fail("Profile evidence did not complete for "+languageBase,"RUNTIME_PROFILE_EVIDENCE_INCOMPLETE");
  runtimeProfileChecks.push({languageBase,status:result.status,profileEvidenceBlocks:evidence.length,evidenceStatusCounts:{complete:evidence.length}});
  probeSamples.delete(languageBase);
 }
 if(profile.languageCount!==30||profile.totalRecords<120||!profile.languages.every(item=>item.recordCount>=4))fail("Derived profile coverage or record counts are invalid.","RUNTIME_PROFILE_SHAPE_INVALID");
 if(profileBytes>64*1024*1024)fail("Derived profile exceeds the runtime's 64 MiB validation limit.","RUNTIME_PROFILE_TOO_LARGE");
 const report={
  schemaVersion:"runtime30-authorized-literature-training-report/1.0.0",
  status:"trained-and-runtime-verified",
  policyId:EXTERNAL_CORPUS_POLICY_ID,
  registryId:"RUNTIME-30-LITERATURE-TRAINING-2026-12-05",
  trainingExecuted:true,
  trainingKind:"statistical-character-ngram-profile",
  modelType:profile.modelType,
  targetLanguages:30,
  languagesTrained:profile.languageCount,
  recordsUsedForTraining:profile.totalRecords,
  totalSampledCodePoints:sourceRows.reduce((sum,row)=>sum+row.sampledCodePoints,0),
  totalRawSourceBytes:sourceRows.reduce((sum,row)=>sum+row.rawSourceBytes,0),
  provenanceSha256,
  profileSha256,
  profileBytes,
  profileNgramOrders:profile.ngramOrders,
  runtimeProfileChecks,
  runtimeProfileLanguagesVerified:runtimeProfileChecks.length,
  neuralModelTrained:false,
  independentGoldValidation:false,
  independentHumanReview:false,
  productIncorporation:false,
  rawTextPersisted:false,
  rawTextPrinted:false,
  rawTextUploaded:false,
  rawTextCommitted:false,
  literalNgramStringsStored:false,
  sources:sourceRows,
  acquisitionRuntimeLayerCoverage:validation.layerCoverage,
  limitations:[
   "This is a statistical hashed Unicode character n-gram profile, not a neural model or LLM.",
   "It supplies orthographic likelihood evidence only; it does not itself learn morphology, syntax, contextual semantics, semantic relations, idioms, pragmatics or cultural competence.",
   "One literary work per language does not represent dialect, period, genre or register diversity.",
   "Indonesian text is derived from OCR and has not received independent transcription review.",
   "Runtime profile checks prove format acceptance and evidence execution, not language identification accuracy or linguistic acceptance."
  ]
 };
 const reportJson=JSON.stringify(report,null,2)+"\n";
 await writePrivateFile(outputPath,profileJson,overwrite);
 try{await writePrivateFile(reportPath,reportJson,overwrite);}
 catch(error){await rm(outputPath,{force:true});throw error;}
 return {
  status:report.status,
  trainingKind:report.trainingKind,
  languagesTrained:report.languagesTrained,
  recordsUsedForTraining:report.recordsUsedForTraining,
  totalSampledCodePoints:report.totalSampledCodePoints,
  profileSha256,
  profileBytes,
  runtimeProfileLanguagesVerified:report.runtimeProfileLanguagesVerified,
  outputPath,
  reportPath,
  rawTextPersisted:false,
  rawTextUploaded:false,
  neuralModelTrained:false,
  independentGoldValidation:false
 };
}
export function approvedTrainingUsage(){
 return [
  "Entrenamiento estadístico privado RUNTIME-30 usando únicamente las 30 fuentes CC0/dominio público permitidas:",
  "  npm run train:approved-literature-runtime30 --prefix 1 -- --max-code-points=4000 --output=RUTA_PRIVADA/runtime30-profile.json",
  "La salida contiene hashes de n-gramas y frecuencias, nunca texto fuente ni n-gramas literales.",
  "El perfil se verifica con processLanguageDocument en los 30 idiomas; no es un modelo neuronal ni gold lingüístico."
 ].join("\n");
}
async function main(){
 const options=parseApprovedTrainingOptions(process.argv.slice(2));
 if(options.help){process.stdout.write(approvedTrainingUsage()+"\n");return;}
 const result=await trainApprovedLiteratureRuntime30(options);
 process.stdout.write(JSON.stringify(result,null,2)+"\n");
}
if(process.argv[1]&&pathToFileURL(path.resolve(process.argv[1])).href===import.meta.url){
 main().catch(error=>{
  process.stderr.write(JSON.stringify({code:error?.code??"runtime30-training-error",message:String(error?.message??error)})+"\n");
  process.exitCode=1;
 });
}
