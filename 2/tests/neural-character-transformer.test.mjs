import assert from "node:assert/strict";
import test from "node:test";
import {
  buildNeuralCharacterVocabulary,
  makeNeuralCharacterSamples
} from "../scripts/neural-character-language-model.mjs";
import {
  trainTinyCausalTransformer,
  evaluateTinyCausalTransformer,
  generateTinyCausalTransformerText
} from "../scripts/neural-character-transformer.mjs";

function fixture() {
  return Array.from({ length: 12 }, (_, index) => ({
    text: ("abacabadabacaba " + index + " ").repeat(18),
    language: "en",
    variant: "en-US",
    split: "train",
    sourceId: "project-original"
  }));
}

test("tiny causal Transformer trains, evaluates and generates deterministically", () => {
  const documents = fixture();
  const vocabulary = buildNeuralCharacterVocabulary(documents, 128);
  const samples = makeNeuralCharacterSamples(documents, vocabulary, {
    maxSamples: 240, perDocumentLimit: 20, contextLength: 4
  });
  assert.equal(samples.length, 240);
  const options = {
    contextLength: 4, modelDimension: 8, feedForwardSize: 16,
    epochs: 2, learningRate: 0.004, seed: 77
  };
  const first = trainTinyCausalTransformer(vocabulary, samples, options);
  const second = trainTinyCausalTransformer(vocabulary, samples, options);
  assert.equal(first.architecture, "one-layer-single-head-causal-self-attention-learned-position-residual-feed-forward");
  assert.ok(first.parameterCount > 0);
  assert.deepEqual(first.training.lossByEpoch, second.training.lossByEpoch);
  assert.ok(first.training.lossByEpoch.every(Number.isFinite));
  assert.equal(first.training.samplesByLocale["en/en-US"], 240);
  assert.equal(first.training.samplesBySource["project-original"], 240);
  assert.equal(first.training.samplesByLocaleAndSource["en/en-US|project-original"], 240);

  const metrics = evaluateTinyCausalTransformer(first, samples);
  assert.equal(metrics.samples, 240);
  assert.ok(Number.isFinite(metrics.crossEntropy));
  assert.ok(Number.isFinite(metrics.perplexity));
  assert.ok(metrics.nextCharacterAccuracy >= 0 && metrics.nextCharacterAccuracy <= 1);

  const generatedA = generateTinyCausalTransformerText(first, "aba", {
    maxCharacters: 12, temperature: 0.85, seed: 9
  });
  const generatedB = generateTinyCausalTransformerText(first, "aba", {
    maxCharacters: 12, temperature: 0.85, seed: 9
  });
  assert.equal(generatedA, generatedB);
  assert.ok(generatedA.startsWith("aba"));
  assert.ok(Array.from(generatedA).length > 3);
});

test("tiny causal Transformer rejects insufficient or mismatched training samples", () => {
  const documents = fixture();
  const vocabulary = buildNeuralCharacterVocabulary(documents, 128);
  const samples = makeNeuralCharacterSamples(documents, vocabulary, {
    maxSamples: 240, perDocumentLimit: 20, contextLength: 4
  });
  assert.throws(() => trainTinyCausalTransformer(vocabulary, samples.slice(0, 20), {
    contextLength: 4
  }), /al menos 100 muestras/u);
  assert.throws(() => trainTinyCausalTransformer(vocabulary, samples, {
    contextLength: 5
  }), /muestra de entrenamiento Transformer inválida/u);
});
