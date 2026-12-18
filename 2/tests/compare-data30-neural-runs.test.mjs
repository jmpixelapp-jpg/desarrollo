import test from "node:test";
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { compareData30NeuralRuns } from "../scripts/compare-data30-neural-runs.mjs";

const languages=Array.from({length:30},(_,i)=>"l"+String(i).padStart(2,"0"));
const variants=Array.from({length:97},(_,i)=>"v"+String(i).padStart(3,"0"));
function report(bitsPerByte, fingerprint="a".repeat(64)) {
  const metrics=keys=>Object.fromEntries(keys.map(key=>[key,{bitsPerByte,perplexity:Math.exp(bitsPerByte),samples:10}]));
  return {
    schemaVersion:"1.0.0",
    status:"experimental-trained-owned-original-corpus-only",
    evaluationIdentity:{
      testSplitFingerprint:fingerprint,
      method:"sha256 of sorted held-out document IDs, exact locale tags and normalized text hashes",
      testDocuments:582
    },
    models:{subwordTransformer:{
      architecture:"test-transformer-v1",
      test:{bitsPerByte,perplexity:Math.exp(bitsPerByte),samples:1000},
      testByLanguage:metrics(languages),
      testByVariant:metrics(variants)
    }}
  };
}
function nativeTrainingProfile(experimentId = "paired-profile-v1", epochs = 3, maxVocabulary = 768) {
  const profile = {
    experimentId,
    model: {
      embeddingSize: 8,
      hiddenSize: 16,
      contextLength: 4,
      epochs,
      maxSamples: 48000,
      perDocumentLimit: 64,
      perLocaleSampleLimit: 1600,
      perExternalLocaleSampleLimit: 256,
      perLanguageSampleLimit: 1600
    },
    tokenizer: { maxVocabulary, maxMergeOperations: 128, minPairFrequency: 2 },
    dataSelection: { tokenizerDocumentsPerLanguage: 48, subwordTrainingDocumentCapPerLanguage: 0 },
    optimizer: { mlpSeed: 30121511, transformerSeed: 30121512, balanceSourceFamilies: true },
    mlpLearningRate: 0.025,
    transformerLearningRate: 0.015,
    transformerGradientClipNorm: 15
  };
  return {
    ...profile,
    profileFingerprint: createHash("sha256").update(JSON.stringify(profile), "utf8").digest("hex")
  };
}
function nativeSubwordReport(transformerBitsPerByte, mlpBitsPerByte, fingerprint="a".repeat(64)) {
  const value=report(transformerBitsPerByte,fingerprint);
  const ownedSource="AREA2-DATA30-ORIGINAL-WRITTEN-CORPUS";
  const externalSource="ai4bharat-indiccorp-v2-5k";
  value.status="experimental-trained-owned-original-corpus-plus-approved-external-train-only";
  value.trainingPolicy={externalSourcesUsed:[externalSource],externalTrainingDocuments:512};
  value.externalTrainingData={
    enabled:true,documents:512,split:"train-only",evaluationUse:false,
    regionalVariantInference:false,
    sources:[{sourceId:externalSource,documents:512,license:"CC0-1.0",release:"pinned-commit"}]
  };
  const consumption=()=>{
    const samplesByLanguageAndSource={};
    for(const language of languages){
      samplesByLanguageAndSource[language+"|"+ownedSource]=1;
      samplesByLanguageAndSource[language+"|"+externalSource]=1;
    }
    return {
      samples:60,
      samplesBySource:{[ownedSource]:30,[externalSource]:30},
      samplesByLanguageAndSource
    };
  };
  value.models.subwordMlp = { architecture: "test-mlp-v1", version: "mlp-v1" };
  value.trainingProfile = nativeTrainingProfile();
  value.optimizerConsumption={mlp:consumption(),transformer:consumption()};
  const mlpMetrics=keys=>Object.fromEntries(keys.map(key=>[
    key,{bitsPerByte:mlpBitsPerByte,perplexity:Math.exp(mlpBitsPerByte),samples:10}
  ]));
  value.heldOutEvaluation={
    source:"project-owned-test-split-only",
    externalExamplesUsed:0,
    mlp:{bitsPerByte:mlpBitsPerByte,perplexity:Math.exp(mlpBitsPerByte),samples:1000},
    mlpByLanguage:mlpMetrics(languages),
    mlpByVariant:mlpMetrics(variants)
  };
  return value;
}
test("paired neural comparison reports overall and 30/97 per-locale deltas",()=>{
  const result=compareData30NeuralRuns(report(5.4),report(5.1));
  assert.equal(result.sameHeldOutDocuments,true);
  assert.equal(result.overall.direction,"improved");
  assert.equal(result.byLanguage.count,30);
  assert.equal(result.byLanguage.improved,30);
  assert.equal(result.byVariant.count,97);
  assert.equal(result.byVariant.improved,97);
  assert.equal(result.byVariant.regressed,0);
});
test("paired comparator accepts project-original train-only supplements as owned training data", () => {
  const baseline = report(5.4);
  const candidate = report(5.1);
  baseline.status = "experimental-trained-owned-original-corpus-plus-project-original-supplements";
  candidate.status = "experimental-trained-owned-original-corpus-plus-project-original-supplements";
  const result = compareData30NeuralRuns(baseline, candidate);
  assert.equal(result.sameHeldOutDocuments, true);
  assert.equal(result.overall.direction, "improved");
});

test("paired comparator validates external consumption when project-original supplements are also present", () => {
  const baseline = nativeSubwordReport(5.4, 5.7);
  const candidate = nativeSubwordReport(5.1, 5.2);
  candidate.status =
    "experimental-trained-owned-original-corpus-plus-project-original-supplements-and-approved-external-train-only";
  const result = compareData30NeuralRuns(baseline, candidate);
  assert.equal(result.sameHeldOutDocuments, true);
  assert.equal(result.trainingComparison.candidateExternalTrainingDocuments, 512);
  assert.deepEqual(result.trainingComparison.candidateExternalSources, ["ai4bharat-indiccorp-v2-5k"]);
});

test("paired neural comparison requires the same effective native training-profile fingerprint", () => {
  const baseline = report(5.4);
  const candidate = report(5.1);
  baseline.trainingProfile = nativeTrainingProfile();
  candidate.trainingProfile = nativeTrainingProfile();
  const result = compareData30NeuralRuns(baseline, candidate);
  assert.equal(result.trainingComparison.sameTrainingProfile, true);
  assert.equal(result.trainingComparison.baselineTrainingProfileFingerprint,
    result.trainingComparison.candidateTrainingProfileFingerprint);

  candidate.trainingProfile = nativeTrainingProfile("paired-profile-v1", 2);
  assert.throws(() => compareData30NeuralRuns(baseline, candidate), /native training profiles differ/u);
});

test("paired neural comparison includes the external locale quota in the effective profile", () => {
  const baseline = report(5.4);
  const candidate = report(5.1);
  baseline.trainingProfile = nativeTrainingProfile();
  candidate.trainingProfile = nativeTrainingProfile();
  candidate.trainingProfile.model.perExternalLocaleSampleLimit = 512;
  const profile = { ...candidate.trainingProfile };
  delete profile.profileFingerprint;
  candidate.trainingProfile.profileFingerprint = createHash("sha256")
    .update(JSON.stringify(profile), "utf8").digest("hex");
  assert.throws(() => compareData30NeuralRuns(baseline, candidate),
    /native training profiles differ/u);
});

test("paired neural comparison rejects an external locale quota above the trainer contract", () => {
  const baseline = report(5.4);
  const candidate = report(5.1);
  baseline.trainingProfile = nativeTrainingProfile();
  candidate.trainingProfile = nativeTrainingProfile();
  candidate.trainingProfile.model.perExternalLocaleSampleLimit = 1001;
  const profile = { ...candidate.trainingProfile };
  delete profile.profileFingerprint;
  candidate.trainingProfile.profileFingerprint = createHash("sha256")
    .update(JSON.stringify(profile), "utf8").digest("hex");
  assert.throws(() => compareData30NeuralRuns(baseline, candidate),
    /invalid native training-profile model setting: perExternalLocaleSampleLimit/u);
});


test("paired neural comparison includes Transformer gradient clipping in the effective profile", () => {
  const baseline = report(5.4);
  const candidate = report(5.1);
  baseline.trainingProfile = nativeTrainingProfile();
  candidate.trainingProfile = nativeTrainingProfile();
  candidate.trainingProfile.transformerGradientClipNorm = 12;
  const fingerprinted = { ...candidate.trainingProfile };
  delete fingerprinted.profileFingerprint;
  candidate.trainingProfile.profileFingerprint = createHash("sha256")
    .update(JSON.stringify(fingerprinted), "utf8").digest("hex");
  assert.throws(() => compareData30NeuralRuns(baseline, candidate), /native training profiles differ/u);
});

test("paired neural comparison rejects an invalid Transformer gradient clipping threshold", () => {
  const baseline = report(5.4);
  const candidate = report(5.1);
  baseline.trainingProfile = nativeTrainingProfile();
  candidate.trainingProfile = nativeTrainingProfile();
  candidate.trainingProfile.transformerGradientClipNorm = 101;
  const fingerprinted = { ...candidate.trainingProfile };
  delete fingerprinted.profileFingerprint;
  candidate.trainingProfile.profileFingerprint = createHash("sha256")
    .update(JSON.stringify(fingerprinted), "utf8").digest("hex");
  assert.throws(() => compareData30NeuralRuns(baseline, candidate),
    /incomplete native optimizer settings or Transformer gradient clipping/u);
});

test("paired neural comparison rejects a different tokenizer document-selection budget", () => {
  const baseline = report(5.4);
  const candidate = report(5.1);
  baseline.trainingProfile = nativeTrainingProfile();
  candidate.trainingProfile = nativeTrainingProfile();
  candidate.trainingProfile.dataSelection.tokenizerDocumentsPerLanguage = 64;
  candidate.trainingProfile.profileFingerprint = createHash("sha256")
    .update(JSON.stringify({
      experimentId: candidate.trainingProfile.experimentId,
      model: candidate.trainingProfile.model,
      tokenizer: candidate.trainingProfile.tokenizer,
      dataSelection: candidate.trainingProfile.dataSelection,
      optimizer: candidate.trainingProfile.optimizer,
      mlpLearningRate: candidate.trainingProfile.mlpLearningRate,
      transformerLearningRate: candidate.trainingProfile.transformerLearningRate,
      transformerGradientClipNorm: candidate.trainingProfile.transformerGradientClipNorm
    }), "utf8").digest("hex");
  assert.throws(() => compareData30NeuralRuns(baseline, candidate), /native training profiles differ/u);
});

test("paired neural comparison rejects a different tokenizer budget", () => {
  const baseline = report(5.4);
  const candidate = report(5.1);
  baseline.trainingProfile = nativeTrainingProfile();
  candidate.trainingProfile = nativeTrainingProfile("paired-profile-v1", 3, 512);
  assert.throws(() => compareData30NeuralRuns(baseline, candidate), /native training profiles differ/u);
});

test("paired neural comparison rejects a profile missing from one side of a pair", () => {
  const baseline = report(5.4);
  const candidate = report(5.1);
  baseline.trainingProfile = nativeTrainingProfile();
  assert.throws(() => compareData30NeuralRuns(baseline, candidate),
    /both runs must include an effective native training-profile fingerprint/u);
});

test("paired neural comparison rejects a changed held-out test split",()=>{
  assert.throws(()=>compareData30NeuralRuns(report(5.4),report(5.1,"b".repeat(64))),/held-out test split differs/u);
});
test("paired neural comparison rejects missing locale coverage",()=>{
  const candidate=report(5.1);
  delete candidate.models.subwordTransformer.testByVariant.v096;
  assert.throws(()=>compareData30NeuralRuns(report(5.4),candidate),/exactly 97 keys/u);
});
test("paired neural comparison ranks the strongest language and variant regressions first",()=>{
  const baseline=report(5.4);
  const candidate=report(5.4);
  candidate.models.subwordTransformer.testByLanguage.l03.bitsPerByte=5.9;
  candidate.models.subwordTransformer.testByLanguage.l07.bitsPerByte=5.6;
  candidate.models.subwordTransformer.testByVariant.v014.bitsPerByte=6.1;
  candidate.models.subwordTransformer.testByVariant.v021.bitsPerByte=5.7;
  const result=compareData30NeuralRuns(baseline,candidate);
  assert.deepEqual(result.byLanguage.worstRegressions.slice(0,2),[
    {tag:"l03",deltaBitsPerByte:0.5},
    {tag:"l07",deltaBitsPerByte:0.2}
  ]);
  assert.deepEqual(result.byVariant.worstRegressions.slice(0,2),[
    {tag:"v014",deltaBitsPerByte:0.7},
    {tag:"v021",deltaBitsPerByte:0.3}
  ]);
  assert.equal(result.byLanguage.regressed,2);
  assert.equal(result.byVariant.regressed,2);
});
test("paired native comparison rejects a changed MLP architecture", () => {
  const baseline = nativeSubwordReport(5.4, 5.2);
  const candidate = nativeSubwordReport(5.1, 5.0);
  candidate.models.subwordMlp.architecture = "different-mlp-v2";
  assert.throws(() => compareData30NeuralRuns(baseline, candidate), /MLP architectures differ/u);
});

test("paired native BPE comparison rejects both reports when training profiles are absent", () => {
  const baseline = nativeSubwordReport(5.4, 5.2);
  const candidate = nativeSubwordReport(5.1, 5.0);
  delete baseline.trainingProfile;
  delete candidate.trainingProfile;
  assert.throws(() => compareData30NeuralRuns(baseline, candidate),
    /both native BPE runs must include an effective training-profile fingerprint/u);
});

test("paired comparison admits licensed external train-only candidates without changing held-out data",()=>{
  const baseline=report(5.4);
  const candidate=report(5.1);
  candidate.status="experimental-trained-owned-original-corpus-plus-approved-external-train-only";
  candidate.trainingPolicy={externalSourcesUsed:["indiccorp-v2"],externalTrainingDocuments:4500};
  candidate.externalTrainingData={
    enabled:true,documents:4500,split:"train-only",evaluationUse:false,
    regionalVariantInference:false,
    sources:[{sourceId:"indiccorp-v2",documents:4500,license:"CC0-1.0",release:"pinned-commit"}]
  };
  candidate.optimizerConsumption={
    mlp:{samples:120,samplesBySource:{"AREA2-DATA30-ORIGINAL-WRITTEN-CORPUS":80,"indiccorp-v2":40},
      samplesByLanguageAndSource:{"en|AREA2-DATA30-ORIGINAL-WRITTEN-CORPUS":40,"en|indiccorp-v2":20,"es|AREA2-DATA30-ORIGINAL-WRITTEN-CORPUS":40,"es|indiccorp-v2":20}},
    transformer:{samples:100,samplesBySource:{"AREA2-DATA30-ORIGINAL-WRITTEN-CORPUS":60,"indiccorp-v2":40},
      samplesByLanguageAndSource:{"en|AREA2-DATA30-ORIGINAL-WRITTEN-CORPUS":30,"en|indiccorp-v2":20,"es|AREA2-DATA30-ORIGINAL-WRITTEN-CORPUS":30,"es|indiccorp-v2":20}}
  };
  const result=compareData30NeuralRuns(baseline,candidate);
  assert.equal(result.sameHeldOutDocuments,true);
  assert.equal(result.trainingComparison.candidateExternalTrainingDocuments,4500);
  assert.deepEqual(result.trainingComparison.candidateExternalSources,["indiccorp-v2"]);
  assert.equal(result.trainingComparison.candidateExternalSamplesConsumed.mlp["indiccorp-v2"],40);
  assert.equal(result.trainingComparison.candidateExternalSamplesConsumed.transformer["indiccorp-v2"],40);
  assert.equal(result.trainingComparison.candidateExternalSampleShareByModel.mlp["indiccorp-v2"],0.333333);
  assert.equal(result.trainingComparison.candidateExternalSampleShareByModel.transformer["indiccorp-v2"],0.4);
  assert.equal(result.trainingComparison.candidateExternalSampleShareByLanguageAndModel.mlp.en["indiccorp-v2"],0.333333);
  assert.equal(result.trainingComparison.candidateExternalSampleShareByLanguageAndModel.transformer.es["indiccorp-v2"],0.4);
});
test("paired comparison rejects external candidate without train-only provenance",()=>{
  const candidate=report(5.1);
  candidate.status="experimental-trained-owned-original-corpus-plus-approved-external-train-only";
  assert.throws(()=>compareData30NeuralRuns(report(5.4),candidate),/external train-only provenance/u);
});

test("paired neural comparison rejects a different held-out document count even with the same fingerprint",()=>{
  const candidate=report(5.1);
  candidate.evaluationIdentity.testDocuments=581;
  assert.throws(()=>compareData30NeuralRuns(report(5.4),candidate),/held-out test split differs/u);
});
test("paired comparison rejects external source receipts whose document totals do not reconcile",()=>{
  const candidate=report(5.1);
  candidate.status="experimental-trained-owned-original-corpus-plus-approved-external-train-only";
  candidate.trainingPolicy={externalSourcesUsed:["indiccorp-v2"],externalTrainingDocuments:4500};
  candidate.externalTrainingData={
    enabled:true,documents:4500,split:"train-only",evaluationUse:false,
    regionalVariantInference:false,
    sources:[{sourceId:"indiccorp-v2",documents:4499,license:"CC0-1.0",release:"pinned-commit"}]
  };
  assert.throws(()=>compareData30NeuralRuns(report(5.4),candidate),/external source receipts do not reconcile/u);
});
test("paired comparison rejects external data marked as evaluation input",()=>{
  const candidate=report(5.1);
  candidate.status="experimental-trained-owned-original-corpus-plus-approved-external-train-only";
  candidate.trainingPolicy={externalSourcesUsed:["indiccorp-v2"],externalTrainingDocuments:4500};
  candidate.externalTrainingData={
    enabled:true,documents:4500,split:"train-only",evaluationUse:true,
    regionalVariantInference:false,
    sources:[{sourceId:"indiccorp-v2",documents:4500,license:"CC0-1.0",release:"pinned-commit"}]
  };
  assert.throws(()=>compareData30NeuralRuns(report(5.4),candidate),/incomplete or unsafe external train-only provenance/u);
});

test("paired comparison rejects duplicate external source IDs",()=>{
  const candidate=report(5.1);
  candidate.status="experimental-trained-owned-original-corpus-plus-approved-external-train-only";
  candidate.trainingPolicy={externalSourcesUsed:["indiccorp-v2","indiccorp-v2"],externalTrainingDocuments:9000};
  candidate.externalTrainingData={
    enabled:true,documents:9000,split:"train-only",evaluationUse:false,
    regionalVariantInference:false,
    sources:[
      {sourceId:"indiccorp-v2",documents:4500,license:"CC0-1.0",release:"pinned-commit"},
      {sourceId:"indiccorp-v2",documents:4500,license:"CC0-1.0",release:"pinned-commit"}
    ]
  };
  assert.throws(()=>compareData30NeuralRuns(report(5.4),candidate),/incomplete or unsafe external train-only provenance/u);
});
test("paired comparison rejects fractional external document totals",()=>{
  const candidate=report(5.1);
  candidate.status="experimental-trained-owned-original-corpus-plus-approved-external-train-only";
  candidate.trainingPolicy={externalSourcesUsed:["indiccorp-v2"],externalTrainingDocuments:4500.5};
  candidate.externalTrainingData={
    enabled:true,documents:4500.5,split:"train-only",evaluationUse:false,
    regionalVariantInference:false,
    sources:[{sourceId:"indiccorp-v2",documents:4500.5,license:"CC0-1.0",release:"pinned-commit"}]
  };
  assert.throws(()=>compareData30NeuralRuns(report(5.4),candidate),/incomplete or unsafe external train-only provenance/u);
});


test("paired comparison rejects an admitted external source with zero optimizer consumption",()=>{
  const baseline=report(5.4);
  const candidate=report(5.1);
  candidate.status="experimental-trained-owned-original-corpus-plus-approved-external-train-only";
  candidate.trainingPolicy={externalSourcesUsed:["indiccorp-v2"],externalTrainingDocuments:4500};
  candidate.externalTrainingData={enabled:true,documents:4500,split:"train-only",evaluationUse:false,regionalVariantInference:false,sources:[{sourceId:"indiccorp-v2",documents:4500,license:"CC0-1.0",release:"pinned-commit"}]};
  candidate.optimizerConsumption={mlp:{samples:120,samplesBySource:{"AREA2-DATA30-ORIGINAL-WRITTEN-CORPUS":120},samplesByLanguageAndSource:{"en|AREA2-DATA30-ORIGINAL-WRITTEN-CORPUS":120}},transformer:{samples:100,samplesBySource:{"AREA2-DATA30-ORIGINAL-WRITTEN-CORPUS":100},samplesByLanguageAndSource:{"en|AREA2-DATA30-ORIGINAL-WRITTEN-CORPUS":100}}};
  assert.throws(()=>compareData30NeuralRuns(baseline,candidate),/not demonstrably consumed by MLP/u);
});

test("paired comparison rejects language-source receipts that do not reconcile with source totals",()=>{
  const candidate=report(5.1);
  candidate.status="experimental-trained-owned-original-corpus-plus-approved-external-train-only";
  candidate.trainingPolicy={externalSourcesUsed:["indiccorp-v2"],externalTrainingDocuments:4500};
  candidate.externalTrainingData={enabled:true,documents:4500,split:"train-only",evaluationUse:false,regionalVariantInference:false,sources:[{sourceId:"indiccorp-v2",documents:4500,license:"CC0-1.0",release:"pinned-commit"}]};
  candidate.optimizerConsumption={
    mlp:{samples:120,samplesBySource:{"AREA2-DATA30-ORIGINAL-WRITTEN-CORPUS":80,"indiccorp-v2":40},
      samplesByLanguageAndSource:{"en|AREA2-DATA30-ORIGINAL-WRITTEN-CORPUS":80,"en|indiccorp-v2":30}},
    transformer:{samples:100,samplesBySource:{"AREA2-DATA30-ORIGINAL-WRITTEN-CORPUS":60,"indiccorp-v2":40},
      samplesByLanguageAndSource:{"en|AREA2-DATA30-ORIGINAL-WRITTEN-CORPUS":60,"en|indiccorp-v2":40}}
  };
  assert.throws(()=>compareData30NeuralRuns(report(5.4),candidate),/language-source receipt does not reconcile/u);
});

test("paired comparison rejects source-consumption totals that disagree with optimizer samples",()=>{
  const baseline=report(5.4);
  const candidate=report(5.1);
  candidate.status="experimental-trained-owned-original-corpus-plus-approved-external-train-only";
  candidate.trainingPolicy={externalSourcesUsed:["indiccorp-v2"],externalTrainingDocuments:4500};
  candidate.externalTrainingData={enabled:true,documents:4500,split:"train-only",evaluationUse:false,regionalVariantInference:false,sources:[{sourceId:"indiccorp-v2",documents:4500,license:"CC0-1.0",release:"pinned-commit"}]};
  candidate.optimizerConsumption={mlp:{samples:120,samplesBySource:{"AREA2-DATA30-ORIGINAL-WRITTEN-CORPUS":80,"indiccorp-v2":30},samplesByLanguageAndSource:{"en|AREA2-DATA30-ORIGINAL-WRITTEN-CORPUS":80,"en|indiccorp-v2":30}},transformer:{samples:100,samplesBySource:{"AREA2-DATA30-ORIGINAL-WRITTEN-CORPUS":60,"indiccorp-v2":40},samplesByLanguageAndSource:{"en|AREA2-DATA30-ORIGINAL-WRITTEN-CORPUS":60,"en|indiccorp-v2":40}}};
  assert.throws(()=>compareData30NeuralRuns(baseline,candidate),/source-consumption receipt totals/u);
});


test("paired comparison rejects undeclared optimizer source consumption",()=>{
  const candidate=report(5.1);
  candidate.status="experimental-trained-owned-original-corpus-plus-approved-external-train-only";
  candidate.trainingPolicy={externalSourcesUsed:["indiccorp-v2"],externalTrainingDocuments:4500};
  candidate.externalTrainingData={enabled:true,documents:4500,split:"train-only",evaluationUse:false,regionalVariantInference:false,sources:[{sourceId:"indiccorp-v2",documents:4500,license:"CC0-1.0",release:"pinned-commit"}]};
  candidate.optimizerConsumption={
    mlp:{samples:120,samplesBySource:{"AREA2-DATA30-ORIGINAL-WRITTEN-CORPUS":70,"indiccorp-v2":40,"unreviewed-source":10},
      samplesByLanguageAndSource:{"en|AREA2-DATA30-ORIGINAL-WRITTEN-CORPUS":70,"en|indiccorp-v2":40,"en|unreviewed-source":10}},
    transformer:{samples:100,samplesBySource:{"AREA2-DATA30-ORIGINAL-WRITTEN-CORPUS":60,"indiccorp-v2":40},
      samplesByLanguageAndSource:{"en|AREA2-DATA30-ORIGINAL-WRITTEN-CORPUS":60,"en|indiccorp-v2":40}}
  };
  assert.throws(()=>compareData30NeuralRuns(report(5.4),candidate),/undeclared or unapproved sources/u);
});

test("paired comparison rejects unsafe integer overflow in source sample totals",()=>{
  const candidate=report(5.1);
  candidate.status="experimental-trained-owned-original-corpus-plus-approved-external-train-only";
  candidate.trainingPolicy={externalSourcesUsed:["indiccorp-v2"],externalTrainingDocuments:4500};
  candidate.externalTrainingData={enabled:true,documents:4500,split:"train-only",evaluationUse:false,regionalVariantInference:false,sources:[{sourceId:"indiccorp-v2",documents:4500,license:"CC0-1.0",release:"pinned-commit"}]};
  candidate.optimizerConsumption={
    mlp:{samples:Number.MAX_SAFE_INTEGER,samplesBySource:{"AREA2-DATA30-ORIGINAL-WRITTEN-CORPUS":Number.MAX_SAFE_INTEGER-1,"indiccorp-v2":2},
      samplesByLanguageAndSource:{"en|AREA2-DATA30-ORIGINAL-WRITTEN-CORPUS":Number.MAX_SAFE_INTEGER-1,"en|indiccorp-v2":2}},
    transformer:{samples:100,samplesBySource:{"AREA2-DATA30-ORIGINAL-WRITTEN-CORPUS":60,"indiccorp-v2":40},
      samplesByLanguageAndSource:{"en|AREA2-DATA30-ORIGINAL-WRITTEN-CORPUS":60,"en|indiccorp-v2":40}}
  };
  assert.throws(()=>compareData30NeuralRuns(report(5.4),candidate),/unsafe .*source sample totals/u);
});

test("paired native DATA-30 subword comparison reports MLP and Transformer over the same 30/97 held-out split",()=>{
  const baseline=nativeSubwordReport(5.4,5.7);
  const candidate=nativeSubwordReport(5.1,5.2);
  const result=compareData30NeuralRuns(baseline,candidate);
  assert.equal(result.sameHeldOutDocuments,true);
  assert.deepEqual(Object.keys(result.byModel).sort(),["mlp","transformer"]);
  assert.equal(result.byModel.transformer.overall.direction,"improved");
  assert.equal(result.byModel.transformer.byLanguage.improved,30);
  assert.equal(result.byModel.transformer.byVariant.improved,97);
  assert.equal(result.byModel.mlp.overall.direction,"improved");
  assert.equal(result.byModel.mlp.byLanguage.count,30);
  assert.equal(result.byModel.mlp.byLanguage.improved,30);
  assert.equal(result.byModel.mlp.byVariant.count,97);
  assert.equal(result.byModel.mlp.byVariant.improved,97);
  assert.equal(result.overall.deltaBitsPerByte,-0.3,
    "legacy top-level summary remains the Transformer comparison");
});

test("paired native DATA-30 subword comparison rejects incomplete MLP locale coverage",()=>{
  const baseline=nativeSubwordReport(5.4,5.7);
  const candidate=nativeSubwordReport(5.1,5.2);
  delete candidate.heldOutEvaluation.mlpByVariant.v096;
  assert.throws(()=>compareData30NeuralRuns(baseline,candidate),/MLP variant metrics must contain exactly 97 keys/u);
});

test("paired native DATA-30 subword comparison refuses to compare only one run's MLP",()=>{
  const baseline=nativeSubwordReport(5.4,5.7);
  const candidate=report(5.1);
  assert.throws(()=>compareData30NeuralRuns(baseline,candidate),/MLP held-out metrics must be present in both reports or neither/u);
});

test("paired native DATA-30 subword comparison rejects an external held-out feed",()=>{
  const baseline=nativeSubwordReport(5.4,5.7);
  const candidate=nativeSubwordReport(5.1,5.2);
  candidate.heldOutEvaluation.externalExamplesUsed=1;
  assert.throws(()=>compareData30NeuralRuns(baseline,candidate),/owned test split only/u);
});

test("paired comparator accepts a full neural training report containing the native BPE paired envelope",()=> {
  const baseline=nativeSubwordReport(5.4,5.7);
  const candidate=nativeSubwordReport(5.1,5.2);
  const wrappedBaseline={status:"trained-and-evaluated-experimental-autoregressive-model",
    data30NativeSubwordPairedRun:baseline};
  const wrappedCandidate={status:"trained-and-evaluated-experimental-autoregressive-model",
    data30NativeSubwordPairedRun:candidate};
  const result=compareData30NeuralRuns(wrappedBaseline,wrappedCandidate);
  assert.equal(result.sameHeldOutDocuments,true);
  assert.equal(result.trainingComparison.baselineStatus,baseline.status);
  assert.equal(result.byModel.mlp.overall.direction,"improved");
});
