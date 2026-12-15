#!/usr/bin/env node
/**
 * Standalone DATA-30 neural motor baseline.
 * It trains only on the project-owned original-writing corpus in 2/.
 * No Area 3 runtime, contract, source bridge or external text is imported.
 */
import { createHash } from "node:crypto";
import { chmod, lstat, mkdir, mkdtemp, readFile, readdir, realpath, writeFile } from "node:fs/promises";
import { dirname, isAbsolute, join, relative, resolve, sep } from "node:path";
import { fileURLToPath } from "node:url";
import { tmpdir } from "node:os";
import { loadArea2SourceCorpusTargetCatalog } from "./source-corpus-target-catalog.mjs";
import { trainMultilingualSubwordTokenizer } from "./multilingual-subword-tokenizer.mjs";
import { encodeNeuralSubwordTrainingDocuments,trainNeuralSubwordLanguageModel,evaluateNeuralSubwordLanguageModel,evaluateNeuralSubwordLanguageModelGroups,
 serializeNeuralSubwordLanguageModel,trainNeuralSubwordTransformer,evaluateNeuralSubwordTransformer,
 evaluateNeuralSubwordTransformerGroups,generateNeuralSubwordTransformerText,serializeNeuralSubwordTransformer
} from "./neural-subword-language-model.mjs";
import { createNeuralTrainingCheckpointStore } from "./neural-training-checkpoint-store.mjs";
const HERE=dirname(fileURLToPath(import.meta.url)),DEFAULT_PROJECT_ROOT=resolve(HERE,"../..");
export const EXPECTED_DOCUMENT_COUNT=1940;
const DATASET_ID="AREA2-DATA30-ORIGINAL-WRITTEN-CORPUS",AUTHORSHIP_CLASS="assistant-generated-original-project-writing";
function invariant(v,m){if(!v)throw new Error("DATA-30 standalone neural motor: "+m);}
function elapsedMilliseconds(start){return Number(process.hrtime.bigint()-start)/1e6;}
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
function summarizeSplit(rows){const langs={},tags={},bytesByLanguage={},bytesByVariant={},codepointsByLanguage={},codepointsByVariant={};let utf8Bytes=0,unicodeCodepoints=0,minDocumentCodepoints=Infinity,maxDocumentCodepoints=0;
 for(const d of rows){const language=d.baseLanguage,variant=d.variantTag,bytes=Buffer.byteLength(d.text,"utf8"),codepoints=Array.from(d.text).length;
  langs[language]=(langs[language]??0)+1;tags[variant]=(tags[variant]??0)+1;
  bytesByLanguage[language]=(bytesByLanguage[language]??0)+bytes;bytesByVariant[variant]=(bytesByVariant[variant]??0)+bytes;
  codepointsByLanguage[language]=(codepointsByLanguage[language]??0)+codepoints;codepointsByVariant[variant]=(codepointsByVariant[variant]??0)+codepoints;
  utf8Bytes+=bytes;unicodeCodepoints+=codepoints;minDocumentCodepoints=Math.min(minDocumentCodepoints,codepoints);maxDocumentCodepoints=Math.max(maxDocumentCodepoints,codepoints);}
 return {documents:rows.length,baseLanguageCount:new Set(rows.map(x=>x.baseLanguage)).size,exactVariantTagCount:new Set(rows.map(x=>x.variantTag)).size,
  utf8Bytes,unicodeCodepoints,meanDocumentCodepoints:rows.length?unicodeCodepoints/rows.length:0,minDocumentCodepoints:rows.length?minDocumentCodepoints:0,maxDocumentCodepoints,
  documentsByLanguage:Object.fromEntries(Object.entries(langs).sort()),documentsByVariant:Object.fromEntries(Object.entries(tags).sort()),
  utf8BytesByLanguage:Object.fromEntries(Object.entries(bytesByLanguage).sort()),utf8BytesByVariant:Object.fromEntries(Object.entries(bytesByVariant).sort()),
  codepointsByLanguage:Object.fromEntries(Object.entries(codepointsByLanguage).sort()),codepointsByVariant:Object.fromEntries(Object.entries(codepointsByVariant).sort())};}
function summarizeMetric(m){const keys=["samples","crossEntropy","perplexity","nextTokenAccuracy","unknownTargets","targetUtf8Bytes","bitsPerByte"];
 return Object.fromEntries(keys.filter(k=>m[k]!==undefined).map(k=>[k,m[k]]));}
async function privateOutput(requested,root){const auto=!requested,path=auto?await mkdtemp(join(tmpdir(),"data30-neural-motor-")):resolve(requested);
 await mkdir(path,{recursive:true,mode:0o700});await chmod(path,0o700);const info=await lstat(path);
 invariant(!info.isSymbolicLink()&&info.isDirectory(),"artifact output must be a real private directory.");
 const actual=await realpath(path);invariant(!within(resolve(root),actual),"neural artifacts must stay outside the repository.");
 if(process.platform!=="win32")invariant(((await lstat(actual)).mode&0o077)===0,"neural artifact directory must be private.");
 return {path:actual,autoCreated:auto};}
export async function runData30NeuralTraining({root=DEFAULT_PROJECT_ROOT,documents,targetCatalog,outputDirectory,trainingOptions={}}={}){
 const runStartedAt=process.hrtime.bigint();
 const targets=targetCatalog??await loadArea2SourceCorpusTargetCatalog(),source=documents??await loadData30OriginalDocuments({root,targetCatalog:targets});
 const split=rebalanceData30OriginalWritingSplits(source,targets),trainRows=split.filter(x=>x.split==="train"),
  validationRows=split.filter(x=>x.split==="validation"),testRows=split.filter(x=>x.split==="test");
 const mapDoc=d=>({text:d.text.normalize("NFC"),language:d.baseLanguage,variant:d.variantTag,split:d.split,
  documentId:d.documentId,sourceId:DATASET_ID,sourceVersion:"1.0.0",sourceLicense:"project-original-no-third-party",provenanceId:d.sourceId});
 const train=trainRows.map(mapDoc),validation=validationRows.map(mapDoc),testDocs=testRows.map(mapDoc);
 const out=await privateOutput(outputDirectory??process.env.DATA30_NEURAL_ARTIFACT_DIR,root);
 const opts={
  tokenizer:{maxVocabulary:768,maxMergeOperations:128,minPairFrequency:2,...(trainingOptions.tokenizer??{})},
  mlp:{embeddingSize:8,hiddenSize:16,contextLength:4,epochs:1,learningRate:0.025,maxSamples:1600,
   perDocumentLimit:16,perLocaleSampleLimit:24,perLanguageSampleLimit:120,seed:30121501,...(trainingOptions.mlp??{})},
  transformer:{embeddingSize:8,hiddenSize:16,contextLength:4,epochs:1,learningRate:0.015,maxSamples:1200,
   perDocumentLimit:12,perLocaleSampleLimit:20,perLanguageSampleLimit:100,seed:30121502,...(trainingOptions.transformer??{})},
  evaluation:{maxSamples:6000,perDocumentLimit:8,perLocaleSampleLimit:64,perLanguageSampleLimit:300,...(trainingOptions.evaluation??{})}
 };
 const tokenizerStartedAt=process.hrtime.bigint();
 const tokenizer=trainMultilingualSubwordTokenizer(train,opts.tokenizer);
 const tokenizerTrainingMs=elapsedMilliseconds(tokenizerStartedAt);
 invariant(tokenizer.training.observedLanguages.length===30&&tokenizer.training.observedVariants.length===97,"BPE tokenizer did not observe all 30/97 targets.");
 // Encode the train partition once; both architectures reuse the exact same verified BPE cache.
 const encodingStartedAt=process.hrtime.bigint();
 const encodedTrainingDocuments=encodeNeuralSubwordTrainingDocuments(tokenizer,train);
 const sharedBpeEncodingMs=elapsedMilliseconds(encodingStartedAt);
 const store=createNeuralTrainingCheckpointStore(out.path);
 const resume=trainingOptions.resume===true||process.env.DATA30_NEURAL_RESUME==="1";
 const checkpointOptions=(id)=>({checkpointId:id,
  ...(resume?{resumeCheckpoint:store.load(id+".epoch")??null}:{}),
  onEpochCheckpoint:checkpoint=>store.save(id+".epoch",checkpoint)});
 const mlpStartedAt=process.hrtime.bigint();
 const mlp=trainNeuralSubwordLanguageModel(tokenizer,train,{...opts.mlp,encodedDocuments:encodedTrainingDocuments,...checkpointOptions("data30-subword-mlp")});
 const mlpTrainingMs=elapsedMilliseconds(mlpStartedAt);
 const transformerStartedAt=process.hrtime.bigint();
 const transformer=trainNeuralSubwordTransformer(tokenizer,train,{...opts.transformer,encodedDocuments:encodedTrainingDocuments,...checkpointOptions("data30-subword-transformer")});
 const transformerTrainingMs=elapsedMilliseconds(transformerStartedAt);
 const evaluationStartedAt=process.hrtime.bigint();
 const mlpVal=evaluateNeuralSubwordLanguageModel(tokenizer,mlp,validation,opts.evaluation),mlpTest=evaluateNeuralSubwordLanguageModel(tokenizer,mlp,testDocs,opts.evaluation);
 const trVal=evaluateNeuralSubwordTransformer(tokenizer,transformer,validation,opts.evaluation),trTest=evaluateNeuralSubwordTransformer(tokenizer,transformer,testDocs,opts.evaluation);
 const byLang=evaluateNeuralSubwordTransformerGroups(tokenizer,transformer,testDocs,x=>x.language,{maxSamplesPerGroup:128,perDocumentLimit:8});
 const byVariant=evaluateNeuralSubwordTransformerGroups(tokenizer,transformer,testDocs,x=>x.variant,{maxSamplesPerGroup:64,perDocumentLimit:8});
 invariant(Object.keys(byLang).length===30&&Object.keys(byVariant).length===97,"held-out Transformer evaluation misses target languages or variants.");
 const evaluationMs=elapsedMilliseconds(evaluationStartedAt);
 const generation=[];
 for(const language of targets.packages.keys()){const d=train.find(x=>x.language===language);invariant(d,"generation prompt missing for "+language);
  const prompt=Array.from(d.text).slice(0,20).join(""),generated=generateNeuralSubwordTransformerText(tokenizer,transformer,prompt,{maxTokens:8,temperature:0.85,seed:30121503});
  invariant(generated.startsWith(prompt),"Transformer inference did not preserve prompt for "+language);
  generation.push({language,promptCodepoints:Array.from(prompt).length,generatedSuffixCodepoints:Array.from(generated.slice(prompt.length)).length});}
 const mlpSaved=store.save("data30-subword-mlp",JSON.parse(serializeNeuralSubwordLanguageModel(mlp)));
 const transformerSaved=store.save("data30-subword-transformer",JSON.parse(serializeNeuralSubwordTransformer(transformer)));
 const tokenizerText=JSON.stringify(tokenizer),tokenizerHash=sha256(tokenizerText);
 await writeFile(join(out.path,"data30-tokenizer.json"),tokenizerText+"\n",{encoding:"utf8",mode:0o600});
 const report={schemaVersion:"1.0.0",runId:"DATA30-OWNED-CORPUS-NEURAL-MOTOR-BASELINE",createdAt:new Date().toISOString(),
  status:"experimental-trained-owned-original-corpus-only",architectureScope:"DATA-30 standalone; no Area 3 runtime or external text bridge",
  sourceData:{datasetId:DATASET_ID,documentCount:source.length,authorshipClass:AUTHORSHIP_CLASS,humanAuthored:false,thirdPartyContentUsed:false,translationSourceCount:0,goldStatus:"not-gold"},
  trainingPolicy:{trainingSources:[DATASET_ID],externalSourcesUsed:[],rawTextPublished:false,humanGold:false,productionEligible:false,
   data30OwnedCorpusEffect:"none; this run trains an experimental model checkpoint only"},
  targetCoverage:{baseLanguageCount:30,exactVariantTagCount:97,train:summarizeSplit(trainRows),validation:summarizeSplit(validationRows),test:summarizeSplit(testRows)},
  trainingPreparation:{optimizerInputTokenizationPasses:1,encodedTrainingDocuments:encodedTrainingDocuments.length,
   reusedByArchitectures:["subwordMlp","subwordTransformer"],retokenizedPerArchitecture:false},
  runtimeMeasurements:{clock:"process.hrtime.bigint",unit:"milliseconds",tokenizerTrainingMs,sharedBpeEncodingMs,
   mlpTrainingMs,transformerTrainingMs,evaluationMs,totalRunMs:elapsedMilliseconds(runStartedAt),
   note:"single-run phase timings; not a before/after benchmark or a hardware-normalized performance claim"},
  checkpointing:{enabled:true,resumeRequested:resume,storage:"private-output-directory",
   mlp:{resumedFromEpoch:mlp.training.resumedFromEpoch,completedEpochs:mlp.training.completedEpochs},
   transformer:{resumedFromEpoch:transformer.training.resumedFromEpoch,completedEpochs:transformer.training.completedEpochs}},
  tokenizer:{format:tokenizer.format,version:tokenizer.version,vocabularySize:tokenizer.vocabulary.length,
   training:tokenizer.training,artifact:{file:"data30-tokenizer.json",sha256:tokenizerHash,bytes:Buffer.byteLength(tokenizerText+"\n","utf8")}},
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
