#!/usr/bin/env node
/**
 * Standalone DATA-30 neural motor baseline.
 * It trains only on the project-owned original-writing corpus in 2/.
 * No Area 3 runtime, contract, source bridge or external text is imported.
 */
import { createHash } from "node:crypto";
import { chmod, lstat, mkdir, readFile, readdir, realpath, writeFile } from "node:fs/promises";
import { dirname, isAbsolute, join, relative, resolve, sep } from "node:path";
import { fileURLToPath } from "node:url";
import { homedir } from "node:os";
import { assertArea2CommonVoicePreparedRecords,assertArea2IndicCorpV2PreparedRecords,assertArea2TatoebaPreparedRecords } from "./external-training-source-policy.mjs";
import { prepareIndicCorpV2TrainingCorpus,INDICCORP_V2_COMMIT,INDICCORP_V2_SOURCE_ID } from "./prepare-indiccorp-v2-training-corpus.mjs";
import { loadArea2SourceCorpusTargetCatalog } from "./source-corpus-target-catalog.mjs";
import { encodeMultilingualSubwordText,trainMultilingualSubwordTokenizer } from "./multilingual-subword-tokenizer.mjs";
import { encodeNeuralSubwordDocuments,encodeNeuralSubwordTrainingDocuments,trainNeuralSubwordLanguageModel,evaluateNeuralSubwordLanguageModel,evaluateNeuralSubwordLanguageModelGroups,
 serializeNeuralSubwordLanguageModel,trainNeuralSubwordTransformer,evaluateNeuralSubwordTransformer,
 evaluateNeuralSubwordTransformerGroups,generateNeuralSubwordTransformerText,serializeNeuralSubwordTransformer
} from "./neural-subword-language-model.mjs";
import { createNeuralTrainingCheckpointStore } from "./neural-training-checkpoint-store.mjs";
const HERE=dirname(fileURLToPath(import.meta.url)),DEFAULT_PROJECT_ROOT=resolve(HERE,"../..");
export const EXPECTED_DOCUMENT_COUNT=1940;


export async function loadData30IndicCorpV2TrainingDocuments({enabled=false,targetCatalog,ownedDocuments=[],prepareImpl=prepareIndicCorpV2TrainingCorpus}={}){
 if(!enabled)return {documents:[],receipt:{status:"not-enabled",datasetId:INDICCORP_V2_SOURCE_ID,documentsRead:0,documentsAccepted:0,duplicatesSkipped:0,languageCounts:{},trainingOnly:true}};
 const targets=targetCatalog??await loadArea2SourceCorpusTargetCatalog();
 const prepared=await prepareImpl();
 invariant(prepared?.report?.datasetId===INDICCORP_V2_SOURCE_ID&&prepared.report.datasetVersion===INDICCORP_V2_COMMIT&&
  prepared.report.license==="cc0-1.0"&&prepared.report.evaluationUse===false,
  "IndicCorpV2 preparation receipt does not match the pinned CC0 train-only source.");
 assertArea2IndicCorpV2PreparedRecords(prepared.documents,{minDocumentsPerLanguage:32});
 const allowed=new Map(targets.targets.map(x=>[x.languageTag,x.baseLanguage]));
 const seenIds=new Set(),seenTexts=new Set();
 for(const d of ownedDocuments){
  const tag=d.variantTag??d.variant;
  seenIds.add(d.documentId);
  seenTexts.add(tag+":"+sha256(String(d.text).normalize("NFC")));
 }
 const documents=[],languageCounts={};let duplicatesSkipped=0;
 for(const [index,r] of prepared.documents.entries()){
  const where="IndicCorpV2 record "+(index+1);
  invariant(allowed.get(r.variant)===r.language&&r.variant===r.language,
   where+" does not map to an exact base-language DATA-30 target tag.");
  const text=String(r.text).normalize("NFC"),key=r.variant+":"+sha256(text);
  if(seenIds.has(r.documentId)||seenTexts.has(key)){duplicatesSkipped++;continue;}
  seenIds.add(r.documentId);seenTexts.add(key);
  documents.push({text,language:r.language,variant:r.variant,split:"train",
   documentId:r.documentId,sourceId:INDICCORP_V2_SOURCE_ID,sourceVersion:INDICCORP_V2_COMMIT,
   sourceLicense:"cc0-1.0",provenanceId:r.sourceRecordId});
  languageCounts[r.language]=(languageCounts[r.language]??0)+1;
 }
 invariant(documents.length>0,"IndicCorpV2 has no unique training records after project/external overlap filtering.");
 return {documents,receipt:{status:"loaded-pinned-cc0-train-only",datasetId:INDICCORP_V2_SOURCE_ID,
  datasetVersion:INDICCORP_V2_COMMIT,documentsRead:prepared.documents.length,documentsAccepted:documents.length,
  duplicatesSkipped,languageCounts:Object.fromEntries(Object.entries(languageCounts).sort()),
  targetLanguages:Object.keys(languageCounts).sort(),trainingOnly:true,evaluationSplitChanged:false,
  sourceTextPersistedInReport:false}};
}

const MAX_COMMON_VOICE_FEED_BYTES=512*1024*1024;
export async function loadData30CommonVoiceTrainingFeed({feedPath,root=DEFAULT_PROJECT_ROOT,targetCatalog,ownedDocuments=[]}={}){
 if(!feedPath)return {documents:[],receipt:{status:"not-configured",datasetId:null,documentsRead:0,documentsAccepted:0,duplicatesSkipped:0,languageCounts:{},variantCounts:{}}};
 const targets=targetCatalog??await loadArea2SourceCorpusTargetCatalog(),repoRoot=resolve(root);
 const requested=resolve(repoRoot,feedPath),info=await lstat(requested);
 invariant(!info.isSymbolicLink()&&info.isFile()&&info.size>0&&info.size<=MAX_COMMON_VOICE_FEED_BYTES,
  "Common Voice feed must be a non-empty regular private JSONL file below 512 MiB.");
 const requestedParent=resolve(requested,"..");
 invariant(await realpath(requestedParent)===requestedParent,
  "Common Voice feed path must not traverse a symbolic-link parent.");
 const actual=await realpath(requested),parent=resolve(actual,".."),parentInfo=await lstat(parent),actualInfo=await lstat(actual);
 invariant(parentInfo.isDirectory()&&!parentInfo.isSymbolicLink()&&
  (process.platform==="win32"||(parentInfo.mode&0o077)===0),
  "Common Voice feed parent must be a private non-symlink directory.");
 invariant(!actualInfo.isSymbolicLink()&&actualInfo.isFile()&&
  (process.platform==="win32"||(actualInfo.mode&0o077)===0),
  "Common Voice feed file permissions must exclude group and other access.");
 const inRepo=within(repoRoot,actual),privateRoot=resolve(repoRoot,"2/.private-training-corpus");
 invariant(!inRepo||within(privateRoot,actual),
  "Common Voice feed inside the repository must stay under 2/.private-training-corpus.");
 const records=parseJsonl(await readFile(actual,"utf8"),"Common Voice private training feed");
 assertArea2CommonVoicePreparedRecords(records);
 const allowed=new Map(targets.targets.map(x=>[x.languageTag,x.baseLanguage]));
 const seenIds=new Set(),seenTexts=new Set();
 for(const d of ownedDocuments){
  const tag=d.variantTag??d.variant,base=d.baseLanguage??d.language;
  seenTexts.add(tag+":"+sha256(String(d.text).normalize("NFC")));
  seenIds.add(d.documentId);
 }
 const documents=[],languageCounts={},variantCounts={};let duplicatesSkipped=0;
 for(const [index,r] of records.entries()){
  const where="Common Voice record "+(index+1);
  invariant(r.datasetId==="mozilla-common-voice"&&r.datasetVersion==="v27.0"&&r.license==="cc0-1.0",
   where+" is not an approved CC0 v27.0 record.");
  invariant(allowed.get(r.languageTag)===r.baseLanguage,
   where+" does not map to an exact DATA-30 language tag.");
  invariant(typeof r.documentId==="string"&&r.documentId.length>0&&typeof r.sourceRecordId==="string"&&r.sourceRecordId.length>0,
   where+" has no stable source identity.");
  const text=String(r.text).normalize("NFC"),key=r.languageTag+":"+sha256(text);
  if(seenIds.has(r.documentId)||seenTexts.has(key)){duplicatesSkipped++;continue;}
  seenIds.add(r.documentId);seenTexts.add(key);
  documents.push({text,language:r.baseLanguage,variant:r.languageTag,split:"train",
   documentId:r.documentId,sourceId:"mozilla-common-voice",sourceVersion:"v27.0",
   sourceLicense:"cc0-1.0",provenanceId:r.sourceRecordId});
  languageCounts[r.baseLanguage]=(languageCounts[r.baseLanguage]??0)+1;
  variantCounts[r.languageTag]=(variantCounts[r.languageTag]??0)+1;
 }
 invariant(documents.length>0,"Common Voice feed has no unique records after project-corpus overlap filtering.");
 return {documents,receipt:{status:"loaded-private-cc0-training-only",datasetId:"mozilla-common-voice",
  datasetVersion:"v27.0",documentsRead:records.length,documentsAccepted:documents.length,
  duplicatesSkipped,languageCounts:Object.fromEntries(Object.entries(languageCounts).sort()),
  variantCounts:Object.fromEntries(Object.entries(variantCounts).sort()),
  textPublished:false,sourceTextPersistedInReport:false,evaluationSplitChanged:false}};
}


const MAX_TATOEBA_FEED_BYTES=512*1024*1024;
export async function loadData30TatoebaTrainingFeed({feedPath,root=DEFAULT_PROJECT_ROOT,targetCatalog,ownedDocuments=[]}={}) {
 if(!feedPath)return {documents:[],receipt:{status:"not-configured",datasetId:"tatoeba-cc0",documentsRead:0,documentsAccepted:0,duplicatesSkipped:0,languageCounts:{},variantCounts:{},trainingOnly:true}};
 const targets=targetCatalog??await loadArea2SourceCorpusTargetCatalog(),repoRoot=resolve(root);
 const requested=resolve(repoRoot,feedPath),info=await lstat(requested);
 invariant(!info.isSymbolicLink()&&info.isFile()&&info.size>0&&info.size<=MAX_TATOEBA_FEED_BYTES,
  "Tatoeba feed must be a non-empty regular private JSONL file below 512 MiB.");
 const parent=resolve(requested,"..");
 invariant(await realpath(parent)===parent,"Tatoeba feed path must not traverse a symbolic-link parent.");
 const actual=await realpath(requested),actualParent=resolve(actual,"..");
 const parentInfo=await lstat(actualParent),actualInfo=await lstat(actual);
 invariant(parentInfo.isDirectory()&&!parentInfo.isSymbolicLink()&&(process.platform==="win32"||(parentInfo.mode&0o077)===0),
  "Tatoeba feed parent must be a private non-symlink directory.");
 invariant(!actualInfo.isSymbolicLink()&&actualInfo.isFile()&&(process.platform==="win32"||(actualInfo.mode&0o077)===0),
  "Tatoeba feed file permissions must exclude group and other access.");
 const inRepo=within(repoRoot,actual),privateRoot=resolve(repoRoot,"2/.private-training-corpus");
 invariant(!inRepo||within(privateRoot,actual),"Tatoeba feed inside the repository must stay under 2/.private-training-corpus.");
 const records=parseJsonl(await readFile(actual,"utf8"),"Tatoeba private training feed");
 assertArea2TatoebaPreparedRecords(records);
 const allowed=new Map(targets.targets.map(x=>[x.languageTag,x.baseLanguage]));
 const seenIds=new Set(),seenTexts=new Set();
 for(const d of ownedDocuments){const tag=d.variantTag??d.variant;seenIds.add(d.documentId);seenTexts.add(tag+":"+sha256(String(d.text).normalize("NFC")));}
 const documents=[],languageCounts={},variantCounts={};let duplicatesSkipped=0;
 for(const [index,r] of records.entries()){
  invariant(allowed.get(r.languageTag)===r.baseLanguage,"Tatoeba record "+(index+1)+" does not map to an exact DATA-30 target tag.");
  const text=String(r.text).normalize("NFC"),key=r.languageTag+":"+sha256(text);
  if(seenIds.has(r.documentId)||seenTexts.has(key)){duplicatesSkipped++;continue;}
  seenIds.add(r.documentId);seenTexts.add(key);
  documents.push({text,language:r.baseLanguage,variant:r.languageTag,split:"train",documentId:r.documentId,
   sourceId:"tatoeba-cc0",sourceVersion:r.datasetVersion,sourceLicense:"cc0-1.0",provenanceId:r.sourceRecordId});
  languageCounts[r.baseLanguage]=(languageCounts[r.baseLanguage]??0)+1;
  variantCounts[r.languageTag]=(variantCounts[r.languageTag]??0)+1;
 }
 invariant(documents.length>0,"Tatoeba feed has no unique records after project/external overlap filtering.");
 return {documents,receipt:{status:"loaded-fresh-cc0-training-only",datasetId:"tatoeba-cc0",datasetVersion:records[0].datasetVersion,
  documentsRead:records.length,documentsAccepted:documents.length,duplicatesSkipped,
  languageCounts:Object.fromEntries(Object.entries(languageCounts).sort()),variantCounts:Object.fromEntries(Object.entries(variantCounts).sort()),
  textPublished:false,sourceTextPersistedInReport:false,evaluationSplitChanged:false,trainingOnly:true}};
}

const DATASET_ID="AREA2-DATA30-ORIGINAL-WRITTEN-CORPUS",AUTHORSHIP_CLASS="assistant-generated-original-project-writing";
function invariant(v,m){if(!v)throw new Error("DATA-30 standalone neural motor: "+m);}
function positiveIntegerOption(name,fallback,{min=1,max=100000}={}){
 const raw=process.env[name];
 if(raw===undefined||raw==="")return fallback;
 const value=Number(raw);
 invariant(Number.isSafeInteger(value)&&value>=min&&value<=max,
  name+" must be an integer between "+min+" and "+max+".");
 return value;
}
function sha256(v){return createHash("sha256").update(v,"utf8").digest("hex");}
function within(root,candidate){const rel=relative(root,candidate);return rel===""||(rel!==".."&&!rel.startsWith(".."+sep)&&!isAbsolute(rel));}
function coverage(docs){return {baseLanguages:new Set(docs.map(x=>x.baseLanguage??x.language)).size,variantTags:new Set(docs.map(x=>x.variantTag??x.variant)).size};}
function parseJsonl(content,label){const lines=content.split(/\r?\n/u).filter(Boolean);invariant(lines.length>0,label+" is empty.");
 return lines.map((line,i)=>{try{return JSON.parse(line);}catch{throw new SyntaxError(label+" has invalid JSON on line "+(i+1)+".");}});}
export async function loadData30OriginalDocuments({root=DEFAULT_PROJECT_ROOT,targetCatalog}={}){
 const targets=targetCatalog??await loadArea2SourceCorpusTargetCatalog(),dir=resolve(root,"2/data/original-written-corpus-30");
 const shards=(await readdir(dir)).filter(n=>/^written-corpus-30(?:-data\d+)?\.jsonl$/u.test(n)).sort();
 invariant(shards.length===15,"expected exactly 15 original-corpus shards.");
 const docs=[];for(const shard of shards)docs.push(...parseJsonl(await readFile(join(dir,shard),"utf8"),shard));
 invariant(docs.length===EXPECTED_DOCUMENT_COUNT,"expected exactly 1,940 original project documents.");
 const allowed=new Map(targets.targets.map(x=>[x.languageTag,x.baseLanguage])),ids=new Set(),hashes=new Set();
 for(const [i,d] of docs.entries()){
  const where="original document "+(i+1);
  invariant(d?.datasetId===DATASET_ID&&typeof d.documentId==="string"&&d.documentId.length>0&&!ids.has(d.documentId),where+" has a missing or duplicate ID.");ids.add(d.documentId);
  invariant(typeof d.baseLanguage==="string"&&typeof d.variantTag==="string"&&allowed.get(d.variantTag)===d.baseLanguage,where+" has a locale outside the exact 30/97 registry.");
  invariant(typeof d.text==="string"&&d.text.trim().length>0&&d.authorshipClass===AUTHORSHIP_CLASS&&d.humanAuthored===false&&
   d.thirdPartyContentUsed===false&&d.translationSource===null&&d.origin==="project-created"&&d.goldStatus==="not-gold"&&d.productIntakeEligible===false,
   where+" is not an eligible project-original non-gold training record.");
  const hash=sha256(d.text.normalize("NFC"));invariant(!hashes.has(hash),where+" duplicates another original text.");hashes.add(hash);
 }
 invariant(new Set(docs.map(x=>x.variantTag)).size===97&&new Set(docs.map(x=>x.baseLanguage)).size===30,
  "original project corpus does not cover all 30 base languages and 97 exact target tags.");
 for(const t of targets.targets)invariant(docs.some(x=>x.variantTag===t.languageTag),"original project corpus is missing exact target tag "+t.languageTag+".");
 return docs;
}
export function rebalanceData30OriginalWritingSplits(documents,targetCatalog){
 invariant(Array.isArray(documents)&&documents.length>0,"documents must be a non-empty array.");
 const tags=targetCatalog.targets.map(x=>x.languageTag),tagToBase=new Map(targetCatalog.targets.map(x=>[x.languageTag,x.baseLanguage]));
 const groups=new Map(tags.map(tag=>[tag,[]]));
 for(const d of documents){invariant(tagToBase.get(d.variantTag)===d.baseLanguage,"a document does not match its exact target variant.");groups.get(d.variantTag).push(d);}
 const output=[];
 for(const tag of tags){const rows=groups.get(tag);invariant(rows.length>=4,"variant "+tag+" needs at least four documents for train/validation/test.");
  const ordered=[...rows].sort((a,b)=>sha256(a.documentId).localeCompare(sha256(b.documentId))||a.documentId.localeCompare(b.documentId));
  const nTrain=Math.max(1,Math.floor(ordered.length*0.6)),nVal=Math.max(1,Math.floor(ordered.length*0.1));
  invariant(ordered.length-nTrain-nVal>=1,"variant "+tag+" has no independent test document after stratification.");
  for(const [i,d] of ordered.entries())output.push({...d,split:i<nTrain?"train":i<nTrain+nVal?"validation":"test"});
 }
 for(const split of ["train","validation","test"]){const rows=output.filter(x=>x.split===split),c=coverage(rows);
  invariant(c.baseLanguages===30&&c.variantTags===97,"stratified "+split+" partition does not cover all 30/97 targets.");}
 return output;
}
function summarizeSplit(rows){const langs={},tags={};for(const d of rows){langs[d.baseLanguage]=(langs[d.baseLanguage]??0)+1;tags[d.variantTag]=(tags[d.variantTag]??0)+1;}
 return {documents:rows.length,baseLanguageCount:new Set(rows.map(x=>x.baseLanguage)).size,exactVariantTagCount:new Set(rows.map(x=>x.variantTag)).size,
  documentsByLanguage:Object.fromEntries(Object.entries(langs).sort()),documentsByVariant:Object.fromEntries(Object.entries(tags).sort())};}
function summarizeMetric(m){const keys=["samples","crossEntropy","perplexity","nextTokenAccuracy","unknownTargets","targetUtf8Bytes","bitsPerByte"];
 return Object.fromEntries(keys.filter(k=>m[k]!==undefined).map(k=>[k,m[k]]));}
export function summarizeData30TrainingBalance(training){
 const available=training.availableSamplesByLanguage??{};
 const entries=Object.entries(available).sort(([a],[b])=>a.localeCompare(b));
 const localeCounts=training.localeCountByLanguage??{};
 const localeEntries=Object.entries(localeCounts).sort(([a],[b])=>a.localeCompare(b));
 const familyBucketCounts=training.sourceFamilyBucketCountByLanguage??{};
 const familyBucketEntries=Object.entries(familyBucketCounts).sort(([a],[b])=>a.localeCompare(b));
 invariant(entries.length===30&&entries.every(([,count])=>Number.isSafeInteger(count)&&count>=0),
  "training sample availability must cover exactly 30 base languages.");
 invariant(localeEntries.length===30&&localeEntries.every(([language,count])=>
  Number.isSafeInteger(count)&&count>=1&&Object.hasOwn(available,language)),
  "training locale counts must cover exactly the 30 base languages.");
 invariant(familyBucketEntries.length===30&&familyBucketEntries.every(([language,count])=>
  Number.isSafeInteger(count)&&count>=1&&Object.hasOwn(available,language)),
  "training source-family bucket counts must cover exactly the 30 base languages.");
 const values=entries.map(([,count])=>count),minimum=Math.min(...values),maximum=Math.max(...values);
 const perLocaleBucketCounts=training.sourceFamilyBalancingEnabled===true?familyBucketEntries:localeEntries;
 const localeQuota=Math.min(...perLocaleBucketCounts.map(([,count])=>
  count*training.configuredPerLocaleSampleLimit));
 const effectiveConfiguredQuota=Math.min(training.configuredPerLanguageSampleLimit,
  training.globalLanguageSampleBudget,localeQuota);
 return {
  baseLanguageCount:entries.length,
  selectedSamples:training.samples,
  commonLanguageSampleQuota:training.commonLanguageSampleQuota,
  globalLanguageSampleBudget:training.globalLanguageSampleBudget,
  availableSamplesByLanguage:Object.fromEntries(entries),
  localeCountByLanguage:Object.fromEntries(localeEntries),
  sourceFamilyBucketCountByLanguage:Object.fromEntries(familyBucketEntries),
  sourceFamilyBalancingEnabled:training.sourceFamilyBalancingEnabled===true,
  effectiveConfiguredQuotaPerLanguage:effectiveConfiguredQuota,
  minimumAvailableSamplesPerLanguage:minimum,
  maximumAvailableSamplesPerLanguage:maximum,
  languagesAtMinimumAvailability:entries.filter(([,count])=>count===minimum).map(([language])=>language),
  languagesAtMaximumAvailability:entries.filter(([,count])=>count===maximum).map(([language])=>language),
  quotaLimitedByCorpus:minimum<effectiveConfiguredQuota,
  configuredPerLocaleSampleLimit:training.configuredPerLocaleSampleLimit,
  configuredPerLanguageSampleLimit:training.configuredPerLanguageSampleLimit,
  configuredPerDocumentSampleLimit:training.configuredPerDocumentSampleLimit
 };
}
async function privateOutput(requested,root){const path=resolve(requested);
 await mkdir(path,{recursive:true,mode:0o700});await chmod(path,0o700);const info=await lstat(path);
 invariant(!info.isSymbolicLink()&&info.isDirectory(),"artifact output must be a real private directory.");
 const actual=await realpath(path);invariant(!within(resolve(root),actual),"neural artifacts must stay outside the repository.");
 if(process.platform!=="win32")invariant(((await lstat(actual)).mode&0o077)===0,"neural artifact directory must be private.");
 return {path:actual,autoCreated:false};}
export async function runData30NeuralTraining({root=DEFAULT_PROJECT_ROOT,documents,targetCatalog,outputDirectory,trainingOptions={},externalCommonVoiceFeedPath=process.env.DATA30_EXTERNAL_COMMON_VOICE_FEED,externalTatoebaFeedPath=process.env.DATA30_EXTERNAL_TATOEBA_CC0_FEED,externalIndicCorpV2=process.env.DATA30_EXTERNAL_INDICCORP_V2==="1",indicCorpPrepareImpl=prepareIndicCorpV2TrainingCorpus}={}){
 const targets=targetCatalog??await loadArea2SourceCorpusTargetCatalog(),source=documents??await loadData30OriginalDocuments({root,targetCatalog:targets});
 const split=rebalanceData30OriginalWritingSplits(source,targets),trainRows=split.filter(x=>x.split==="train"),
  validationRows=split.filter(x=>x.split==="validation"),testRows=split.filter(x=>x.split==="test");
 const mapDoc=d=>({text:d.text.normalize("NFC"),language:d.baseLanguage,variant:d.variantTag,split:d.split,
  documentId:d.documentId,sourceId:DATASET_ID,sourceVersion:"1.0.0",sourceLicense:"project-original-no-third-party",provenanceId:d.sourceId});
 const projectTrain=trainRows.map(mapDoc),validation=validationRows.map(mapDoc),testDocs=testRows.map(mapDoc);
 const indicFeed=await loadData30IndicCorpV2TrainingDocuments({enabled:externalIndicCorpV2,targetCatalog:targets,ownedDocuments:source,prepareImpl:indicCorpPrepareImpl});
 const externalFeed=await loadData30CommonVoiceTrainingFeed({feedPath:externalCommonVoiceFeedPath,root,targetCatalog:targets,ownedDocuments:[...source,...indicFeed.documents]});
 const tatoebaFeed=await loadData30TatoebaTrainingFeed({feedPath:externalTatoebaFeedPath,root,targetCatalog:targets,ownedDocuments:[...source,...indicFeed.documents,...externalFeed.documents]});
 const externalTrainingDocuments=[...indicFeed.documents,...externalFeed.documents,...tatoebaFeed.documents];
 const train=[...projectTrain,...externalTrainingDocuments];
 const out=await privateOutput(outputDirectory??process.env.DATA30_NEURAL_ARTIFACT_DIR??join(homedir(),".data30-neural-artifacts"),root);
 const epochs=positiveIntegerOption("DATA30_TRAINING_EPOCHS",3,{min:1,max:4});
 const maxSamples=positiveIntegerOption("DATA30_MAX_TRAINING_SAMPLES",2400,{min:100,max:100000});
 const perDocumentLimit=positiveIntegerOption("DATA30_PER_DOCUMENT_LIMIT",20,{min:1,max:1000});
 const perLocaleSampleLimit=positiveIntegerOption("DATA30_PER_LOCALE_SAMPLE_LIMIT",32,{min:1,max:1000});
 const perLanguageSampleLimit=positiveIntegerOption("DATA30_PER_LANGUAGE_SAMPLE_LIMIT",120,{min:1,max:10000});
 const embeddingSize=positiveIntegerOption("DATA30_EMBEDDING_SIZE",8,{min:4,max:32});
 const hiddenSize=positiveIntegerOption("DATA30_HIDDEN_SIZE",16,{min:8,max:64});
 const contextLength=positiveIntegerOption("DATA30_CONTEXT_LENGTH",4,{min:2,max:8});
 const opts={
  tokenizer:{maxVocabulary:768,maxMergeOperations:128,minPairFrequency:2,...(trainingOptions.tokenizer??{})},
  mlp:{embeddingSize,hiddenSize,contextLength,epochs,learningRate:0.025,maxSamples,
   perDocumentLimit,perLocaleSampleLimit,perLanguageSampleLimit,seed:30121501,...(trainingOptions.mlp??{}),balanceSourceFamilies:externalTrainingDocuments.length>0},
  transformer:{embeddingSize,hiddenSize,contextLength,epochs,learningRate:0.015,maxSamples,
   perDocumentLimit,perLocaleSampleLimit,perLanguageSampleLimit,seed:30121502,...(trainingOptions.transformer??{}),balanceSourceFamilies:externalTrainingDocuments.length>0},
  evaluation:{maxSamples:6000,perDocumentLimit:8,perLocaleSampleLimit:64,perLanguageSampleLimit:300,...(trainingOptions.evaluation??{})}
 };
 const tokenizer=trainMultilingualSubwordTokenizer(train,opts.tokenizer);
 invariant(tokenizer.training.observedLanguages.length===30&&tokenizer.training.observedVariants.length===97,"BPE tokenizer did not observe all 30/97 targets.");
 // Tokenize the train split once and share the immutable encoded records across
 // both architectures. The model trainers validate the cache against the
 // original documents before using it, preserving their sample-selection rules.
 const encodedTrainingDocuments=encodeNeuralSubwordTrainingDocuments(tokenizer,train);
 const encodedValidationDocuments=encodeNeuralSubwordDocuments(tokenizer,validation);
 const encodedTestDocuments=encodeNeuralSubwordDocuments(tokenizer,testDocs);
 const tokenCount=documents=>documents.reduce((sum,document)=>sum+document.tokenIds.length,0);
 const encodedTokenCounts={
  train:tokenCount(encodedTrainingDocuments),
  validation:tokenCount(encodedValidationDocuments),
  test:tokenCount(encodedTestDocuments)
 };
 const store=createNeuralTrainingCheckpointStore(out.path);
 const mlpEpochCheckpointId="data30-subword-mlp-epochs";
 const transformerEpochCheckpointId="data30-subword-transformer-epochs";
 const mlp=trainNeuralSubwordLanguageModel(tokenizer,train,{...opts.mlp,encodedDocuments:encodedTrainingDocuments,
  checkpointId:mlpEpochCheckpointId,resumeCheckpoint:store.load(mlpEpochCheckpointId),
  onEpochCheckpoint:checkpoint=>store.save(mlpEpochCheckpointId,checkpoint)});
 const transformer=trainNeuralSubwordTransformer(tokenizer,train,{...opts.transformer,encodedDocuments:encodedTrainingDocuments,
  checkpointId:transformerEpochCheckpointId,resumeCheckpoint:store.load(transformerEpochCheckpointId),
  onEpochCheckpoint:checkpoint=>store.save(transformerEpochCheckpointId,checkpoint)});
 for(const [name,model] of [["MLP",mlp],["Transformer",transformer]]){
  invariant(Object.keys(model.training.selectedSamplesByLanguage??{}).length===30&&
   Object.values(model.training.selectedSamplesByLanguage).every(count=>count>0),
   name+" optimizer samples do not cover all 30 base languages.");
  invariant(Object.keys(model.training.selectedSamplesByLocale??{}).length===97&&
   Object.values(model.training.selectedSamplesByLocale).every(count=>count>0),
   name+" optimizer samples do not cover all 97 exact target variants.");
 }
 const validationOptions={...opts.evaluation,encodedDocuments:encodedValidationDocuments};
 const testOptions={...opts.evaluation,encodedDocuments:encodedTestDocuments};
 const mlpVal=evaluateNeuralSubwordLanguageModel(tokenizer,mlp,validation,validationOptions),mlpTest=evaluateNeuralSubwordLanguageModel(tokenizer,mlp,testDocs,testOptions);
 const trVal=evaluateNeuralSubwordTransformer(tokenizer,transformer,validation,validationOptions),trTest=evaluateNeuralSubwordTransformer(tokenizer,transformer,testDocs,testOptions);
 const byLang=evaluateNeuralSubwordTransformerGroups(tokenizer,transformer,testDocs,x=>x.language,
  {maxSamplesPerGroup:128,perDocumentLimit:8,encodedDocuments:encodedTestDocuments});
 const byVariant=evaluateNeuralSubwordTransformerGroups(tokenizer,transformer,testDocs,x=>x.variant,
  {maxSamplesPerGroup:64,perDocumentLimit:8,encodedDocuments:encodedTestDocuments});
 invariant(Object.keys(byLang).length===30&&Object.keys(byVariant).length===97,"held-out Transformer evaluation misses target languages or variants.");
 const generation=[];
 for(const language of targets.packages.keys()){const d=train.find(x=>x.language===language);invariant(d,"generation prompt missing for "+language);
  const prompt=Array.from(d.text).slice(0,20).join(""),generated=generateNeuralSubwordTransformerText(tokenizer,transformer,prompt,{minTokens:4,maxTokens:8,temperature:0.85,seed:30121503});
  invariant(generated.startsWith(prompt),"Transformer inference did not preserve prompt for "+language);
  const generatedSuffix=generated.slice(prompt.length);
  const generatedSuffixCodepoints=Array.from(generatedSuffix).length;
  const generatedSuffixTokenCount=encodeMultilingualSubwordText(tokenizer,generatedSuffix,{addSpecialTokens:false}).length;
  invariant(generatedSuffixTokenCount>=4,"Transformer generated fewer than four continuation tokens for "+language);
  generation.push({language,promptCodepoints:Array.from(prompt).length,generatedSuffixCodepoints,generatedSuffixTokenCount});}
 const mlpSaved=store.save("data30-subword-mlp",JSON.parse(serializeNeuralSubwordLanguageModel(mlp)));
 const transformerSaved=store.save("data30-subword-transformer",JSON.parse(serializeNeuralSubwordTransformer(transformer)));
 const tokenizerText=JSON.stringify(tokenizer),tokenizerHash=sha256(tokenizerText);
 await writeFile(join(out.path,"data30-tokenizer.json"),tokenizerText+"\n",{encoding:"utf8",mode:0o600});
 const testSplitFingerprint=sha256(JSON.stringify(testDocs.map(d=>({documentId:d.documentId,language:d.language,variant:d.variant,textSha256:sha256(d.text)})).sort((a,b)=>a.documentId.localeCompare(b.documentId))));
 const report={schemaVersion:"1.0.0",runId:"DATA30-OWNED-CORPUS-NEURAL-MOTOR-BASELINE",createdAt:new Date().toISOString(),
  evaluationIdentity:{testSplitFingerprint,method:"sha256 of sorted held-out document IDs, exact locale tags and normalized text hashes",testDocuments:testDocs.length},
  status:externalTrainingDocuments.length?"experimental-trained-owned-original-plus-approved-external-training":"experimental-trained-owned-original-corpus-only",architectureScope:"DATA-30 standalone; no Area 3 runtime integration; optional policy-validated external training feeds",
  sourceData:{datasetId:DATASET_ID,documentCount:source.length,authorshipClass:AUTHORSHIP_CLASS,humanAuthored:false,thirdPartyContentUsed:false,translationSourceCount:0,goldStatus:"not-gold"},
  trainingPolicy:{trainingSources:[DATASET_ID,...(indicFeed.documents.length?[INDICCORP_V2_SOURCE_ID+"@"+INDICCORP_V2_COMMIT]:[]),...(externalFeed.documents.length?["mozilla-common-voice@v27.0"]:[]),...(tatoebaFeed.documents.length?["tatoeba-cc0@"+tatoebaFeed.receipt.datasetVersion]:[])],externalSourcesUsed:[...(indicFeed.documents.length?[INDICCORP_V2_SOURCE_ID+"@"+INDICCORP_V2_COMMIT]:[]),...(externalFeed.documents.length?["mozilla-common-voice@v27.0"]:[]),...(tatoebaFeed.documents.length?["tatoeba-cc0@"+tatoebaFeed.receipt.datasetVersion]:[])],rawTextPublished:false,humanGold:false,productionEligible:false,
   data30OwnedCorpusEffect:"none; this run trains an experimental model checkpoint only"},
  targetCoverage:{baseLanguageCount:30,exactVariantTagCount:97,train:summarizeSplit(trainRows),validation:summarizeSplit(validationRows),test:summarizeSplit(testRows)},
  externalTrainingFeed:externalFeed.receipt,
  externalTrainingSources:{commonVoice:externalFeed.receipt,indicCorpV2:indicFeed.receipt,tatoeba:tatoebaFeed.receipt},
  trainingInput:{projectOriginalTrainDocuments:projectTrain.length,approvedExternalTrainDocuments:externalTrainingDocuments.length,commonVoiceDocuments:externalFeed.documents.length,indicCorpV2Documents:indicFeed.documents.length,tatoebaDocuments:tatoebaFeed.documents.length,totalTrainDocuments:train.length,validationDocuments:validation.length,testDocuments:testDocs.length,thirdPartyTextUsedForTraining:externalTrainingDocuments.length>0,projectOriginalCorpusMutated:false,evaluationSplitsMutated:false},
  tokenizationReuse:{encodedDocumentsBySplit:{train:encodedTrainingDocuments.length,
    validation:encodedValidationDocuments.length,test:encodedTestDocuments.length},
   encodedTokensBySplit:encodedTokenCounts,trainingModelConsumers:2,evaluationModelConsumers:2,
   evaluationGroupConsumers:{baseLanguages:30,exactVariants:97},
   eachSplitTokenizedOnce:true,groupEvaluationReusedTestTokens:true,rawTextPersisted:false},
  trainingConfiguration:{epochs:opts.transformer.epochs,maxSamples:opts.transformer.maxSamples,
   perDocumentLimit:opts.transformer.perDocumentLimit,perLocaleSampleLimit:opts.transformer.perLocaleSampleLimit,
   perLanguageSampleLimit:opts.transformer.perLanguageSampleLimit,embeddingSize:opts.transformer.embeddingSize,
   hiddenSize:opts.transformer.hiddenSize,contextLength:opts.transformer.contextLength,
   configurationSource:"environment-overrides-with-bounded-validation; explicit trainingOptions take precedence"},
  tokenizer:{format:tokenizer.format,version:tokenizer.version,vocabularySize:tokenizer.vocabulary.length,mergeOperations:tokenizer.merges.length,
   training:tokenizer.training,artifact:{file:"data30-tokenizer.json",sha256:tokenizerHash,bytes:Buffer.byteLength(tokenizerText+"\n","utf8")}},
  trainingBalance:{
   subwordMlp:summarizeData30TrainingBalance(mlp.training),
   subwordTransformer:summarizeData30TrainingBalance(transformer.training)
  },
  models:{
   subwordMlp:{format:mlp.format,version:mlp.version,architecture:mlp.architecture,training:mlp.training,validation:summarizeMetric(mlpVal),test:summarizeMetric(mlpTest),
    checkpoint:{file:"data30-subword-mlp.json",...mlpSaved}},
   subwordTransformer:{format:transformer.format,version:transformer.version,architecture:transformer.architecture,training:transformer.training,
    validation:summarizeMetric(trVal),test:summarizeMetric(trTest),
    testByLanguage:Object.fromEntries(Object.entries(byLang).map(([k,v])=>[k,summarizeMetric(v)])),
    testByVariant:Object.fromEntries(Object.entries(byVariant).map(([k,v])=>[k,summarizeMetric(v)])),
    checkpoint:{file:"data30-subword-transformer.json",...transformerSaved}}},
  generationSmoke:{outputCount:generation.length,byLanguage:generation,generatedTextPublished:false}};
 await writeFile(join(out.path,"report.json"),JSON.stringify(report,null,2)+"\n",{encoding:"utf8",mode:0o600});
 return {report,outputDirectory:out.path,autoCreatedOutputDirectory:out.autoCreated};
}
async function main(){const result=await runData30NeuralTraining({}),r=result.report;
 process.stdout.write(JSON.stringify({status:r.status,sourceDocuments:r.sourceData.documentCount,
  trainDocuments:r.targetCoverage.train.documents,validationDocuments:r.targetCoverage.validation.documents,testDocuments:r.targetCoverage.test.documents,
  trainingSamples:{subwordMlp:r.models.subwordMlp.training.samples,subwordTransformer:r.models.subwordTransformer.training.samples},
  transformerHeldOut:r.models.subwordTransformer.test,evaluatedLanguages:Object.keys(r.models.subwordTransformer.testByLanguage).length,
  evaluatedVariants:Object.keys(r.models.subwordTransformer.testByVariant).length,generationSmokeLanguages:r.generationSmoke.outputCount,
  artifactDirectory:result.outputDirectory},null,2)+"\n");}
if(process.argv[1]&&resolve(process.argv[1])===fileURLToPath(import.meta.url))
 main().catch(e=>{process.stderr.write(String(e?.stack??e)+"\n");process.exitCode=1;});
