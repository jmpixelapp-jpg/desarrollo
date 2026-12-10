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
  assert.equal(maxTokens, 96);
  const operations = common.trainingExamples * maxTokens * common.hiddenSize *
    (common.tokenSize + common.hiddenSize) * 4;
  assert.ok(operations <= common.maxOperations);
});

test("detects why a three-candidate six-epoch sweep silently shrinks context to 66 tokens", () => {
  const maxTokens = calculateNarrativeNeuralTrainingMaxTokens({
    ...common,
    candidateEpochs: [2, 2, 2]
  });
  assert.equal(maxTokens, 66);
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

test("reserves compute for the final selected-model refit as well as every calibration candidate", () => {
  const candidateEpochs = [2, 2, 2, 2, 2];
  const selectedModelEpochs = 2;
  const maxTokens = calculateNarrativeNeuralTrainingMaxTokens({
    ...common,
    candidateEpochs: [...candidateEpochs, selectedModelEpochs]
  });
  assert.equal(maxTokens, 33);
  const totalEpochs = [...candidateEpochs, selectedModelEpochs].reduce((sum, value) => sum + value, 0);
  const totalOperations = common.trainingExamples * maxTokens * common.hiddenSize *
    (common.tokenSize + common.hiddenSize) * totalEpochs;
  assert.ok(totalOperations <= common.maxOperations);
  assert.ok(totalOperations > common.trainingExamples * maxTokens * common.hiddenSize *
    (common.tokenSize + common.hiddenSize) * candidateEpochs.reduce((sum, value) => sum + value, 0));
});
