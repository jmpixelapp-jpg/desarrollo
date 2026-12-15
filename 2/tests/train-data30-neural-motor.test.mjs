import test from "node:test";
import assert from "node:assert/strict";
import { mkdtemp,readFile,readdir,rm,stat } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join,resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { compareData30NeuralRuns } from "../scripts/compare-data30-neural-runs.mjs";
import { loadArea2SourceCorpusTargetCatalog } from "../scripts/source-corpus-target-catalog.mjs";
import { loadData30CommonVoiceTrainingFeed,loadData30TatoebaTrainingFeed,loadData30IndicCorpV2TrainingDocuments,loadData30OriginalDocuments,rebalanceData30OriginalWritingSplits,runData30NeuralTraining,summarizeData30TrainingBalance } from "../scripts/train-data30-neural-motor.mjs";
import { createHash } from "node:crypto";
import { INDICCORP_V2_COMMIT,INDICCORP_V2_LANGUAGES,INDICCORP_V2_SOURCE_ID } from "../scripts/prepare-indiccorp-v2-training-corpus.mjs";
import { chmod,writeFile } from "node:fs/promises";
const ROOT=resolve(fileURLToPath(new URL("../../",import.meta.url)));

function makeIndicCorpPreparedFixture(){
 const starts={bn:0x0985,hi:0x0905,ta:0x0b85,ur:0x0620},widths={bn:53,hi:53,ta:53,ur:43},documents=[];
 for(const [language,spec] of Object.entries(INDICCORP_V2_LANGUAGES)){
  for(let line=1;line<=32;line++){
   const text=Array.from({length:64},(_,i)=>String.fromCodePoint(starts[language]+((i+line)%widths[language]))).join("")+
    " verified sample "+language+" "+line;
   const textSha256=createHash("sha256").update(text,"utf8").digest("hex");
   const sourceRecordId=createHash("sha256").update(INDICCORP_V2_SOURCE_ID+"|"+INDICCORP_V2_COMMIT+
    "|"+language+"|"+line+"|"+textSha256).digest("hex");
   documents.push({datasetId:INDICCORP_V2_SOURCE_ID,datasetVersion:INDICCORP_V2_COMMIT,
    upstreamDatasetId:"ai4bharat/IndicCorpV2",license:"cc0-1.0",sourceId:INDICCORP_V2_SOURCE_ID,
    sourceRecordId,documentId:sourceRecordId,
    sourceUrl:"https://github.com/rony0000013/indiccorpV2-5k/blob/"+INDICCORP_V2_COMMIT+"/"+spec.path,
    sourceCommitSha:INDICCORP_V2_COMMIT,sourcePath:spec.path,sourceBlobSha1:spec.blobSha1,
    sourceFileSha256:spec.sha256,sourceLineNumber:line,textSha256,language,variant:language,
    split:"train",sampleLimit:8,text});
  }
 }
 return {documents,report:{datasetId:INDICCORP_V2_SOURCE_ID,datasetVersion:INDICCORP_V2_COMMIT,
  license:"cc0-1.0",evaluationUse:false}};
}

test("training balance receipt flags a real corpus bottleneck but not a configured quota",()=>{
 const languages=Array.from({length:30},(_,index)=>"lang-"+String(index).padStart(2,"0"));
 const constrained=Object.fromEntries(languages.map((language,index)=>[language,index===0?12:100]));
 const bottleneck=summarizeData30TrainingBalance({
  availableSamplesByLanguage:constrained,localeCountByLanguage:Object.fromEntries(languages.map(language=>[language,4])),
  sourceFamilyBucketCountByLanguage:Object.fromEntries(languages.map(language=>[language,4])),
  samples:360,commonLanguageSampleQuota:12,globalLanguageSampleBudget:80,
  configuredPerLocaleSampleLimit:32,configuredPerLanguageSampleLimit:120,configuredPerDocumentSampleLimit:20
 });
 assert.equal(bottleneck.quotaLimitedByCorpus,true);
 assert.equal(bottleneck.minimumAvailableSamplesPerLanguage,12);
 assert.deepEqual(bottleneck.languagesAtMinimumAvailability,["lang-00"]);
 const budgetLimited=summarizeData30TrainingBalance({
  availableSamplesByLanguage:Object.fromEntries(languages.map(language=>[language,100])),
  localeCountByLanguage:Object.fromEntries(languages.map(language=>[language,4])),
  sourceFamilyBucketCountByLanguage:Object.fromEntries(languages.map(language=>[language,4])),
  samples:2400,commonLanguageSampleQuota:80,globalLanguageSampleBudget:80,
  configuredPerLocaleSampleLimit:32,configuredPerLanguageSampleLimit:120,
  configuredPerDocumentSampleLimit:20
 });
 assert.equal(budgetLimited.quotaLimitedByCorpus,false);
 assert.equal(budgetLimited.commonLanguageSampleQuota,80);
 const localeLimited=summarizeData30TrainingBalance({
  availableSamplesByLanguage:Object.fromEntries(languages.map(language=>[language,100])),
  localeCountByLanguage:Object.fromEntries(languages.map(language=>[language,1])),
  sourceFamilyBucketCountByLanguage:Object.fromEntries(languages.map(language=>[language,1])),
  samples:2400,commonLanguageSampleQuota:8,globalLanguageSampleBudget:80,
  configuredPerLocaleSampleLimit:8,configuredPerLanguageSampleLimit:120,
  configuredPerDocumentSampleLimit:20,sourceFamilyBalancingEnabled:false
 });
 assert.equal(localeLimited.effectiveConfiguredQuotaPerLanguage,8);
 assert.equal(localeLimited.quotaLimitedByCorpus,false);
 const familyBalanced=summarizeData30TrainingBalance({
  availableSamplesByLanguage:Object.fromEntries(languages.map(language=>[language,100])),
  localeCountByLanguage:Object.fromEntries(languages.map(language=>[language,1])),
  sourceFamilyBucketCountByLanguage:Object.fromEntries(languages.map(language=>[language,2])),
  samples:480,commonLanguageSampleQuota:16,globalLanguageSampleBudget:80,
  configuredPerLocaleSampleLimit:8,configuredPerLanguageSampleLimit:120,
  configuredPerDocumentSampleLimit:20,sourceFamilyBalancingEnabled:true
 });
 assert.equal(familyBalanced.effectiveConfiguredQuotaPerLanguage,16);
 assert.equal(familyBalanced.sourceFamilyBalancingEnabled,true);
 assert.equal(familyBalanced.quotaLimitedByCorpus,false);
 assert.equal(familyBalanced.quotaLimitedByCorpus,false);
});



test("DATA-30 validates pinned IndicCorpV2 and maps only four exact base tags into train",async()=>{
 const targets=await loadArea2SourceCorpusTargetCatalog(),prepared=makeIndicCorpPreparedFixture();
 const duplicate=prepared.documents[0];
 const loaded=await loadData30IndicCorpV2TrainingDocuments({enabled:true,targetCatalog:targets,
  ownedDocuments:[{documentId:duplicate.documentId,baseLanguage:duplicate.language,variantTag:duplicate.variant,text:duplicate.text}],
  prepareImpl:async()=>prepared});
 assert.equal(loaded.documents.length,127);
 assert.equal(loaded.receipt.duplicatesSkipped,1);
 assert.deepEqual(loaded.receipt.targetLanguages,["bn","hi","ta","ur"]);
 assert.ok(loaded.documents.every(item=>item.split==="train"&&item.sourceId===INDICCORP_V2_SOURCE_ID));
});
test("DATA-30 keeps pinned IndicCorpV2 acquisition opt-in and never calls it by default",async()=>{
 let calls=0;
 const result=await loadData30IndicCorpV2TrainingDocuments({enabled:false,prepareImpl:async()=>{calls++;throw new Error("must not fetch");}});
 assert.equal(calls,0);
 assert.equal(result.receipt.status,"not-enabled");
 assert.equal(result.receipt.trainingOnly,true);
 assert.deepEqual(result.documents,[]);
});
test("DATA-30 loads only private, policy-validated Common Voice CC0 records into train",async()=>{
 const targets=await loadArea2SourceCorpusTargetCatalog(),owned=await loadData30OriginalDocuments({root:ROOT,targetCatalog:targets});
 const privateDir=await mkdtemp(join(tmpdir(),"data30-cv-private-"));
 try{
  await chmod(privateDir,0o700);
  const tag=targets.targets.find(x=>x.baseLanguage==="en").languageTag;
  const text="This is a verified public domain training sentence for English.";
  const record={schemaVersion:"1.0.0",documentId:"mozilla-common-voice-v27-test-record",datasetId:"mozilla-common-voice",
   datasetVersion:"v27.0",baseLanguage:"en",languageTag:tag,license:"cc0-1.0",textType:"sentence",
   audioIncluded:false,speakerMetadataIncluded:false,sourceUrl:"https://mozilladatacollective.com/datasets/testdataset",
   sourceRecordId:"cv-test-record",text,textSha256:createHash("sha256").update(text,"utf8").digest("hex")};
  const feed=join(privateDir,"prepared-training.jsonl");
  await writeFile(feed,JSON.stringify(record)+"\n",{mode:0o600});
  const loaded=await loadData30CommonVoiceTrainingFeed({feedPath:feed,root:ROOT,targetCatalog:targets,ownedDocuments:owned});
  assert.equal(loaded.documents.length,1);
  assert.equal(loaded.documents[0].split,"train");
  assert.equal(loaded.documents[0].sourceId,"mozilla-common-voice");
  assert.equal(loaded.receipt.documentsAccepted,1);
  assert.equal(loaded.receipt.evaluationSplitChanged,false);
  const overlapText=owned.find(d=>d.baseLanguage==="en").text;
  const overlapping={...record,documentId:"mozilla-common-voice-v27-overlap",sourceRecordId:"cv-overlap",
   text:overlapText,textSha256:createHash("sha256").update(overlapText,"utf8").digest("hex")};
  await writeFile(feed,[record,overlapping].map(item=>JSON.stringify(item)).join("\n")+"\n",{mode:0o600});
  const deduped=await loadData30CommonVoiceTrainingFeed({feedPath:feed,root:ROOT,targetCatalog:targets,ownedDocuments:owned});
  assert.equal(deduped.documents.length,1);
  assert.equal(deduped.receipt.duplicatesSkipped,1);
 }finally{await rm(privateDir,{recursive:true,force:true});}
});

test("DATA-30 loads only fresh private Tatoeba CC0 sentence records into train and deduplicates against owned text",async()=>{
 const privateDir=await mkdtemp(join(tmpdir(),"data30-tatoeba-private-"));
 try{
  const makeRecord=(id,text)=>({schemaVersion:"1.0.0",documentId:"tatoeba-cc0-2026-12-15-"+id,
   datasetId:"tatoeba-cc0",datasetVersion:"2026-12-15",baseLanguage:"en",languageTag:"en",
   languageTagWasExplicit:false,sourceLanguageCode:"eng",textType:"sentence",collection:"cc0-original-sentence",
   title:"Tatoeba CC0 sentence "+id,creator:"Tatoeba CC0 contributors",sourceRecordId:String(id),
   sourceUrl:"https://tatoeba.org/en/sentences/show/"+id,license:"cc0-1.0",attributionRequired:false,
   attribution:null,textSha256:createHash("sha256").update(text,"utf8").digest("hex"),
   speakerMetadataIncluded:false,audioIncluded:false,text});
  const duplicate="A verified English sentence already present in the project corpus.";
  const unique="A separate verified English sentence for the auxiliary training feed.";
  const feed=join(privateDir,"prepared-training.jsonl");
  await writeFile(feed,[makeRecord(101,duplicate),makeRecord(102,unique)].map(x=>JSON.stringify(x)).join("\\n")+"\\n",{mode:0o600});
  const loaded=await loadData30TatoebaTrainingFeed({feedPath:feed,root:ROOT,ownedDocuments:[{documentId:"owned-1",variantTag:"en",text:duplicate}]});
  assert.equal(loaded.receipt.status,"loaded-fresh-cc0-training-only");
  assert.equal(loaded.receipt.documentsRead,2);
  assert.equal(loaded.receipt.documentsAccepted,1);
  assert.equal(loaded.receipt.duplicatesSkipped,1);
  assert.equal(loaded.documents[0].documentId,"tatoeba-cc0-2026-12-15-102");
  assert.equal(loaded.documents[0].split,"train");
  assert.equal(loaded.documents[0].sourceLicense,"cc0-1.0");
  assert.equal(loaded.receipt.evaluationSplitChanged,false);
 }finally{await rm(privateDir,{recursive:true,force:true});}
});

test("DATA-30 standalone neural motor trains the owned original corpus across all 30 languages and 97 variants",async()=>{
 const targets=await loadArea2SourceCorpusTargetCatalog(),documents=await loadData30OriginalDocuments({root:ROOT,targetCatalog:targets});
 const split=rebalanceData30OriginalWritingSplits(documents,targets);
 for(const name of ["train","validation","test"]){const rows=split.filter(x=>x.split===name);
  assert.equal(new Set(rows.map(x=>x.baseLanguage)).size,30);assert.equal(new Set(rows.map(x=>x.variantTag)).size,97);}
 const output=await mkdtemp(join(tmpdir(),"data30-neural-motor-test-baseline-"));
 const candidateOutput=await mkdtemp(join(tmpdir(),"data30-neural-motor-test-candidate-"));
 try{const result=await runData30NeuralTraining({root:ROOT,documents,targetCatalog:targets,outputDirectory:output,externalIndicCorpV2:true,indicCorpPrepareImpl:async()=>makeIndicCorpPreparedFixture()}),r=result.report;
  assert.equal(r.status,"experimental-trained-owned-original-plus-approved-external-training");assert.equal(r.sourceData.documentCount,1940);
  assert.match(r.evaluationIdentity.testSplitFingerprint,/^[a-f0-9]{64}$/u);
  assert.equal(r.evaluationIdentity.method,"sha256 of sorted held-out document IDs, exact locale tags and normalized text hashes");
  assert.equal(r.evaluationIdentity.testDocuments,r.targetCoverage.test.documents);
  const expectedHeldOutFingerprint=createHash("sha256").update(JSON.stringify(split.filter(d=>d.split==="test")
   .map(d=>({documentId:d.documentId,language:d.baseLanguage,variant:d.variantTag,
    textSha256:createHash("sha256").update(d.text.normalize("NFC"),"utf8").digest("hex")}))
   .sort((a,b)=>a.documentId.localeCompare(b.documentId)))).digest("hex");
  assert.equal(r.evaluationIdentity.testSplitFingerprint,expectedHeldOutFingerprint);
  assert.equal(r.sourceData.humanAuthored,false);assert.equal(r.sourceData.thirdPartyContentUsed,false);
  assert.equal(r.externalTrainingFeed.status,"not-configured");
  assert.equal(r.externalTrainingSources.indicCorpV2.documentsAccepted,128);
  assert.equal(r.trainingInput.indicCorpV2Documents,128);
  assert.equal(r.trainingInput.commonVoiceDocuments,0);
  assert.equal(r.trainingInput.thirdPartyTextUsedForTraining,true);
  assert.equal(r.trainingInput.projectOriginalCorpusMutated,false);
  assert.equal(r.trainingInput.evaluationSplitsMutated,false);
  assert.deepEqual(r.trainingPolicy.externalSourcesUsed,[INDICCORP_V2_SOURCE_ID+"@"+INDICCORP_V2_COMMIT]);
  for(const name of ["subwordMlp","subwordTransformer"]){
   assert.ok(r.models[name].training.selectedSamplesBySourceFamily["licensed-external"]>0);
   assert.ok(r.models[name].training.selectedSamplesBySourceFamily["project-original"]>0);
   const sourceSamples=r.models[name].training.selectedSamplesBySource;
   const sourceSamplesByLanguage=r.models[name].training.selectedSamplesBySourceAndLanguage;
   assert.ok(sourceSamples[INDICCORP_V2_SOURCE_ID]>0);
   assert.equal(Object.keys(sourceSamplesByLanguage).length,30);
   for(const language of ["bn","hi","ta","ur"]){
    assert.ok(sourceSamplesByLanguage[language][INDICCORP_V2_SOURCE_ID]>0,
     name+" must actually consume IndicCorpV2 samples for "+language);
   }
  }
  assert.equal(r.trainingInput.projectOriginalTrainDocuments,r.targetCoverage.train.documents);
  assert.equal(r.trainingInput.totalTrainDocuments,r.tokenizationReuse.encodedDocumentsBySplit.train);
  assert.deepEqual(r.tokenizationReuse.encodedDocumentsBySplit,{
   train:r.trainingInput.totalTrainDocuments,validation:r.targetCoverage.validation.documents,test:r.targetCoverage.test.documents});
  for(const count of Object.values(r.tokenizationReuse.encodedTokensBySplit))assert.ok(count>0);
  assert.equal(r.tokenizationReuse.trainingModelConsumers,2);
  assert.equal(r.tokenizationReuse.evaluationModelConsumers,2);
  assert.deepEqual(r.tokenizationReuse.evaluationGroupConsumers,{baseLanguages:30,exactVariants:97});
  assert.equal(r.tokenizationReuse.eachSplitTokenizedOnce,true);
  assert.equal(r.tokenizationReuse.groupEvaluationReusedTestTokens,true);
  assert.equal(r.tokenizationReuse.rawTextPersisted,false);
  assert.deepEqual(r.trainingConfiguration,{epochs:3,maxSamples:2400,perDocumentLimit:20,
   perLocaleSampleLimit:32,perLanguageSampleLimit:120,embeddingSize:8,hiddenSize:16,contextLength:4,
   configurationSource:"environment-overrides-with-bounded-validation; explicit trainingOptions take precedence"});
  for(const [name,balance] of Object.entries(r.trainingBalance)){
   assert.equal(balance.baseLanguageCount,30,name+" must expose all base languages");
   assert.equal(Object.keys(balance.availableSamplesByLanguage).length,30);
   assert.equal(Object.keys(balance.localeCountByLanguage).length,30);
   assert.equal(Object.keys(balance.sourceFamilyBucketCountByLanguage).length,30);
   assert.ok(balance.minimumAvailableSamplesPerLanguage<=balance.maximumAvailableSamplesPerLanguage);
   assert.ok(balance.commonLanguageSampleQuota<=balance.globalLanguageSampleBudget);
   assert.equal(balance.selectedSamples,r.models[name].training.samples);
   const bucketCounts=balance.sourceFamilyBalancingEnabled
    ?Object.values(balance.sourceFamilyBucketCountByLanguage)
    :Object.values(balance.localeCountByLanguage);
   const expectedQuota=Math.min(balance.configuredPerLanguageSampleLimit,
    balance.globalLanguageSampleBudget,...bucketCounts.map(count=>count*balance.configuredPerLocaleSampleLimit));
   assert.equal(balance.effectiveConfiguredQuotaPerLanguage,expectedQuota);
   assert.equal(balance.quotaLimitedByCorpus,
    balance.minimumAvailableSamplesPerLanguage<balance.effectiveConfiguredQuotaPerLanguage);
  }
  assert.deepEqual(r.trainingPolicy.externalSourcesUsed,[INDICCORP_V2_SOURCE_ID+"@"+INDICCORP_V2_COMMIT]);assert.equal(r.trainingPolicy.humanGold,false);assert.equal(r.trainingPolicy.productionEligible,false);
  assert.equal(r.targetCoverage.train.baseLanguageCount,30);assert.equal(r.targetCoverage.train.exactVariantTagCount,97);
  assert.equal(r.targetCoverage.validation.exactVariantTagCount,97);assert.equal(r.targetCoverage.test.exactVariantTagCount,97);
  assert.ok(r.models.subwordMlp.training.samples>=100);assert.ok(r.models.subwordTransformer.training.samples>=100);
  for(const name of ["subwordMlp","subwordTransformer"]){
   const training=r.models[name].training;
   assert.equal(Object.values(training.selectedSamplesBySourceFamily).reduce((a,n)=>a+n,0),training.samples);
   assert.equal(Object.keys(training.selectedSamplesBySourceFamilyAndLanguage).length,30);
   assert.equal(Object.values(training.selectedSamplesBySource).reduce((a,n)=>a+n,0),training.samples);
   assert.equal(Object.values(training.selectedSamplesBySourceAndLanguage).reduce((a,sources)=>a+Object.values(sources).reduce((x,n)=>x+n,0),0),training.samples);
   assert.ok(Object.values(training.selectedSamplesBySourceFamilyAndLanguage).every(families=>
    Object.values(families).reduce((a,n)=>a+n,0)>0));
  }
  for(const name of ["subwordMlp","subwordTransformer"]){
   assert.equal(Object.keys(r.models[name].training.selectedSamplesByLanguage).length,30);
   assert.equal(Object.keys(r.models[name].training.selectedSamplesByLocale).length,97);
   assert.ok(Object.values(r.models[name].training.selectedSamplesByLanguage).every(n=>n>0));
   assert.ok(Object.values(r.models[name].training.selectedSamplesByLocale).every(n=>n>0));
  }
  assert.ok(Number.isFinite(r.models.subwordTransformer.test.bitsPerByte));assert.ok(Number.isFinite(r.models.subwordTransformer.test.perplexity));
  assert.equal(Object.keys(r.models.subwordTransformer.testByLanguage).length,30);
  assert.equal(Object.keys(r.models.subwordTransformer.testByVariant).length,97);
  assert.equal(r.generationSmoke.outputCount,30);assert.equal(r.generationSmoke.generatedTextPublished,false);
  assert.equal(r.generationSmoke.byLanguage.length,30);
  assert.ok(r.generationSmoke.byLanguage.every(row=>row.generatedSuffixCodepoints>0&&row.generatedSuffixTokenCount>=4),
   "each base language must produce at least four continuation tokens beyond its prompt");
  const names=await readdir(output);for(const name of ["data30-tokenizer.json","data30-subword-mlp.json","data30-subword-transformer.json","data30-subword-mlp-epochs.json","data30-subword-transformer-epochs.json","report.json"])assert.ok(names.includes(name),name+" must persist in the private artifact directory.");
  const info=await stat(join(output,"report.json"));if(process.platform!=="win32")assert.equal(info.mode&0o077,0);
  assert.equal(JSON.parse(await readFile(join(output,"report.json"),"utf8")).runId,r.runId);
  // A second process invocation against the same private directory must load
  // both completed epoch checkpoints instead of silently restarting training.
  const resumed=await runData30NeuralTraining({root:ROOT,documents,targetCatalog:targets,outputDirectory:output,externalIndicCorpV2:true,indicCorpPrepareImpl:async()=>makeIndicCorpPreparedFixture()}),rr=resumed.report;
  assert.equal(rr.models.subwordMlp.training.resumedFromEpoch,rr.models.subwordMlp.training.completedEpochs);
  assert.equal(rr.models.subwordTransformer.training.resumedFromEpoch,rr.models.subwordTransformer.training.completedEpochs);
  assert.deepEqual(rr.models.subwordMlp.training.lossByEpoch,r.models.subwordMlp.training.lossByEpoch);
  assert.deepEqual(rr.models.subwordTransformer.training.lossByEpoch,r.models.subwordTransformer.training.lossByEpoch);
  assert.equal(rr.sourceData.documentCount,r.sourceData.documentCount);
  // Train a second, higher-budget candidate on the identical documents and
  // compare it against the baseline on the exact same held-out fingerprint.
  const candidate=await runData30NeuralTraining({root:ROOT,documents,targetCatalog:targets,outputDirectory:candidateOutput,
   trainingOptions:{
    mlp:{epochs:4,maxSamples:4800,perDocumentLimit:32,perLocaleSampleLimit:64,perLanguageSampleLimit:240},
    transformer:{epochs:4,maxSamples:4800,perDocumentLimit:32,perLocaleSampleLimit:64,perLanguageSampleLimit:240}
   }});
  const paired=compareData30NeuralRuns(r,candidate.report);
  assert.equal(paired.sameHeldOutDocuments,true);
  assert.equal(paired.testSplitFingerprint,r.evaluationIdentity.testSplitFingerprint);
  assert.equal(paired.byLanguage.count,30);
  assert.equal(paired.byVariant.count,97);
  assert.equal(paired.overall.baselineBitsPerByte,r.models.subwordTransformer.test.bitsPerByte);
  assert.equal(paired.overall.candidateBitsPerByte,candidate.report.models.subwordTransformer.test.bitsPerByte);
  console.log("DATA30_NEURAL_PAIRED_COMPARISON "+JSON.stringify({
   baselineSamples:r.models.subwordTransformer.training.samples,
   candidateSamples:candidate.report.models.subwordTransformer.training.samples,
   baselineEpochs:r.models.subwordTransformer.training.completedEpochs,
   candidateEpochs:candidate.report.models.subwordTransformer.training.completedEpochs,
   sameHeldOutDocuments:paired.sameHeldOutDocuments,
   baselineBitsPerByte:paired.overall.baselineBitsPerByte,
   candidateBitsPerByte:paired.overall.candidateBitsPerByte,
   deltaBitsPerByte:paired.overall.deltaBitsPerByte,
   improvedLanguages:paired.byLanguage.improved,regressedLanguages:paired.byLanguage.regressed,
   regressedLanguageTags:paired.byLanguage.worstRegressions,
   improvedVariants:paired.byVariant.improved,regressedVariants:paired.byVariant.regressed,
   regressedVariantTags:paired.byVariant.worstRegressions
  }));
  console.log("DATA30_NEURAL_MOTOR_RUN "+JSON.stringify({sourceDocuments:r.sourceData.documentCount,
   trainDocuments:r.targetCoverage.train.documents,validationDocuments:r.targetCoverage.validation.documents,testDocuments:r.targetCoverage.test.documents,
   mlpSamples:r.models.subwordMlp.training.samples,transformerSamples:r.models.subwordTransformer.training.samples,
   heldOutBitsPerByte:r.models.subwordTransformer.test.bitsPerByte,heldOutPerplexity:r.models.subwordTransformer.test.perplexity,
   evaluatedLanguages:Object.keys(r.models.subwordTransformer.testByLanguage).length,evaluatedVariants:Object.keys(r.models.subwordTransformer.testByVariant).length}));
 }finally{await Promise.all([rm(output,{recursive:true,force:true}),rm(candidateOutput,{recursive:true,force:true})]);}
});
test("DATA-30 standalone motor has no Area 3 imports or external-text bridge",async()=>{
 const source=await readFile(new URL("../scripts/train-data30-neural-motor.mjs",import.meta.url),"utf8");
 assert.equal(source.includes("../../3/"),false);assert.equal(source.includes("COMPRENSION30_EXTERNAL_PACKAGE"),false);
 assert.equal(source.includes("COMPRENSIÓN-30"),false);
});
