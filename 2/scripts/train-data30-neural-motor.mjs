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
import { PRIVATE_ROOT as EXTERNAL_PRIVATE_ROOT } from "./prepare-external-training-corpus.mjs";
import { assertArea2ExternalDatasetAllowed } from "./external-training-source-policy.mjs";
import { loadArea2SourceCorpusTargetCatalog } from "./source-corpus-target-catalog.mjs";
import { trainMultilingualSubwordTokenizer } from "./multilingual-subword-tokenizer.mjs";
import { encodeNeuralSubwordDocuments,encodeNeuralSubwordTrainingDocuments,trainNeuralSubwordLanguageModel,evaluateNeuralSubwordLanguageModel,evaluateNeuralSubwordLanguageModelGroups,
 serializeNeuralSubwordLanguageModel,trainNeuralSubwordTransformer,evaluateNeuralSubwordTransformer,
 evaluateNeuralSubwordTransformerGroups,generateNeuralSubwordTransformerText,serializeNeuralSubwordTransformer,
 summarizeNeuralSubwordEncodingCoverage
} from "./neural-subword-language-model.mjs";
import { createNeuralTrainingCheckpointStore } from "./neural-training-checkpoint-store.mjs";
import {
 INDICCORP_V2_COMMIT, INDICCORP_V2_LANGUAGES, INDICCORP_V2_LICENSE, INDICCORP_V2_TREE_SHA,
 INDICCORP_V2_SOURCE_ID, prepareIndicCorpV2TrainingCorpus
} from "./prepare-indiccorp-v2-training-corpus.mjs";
const HERE=dirname(fileURLToPath(import.meta.url)),DEFAULT_PROJECT_ROOT=resolve(HERE,"../..");
export const EXPECTED_DOCUMENT_COUNT=1940;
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
/**
 * Resolve the Transformer global gradient-clipping threshold. Run 99 used
 * 12.5 and achieved lower held-out BPC than the controlled 25.0 experiment
 * (run 101). Run 101 clipped only 3 updates but regressed on 21/30 languages
 * and 61/97 variants. Keep the measured 12.5 baseline.
 */
export function resolveData30TrainingSeed(raw=process.env.DATA30_TRAINING_SEED) {
 if(raw===undefined||raw==="")return 30121501;
 const value=Number(raw);
 invariant(Number.isSafeInteger(value)&&value>=1&&value<=4294967293,
  "DATA30_TRAINING_SEED must be an integer from 1 to 4294967293.");
 return value;
}
export function resolveData30TransformerGradientClipNorm(raw=process.env.DATA30_TRANSFORMER_GRADIENT_CLIP_NORM) {
 if(raw===undefined||raw==="")return 12.5;
 const value=Number(raw);
 invariant(Number.isFinite(value)&&value>0&&value<=100,
  "DATA30_TRANSFORMER_GRADIENT_CLIP_NORM must be a finite number greater than 0 and at most 100.");
 return value;
}
function sha256(v){return createHash("sha256").update(v,"utf8").digest("hex");}
export function validateData30TatoebaDatasetVersion(value){
 invariant(typeof value==="string"&&/^\d{4}-\d{2}-\d{2}$/u.test(value),
  "DATA30_TATOEBA_CC0_VERSION must be set to the exact YYYY-MM-DD acquisition date.");
 const parsed=new Date(value+"T00:00:00.000Z");
 invariant(!Number.isNaN(parsed.getTime())&&parsed.toISOString().slice(0,10)===value,
  "DATA30_TATOEBA_CC0_VERSION must be a real calendar date in YYYY-MM-DD format.");
 return value;
}

/**
 * Admit only source-specific, provenance-checked CC0 documents into train.
 * External records never enter the owned validation or held-out test splits.
 */
export function validateData30ExternalTrainingDocuments(documents,{tatoebaReceipt=null}={}) {
 invariant(Array.isArray(documents), "external training documents must be an array.");
 if (documents.length === 0) return [];
 const indic=documents.filter(item=>item?.sourceId===INDICCORP_V2_SOURCE_ID);
 const tatoeba=documents.filter(item=>item?.datasetId===TATOEBA_SOURCE_ID);
 invariant(indic.length+tatoeba.length===documents.length,"external training feed contains an unapproved source family.");
 const admittedIndic=validateIndicCorpDocuments(indic);
 const admittedTatoeba=tatoeba.length?validateData30TatoebaCc0TrainingDocuments(tatoeba,tatoebaReceipt):[];
 const combined=[...admittedIndic,...admittedTatoeba],seen=new Set();
 for(const item of combined){const key=item.language+"|"+sha256(item.text);invariant(!seen.has(key),"external sources contain overlapping same-language text.");seen.add(key);}
 return combined;
}
function validateIndicCorpDocuments(documents) {
 if (documents.length === 0) return [];
 const ids = new Set(), hashes = new Set();
 return documents.map((item, index) => {
  const where = "external training document " + (index + 1);
  invariant(item && typeof item === "object" && !Array.isArray(item), where + " is not an object.");
  const spec = INDICCORP_V2_LANGUAGES[item.language];
  invariant(spec && item.variant === item.language && item.split === "train",
   where + " must use one exact IndicCorp base-language tag and train split.");
  invariant(item.datasetId === INDICCORP_V2_SOURCE_ID && item.sourceId === INDICCORP_V2_SOURCE_ID &&
   item.datasetVersion === INDICCORP_V2_COMMIT && item.sourceCommitSha === INDICCORP_V2_COMMIT &&
   item.license === INDICCORP_V2_LICENSE && item.sourcePath === spec.path &&
   item.sourceBlobSha1 === spec.blobSha1 && item.sourceFileSha256 === spec.sha256,
   where + " does not match the pinned IndicCorpV2 CC0 source manifest.");
  const expectedUrl = "https://github.com/rony0000013/indiccorpV2-5k/blob/" +
   INDICCORP_V2_COMMIT + "/" + spec.path;
  invariant(item.sourceUrl === expectedUrl && typeof item.documentId === "string" &&
   item.documentId.length > 0 && item.documentId === item.sourceRecordId &&
   Number.isSafeInteger(item.sourceLineNumber) && item.sourceLineNumber > 0,
   where + " has incomplete or inconsistent source provenance.");
  invariant(typeof item.text === "string" && item.text.length > 0 &&
   item.text === item.text.normalize("NFC").trim() &&
   typeof item.textSha256 === "string" && item.textSha256 === sha256(item.text),
   where + " failed normalized text/hash integrity.");
  invariant(!ids.has(item.documentId) && !hashes.has(item.language + "|" + item.textSha256),
   where + " duplicates an external document or same-language text.");
  ids.add(item.documentId); hashes.add(item.language + "|" + item.textSha256);
  return {
   text: item.text, language: item.language, variant: item.variant, split: "train",
   documentId: item.documentId, sourceId: INDICCORP_V2_SOURCE_ID,
   sourceVersion: INDICCORP_V2_COMMIT, sourceLicense: INDICCORP_V2_LICENSE,
   provenanceId: item.sourceRecordId
  };
 });
}
function within(root,candidate){const rel=relative(root,candidate);return rel===""||(rel!==".."&&!rel.startsWith(".."+sep)&&!isAbsolute(rel));}
const TATOEBA_SOURCE_ID="tatoeba-cc0";
const TATOEBA_EXPORT_URL="https://downloads.tatoeba.org/exports/sentences_CC0.csv";
/** Recheck the official Tatoeba CC0 receipt and each private record at the optimizer boundary. */
export function validateData30TatoebaCc0TrainingDocuments(documents,receipt){
 invariant(Array.isArray(documents)&&documents.length>0,"Tatoeba CC0 documents must be a non-empty array.");
 invariant(receipt&&typeof receipt==="object"&&receipt.datasetId===TATOEBA_SOURCE_ID&&
  receipt.datasetUrl===TATOEBA_EXPORT_URL&&
  receipt.sourceAcquisitionMode==="fresh-official-export"&&receipt.trainingOnly===true&&
  receipt.audioIncluded===false&&receipt.speakerIdentifiersIncluded===false&&
  receipt.demographicMetadataIncluded===false&&receipt.data30InventoryEffect==="none"&&
  receipt.productCorpusEffect==="none"&&receipt.gateEffect==="none"&&
  receipt.auxiliaryProfileTrainingSkipped===true,
  "Tatoeba receipt is not an approved fresh CC0 text-only training receipt.");
 const version=receipt.datasetVersion;
 assertArea2ExternalDatasetAllowed(TATOEBA_SOURCE_ID,"training",{datasetVersion:version});
 invariant(receipt.downloadUrl===TATOEBA_EXPORT_URL&&receipt.finalDownloadHost==="downloads.tatoeba.org"&&
  Number.isSafeInteger(receipt.sourceBytes)&&receipt.sourceBytes>0&&
  receipt.downloadedSourceBytes===receipt.sourceBytes&&/^[a-f0-9]{64}$/u.test(receipt.sourceSha256??"")&&
  Number.isSafeInteger(receipt.preparedBytes)&&receipt.preparedBytes>0&&
  /^[a-f0-9]{64}$/u.test(receipt.preparedSha256??"")&&
  receipt.acceptedDocuments===documents.length&&receipt.licenses?.["cc0-1.0"]===documents.length,
  "Tatoeba receipt export hash, byte count, license or accepted-document count is inconsistent.");
 const ids=new Set(),hashes=new Set();
 return documents.map((item,index)=>{
  const where="Tatoeba CC0 document "+(index+1);
  invariant(item&&typeof item==="object"&&!Array.isArray(item)&&
   item.datasetId===TATOEBA_SOURCE_ID&&item.datasetVersion===version&&item.license==="cc0-1.0"&&
   item.textType==="sentence"&&item.audioIncluded===false&&item.speakerMetadataIncluded===false&&
   item.attributionRequired===false&&item.split==="train",
   where+" is outside the exact CC0 train-only schema.");
  invariant(typeof item.baseLanguage==="string"&&item.languageTag===item.baseLanguage&&
   item.variant===item.baseLanguage&&typeof item.sourceLanguageCode==="string",
   where+" must use an exact base-language tag; regional variants cannot be inferred.");
  invariant(typeof item.sourceRecordId==="string"&&/^\d+$/u.test(item.sourceRecordId)&&
   item.documentId===TATOEBA_SOURCE_ID+"-"+version+"-"+item.sourceRecordId&&
   item.sourceUrl==="https://tatoeba.org/en/sentences/show/"+item.sourceRecordId,
   where+" has invalid Tatoeba record provenance.");
  invariant(typeof item.text==="string"&&item.text===item.text.normalize("NFC").trim()&&
   Array.from(item.text).length>=4&&item.textSha256===sha256(item.text),
   where+" failed normalized text/hash integrity.");
  invariant(!ids.has(item.documentId)&&!hashes.has(item.baseLanguage+"|"+item.textSha256),
   where+" duplicates an external ID or same-language text.");
  ids.add(item.documentId);hashes.add(item.baseLanguage+"|"+item.textSha256);
  return {text:item.text,language:item.baseLanguage,variant:item.baseLanguage,split:"train",
   documentId:item.documentId,sourceId:TATOEBA_SOURCE_ID,sourceVersion:version,
   sourceLicense:"cc0-1.0",provenanceId:item.sourceRecordId};
 });
}
/** Load only the private output of the official downloader and verify the raw export SHA-256. */
export async function loadData30TatoebaCc0TrainingDocuments({datasetVersion}={}){
 invariant(typeof datasetVersion==="string"&&/^\d{4}-\d{2}-\d{2}$/u.test(datasetVersion),
  "DATA30_TATOEBA_CC0_VERSION must be an ISO retrieval date.");
 assertArea2ExternalDatasetAllowed(TATOEBA_SOURCE_ID,"training",{datasetVersion});
 const base=resolve(EXTERNAL_PRIVATE_ROOT,TATOEBA_SOURCE_ID,datasetVersion);
 const baseInfo=await lstat(base);invariant(!baseInfo.isSymbolicLink()&&baseInfo.isDirectory(),
  "Tatoeba private dataset directory must be a real directory.");
 const root=await realpath(EXTERNAL_PRIVATE_ROOT),actual=await realpath(base);
 invariant(within(root,actual)&&actual===base,"Tatoeba private dataset path escaped its approved workspace.");
 const receiptPath=join(actual,"preparation-report.json");
 const preparedPath=join(actual,"prepared-training.jsonl");
 const rawPath=join(actual,"sentences_CC0.tsv");
 for(const path of [receiptPath,preparedPath,rawPath]){
  const info=await lstat(path);invariant(!info.isSymbolicLink()&&info.isFile(),"Tatoeba private artifact must be a regular non-symlink file.");
 }
 const receipt=JSON.parse(await readFile(receiptPath,"utf8"));
 const raw=await readFile(rawPath);
 invariant(receipt.rawExportPath===rawPath&&receipt.preparedPath===preparedPath&&
  receipt.datasetVersion===datasetVersion&&receipt.sourceSha256===createHash("sha256").update(raw).digest("hex")&&
  receipt.sourceBytes===raw.byteLength&&receipt.downloadedSourceBytes===raw.byteLength,
  "Tatoeba raw export does not match the private preparation receipt.");
 const preparedBytes=await readFile(preparedPath);
 invariant(preparedBytes.byteLength===receipt.preparedBytes&&
  createHash("sha256").update(preparedBytes).digest("hex")===receipt.preparedSha256,
  "Tatoeba prepared JSONL does not match its private preparation receipt.");
 const lines=preparedBytes.toString("utf8").split(/\r?\n/u).filter(Boolean);
 const documents=lines.map((line,index)=>{try{const item=JSON.parse(line);return {...item,variant:item.languageTag,split:"train"};}
  catch{throw new SyntaxError("Tatoeba prepared JSONL invalid on line "+(index+1)+".");}});
 // Keep the receipt-bound source schema intact until the shared external-feed gate validates and maps it.
 return {documents,receipt};
}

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

const ORIGINAL_SUPPLEMENT_SOURCES=[
 {datasetId:"AREA2-DATA95-ORIGINAL-MICROSTORY-SUPPLEMENT",path:"2/data/original-written-microstory-supplement-30/written-microstory-supplement-30-data95.jsonl",genres:["original-community-microstory-1","original-variant-community-microstory-1"],paragraphs:2,min:80},
 {datasetId:"AREA2-DATA105-ORIGINAL-ORAL-HISTORY-SUPPLEMENT-30-97",path:"2/data/original-written-oral-history-supplement-30/written-oral-history-supplement-data105.jsonl",genres:["original-oral-history-105"],paragraphs:3,min:150}
];
export async function loadData30OriginalSupplementTrainingDocuments({root=DEFAULT_PROJECT_ROOT,targetCatalog,baseDocuments,supplementSampleLimit=16}={}){
 invariant(Number.isSafeInteger(supplementSampleLimit)&&supplementSampleLimit>=1&&supplementSampleLimit<=48,"supplementSampleLimit must be an integer from 1 to 48.");
 const targets=targetCatalog??await loadArea2SourceCorpusTargetCatalog(),owned=baseDocuments??await loadData30OriginalDocuments({root,targetCatalog:targets});
 // DATA-95 and DATA-105 are validated directly below at the optimizer boundary. Avoid importing their optional observer build into the standalone trainer.
 const allowed=new Map(targets.targets.map(x=>[x.languageTag,x.baseLanguage])),ownedHashes=new Set(owned.map(x=>x.baseLanguage+"|"+sha256(x.text.normalize("NFC"))));
 const ids=new Set(),sourceIds=new Set(),hashes=new Set(),out=[];
 for(const spec of ORIGINAL_SUPPLEMENT_SOURCES){
  const records=parseJsonl(await readFile(resolve(root,spec.path),"utf8"),spec.datasetId),tags=new Set();invariant(records.length===97,spec.datasetId+" count invalid.");
  for(const [i,r] of records.entries()){
   const where=spec.datasetId+" record "+(i+1);
   invariant(r?.schemaVersion==="1.0.0"&&r.datasetId===spec.datasetId&&r.family==="literary-corpus"&&spec.genres.includes(r.genre)&&r.partition==="development",where+" metadata invalid.");
   invariant(allowed.get(r.variantTag)===r.baseLanguage&&!tags.has(r.variantTag),where+" locale invalid.");tags.add(r.variantTag);
   invariant(typeof r.documentId==="string"&&!ids.has(r.documentId)&&typeof r.sourceId==="string"&&!sourceIds.has(r.sourceId),where+" identity invalid.");ids.add(r.documentId);sourceIds.add(r.sourceId);
   invariant(r.authorshipClass===AUTHORSHIP_CLASS&&r.creatorReference==="assistant:openai-gpt-6"&&r.origin==="project-created"&&r.humanAuthored===false&&r.thirdPartyContentUsed===false&&r.translationSource===null&&r.sharedSeedReference===null&&r.goldStatus==="not-gold"&&r.productIntakeEligible===false,where+" provenance invalid.");
   invariant(typeof r.text==="string"&&r.text===r.text.normalize("NFC").trim()&&Array.from(r.text).length>=spec.min&&r.text.split(/\r?\n\s*\r?\n/u).filter(x=>x.trim()).length===spec.paragraphs,where+" structure invalid.");
   const h=sha256(r.text),key=r.baseLanguage+"|"+h;invariant(!ownedHashes.has(key)&&!hashes.has(key),where+" duplicate.");hashes.add(key);
   out.push({text:r.text,language:r.baseLanguage,variant:r.variantTag,split:"train",sampleLimit:supplementSampleLimit,documentId:r.documentId,sourceId:r.datasetId,sourceVersion:"1.0.0",sourceLicense:"project-original-no-third-party",provenanceId:r.sourceId});
  }
  invariant(tags.size===97&&targets.targets.every(x=>tags.has(x.languageTag)),spec.datasetId+" coverage incomplete.");
 }
 invariant(out.length===194&&new Set(out.map(x=>x.language)).size===30,"supplement count/coverage invalid.");return out;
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
function summarizeOptimizerConsumption(model,expectedLanguages,expectedVariants){
 const training=model?.training;
 invariant(training&&Number.isSafeInteger(training.samples)&&training.samples>0,
  "optimizer receipt requires a positive executed sample count.");
 const bySource=training.samplesBySource,byLanguageAndSource=training.samplesByLanguageAndSource,
  byLocaleAndSource=training.samplesByLocaleAndSource;
 invariant(bySource&&typeof bySource==="object"&&!Array.isArray(bySource)&&
  byLanguageAndSource&&typeof byLanguageAndSource==="object"&&!Array.isArray(byLanguageAndSource)&&
  byLocaleAndSource&&typeof byLocaleAndSource==="object"&&!Array.isArray(byLocaleAndSource),
  "optimizer receipt must expose source, language/source and exact-variant/source counters from selected training samples.");
 const sourceTotals=new Map(Object.entries(bySource));
 invariant(sourceTotals.size>0&&[...sourceTotals].every(([source,count])=>
  typeof source==="string"&&source.length>0&&Number.isSafeInteger(count)&&count>0),
  "optimizer source counters are invalid.");
 function reconcileBuckets(buckets,allowed,label){
  const totals=new Map(),sources=new Map();
  for(const [key,count] of Object.entries(buckets)){
   const separator=key.indexOf("|"),bucket=key.slice(0,separator),source=key.slice(separator+1);
   invariant(separator>0&&separator<key.length-1&&Number.isSafeInteger(count)&&count>0&&
    allowed.includes(bucket)&&sourceTotals.has(source),"optimizer "+label+"/source counter is outside the executed training receipt.");
   totals.set(bucket,(totals.get(bucket)??0)+count);sources.set(source,(sources.get(source)??0)+count);
  }
  invariant([...totals.values()].reduce((sum,count)=>sum+count,0)===training.samples&&
   sources.size===sourceTotals.size&&[...sourceTotals].every(([source,count])=>sources.get(source)===count),
   "optimizer "+label+" counters do not reconcile to executed samples.");
  const missing=allowed.filter(bucket=>!totals.has(bucket));
  return {totals,sources,missing};
 }
 const language=reconcileBuckets(byLanguageAndSource,expectedLanguages,"language"),
  variant=reconcileBuckets(byLocaleAndSource,expectedVariants,"exact variant");
 invariant([...sourceTotals.values()].reduce((sum,count)=>sum+count,0)===training.samples,
  "optimizer source counters do not reconcile to executed samples.");
 return {samples:training.samples,samplesBySource:Object.fromEntries([...sourceTotals].sort((a,b)=>a[0].localeCompare(b[0]))),
  samplesByLanguageAndSource:Object.fromEntries(Object.entries(byLanguageAndSource).sort((a,b)=>a[0].localeCompare(b[0]))),
  samplesByVariantAndSource:Object.fromEntries(Object.entries(byLocaleAndSource).sort((a,b)=>a[0].localeCompare(b[0]))),
  languageCount:language.totals.size,variantCount:variant.totals.size,sourceCount:sourceTotals.size,
  expectedLanguageCount:expectedLanguages.length,expectedVariantCount:expectedVariants.length,
  missingLanguages:language.missing,missingVariants:variant.missing,
  completeLanguageCoverage:language.missing.length===0,completeVariantCoverage:variant.missing.length===0,reconciled:true};
}
function summarizeMetric(m){const keys=["samples","effectiveSamples","crossEntropy","perplexity","nextTokenAccuracy","unknownTargets","targetUtf8Bytes","bitsPerByte",
  "samplingUnit","byteWindowCount","byteWindowPositionFingerprint"];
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
 const externalLocaleCounts=training.licensedExternalLocaleCountByLanguage??{};
 const externalLimit=training.configuredPerExternalLocaleSampleLimit??training.configuredPerLocaleSampleLimit;
 const localeQuota=Math.min(...perLocaleBucketCounts.map(([language,count])=>
  count*training.configuredPerLocaleSampleLimit+
  (externalLocaleCounts[language]??0)*(externalLimit-training.configuredPerLocaleSampleLimit)));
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
  licensedExternalLocaleCountByLanguage:Object.fromEntries(Object.entries(externalLocaleCounts).sort(([a],[b])=>a.localeCompare(b))),
  sourceFamilyBalancingEnabled:training.sourceFamilyBalancingEnabled===true,
  effectiveConfiguredQuotaPerLanguage:effectiveConfiguredQuota,
  minimumAvailableSamplesPerLanguage:minimum,
  maximumAvailableSamplesPerLanguage:maximum,
  languagesAtMinimumAvailability:entries.filter(([,count])=>count===minimum).map(([language])=>language),
  languagesAtMaximumAvailability:entries.filter(([,count])=>count===maximum).map(([language])=>language),
  quotaLimitedByCorpus:minimum<effectiveConfiguredQuota,
  configuredPerLocaleSampleLimit:training.configuredPerLocaleSampleLimit,
  configuredPerExternalLocaleSampleLimit:externalLimit,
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
export async function runData30NeuralTraining({root=DEFAULT_PROJECT_ROOT,documents,targetCatalog,outputDirectory,trainingOptions={},externalTrainingDocuments=[],supplementalTrainingDocuments=[],tatoebaReceipt=null}={}){
 const targets=targetCatalog??await loadArea2SourceCorpusTargetCatalog(),source=documents??await loadData30OriginalDocuments({root,targetCatalog:targets});
 const split=rebalanceData30OriginalWritingSplits(source,targets),trainRows=split.filter(x=>x.split==="train"),
  validationRows=split.filter(x=>x.split==="validation"),testRows=split.filter(x=>x.split==="test");
 const mapDoc=d=>({text:d.text.normalize("NFC"),language:d.baseLanguage,variant:d.variantTag,split:d.split,
  documentId:d.documentId,sourceId:DATASET_ID,sourceVersion:"1.0.0",sourceLicense:"project-original-no-third-party",provenanceId:d.sourceId});
 const train=trainRows.map(mapDoc),validation=validationRows.map(mapDoc),testDocs=testRows.map(mapDoc);
 const supplements=Array.isArray(supplementalTrainingDocuments)?supplementalTrainingDocuments:[];
 const supplementIds=new Set(),supplementSources=new Set(),supplementHashes=new Set(),ownedHashes=new Set(source.map(x=>x.baseLanguage+"|"+sha256(x.text.normalize("NFC"))));
 const allowedSupplementTags=new Map(targets.targets.map(x=>[x.languageTag,x.baseLanguage]));
 for(const [i,item] of supplements.entries()){
  invariant(item&&typeof item.text==="string"&&item.text.length>0&&item.text===item.text.normalize("NFC"),"supplement "+(i+1)+" text invalid.");
  invariant(item.split==="train"&&typeof item.documentId==="string"&&!supplementIds.has(item.documentId)&&typeof item.sourceId==="string"&&item.sourceId.startsWith("AREA2-DATA")&&typeof item.provenanceId==="string"&&item.sourceVersion==="1.0.0"&&item.sourceLicense==="project-original-no-third-party","supplement "+(i+1)+" metadata invalid.");
  invariant(allowedSupplementTags.get(item.variant)===item.language,"supplement "+(i+1)+" locale invalid.");
  const hash=item.language+"|"+sha256(item.text);invariant(!ownedHashes.has(hash)&&!supplementHashes.has(hash),"supplement "+(i+1)+" duplicate.");supplementIds.add(item.documentId);supplementSources.add(item.sourceId);supplementHashes.add(hash);
 }
 const validatedExternalTraining=validateData30ExternalTrainingDocuments(externalTrainingDocuments,{tatoebaReceipt});
 const ownedTextHashes=new Set(source.map(item=>item.baseLanguage+"|"+sha256(item.text.normalize("NFC"))));
 const duplicateExternalAgainstOwned=validatedExternalTraining.filter(item=>ownedTextHashes.has(item.language+"|"+sha256(item.text.normalize("NFC")))).length;
 const admittedExternalTraining=validatedExternalTraining.filter(item=>!ownedTextHashes.has(item.language+"|"+sha256(item.text.normalize("NFC"))));
 train.push(...supplements,...admittedExternalTraining);
 const out=await privateOutput(outputDirectory??process.env.DATA30_NEURAL_ARTIFACT_DIR??join(homedir(),".data30-neural-artifacts"),root);
 const epochs=positiveIntegerOption("DATA30_TRAINING_EPOCHS",3,{min:1,max:12});
 const configuredMaxSamples=positiveIntegerOption("DATA30_MAX_TRAINING_SAMPLES",2400,{min:100,max:100000});
 const maxSamples=Math.max(12000,configuredMaxSamples);
 const configuredPerDocumentLimit=positiveIntegerOption("DATA30_PER_DOCUMENT_LIMIT",20,{min:1,max:1000});
 const perDocumentLimit=Math.max(48,configuredPerDocumentLimit);
 const configuredPerLocaleSampleLimit=positiveIntegerOption("DATA30_PER_LOCALE_SAMPLE_LIMIT",32,{min:1,max:1000});
 const perLocaleSampleLimit=Math.max(200,configuredPerLocaleSampleLimit);
 const configuredPerLanguageSampleLimit=positiveIntegerOption("DATA30_PER_LANGUAGE_SAMPLE_LIMIT",120,{min:1,max:10000});
 const perLanguageSampleLimit=Math.max(512,configuredPerLanguageSampleLimit);
 const externalPerLocaleSampleLimit=positiveIntegerOption("DATA30_EXTERNAL_PER_LOCALE_SAMPLE_LIMIT",
  admittedExternalTraining.length>0?256:perLocaleSampleLimit,{min:1,max:1000});
 const transformerGradientClipNorm=resolveData30TransformerGradientClipNorm();
 const trainingSeed=resolveData30TrainingSeed();
 const configuredEmbeddingSize=positiveIntegerOption("DATA30_EMBEDDING_SIZE",8,{min:4,max:32});
 const configuredHiddenSize=positiveIntegerOption("DATA30_HIDDEN_SIZE",16,{min:8,max:64});
 // The 4,096-vocabulary experiment exposes 2,651 direct character IDs.
 // Give the larger output space more representational capacity while retaining
 // the configured values as lower-bound inputs for this controlled experiment.
 const embeddingSize=Math.max(32,configuredEmbeddingSize);
 const hiddenSize=Math.max(64,configuredHiddenSize);
 const configuredContextLength=positiveIntegerOption("DATA30_CONTEXT_LENGTH",4,{min:2,max:64});
 // Controlled long-context experiment: double the CI context from 8 to 16 BPE tokens.
 // Keep the configured value as a lower bound input and version checkpoint IDs by context.
 const contextLength=Math.max(16,configuredContextLength);
 const opts={
  // Run 65 showed 2,651 distinct training codepoints but only 765 character
  // tokens. A 4,096 budget leaves room for all observed characters plus 512 BPE
  // merges; keep checkpoints versioned so the 1,536-vocabulary weights cannot resume.
  tokenizer:{maxVocabulary:4096,maxMergeOperations:512,minPairFrequency:2,...(trainingOptions.tokenizer??{})},
  mlp:{embeddingSize,hiddenSize,contextLength,epochs,learningRate:0.025,gradientClipNorm:5,maxSamples,
   perDocumentLimit,perLocaleSampleLimit,perExternalLocaleSampleLimit:externalPerLocaleSampleLimit,
   perLanguageSampleLimit,seed:trainingSeed,
   balanceSourceFamilies:admittedExternalTraining.length>0,...(trainingOptions.mlp??{})},
  transformer:{embeddingSize,hiddenSize,contextLength,epochs,learningRate:0.015,
   gradientClipNorm:transformerGradientClipNorm,maxSamples,
   perDocumentLimit,perLocaleSampleLimit,perExternalLocaleSampleLimit:externalPerLocaleSampleLimit,
   perLanguageSampleLimit,seed:trainingSeed+1,
   balanceSourceFamilies:admittedExternalTraining.length>0,...(trainingOptions.transformer??{})},
  evaluation:{maxSamples:6000,perDocumentLimit:8,perLocaleSampleLimit:64,perLanguageSampleLimit:300,
   samplingUnit:"utf8-byte-window-v1",...(trainingOptions.evaluation??{})}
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
 const tokenizerCoverage={
  train:summarizeNeuralSubwordEncodingCoverage(tokenizer,train,encodedTrainingDocuments),
  validation:summarizeNeuralSubwordEncodingCoverage(tokenizer,validation,encodedValidationDocuments),
  test:summarizeNeuralSubwordEncodingCoverage(tokenizer,testDocs,encodedTestDocuments)
 };
 const store=createNeuralTrainingCheckpointStore(out.path);
 const mlpEpochCheckpointId="data30-subword-mlp-epochs-vocab4096-e32-h64-c16-s"+trainingSeed;
 const transformerEpochCheckpointId="data30-subword-transformer-epochs-vocab4096-e32-h64-c16-s"+trainingSeed;
 const mlp=trainNeuralSubwordLanguageModel(tokenizer,train,{...opts.mlp,encodedDocuments:encodedTrainingDocuments,
  checkpointId:mlpEpochCheckpointId,resumeCheckpoint:store.load(mlpEpochCheckpointId),
  onEpochCheckpoint:checkpoint=>store.save(mlpEpochCheckpointId,checkpoint)});
 const transformer=trainNeuralSubwordTransformer(tokenizer,train,{...opts.transformer,encodedDocuments:encodedTrainingDocuments,
  checkpointId:transformerEpochCheckpointId,resumeCheckpoint:store.load(transformerEpochCheckpointId),
  onEpochCheckpoint:checkpoint=>store.save(transformerEpochCheckpointId,checkpoint)});
 invariant(mlp.training.gradientClipNorm===(opts.mlp.gradientClipNorm??5)&&\n  mlp.training.gradientNormByEpoch.length===mlp.training.completedEpochs&&\n  mlp.training.clippedStepsByEpoch.length===mlp.training.completedEpochs&&\n  mlp.training.gradientNormByEpoch.every(item=>item===null||\n   (Number.isFinite(item.mean)&&Number.isFinite(item.maximum)&&item.maximum>=item.mean))&&\n  mlp.training.clippedStepsByEpoch.every(count=>count===null||\n   (Number.isSafeInteger(count)&&count>=0&&count<=mlp.training.samples)),\n  "MLP gradient-clipping telemetry is incomplete or invalid.");\n invariant(transformer.training.gradientClipNorm===(opts.transformer.gradientClipNorm??1)&&
  transformer.training.gradientNormByEpoch.length===transformer.training.completedEpochs&&
  transformer.training.clippedStepsByEpoch.length===transformer.training.completedEpochs&&
  transformer.training.gradientNormByEpoch.every(item=>item===null||
   (Number.isFinite(item.mean)&&Number.isFinite(item.maximum)&&item.maximum>=item.mean))&&
  transformer.training.clippedStepsByEpoch.every(count=>count===null||
   (Number.isSafeInteger(count)&&count>=0&&count<=transformer.training.samples)),
  "Transformer gradient-clipping telemetry is incomplete or invalid.");
 // Preserve versioned c16 resume checkpoints and expose stable legacy artifact
 // names consumed by the existing repository workflow outside Folder 2.
 const mlpEpochCheckpoint=store.load(mlpEpochCheckpointId);
 const transformerEpochCheckpoint=store.load(transformerEpochCheckpointId);
 invariant(mlpEpochCheckpoint&&transformerEpochCheckpoint,
  "completed epoch checkpoints are required before artifact aliases are written.");
 store.save("data30-subword-mlp-epochs",mlpEpochCheckpoint);
 store.save("data30-subword-transformer-epochs",transformerEpochCheckpoint);
 const validationOptions={...opts.evaluation,encodedDocuments:encodedValidationDocuments};
 const testOptions={...opts.evaluation,encodedDocuments:encodedTestDocuments};
 const mlpVal=evaluateNeuralSubwordLanguageModel(tokenizer,mlp,validation,validationOptions),mlpTest=evaluateNeuralSubwordLanguageModel(tokenizer,mlp,testDocs,testOptions);
 const trVal=evaluateNeuralSubwordTransformer(tokenizer,transformer,validation,validationOptions),trTest=evaluateNeuralSubwordTransformer(tokenizer,transformer,testDocs,testOptions);
 const mlpByLang=evaluateNeuralSubwordLanguageModelGroups(tokenizer,mlp,testDocs,x=>x.language,
  {maxSamplesPerGroup:128,perDocumentLimit:8,samplingUnit:opts.evaluation.samplingUnit,encodedDocuments:encodedTestDocuments});
 const mlpByVariant=evaluateNeuralSubwordLanguageModelGroups(tokenizer,mlp,testDocs,x=>x.variant,
  {maxSamplesPerGroup:64,perDocumentLimit:8,samplingUnit:opts.evaluation.samplingUnit,encodedDocuments:encodedTestDocuments});
 const byLang=evaluateNeuralSubwordTransformerGroups(tokenizer,transformer,testDocs,x=>x.language,
  {maxSamplesPerGroup:128,perDocumentLimit:8,samplingUnit:opts.evaluation.samplingUnit,encodedDocuments:encodedTestDocuments});
 const byVariant=evaluateNeuralSubwordTransformerGroups(tokenizer,transformer,testDocs,x=>x.variant,
  {maxSamplesPerGroup:64,perDocumentLimit:8,samplingUnit:opts.evaluation.samplingUnit,encodedDocuments:encodedTestDocuments});
 invariant(Object.keys(mlpByLang).length===30&&Object.keys(mlpByVariant).length===97,
  "held-out MLP evaluation misses target languages or variants.");
 invariant(Object.keys(byLang).length===30&&Object.keys(byVariant).length===97,
  "held-out Transformer evaluation misses target languages or variants.");
 const generation=[];
 for(const language of targets.packages.keys()){const d=train.find(x=>x.language===language);invariant(d,"generation prompt missing for "+language);
  const prompt=Array.from(d.text).slice(0,20).join(""),generated=generateNeuralSubwordTransformerText(tokenizer,transformer,prompt,{maxTokens:8,temperature:0.85,seed:trainingSeed+2});
  invariant(generated.startsWith(prompt),"Transformer inference did not preserve prompt for "+language);
  generation.push({language,promptCodepoints:Array.from(prompt).length,generatedSuffixCodepoints:Array.from(generated.slice(prompt.length)).length});}
 const mlpSaved=store.save("data30-subword-mlp",JSON.parse(serializeNeuralSubwordLanguageModel(mlp)));
 const transformerSaved=store.save("data30-subword-transformer",JSON.parse(serializeNeuralSubwordTransformer(transformer)));
 const tokenizerText=JSON.stringify(tokenizer),tokenizerHash=sha256(tokenizerText);
 await writeFile(join(out.path,"data30-tokenizer.json"),tokenizerText+"\n",{encoding:"utf8",mode:0o600});
 const testSplitFingerprint=sha256(JSON.stringify(testDocs.map(d=>({documentId:d.documentId,language:d.language,variant:d.variant,textSha256:sha256(d.text)})).sort((a,b)=>a.documentId.localeCompare(b.documentId))));
 const externalSourceIds=[...new Set(admittedExternalTraining.map(item=>item.sourceId))].sort();
 const externalByLanguage=Object.fromEntries([...new Set(admittedExternalTraining.map(item=>item.language))].sort()
  .map(language=>[language,admittedExternalTraining.filter(item=>item.language===language).length]));
 const externalBySource=Object.fromEntries(externalSourceIds.map(sourceId=>[sourceId,admittedExternalTraining.filter(item=>item.sourceId===sourceId).length]));
 const report={schemaVersion:"1.0.0",runId:"DATA30-OWNED-CORPUS-NEURAL-MOTOR-BASELINE",createdAt:new Date().toISOString(),
  evaluationIdentity:{testSplitFingerprint,method:"sha256 of sorted held-out document IDs, exact locale tags and normalized text hashes",testDocuments:testDocs.length},
  status:supplements.length?(admittedExternalTraining.length?"experimental-trained-owned-original-corpus-plus-project-original-supplements-and-approved-external-train-only":"experimental-trained-owned-original-corpus-plus-project-original-supplements"):(admittedExternalTraining.length?"experimental-trained-owned-original-corpus-plus-approved-external-train-only":"experimental-trained-owned-original-corpus-only"),
  architectureScope:"DATA-30 standalone; no Area 3 runtime or Area 3 text bridge",
  projectOriginalSupplementData:{documents:supplements.length,sourceIds:[...supplementSources].sort(),optimizerSampleLimitPerDocument:supplements.length?Math.min(...supplements.map(x=>x.sampleLimit??opts.transformer.perDocumentLimit)):null,documentsByLanguage:Object.fromEntries([...new Set(supplements.map(x=>x.language))].sort().map(lang=>[lang,supplements.filter(x=>x.language===lang).length])),documentsByVariant:Object.fromEntries([...new Set(supplements.map(x=>x.variant))].sort().map(tag=>[tag,supplements.filter(x=>x.variant===tag).length])),split:"train-only",evaluationUse:false,authorshipClass:AUTHORSHIP_CLASS,humanAuthored:false,thirdPartyContentUsed:false,goldStatus:"not-gold"},
  sourceData:{datasetId:DATASET_ID,documentCount:source.length,authorshipClass:AUTHORSHIP_CLASS,humanAuthored:false,thirdPartyContentUsed:false,translationSourceCount:0,goldStatus:"not-gold"},
  trainingPolicy:{trainingSources:[DATASET_ID,...[...supplementSources].sort(),...externalSourceIds],projectOriginalSupplementDocuments:supplements.length,projectOriginalSupplementDocumentsBySource:Object.fromEntries([...supplementSources].sort().map(id=>[id,supplements.filter(x=>x.sourceId===id).length])),projectOriginalSupplementSplit:"train-only",projectOriginalSupplementEvaluationUse:false,
   externalSourcesUsed:externalSourceIds,externalTrainingDocuments:admittedExternalTraining.length,
   externalTrainingDocumentsByLanguage:externalByLanguage,externalTrainingDocumentsBySource:externalBySource,
   externalTrainingLicense:admittedExternalTraining.length?"CC0-1.0":null,
   externalTrainingRelease:externalSourceIds.length===1?admittedExternalTraining[0].sourceVersion:null,
   rawTextPublished:false,humanGold:false,productionEligible:false,
   data30OwnedCorpusEffect:"none; external material is train-only auxiliary data and never enters the owned-corpus inventory"},
  externalTrainingData:{
   enabled:admittedExternalTraining.length>0,
   datasetId:externalSourceIds.length===1?externalSourceIds[0]:externalSourceIds.length?"multiple":null,
   datasetVersion:externalSourceIds.length===1?admittedExternalTraining[0].sourceVersion:null,
   license:admittedExternalTraining.length?"CC0-1.0":null,
   documents:admittedExternalTraining.length,duplicatesAgainstOwnedCorpusExcluded:duplicateExternalAgainstOwned,
   documentsByLanguage:externalByLanguage,documentsBySource:externalBySource,
   sources:externalSourceIds.map(sourceId=>({sourceId,documents:externalBySource[sourceId],
    languageCount:new Set(admittedExternalTraining.filter(item=>item.sourceId===sourceId).map(item=>item.language)).size,
    license:"CC0-1.0",release:admittedExternalTraining.find(item=>item.sourceId===sourceId).sourceVersion})),
   split:"train-only",evaluationUse:false,regionalVariantInference:false,
   sourceTreeSha:externalSourceIds.includes(INDICCORP_V2_SOURCE_ID)?INDICCORP_V2_TREE_SHA:null,
   sourceFiles:externalSourceIds.includes(INDICCORP_V2_SOURCE_ID)?Object.entries(INDICCORP_V2_LANGUAGES)
    .filter(([language])=>admittedExternalTraining.some(item=>item.sourceId===INDICCORP_V2_SOURCE_ID&&item.language===language))
    .map(([language,spec])=>({language,path:spec.path,blobSha1:spec.blobSha1,
     sha256:spec.sha256,sizeBytes:spec.sizeBytes})):[],
   sourceExport:externalSourceIds.includes(TATOEBA_SOURCE_ID)?{
    datasetVersion:tatoebaReceipt.datasetVersion,sourceSha256:tatoebaReceipt.sourceSha256,
    sourceBytes:tatoebaReceipt.sourceBytes,downloadUrl:TATOEBA_EXPORT_URL,
    acquisitionMode:tatoebaReceipt.sourceAcquisitionMode,trainingOnly:true
   }:null
  },
  targetCoverage:{baseLanguageCount:30,exactVariantTagCount:97,train:summarizeSplit(trainRows),validation:summarizeSplit(validationRows),test:summarizeSplit(testRows)},
  tokenizationReuse:{encodedDocumentsBySplit:{train:encodedTrainingDocuments.length,
    validation:encodedValidationDocuments.length,test:encodedTestDocuments.length},
   encodedTokensBySplit:encodedTokenCounts,trainingModelConsumers:2,evaluationModelConsumers:2,
   evaluationGroupConsumers:{baseLanguages:30,exactVariants:97},
   eachSplitTokenizedOnce:true,groupEvaluationReusedTestTokens:true,rawTextPersisted:false},
  trainingConfiguration:{epochs:opts.transformer.epochs,maxSamples:opts.transformer.maxSamples,
   perDocumentLimit:opts.transformer.perDocumentLimit,perLocaleSampleLimit:opts.transformer.perLocaleSampleLimit,
   externalPerLocaleSampleLimit:opts.transformer.perExternalLocaleSampleLimit,
   perLanguageSampleLimit:opts.transformer.perLanguageSampleLimit,
   balanceSourceFamilies:opts.transformer.balanceSourceFamilies,embeddingSize:opts.transformer.embeddingSize,
   hiddenSize:opts.transformer.hiddenSize,contextLength:opts.transformer.contextLength,
   transformerGradientClipNorm:opts.transformer.gradientClipNorm,
   trainingSeed,mlpSeed:opts.mlp.seed,transformerSeed:opts.transformer.seed,
   configurationSource:"environment-overrides-with-bounded-validation; explicit trainingOptions take precedence"},
  tokenizer:{format:tokenizer.format,version:tokenizer.version,vocabularySize:tokenizer.vocabulary.length,mergeOperations:tokenizer.merges.length,
   training:tokenizer.training,artifact:{file:"data30-tokenizer.json",sha256:tokenizerHash,bytes:Buffer.byteLength(tokenizerText+"\n","utf8")}},
  trainingBalance:{
   subwordMlp:summarizeData30TrainingBalance(mlp.training),
   subwordTransformer:summarizeData30TrainingBalance(transformer.training)
  },
  // Counts are emitted by each trainer from selected optimizer samples,
  // not inferred from admitted documents or source-manifest availability.
  optimizerConsumption:{
   mlp:summarizeOptimizerConsumption(mlp,[...new Set(targets.targets.map(x=>x.baseLanguage))].sort(),targets.targets.map(x=>x.baseLanguage+"/"+x.languageTag).sort()),
   transformer:summarizeOptimizerConsumption(transformer,[...new Set(targets.targets.map(x=>x.baseLanguage))].sort(),targets.targets.map(x=>x.baseLanguage+"/"+x.languageTag).sort())
  },
  tokenizerCoverage,
  models:{
   subwordMlp:{format:mlp.format,version:mlp.version,architecture:mlp.architecture,training:mlp.training,validation:summarizeMetric(mlpVal),test:summarizeMetric(mlpTest),
    testByLanguage:Object.fromEntries(Object.entries(mlpByLang).map(([k,v])=>[k,summarizeMetric(v)])),
    testByVariant:Object.fromEntries(Object.entries(mlpByVariant).map(([k,v])=>[k,summarizeMetric(v)])),
    checkpoint:{file:"data30-subword-mlp.json",...mlpSaved}},
   subwordTransformer:{format:transformer.format,version:transformer.version,architecture:transformer.architecture,
    training:transformer.training,
    gradientClipping:{maximumNorm:transformer.training.gradientClipNorm,
     gradientNormByEpoch:transformer.training.gradientNormByEpoch,
     clippedStepsByEpoch:transformer.training.clippedStepsByEpoch,
     totalClippedSteps:transformer.training.clippedStepsByEpoch.reduce((sum,count)=>sum+(count??0),0),
     epochsWithoutHistoricalTelemetry:transformer.training.clippedStepsByEpoch.filter(count=>count===null).length},
    validation:summarizeMetric(trVal),test:summarizeMetric(trTest),
    testByLanguage:Object.fromEntries(Object.entries(byLang).map(([k,v])=>[k,summarizeMetric(v)])),
    testByVariant:Object.fromEntries(Object.entries(byVariant).map(([k,v])=>[k,summarizeMetric(v)])),
    checkpoint:{file:"data30-subword-transformer.json",...transformerSaved}}},
  generationSmoke:{outputCount:generation.length,byLanguage:generation,generatedTextPublished:false}};
 await writeFile(join(out.path,"report.json"),JSON.stringify(report,null,2)+"\n",{encoding:"utf8",mode:0o600});
 return {report,outputDirectory:out.path,autoCreatedOutputDirectory:out.autoCreated};
}
async function main(){
 const includeIndicCorp=process.env.DATA30_INCLUDE_INDICCORP_V2??"false";
 const includeTatoeba=process.env.DATA30_INCLUDE_TATOEBA_CC0??"false";
 invariant(includeIndicCorp==="true"||includeIndicCorp==="false", "DATA30_INCLUDE_INDICCORP_V2 must be true or false.");
 invariant(includeTatoeba==="true"||includeTatoeba==="false", "DATA30_INCLUDE_TATOEBA_CC0 must be true or false.");
 const external=[];let tatoebaReceipt=null;
 if(includeIndicCorp==="true")external.push(...(await prepareIndicCorpV2TrainingCorpus()).documents);
 if(includeTatoeba==="true"){
  const version=validateData30TatoebaDatasetVersion(process.env.DATA30_TATOEBA_CC0_VERSION);
  const loaded=await loadData30TatoebaCc0TrainingDocuments({datasetVersion:version});
  external.push(...loaded.documents);tatoebaReceipt=loaded.receipt;
 }
 const ownedDocuments=await loadData30OriginalDocuments();
 const supplementalTrainingDocuments=await loadData30OriginalSupplementTrainingDocuments({baseDocuments:ownedDocuments});
 const result=await runData30NeuralTraining({documents:ownedDocuments,supplementalTrainingDocuments,externalTrainingDocuments:external,tatoebaReceipt}),r=result.report;
 process.stdout.write(JSON.stringify({status:r.status,sourceDocuments:r.sourceData.documentCount,projectOriginalSupplementDocuments:r.projectOriginalSupplementData.documents,projectOriginalSupplementDocumentsBySource:r.trainingPolicy.projectOriginalSupplementDocumentsBySource,
  trainDocuments:r.targetCoverage.train.documents,validationDocuments:r.targetCoverage.validation.documents,testDocuments:r.targetCoverage.test.documents,
  trainingSamples:{subwordMlp:r.models.subwordMlp.training.samples,subwordTransformer:r.models.subwordTransformer.training.samples},
  trainingSources:r.trainingPolicy.trainingSources,
  externalTrainingDocuments:r.trainingPolicy.externalTrainingDocuments,
  externalTrainingDocumentsByLanguage:r.trainingPolicy.externalTrainingDocumentsByLanguage,
  externalSourcesUsed:r.trainingPolicy.externalSourcesUsed,
  transformerGradientClipping:r.models.subwordTransformer.gradientClipping,
  transformerHeldOut:r.models.subwordTransformer.test,evaluatedLanguages:Object.keys(r.models.subwordTransformer.testByLanguage).length,
  evaluatedVariants:Object.keys(r.models.subwordTransformer.testByVariant).length,generationSmokeLanguages:r.generationSmoke.outputCount,
  artifactDirectory:result.outputDirectory},null,2)+"\n");}
if(process.argv[1]&&resolve(process.argv[1])===fileURLToPath(import.meta.url))
 main().catch(e=>{process.stderr.write(String(e?.stack??e)+"\n");process.exitCode=1;});
