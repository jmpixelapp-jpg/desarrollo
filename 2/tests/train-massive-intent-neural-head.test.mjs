import test from "node:test";
import assert from "node:assert/strict";
import { applySampleWeightToSoftmaxGradient, correctClassWeightedProbabilities, deriveClassWeights, deriveLocaleSampleWeights, extractCharacterFeatures, summarizeMacroLocaleF1, validateSlotPresenceTrainingReceipt } from "../scripts/train-massive-intent-neural-head.mjs";
import { LOCALE_TO_TARGET } from "../scripts/acquire-massive-1.1-auxiliary.mjs";
import { chooseSlotThresholdByBaseLanguage, chooseSlotThresholdFromCounts, deriveSlotPresenceLocaleWeights, deriveSlotPresenceWeights, evaluateSlotThresholdValidationGuard, selectSlotThresholdMap, summarizeSlotPresenceCounts } from "../scripts/train-massive-slot-presence-neural-head.mjs";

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
      selectionStrategy: "equal-weight-macro-f1-over-base-languages-with-pooled-validation-guard",
      minPositiveSupportPerBaseLanguage: 5,
      minBaseLanguages: 4,
      validationGuard: {
        accepted: false,
        strategy: "validation-base-language-macro-with-global-non-regression-gate",
        candidate: {macroBaseLanguageF1:0.5,macroLocaleF1:0.5,macroF1:0.5,microF1:0.5,exactSetAccuracy:0.5},
        pooledBaseline: {macroBaseLanguageF1:0.5,macroLocaleF1:0.5,macroF1:0.5,microF1:0.5,exactSetAccuracy:0.5},
        deltas: {macroBaseLanguageF1:0,macroLocaleF1:0,macroF1:0,microF1:0,exactSetAccuracy:0},
        tolerances: {globalMacroF1:0.00025,microF1:0.00025,localeMacroF1:0.0005,exactSetAccuracy:0.0005},
        reasons:["base-language-macro-did-not-improve"]
      },
      proposedThresholdsBySlot: {city:0.4, artist:0.6},
      globalMacroF1Tolerance: 0.00025,
      microF1Tolerance: 0.00025,
      localeMacroF1Tolerance: 0.0005,
      exactSetAccuracyTolerance: 0.0005,
      validationMacroF1: 0.5,
      baselineThresholdsBySlot: {city:0.5, artist:0.5},
      bySlot: labels.map(slot => ({
        slot, support: 1, threshold: 0.5, proposedThreshold: 0.5,
        eligibleBaseLanguageCount: 0,
        proposalSelectionMethod: "pooled-f1-fallback-insufficient-language-support",
        selectionMethod: "pooled-f1-fallback-insufficient-language-support"
      }))
    },
    decisionThresholdsBySlot: {city:0.5, artist:0.5},
    pooledThresholdBaseline: {
      validation: {examples: 29}, test: {examples: 29}
    }
  };
  const model = {
    sourceArchiveSha256: report.sourceArchiveSha256,
    slotLabels: labels, locales,
    decisionThresholdsBySlot: {city:0.5, artist:0.5},
    decisionThresholdSelection: {
      strategy: "equal-weight-macro-f1-over-base-languages-with-pooled-validation-guard",
      minPositiveSupportPerBaseLanguage: 5, minBaseLanguages: 4,
      globalMacroF1Tolerance: 0.00025, microF1Tolerance: 0.00025,
      localeMacroF1Tolerance: 0.0005, exactSetAccuracyTolerance: 0.0005
    },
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



test("macro-F1 de selección da el mismo peso a cada locale aunque los tamaños difieran", () => {
  const result = summarizeMacroLocaleF1({
    "en-US": { examples: 9000, macroF1: 0.9 },
    "ta-IN": { examples: 90, macroF1: 0.1 }
  });
  assert.equal(result.evaluatedLocales, 2);
  assert.ok(Math.abs(result.macroF1 - 0.5) < 1e-12);
});

test("macro-F1 por locale excluye splits vacíos y rechaza métricas inválidas", () => {
  const result = summarizeMacroLocaleF1({
    "en-US": { examples: 30, macroF1: 0.6 },
    "ta-IN": { examples: 0, macroF1: null }
  });
  assert.deepEqual(result, { macroF1: 0.6, evaluatedLocales: 1 });
  assert.throws(() => summarizeMacroLocaleF1({}), /no hay locales/u);
  assert.throws(() => summarizeMacroLocaleF1({
    "ta-IN": { examples: 10, macroF1: 1.2 }
  }), /macro-F1 por locale inválido/u);
  assert.throws(() => summarizeMacroLocaleF1({
    "ta-IN": { examples: 0, macroF1: null }
  }), /ningún locale/u);
});


test("macro por idioma elige umbral útil para idiomas minoritarios frente a F1 agregado", () => {
  const selected = chooseSlotThresholdByBaseLanguage([0.1, 0.5], {
    en: [
      {tp:90, fp:90, fn:10},
      {tp:80, fp:10, fn:20}
    ],
    ta: [
      {tp:9, fp:9, fn:1},
      {tp:1, fp:0, fn:9}
    ],
    hi: [
      {tp:9, fp:9, fn:1},
      {tp:1, fp:0, fn:9}
    ],
    bn: [
      {tp:9, fp:9, fn:1},
      {tp:1, fp:0, fn:9}
    ]
  });
  assert.equal(selected.selected, true);
  assert.equal(selected.eligibleBaseLanguageCount, 4);
  assert.equal(selected.candidate.threshold, 0.1);
  assert.ok(selected.candidate.macroBaseLanguageF1 > 0.6);
  const pooled = chooseSlotThresholdFromCounts(
    [0.1, 0.5], [117,83], [117,10], [13,47]
  );
  assert.equal(pooled.threshold, 0.5,
    "el control agregado favorece la clase de mayor soporte; la macro por idioma equilibra el objetivo");
});

test("macro por idioma conserva fallback agregado cuando faltan idiomas con soporte", () => {
  const selected = chooseSlotThresholdByBaseLanguage([0.1, 0.5], {
    en: [{tp:9,fp:2,fn:1},{tp:8,fp:1,fn:2}],
    ta: [{tp:2,fp:1,fn:1},{tp:1,fp:0,fn:2}],
    hi: [{tp:1,fp:0,fn:1},{tp:1,fp:0,fn:1}]
  });
  assert.equal(selected.selected, false);
  assert.equal(selected.eligibleBaseLanguageCount, 1);
  assert.equal(selected.candidate, null);
});


test("slot threshold validation guard rejects macro gains that regress global validation metrics", () => {
  const candidate = {
    macroF1: 0.173997, microF1: 0.243384, exactSetAccuracy: 0.157233,
    byBaseLanguage: {en:{examples:100,macroF1:0.18}, ta:{examples:100,macroF1:0.16}},
    byLocale: {"en-US":{examples:100,macroF1:0.18},"ta-IN":{examples:100,macroF1:0.16}}
  };
  const pooled = {
    macroF1: 0.174980, microF1: 0.244104, exactSetAccuracy: 0.158539,
    byBaseLanguage: {en:{examples:100,macroF1:0.17}, ta:{examples:100,macroF1:0.16}},
    byLocale: {"en-US":{examples:100,macroF1:0.17},"ta-IN":{examples:100,macroF1:0.16}}
  };
  const result = evaluateSlotThresholdValidationGuard(candidate, pooled);
  assert.equal(result.accepted, false);
  assert.ok(result.deltas.macroBaseLanguageF1 > 0);
  assert.ok(result.reasons.includes("global-macro-f1-regression"));
  assert.ok(result.reasons.includes("micro-f1-regression"));
  assert.ok(result.reasons.includes("exact-set-accuracy-regression"));
});

test("slot threshold validation guard accepts an equal-language gain without aggregate regression", () => {
  const pooled = {
    macroF1: 0.17, microF1: 0.24, exactSetAccuracy: 0.16,
    byBaseLanguage: {en:{examples:100,macroF1:0.17}, ta:{examples:100,macroF1:0.13}},
    byLocale: {"en-US":{examples:100,macroF1:0.17},"ta-IN":{examples:100,macroF1:0.13}}
  };
  const candidate = {
    macroF1: 0.1701, microF1: 0.2401, exactSetAccuracy: 0.1601,
    byBaseLanguage: {en:{examples:100,macroF1:0.17}, ta:{examples:100,macroF1:0.14}},
    byLocale: {"en-US":{examples:100,macroF1:0.17},"ta-IN":{examples:100,macroF1:0.14}}
  };
  const result = evaluateSlotThresholdValidationGuard(candidate, pooled);
  assert.equal(result.accepted, true);
  assert.deepEqual(result.reasons, []);
});



test("slot threshold guard rejection selects the keyed pooled map, not an array indexed by slot names", () => {
  const proposed = { city: 0.4, artist: 0.6 };
  const pooled = { city: 0.5, artist: 0.3 };
  const rejected = selectSlotThresholdMap({ accepted: false }, proposed, pooled);
  assert.deepEqual(rejected, pooled);
  assert.ok(Object.values(rejected).every(value => Number.isFinite(value) && value > 0 && value < 1));
  const accepted = selectSlotThresholdMap({ accepted: true }, proposed, pooled);
  assert.deepEqual(accepted, proposed);
  assert.throws(() => selectSlotThresholdMap({ accepted: false }, proposed, { city: 0.5 }), /mismos slots/u);
  assert.throws(() => selectSlotThresholdMap({ accepted: false }, proposed, { city: 0.5, artist: undefined }), /umbral inválido/u);
});
