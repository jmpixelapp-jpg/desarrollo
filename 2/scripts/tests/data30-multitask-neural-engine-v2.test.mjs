import test from "node:test";
import assert from "node:assert/strict";
import {
  TASKS_V2, CLASSIFICATION_TASKS_V2, SEQUENCE_TASKS_V2,
  ENGINE_VERSION_V2, validateExamplesV2, createTrainingPlanV2,
  trainData30MultiTaskV2, generateData30OutputV2, tokenizeV2
} from "../../scripts/data30-multitask-neural-engine-v2.mjs";

const catalog = {
  targets: [
    { baseLanguage: "en", languageTag: "en" },
    { baseLanguage: "es", languageTag: "es" },
    { baseLanguage: "es", languageTag: "es-MX" }
  ]
};
const examples = TASKS_V2.map((task, index) => ({
  task,
  sourceLanguageTag: task === "regional-variant" ? "es-MX" : (index % 2 ? "en" : "es"),
  targetLanguageTag: task === "regional-variant" ? "es-MX" : (index % 2 ? "en" : "es"),
  inputText: "The blue house and the small garden " + index,
  targetText: task === "language-recognition" || task === "regional-variant"
    ? (task === "regional-variant" ? "es-MX" : (index % 2 ? "en" : "es"))
    : "blue house small garden"
}));

test("v0.2 exposes two classification heads and seven independent sequence decoders", () => {
  assert.equal(ENGINE_VERSION_V2, "0.2.0-experimental");
  assert.deepEqual(CLASSIFICATION_TASKS_V2, ["language-recognition", "regional-variant"]);
  assert.equal(SEQUENCE_TASKS_V2.length, 7);
  assert.equal(TASKS_V2.length, 9);
});

test("tokenization preserves Unicode combining characters and explicit locale casing", () => {
  assert.deepEqual(tokenizeV2("I", "tr"), ["ı"]);
  assert.deepEqual(tokenizeV2("I", "en"), ["i"]);
  assert.ok(tokenizeV2("cafe\u0301", "fr").join("").includes("café"));
});

test("validates exact tags, task labels and rejects base tags for regional classification", () => {
  assert.equal(validateExamplesV2(examples, catalog).taskCount, 9);
  assert.throws(() => validateExamplesV2(examples.slice(1), catalog), /Faltan tareas DATA-30/u);
  const badRegional = examples.map(row => row.task === "regional-variant"
    ? { ...row, sourceLanguageTag: "es", targetLanguageTag: "es" }
    : row);
  assert.throws(() => validateExamplesV2(badRegional, catalog), /variante regional exacta/u);
  const invalidTag = examples.map(row => ({ ...row, targetLanguageTag: "es-XX" }));
  assert.throws(() => validateExamplesV2(invalidTag, catalog), /tags de origen o destino ajenos/u);
});

test("creates a balanced round-robin plan across all nine active objectives", () => {
  const plan = createTrainingPlanV2(examples, { epochs: 2 });
  assert.equal(plan.mode, "shared-parameter-multitask-v2");
  assert.equal(plan.schedule.length, 9);
  assert.deepEqual(plan.activeTasks, TASKS_V2);
  assert.equal(plan.updatesPerTaskPerEpoch, 1);
});

test("trains a sequence-aware shared encoder with task-specific heads and finite metrics", () => {
  const checkpoint = trainData30MultiTaskV2(examples, catalog, {
    epochs: 2, embeddingSize: 8, maxVocabulary: 128, maxTargetTokens: 12,
    learningRate: 0.03, seed: "DATA30-v2-unit-test",
    trainingDataIsSynthetic: true
  });
  assert.equal(checkpoint.metadata.engineVersion, ENGINE_VERSION_V2);
  assert.equal(checkpoint.metadata.architecture, "shared-sequence-aware-tanh-rnn-with-task-specific-output-heads");
  assert.equal(checkpoint.metadata.trainingDataIsSynthetic, true);
  assert.equal(checkpoint.metadata.trainingMode, "shared-parameter-multitask-v2");
  assert.equal(checkpoint.metadata.catalogBaseLanguageCount, 2);
  assert.equal(checkpoint.metadata.baseLanguageCount, 2);
  assert.equal(checkpoint.metadata.catalogExactTagCount, 3);
  assert.equal(checkpoint.metadata.targetTagCount, 3);
  assert.equal(checkpoint.metadata.coverageByTask["regional-variant"].sourceExactTags, 1);
  assert.equal(checkpoint.metadata.coverageByTask["regional-variant"].sourceTags[0], "es-MX");
  assert.equal(checkpoint.metadata.coverageByTask["translation"].exampleCount, 1);
  assert.equal(checkpoint.metadata.coverageByTask["translation"].sourceBaseLanguages, 1);
  assert.equal(checkpoint.metrics.length, 2);
  for (const row of checkpoint.metrics) {
    assert.deepEqual(row.activeTasks, TASKS_V2);
    for (const task of TASKS_V2) {
      assert.ok(Number.isFinite(row.tasks[task].loss), "loss finita " + task);
      assert.ok(Number.isFinite(row.tasks[task].accuracy), "métrica finita " + task);
      assert.equal(row.tasks[task].updates, 1);
    }
  }
  assert.ok(checkpoint.model.encoderRecurrentWeights.some(row => row.some(value => value !== 0)));
  assert.equal(Object.keys(checkpoint.model.classifierHeads).length, 2);
  assert.equal(Object.keys(checkpoint.model.decoderHeads).length, 7);
  assert.deepEqual(checkpoint.model.languageTags, ["en", "es", "es-MX"]);
  assert.equal(checkpoint.model.languageEmbeddings.length, 3);
  assert.equal(checkpoint.model.languageEmbeddings[0].length, 8);
  const predicted = generateData30OutputV2(checkpoint, {
    task: "language-recognition", inputText: "the blue house"
  });
  assert.ok(catalog.targets.some(target => target.languageTag === predicted.predictedLanguageTag));
  const generated = generateData30OutputV2(checkpoint, {
    task: "generation", sourceLanguageTag: "en", targetLanguageTag: "es-MX",
    inputText: "the blue house", maxTokens: 4
  });
  assert.equal(typeof generated.text, "string");
  assert.throws(() => generateData30OutputV2(checkpoint, {
    task: "translation", sourceLanguageTag: "en", targetLanguageTag: "fr-FR",
    inputText: "the blue house", maxTokens: 4
  }), /no existe en el vocabulario/u);
});

test("keeps classification and sequence targets distinct in validation", () => {
  const noSequenceTarget = examples.map(row => row.task === "generation" ? { ...row, targetText: "" } : row);
  assert.throws(() => validateExamplesV2(noSequenceTarget, catalog), /requiere targetText/u);
});
