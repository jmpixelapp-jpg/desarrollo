import test from "node:test";
import assert from "node:assert/strict";
import {
  trainNeuralCharacterBigramModel,
  predictNextCharacters,
  NEURAL_BIGRAM_MODEL_KIND
} from "../dist/neural-character-bigram.js";

const doc = (documentId, text, corpusClass = "project-original-synthetic") => ({
  documentId, languageTag: "es", corpusClass,
  rightsOrAuthorshipReference: "test-fixture:" + documentId, text
});

test("entrena parámetros neuronales y reduce la pérdida en una secuencia repetida", () => {
  const model = trainNeuralCharacterBigramModel({
    corpusId: "fixture-es", corpusVersion: "1",
    trainingDocuments: [doc("train-a", "abababababababab"), doc("train-b", "abababababababab")],
    evaluationDocuments: [doc("holdout-a", "abababab")],
    embeddingSize: 8, epochs: 35, learningRate: 0.12, seed: 17
  });
  assert.equal(model.modelKind, NEURAL_BIGRAM_MODEL_KIND);
  assert.equal(model.trainingCompleted, true);
  assert.equal(model.metrics.length, 35);
  assert.ok(model.metrics.at(-1).trainingLoss < model.metrics[0].trainingLoss);
  assert.ok(model.metrics.at(-1).evaluationLoss < model.metrics[0].evaluationLoss);
  assert.equal(model.trainingDocumentIds.includes("holdout-a"), false);
  assert.deepEqual(model.evaluationDocumentIds, ["holdout-a"]);
  assert.ok(model.embeddings.some(value => value !== 0));
  assert.ok(model.outputWeights.some(value => value !== 0));
});

test("tokeniza por puntos de código Unicode sin romper caracteres suplementarios", () => {
  const model = trainNeuralCharacterBigramModel({
    corpusId: "fixture-unicode", corpusVersion: "1",
    trainingDocuments: [doc("train-unicode", "தமிழ் 😀 ภาษาไทย")],
    evaluationDocuments: [doc("holdout-unicode", "தமிழ் 😀")],
    epochs: 2
  });
  assert.ok(model.vocabulary.includes("😀"));
  assert.ok(model.vocabulary.includes("த"));
  assert.ok(predictNextCharacters(model, "😀", 3).length > 0);
});

test("rechaza IDs duplicados y fuga entre particiones", () => {
  assert.throws(() => trainNeuralCharacterBigramModel({
    corpusId: "x", corpusVersion: "1",
    trainingDocuments: [doc("same", "abc"), doc("same", "def")],
    evaluationDocuments: [doc("holdout", "ghi")]
  }), /duplicado/);
  assert.throws(() => trainNeuralCharacterBigramModel({
    corpusId: "x", corpusVersion: "1",
    trainingDocuments: [doc("same", "abc")],
    evaluationDocuments: [doc("same", "abc")]
  }), /entrenamiento y evaluación/);
});

test("rechaza corpusClass desconocida y procedencia ausente", () => {
  assert.throws(() => trainNeuralCharacterBigramModel({
    corpusId: "x", corpusVersion: "1",
    trainingDocuments: [{...doc("bad", "abc"), corpusClass: "synthetic"}],
    evaluationDocuments: []
  }), /corpusClass/);
  assert.throws(() => trainNeuralCharacterBigramModel({
    corpusId: "x", corpusVersion: "1",
    trainingDocuments: [{...doc("bad", "abc"), rightsOrAuthorshipReference: ""}],
    evaluationDocuments: []
  }), /rightsOrAuthorshipReference/);
});

test("la predicción respeta el límite solicitado", () => {
  const model = trainNeuralCharacterBigramModel({
    corpusId: "x", corpusVersion: "1",
    trainingDocuments: [doc("train", "multilingüe multilingual 多言語")],
    evaluationDocuments: [], epochs: 1
  });
  const predictions = predictNextCharacters(model, "multi", 2);
  assert.equal(predictions.length, 2);
  assert.ok(predictions.every(item => item.probability >= 0 && item.probability <= 1));
});

test("limita el vocabulario por frecuencia y conserva desconocidos como <unk>", () => {
  const model = trainNeuralCharacterBigramModel({
    corpusId: "fixture-vocab", corpusVersion: "1",
    trainingDocuments: [doc("train-vocab", "aaaaaaaaabbbbbbbbccccccdddddd")],
    evaluationDocuments: [doc("holdout-vocab", "zzzz")],
    embeddingSize: 4, maxVocabularySize: 16, epochs: 1
  });
  assert.ok(model.vocabulary.length <= 16);
  assert.equal(model.maxVocabularySize, 16);
  assert.ok(model.vocabulary.includes("<unk>"));
  assert.ok(predictNextCharacters(model, "z", 3).length > 0);
});
