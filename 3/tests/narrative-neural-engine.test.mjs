import test from "node:test";
import assert from "node:assert/strict";
import {
  NARRATIVE_NEURAL_TASKS,
  trainNarrativeNeuralModel,
  predictNarrativeNeuralTask,
  evaluateNarrativeNeuralModel
} from "../dist/narrative-neural-engine.js";

const checksum = "a".repeat(64);
function rows(split = "train") {
  return NARRATIVE_NEURAL_TASKS.flatMap((task, taskIndex) => [
    { task, languageTag: "en", documentId: task + "-a", sourceDocumentId: task + "-a", split, text: "The brave captain remembers the old promise and speaks clearly.", label: "positive",
      provenance: { kind: "synthetic_test", sourceId: "fixture-" + taskIndex, license: "project-test-fixture", version: "1", checksumSha256: checksum, rightsVerified: true, trainingAllowed: true, privacyReviewed: true } },
    { task, languageTag: "en", documentId: task + "-b", sourceDocumentId: task + "-b", split, text: "A stranger arrives without any earlier knowledge or stated connection.", label: "negative",
      provenance: { kind: "synthetic_test", sourceId: "fixture-" + taskIndex, license: "project-test-fixture", version: "1", checksumSha256: checksum, rightsVerified: true, trainingAllowed: true, privacyReviewed: true } }
  ]);
}

test("own shared neural encoder trains all eight narrative heads and produces finite predictions", () => {
  const report = trainNarrativeNeuralModel(rows(), { epochs: 4, allowSyntheticFixtures: true, seed: "unit-test" });
  assert.equal(report.model.training.exampleCount, 16);
  assert.deepEqual(Object.keys(report.model.training.taskCounts).sort(), [...NARRATIVE_NEURAL_TASKS].sort());
  assert.equal(report.epochs.length, 4);
  assert.ok(report.epochs.every(row => Number.isFinite(row.meanCrossEntropy)));
  const prediction = predictNarrativeNeuralTask(report.model, "character-memory", "en", "The captain remembers the promise.");
  assert.equal(prediction.status, "model-hypothesis-not-confirmed");
  assert.ok(prediction.confidence >= 0 && prediction.confidence <= 1);
  assert.ok(Math.abs(prediction.probabilities.reduce((sum, item) => sum + item.probability, 0) - 1) < 0.001);
});

test("evaluation reports per-task metrics on a retained fixture partition", () => {
  const training = trainNarrativeNeuralModel(rows(), { epochs: 3, allowSyntheticFixtures: true });
  const metrics = evaluateNarrativeNeuralModel(training.model, rows("validation"), { allowSyntheticFixtures: true });
  assert.equal(metrics.length, 8);
  assert.ok(metrics.every(row => row.examples === 2 && row.accuracy >= 0 && row.accuracy <= 1 && row.macroF1 >= 0 && row.macroF1 <= 1));
});

test("external training records without verified rights are rejected", () => {
  const invalid = rows().map(row => ({ ...row, provenance: {
    kind: "external_corpus", sourceId: "unknown", sourceUrl: "https://example.org/text",
    license: "unknown", version: "1", checksumSha256: checksum,
    rightsVerified: false, trainingAllowed: false, privacyReviewed: true
  }}));
  assert.throws(() => trainNarrativeNeuralModel(invalid, { epochs: 1 }), /Corpus externo bloqueado/u);
});

test("synthetic fixtures are rejected by default", () => {
  assert.throws(() => trainNarrativeNeuralModel(rows(), { epochs: 1 }), /fixtures sintéticos/u);
});

test("multitask training refuses a missing narrative task", () => {
  assert.throws(() => trainNarrativeNeuralModel(rows().slice(0, 2), { allowSyntheticFixtures: true }), /ocho tareas/u);
});
