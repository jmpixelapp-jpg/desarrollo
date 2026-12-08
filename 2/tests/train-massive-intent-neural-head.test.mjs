import test from "node:test";
import assert from "node:assert/strict";
import { mkdtemp, mkdir, readFile, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { applySampleWeightToSoftmaxGradient, correctClassWeightedProbabilities, deriveClassWeights, extractCharacterFeatures, trainMassiveIntentHead } from "../scripts/train-massive-intent-neural-head.mjs";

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

test("end-to-end trainer isolates synthetic fixture, selects on validation and reports untouched test", async () => {
  const root = await mkdtemp(join(tmpdir(), "data30-massive-train-test-"));
  try {
    const inputPath = join(root, "prepared-intent-slot-training.jsonl");
    const outputRoot = join(root, "output");
    await mkdir(outputRoot, { recursive: true });
    await writeFile(join(outputRoot, "massive-1.1-acquisition-report.json"), JSON.stringify({
      sourceArchiveSha256: "a".repeat(64)
    }));
    const locales = [
      "ar-SA","bn-BD","zh-CN","zh-TW","da-DK","de-DE","el-GR","en-US","es-ES","fa-IR",
      "fr-FR","he-IL","hi-IN","id-ID","it-IT","ja-JP","ko-KR","nb-NO","nl-NL","pl-PL",
      "pt-PT","ro-RO","ru-RU","sv-SE","ta-IN","th-TH","tr-TR","ur-PK","vi-VN"
    ];
    const rows = [];
    for (const locale of locales) {
      for (const split of ["train", "validation", "test"]) {
        rows.push({
          datasetId: "amazon-massive", license: "CC-BY-4.0", locale,
          languageTag: locale, split, intent: "intent-a",
          utterance: "find the nearest station"
        });
        rows.push({
          datasetId: "amazon-massive", license: "CC-BY-4.0", locale,
          languageTag: locale, split, intent: "intent-b",
          utterance: "play the music now"
        });
      }
    }
    await writeFile(inputPath, rows.map(row => JSON.stringify(row)).join("\n") + "\n");
    const result = await trainMassiveIntentHead({
      inputPath, outputRoot, learningRate: 0.01, epochs: 1, seed: 42
    });
    const report = JSON.parse(await readFile(result.reportPath, "utf8"));
    const model = JSON.parse(await readFile(result.modelPath, "utf8"));
    assert.equal(report.status, "trained-from-real-public-supervised-data");
    assert.equal(report.trainingExamples, locales.length * 2);
    assert.equal(report.validation.examples, locales.length * 2);
    assert.equal(report.test.examples, locales.length * 2);
    assert.equal(report.localeCount, 29);
    assert.equal(report.testSetUsedForOptimization, false);
    assert.equal(report.rawUtterancesStoredInModel, false);
    assert.equal(model.parameters.classCount, 2);
    assert.equal(model.locales.length, 29);
    assert.equal(JSON.stringify(model).includes("find the nearest station"), false);
    assert.equal(JSON.stringify(model).includes("play the music now"), false);
  } finally {
    await rm(root, { recursive: true, force: true });
  }
});
