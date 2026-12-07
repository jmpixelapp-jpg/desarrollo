#!/usr/bin/env node
import {createHash} from "node:crypto";
import {access,mkdir,readFile,rename,rm,writeFile} from "node:fs/promises";
import path from "node:path";
import {tmpdir} from "node:os";
import {fileURLToPath,pathToFileURL} from "node:url";
import {processLanguageDocument,trainRuntime30NeuralModel,evaluateRuntime30NeuralModel,evaluateRuntime30NeuralVocabularyCoverage,parseRuntime30NeuralCheckpoint,serializeRuntime30NeuralCheckpoint,trainRuntime30SpecialistCorpusProfiles,createRuntime30EngineBundle,analyzeWithRuntime30Engines,createRuntime30EngineRequest,resolveLanguageTag} from "../dist/index.js";
import {
  createCharacterNgramAccumulator,
  addCharacterNgramRecord,
  finalizeCharacterNgramModel,
  mergeCharacterNgramModels,
  scoreTextWithCharacterNgramProfiles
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
const MAX_TRAINING_CODE_POINTS=120000;
const RECORD_CHUNK_CODE_POINTS=1000;
const MIN_CODE_POINTS=4000;
const MIN_SOURCE_CODE_POINTS=16;
const NEURAL_MAX_CUMULATIVE_EXAMPLES=2_000_000;
const DEFAULT_NEURAL_EPOCHS=2;
export function resolveRuntime30NeuralEpochs(rawValue=process.env.RUNTIME30_NEURAL_EPOCHS){
 if(rawValue===undefined||rawValue===null||rawValue==="")return DEFAULT_NEURAL_EPOCHS;
 const epochs=Number(rawValue);
 if(!Number.isInteger(epochs)||epochs<1||epochs>20)fail("RUNTIME30_NEURAL_EPOCHS must be an integer between 1 and 20.","INVALID_NEURAL_EPOCHS");
 return epochs;
}
const NEURAL_INITIAL_EXAMPLE_BUDGET=1_500_000;
// Reserve substantially more code points per language/script than the original 128-slot pilot.
const NEURAL_MAX_VOCABULARY=8192;
const sha256=value=>createHash("sha256").update(value).digest("hex");
const fail=(message,code="RUNTIME30_TRAINING_FAILED")=>{throw Object.assign(new Error(message),{code});};
function isWithin(parent,candidate){
 const relative=path.relative(path.resolve(parent),path.resolve(candidate));
 return relative===""||(relative!==".."&&!relative.startsWith(".."+path.sep)&&!path.isAbsolute(relative));
}
export function parseApprovedTrainingOptions(args){
 let output=DEFAULT_OUTPUT,maxCodePoints=DEFAULT_MAX_CODE_POINTS,overwrite=false,help=false,resumeNeuralCheckpointPath=null,resumeCheckpointBundlePath=null;
 const seen=new Set();
 for(const arg of args){
  if(arg==="--overwrite"){if(overwrite)fail("Duplicate --overwrite option.","INVALID_ARGUMENT");overwrite=true;continue;}
  if(arg==="--help"){help=true;continue;}
  const match=/^--(output|max-code-points|resume-neural-checkpoint|resume-checkpoint-bundle)=(.*)$/u.exec(arg);
  if(!match||seen.has(match[1]))fail("Unsupported or duplicate option: "+arg,"INVALID_ARGUMENT");
  seen.add(match[1]);
  if(match[1]==="output")output=path.resolve(match[2]);
  else if(match[1]==="resume-neural-checkpoint")resumeNeuralCheckpointPath=path.resolve(match[2]);
  else if(match[1]==="resume-checkpoint-bundle")resumeCheckpointBundlePath=path.resolve(match[2]);
  else maxCodePoints=Number(match[2]);
 }
 if(!Number.isSafeInteger(maxCodePoints)||maxCodePoints<MIN_CODE_POINTS||maxCodePoints>MAX_TRAINING_CODE_POINTS)fail("max-code-points must be between 4000 and 120000.","INVALID_ARGUMENT");
 if(!output||path.extname(output).toLowerCase()!==".json")fail("Output must be a .json file.","INVALID_ARGUMENT");
 if(isWithin(REPOSITORY_ROOT,output)||[resumeNeuralCheckpointPath,resumeCheckpointBundlePath].some(value=>value&&isWithin(REPOSITORY_ROOT,value)))fail("Profiles and checkpoints must remain outside the Git repository.","OUTPUT_PATH_INSIDE_REPOSITORY");
 if([resumeNeuralCheckpointPath,resumeCheckpointBundlePath].some(value=>value&&path.extname(value).toLowerCase()!==".json"))fail("Resume checkpoint must be a .json file.","INVALID_ARGUMENT");
 if(resumeNeuralCheckpointPath&&resumeCheckpointBundlePath)fail("Choose either a neural checkpoint or a complete checkpoint bundle, not both.","INVALID_ARGUMENT");
 return Object.freeze({outputPath:output,reportPath:output.replace(/\.json$/iu,".report.json"),resumeNeuralCheckpointPath,resumeCheckpointBundlePath,maxCodePoints,overwrite,help});
}
/**
 * Deterministic interleaved holdout: reserve every fourth contiguous block.
 * This samples the beginning, middle and end of each work instead of testing
 * only the final quarter. The held-out code points never enter either trainer.
 */
export function splitRuntime30TrainingHoldout(codePoints, holdoutEvery=4, blockCount=16){
 if(!Array.isArray(codePoints)||codePoints.length<4)fail("A split requires at least four code points.","RUNTIME_HOLDOUT_SPLIT_INVALID");
 if(!Number.isInteger(holdoutEvery)||holdoutEvery<2||!Number.isInteger(blockCount)||blockCount<holdoutEvery||blockCount>64||blockCount%holdoutEvery!==0)fail("Holdout split configuration is invalid.","RUNTIME_HOLDOUT_SPLIT_INVALID");
 const training=[],holdout=[],trainingSegments=[],holdoutSegments=[];
 for(let block=0;block<blockCount;block++){
  const start=Math.floor(block*codePoints.length/blockCount);
  const end=Math.floor((block+1)*codePoints.length/blockCount);
  const segment=Object.freeze(codePoints.slice(start,end));
  const isHoldout=block%holdoutEvery===holdoutEvery-1;
  const target=isHoldout?holdout:training;
  const targetSegments=isHoldout?holdoutSegments:trainingSegments;
  target.push(...segment);
  targetSegments.push(segment);
 }
 if(training.length===0||holdout.length===0||training.length+holdout.length!==codePoints.length)fail("Training/holdout split lost or omitted code points.","RUNTIME_HOLDOUT_SPLIT_INVALID");
 if(trainingSegments.flat().join("")!==training.join("")||holdoutSegments.flat().join("")!==holdout.join(""))fail("Training/holdout segment boundaries are inconsistent.","RUNTIME_HOLDOUT_SPLIT_INVALID");
 return Object.freeze({
  training:Object.freeze(training),holdout:Object.freeze(holdout),
  trainingSegments:Object.freeze(trainingSegments),holdoutSegments:Object.freeze(holdoutSegments),
  trainingCodePoints:training.length,holdoutCodePoints:holdout.length,blockCount,holdoutEvery
 });
}
function sourceMetadata(source,acquired){
 return {
  languageBase:source.languageBase,
  iso6393:source.iso6393,
  languageName:source.languageName,
  locale:source.locale??source.expectedLanguage??source.languageBase,
  sourceId:source.sourceId,
  title:acquired.title??source.title,
  author:acquired.author??source.author,
  firstEditionYear:acquired.firstEditionYear??null,
  sourceType:source.sourceType,
  workLicense:source.workLicense,
  collectionLicense:source.collectionLicense??null,
  jurisdiction:source.rightsJurisdiction??"United States",
  sourceUrl:acquired.sourceUrl,
  rightsProofUrl:acquired.proofUrl,
  sourceProofUrl:acquired.sourceProofUrl??null,
  recordCount:acquired.recordCount??null,
  rawSourceSha256:acquired.rawSha256,
  normalizedTextSha256:acquired.textSha256,
  sampleSha256:acquired.sampleSha256,
  rawSourceBytes:acquired.rawBytes,
  sampledCodePoints:acquired.sampledCodePoints,
  trainingCodePoints:acquired.trainingCodePoints,
  holdoutCodePoints:acquired.holdoutCodePoints,
  ocr:acquired.ocr??null
 };
}
export function classifyRuntime30WorkSplit(source){
 if(source?.sourceType!=="eltec-rom-xml")return "within-work";
 const match=/^eltec-rom-rom(\d{3})$/u.exec(String(source.sourceId??""));
 if(!match)fail("ELTeC Romanian work source ID is not canonical.","SOURCE_MANIFEST_MISMATCH");
 return Number(match[1])%5===0?"whole-work-holdout":"whole-work-training";
}
export function capRuntime30NeuralTrainingDocuments(documents,maxCodePointBudget){
 if(!Array.isArray(documents)||documents.length===0||!Number.isSafeInteger(maxCodePointBudget)||maxCodePointBudget<1){
  fail("Neural sampling requires documents and a positive integer code-point budget.","NEURAL_SAMPLING_INVALID");
 }
 const grouped=new Map();
 for(const document of documents){
  const bucket=grouped.get(document.sourceId)??[];
  bucket.push(document);
  grouped.set(document.sourceId,bucket);
 }
 const perSourceBudget=Math.floor(maxCodePointBudget/grouped.size);
 if(perSourceBudget<2)fail("Remaining neural training budget cannot represent every new source version.","NEURAL_TRAINING_CAPACITY_EXHAUSTED");
 const selected=[];
 let codePointsUsed=0;
 for(const [sourceId,sourceDocuments] of grouped){
  const sourceStart=selected.length;
  const perDocumentBudget=Math.max(2,Math.floor(perSourceBudget/sourceDocuments.length));
  for(const document of sourceDocuments){
   const points=Array.from(document.text);
   const take=Math.min(points.length,perDocumentBudget);
   if(take<2)continue;
   const start=Math.floor((points.length-take)/2);
   const text=points.slice(start,start+take).join("");
   selected.push({...document,text});
   codePointsUsed+=take;
  }
  if(selected.length===sourceStart){
   fail("Neural sampling omitted a new source version.","NEURAL_SAMPLING_SOURCE_DROPPED");
  }
 }
 if(codePointsUsed>maxCodePointBudget)fail("Balanced neural sampling exceeded its cumulative code-point budget.","NEURAL_SAMPLING_BUDGET_EXCEEDED");
 return Object.freeze({
  documents:selected,
  sourceCount:grouped.size,
  codePointsUsed,
  perSourceBudget
 });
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
 if(!Number.isSafeInteger(maxCodePoints)||maxCodePoints<MIN_CODE_POINTS||maxCodePoints>MAX_TRAINING_CODE_POINTS)fail("maxCodePoints must be between 4000 and 120000.","INVALID_ARGUMENT");
 const overwrite=options.overwrite??parsed.overwrite??false;
 if(isWithin(REPOSITORY_ROOT,outputPath)||isWithin(REPOSITORY_ROOT,reportPath))fail("Profile and report must remain outside the repository.","OUTPUT_PATH_INSIDE_REPOSITORY");
 if(outputPath===reportPath)fail("Profile and provenance report must be separate files.","OUTPUT_PATH_COLLISION");
 const ownerRegistry=JSON.parse(await readFile(OWNER_ALLOWLIST,"utf8"));
 let previousCheckpointBundle=null;
 let previousNeuralCheckpoint=null;
 let previousStatisticalProfile=null;
 if(options.resumeCheckpointBundlePath){
  previousCheckpointBundle=JSON.parse(await readFile(options.resumeCheckpointBundlePath,"utf8"));
  if(previousCheckpointBundle?.schema!=="runtime30-private-checkpoint-bundle/1"||
     !Array.isArray(previousCheckpointBundle.sourceLedger)||
     previousCheckpointBundle.sourceLedger.some(item=>typeof item?.sourceVersionId!=="string"||!item.sourceVersionId)||
     previousCheckpointBundle.statisticalProfile?.schemaVersion!=="unicode-character-ngram-profile/1.1.0"||
     previousCheckpointBundle.statisticalProfile?.modelType!=="hashed-unicode-character-ngram-frequency-profile"||
     !Array.isArray(previousCheckpointBundle.statisticalProfile?.languages)||
     previousCheckpointBundle.statisticalProfile.languages.length!==30||
     !previousCheckpointBundle.neuralCheckpoint||
     previousCheckpointBundle.specialistCheckpoint?.schema!=="runtime30-specialist-corpus-pretraining/1.3.0"||
     previousCheckpointBundle.specialistCheckpoint?.languagesTrained!==30||
     previousCheckpointBundle.specialistCheckpoint?.layersTrained?.length!==9)fail("Private checkpoint bundle schema or required engine snapshots are invalid.","CHECKPOINT_BUNDLE_INVALID");
  previousNeuralCheckpoint=parseRuntime30NeuralCheckpoint(JSON.stringify(previousCheckpointBundle.neuralCheckpoint));
  previousStatisticalProfile=previousCheckpointBundle.statisticalProfile;
  const bundleLedger=[...new Set(previousCheckpointBundle.sourceLedger.map(item=>item.sourceVersionId))].sort();
  const neuralLedger=[...previousNeuralCheckpoint.sourceIds].sort();
  const statisticalLedger=[...new Set(previousStatisticalProfile.languages.flatMap(language=>language.sources??[]))].sort();
  if(JSON.stringify(bundleLedger)!==JSON.stringify(neuralLedger)||JSON.stringify(bundleLedger)!==JSON.stringify(statisticalLedger)){
   fail("Private checkpoint bundle source ledgers disagree across statistical, neural and source registry snapshots.","CHECKPOINT_BUNDLE_LEDGER_MISMATCH");
  }
 }else if(options.resumeNeuralCheckpointPath){
  previousNeuralCheckpoint=parseRuntime30NeuralCheckpoint(await readFile(options.resumeNeuralCheckpointPath,"utf8"));
 }
 if(ownerRegistry?.policyId!==EXTERNAL_CORPUS_POLICY_ID||ownerRegistry.registryId!=="RUNTIME-30-LITERATURE-TRAINING-2026-12-05"||ownerRegistry.neuralTrainingPolicyId!=="OWNER-RUNTIME30-NEURAL-TRAINING-2026-12-06"||ownerRegistry.neuralTrainingAllowed!==true||ownerRegistry.neuralCheckpointCreationAllowed!==true||ownerRegistry.neuralCheckpointPublicArtifactsAllowed!==false||ownerRegistry.neuralCheckpointRepositoryCommitAllowed!==false||ownerRegistry.trainingAllowed!==true||ownerRegistry.rawTextPersistenceAllowed!==false||ownerRegistry.rawTextUploadedAllowed!==false||ownerRegistry.rawTextCommittedAllowed!==false||ownerRegistry.requiredLanguageCount!==30||!Array.isArray(ownerRegistry.sources)||ownerRegistry.sources.length<30)fail("Canonical owner training allowlist is invalid.","SOURCE_REGISTRY_INVALID");
 const sourceIds=ownerRegistry.sources.map(source=>source.sourceId);
 const sourceLanguages=ownerRegistry.sources.map(source=>source.languageBase);
 const allowedSources=new Map(ownerRegistry.sources.map(source=>[source.sourceId,source]));
 if(allowedSources.size!==ownerRegistry.sources.length||sourceIds.some(id=>typeof id!=="string"||id.length===0))fail("Canonical owner training allowlist contains duplicate or missing source IDs.","SOURCE_REGISTRY_INVALID");
 const presentLanguages=new Set(sourceLanguages);
 if(EXPECTED_LANGUAGES.some(language=>!presentLanguages.has(language))||sourceLanguages.some(language=>!EXPECTED_LANGUAGES.includes(language)))fail("Canonical owner training allowlist must cover the 30 target languages and may contain multiple works per language.","SOURCE_LANGUAGE_COVERAGE_INVALID");
 const accumulator=createCharacterNgramAccumulator();
 const sourceRows=[];
 const neuralTrainingDocuments=[];
 const specialistTrainingDocuments=[];
 const neuralHoldoutDocuments=[];
 const eltecRomHoldoutDocuments=[];
 const probeSamples=new Map();
 const holdoutSamples=new Map();
 const languageSeen=new Set();
 const languageSampleCodePoints=new Map();
 const eltecRomTrainingWorkIds=[];
 const eltecRomHoldoutWorkIds=[];
 const eltecRomHoldoutVersionIds=[];
 const runtimeProbe=dependencies.runtimeProfileProbe??processLanguageDocument;
 const runtimeOptions={
  maxCodePoints,
  onAcquiredSample:async(source,sample,acquired)=>{
   const canonicalSource=allowedSources.get(source?.sourceId);
   if(!canonicalSource||JSON.stringify(canonicalSource)!==JSON.stringify(source))fail("Source is not an exact entry of the owner allowlist.","SOURCE_NOT_ALLOWLISTED");
   if(!assertApprovedTrainingSource(source))fail("Source rights/provenance validation failed.","SOURCE_NOT_ALLOWLISTED");
   if(!EXPECTED_LANGUAGES.includes(source.languageBase)||!source.iso6393)fail("Source language or ISO 639-3 code missing.","SOURCE_LANGUAGE_INVALID");
   const license=source.collectionLicense??source.workLicense;
   if(!license)fail("Source license missing.","SOURCE_LICENSE_MISSING");
   const sampleCodePoints=Array.from(sample).length;
   if(sampleCodePoints<MIN_SOURCE_CODE_POINTS||sampleCodePoints>maxCodePoints||acquired.sampledCodePoints!==sampleCodePoints)fail("Sample length or provenance count mismatch for "+source.languageBase,"SOURCE_SAMPLE_SIZE_INVALID");
   languageSampleCodePoints.set(source.languageBase,(languageSampleCodePoints.get(source.languageBase)??0)+sampleCodePoints);
   const sampleHash=sha256(new TextEncoder().encode(sample));
   const codePoints=Array.from(sample);
   const partition=classifyRuntime30WorkSplit(source);
   const wholeWorkHoldout=partition==="whole-work-holdout";
   const wholeWorkTraining=partition==="whole-work-training";
   const split=partition==="within-work"?splitRuntime30TrainingHoldout(codePoints):null;
   const trainingCodePoints=split?split.training:(wholeWorkHoldout?[]:codePoints);
   const holdoutCodePoints=split?split.holdout:(wholeWorkHoldout?codePoints:[]);
   sourceRows.push(sourceMetadata(source,{
    ...acquired,
    sampleSha256:sampleHash,
    trainingCodePoints:trainingCodePoints.length,
    holdoutCodePoints:holdoutCodePoints.length
   }));
   const sourceVersionId=source.sourceId+"@"+sampleHash+"@"+sha256(license).slice(0,16);
   const trainingSegments=split?split.trainingSegments:(wholeWorkTraining?[codePoints]:[]);
   for(const segment of trainingSegments){
    const segmentText=segment.join("");
    const trainingDocument={sourceId:sourceVersionId,languageTag:source.languageBase,text:segmentText};
    neuralTrainingDocuments.push(trainingDocument);
    specialistTrainingDocuments.push(trainingDocument);
   }
   let heldOutSegments=split?split.holdoutSegments.map(segment=>segment.join("")):[];
   if(wholeWorkHoldout){
    heldOutSegments=[sample];
    eltecRomHoldoutDocuments.push({sourceId:sourceVersionId+"@whole-work-holdout",languageTag:source.languageBase,text:sample});
    eltecRomHoldoutWorkIds.push(source.sourceId);
    eltecRomHoldoutVersionIds.push(sourceVersionId);
   }else if(wholeWorkTraining){
    eltecRomTrainingWorkIds.push(source.sourceId);
   }else{
    for(const segmentText of heldOutSegments){
     neuralHoldoutDocuments.push({sourceId:sourceVersionId,languageTag:source.languageBase,text:segmentText});
    }
   }
   const probe=trainingSegments[0]?.slice(0,2000).join("")??"";
   if((partition==="within-work"&&(probe.length===0||heldOutSegments.length===0))||
      (wholeWorkHoldout&&heldOutSegments.length===0)||
      (wholeWorkTraining&&probe.length===0)||
      heldOutSegments.some(segment=>segment.length===0)){
    fail("Training/holdout split is empty for "+source.languageBase,"RUNTIME_HOLDOUT_SPLIT_INVALID");
   }
   if(probe.length>0){
    const existingProbe=probeSamples.get(source.languageBase)??"";
    probeSamples.set(source.languageBase,(existingProbe+"\n"+probe).slice(0,12000));
   }
   if(heldOutSegments.length>0){
    const existingHoldout=holdoutSamples.get(source.languageBase)??[];
    holdoutSamples.set(source.languageBase,[...existingHoldout,...heldOutSegments]);
   }
   languageSeen.add(source.languageBase);
   dependencies.onProgress?.(Object.freeze({
    event:"source-acquired-and-validated",
    languageBase:source.languageBase,
    sourceId:source.sourceId,
    sampledCodePoints:sampleCodePoints,
    rawSourceBytes:acquired.rawBytes,
    sourceSha256:acquired.rawSha256,
    trainingCodePoints:trainingCodePoints.length,
    holdoutCodePoints:holdoutCodePoints.length,
    acquiredLanguageCount:languageSeen.size,
    targetLanguageCount:30
   }));
  }
 };
 const validation=await (dependencies.validateImpl??validateApprovedLiteratureRuntime30)({maxCodePoints}, {
  ...dependencies.validationDependencies,
  onProgress:dependencies.onProgress,
  onAcquiredSample:runtimeOptions.onAcquiredSample
 });
 if(validation.languagesRuntimeValidated!==30||validation.trainingPerformed!==false)fail("Source ingestion did not complete the 30-language validation pass.","RUNTIME30_ACQUISITION_INCOMPLETE");
 if(languageSeen.size!==30||sourceRows.length!==validation.worksAcquired||sourceRows.some(row=>!allowedSources.has(row.sourceId)))fail("Training input coverage does not match the successfully acquired authorized source set.","RUNTIME30_TRAINING_COVERAGE_INCOMPLETE");
 const eltecRomTrainSet=new Set(eltecRomTrainingWorkIds);
 if(eltecRomHoldoutWorkIds.some(sourceId=>eltecRomTrainSet.has(sourceId)))fail("ELTeC Romanian train/holdout work identities overlap.","RUNTIME_HOLDOUT_SOURCE_LEAKAGE");
 if(eltecRomTrainingWorkIds.length+eltecRomHoldoutWorkIds.length!==sourceRows.filter(row=>row.sourceType==="eltec-rom-xml").length)fail("ELTeC Romanian work partition omitted an acquired work.","RUNTIME_HOLDOUT_SPLIT_INVALID");
 if(eltecRomTrainingWorkIds.length>0&&eltecRomHoldoutWorkIds.length===0)fail("ELTeC Romanian source set has no whole-work holdout.","RUNTIME_HOLDOUT_SPLIT_INVALID");
 if(!Array.isArray(validation.sourceFailures)||validation.sourceFailures.some(item=>!allowedSources.has(item.sourceId)||!/^SOURCE_HTTP_5\d\d$/u.test(item.errorCode)))fail("Acquisition quarantine contains an unapproved source or failure class.","RUNTIME30_SOURCE_FAILURE_REPORT_INVALID");
 const currentSourceVersionIds=new Set(sourceRows.map(row=>{
  const source=allowedSources.get(row.sourceId);
  const license=source?.collectionLicense??source?.workLicense??"";
  return row.sourceId+"@"+row.sampleSha256+"@"+sha256(license).slice(0,16);
 }));
 const previousVersionIds=new Set([
  ...(previousCheckpointBundle?.sourceLedger??[]).map(item=>item?.sourceVersionId).filter(value=>typeof value==="string"),
  ...(previousNeuralCheckpoint?.sourceIds??[]),
  ...(previousStatisticalProfile?.languages??[]).flatMap(language=>language?.sources??[])
 ]);
 const previouslyTrainedHoldoutWorks=[...previousVersionIds].filter(sourceVersionId=>eltecRomHoldoutVersionIds.includes(sourceVersionId));
 if(previouslyTrainedHoldoutWorks.length>0){
  previousNeuralCheckpoint=null;
  previousStatisticalProfile=null;
  previousCheckpointBundle=null;
  previousVersionIds.clear();
  dependencies.onProgress?.(Object.freeze({event:"checkpoint-reset-document-holdout-policy-changed",staleSourceVersions:previouslyTrainedHoldoutWorks.length,reason:"ELTeC works reserved for independent whole-document holdout were present in the prior training ledger"}));
 }
 const staleCheckpointSources=[...previousVersionIds].filter(sourceVersionId=>!currentSourceVersionIds.has(sourceVersionId));
 if(staleCheckpointSources.length>0){
  previousNeuralCheckpoint=null;
  previousStatisticalProfile=null;
  previousCheckpointBundle=null;
  dependencies.onProgress?.(Object.freeze({event:"checkpoint-reset-source-set-changed",staleSourceVersions:staleCheckpointSources.length,reason:"a previously trained source was removed, changed, or had its license identity changed; old aggregates cannot be subtracted safely"}));
 }
 const previousStatisticalSourceIds=new Set((previousStatisticalProfile?.languages??[]).flatMap(language=>language.sources??[]));
 for(const document of specialistTrainingDocuments){
  if(previousStatisticalSourceIds.has(document.sourceId))continue;
  const sourceId=document.sourceId.slice(0,document.sourceId.indexOf("@"));
  const source=allowedSources.get(sourceId);
  if(!source)fail("Versioned statistical training document is not in the owner allowlist.","SOURCE_NOT_ALLOWLISTED");
  const characters=Array.from(document.text);
  for(let offset=0;offset<characters.length;offset+=RECORD_CHUNK_CODE_POINTS){
   const chunk=characters.slice(offset,offset+RECORD_CHUNK_CODE_POINTS).join("");
   if(!chunk)continue;
   addCharacterNgramRecord(accumulator,{
    languageBase:source.languageBase,
    sourceLanguageCode:source.iso6393,
    text:chunk,
    source:document.sourceId,
    license:source.collectionLicense??source.workLicense
   });
  }
 }
 for(const languageBase of EXPECTED_LANGUAGES){
  if((languageSampleCodePoints.get(languageBase)??0)<MIN_CODE_POINTS)fail("Combined training text is insufficient for "+languageBase,"LANGUAGE_TEXT_TOO_SHORT");
 }
 const observedSourceIds=new Set(sourceRows.map(row=>row.sourceId));
 if(observedSourceIds.size!==sourceRows.length||sourceRows.some(row=>!allowedSources.has(row.sourceId)))fail("Training contains a duplicate or non-allowlisted source.","RUNTIME30_TRAINING_SOURCE_COVERAGE_INCOMPLETE");
 if(EXPECTED_LANGUAGES.some(language=>!languageSeen.has(language)))fail("One or more target languages have no acquired training source.","RUNTIME30_TRAINING_COVERAGE_INCOMPLETE");
 const metadataCanonical=JSON.stringify(sourceRows);
 const provenanceSha256=sha256(metadataCanonical);
 let profile;
 if(accumulator.totalRecords>0){
  const deltaProfile=finalizeCharacterNgramModel(accumulator,{alpha:0.1,manifestSha256:provenanceSha256});
  profile=previousStatisticalProfile
   ?mergeCharacterNgramModels(previousStatisticalProfile,deltaProfile,{manifestSha256:provenanceSha256})
   :deltaProfile;
 }else if(previousStatisticalProfile){
  profile={...previousStatisticalProfile,manifestSha256:provenanceSha256};
 }else{
  fail("No statistical source records were available for either a first training or a checkpoint delta.","STATISTICAL_TRAINING_EMPTY");
 }
 if(profile.languageCount!==30||profile.languages.length!==30||EXPECTED_LANGUAGES.some(language=>!profile.languages.some(item=>item.languageBase===language))){
  fail("Merged statistical checkpoint does not cover all 30 required languages.","STATISTICAL_TRAINING_COVERAGE_INCOMPLETE");
 }
 const profileJson=JSON.stringify(profile,null,2)+"\n";
 const profileSha256=sha256(profileJson);
 const profileBytes=Buffer.byteLength(profileJson,"utf8");
 dependencies.onProgress?.(Object.freeze({event:"statistical-profile-trained",languageCount:profile.languageCount,trainingRecords:profile.totalRecords,profileSha256,profileBytes}));
 const previousNeuralSources=new Set(previousNeuralCheckpoint?.sourceIds??[]);
 const unseenNeuralDocuments=neuralTrainingDocuments.filter(document=>!previousNeuralSources.has(document.sourceId));
 dependencies.onProgress?.(Object.freeze({
  event:"neural-training-started",
  languageCount:30,
  trainingDocuments:unseenNeuralDocuments.length,
  contiguousSequencesPerLanguage:12,
  contextWindowSize:8
 }));
 const neuralCodePointBudget=previousNeuralCheckpoint
  ?NEURAL_MAX_CUMULATIVE_EXAMPLES-previousNeuralCheckpoint.training.examples
  :NEURAL_INITIAL_EXAMPLE_BUDGET;
 const sampledNeural=unseenNeuralDocuments.length>0
  ?capRuntime30NeuralTrainingDocuments(unseenNeuralDocuments,neuralCodePointBudget)
  :{documents:[],sourceCount:0,codePointsUsed:0,perSourceBudget:0};
 const selectedNeuralDocuments=sampledNeural.documents;
 dependencies.onProgress?.(Object.freeze({event:"neural-training-sample-selected",sourceCount:sampledNeural.sourceCount,codePointsUsed:sampledNeural.codePointsUsed,codePointBudget:neuralCodePointBudget,policy:"balanced-by-source; one contiguous center window per interleaved source block; source and block boundaries preserved"}));
 const neuralCheckpoint=previousNeuralCheckpoint&&unseenNeuralDocuments.length===0
  ?Object.freeze({...previousNeuralCheckpoint,manifestSha256:provenanceSha256})
  :trainRuntime30NeuralModel(selectedNeuralDocuments,{
   authorizedSourceIds:new Set(selectedNeuralDocuments.map(document=>document.sourceId)),
   manifestSha256:provenanceSha256,
   seed:30120626,
   epochs:resolveRuntime30NeuralEpochs(),
   learningRate:0.02,
   embeddingSize:8,
   maxVocabulary:NEURAL_MAX_VOCABULARY,
   ...(previousNeuralCheckpoint?{initialCheckpoint:previousNeuralCheckpoint}:{})
  });
 neuralTrainingDocuments.length=0;
 selectedNeuralDocuments.length=0;
 const neuralHoldoutEvaluation=evaluateRuntime30NeuralModel(neuralCheckpoint,neuralHoldoutDocuments);
 const neuralHoldoutVocabularyCoverage=evaluateRuntime30NeuralVocabularyCoverage(neuralCheckpoint,neuralHoldoutDocuments);
 const eltecRomEvaluationSourceIds=new Set(eltecRomHoldoutDocuments.map(document=>document.sourceId));
 const eltecRomDocumentHoldoutEvaluation=eltecRomHoldoutDocuments.length>0
  ?evaluateRuntime30NeuralModel(neuralCheckpoint,eltecRomHoldoutDocuments,{authorizedEvaluationSourceIds:eltecRomEvaluationSourceIds,requireDisjointSources:true})
  :null;
 const eltecRomDocumentHoldoutVocabularyCoverage=eltecRomHoldoutDocuments.length>0
  ?evaluateRuntime30NeuralVocabularyCoverage(neuralCheckpoint,eltecRomHoldoutDocuments,{authorizedEvaluationSourceIds:eltecRomEvaluationSourceIds,requireDisjointSources:true})
  :null;
 dependencies.onProgress?.(Object.freeze({event:"neural-training-completed",languageCount:neuralCheckpoint.languageTags.length,trainingExamples:neuralCheckpoint.training.examples,epochs:neuralCheckpoint.epochs,finalLoss:neuralCheckpoint.training.finalLoss,holdoutExamples:neuralHoldoutEvaluation.examples,holdoutNll:neuralHoldoutEvaluation.meanNegativeLogLikelihood}));
 neuralHoldoutDocuments.length=0;
 const previousSpecialistLedger=new Set((previousCheckpointBundle?.sourceLedger??[]).map(item=>item.sourceVersionId));
 const sourceLedgerUnchanged=Boolean(previousCheckpointBundle)&&previousSpecialistLedger.size===currentSourceVersionIds.size&&[...currentSourceVersionIds].every(sourceVersionId=>previousSpecialistLedger.has(sourceVersionId));
 let specialistCorpusCheckpoint;
 let specialistTrainingMode;
 if(sourceLedgerUnchanged){
  specialistCorpusCheckpoint=previousCheckpointBundle.specialistCheckpoint;
  specialistTrainingMode="reused-unchanged-checkpoint";
  dependencies.onProgress?.(Object.freeze({event:"specialist-corpus-checkpoint-reused",languageCount:30,layerCount:9,documentsTrained:specialistCorpusCheckpoint.documentsTrained}));
 }else{
  dependencies.onProgress?.(Object.freeze({event:"specialist-corpus-training-started",languageCount:30,trainingDocuments:specialistTrainingDocuments.length,layers:["morphology","syntax","grammatical-relations","semantics","semantic-relations","pragmatics","cultural-pragmatics","idioms","ambiguity"],trainingMode:"self-supervised-distributional-pretraining"}));
  specialistCorpusCheckpoint=trainRuntime30SpecialistCorpusProfiles(specialistTrainingDocuments);
  specialistTrainingMode=previousCheckpointBundle?"full-corpus-rebuild-after-source-expansion":"initial-full-corpus-rebuild";
 }
 specialistTrainingDocuments.length=0;
 if(specialistCorpusCheckpoint.languagesTrained!==30||specialistCorpusCheckpoint.layersTrained.length!==9||specialistCorpusCheckpoint.languages.some(language=>Object.values(language.layers).some(layer=>layer.observations===0)))fail("Specialist corpus pretraining did not cover all nine layers in all 30 languages.","SPECIALIST_CORPUS_TRAINING_INCOMPLETE");
 const specialistCheckpointJson=JSON.stringify(specialistCorpusCheckpoint,null,2)+"\n";
 const specialistCheckpointSha256=sha256(specialistCheckpointJson);
 const specialistCheckpointBytes=Buffer.byteLength(specialistCheckpointJson,"utf8");
 const specialistCheckpointPath=outputPath.replace(/\.json$/iu,".specialist-corpus-checkpoint.json");
 if(specialistCheckpointPath===outputPath||specialistCheckpointPath===reportPath)fail("Specialist checkpoint path collides with another private output.","OUTPUT_PATH_COLLISION");
 dependencies.onProgress?.(Object.freeze({event:"specialist-corpus-training-completed",languageCount:specialistCorpusCheckpoint.languagesTrained,documentCount:specialistCorpusCheckpoint.documentsTrained,layersTrained:specialistCorpusCheckpoint.layersTrained,checkpointSha256:specialistCheckpointSha256,checkpointBytes:specialistCheckpointBytes}));
 const neuralCheckpointJson=serializeRuntime30NeuralCheckpoint(neuralCheckpoint)+"\n";
 const neuralCheckpointSha256=sha256(neuralCheckpointJson);
 const neuralCheckpointBytes=Buffer.byteLength(neuralCheckpointJson,"utf8");
 const neuralCheckpointPath=outputPath.replace(/\.json$/iu,".neural-checkpoint.json");
 const checkpointBundlePath=outputPath.replace(/\.json$/iu,".checkpoint-bundle.json");
 if([neuralCheckpointPath,checkpointBundlePath,specialistCheckpointPath].some(target=>target===outputPath||target===reportPath)||new Set([outputPath,reportPath,neuralCheckpointPath,specialistCheckpointPath,checkpointBundlePath]).size!==5)fail("Private checkpoint paths collide with another output.","OUTPUT_PATH_COLLISION");
 const checkpointBundle={
  schema:"runtime30-private-checkpoint-bundle/1",
  sourceLedger:sourceRows.map(row=>{
   const source=allowedSources.get(row.sourceId);
   const license=source?.collectionLicense??source?.workLicense??"";
   return {sourceVersionId:row.sourceId+"@"+row.sampleSha256+"@"+sha256(license).slice(0,16),sourceId:row.sourceId,languageBase:row.languageBase,sampleSha256:row.sampleSha256,license};
  }).sort((a,b)=>a.sourceVersionId<b.sourceVersionId?-1:a.sourceVersionId>b.sourceVersionId?1:0),
  statisticalProfile:profile,
  neuralCheckpoint,
  specialistCheckpoint:specialistCorpusCheckpoint
 };
 const checkpointBundleJson=JSON.stringify(checkpointBundle,null,2)+"\n";
 const checkpointBundleSha256=sha256(checkpointBundleJson);
 const checkpointBundleBytes=Buffer.byteLength(checkpointBundleJson,"utf8");
 const perLanguageHoldout=[];
 const confusionCounts=new Map();
 let holdoutTop1Correct=0,holdoutTop3Correct=0,holdoutRecordsScored=0,top1MarginTotal=0;
 for(const languageBase of EXPECTED_LANGUAGES){
  const heldOutSegments=holdoutSamples.get(languageBase);
  if(!Array.isArray(heldOutSegments)||heldOutSegments.length<4||heldOutSegments.length%4!==0||heldOutSegments.some(segment=>typeof segment!=="string"||segment.length===0))fail("Missing same-work holdout segments for "+languageBase,"RUNTIME_HOLDOUT_SAMPLE_MISSING");
  const weightedScores=new Map();
  let totalHoldoutWeight=0;
  for(const segment of heldOutSegments){
   const weight=Array.from(segment).length;
   const segmentScores=scoreTextWithCharacterNgramProfiles(profile,segment)
    .filter(candidate=>Number.isFinite(candidate.score));
   if(segmentScores.length!==30)fail("Holdout scorer did not rank all 30 language profiles for "+languageBase,"RUNTIME_HOLDOUT_SCORING_INCOMPLETE");
   for(const candidate of segmentScores){
    weightedScores.set(candidate.languageBase,(weightedScores.get(candidate.languageBase)??0)+candidate.score*weight);
   }
   totalHoldoutWeight+=weight;
  }
  const ranked=[...weightedScores.entries()]
   .map(([languageBase,weightedScore])=>({languageBase,score:weightedScore/totalHoldoutWeight}))
   .sort((left,right)=>right.score-left.score||left.languageBase.localeCompare(right.languageBase));
  if(ranked.length!==30||!Number.isFinite(totalHoldoutWeight)||totalHoldoutWeight===0)fail("Holdout scorer did not rank all 30 language profiles for "+languageBase,"RUNTIME_HOLDOUT_SCORING_INCOMPLETE");
  const top=ranked[0],runnerUp=ranked[1],expected=ranked.find(candidate=>candidate.languageBase===languageBase);
  if(!top||!runnerUp||!expected)fail("Holdout ranking omitted a required language score for "+languageBase,"RUNTIME_HOLDOUT_SCORING_INCOMPLETE");
  const top1=top.languageBase===languageBase;
  const top3=ranked.slice(0,3).some(candidate=>candidate.languageBase===languageBase);
  const top1Margin=top.score-runnerUp.score;
  const expectedScoreGap=top.score-expected.score;
  if(!Number.isFinite(top1Margin)||top1Margin<0||!Number.isFinite(expectedScoreGap)||expectedScoreGap<0)
    fail("Holdout ranking margins are invalid for "+languageBase,"RUNTIME_HOLDOUT_MARGIN_INVALID");
  if(top1)holdoutTop1Correct++;
  if(top3)holdoutTop3Correct++;
  holdoutRecordsScored++;
  top1MarginTotal+=top1Margin;
  const confusionKey=languageBase+"->"+top.languageBase;
  confusionCounts.set(confusionKey,(confusionCounts.get(confusionKey)??0)+1);
  perLanguageHoldout.push({
   languageBase,
   rankedTop1:top.languageBase,
   correctTop1:top1,
   correctTop3:top3,
   rankOfExpectedLanguage:ranked.findIndex(candidate=>candidate.languageBase===languageBase)+1,
   top1Score:Number(top.score.toFixed(8)),
   runnerUpScore:Number(runnerUp.score.toFixed(8)),
   top1ScoreMargin:Number(top1Margin.toFixed(8)),
   expectedLanguageScore:Number(expected.score.toFixed(8)),
   expectedLanguageScoreGap:Number(expectedScoreGap.toFixed(8))
  });
  holdoutSamples.delete(languageBase);
 }
 const withinWorkHoldoutEvaluation={
  status:holdoutRecordsScored===30?"complete":"partial",
  method:"interleaved-16-contiguous-blocks-reserving-every-fourth-block-with-boundary-preservation",
  scope:"same-source interleaved internal holdout; not independent external gold",
  scoreInterpretation:"unnormalized ranking diagnostics; score margins are not calibrated probabilities or confidence",
  recordsEvaluated:holdoutRecordsScored,
  languagesEvaluated:perLanguageHoldout.length,
  top1Accuracy:Number((holdoutTop1Correct/Math.max(1,holdoutRecordsScored)).toFixed(6)),
  top3Recall:Number((holdoutTop3Correct/Math.max(1,holdoutRecordsScored)).toFixed(6)),
  meanTop1ScoreMargin:Number((top1MarginTotal/Math.max(1,holdoutRecordsScored)).toFixed(8)),
  confusionPairs:[...confusionCounts.entries()].map(([pair,count])=>{
   const [expectedLanguage,predictedLanguage]=pair.split("->");
   return {expectedLanguage,predictedLanguage,count};
  }).sort((left,right)=>left.expectedLanguage.localeCompare(right.expectedLanguage)||left.predictedLanguage.localeCompare(right.predictedLanguage)),
  perLanguage:perLanguageHoldout,
  independentGoldValidation:false,
  languageAssignmentCount:0,
  rawTextStored:false,
  rawTextPrinted:false
 };
 const runtimeProfileChecks=[];
 const runtimeEngineBundleChecks=[];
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
  if(evidence.some(status=>status!=="complete"&&status!=="partial"))fail("Profile evidence was rejected or unavailable for "+languageBase+": "+JSON.stringify(evidence),"RUNTIME_PROFILE_EVIDENCE_INCOMPLETE");
  const evidenceStatusCounts=evidence.reduce((counts,status)=>{
   counts[status]=(counts[status]??0)+1;
   return counts;
  },{});
  runtimeProfileChecks.push({
   languageBase,
   status:result.status,
   profileEvidenceBlocks:evidence.length,
   evidenceStatusCounts,
   evidenceCoverageStatus:evidence.some(status=>status==="partial")?"partial":"complete"
  });
  const engineBundle=createRuntime30EngineBundle({
   statistical:{profileJson,profileSha256,projectId:"runtime30-trained-bundle",documentId:"runtime30-"+languageBase,revision:1},
   neuralCheckpoint
  });
  const engineRequest=createRuntime30EngineRequest({
   text:probeText.slice(0,1500),
   languageTag:languageBase,
   requestedLayers:["orthography","morphology","syntax","grammatical-relations","semantics","semantic-relations","pragmatics","idioms","cultural-pragmatics","ambiguity"]
  });
  const engineResult=await analyzeWithRuntime30Engines(engineBundle,engineRequest);
  const requiredEngines=["statistical","neural","linguistic-specialist"];
  const executedAll=requiredEngines.every(engine=>engineResult.executedEngines.includes(engine));
  if(!engineResult.executedEngines.includes("statistical")||!engineResult.executedEngines.includes("neural"))
   fail("Trained statistical/neural engine bundle was not consumed by runtime for "+languageBase,"RUNTIME_ENGINE_BUNDLE_NOT_CONSUMED");
  const engineEvidenceCounts={};
  const specialistLayerStatuses={};
  for(const item of engineResult.evidence){
   engineEvidenceCounts[item.engine]=(engineEvidenceCounts[item.engine]??0)+1;
   if(item.engine==="linguistic-specialist"){
    const statuses=specialistLayerStatuses[item.layer]??{};
    statuses[item.status]=(statuses[item.status]??0)+1;
    specialistLayerStatuses[item.layer]=statuses;
   }
  }
  runtimeEngineBundleChecks.push({
   languageBase,
   status:engineResult.status,
   executedEngines:engineResult.executedEngines,
   allThreeEnginesExecuted:executedAll,
   failureCount:engineResult.failures.length,
   evidenceCount:engineResult.evidence.length,
   engineEvidenceCounts,
   specialistLayerStatuses,
   reconciliationStatus:engineResult.reconciliation.status
  });
  probeSamples.delete(languageBase);
 }
 if(profile.languageCount!==30||profile.totalRecords<sourceRows.length*3||!profile.languages.every(item=>item.recordCount>=3))fail("Derived profile coverage or record counts are invalid.","RUNTIME_PROFILE_SHAPE_INVALID");
 const runtimeEngineBundleLanguagesVerified=runtimeEngineBundleChecks.filter(item=>item.allThreeEnginesExecuted&&item.failureCount===0).length;
 if(profileBytes>64*1024*1024)fail("Derived profile exceeds the runtime's 64 MiB validation limit.","RUNTIME_PROFILE_TOO_LARGE");
 const sourceLocaleDeclaredLabels=Object.fromEntries(
  [...sourceRows.reduce((counts,row)=>{
   const label=row.locale??row.languageBase;
   counts.set(label,(counts.get(label)??0)+1);
   return counts;
  },new Map()).entries()].sort(([left],[right])=>left.localeCompare(right))
 );
 const sourceLocaleUnmappedLabels=Object.fromEntries(
  [...sourceRows.reduce((counts,row)=>{
   const declared=row.locale??row.languageBase;
   const resolution=resolveLanguageTag(declared);
   if(resolution.status!=="catalogued"&&declared!==row.languageBase){
    counts.set(declared,(counts.get(declared)??0)+1);
   }
   return counts;
  },new Map()).entries()].sort(([left],[right])=>left.localeCompare(right))
 );
 const sourceLocaleCoverage=Object.fromEntries(
  [...sourceRows.reduce((counts,row)=>{
   const resolution=resolveLanguageTag(row.locale??row.languageBase);
   const locale=resolution.status==="catalogued"?resolution.canonicalTag:row.languageBase;
   counts.set(locale,(counts.get(locale)??0)+1);
   return counts;
  },new Map()).entries()].sort(([left],[right])=>left.localeCompare(right))
 );
 const variantSourceLocaleTags=Object.keys(sourceLocaleCoverage).filter(tag=>
  sourceRows.some(row=>{
   const resolution=resolveLanguageTag(row.locale??row.languageBase);
   return (resolution.status==="catalogued"?resolution.canonicalTag:row.languageBase)===tag&&tag!==row.languageBase;
  })
 ).sort();
 const report={
  schemaVersion:"runtime30-authorized-literature-training-report/1.9.0",
  status:"trained-and-runtime-verified",
  policyId:EXTERNAL_CORPUS_POLICY_ID,
  registryId:"RUNTIME-30-LITERATURE-TRAINING-2026-12-05",
  trainingExecuted:true,
  trainingKind:"statistical-profile-neural-next-codepoint-and-nine-layer-specialist-self-supervised-pretraining",
  statisticalTrainingMode:previousStatisticalProfile?(accumulator.totalRecords>0?"incremental-delta-merged":"reused-unchanged-checkpoint"):"full-rebuild",
  statisticalNewSourceCount:[...accumulator.languages.values()].reduce((sum,bucket)=>sum+bucket.sources.size,0),
  neuralTrainingMode:previousNeuralCheckpoint?(unseenNeuralDocuments.length>0?"incremental-checkpoint-resume":"reused-unchanged-checkpoint"):"initial-training",
  neuralNewSourceCount:new Set(unseenNeuralDocuments.map(document=>document.sourceId)).size,
  neuralTrainingCodePointsUsed:sampledNeural.codePointsUsed,
  neuralTrainingSamplingPolicy:"balanced-by-source; contiguous center window per interleaved source block; cumulative cap 2000000 examples with 1500000 initial budget",
  specialistTrainingMode,
  checkpointBundlePath,
  checkpointBundleSha256,
  checkpointBundleBytes,
  checkpointBundleMustRemainPrivate:true,
  trainingComponents:["statistical-character-ngram-profile","position-aware-neural-next-codepoint-model","specialist-morphology-pretraining","specialist-syntax-pretraining","specialist-grammatical-relations-pretraining","specialist-semantic-context-pretraining","specialist-semantic-relations-pretraining","specialist-pragmatics-pretraining","specialist-cultural-pragmatics-pretraining","specialist-idiom-candidate-pretraining","specialist-ambiguity-context-pretraining"],
  specialistCorpusPretrainingTrained:true,
  specialistCorpusPretraining:{schema:specialistCorpusCheckpoint.schema,trainingMode:specialistCorpusCheckpoint.trainingMode,languagesTrained:specialistCorpusCheckpoint.languagesTrained,documentsTrained:specialistCorpusCheckpoint.documentsTrained,layersTrained:specialistCorpusCheckpoint.layersTrained,checkpointSha256:specialistCheckpointSha256,checkpointBytes:specialistCheckpointBytes,checkpointPath:specialistCheckpointPath,checkpointMustRemainPrivate:true,perLanguage:specialistCorpusCheckpoint.languages.map(language=>({languageTag:language.languageTag,documentCount:language.documentCount,tokenizationStrategy:language.tokenizationStrategy,tokenCount:language.tokenCount,sentenceCount:language.sentenceCount,layerObservations:Object.fromEntries(Object.entries(language.layers).map(([name,layer])=>[name,layer.observations]))}))},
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
  runtimeProfileEvidenceFullyCompleteLanguages:runtimeProfileChecks.filter(item=>item.evidenceCoverageStatus==="complete").length,
  runtimeProfileEvidencePartialLanguages:runtimeProfileChecks.filter(item=>item.evidenceCoverageStatus==="partial").length,
  runtimeEngineBundleChecks,
  runtimeEngineBundleLanguagesVerified,
  authorizedSourceCount:ownerRegistry.sources.length,
  worksAcquired:sourceRows.length,
  worksTrained:sourceRows.filter(row=>row.trainingCodePoints>0).length,
  eltecRomWorksReservedForIndependentHoldout:eltecRomHoldoutWorkIds.length,
  sourcesPerLanguage:Object.fromEntries(EXPECTED_LANGUAGES.map(language=>[language,sourceRows.filter(row=>row.languageBase===language).length])),
  trainedSourcesPerLanguage:Object.fromEntries(EXPECTED_LANGUAGES.map(language=>[language,sourceRows.filter(row=>row.languageBase===language&&row.trainingCodePoints>0).length])),
  sourceLocaleDeclaredLabels,
  sourceLocaleUnmappedLabels,
  sourceLocaleCoverage,
  sourceLocaleTags:Object.keys(sourceLocaleCoverage),
  variantSourceLocaleTags,
  variantTrainingStatus:"not-trained-separately; all corpus documents are assigned to their 30 base-language profiles",
  allThreeEnginesExecutedPerLanguage:runtimeEngineBundleLanguagesVerified===30,
  withinWorkHoldoutEvaluation,
  eltecRomDocumentHoldout:{
   strategy:"deterministic whole-work holdout: every fifth ROMnnn work ID is reserved entirely for evaluation",
   acquiredWorks:eltecRomTrainingWorkIds.length+eltecRomHoldoutWorkIds.length,
   trainingWorks:eltecRomTrainingWorkIds.length,
   holdoutWorks:eltecRomHoldoutWorkIds.length,
   disjointWorkIds:eltecRomHoldoutWorkIds.every(sourceId=>!eltecRomTrainSet.has(sourceId)),
   holdoutSourceIds:eltecRomHoldoutWorkIds
  },
  eltecRomIndependentNeuralEvaluation:eltecRomDocumentHoldoutEvaluation,
  eltecRomIndependentVocabularyCoverage:eltecRomDocumentHoldoutVocabularyCoverage,
  holdoutSplit:{
   strategy:"source-specific split: ELTeC-rom uses whole-work holdout; other approved works retain interleaved contiguous-block holdout",
   blockCount:16,holdoutEvery:4,trainingFraction:0.75,holdoutFraction:0.25,
   scope:"ELTeC-rom: entire works; other sources: within-work blocks",
   disjoint:true,
   sequenceBoundaryPolicy:"each contiguous block is a separate training record; held-out ELTeC novels are never supplied to gradient updates"
  },
  neuralModelTrained:true,
  neuralModel:{
   modelId:neuralCheckpoint.modelId,
   modelVersion:neuralCheckpoint.modelVersion,
   schema:neuralCheckpoint.schema,
   sourceCount:neuralCheckpoint.sourceIds.length,
   languageCount:neuralCheckpoint.languageTags.length,
   trainingExamples:neuralCheckpoint.training.examples,
   epochs:neuralCheckpoint.epochs,
   finalLoss:neuralCheckpoint.training.finalLoss,
   lossByEpoch:neuralCheckpoint.training.lossByEpoch,
   holdoutEvaluation:neuralHoldoutEvaluation,
   holdoutScope:"general evaluation uses interleaved blocks for sources without document-level reservation; ELTeC Romanian whole-novel holdout is evaluated separately with disjoint source IDs; neither is independent human gold",
   manifestSha256:neuralCheckpoint.manifestSha256,
   checkpointSha256:neuralCheckpointSha256,
   checkpointBytes:neuralCheckpointBytes,
   checkpointPath:neuralCheckpointPath,
   checkpointMustRemainPrivate:true
  },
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
   "The statistical component is a hashed Unicode character n-gram profile; the separate own neural component is a small position-aware next-codepoint predictor, not an LLM or general language model.",
   "Neither statistical nor next-codepoint neural prediction establishes morphology, syntax, contextual semantics, semantic relations, idioms, pragmatics or cultural competence; those layers depend on the specialist runtime and reviewed resources.",
   "This run now creates self-supervised distributional pretraining profiles for all nine specialist layers; these profiles are not reviewed linguistic annotations and are not activated as production parses until exact-language specialist resources receive the required review.",
   "The statistical profile covers the 30 target languages but not every language in the broader catalog; runtime evidence is therefore correctly marked partial rather than complete.",
   "The three-engine bundle is exercised on real source-derived probes; specialist layers without reviewed resources emit explicit unavailable/abstained evidence rather than invented analyses.",
   "One literary work per language does not represent dialect, period, genre or register diversity.",
   "Indonesian text is derived from OCR and has not received independent transcription review.",
   "Runtime profile checks prove format acceptance and evidence execution, not language identification accuracy or linguistic acceptance.",
   "The holdout reserves every fourth block across 16 contiguous blocks from the same single literary source per language; training and evaluation preserve each block boundary to avoid artificial cross-block n-grams or neural transitions. It remains an internal diagnostic, not independent gold or cross-source generalization."
  ]
 };
 const reportJson=JSON.stringify(report,null,2)+"\n";
 const written=[];
 try{
  await writePrivateFile(outputPath,profileJson,overwrite);written.push(outputPath);
  await writePrivateFile(neuralCheckpointPath,neuralCheckpointJson,overwrite);written.push(neuralCheckpointPath);
  await writePrivateFile(specialistCheckpointPath,specialistCheckpointJson,overwrite);written.push(specialistCheckpointPath);
  await writePrivateFile(checkpointBundlePath,checkpointBundleJson,overwrite);written.push(checkpointBundlePath);
  await writePrivateFile(reportPath,reportJson,overwrite);written.push(reportPath);
 }catch(error){
  for(const target of written)await rm(target,{force:true});
  throw error;
 }
 return {
  status:report.status,
  trainingKind:report.trainingKind,
  specialistCorpusPretrainingTrained:report.specialistCorpusPretrainingTrained,
  specialistLayersTrained:specialistCorpusCheckpoint.layersTrained,
  specialistLanguagesTrained:specialistCorpusCheckpoint.languagesTrained,
  specialistTokenizationByLanguage:specialistCorpusCheckpoint.languages.map(language=>({
   languageTag:language.languageTag,
   tokenizationStrategy:language.tokenizationStrategy,
   tokenCount:language.tokenCount,
   sentenceCount:language.sentenceCount
  })),
  specialistCheckpointPath,
  specialistCheckpointSha256,
  specialistCheckpointBytes,
  languagesTrained:report.languagesTrained,
  recordsUsedForTraining:report.recordsUsedForTraining,
  totalSampledCodePoints:report.totalSampledCodePoints,
  profileSha256,
  profileBytes,
  runtimeProfileLanguagesVerified:report.runtimeProfileLanguagesVerified,
  runtimeEngineBundleLanguagesVerified:report.runtimeEngineBundleLanguagesVerified,
  allThreeEnginesExecutedPerLanguage:report.allThreeEnginesExecutedPerLanguage,
  statisticalHoldoutTop1Accuracy:report.withinWorkHoldoutEvaluation.top1Accuracy,
  statisticalHoldoutTop3Recall:report.withinWorkHoldoutEvaluation.top3Recall,
  statisticalHoldoutLanguagesEvaluated:report.withinWorkHoldoutEvaluation.languagesEvaluated,
  statisticalHoldoutPerLanguage:report.withinWorkHoldoutEvaluation.perLanguage,
  neuralHoldoutExamples:neuralHoldoutEvaluation.examples,
  neuralHoldoutLanguagesEvaluated:neuralHoldoutEvaluation.languagesEvaluated,
  neuralHoldoutPerLanguage:neuralHoldoutEvaluation.perLanguage,
  specialistLayerCoverageByLanguage:report.runtimeEngineBundleChecks.map(item=>({languageBase:item.languageBase,executedEngines:item.executedEngines,failureCount:item.failureCount,layerStatuses:item.specialistLayerStatuses})),
  neuralHoldoutMeanNegativeLogLikelihood:neuralHoldoutEvaluation.meanNegativeLogLikelihood,
  neuralHoldoutVocabularyCoverage,
  trainingSequencesPerLanguage:12,
  trainingSequenceBoundaryPolicy:"each-contiguous-block-is-a-separate-training-record-and-neural-sequence",
  outputPath,
  reportPath,
  neuralCheckpointPath,
  checkpointBundlePath,
  checkpointBundleSha256,
  checkpointBundleBytes,
  sourceLocaleDeclaredLabels:report.sourceLocaleDeclaredLabels,
  sourceLocaleUnmappedLabels:report.sourceLocaleUnmappedLabels,
  sourceLocaleCoverage:report.sourceLocaleCoverage,
  sourceLocaleTags:report.sourceLocaleTags,
  variantSourceLocaleTags:report.variantSourceLocaleTags,
  variantTrainingStatus:report.variantTrainingStatus,
  statisticalTrainingMode:report.statisticalTrainingMode,
  statisticalNewSourceCount:report.statisticalNewSourceCount,
  neuralTrainingMode:report.neuralTrainingMode,
  specialistTrainingMode:report.specialistTrainingMode,
  neuralNewSourceCount:report.neuralNewSourceCount,
  neuralCheckpointSha256,
  neuralCheckpointBytes,
  neuralTrainingExamples:neuralCheckpoint.training.examples,
   neuralVocabularyLimit:NEURAL_MAX_VOCABULARY,
   neuralVocabularySize:neuralCheckpoint.vocabulary.length,
  neuralTrainingCodePointsUsed:report.neuralTrainingCodePointsUsed,
  neuralTrainingSamplingPolicy:report.neuralTrainingSamplingPolicy,
  neuralModelSchema:neuralCheckpoint.schema,
  neuralContextWindowSize:neuralCheckpoint.contextWindowSize,
  neuralLanguagesTrained:neuralCheckpoint.languageTags.length,
  rawTextPersisted:false,
  rawTextUploaded:false,
  neuralModelTrained:true,
  independentGoldValidation:false
 };
}
export function approvedTrainingUsage(){
 return [
  "Entrenamiento estadístico, neuronal y lingüístico especializado privado RUNTIME-30 usando todas las obras CC0/dominio público verificadas de la allowlist ampliable:",
  "  npm run train:approved-literature-runtime30 --prefix 1 -- --max-code-points=4000 --output=RUTA_PRIVADA/runtime30-profile.json",
   "  npm run train:approved-literature-runtime30 --prefix 1 -- --resume-checkpoint-bundle=RUTA_PRIVADA/runtime30-checkpoint-bundle.json --output=RUTA_PRIVADA/runtime30-profile.json",
  "Se generan perfil estadístico, checkpoint neuronal posicional, checkpoint privado de preentrenamiento autosupervisado de las nueve capas especialistas y reporte; todos se escriben fuera del repositorio con permisos privados.",
  "El bundle ejecuta los tres motores en los 30 idiomas y genera un checkpoint privado de preentrenamiento autosupervisado para las nueve capas especialistas.",
  "Los perfiles especialistas son señales de distribución extraídas del corpus; no son anotaciones lingüísticas revisadas ni se activan como análisis de producción sin revisión lingüística exacta por idioma.",
  "El modelo neuronal sigue siendo un predictor de siguiente punto de código, no un LLM; las capas especialistas sin recursos exactos revisados deben abstenerse."
 ].join("\n");
}
async function main(){
 const options=parseApprovedTrainingOptions(process.argv.slice(2));
 if(options.help){process.stdout.write(approvedTrainingUsage()+"\n");return;}
 const result=await trainApprovedLiteratureRuntime30(options,{onProgress:event=>process.stdout.write(JSON.stringify(event)+"\n")});
 process.stdout.write(JSON.stringify(result,null,2)+"\n");
}
if(process.argv[1]&&pathToFileURL(path.resolve(process.argv[1])).href===import.meta.url){
 main().catch(error=>{
  process.stderr.write(JSON.stringify({code:error?.code??"runtime30-training-error",message:String(error?.message??error)})+"\n");
  process.exitCode=1;
 });
}
