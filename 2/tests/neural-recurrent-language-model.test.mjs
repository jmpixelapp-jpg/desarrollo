import test from "node:test";
import assert from "node:assert/strict";
import {
  trainNeuralRecurrentLanguageModel,
  predictNextNeuralTokens,
  generateNeuralTokenIds,
  NEURAL_RNN_MODEL_KIND
} from "../dist/neural-recurrent-language-model.js";

const vocabulary = ["<bos>", "<eos>", "<unk>", "a", "b", "c"];
const seq = (documentId, tokenIds) => ({ documentId, tokenIds });

test("entrena un RNN con BPTT y reduce la pérdida sobre secuencias repetidas", () => {
  const model = trainNeuralRecurrentLanguageModel({
    corpusId: "rnn-fixture", corpusVersion: "1", vocabulary,
    trainingSequences: [
      seq("train-a", [3,4,3,4,3,4,3,4,3,4,3,4]),
      seq("train-b", [3,4,3,4,3,4,3,4,3,4,3,4])
    ],
    evaluationSequences: [seq("holdout-a", [3,4,3,4,3,4])],
    embeddingSize: 6, hiddenSize: 8, epochs: 30, learningRate: 0.08, seed: 41
  });
  assert.equal(model.kind, NEURAL_RNN_MODEL_KIND);
  assert.equal(model.trainingCompleted, true);
  assert.equal(model.metrics.length, 30);
  assert.ok(model.metrics.at(-1).trainingLoss < model.metrics[0].trainingLoss);
  assert.ok(Number.isFinite(model.metrics.at(-1).evaluationLoss));
  assert.equal(model.trainingDocumentIds.includes("holdout-a"), false);
  assert.deepEqual(model.evaluationDocumentIds, ["holdout-a"]);
  assert.ok(model.recurrentWeights.some(value => value !== 0));
});

test("predice y genera solo IDs válidos del vocabulario", () => {
  const model = trainNeuralRecurrentLanguageModel({
    corpusId: "rnn-generate", corpusVersion: "1", vocabulary,
    trainingSequences: [seq("train", [3,4,3,4,3,4,3,4])],
    evaluationSequences: [], embeddingSize: 4, hiddenSize: 4, epochs: 2, seed: 12
  });
  const prediction = predictNextNeuralTokens(model, [3,4], 3);
  assert.ok(prediction.length > 0);
  assert.ok(prediction.every(item => item.probability >= 0 && item.probability <= 1));
  const generated = generateNeuralTokenIds(model, [3,4], 8);
  assert.ok(generated.length >= 2 && generated.length <= 10);
  assert.ok(generated.every(id => Number.isSafeInteger(id) && id >= 2 && id < vocabulary.length));
});

test("rechaza fuga entre particiones, IDs duplicados y vocabulario reservado incorrecto", () => {
  assert.throws(() => trainNeuralRecurrentLanguageModel({
    corpusId: "x", corpusVersion: "1", vocabulary,
    trainingSequences: [seq("same", [3,4])],
    evaluationSequences: [seq("same", [3,4])]
  }), /train y evaluación/u);
  assert.throws(() => trainNeuralRecurrentLanguageModel({
    corpusId: "x", corpusVersion: "1", vocabulary,
    trainingSequences: [seq("same", [3,4]), seq("same", [4,3])],
    evaluationSequences: []
  }), /duplicado/u);
  assert.throws(() => trainNeuralRecurrentLanguageModel({
    corpusId: "x", corpusVersion: "1", vocabulary: ["<unk>", "<bos>", "<eos>", "a"],
    trainingSequences: [seq("train", [3])],
    evaluationSequences: []
  }), /comenzar exactamente/u);
});

test("rechaza secuencias fuera de vocabulario y longitudes excesivas", () => {
  assert.throws(() => trainNeuralRecurrentLanguageModel({
    corpusId: "x", corpusVersion: "1", vocabulary,
    trainingSequences: [seq("train", [99])], evaluationSequences: []
  }), /Token ID fuera/u);
  assert.throws(() => trainNeuralRecurrentLanguageModel({
    corpusId: "x", corpusVersion: "1", vocabulary,
    trainingSequences: [seq("train", new Array(513).fill(3))], evaluationSequences: []
  }), /entre 1 y 512/u);
});
