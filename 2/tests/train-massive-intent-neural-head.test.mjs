import test from "node:test";
import assert from "node:assert/strict";
import { chmodSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { applySampleWeightToSoftmaxGradient, correctClassWeightedProbabilities, deriveClassWeights, deriveLocaleSampleWeights, extractCharacterFeatures, trainMassiveIntentHead, validateSlotPresenceTrainingReceipt } from "../scripts/train-massive-intent-neural-head.mjs";
import { createNeuralTrainingCheckpointStore } from "../scripts/neural-training-checkpoint-store.mjs";
import { LOCALE_TO_TARGET } from "../scripts/acquire-massive-1.1-auxiliary.mjs";
import { chooseSlotThresholdFromCounts, deriveSlotPresenceLocaleWeights, deriveSlotPresenceWeights, summarizeSlotPresenceCounts } from "../scripts/train-massive-slot-presence-neural-head.mjs";

test("character feature extraction is deterministic, bounded and Unicode-aware", () => {
  const a = extractCharacterFeatures("¿Dónde está la estación?", { vocabSize: 1024, maxFeatures: 12 });
  const b = extractCharacterFeatures("¿Dónde está la estación?", { vocabSize: 1024, maxFeatures: 12 });
  assert.deepEqual(a, b);
  assert.ok(a.length > 0 && a.length <= 12);
  assert.ok(a.every(id => Number.isInteger(id) && id >= 0 && id < 1024));
  const zh = extractCharacterFeatures("你好世界", { vocabSize: 1024, maxFeatures: 12 });
  assert.ok(zh.length > 0);
  const suffixA = extractCharacterFeatures("same opening text with a final apple", { vocabSize: 1024, maxFeatures: 24 });
  const suffixB = extractCharacterFeatures("same opening text with a final banana", { vocabSize: 1024, maxFeatures: 24 });
  assert.notDeepEqual(suffixA, suffixB, "features must represent the entire utterance, not only its prefix");
});

test("character feature extraction rejects empty input and invalid limits", () => {
  assert.throws(() => extractCharacterFeatures(""), /texto vacío/u);
  assert.throws(() => extractCharacterFeatures("hello", { vocabSize: 1 }), /parámetros/u);
});

test("class balancing is deterministic, bounded and increases minority contribution", () => {
  const weights = deriveClassWeights([1000, 100, 10]);
  assert.equal(weights.length, 3);
  assert.ok(weights.every(value => Number.isFinite(value) && value > 0 && value <= 4));
  assert.ok(weights[2] > weights[1] && weights[1] > weights[0]);
  assert.ok(Math.abs(weights.reduce((sum, value) => sum + value, 0) / weights.length - 1) < 1e-12);
  assert.deepEqual(weights, deriveClassWeights([1000, 100, 10]));
});

test("class balancing rejects missing or invalid class support", () => {
  assert.throws(() => deriveClassWeights([10, 0]), /conteos positivos/u);
  assert.throws(() => deriveClassWeights([10, -1]), /conteos positivos/u);
  assert.throws(() => deriveClassWeights([10, 2], 2), /balance inválidos/u);
});

test("class weights scale every softmax gradient component, including the target", () => {
  const probabilities = new Float32Array([0.2, 0.3, 0.5]);
  const gradient = applySampleWeightToSoftmaxGradient(probabilities, 2, 2);
  assert.equal(gradient, probabilities);
  assert.ok(Math.abs(gradient[0] - 0.4) < 1e-6);
  assert.ok(Math.abs(gradient[1] - 0.6) < 1e-6);
  assert.ok(Math.abs(gradient[2] + 1) < 1e-6);
});

test("weighted softmax gradient rejects invalid targets and weights", () => {
  assert.throws(() => applySampleWeightToSoftmaxGradient(new Float32Array([0.4, 0.6]), 2, 1), /gradiente softmax/u);
  assert.throws(() => applySampleWeightToSoftmaxGradient(new Float32Array([0.4, 0.6]), 0, 0), /gradiente softmax/u);
});

test("corrects weighted posteriors using class weights without touching the held-out test", () => {
  const labels = ["class-a", "class-b"];
  const weighted = new Float32Array([0.5, 0.5]);
  const corrected = correctClassWeightedProbabilities(
    labels, weighted, { "class-a": 0.5, "class-b": 2 }, 1
  );
  assert.ok(Math.abs(corrected[0] - 0.8) < 1e-12);
  assert.ok(Math.abs(corrected[1] - 0.2) < 1e-12);
  const unchanged = correctClassWeightedProbabilities(
    labels, weighted, { "class-a": 0.5, "class-b": 2 }, 0
  );
  assert.ok(Math.abs(unchanged[0] - 0.5) < 1e-12);
  assert.ok(Math.abs(unchanged[1] - 0.5) < 1e-12);
});

test("posterior correction rejects invalid class weights and exponents", () => {
  assert.throws(() => correctClassWeightedProbabilities(
    ["class-a", "class-b"], new Float32Array([0.5, 0.5]), { "class-a": 0, "class-b": 1 }, 1
  ), /peso o probabilidad/u);
  assert.throws(() => correctClassWeightedProbabilities(
    ["class-a", "class-b"], new Float32Array([0.5, 0.5]), { "class-a": 1, "class-b": 1 }, 2
  ), /parámetros de corrección/u);
});


test("locale balancing gives greater contribution to underrepresented locales", () => {
  const weights = deriveLocaleSampleWeights([1000, 100, 10]);
  assert.equal(weights.length, 3);
  assert.ok(weights.every(value => Number.isFinite(value) && value > 0 && value <= 4));
  assert.ok(weights[2] > weights[1] && weights[1] > weights[0]);
  assert.ok(Math.abs(weights.reduce((sum, value) => sum + value, 0) / weights.length - 1) < 1e-12);
  assert.deepEqual(weights, deriveLocaleSampleWeights([1000, 100, 10]));
});

test("locale balancing rejects missing and zero locale support", () => {
  assert.throws(() => deriveLocaleSampleWeights([]), /conteos por locale/u);
  assert.throws(() => deriveLocaleSampleWeights([20, 0]), /conteos por locale/u);
});


test("slot-presence weighting compensates sparse positive labels with a hard cap", () => {
  const weights = deriveSlotPresenceWeights([1000, 100, 10], 1110);
  assert.equal(weights.length, 3);
  assert.ok(weights.every(value => Number.isFinite(value) && value >= 1 && value <= 256));
  assert.ok(weights[2] > weights[1] && weights[1] > weights[0]);
  assert.equal(weights[0], 1);
  assert.ok(Math.abs(weights[1] - 10.1) < 1e-12);
  assert.equal(weights[2], 110);
  assert.equal(deriveSlotPresenceWeights([10, 1], 1000, 64)[0], 64);
  assert.throws(() => deriveSlotPresenceWeights([20, 0], 20), /soportes positivos/u);
  assert.throws(() => deriveSlotPresenceWeights([21], 20), /soportes positivos/u);
});

test("slot-presence locale weights retain normalized square-root balancing", () => {
  const weights = deriveSlotPresenceLocaleWeights([1000, 100, 10]);
  assert.equal(weights.length, 3);
  assert.ok(weights.every(value => Number.isFinite(value) && value > 0 && value <= 4));
  assert.ok(weights[2] > weights[1] && weights[1] > weights[0]);
  assert.deepEqual(deriveSlotPresenceLocaleWeights([10, 10, 10]), [1, 1, 1]);
  assert.throws(() => deriveSlotPresenceLocaleWeights([20, 0]), /conteos de locale/u);
});

test("slot-presence evaluator reports exact per-slot and micro/macro metrics", () => {
  const metrics = summarizeSlotPresenceCounts(
    ["city", "artist"], [3, 2], [1, 0], [1, 2]
  );
  assert.equal(metrics.slotTypeCount, 2);
  assert.equal(metrics.activeSlotTypes, 2);
  assert.equal(metrics.truePositiveCount, 5);
  assert.equal(metrics.predictedPositiveCount, 6);
  assert.equal(metrics.actualPositiveCount, 8);
  assert.ok(Math.abs(metrics.microPrecision - 5 / 6) < 1e-12);
  assert.ok(Math.abs(metrics.microRecall - 5 / 8) < 1e-12);
  assert.ok(Math.abs(metrics.microF1 - 5 / 7) < 1e-12);
  assert.ok(Math.abs(metrics.macroF1 - (0.75 + 2 / 3) / 2) < 1e-12);
  assert.throws(() => summarizeSlotPresenceCounts(["city"], [1, 2], [0], [0]), /incompatibles/u);
});


test("per-slot threshold calibration selects the strongest validation F1 with deterministic ties", () => {
  const selected = chooseSlotThresholdFromCounts(
    [0.1, 0.3, 0.5, 0.7],
    [8, 7, 6, 4],
    [4, 2, 1, 0],
    [2, 3, 4, 6]
  );
  assert.equal(selected.threshold, 0.3);
  assert.equal(selected.truePositive, 7);
  assert.equal(selected.falsePositive, 2);
  assert.equal(selected.falseNegative, 3);
  assert.ok(selected.f1 > 0.7);
  const tied = chooseSlotThresholdFromCounts(
    [0.2, 0.8], [1, 1], [0, 0], [1, 1]
  );
  assert.equal(tied.threshold, 0.8);
  assert.throws(() => chooseSlotThresholdFromCounts([0.1], [1, 2], [0], [0]), /candidatos o conteos/u);
});


function validSlotReceiptFixture() {
  const locales = Object.keys(LOCALE_TO_TARGET);
  const bases = [...new Set(locales.map(locale => LOCALE_TO_TARGET[locale][0]))].sort();
  const labels = ["city", "artist"];
  const groupedMetrics = keys => Object.fromEntries(keys.map(key => [key, {
    examples: 1, macroF1: 0.5, microF1: 0.5, microPrecision: 0.5,
    microRecall: 0.5, truePositiveCount: 1, predictedPositiveCount: 2,
    actualPositiveCount: 2, exactSetAccuracy: 0.5
  }]));
  const report = {
    status: "trained-from-real-public-supervised-data",
    task: "multi-label-slot-type-presence-classification",
    testSetUsedForOptimization: false, storesUtteranceText: false, storesWorkerIdentifiers: false,
    sourceArchiveSha256: "a".repeat(64), slotTypeCount: labels.length,
    sourceSplitCounts: {train:29, validation:29, test:29},
    trainingExamples: 29, trainingPositiveSlotLabels: 29, trainingEpochs: 3, bestEpoch: 2,
    validation: {
      examples: 29, macroF1: 0.5, microF1: 0.5, microPrecision: 0.5, microRecall: 0.5,
      truePositiveCount: 2, predictedPositiveCount: 3, actualPositiveCount: 3,
      byLocale: groupedMetrics(locales), byBaseLanguage: groupedMetrics(bases)
    },
    test: {
      examples: 29, macroF1: 0.5, microF1: 0.5, microPrecision: 0.5, microRecall: 0.5,
      truePositiveCount: 2, predictedPositiveCount: 3, actualPositiveCount: 3,
      byLocale: groupedMetrics(locales), byBaseLanguage: groupedMetrics(bases)
    },
    thresholdCalibration: {
      candidateThresholds: [0.1, 0.5],
      validationMacroF1: 0.5,
      bySlot: labels.map(slot => ({slot, support: 1, threshold: 0.5}))
    },
    decisionThresholdsBySlot: {city:0.5, artist:0.5}
  };
  const model = {
    sourceArchiveSha256: report.sourceArchiveSha256,
    slotLabels: labels, locales,
    decisionThresholdsBySlot: {city:0.5, artist:0.5},
    parameters: {slotCount: labels.length}
  };
  return {report, model, splits:{train:29, validation:29, test:29}};
}

test("slot receipt requires per-slot validation calibration and full independent locale metrics", async () => {
  const {report, model, splits} = await validSlotReceiptFixture();
  assert.equal(validateSlotPresenceTrainingReceipt(report, model, splits), true);
  const missingVariant = structuredClone(report);
  delete missingVariant.test.byLocale["en-US"];
  assert.throws(() => validateSlotPresenceTrainingReceipt(missingVariant, model, splits), /byLocale does not cover/u);
  const alteredThreshold = structuredClone(model);
  alteredThreshold.decisionThresholdsBySlot.city = 0.2;
  assert.throws(() => validateSlotPresenceTrainingReceipt(report, alteredThreshold, splits), /threshold mismatch/u);
  const missingThreshold = structuredClone(model);
  delete missingThreshold.decisionThresholdsBySlot.city;
  assert.throws(() => validateSlotPresenceTrainingReceipt(report, missingThreshold, splits), /threshold mismatch/u);
  const wrongSplit = structuredClone(report);
  wrongSplit.sourceSplitCounts.test += 1;
  assert.throws(() => validateSlotPresenceTrainingReceipt(wrongSplit, model, splits), /source partitions/u);
  const leakedTest = structuredClone(report);
  leakedTest.testSetUsedForOptimization = true;
  assert.throws(() => validateSlotPresenceTrainingReceipt(leakedTest, model, splits), /held-out-test boundary/u);
});



function createMassiveTrainingFixture(root, { alterText = false } = {}) {
  const sourceArchiveSha256 = "b".repeat(64);
  writeFileSync(join(root, "massive-1.1-acquisition-report.json"),
    JSON.stringify({ sourceArchiveSha256, license: "CC-BY-4.0" }) + "\n");
  const rows = [];
  const locales = Object.keys(LOCALE_TO_TARGET);
  for (const [index, locale] of locales.entries()) {
    const intents = index % 2 === 0 ? ["GetWeather", "GetWeather", "GetWeather"] :
      ["PlayMusic", "PlayMusic", "PlayMusic"];
    const slotName = index % 2 === 0 ? "city" : "artist";
    for (const [splitIndex, split] of ["train", "validation", "test"].entries()) {
      let utterance = index % 2 === 0
        ? "Please find the weather forecast for this city."
        : "Please play a favourite artist from the music library.";
      if (alterText && index === 0 && split === "train") utterance += " updated corpus marker";
      rows.push({
        datasetId: "amazon-massive",
        license: "CC-BY-4.0",
        utterance: utterance + " Locale sample " + locale + " split " + splitIndex,
        intent: intents[splitIndex],
        split,
        locale,
        languageTag: LOCALE_TO_TARGET[locale][0],
        slots: [{ slot: slotName, method: "manual" }]
      });
    }
  }
  const inputPath = join(root, "prepared-intent-slot-training.jsonl");
  writeFileSync(inputPath, rows.map(row => JSON.stringify(row)).join("\n") + "\n");
  return { inputPath, sourceArchiveSha256 };
}

function privateTempDirectory(t) {
  const root = mkdtempSync(join(tmpdir(), "data30-massive-resume-"));
  chmodSync(root, 0o700);
  t.after(() => rmSync(root, { recursive: true, force: true }));
  return root;
}

test("MASSIVE intent and slot-presence heads resume deterministically from private epoch checkpoints", async t => {
  const root = privateTempDirectory(t);
  const checkpointStore = createNeuralTrainingCheckpointStore(join(root, "shared-checkpoints"));
  const firstRoot = join(root, "first");
  const resumedRoot = join(root, "resumed");
  const controlRoot = join(root, "control");
  const invalidRoot = join(root, "invalid");
  for (const path of [firstRoot, resumedRoot, controlRoot, invalidRoot]) {
    mkdirSync(path, { recursive: true, mode: 0o700 });
  }
  const first = createMassiveTrainingFixture(firstRoot);
  const resumed = createMassiveTrainingFixture(resumedRoot);
  const control = createMassiveTrainingFixture(controlRoot);
  const invalid = createMassiveTrainingFixture(invalidRoot, { alterText: true });

  const firstRun = await trainMassiveIntentHead({
    inputPath: first.inputPath, outputRoot: firstRoot, checkpointStore,
    learningRate: 0.02, epochs: 1, seed: 30082026
  });
  assert.equal(firstRun.report.trainingCheckpoint.resumedFromEpoch, 0);
  assert.equal(firstRun.report.trainingCheckpoint.completedEpochs, 1);
  assert.equal(firstRun.report.slotTypePresence.trainingCheckpoint.resumedFromEpoch, 0);
  assert.equal(firstRun.report.slotTypePresence.trainingCheckpoint.completedEpochs, 1);

  const resumedRun = await trainMassiveIntentHead({
    inputPath: resumed.inputPath, outputRoot: resumedRoot, checkpointStore,
    learningRate: 0.02, epochs: 2, seed: 30082026
  });
  const controlStore = createNeuralTrainingCheckpointStore(join(root, "control-checkpoints"));
  const controlRun = await trainMassiveIntentHead({
    inputPath: control.inputPath, outputRoot: controlRoot, checkpointStore: controlStore,
    learningRate: 0.02, epochs: 2, seed: 30082026
  });

  assert.equal(resumedRun.report.trainingCheckpoint.resumedFromEpoch, 1);
  assert.equal(resumedRun.report.trainingCheckpoint.completedEpochs, 2);
  assert.equal(resumedRun.report.slotTypePresence.trainingCheckpoint.resumedFromEpoch, 1);
  assert.equal(resumedRun.report.slotTypePresence.trainingCheckpoint.completedEpochs, 2);
  assert.deepEqual(resumedRun.report.trainingAllocationOptimization, {
    reusedFeatureBuffer: true,
    reusedForwardBuffers: true,
    reusedGradientBuffers: true,
    reusedForwardResultObject: true,
    perExampleFeatureArrayAllocationsAvoided: true,
    perExampleForwardTypedArrayAllocationsAvoided: true,
    perExampleGradientArrayAllocationsAvoided: true
  });
  assert.deepEqual(resumedRun.report.slotTypePresence.trainingAllocationOptimization, {
    reusedFeatureBuffer: true,
    reusedForwardBuffers: true,
    reusedForwardResultObject: true,
    perExampleFeatureArrayAllocationsAvoided: true,
    perExampleForwardTypedArrayAllocationsAvoided: true
  });

  const resumedModel = JSON.parse(readFileSync(resumedRun.modelPath, "utf8"));
  const controlModel = JSON.parse(readFileSync(controlRun.modelPath, "utf8"));
  assert.deepEqual(resumedModel.parameters, controlModel.parameters,
    "intent weights must match uninterrupted two-epoch training");
  assert.deepEqual(resumedModel.slotTypePresence.parameters, controlModel.slotTypePresence.parameters,
    "slot-presence weights must match uninterrupted two-epoch training");
  assert.deepEqual(resumedRun.report.validationHistory, controlRun.report.validationHistory);
  assert.deepEqual(resumedRun.report.slotTypePresence.trainingLossByEpoch,
    controlRun.report.slotTypePresence.trainingLossByEpoch);

  await assert.rejects(() => trainMassiveIntentHead({
    inputPath: invalid.inputPath, outputRoot: invalidRoot, checkpointStore,
    learningRate: 0.02, epochs: 2, seed: 30082026
  }), /incompatible con el conjunto/u);
});
