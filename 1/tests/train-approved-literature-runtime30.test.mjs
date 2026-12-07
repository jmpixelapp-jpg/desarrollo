import test from "node:test";
import assert from "node:assert/strict";
import {createHash} from "node:crypto";
import {mkdtemp,readFile,rm,writeFile} from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import {trainApprovedLiteratureRuntime30,parseApprovedTrainingOptions,splitRuntime30TrainingHoldout,capRuntime30NeuralTrainingDocuments,resolveRuntime30NeuralEpochs,classifyRuntime30WorkSplit} from "../scripts/train-approved-literature-runtime30.mjs";
import {sampleTextEvenly} from "../scripts/acquire-train-approved-literature-runtime30.mjs";

const hash=value=>createHash("sha256").update(value).digest("hex");
const registry=JSON.parse(await readFile(new URL("../data/external-corpus/authorized-literature-sources-v1.json",import.meta.url),"utf8"));
const tempRoots=[];
async function temporaryDirectory(){
 const directory=await mkdtemp(path.join(os.tmpdir(),"runtime30-training-test-"));
 tempRoots.push(directory);
 return directory;
}
async function fakeValidation(_options,dependencies){
 for(const source of registry.sources){
  const unit="Proyecto propio de prueba "+source.languageBase+" — परीक्षण 語言🙂. ";
  const trainingSourcesForLanguage=registry.sources.filter(item=>item.languageBase===source.languageBase&&classifyRuntime30WorkSplit(item)!=="whole-work-holdout").length;
  const perSourceTarget=Math.max(16,Math.ceil(4000/trainingSourcesForLanguage));
  const sample=Array.from(unit.repeat(perSourceTarget)).slice(0,perSourceTarget).join("");
  await dependencies.onAcquiredSample(source,sample,{
   rawSha256:hash("raw:"+source.sourceId),
   textSha256:hash(sample),
   rawBytes:sample.length*2,
   license:source.collectionLicense??source.workLicense,
   sourceUrl:"https://example.invalid/"+source.sourceId,
   proofUrl:"https://example.invalid/rights/"+source.sourceId,
   ocr:source.languageBase==="id"?{engine:"test-fixture",unreviewed:true}:null,
   sampledCodePoints:Array.from(sample).length
  });
 }
 return {
  languagesRuntimeValidated:30,
  languagesWithTemporaryText:30,
  worksAcquired:registry.sources.length,
  sourceFailures:[],
  trainingPerformed:false,
  layerCoverage:{morphosyntax:{executedLanguages:0}}
 };
}
test("caps neural samples evenly by source while preserving each block as a contiguous window",()=>{
 const documents=[];
 for(const sourceId of ["source-a","source-b"]){
  for(let block=0;block<12;block++){
   documents.push({sourceId,languageTag:"en",text:"0123456789".repeat(10)});
  }
 }
 const capped=capRuntime30NeuralTrainingDocuments(documents,240);
 assert.equal(capped.sourceCount,2);
 assert.ok(capped.codePointsUsed<=240);
 assert.equal(capped.documents.length,24);
 for(const sourceId of ["source-a","source-b"]){
  const sourceDocs=capped.documents.filter(item=>item.sourceId===sourceId);
  assert.equal(sourceDocs.length,12);
  assert.ok(sourceDocs.every(item=>item.text.length===10));
  assert.ok(sourceDocs.every(item=>"0123456789".repeat(10).includes(item.text)));
 }
 assert.throws(()=>capRuntime30NeuralTrainingDocuments(documents,1),{code:"NEURAL_TRAINING_CAPACITY_EXHAUSTED"});
});

test("training options are bounded and require private output outside the repository",()=>{
 const parsed=parseApprovedTrainingOptions(["--max-code-points=4000"]);
 assert.equal(parsed.maxCodePoints,4000);
 assert.equal(parseApprovedTrainingOptions(["--max-code-points=6000"]).maxCodePoints,6000);
 assert.equal(parseApprovedTrainingOptions(["--max-code-points=120000"]).maxCodePoints,120000);
 assert.throws(()=>parseApprovedTrainingOptions(["--max-code-points=120001"]),{code:"INVALID_ARGUMENT"});
 assert.equal(parsed.overwrite,false);
 assert.throws(()=>parseApprovedTrainingOptions(["--max-code-points=3999"]),{code:"INVALID_ARGUMENT"});
 assert.throws(()=>parseApprovedTrainingOptions(["--output="+path.resolve("dist/profile.json")]),{code:"OUTPUT_PATH_INSIDE_REPOSITORY"});
 assert.throws(()=>parseApprovedTrainingOptions(["--download=true"]),{code:"INVALID_ARGUMENT"});
 const resumePath=path.join(os.tmpdir(),"runtime30-private","neural.json");
 assert.equal(parseApprovedTrainingOptions(["--resume-neural-checkpoint="+resumePath]).resumeNeuralCheckpointPath,resumePath);
 assert.equal(parseApprovedTrainingOptions(["--resume-checkpoint-bundle="+resumePath]).resumeCheckpointBundlePath,resumePath);
 assert.throws(()=>parseApprovedTrainingOptions(["--resume-neural-checkpoint="+path.resolve("1/private.json")]),{code:"OUTPUT_PATH_INSIDE_REPOSITORY"});
});
test("multi-source allowlisted training aggregates works across 30 languages and verifies private runtime engines",async()=>{
 const root=await temporaryDirectory();
 const outputPath=path.join(root,"runtime30-profile.json");
 const reportPath=path.join(root,"runtime30-profile.report.json");
 const neuralPath=path.join(root,"runtime30-profile.neural-checkpoint.json");
 const specialistPath=path.join(root,"runtime30-profile.specialist-corpus-checkpoint.json");
 const bundlePath=path.join(root,"runtime30-profile.checkpoint-bundle.json");
 const progress=[];
 const result=await trainApprovedLiteratureRuntime30({
  outputPath,reportPath,maxCodePoints:4000,overwrite:false
 },{
  validateImpl:fakeValidation,
  onProgress:event=>progress.push(event)
 });
 assert.equal(progress.filter(event=>event.event==="source-acquired-and-validated").length,registry.sources.length);
 assert.equal(progress.some(event=>event.event==="neural-training-completed"),true);
 assert.equal(progress.at(-1)?.event,"specialist-corpus-training-completed");
 assert.equal(progress.find(event=>event.event==="specialist-corpus-training-started")?.languageCount,30);
 assert.equal(progress.find(event=>event.event==="specialist-corpus-training-completed")?.layersTrained.length,9);
 assert.equal(progress.find(event=>event.event==="neural-training-started")?.languageCount,30);
 assert.equal(progress.find(event=>event.event==="neural-training-started")?.contextWindowSize,8);
 assert.ok(progress.filter(event=>event.event==="source-acquired-and-validated").every(event=>!Object.hasOwn(event,"text")&&!Object.hasOwn(event,"sample")));
 assert.equal(result.status,"trained-and-runtime-verified");
 assert.equal(result.trainingKind,"statistical-profile-neural-next-codepoint-and-nine-layer-specialist-self-supervised-pretraining");
 assert.equal(result.specialistCorpusPretrainingTrained,true);
 assert.equal(result.specialistLanguagesTrained,30);
 assert.equal(result.specialistTokenizationByLanguage.length,30);
 assert.equal(new Set(result.specialistTokenizationByLanguage.map(item=>item.languageTag)).size,30);
 assert.ok(result.specialistTokenizationByLanguage.every(item=>item.tokenCount>0&&item.sentenceCount>0));
 assert.ok(result.specialistTokenizationByLanguage.some(item=>item.languageTag==="vi"&&
   item.tokenizationStrategy==="project-deterministic-letter-number-runs"));
 assert.equal(result.specialistLayersTrained.length,9);
 assert.ok(result.specialistCheckpointBytes>0);
 assert.match(result.specialistCheckpointSha256,/^[a-f0-9]{64}$/u);
 assert.equal(result.languagesTrained,30);
 assert.equal(result.runtimeProfileLanguagesVerified,30);
 assert.equal(result.runtimeEngineBundleLanguagesVerified,30);
 assert.equal(result.allThreeEnginesExecutedPerLanguage,true);
 assert.equal(result.statisticalHoldoutLanguagesEvaluated,30);
 assert.equal(result.statisticalHoldoutPerLanguage.length,30);
 assert.ok(result.statisticalHoldoutPerLanguage.every(item=>item.rankOfExpectedLanguage>=1&&item.rankOfExpectedLanguage<=30));
 assert.equal(result.neuralHoldoutLanguagesEvaluated,30);
 assert.equal(result.neuralHoldoutPerLanguage.length,30);
 assert.ok(result.neuralHoldoutPerLanguage.every(item=>item.examples>0&&Number.isFinite(item.meanNegativeLogLikelihood)&&item.nextCodePointTop1Accuracy>=0&&item.nextCodePointTop1Accuracy<=1));
 assert.equal(result.specialistLayerCoverageByLanguage.length,30);
 assert.ok(result.specialistLayerCoverageByLanguage.every(item=>item.failureCount===0&&item.executedEngines.includes("linguistic-specialist")));
 assert.equal(result.trainingSequencesPerLanguage,12);
 assert.equal(result.trainingSequenceBoundaryPolicy,"each-contiguous-block-is-a-separate-training-record-and-neural-sequence");
 assert.ok(result.statisticalHoldoutTop1Accuracy>=0&&result.statisticalHoldoutTop1Accuracy<=1);
 assert.ok(result.statisticalHoldoutTop3Recall>=0&&result.statisticalHoldoutTop3Recall<=1);
 assert.ok(result.neuralHoldoutExamples>0);
 assert.ok(Number.isFinite(result.neuralHoldoutMeanNegativeLogLikelihood));
 assert.equal(result.neuralHoldoutVocabularyCoverage.languagesEvaluated,30);
 assert.equal(result.neuralHoldoutVocabularyCoverage.perLanguage.length,30);
 assert.ok(result.neuralHoldoutVocabularyCoverage.perLanguage.every(item=>item.codePoints>0&&item.codePointCoverage>=0&&item.codePointCoverage<=1&&item.distinctCodePointCoverage>=0&&item.distinctCodePointCoverage<=1));
 assert.equal(result.neuralModelSchema,"runtime30-position-aware-char-context-v4");
 assert.equal(result.neuralContextWindowSize,8);
 assert.ok(result.recordsUsedForTraining>=90);
 assert.equal(result.rawTextPersisted,false);
 assert.equal(result.rawTextUploaded,false);
 assert.equal(result.neuralModelTrained,true);
 assert.equal(result.neuralLanguagesTrained,30);
 assert.ok(result.neuralTrainingExamples>0);
 assert.ok(result.neuralTrainingCodePointsUsed>0);
 assert.ok(result.neuralTrainingExamples<=1_500_000);
 const neural=JSON.parse(await readFile(neuralPath,"utf8"));
 assert.equal(neural.schema,"runtime30-position-aware-char-context-v4");
 assert.equal(result.neuralVocabularyLimit,8192);
 assert.equal(result.neuralVocabularySize,neural.vocabulary.length);
 assert.ok(neural.vocabulary.length<=result.neuralVocabularyLimit);
 assert.equal(neural.contextWindowSize,8);
 assert.equal(neural.languageEmbeddings.length,neural.languageTags.length*neural.embeddingSize);
 assert.equal(neural.positionEmbeddings.length,neural.contextWindowSize*neural.embeddingSize);
 assert.equal(neural.languageTags.length,30);
 assert.equal(neural.sourceIds.length,registry.sources.length);
 assert.ok(neural.training.examples>0);
 const specialist=JSON.parse(await readFile(specialistPath,"utf8"));
 assert.equal(specialist.languagesTrained,30);
 assert.equal(specialist.documentsTrained,registry.sources.length*12);
 assert.equal(specialist.layersTrained.length,9);
 assert.equal(specialist.privacy.rawTextStored,false);
 assert.equal(specialist.privacy.literalFeaturesStored,false);
 assert.ok(specialist.languages.every(language=>Object.values(language.layers).length===9&&Object.values(language.layers).every(layer=>layer.observations>0&&layer.retainedFeatureCount>0)));
 const profile=JSON.parse(await readFile(outputPath,"utf8"));
 const report=JSON.parse(await readFile(reportPath,"utf8"));
 assert.equal(profile.languageCount,30);
 assert.equal(profile.languages.length,30);
 assert.ok(profile.languages.every(item=>item.recordCount>=3));
 assert.equal(profile.privacy.rawSentencesStored,false);
 assert.equal(profile.privacy.ngramStringsStored,false);
 assert.equal(profile.privacy.outputMustRemainPrivate,true);
 assert.equal(report.schemaVersion,"runtime30-authorized-literature-training-report/1.9.0");
 assert.ok(report.sourceLocaleDeclaredLabels.Danish>0);
 assert.ok(report.sourceLocaleDeclaredLabels.Dutch>0);
 assert.equal(report.sourceLocaleCoverage.Danish,undefined);
 assert.equal(report.sourceLocaleCoverage.Dutch,undefined);
 assert.ok(report.sourceLocaleCoverage.da>0);
 assert.ok(report.sourceLocaleCoverage.nl>0);
 assert.deepEqual(result.sourceLocaleDeclaredLabels,report.sourceLocaleDeclaredLabels);
 assert.ok(report.sourceLocaleUnmappedLabels.Danish>0);
 assert.ok(report.sourceLocaleUnmappedLabels.Dutch>0);
 assert.deepEqual(result.sourceLocaleUnmappedLabels,report.sourceLocaleUnmappedLabels);
 assert.ok(report.sourceLocaleCoverage["en-AU"]>0);
 assert.ok(report.sourceLocaleCoverage["en-US"]>0);
 assert.ok(report.sourceLocaleTags.includes("zh-Hant"));
 assert.ok(report.variantSourceLocaleTags.includes("en-AU"));
 assert.equal(report.variantTrainingStatus,"not-trained-separately; all corpus documents are assigned to their 30 base-language profiles");
 assert.equal(result.variantTrainingStatus,report.variantTrainingStatus);
 assert.deepEqual(result.sourceLocaleCoverage,report.sourceLocaleCoverage);
 assert.equal(report.specialistCorpusPretrainingTrained,true);
 assert.equal(report.specialistCorpusPretraining.languagesTrained,30);
 assert.equal(report.specialistCorpusPretraining.layersTrained.length,9);
 assert.equal(report.specialistCorpusPretraining.perLanguage.length,30);
 assert.ok(report.specialistCorpusPretraining.perLanguage.every(language=>Object.values(language.layerObservations).length===9&&Object.values(language.layerObservations).every(count=>count>0)));
 assert.ok(report.specialistCorpusPretraining.perLanguage.every(language=>
  typeof language.tokenizationStrategy==="string"&&language.tokenCount>0&&language.sentenceCount>0));
 assert.equal(report.trainingExecuted,true);
 assert.deepEqual(report.holdoutSplit,{
  strategy:"source-specific split: ELTeC-rom uses whole-work holdout; other approved works retain interleaved contiguous-block holdout",
  blockCount:16,holdoutEvery:4,trainingFraction:0.75,holdoutFraction:0.25,
  scope:"ELTeC-rom: entire works; other sources: within-work blocks",
  disjoint:true,
  sequenceBoundaryPolicy:"each contiguous block is a separate training record; held-out ELTeC novels are never supplied to gradient updates"
 });
 assert.equal(report.worksAcquired,registry.sources.length);
 assert.equal(report.worksTrained,registry.sources.length-19);
 assert.equal(report.eltecRomWorksReservedForIndependentHoldout,19);
 assert.equal(report.eltecRomDocumentHoldout.trainingWorks,76);
 assert.equal(report.eltecRomDocumentHoldout.holdoutWorks,19);
 assert.equal(report.eltecRomDocumentHoldout.disjointWorkIds,true);
 assert.equal(report.eltecRomIndependentNeuralEvaluation.languagesEvaluated,1);
 assert.ok(report.eltecRomIndependentNeuralEvaluation.examples>0);
 assert.equal(report.eltecRomIndependentVocabularyCoverage.languagesEvaluated,1);
 assert.equal(report.neuralModelTrained,true);
 assert.equal(report.neuralModel.languageCount,30);
 assert.ok(report.neuralModel.trainingExamples>0);
 assert.equal(report.neuralModel.checkpointMustRemainPrivate,true);
 assert.equal(report.neuralModel.holdoutEvaluation.languagesEvaluated,30);
 assert.ok(report.neuralModel.holdoutEvaluation.examples>0);
 assert.ok(Number.isFinite(report.neuralModel.holdoutEvaluation.meanNegativeLogLikelihood));
 assert.equal(neural.manifestSha256,report.provenanceSha256);
 assert.equal(report.languagesTrained,30);
 assert.equal(report.runtimeProfileLanguagesVerified,30);
 assert.equal(report.runtimeEngineBundleChecks.length,30);
 assert.equal(report.runtimeEngineBundleLanguagesVerified,30);
 assert.equal(report.allThreeEnginesExecutedPerLanguage,true);
 assert.ok(report.runtimeEngineBundleChecks.every(item=>item.allThreeEnginesExecuted&&item.failureCount===0));
 assert.ok(report.runtimeEngineBundleChecks.every(item=>item.specialistLayerStatuses.idioms?.unavailable===1));
 assert.ok(report.runtimeEngineBundleChecks.every(item=>item.specialistLayerStatuses["cultural-pragmatics"]?.unavailable===1));
 assert.equal(report.withinWorkHoldoutEvaluation.method,"source-specific holdout: interleaved blocks for legacy sources and four contiguous evaluation-only segments per whole-work ELTeC holdout novel");
 assert.equal(report.withinWorkHoldoutEvaluation.scope,"ELTeC Romanian holdout novels are excluded entirely from training; legacy sources retain internal block holdout; not independent human gold");
 assert.equal(report.neuralModel.holdoutScope,"general evaluation uses interleaved blocks for sources without document-level reservation; ELTeC Romanian whole-novel holdout is evaluated separately with disjoint source IDs; neither is independent human gold");
 assert.equal(report.withinWorkHoldoutEvaluation.status,"complete");
 assert.ok(report.limitations.some(item=>item.includes("every fourth block across 16 contiguous blocks")));
 assert.ok(report.limitations.every(item=>!item.includes("final 25%")));
 assert.equal(report.withinWorkHoldoutEvaluation.recordsEvaluated,30);
 assert.equal(report.withinWorkHoldoutEvaluation.languagesEvaluated,30);
 assert.ok(report.withinWorkHoldoutEvaluation.perLanguage.every(item=>item.rankOfExpectedLanguage>=1&&item.rankOfExpectedLanguage<=30));
 assert.equal(report.withinWorkHoldoutEvaluation.confusionPairs.reduce((sum,item)=>sum+item.count,0),30);
 assert.equal(report.withinWorkHoldoutEvaluation.confusionPairs.length<=30,true);
 assert.ok(Number.isFinite(report.withinWorkHoldoutEvaluation.meanTop1ScoreMargin));
 assert.equal(report.withinWorkHoldoutEvaluation.scoreInterpretation,"unnormalized ranking diagnostics; score margins are not calibrated probabilities or confidence");
 assert.ok(report.withinWorkHoldoutEvaluation.perLanguage.every(item=>
  Number.isFinite(item.top1Score)&&Number.isFinite(item.runnerUpScore)&&
  Number.isFinite(item.top1ScoreMargin)&&item.top1ScoreMargin>=0&&
  Number.isFinite(item.expectedLanguageScore)&&Number.isFinite(item.expectedLanguageScoreGap)&&
  item.expectedLanguageScoreGap>=0
 ));

 assert.equal(report.withinWorkHoldoutEvaluation.independentGoldValidation,false);
 assert.equal(report.withinWorkHoldoutEvaluation.rawTextStored,false);
 assert.equal(report.sources.length,registry.sources.length);
 assert.equal(report.authorizedSourceCount,registry.sources.length);
 assert.equal(report.worksTrained,registry.sources.length-19);
 assert.ok(report.sourcesPerLanguage.en>1);
 const languageTotals=new Map();
 for(const row of report.sources){
  const current=languageTotals.get(row.languageBase)??{training:0,holdout:0};
  current.training+=row.trainingCodePoints;current.holdout+=row.holdoutCodePoints;
  languageTotals.set(row.languageBase,current);
 }
 assert.equal(languageTotals.size,30);
 assert.ok([...languageTotals.values()].every(total=>total.training+total.holdout>=4000&&total.training>total.holdout*2));
 assert.ok(report.sources.some(row=>row.trainingCodePoints<3000),"short individual works must contribute to the combined language training set");
 assert.equal(report.independentGoldValidation,false);
 assert.equal(report.productIncorporation,false);
 assert.equal(report.rawTextPersisted,false);
 assert.equal(report.rawTextPrinted,false);
 assert.equal(report.rawTextUploaded,false);
 assert.equal(report.rawTextCommitted,false);
 assert.equal(report.literalNgramStringsStored,false);
 assert.ok(report.sources.every(row=>/^[a-f0-9]{64}$/u.test(row.sampleSha256)));
 const serialized=JSON.stringify({profile,report,neural});
 assert.equal(serialized.includes("Proyecto propio de prueba"),false);
 assert.equal(serialized.includes("語言"),false);
 assert.equal(serialized.includes("ngram"),true);
 assert.ok(result.profileBytes>0);
 const secondOutput=path.join(root,"runtime30-resumed-profile.json");
 const resumed=await trainApprovedLiteratureRuntime30({
  outputPath:secondOutput,
  reportPath:secondOutput.replace(/\.json$/u,".report.json"),
  resumeCheckpointBundlePath:bundlePath,
  maxCodePoints:4000,
  overwrite:false
 },{
  validateImpl:fakeValidation
 });
 const resumedNeural=JSON.parse(await readFile(secondOutput.replace(/\.json$/u,".neural-checkpoint.json"),"utf8"));
 const bundle=JSON.parse(await readFile(bundlePath,"utf8"));
 assert.equal(bundle.schema,"runtime30-private-checkpoint-bundle/1");
 assert.equal(bundle.sourceLedger.length,registry.sources.length-19);
 const sourceVersionIds=bundle.sourceLedger.map(item=>item.sourceVersionId);
 assert.ok(report.eltecRomDocumentHoldout.holdoutSourceIds.every(sourceId=>!bundle.sourceLedger.some(item=>item.sourceId===sourceId)));
 assert.deepEqual(sourceVersionIds,[...sourceVersionIds].sort((a,b)=>a<b?-1:a>b?1:0));
 assert.equal(bundle.statisticalProfile.languageCount,30);
 assert.equal(bundle.specialistCheckpoint.languagesTrained,30);
 assert.equal(resumedNeural.epochs,neural.epochs,"unchanged source versions must not be trained twice");
 assert.equal(resumedNeural.training.examples,neural.training.examples);
 assert.deepEqual(resumedNeural.sourceIds,neural.sourceIds);
 assert.equal(resumed.statisticalTrainingMode,"reused-unchanged-checkpoint");
 assert.equal(resumed.neuralTrainingMode,"reused-unchanged-checkpoint");
 assert.equal(resumed.specialistTrainingMode,"reused-unchanged-checkpoint");
 assert.equal(resumed.recordsUsedForTraining,result.recordsUsedForTraining);
 assert.equal(resumed.neuralLanguagesTrained,30);
});
test("only exact owner-listed sources enter the trainer",async()=>{
 const root=await temporaryDirectory();
 await assert.rejects(()=>trainApprovedLiteratureRuntime30({
  outputPath:path.join(root,"bad-profile.json"),
  reportPath:path.join(root,"bad-profile.report.json"),
  maxCodePoints:4000
 },{
  validateImpl:async(_options,dependencies)=>{
   const sample="x".repeat(4000);
   const outside={...registry.sources[0],sourceId:"not-authorized",languageBase:"en"};
   await dependencies.onAcquiredSample(outside,sample,{
    rawSha256:"a".repeat(64),textSha256:"b".repeat(64),rawBytes:4000,
    license:"CC0-1.0",sourceUrl:"https://example.invalid/source",
    proofUrl:"https://example.invalid/rights",sampledCodePoints:4000
   });
   return {languagesRuntimeValidated:30,languagesWithTemporaryText:30,trainingPerformed:false};
  }
 }),{code:"SOURCE_NOT_ALLOWLISTED"});
});
test("refuses to overwrite an existing private profile without an explicit flag",async()=>{
 const root=await temporaryDirectory();
 const outputPath=path.join(root,"existing-profile.json");
 const reportPath=path.join(root,"existing-profile.report.json");
 await writeFile(outputPath,"keep-existing-profile");
 await assert.rejects(()=>trainApprovedLiteratureRuntime30({
  outputPath,reportPath,maxCodePoints:4000,overwrite:false
 },{
  validateImpl:fakeValidation
 }),{code:"OUTPUT_ALREADY_EXISTS"});
 assert.equal(await readFile(outputPath,"utf8"),"keep-existing-profile");
});
test("cleanup removes temporary files generated by this test suite",async()=>{
 for(const directory of tempRoots)await rm(directory,{recursive:true,force:true});
 assert.ok(true);
});


test("interleaved holdout samples all regions without losing or duplicating code points",()=>{
 const points=Array.from({length:4000},(_,index)=>String.fromCodePoint(0x1000+index));
 const split=splitRuntime30TrainingHoldout(points);
 assert.equal(split.trainingCodePoints,3000);
 assert.equal(split.holdoutCodePoints,1000);
 assert.equal(split.blockCount,16);
 assert.equal(split.holdoutEvery,4);
 assert.equal(split.trainingSegments.length,12);
 assert.equal(split.holdoutSegments.length,4);
 assert.deepEqual(split.trainingSegments.flat(),split.training);
 assert.deepEqual(split.holdoutSegments.flat(),split.holdout);
 for(const segment of [...split.trainingSegments,...split.holdoutSegments]){
  const start=points.indexOf(segment[0]);
  assert.ok(start>=0);
  assert.deepEqual(segment,points.slice(start,start+segment.length),"each segment must remain one contiguous source span");
 }
 assert.equal(split.training.length+split.holdout.length,points.length);
 assert.equal(new Set([...split.training,...split.holdout]).size,points.length);
 assert.notEqual(split.holdout[0],points[3000],"holdout must include earlier regions, not only the tail");
 assert.ok(split.holdout.some(point=>points.indexOf(point)<1000));
 assert.ok(split.holdout.some(point=>points.indexOf(point)>=3000));
});

test("interleaved holdout rejects malformed configuration and tiny inputs",()=>{
 assert.throws(()=>splitRuntime30TrainingHoldout(["a","b","c"]),{code:"RUNTIME_HOLDOUT_SPLIT_INVALID"});
 assert.throws(()=>splitRuntime30TrainingHoldout(["a","b","c","d"],1,16),{code:"RUNTIME_HOLDOUT_SPLIT_INVALID"});
 assert.throws(()=>splitRuntime30TrainingHoldout(["a","b","c","d"],4,15),{code:"RUNTIME_HOLDOUT_SPLIT_INVALID"});
});

test("large Unicode corpus sampling keeps exact code-point budget and eight separated windows",()=>{
 const source="A🙂漢字—".repeat(12000);
 const sample=sampleTextEvenly(source,4000);
 assert.equal(Array.from(sample).length,4000);
 assert.equal(sample.split("\n").length,8);
 assert.ok(sample.includes("🙂"));
 assert.ok(sample.includes("漢"));
});

test("neural epoch budget defaults to two and rejects unsafe overrides",()=>{
 assert.equal(resolveRuntime30NeuralEpochs(undefined),2);
 assert.equal(resolveRuntime30NeuralEpochs(""),2);
 assert.equal(resolveRuntime30NeuralEpochs("1"),1);
 assert.equal(resolveRuntime30NeuralEpochs("4"),4);
 assert.equal(resolveRuntime30NeuralEpochs("20"),20);
 for(const invalid of ["0","21","1.5","NaN","-1","many"]){
  assert.throws(()=>resolveRuntime30NeuralEpochs(invalid),{code:"INVALID_NEURAL_EPOCHS"});
 }
});
