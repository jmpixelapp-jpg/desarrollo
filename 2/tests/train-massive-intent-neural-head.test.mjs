import { createHash } from "node:crypto";
import test from "node:test";
import { mkdtemp, writeFile, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { LOCALE_TO_TARGET, MASSIVE_ATTRIBUTION } from "../scripts/acquire-massive-1.1-auxiliary.mjs";
import { trainMassiveAutoregressiveLanguageModel } from "../scripts/train-massive-autoregressive-language-model.mjs";
import assert from "node:assert/strict";
import { applySampleWeightToSoftmaxGradient, correctClassWeightedProbabilities, deriveClassWeights, deriveLocaleSampleWeights, extractCharacterFeatures } from "../scripts/train-massive-intent-neural-head.mjs";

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


test("MASSIVE utterances train the own autoregressive LM with exact locale coverage and split-safe deduplication", async () => {
  const workspace = await mkdtemp(join(tmpdir(), "data30-massive-autoregressive-test-"));
  try {
    const inputPath = join(workspace, "prepared.jsonl");
    const acquisitionReportPath = join(workspace, "acquisition-report.json");
    const rows = [];
    const byLocale = {};
    const bySplit = { train: 0, validation: 0, test: 0 };
    for (const [locale, [baseLanguage]] of Object.entries(LOCALE_TO_TARGET)) {
      const base = {
        schemaVersion: "1.0.0",
        datasetId: "amazon-massive",
        datasetVersion: "1.1",
        license: "CC-BY-4.0",
        attribution: MASSIVE_ATTRIBUTION,
        sourceUrl: "https://github.com/alexa/massive",
        locale,
        baseLanguage,
        languageTag: locale,
        languageTagWasExplicit: true
      };
      const localRows = [
        { ...base, sourceRecordId: locale + "-too-short", split: "train", utterance: "OK" },
        { ...base, sourceRecordId: locale + "-train-unique", split: "train",
          utterance: "training sample for " + locale + " with useful varied characters" },
        { ...base, sourceRecordId: locale + "-train-duplicate", split: "train",
          utterance: "cross split duplicate " + locale + " surface text" },
        { ...base, sourceRecordId: locale + "-validation", split: "validation",
          utterance: "validation sentence for " + locale + " with separate content" },
        { ...base, sourceRecordId: locale + "-test-unique", split: "test",
          utterance: "held out test sentence for " + locale + " with other content" },
        { ...base, sourceRecordId: locale + "-test-duplicate", split: "test",
          utterance: "cross split duplicate " + locale + " surface text" }
      ];
      rows.push(...localRows);
      byLocale[locale] = localRows.length;
      for (const row of localRows) bySplit[row.split] += 1;
    }
    const preparedContent = rows.map(row => JSON.stringify(row)).join("\n") + "\n";
    await writeFile(inputPath, preparedContent, "utf8");
    await writeFile(acquisitionReportPath, JSON.stringify({
      datasetId: "amazon-massive",
      datasetVersion: "1.1",
      status: "real-public-source-acquired-private-training-staging",
      license: "CC-BY-4.0",
      attribution: MASSIVE_ATTRIBUTION,
      sourceArchiveSha256: "a".repeat(64),
      preparedTrainingFileBytes: Buffer.byteLength(preparedContent, "utf8"),
      preparedTrainingFileSha256: createHash("sha256").update(preparedContent, "utf8").digest("hex"),
      targetExactLocaleCount: 29,
      targetBaseLanguageCount: 28,
      counts: { total: rows.length, byLocale, bySplit }
    }), "utf8");

    const result = await trainMassiveAutoregressiveLanguageModel({
      inputPath,
      acquisitionReportPath,
      documentCaps: { train: 8, validation: 8, test: 8 },
      sampleLimit: 12,
      seed: 30121126,
      modelOptions: {
        maxVocabulary: 64,
        embeddingSize: 4,
        hiddenSize: 8,
        epochs: 1,
        learningRate: 0.02,
        maxSamples: 348,
        perDocumentLimit: 12,
        perLocaleSampleLimit: 12,
        seed: 30121126
      }
    });

    assert.equal(result.report.status, "trained-and-held-out-evaluated-auxiliary-autoregressive-model");
    assert.equal(result.report.inputRecords, 174);
    assert.equal(result.report.exactLocaleCount, 29);
    assert.equal(result.report.baseLanguageCount, 28);
    assert.equal(result.report.crossSplitDuplicateConflicts, 29);
    assert.equal(result.report.splitPriorityRowsExcluded, 29);
    assert.equal(result.report.shortUtteranceRowsExcluded, 29);
    assert.equal(result.report.selectedDocumentsBySplitAndLocale.train && Object.keys(result.report.selectedDocumentsBySplitAndLocale.train).length, 29);
    assert.equal(result.report.trainingSamples, 348);
    assert.equal(Object.keys(result.report.trainingSamplesByLocale).length, 29);
    assert.equal(Object.keys(result.report.validation.context2ByLocale).length, 29);
    assert.equal(Object.keys(result.report.validation.context8ByLocale).length, 29);
    assert.equal(Object.keys(result.report.independentTest.context2ByLocale).length, 29);
    assert.equal(Object.keys(result.report.independentTest.context8ByLocale).length, 29);
    assert.equal(result.report.independentTest.testUsedForOptimization, false);
    assert.deepEqual(
      result.report.validation.context2ByLocale && Object.keys(result.report.validation.context2ByLocale).sort(),
      Object.keys(result.report.independentTest.context2ByLocale).sort()
    );
    for (const locale of Object.keys(LOCALE_TO_TARGET)) {
      assert.ok(result.report.validation.context2ByLocale[locale].samples > 0);
      assert.ok(result.report.independentTest.context2ByLocale[locale].targetUtf8Bytes > 0);
      assert.equal(
        result.report.independentTest.context2ByLocale[locale].targetUtf8Bytes,
        result.report.independentTest.context8ByLocale[locale].targetUtf8Bytes
      );
    }
    assert.equal(result.modelArtifact.sourceLicense, "CC-BY-4.0");
    assert.equal(result.modelArtifact.checkpoint.training.samples, 348);
    assert.ok(["context-2", "context-8"].includes(result.modelArtifact.selectedCandidateId));
    assert.equal(JSON.stringify(result.report).includes("training sample for"), false);
  } finally {
    await rm(workspace, { recursive: true, force: true });
  }
});
