import { createHash } from "node:crypto";
import test from "node:test";
import assert from "node:assert/strict";
import { mkdtemp,readFile,readdir,rm,stat } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join,resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { compareData30NeuralRuns } from "../scripts/compare-data30-neural-runs.mjs";
import { loadArea2SourceCorpusTargetCatalog } from "../scripts/source-corpus-target-catalog.mjs";
import { loadData30OriginalDocuments,loadData30OriginalSupplementTrainingDocuments,rebalanceData30OriginalWritingSplits,resolveData30TransformerGradientClipNorm,resolveData30TrainingSeed,runData30NeuralTraining,summarizeData30TrainingBalance,validateData30ExternalTrainingDocuments,validateData30TatoebaCc0TrainingDocuments,validateData30TatoebaDatasetVersion } from "../scripts/train-data30-neural-motor.mjs";
import { INDICCORP_V2_LANGUAGES,prepareIndicCorpV2LanguageRecords } from "../scripts/prepare-indiccorp-v2-training-corpus.mjs";
const ROOT=resolve(fileURLToPath(new URL("../../",import.meta.url)));
test("DATA-30 resolves a bounded numeric Transformer gradient clipping threshold",()=>{
 assert.equal(resolveData30TransformerGradientClipNorm(undefined),12.5);
 assert.equal(resolveData30TransformerGradientClipNorm("8.75"),8.75);
 assert.throws(()=>resolveData30TransformerGradientClipNorm("0"),/greater than 0/u);
 assert.throws(()=>resolveData30TransformerGradientClipNorm("101"),/at most 100/u);
 assert.throws(()=>resolveData30TransformerGradientClipNorm("NaN"),/finite number/u);
});
test("DATA-30 resolves a bounded reproducible training seed and preserves legacy defaults",()=>{
 assert.equal(resolveData30TrainingSeed(""),30121501);
 assert.equal(resolveData30TrainingSeed("20261218"),20261218);
 assert.throws(()=>resolveData30TrainingSeed("0"),/integer from 1/u);
 assert.throws(()=>resolveData30TrainingSeed("4294967294"),/integer from 1/u);
 assert.throws(()=>resolveData30TrainingSeed("not-a-seed"),/integer from 1/u);
});
test("DATA-30 validates Tatoeba acquisition dates as real ISO calendar dates",()=>{
 assert.equal(validateData30TatoebaDatasetVersion("2026-12-16"),"2026-12-16");
 assert.equal(validateData30TatoebaDatasetVersion("2024-02-29"),"2024-02-29");
 for(const value of ["2026-02-29","2026-04-31","2026-13-01","2026-2-01","not-a-date","\\\\d{4}-\\\\d{2}-\\\\d{2}"]){
  assert.throws(()=>validateData30TatoebaDatasetVersion(value),/YYYY-MM-DD|real calendar date/u,value);
 }
});
test("DATA-30 admits only pinned IndicCorpV2 CC0 records into the external train-only feed",()=>{
 const spec=INDICCORP_V2_LANGUAGES.bn;
 const source=Array.from({length:128},(_,index)=>
  ("বাংলা ভাষার নমুনা পাঠ এবং তথ্যের বিবরণ সূচি "+index+"। ").repeat(8)).join("\n");
 const prepared=prepareIndicCorpV2LanguageRecords(source,{
  language:"bn",sourceBlobSha1:spec.blobSha1,sourceFileSha256:spec.sha256,
  maxDocumentsPerLanguage:128,expectedNonemptyLines:128
 });
 const admitted=validateData30ExternalTrainingDocuments(prepared.documents);
 assert.equal(admitted.length,128);
 assert.ok(admitted.every(item=>item.language==="bn"&&item.variant==="bn"&&item.split==="train"&&
  item.sourceId==="ai4bharat-indiccorp-v2-5k"&&item.sourceLicense==="cc0-1.0"&&
  item.sourceVersion==="cc702752758fc4ee2c62ce0bdd1e7a0acbb8b0eb"));
 assert.deepEqual(validateData30ExternalTrainingDocuments([]),[]);
 const wrongSplit=prepared.documents.map(item=>({...item}));
 wrongSplit[0].split="test";
 assert.throws(()=>validateData30ExternalTrainingDocuments(wrongSplit),/exact IndicCorp base-language tag and train split/u);
 const tampered=prepared.documents.map(item=>({...item}));
 tampered[0].text+="altered";
 assert.throws(()=>validateData30ExternalTrainingDocuments(tampered),/normalized text\/hash integrity/u);
 const wrongLicense=prepared.documents.map(item=>({...item}));
 wrongLicense[0].license="cc-by-4.0";
 assert.throws(()=>validateData30ExternalTrainingDocuments(wrongLicense),/pinned IndicCorpV2 CC0 source manifest/u);
});
test("DATA-30 admits only receipt-verified Tatoeba CC0 base-language sentences into train",()=>{
 const text="This is a Tatoeba CC0 English sentence for the neural training feed.";
 const textSha256=createHash("sha256").update(text,"utf8").digest("hex");
 const version="2026-12-16",id="123456789";
 const receipt={datasetId:"tatoeba-cc0",datasetVersion:version,datasetUrl:"https://downloads.tatoeba.org/exports/sentences_CC0.csv",
  downloadUrl:"https://downloads.tatoeba.org/exports/sentences_CC0.csv",finalDownloadHost:"downloads.tatoeba.org",
  license:"CC0-1.0",sourceAcquisitionMode:"fresh-official-export",trainingOnly:true,
  audioIncluded:false,speakerIdentifiersIncluded:false,demographicMetadataIncluded:false,
  data30InventoryEffect:"none",productCorpusEffect:"none",gateEffect:"none",auxiliaryProfileTrainingSkipped:true,
  sourceBytes:123,downloadedSourceBytes:123,sourceSha256:"a".repeat(64),preparedBytes:456,preparedSha256:"b".repeat(64),
  acceptedDocuments:1,licenses:{"cc0-1.0":1}};
 const record={schemaVersion:"1.0.0",datasetId:"tatoeba-cc0",datasetVersion:version,baseLanguage:"en",
  languageTag:"en",languageTagWasExplicit:false,sourceLanguageCode:"eng",textType:"sentence",
  title:"Tatoeba CC0 sentence "+id,creator:"Tatoeba CC0 contributors",sourceRecordId:id,
  documentId:"tatoeba-cc0-"+version+"-"+id,sourceUrl:"https://tatoeba.org/en/sentences/show/"+id,
  license:"cc0-1.0",attributionRequired:false,audioIncluded:false,speakerMetadataIncluded:false,
  textSha256,text,variant:"en",split:"train"};
 const admitted=validateData30TatoebaCc0TrainingDocuments([record],receipt);
 assert.equal(admitted.length,1);
 assert.equal(admitted[0].sourceId,"tatoeba-cc0");
 const sharedFeed=validateData30ExternalTrainingDocuments([record],{tatoebaReceipt:receipt});
 assert.equal(sharedFeed.length,1);
 assert.equal(sharedFeed[0].sourceId,"tatoeba-cc0");
 assert.equal(sharedFeed[0].sourceLicense,"cc0-1.0");
 assert.equal(sharedFeed[0].split,"train");
 assert.equal(admitted[0].split,"train");
 assert.equal(admitted[0].variant,"en");
 const wrongSplit={...record,split:"validation"};
 assert.throws(()=>validateData30TatoebaCc0TrainingDocuments([wrongSplit],receipt),/train-only schema/u);
 const inferredVariant={...record,languageTag:"en-US",variant:"en-US",baseLanguage:"en"};
 assert.throws(()=>validateData30TatoebaCc0TrainingDocuments([inferredVariant],receipt),/exact base-language tag/u);
 const tampered={...record,text:text+" changed"};
 assert.throws(()=>validateData30TatoebaCc0TrainingDocuments([tampered],receipt),/text\/hash integrity/u);
 const badReceipt={...receipt,trainingOnly:false};
 assert.throws(()=>validateData30TatoebaCc0TrainingDocuments([record],badReceipt),/receipt is not an approved/u);
 const missingPreparedIntegrity={...receipt,preparedSha256:undefined};
 assert.throws(()=>validateData30TatoebaCc0TrainingDocuments([record],missingPreparedIntegrity),/export hash, byte count, license or accepted-document count is inconsistent/u);
});
test("DATA-30 rejects cross-source duplicate text after combining IndicCorpV2 and Tatoeba",()=>{
 const version="2026-12-16",spec=INDICCORP_V2_LANGUAGES.bn;
 const sourceText=Array.from({length:128},(_,index)=>
  ("বাংলা ভাষার নমুনা পাঠ এবং তথ্যের বিবরণ সূচি "+index+"। ").repeat(8)).join("\n");
 const indic=prepareIndicCorpV2LanguageRecords(sourceText,{
  language:"bn",sourceBlobSha1:spec.blobSha1,sourceFileSha256:spec.sha256,
  maxDocumentsPerLanguage:32,expectedNonemptyLines:128
 });
 assert.equal(indic.documents.length,32);
 const duplicateText=indic.documents[0].text;
 const makeReceipt=()=>({
  datasetId:"tatoeba-cc0",datasetVersion:version,datasetUrl:"https://downloads.tatoeba.org/exports/sentences_CC0.csv",
  downloadUrl:"https://downloads.tatoeba.org/exports/sentences_CC0.csv",finalDownloadHost:"downloads.tatoeba.org",
  license:"CC0-1.0",sourceAcquisitionMode:"fresh-official-export",trainingOnly:true,
  audioIncluded:false,speakerIdentifiersIncluded:false,demographicMetadataIncluded:false,
  data30InventoryEffect:"none",productCorpusEffect:"none",gateEffect:"none",auxiliaryProfileTrainingSkipped:true,
  sourceBytes:123,downloadedSourceBytes:123,sourceSha256:"a".repeat(64),preparedBytes:456,preparedSha256:"b".repeat(64),
  acceptedDocuments:1,licenses:{"cc0-1.0":1}
 });
 const makeTatoebaRecord=text=>{
  const id="987654321";
  return {schemaVersion:"1.0.0",datasetId:"tatoeba-cc0",datasetVersion:version,baseLanguage:"bn",
   languageTag:"bn",languageTagWasExplicit:false,sourceLanguageCode:"ben",textType:"sentence",
   title:"Tatoeba CC0 Bengali sentence "+id,creator:"Tatoeba CC0 contributors",sourceRecordId:id,
   documentId:"tatoeba-cc0-"+version+"-"+id,sourceUrl:"https://tatoeba.org/en/sentences/show/"+id,
   license:"cc0-1.0",attributionRequired:false,audioIncluded:false,speakerMetadataIncluded:false,
   textSha256:createHash("sha256").update(text,"utf8").digest("hex"),text,variant:"bn",split:"train"};
 };
 const receipt=makeReceipt();
 const duplicate=makeTatoebaRecord(duplicateText);
 assert.throws(()=>validateData30ExternalTrainingDocuments([...indic.documents,duplicate],{tatoebaReceipt:receipt}),
  /external sources contain overlapping same-language text/u);
 const distinct=makeTatoebaRecord(duplicateText+" Uma segunda frase distinta.");
 const combined=validateData30ExternalTrainingDocuments([...indic.documents,distinct],{tatoebaReceipt:receipt});
 assert.equal(combined.length,indic.documents.length+1);
 assert.equal(combined.filter(item=>item.sourceId==="ai4bharat-indiccorp-v2-5k").length,indic.documents.length);
 assert.equal(combined.filter(item=>item.sourceId==="tatoeba-cc0").length,1);
 assert.deepEqual(new Set(combined.map(item=>item.sourceId)),new Set(["ai4bharat-indiccorp-v2-5k","tatoeba-cc0"]));
 assert.ok(combined.every(item=>item.split==="train"&&item.language==="bn"));
});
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
 const externalLocaleCap=summarizeData30TrainingBalance({
  availableSamplesByLanguage:Object.fromEntries(languages.map(language=>[language,100])),
  localeCountByLanguage:Object.fromEntries(languages.map(language=>[language,1])),
  sourceFamilyBucketCountByLanguage:Object.fromEntries(languages.map(language=>[language,2])),
  licensedExternalLocaleCountByLanguage:Object.fromEntries(languages.map(language=>[language,1])),
  samples:1440,commonLanguageSampleQuota:48,globalLanguageSampleBudget:80,
  configuredPerLocaleSampleLimit:8,configuredPerExternalLocaleSampleLimit:40,
  configuredPerLanguageSampleLimit:120,configuredPerDocumentSampleLimit:20,
  sourceFamilyBalancingEnabled:true
 });
 assert.equal(externalLocaleCap.effectiveConfiguredQuotaPerLanguage,48,
  "the independent external locale ceiling must contribute only its incremental capacity");
 assert.equal(externalLocaleCap.configuredPerExternalLocaleSampleLimit,40);
});
test("DATA-30 standalone neural motor trains the owned original corpus across all 30 languages and 97 variants",async()=>{
 const targets=await loadArea2SourceCorpusTargetCatalog(),documents=await loadData30OriginalDocuments({root:ROOT,targetCatalog:targets});
 const supplements=await loadData30OriginalSupplementTrainingDocuments({root:ROOT,targetCatalog:targets,baseDocuments:documents});
 assert.equal(supplements.length,194);
 assert.equal(supplements.filter(x=>x.sourceId==="AREA2-DATA95-ORIGINAL-MICROSTORY-SUPPLEMENT").length,97);
 assert.equal(supplements.filter(x=>x.sourceId==="AREA2-DATA105-ORIGINAL-ORAL-HISTORY-SUPPLEMENT-30-97").length,97);
 assert.equal(new Set(supplements.map(x=>x.language)).size,30);assert.equal(new Set(supplements.map(x=>x.variant)).size,97);
 assert.ok(supplements.every(x=>x.split==="train"&&x.sourceLicense==="project-original-no-third-party"&&x.sampleLimit===16));
 const split=rebalanceData30OriginalWritingSplits(documents,targets);
 for(const name of ["train","validation","test"]){const rows=split.filter(x=>x.split===name);
  assert.equal(new Set(rows.map(x=>x.baseLanguage)).size,30);assert.equal(new Set(rows.map(x=>x.variantTag)).size,97);}
 const output=await mkdtemp(join(tmpdir(),"data30-neural-motor-test-baseline-"));
 const externalOutput=await mkdtemp(join(tmpdir(),"data30-neural-motor-test-external-"));
 const candidateOutput=await mkdtemp(join(tmpdir(),"data30-neural-motor-test-candidate-"));
 const contextOutput=await mkdtemp(join(tmpdir(),"data30-neural-motor-test-context-"));
 try{const result=await runData30NeuralTraining({root:ROOT,documents,targetCatalog:targets,supplementalTrainingDocuments:supplements,outputDirectory:output}),r=result.report;
  assert.equal(r.status,"experimental-trained-owned-original-corpus-plus-project-original-supplements");assert.equal(r.sourceData.documentCount,1940);
  assert.equal(r.projectOriginalSupplementData.documents,194);
  assert.equal(r.trainingPolicy.projectOriginalSupplementDocumentsBySource["AREA2-DATA95-ORIGINAL-MICROSTORY-SUPPLEMENT"],97);
  assert.equal(r.trainingPolicy.projectOriginalSupplementDocumentsBySource["AREA2-DATA105-ORIGINAL-ORAL-HISTORY-SUPPLEMENT-30-97"],97);
  assert.ok(r.optimizerConsumption.mlp.samplesBySource["AREA2-DATA95-ORIGINAL-MICROSTORY-SUPPLEMENT"]>0);
  assert.ok(r.optimizerConsumption.mlp.samplesBySource["AREA2-DATA105-ORIGINAL-ORAL-HISTORY-SUPPLEMENT-30-97"]>0);
  assert.ok(r.optimizerConsumption.transformer.samplesBySource["AREA2-DATA95-ORIGINAL-MICROSTORY-SUPPLEMENT"]>0);
  assert.ok(r.optimizerConsumption.transformer.samplesBySource["AREA2-DATA105-ORIGINAL-ORAL-HISTORY-SUPPLEMENT-30-97"]>0);
  assert.match(r.evaluationIdentity.testSplitFingerprint,/^[a-f0-9]{64}$/u);
  assert.equal(r.trainingConfiguration.contextLength,16,
   "the default DATA-30 motor experiment must train with the expanded 16-token context");
  assert.equal(r.trainingConfiguration.maxSamples,12000);
  assert.equal(r.trainingConfiguration.perDocumentLimit,48);
  assert.equal(r.trainingConfiguration.perLocaleSampleLimit,200);
  assert.equal(r.trainingConfiguration.perLanguageSampleLimit,512);
  assert.equal(r.models.subwordMlp.training.samples,12000);
  assert.equal(r.models.subwordTransformer.training.samples,12000);
  assert.equal(r.trainingBalance.subwordMlp.commonLanguageSampleQuota,400);
  assert.equal(r.trainingBalance.subwordTransformer.commonLanguageSampleQuota,400);
  assert.equal(r.evaluationIdentity.method,"sha256 of sorted held-out document IDs, exact locale tags and normalized text hashes");
  assert.equal(r.evaluationIdentity.testDocuments,r.targetCoverage.test.documents);
  assert.equal(r.sourceData.humanAuthored,false);assert.equal(r.sourceData.thirdPartyContentUsed,false);
  assert.deepEqual(r.tokenizationReuse.encodedDocumentsBySplit,{
   train:r.targetCoverage.train.documents+supplements.length,validation:r.targetCoverage.validation.documents,test:r.targetCoverage.test.documents});
  for(const count of Object.values(r.tokenizationReuse.encodedTokensBySplit))assert.ok(count>0);
  assert.equal(r.tokenizationReuse.trainingModelConsumers,2);
  assert.equal(r.tokenizationReuse.evaluationModelConsumers,2);
  assert.deepEqual(r.tokenizationReuse.evaluationGroupConsumers,{baseLanguages:30,exactVariants:97});
  assert.equal(r.tokenizationReuse.eachSplitTokenizedOnce,true);
  assert.equal(r.tokenizationReuse.groupEvaluationReusedTestTokens,true);
  assert.equal(r.tokenizationReuse.rawTextPersisted,false);
  const expectedSeed=resolveData30TrainingSeed();
  assert.deepEqual(r.trainingConfiguration,{epochs:3,maxSamples:12000,perDocumentLimit:48,
   perLocaleSampleLimit:200,externalPerLocaleSampleLimit:200,perLanguageSampleLimit:512,
   balanceSourceFamilies:false,embeddingSize:32,hiddenSize:64,contextLength:16,
   transformerGradientClipNorm:12.5,trainingSeed:expectedSeed,mlpSeed:expectedSeed,transformerSeed:expectedSeed+1,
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
  for(const name of ["mlp","transformer"]){
   const receipt=r.optimizerConsumption[name];
   assert.equal(receipt.reconciled,true);
   assert.equal(receipt.expectedLanguageCount,30);
   assert.equal(receipt.expectedVariantCount,97);
   assert.equal(receipt.languageCount,new Set(Object.keys(receipt.samplesByLanguageAndSource)
    .map(key=>key.slice(0,key.indexOf("|")))).size);
   assert.equal(receipt.variantCount,new Set(Object.keys(receipt.samplesByVariantAndSource)
    .map(key=>key.slice(0,key.indexOf("|")))).size);
   assert.equal(receipt.completeLanguageCoverage,receipt.missingLanguages.length===0);
   assert.equal(receipt.completeVariantCoverage,receipt.missingVariants.length===0);
   const expectedLocaleKeys=new Set(targets.targets.map(target=>target.baseLanguage+"/"+target.languageTag));
   assert.ok(Object.keys(receipt.samplesByVariantAndSource).every(key=>expectedLocaleKeys.has(key.slice(0,key.indexOf("|")))),
    "optimizer variant receipt keys must preserve the exact base-language/variant identity");
   assert.equal(Object.values(receipt.samplesByVariantAndSource).reduce((sum,count)=>sum+count,0),receipt.samples);
   assert.ok(receipt.sourceCount>=1);
   assert.equal(receipt.samples,r.models[name==="mlp"?"subwordMlp":"subwordTransformer"].training.samples);
   assert.equal(Object.values(receipt.samplesBySource).reduce((sum,count)=>sum+count,0),receipt.samples);
   assert.equal(Object.values(receipt.samplesByLanguageAndSource).reduce((sum,count)=>sum+count,0),receipt.samples);
  }
  assert.equal(r.trainingPolicy.externalSourcesUsed.length,0);assert.equal(r.trainingPolicy.humanGold,false);assert.equal(r.trainingPolicy.productionEligible,false);
  assert.equal(r.externalTrainingData.enabled,false);
  assert.equal(r.targetCoverage.train.baseLanguageCount,30);assert.equal(r.targetCoverage.train.exactVariantTagCount,97);
  assert.equal(r.targetCoverage.validation.exactVariantTagCount,97);assert.equal(r.targetCoverage.test.exactVariantTagCount,97);
  assert.ok(r.models.subwordMlp.training.samples>=100);assert.ok(r.models.subwordTransformer.training.samples>=100);
  assert.equal(r.models.subwordTransformer.gradientClipping.maximumNorm,
   r.models.subwordTransformer.training.gradientClipNorm);
  assert.equal(r.models.subwordTransformer.gradientClipping.clippedStepsByEpoch.length,
   r.models.subwordTransformer.training.completedEpochs);
  assert.equal(r.models.subwordTransformer.gradientClipping.totalClippedSteps,
   r.models.subwordTransformer.gradientClipping.clippedStepsByEpoch.reduce((sum,count)=>sum+count,0));
  assert.ok(r.models.subwordTransformer.gradientClipping.gradientNormByEpoch.every(item=>
   Number.isFinite(item.mean)&&Number.isFinite(item.maximum)&&item.maximum>=item.mean));
  assert.ok(Number.isFinite(r.models.subwordTransformer.test.bitsPerByte));assert.ok(Number.isFinite(r.models.subwordTransformer.test.perplexity));
  assert.equal(Object.keys(r.models.subwordTransformer.testByLanguage).length,30);
  assert.equal(Object.keys(r.models.subwordTransformer.testByVariant).length,97);
  assert.equal(r.generationSmoke.outputCount,30);assert.equal(r.generationSmoke.generatedTextPublished,false);
  const names=await readdir(output);for(const name of ["data30-tokenizer.json","data30-subword-mlp.json","data30-subword-transformer.json",
   "data30-subword-mlp-epochs.json","data30-subword-transformer-epochs.json","report.json"])
   assert.ok(names.includes(name),name+" must persist in the private artifact directory.");
  assert.ok(names.includes("data30-subword-mlp-epochs-vocab4096-e32-h64-c16-s"+expectedSeed+".json"),
   "MLP resume checkpoints must be isolated by training seed.");
  assert.ok(names.includes("data30-subword-transformer-epochs-vocab4096-e32-h64-c16-s"+expectedSeed+".json"),
   "Transformer resume checkpoints must be isolated by training seed.");
  const info=await stat(join(output,"report.json"));if(process.platform!=="win32")assert.equal(info.mode&0o077,0);
  assert.equal(JSON.parse(await readFile(join(output,"report.json"),"utf8")).runId,r.runId);
  // A second process invocation against the same private directory must load
  // both completed epoch checkpoints instead of silently restarting training.
  const resumed=await runData30NeuralTraining({root:ROOT,documents,targetCatalog:targets,supplementalTrainingDocuments:supplements,outputDirectory:output}),rr=resumed.report;
  assert.equal(rr.models.subwordMlp.training.resumedFromEpoch,rr.models.subwordMlp.training.completedEpochs);
  assert.equal(rr.models.subwordTransformer.training.resumedFromEpoch,rr.models.subwordTransformer.training.completedEpochs);
  assert.deepEqual(rr.models.subwordMlp.training.lossByEpoch,r.models.subwordMlp.training.lossByEpoch);
  assert.deepEqual(rr.models.subwordTransformer.training.lossByEpoch,r.models.subwordTransformer.training.lossByEpoch);
  assert.deepEqual(rr.models.subwordTransformer.training.gradientNormByEpoch,
   r.models.subwordTransformer.training.gradientNormByEpoch);
  assert.deepEqual(rr.models.subwordTransformer.training.clippedStepsByEpoch,
   r.models.subwordTransformer.training.clippedStepsByEpoch);
  assert.equal(rr.sourceData.documentCount,r.sourceData.documentCount);
  // Exercise the real external-data admission path without network access.
  // A Tatoeba English fixture reuses exact text from a project document in a
  // different base language; language-scoped dedup must retain that record.
  // The fixture is synthetic and does not claim a public corpus download.
  const indicSpec=INDICCORP_V2_LANGUAGES.bn;
  const indicText=Array.from({length:128},(_,index)=>
   ("বাংলা ভাষার নমুনা পাঠ এবং তথ্যের বিবরণ সূচি "+index+"। ").repeat(8)).join("\n");
  const indicFixture=prepareIndicCorpV2LanguageRecords(indicText,{
   language:"bn",sourceBlobSha1:indicSpec.blobSha1,sourceFileSha256:indicSpec.sha256,
   maxDocumentsPerLanguage:128,expectedNonemptyLines:128
  }).documents;
  const crossLanguageOwnedText=documents.find(item=>item.baseLanguage!=="en").text;
  const tatoebaVersion="2026-12-16";
  const tatoebaFixture=Array.from({length:128},(_,index)=>{
   const text=index===0?crossLanguageOwnedText:"Tatoeba CC0 English sentence fixture number "+index+" with enough text for training.";
   return {schemaVersion:"1.0.0",datasetId:"tatoeba-cc0",datasetVersion:tatoebaVersion,
    baseLanguage:"en",languageTag:"en",languageTagWasExplicit:false,sourceLanguageCode:"eng",
    textType:"sentence",title:"Tatoeba CC0 sentence "+(900000+index),creator:"Tatoeba CC0 contributors",
    sourceRecordId:String(900000+index),documentId:"tatoeba-cc0-"+tatoebaVersion+"-"+(900000+index),
    sourceUrl:"https://tatoeba.org/en/sentences/show/"+(900000+index),license:"cc0-1.0",
    attributionRequired:false,audioIncluded:false,speakerMetadataIncluded:false,
    textSha256:createHash("sha256").update(text,"utf8").digest("hex"),text,variant:"en",split:"train"};
  });
  const tatoebaReceipt={datasetId:"tatoeba-cc0",datasetVersion:tatoebaVersion,
   datasetUrl:"https://downloads.tatoeba.org/exports/sentences_CC0.csv",
   downloadUrl:"https://downloads.tatoeba.org/exports/sentences_CC0.csv",finalDownloadHost:"downloads.tatoeba.org",
   sourceAcquisitionMode:"fresh-official-export",trainingOnly:true,audioIncluded:false,
   speakerIdentifiersIncluded:false,demographicMetadataIncluded:false,data30InventoryEffect:"none",
   productCorpusEffect:"none",gateEffect:"none",auxiliaryProfileTrainingSkipped:true,
   sourceBytes:4096,downloadedSourceBytes:4096,sourceSha256:"b".repeat(64),
   preparedBytes:8192,preparedSha256:"c".repeat(64),
   acceptedDocuments:128,licenses:{"cc0-1.0":128}};
  const externalRun=await runData30NeuralTraining({root:ROOT,documents,targetCatalog:targets,
   outputDirectory:externalOutput,externalTrainingDocuments:[...indicFixture,...tatoebaFixture],tatoebaReceipt,
   trainingOptions:{
    tokenizer:{maxVocabulary:300,maxMergeOperations:32},
    mlp:{epochs:1,maxSamples:120,perDocumentLimit:4,perLocaleSampleLimit:4,
     perLanguageSampleLimit:4,embeddingSize:4,hiddenSize:8,contextLength:2},
    transformer:{epochs:1,maxSamples:120,perDocumentLimit:4,perLocaleSampleLimit:4,
     perLanguageSampleLimit:4,embeddingSize:4,hiddenSize:8,contextLength:2},
    evaluation:{maxSamples:120,perDocumentLimit:4,perLocaleSampleLimit:4,perLanguageSampleLimit:4}
   }});
  const externalReport=externalRun.report;
   assert.equal(externalReport.externalTrainingData.documents,256);
   assert.equal(externalReport.externalTrainingData.duplicatesAgainstOwnedCorpusExcluded,0,
    "identical text in different base languages must not be treated as a duplicate");
  assert.equal(externalReport.status,"experimental-trained-owned-original-corpus-plus-approved-external-train-only");
  assert.deepEqual(externalReport.trainingPolicy.externalSourcesUsed,["ai4bharat-indiccorp-v2-5k","tatoeba-cc0"]);
  assert.equal(externalReport.externalTrainingData.sourceExport.datasetVersion,tatoebaVersion);
  assert.equal(externalReport.externalTrainingData.documentsByLanguage.bn,128);
  assert.equal(externalReport.externalTrainingData.documentsByLanguage.en,128);
  assert.equal(externalReport.externalTrainingData.split,"train-only");
  assert.equal(externalReport.externalTrainingData.evaluationUse,false);
  assert.equal(externalReport.externalTrainingData.sourceFiles.length,1);
  assert.equal(externalReport.externalTrainingData.sourceFiles[0].language,"bn");
  assert.equal(externalReport.trainingConfiguration.balanceSourceFamilies,true);
  assert.equal(externalReport.trainingBalance.subwordTransformer.sourceFamilyBalancingEnabled,true);
  assert.ok(externalReport.models.subwordTransformer.training.samplesBySource["ai4bharat-indiccorp-v2-5k"]>0,
   "the external source must reach the Transformer optimizer");
  assert.ok(externalReport.models.subwordMlp.training.samplesBySource["ai4bharat-indiccorp-v2-5k"]>0,
   "the external source must reach the MLP optimizer");
  assert.ok(externalReport.models.subwordTransformer.training.samplesBySource["tatoeba-cc0"]>0,
   "Tatoeba CC0 must reach the Transformer optimizer");
  assert.ok(externalReport.models.subwordMlp.training.samplesBySource["tatoeba-cc0"]>0,
   "Tatoeba CC0 must reach the MLP optimizer");
  assert.equal(externalReport.evaluationIdentity.testSplitFingerprint,r.evaluationIdentity.testSplitFingerprint,
   "external train-only data must not alter the owned held-out split");
  assert.equal(Object.keys(externalReport.models.subwordTransformer.testByLanguage).length,30);
  assert.equal(Object.keys(externalReport.models.subwordTransformer.testByVariant).length,97);
  // Train a second, higher-budget candidate on the identical documents and
  // compare it against the baseline on the exact same held-out fingerprint.
  const candidate=await runData30NeuralTraining({root:ROOT,documents,targetCatalog:targets,supplementalTrainingDocuments:supplements,outputDirectory:candidateOutput,
   trainingOptions:{
    mlp:{epochs:4,maxSamples:4800,perDocumentLimit:32,perLocaleSampleLimit:64,perLanguageSampleLimit:240,contextLength:4},
    transformer:{epochs:4,maxSamples:4800,perDocumentLimit:32,perLocaleSampleLimit:64,perLanguageSampleLimit:240,contextLength:4}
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
  // Isolate context-window capacity from the already measured higher-sample candidate.
  // The candidate keeps the exact training data, sample budget, epochs and seed;
  // only contextLength changes from four to sixteen.
  const contextCandidate=await runData30NeuralTraining({root:ROOT,documents,targetCatalog:targets,supplementalTrainingDocuments:supplements,outputDirectory:contextOutput,
   trainingOptions:{
    mlp:{epochs:4,maxSamples:4800,perDocumentLimit:32,perLocaleSampleLimit:64,perLanguageSampleLimit:240,contextLength:16},
    transformer:{epochs:4,maxSamples:4800,perDocumentLimit:32,perLocaleSampleLimit:64,perLanguageSampleLimit:240,contextLength:16}
   }});
  const contextPaired=compareData30NeuralRuns(candidate.report,contextCandidate.report);
  assert.equal(contextPaired.sameHeldOutDocuments,true);
  assert.equal(contextPaired.testSplitFingerprint,r.evaluationIdentity.testSplitFingerprint);
  assert.equal(contextPaired.byLanguage.count,30);
  assert.equal(contextPaired.byVariant.count,97);
  assert.equal(contextCandidate.report.trainingConfiguration.contextLength,16);
  assert.equal(candidate.report.trainingConfiguration.contextLength,4);
  assert.equal(contextCandidate.report.models.subwordTransformer.training.samples,
   candidate.report.models.subwordTransformer.training.samples);
  console.log("DATA30_NEURAL_CONTEXT_COMPARISON "+JSON.stringify({
   samples:contextCandidate.report.models.subwordTransformer.training.samples,
   epochs:contextCandidate.report.models.subwordTransformer.training.completedEpochs,
   baselineContextLength:candidate.report.trainingConfiguration.contextLength,
   candidateContextLength:contextCandidate.report.trainingConfiguration.contextLength,
   sameHeldOutDocuments:contextPaired.sameHeldOutDocuments,
   baselineBitsPerByte:contextPaired.overall.baselineBitsPerByte,
   candidateBitsPerByte:contextPaired.overall.candidateBitsPerByte,
   deltaBitsPerByte:contextPaired.overall.deltaBitsPerByte,
   improvedLanguages:contextPaired.byLanguage.improved,
   regressedLanguages:contextPaired.byLanguage.regressed,
   regressedLanguageTags:contextPaired.byLanguage.worstRegressions,
   improvedVariants:contextPaired.byVariant.improved,
   regressedVariants:contextPaired.byVariant.regressed,
   regressedVariantTags:contextPaired.byVariant.worstRegressions
  }));
  console.log("DATA30_NEURAL_MOTOR_RUN "+JSON.stringify({sourceDocuments:r.sourceData.documentCount,
   trainDocuments:r.targetCoverage.train.documents,validationDocuments:r.targetCoverage.validation.documents,testDocuments:r.targetCoverage.test.documents,
   mlpSamples:r.models.subwordMlp.training.samples,transformerSamples:r.models.subwordTransformer.training.samples,
   heldOutBitsPerByte:r.models.subwordTransformer.test.bitsPerByte,heldOutPerplexity:r.models.subwordTransformer.test.perplexity,
   evaluatedLanguages:Object.keys(r.models.subwordTransformer.testByLanguage).length,evaluatedVariants:Object.keys(r.models.subwordTransformer.testByVariant).length}));
 }finally{await Promise.all([rm(output,{recursive:true,force:true}),rm(externalOutput,{recursive:true,force:true}),rm(candidateOutput,{recursive:true,force:true}),rm(contextOutput,{recursive:true,force:true})]);}
});
test("DATA-30 standalone motor has no Area 3 imports or external-text bridge",async()=>{
 const source=await readFile(new URL("../scripts/train-data30-neural-motor.mjs",import.meta.url),"utf8");
 assert.equal(source.includes("../../3/"),false);assert.equal(source.includes("COMPRENSION30_EXTERNAL_PACKAGE"),false);
 assert.equal(source.includes("COMPRENSIÓN-30"),false);
});
