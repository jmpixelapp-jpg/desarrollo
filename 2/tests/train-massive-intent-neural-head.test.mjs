import test from "node:test";
import assert from "node:assert/strict";
import { DEFAULT_LOCALE_WEIGHTING, DEFAULT_LOCALE_VARIANT_EXPONENT, applySampleWeightToSoftmaxGradient, correctClassWeightedProbabilities, deriveClassWeights, deriveLocaleSampleWeights, deriveHierarchicalLocaleSampleWeights, extractCharacterFeatures } from "../scripts/train-massive-intent-neural-head.mjs";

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


test("hierarchical balancing equalizes language totals and observed variants", () => {
  const locales = ["en-US", "en-GB", "es-ES", "hi-IN"];
  const mapping = {
    "en-US": ["en"], "en-GB": ["en"], "es-ES": ["es"], "hi-IN": ["hi"]
  };
  const weights = deriveHierarchicalLocaleSampleWeights(locales, [900, 100, 1000, 10], mapping);
  assert.equal(weights.length, 4);
  assert.ok(weights.every(value => Number.isFinite(value) && value > 0));
  const contribution = weights.map((weight, index) => weight * [900, 100, 1000, 10][index]);
  assert.ok(Math.abs(contribution[0] - contribution[1]) < 1e-9);
  assert.ok(Math.abs(contribution[0] + contribution[1] - contribution[2]) < 1e-9);
  assert.ok(Math.abs(contribution[2] - contribution[3]) < 1e-9);
});

test("hierarchical balancing rejects unknown locales and invalid counts", () => {
  assert.throws(() => deriveHierarchicalLocaleSampleWeights(["xx-XX"], [10], {}), /idioma base desconocido/u);
  assert.throws(() => deriveHierarchicalLocaleSampleWeights(["en-US"], [0], { "en-US": ["en"] }), /inválidos/u);
});


test("hierarchical locale balancing is the default for real MASSIVE training", () => {
  assert.equal(DEFAULT_LOCALE_WEIGHTING, "hierarchical-shrinkage");
  assert.equal(DEFAULT_LOCALE_VARIANT_EXPONENT, 0.25);
  const locales = ["ar-SA", "bn-BD", "zh-CN", "zh-TW", "da-DK", "de-DE", "el-GR", "en-US",
    "es-ES", "fa-IR", "fr-FR", "he-IL", "hi-IN", "id-ID", "it-IT", "ja-JP",
    "ko-KR", "nb-NO", "nl-NL", "pl-PL", "pt-PT", "ro-RO", "ru-RU", "sv-SE",
    "ta-IN", "th-TH", "tr-TR", "ur-PK", "vi-VN"];
  const counts = locales.map(() => 16521);
  const weights = deriveHierarchicalLocaleSampleWeights(locales, counts);
  assert.equal(weights.length, 29);
  const zhIndex = locales.indexOf("zh-CN");
  const enIndex = locales.indexOf("en-US");
  assert.ok(weights[zhIndex] < weights[enIndex], "Chinese has two observed locales and must split its language budget");
  assert.ok(Math.abs(weights.reduce((sum, value) => sum + value, 0) / weights.length - 1) < 1e-10);
});


test("hierarchical shrinkage softens the multi-variant language penalty", () => {
  const locales = ["en-US", "en-GB", "es-ES"];
  const mapping = {
    "en-US": ["en"], "en-GB": ["en"], "es-ES": ["es"]
  };
  const counts = [1000, 1000, 1000];
  const strict = deriveHierarchicalLocaleSampleWeights(locales, counts, mapping, { variantExponent: 1 });
  const soft = deriveHierarchicalLocaleSampleWeights(locales, counts, mapping, { variantExponent: DEFAULT_LOCALE_VARIANT_EXPONENT });
  const baseline = deriveHierarchicalLocaleSampleWeights(locales, counts, mapping, { variantExponent: 0 });
  const strictContribution = strict.map((weight, index) => weight * counts[index]);
  const softContribution = soft.map((weight, index) => weight * counts[index]);
  const baselineContribution = baseline.map((weight, index) => weight * counts[index]);
  assert.ok(strictContribution[0] + strictContribution[1] - strictContribution[2] < 1e-9);
  assert.ok(Math.abs((softContribution[0] + softContribution[1]) / softContribution[2] - Math.pow(2, 0.75)) < 1e-9);
  assert.ok(Math.abs(baselineContribution[0] + baselineContribution[1] - 2 * baselineContribution[2]) < 1e-9);
  assert.ok(soft[0] > strict[0] && soft[0] < baseline[0]);
  assert.ok(soft.every(value => Number.isFinite(value) && value > 0));
});
