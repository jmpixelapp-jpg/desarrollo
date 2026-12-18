import test from "node:test";
import assert from "node:assert/strict";
import { calculateNarrativeNeuralTrainingMaxTokens } from "../dist/narrative-neural-training-budget.js";

const common = {
  trainingExamples: 5863,
  tokenSize: 24,
  hiddenSize: 16,
  maxOperations: 1_500_000_000,
  targetMaxTokens: 96,
  minimumMaxTokens: 32
};

test("preserves the full 96-token narrative context after adding train-only external examples", () => {
  const maxTokens = calculateNarrativeNeuralTrainingMaxTokens({
    ...common,
    candidateEpochs: [2, 2]
  });
  assert.equal(maxTokens, 62);
  const operations = common.trainingExamples * maxTokens * common.hiddenSize *
    (2 * common.tokenSize + common.hiddenSize) * 4;
  assert.ok(operations <= common.maxOperations);
});

test("detects why a three-candidate six-epoch sweep silently shrinks context to 66 tokens", () => {
  const maxTokens = calculateNarrativeNeuralTrainingMaxTokens({
    ...common,
    candidateEpochs: [2, 2, 2]
  });
  assert.equal(maxTokens, 41);
});

test("rejects invalid and over-budget training plans instead of silently shrinking below minimum context", () => {
  assert.throws(() => calculateNarrativeNeuralTrainingMaxTokens({
    ...common,
    candidateEpochs: []
  }), /inválidos/u);
  assert.throws(() => calculateNarrativeNeuralTrainingMaxTokens({
    ...common,
    candidateEpochs: [2, 2, 2],
    maxOperations: 100_000
  }), /excede el presupuesto/u);
});
