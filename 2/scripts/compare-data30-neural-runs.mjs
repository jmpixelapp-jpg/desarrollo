#!/usr/bin/env node
/**
 * Paired DATA-30 neural-run comparison.
 * Both reports must evaluate the exact same held-out documents. Reports and
 * model artifacts remain private; stdout contains aggregate deltas only.
 */
import { createHash } from "node:crypto";
import { readFile } from "node:fs/promises";
import { resolve } from "node:path";
import { fileURLToPath } from "node:url";

const fail = message => { throw new TypeError("DATA-30 paired neural comparison: " + message); };
const obj = value => value !== null && typeof value === "object" && !Array.isArray(value);
const finitePositive = value => typeof value === "number" && Number.isFinite(value) && value > 0;
const keysOf = (value,count,label) => {
  if (!obj(value)) fail(label + " must be an object.");
  const keys = Object.keys(value).sort();
  if (keys.length !== count) fail(label + " must contain exactly " + count + " keys.");
  return keys;
};
function validateMetricGroups(model,label) {
  if (!obj(model) || !obj(model.test) || !finitePositive(model.test.bitsPerByte) ||
      !finitePositive(model.test.perplexity) ||
      !Number.isSafeInteger(model.test.samples) || model.test.samples < 1) {
    fail(label + " has incomplete held-out metrics.");
  }
  const languages = keysOf(model.testByLanguage,30,label + " language metrics");
  const variants = keysOf(model.testByVariant,97,label + " variant metrics");
  for (const [group,keys] of [["language",languages],["variant",variants]]) {
    const rows = group === "language" ? model.testByLanguage : model.testByVariant;
    for (const key of keys) {
      const row = rows[key];
      if (!obj(row) || !finitePositive(row.bitsPerByte) || !finitePositive(row.perplexity) ||
          !Number.isSafeInteger(row.samples) || row.samples < 1) {
        fail(label + " has invalid " + group + " metric: " + key);
      }
    }
  }
  return { model, languages, variants };
}
const NATIVE_PROFILE_MODEL_RANGES = Object.freeze({
  embeddingSize: [4, 32],
  hiddenSize: [8, 64],
  contextLength: [2, 8],
  epochs: [1, 100],
  maxSamples: [100, 250000],
  perDocumentLimit: [1, 100000],
  perLocaleSampleLimit: [1, 100000],
  perExternalLocaleSampleLimit: [1, 1000],
  perLanguageSampleLimit: [1, 100000]
});
const NATIVE_PROFILE_TOKENIZER_RANGES = Object.freeze({
  maxVocabulary: [300, 8192],
  maxMergeOperations: [0, 8000],
  minPairFrequency: [2, 1000000]
});
const NATIVE_PROFILE_DATA_SELECTION_RANGES = Object.freeze({
  tokenizerDocumentsPerLanguage: [1, 8192],
  subwordTrainingDocumentCapPerLanguage: [0, 100000]
});
function validateTrainingProfile(profile,label) {
  if (profile === undefined || profile === null) return null;
  if (!obj(profile) || typeof profile.experimentId !== "string" ||
      !/^[a-z0-9][a-z0-9._-]{0,47}$/iu.test(profile.experimentId) ||
      !obj(profile.model) || !obj(profile.tokenizer) ||
      !obj(profile.dataSelection) || !obj(profile.optimizer) ||
      Object.keys(profile).length !== 9) {
    fail(label + " has an invalid native training-profile identity or missing tokenizer/data-selection/optimizer settings.");
  }
  const model = {};
  for (const [key,[minimum,maximum]] of Object.entries(NATIVE_PROFILE_MODEL_RANGES)) {
    if (!Number.isSafeInteger(profile.model[key]) ||
        profile.model[key] < minimum || profile.model[key] > maximum) {
      fail(label + " has an invalid native training-profile model setting: " + key);
    }
    model[key] = profile.model[key];
  }
  if (Object.keys(profile.model).length !== Object.keys(NATIVE_PROFILE_MODEL_RANGES).length) {
    fail(label + " has unsupported model profile settings.");
  }
  const tokenizer = {};
  for (const [key,[minimum,maximum]] of Object.entries(NATIVE_PROFILE_TOKENIZER_RANGES)) {
    if (!Number.isSafeInteger(profile.tokenizer[key]) ||
        profile.tokenizer[key] < minimum || profile.tokenizer[key] > maximum) {
      fail(label + " has an invalid native tokenizer profile setting: " + key);
    }
    tokenizer[key] = profile.tokenizer[key];
  }
  if (Object.keys(profile.tokenizer).length !== Object.keys(NATIVE_PROFILE_TOKENIZER_RANGES).length) {
    fail(label + " has unsupported tokenizer profile settings.");
  }
  const dataSelection = {};
  for (const [key,[minimum,maximum]] of Object.entries(NATIVE_PROFILE_DATA_SELECTION_RANGES)) {
    if (!Number.isSafeInteger(profile.dataSelection[key]) ||
        profile.dataSelection[key] < minimum || profile.dataSelection[key] > maximum) {
      fail(label + " has an invalid native data-selection setting: " + key);
    }
    dataSelection[key] = profile.dataSelection[key];
  }
  if (Object.keys(profile.dataSelection).length !== Object.keys(NATIVE_PROFILE_DATA_SELECTION_RANGES).length) {
    fail(label + " has unsupported native data-selection settings.");
  }
  const optimizer = {};
  for (const key of ["mlpSeed","transformerSeed"]) {
    if (!Number.isSafeInteger(profile.optimizer[key]) || profile.optimizer[key] < 1 ||
        profile.optimizer[key] > 0xffffffff) {
      fail(label + " has an invalid native optimizer seed: " + key);
    }
    optimizer[key] = profile.optimizer[key];
  }
  if (typeof profile.optimizer.balanceSourceFamilies !== "boolean" ||
      Object.keys(profile.optimizer).length !== 3 ||
      !Number.isFinite(profile.mlpLearningRate) || profile.mlpLearningRate < 0.000001 ||
      profile.mlpLearningRate > 0.1 || !Number.isFinite(profile.transformerLearningRate) ||
      profile.transformerLearningRate < 0.000001 || profile.transformerLearningRate > 0.1 ||
       !Number.isFinite(profile.transformerGradientClipNorm) ||
       profile.transformerGradientClipNorm < 0.000001 || profile.transformerGradientClipNorm > 100) {
    fail(label + " has incomplete native optimizer settings or Transformer gradient clipping.");
  }
  // Match data30-native-training-config.mjs and the paired-report producer:
  // preserve the validated nested setting order while fixing the top-level order.
  // Reconstructing nested maps from range declarations changes JSON key order and
  // therefore changes the producer's SHA-256 despite identical effective values.
  const canonical = {
    experimentId: profile.experimentId,
    model: { ...profile.model },
    tokenizer: { ...profile.tokenizer },
    dataSelection: { ...profile.dataSelection },
    optimizer: { ...profile.optimizer },
    mlpLearningRate: profile.mlpLearningRate,
    transformerLearningRate: profile.transformerLearningRate,
    transformerGradientClipNorm: profile.transformerGradientClipNorm
  };
  // The training-config producer hashes the exact emitted profile object.
  // Validate its schema above, then verify the original payload minus the digest;
  // rebuilding it can silently change nested property order.
  const fingerprintedProfile = { ...profile };
  delete fingerprintedProfile.profileFingerprint;
  const fingerprint = createHash("sha256")
    .update(JSON.stringify(fingerprintedProfile), "utf8").digest("hex");
  if (profile.profileFingerprint !== fingerprint) {
    fail(label + " training-profile fingerprint does not match its effective configuration.");
  }
  return { ...canonical, profileFingerprint: fingerprint };
}

function validateReport(envelope,label) {
  const report = obj(envelope?.data30NativeSubwordPairedRun)
    ? envelope.data30NativeSubwordPairedRun : envelope;
  const ownedOnly = "experimental-trained-owned-original-corpus-only";
  const ownedWithSupplements = "experimental-trained-owned-original-corpus-plus-project-original-supplements";
  const externalTrainOnly = "experimental-trained-owned-original-corpus-plus-approved-external-train-only";
  const externalWithSupplements =
    "experimental-trained-owned-original-corpus-plus-project-original-supplements-and-approved-external-train-only";
  const supportedStatuses = new Set([ownedOnly, ownedWithSupplements, externalTrainOnly, externalWithSupplements]);
  const externalTrainOnlyStatuses = new Set([externalTrainOnly, externalWithSupplements]);
  if (!obj(report) || report.schemaVersion !== "1.0.0" || !supportedStatuses.has(report.status)) {
    fail(label + " is not a supported DATA-30 neural report.");
  }
  // Project-original supplements remain owned train-only additions; they do not
  // change the external-source receipt contract. Validate external provenance
  // for both report variants that include approved third-party training feeds.
  if (externalTrainOnlyStatuses.has(report.status)) {
    const policy = report.trainingPolicy;
    const external = report.externalTrainingData;
    if (!obj(policy) || !Array.isArray(policy.externalSourcesUsed) ||
        policy.externalSourcesUsed.length === 0 ||
        policy.externalTrainingDocuments !== external?.documents ||
        !obj(external) || external.enabled !== true ||
        external.split !== "train-only" || external.evaluationUse !== false ||
        external.regionalVariantInference !== false ||
        !Number.isSafeInteger(external.documents) || external.documents < 1 ||
        !Array.isArray(external.sources) ||
        external.sources.length !== policy.externalSourcesUsed.length ||
        new Set(policy.externalSourcesUsed).size !== policy.externalSourcesUsed.length ||
        external.sources.some(source => typeof source?.sourceId !== "string" ||
          !source.sourceId || !Number.isSafeInteger(source.documents) ||
          source.documents < 1 || typeof source.license !== "string" ||
          !source.license || typeof source.release !== "string" || !source.release) ||
        new Set(external.sources.map(source => source.sourceId)).size !== external.sources.length) {
      fail(label + " has incomplete or unsafe external train-only provenance.");
    }
    const sourceIds = external.sources.map(source => source.sourceId).sort();
    if (sourceIds.some((sourceId,index) => sourceId !== [...policy.externalSourcesUsed].sort()[index]) ||
        external.sources.reduce((sum,source) => sum + source.documents,0) !== external.documents) {
      fail(label + " external source receipts do not reconcile.");
    }
    // Admission is not proof of optimizer use: reconcile every admitted source
    // against both independent optimizers before accepting an external run.
    const consumption = report.optimizerConsumption;
    for (const modelName of ["mlp","transformer"]) {
      const modelReceipt = consumption?.[modelName];
      const bySource = modelReceipt?.samplesBySource;
      const byLanguageAndSource = modelReceipt?.samplesByLanguageAndSource;
      if (!obj(modelReceipt) || !Number.isSafeInteger(modelReceipt.samples) ||
          modelReceipt.samples < 1 || !obj(bySource) || !obj(byLanguageAndSource)) {
        fail(label + " has no " + modelName.toUpperCase() + " source-consumption receipt by source and language.");
      }
      const ownedSourceIds = Object.keys(bySource).filter(sourceId => sourceId.startsWith("AREA2-DATA"));
      if (ownedSourceIds.length === 0) {
        fail(label + " " + modelName.toUpperCase() + " receipt omits project-owned DATA-30 training sources.");
      }
      const allowedConsumedSources = new Set([...ownedSourceIds, ...external.sources.map(source => source.sourceId)]);
      const unexpectedConsumedSources = Object.keys(bySource).filter(sourceId => !allowedConsumedSources.has(sourceId));
      if (unexpectedConsumedSources.length > 0) {
        fail(label + " " + modelName.toUpperCase() +
          " consumed samples from undeclared or unapproved sources: " + unexpectedConsumedSources.join(", ") + ".");
      }
      const consumedTotal = Object.values(bySource).reduce((sum,count) => {
        if (!Number.isSafeInteger(count) || count < 1 || !Number.isSafeInteger(sum + count)) {
          fail(label + " has invalid or unsafe " + modelName.toUpperCase() + " source sample totals.");
        }
        return sum + count;
      },0);
      if (consumedTotal !== modelReceipt.samples) {
        fail(label + " " + modelName.toUpperCase() +
          " source-consumption receipt totals do not equal optimizer samples.");
      }
      const languageSourceTotals = new Map();
      for (const [pair,count] of Object.entries(byLanguageAndSource)) {
        const separator = pair.lastIndexOf("|");
        if (separator < 1 || separator === pair.length - 1 ||
            !Number.isSafeInteger(count) || count < 1) {
          fail(label + " has an invalid " + modelName.toUpperCase() + " language-source receipt.");
        }
        const sourceId = pair.slice(separator + 1);
        if (!allowedConsumedSources.has(sourceId)) {
          fail(label + " " + modelName.toUpperCase() +
            " language-source receipt contains an undeclared source: " + sourceId + ".");
        }
        languageSourceTotals.set(sourceId, (languageSourceTotals.get(sourceId) ?? 0) + count);
      }
      if (Object.values(byLanguageAndSource).reduce((sum,count) =>
        Number.isSafeInteger(count) && count > 0 && Number.isSafeInteger(sum + count) ? sum + count : NaN,0) !== modelReceipt.samples ||
          languageSourceTotals.size !== Object.keys(bySource).length ||
          Object.entries(bySource).some(([sourceId,count]) => languageSourceTotals.get(sourceId) !== count)) {
        fail(label + " " + modelName.toUpperCase() +
          " language-source receipt does not reconcile with source totals or optimizer samples.");
      }
      if (external.sources.some(source => !Number.isSafeInteger(bySource[source.sourceId]) ||
          bySource[source.sourceId] < 1 || ![...languageSourceTotals.keys()].includes(source.sourceId))) {
        fail(label + " external sources were admitted but not demonstrably consumed by " +
          modelName.toUpperCase() + ".");
      }
    }
  }
  const trainingProfile = validateTrainingProfile(report.trainingProfile,label);
  const identity = report.evaluationIdentity;
  if (!obj(identity) || !/^[a-f0-9]{64}$/u.test(identity.testSplitFingerprint ?? "") ||
      identity.method !== "sha256 of sorted held-out document IDs, exact locale tags and normalized text hashes" ||
      !Number.isSafeInteger(identity.testDocuments) || identity.testDocuments < 97) {
    fail(label + " has no verifiable held-out split fingerprint.");
  }
  const model = report.models?.subwordTransformer;
  if (!obj(model) || typeof model.architecture !== "string" || !model.architecture) {
    fail(label + " has no supported Transformer architecture.");
  }
  const transformer = validateMetricGroups(model, label + " Transformer");
  let mlp = null;
  let mlpArchitecture = null;
  if (report.heldOutEvaluation !== undefined) {
    const nativeEvaluation = report.heldOutEvaluation;
    const mlpModel = report.models?.subwordMlp;
    if (!obj(nativeEvaluation) ||
        nativeEvaluation.source !== "project-owned-test-split-only" ||
        nativeEvaluation.externalExamplesUsed !== 0) {
      fail(label + " native MLP evaluation must use the project-owned test split only.");
    }
    if (!obj(mlpModel) || typeof mlpModel.architecture !== "string" || !mlpModel.architecture) {
      fail(label + " native MLP model architecture is missing.");
    }
    mlpArchitecture = mlpModel.architecture;
    mlp = validateMetricGroups({
      test: nativeEvaluation.mlp,
      testByLanguage: nativeEvaluation.mlpByLanguage,
      testByVariant: nativeEvaluation.mlpByVariant
    }, label + " MLP");
  }
  return { identity, model, languages: transformer.languages, variants: transformer.variants,
    transformer, mlp, mlpArchitecture, report, trainingProfile,
    optimizerConsumption: report.optimizerConsumption ?? null,
    externalSources: report.externalTrainingData?.sources ?? [] };
}
export function compareData30NeuralRuns(baseline,candidate) {
  const a = validateReport(baseline,"baseline");
  const b = validateReport(candidate,"candidate");
  if (a.identity.testSplitFingerprint !== b.identity.testSplitFingerprint ||
      a.identity.testDocuments !== b.identity.testDocuments) {
    fail("held-out test split differs; paired comparison is not valid.");
  }
  if (Boolean(a.mlp) !== Boolean(b.mlp)) {
    fail("MLP held-out metrics must be present in both reports or neither.");
  }
  if (a.mlp && (!a.trainingProfile || !b.trainingProfile)) {
    fail("both native BPE runs must include an effective training-profile fingerprint before they can be compared.");
  }
  if (Boolean(a.trainingProfile) !== Boolean(b.trainingProfile)) {
    fail("both runs must include an effective native training-profile fingerprint.");
  }
  if (a.trainingProfile &&
      a.trainingProfile.profileFingerprint !== b.trainingProfile.profileFingerprint) {
    fail("native training profiles differ; sample budgets, epochs, rates or architecture settings are not paired.");
  }
  if (a.model.architecture !== b.model.architecture) fail("Transformer architectures differ.");
  if (a.mlp && a.mlpArchitecture !== b.mlpArchitecture) fail("MLP architectures differ.");
  if (a.languages.some((key,index)=>key!==b.languages[index])) fail("language evaluation keys differ.");
  if (a.variants.some((key,index)=>key!==b.variants[index])) fail("exact variant evaluation keys differ.");
  const delta = (before,after) => Number((after-before).toFixed(8));
  const mean = values => Number((values.reduce((sum,value)=>sum+value,0)/values.length).toFixed(8));
  const improved = values => values.filter(value=>value<0).length;
  const regressed = values => values.filter(value=>value>0).length;
  const worstRegressions = rows => Object.entries(rows)
    .filter(([,row])=>row.deltaBitsPerByte>0)
    .sort((left,right)=>right[1].deltaBitsPerByte-left[1].deltaBitsPerByte || left[0].localeCompare(right[0]))
    .map(([tag,row])=>({tag,deltaBitsPerByte:row.deltaBitsPerByte}));
  const compareMetricModel = (baselineModel,candidateModel,keys,label) => {
    const byLanguage = Object.fromEntries(keys.languages.map(key => [key, {
      baselineBitsPerByte:baselineModel.model.testByLanguage[key].bitsPerByte,
      candidateBitsPerByte:candidateModel.model.testByLanguage[key].bitsPerByte,
      deltaBitsPerByte:delta(baselineModel.model.testByLanguage[key].bitsPerByte,
        candidateModel.model.testByLanguage[key].bitsPerByte)
    }]));
    const byVariant = Object.fromEntries(keys.variants.map(key => [key, {
      baselineBitsPerByte:baselineModel.model.testByVariant[key].bitsPerByte,
      candidateBitsPerByte:candidateModel.model.testByVariant[key].bitsPerByte,
      deltaBitsPerByte:delta(baselineModel.model.testByVariant[key].bitsPerByte,
        candidateModel.model.testByVariant[key].bitsPerByte)
    }]));
    const languageValues = Object.values(byLanguage).map(row=>row.deltaBitsPerByte);
    const variantValues = Object.values(byVariant).map(row=>row.deltaBitsPerByte);
    const overallDelta = delta(baselineModel.model.test.bitsPerByte,candidateModel.model.test.bitsPerByte);
    return {
      overall:{
        baselineBitsPerByte:baselineModel.model.test.bitsPerByte,
        candidateBitsPerByte:candidateModel.model.test.bitsPerByte,
        deltaBitsPerByte:overallDelta,
        direction:overallDelta<0?"improved":overallDelta>0?"regressed":"unchanged",
        baselinePerplexity:baselineModel.model.test.perplexity,
        candidatePerplexity:candidateModel.model.test.perplexity,
        deltaPerplexity:delta(baselineModel.model.test.perplexity,candidateModel.model.test.perplexity)
      },
      byLanguage:{count:30,meanDeltaBitsPerByte:mean(languageValues),improved:improved(languageValues),
        regressed:regressed(languageValues),worstRegressions:worstRegressions(byLanguage),rows:byLanguage},
      byVariant:{count:97,meanDeltaBitsPerByte:mean(variantValues),improved:improved(variantValues),
        regressed:regressed(variantValues),worstRegressions:worstRegressions(byVariant),rows:byVariant}
    };
  };
  const transformerComparison = compareMetricModel(a.transformer,b.transformer,
    {languages:a.languages,variants:a.variants},"Transformer");
  const mlpComparison = a.mlp
    ? compareMetricModel(a.mlp,b.mlp,{languages:a.languages,variants:a.variants},"MLP")
    : null;
  const byModel = {
    transformer: transformerComparison,
    ...(mlpComparison ? { mlp: mlpComparison } : {})
  };
  // Preserve the original Transformer top-level fields for existing consumers.
  const { overall, byLanguage, byVariant } = transformerComparison;
  const overallDelta = overall.deltaBitsPerByte;
  const candidateReport = b.report;
  const externalIds = candidateReport.trainingPolicy?.externalSourcesUsed ?? [];
  const externalSampleShareByModel = Object.fromEntries(["mlp","transformer"].map(modelName => {
    const receipt = candidateReport.optimizerConsumption?.[modelName];
    const total = receipt?.samples ?? 0;
    const bySource = receipt?.samplesBySource ?? {};
    return [modelName,Object.fromEntries(externalIds.map(sourceId => [
      sourceId,total > 0 ? Number((bySource[sourceId] / total).toFixed(6)) : 0
    ]))];
  }));
  const externalSampleShareByLanguageAndModel = Object.fromEntries(["mlp","transformer"].map(modelName => {
    const byLanguageAndSource = candidateReport.optimizerConsumption?.[modelName]?.samplesByLanguageAndSource ?? {};
    const languages = new Map();
    for (const [pair,count] of Object.entries(byLanguageAndSource)) {
      const separator = pair.lastIndexOf("|");
      const language = pair.slice(0,separator), sourceId = pair.slice(separator + 1);
      const row = languages.get(language) ?? { total: 0, external: {} };
      row.total += count;
      if (externalIds.includes(sourceId)) row.external[sourceId] = (row.external[sourceId] ?? 0) + count;
      languages.set(language,row);
    }
    return [modelName,Object.fromEntries([...languages].sort((a,b)=>a[0].localeCompare(b[0])).map(([language,row]) => [
      language,Object.fromEntries(externalIds.map(sourceId => [
        sourceId,row.total > 0 ? Number(((row.external[sourceId] ?? 0) / row.total).toFixed(6)) : 0
      ]))
    ]))];
  }));
  return {
    schemaVersion:"data30-neural-run-comparison/1.0.0",
    status:"paired-held-out-comparison",
    sameHeldOutDocuments:true,
    testSplitFingerprint:a.identity.testSplitFingerprint,
    testDocuments:a.identity.testDocuments,
    architecture:a.model.architecture,
    byModel,
    trainingComparison:{baselineStatus:a.report.status,candidateStatus:b.report.status,
      baselineTrainingProfileFingerprint:a.trainingProfile?.profileFingerprint ?? null,
      candidateTrainingProfileFingerprint:b.trainingProfile?.profileFingerprint ?? null,
      sameTrainingProfile:a.trainingProfile ? true : null,
      candidateExternalTrainingDocuments:candidateReport.externalTrainingData?.documents??0,
      candidateExternalSources:candidateReport.trainingPolicy?.externalSourcesUsed??[],
      candidateExternalSamplesConsumed:{
        mlp:candidateReport.optimizerConsumption?.mlp?.samplesBySource??{},
        transformer:candidateReport.optimizerConsumption?.transformer?.samplesBySource??{}
      },
      candidateExternalSampleShareByModel:externalSampleShareByModel,
      candidateExternalSampleShareByLanguageAndModel:externalSampleShareByLanguageAndModel},
    overall,
    byLanguage,
    byVariant,
    interpretation:mlpComparison
      ? "Lower bits-per-byte is better. Both native MLP and Transformer are paired on the same owned held-out documents across 30 languages and 97 variants. These language-model metrics do not establish comprehension, fluency, native-speaker quality or production readiness."
      : "Lower bits-per-byte is better. This paired Transformer language-model metric does not establish comprehension, fluency, native-speaker quality or production readiness."
  };
}
async function main() {
  const [baselinePath,candidatePath] = process.argv.slice(2);
  if (!baselinePath || !candidatePath) fail("usage: node scripts/compare-data30-neural-runs.mjs BASELINE_REPORT CANDIDATE_REPORT");
  const [baseline,candidate] = await Promise.all([
    readFile(resolve(baselinePath),"utf8").then(JSON.parse),
    readFile(resolve(candidatePath),"utf8").then(JSON.parse)
  ]);
  process.stdout.write(JSON.stringify(compareData30NeuralRuns(baseline,candidate),null,2)+"\n");
}
if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) await main();
