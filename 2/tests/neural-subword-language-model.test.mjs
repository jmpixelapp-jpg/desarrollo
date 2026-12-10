import test from "node:test";
import assert from "node:assert/strict";
import { trainMultilingualSubwordTokenizer } from "../scripts/multilingual-subword-tokenizer.mjs";
import {
  trainNeuralSubwordLanguageModel,
  evaluateNeuralSubwordLanguageModel,
  evaluateNeuralSubwordLanguageModelGroups,
  generateNeuralSubwordText,
  trainNeuralSubwordTransformer,
  evaluateNeuralSubwordTransformer,
  evaluateNeuralSubwordTransformerGroups,
  generateNeuralSubwordTransformerText
} from "../scripts/neural-subword-language-model.mjs";

test("DATA-30 BPE model optimizes tokenizer IDs and evaluates multilingual held-out text", () => {
  const train = [];
  const heldOut = [];
  const texts = [
    ["en", "en", "The author opened the old door and found a letter inside. ".repeat(3)],
    ["es", "es", "La autora abrió la puerta antigua y encontró una carta dentro. ".repeat(3)],
    ["zh", "zh", "作者打开了旧门，发现里面有一封信。".repeat(12)],
    ["ko", "ko", "작가는 오래된 문을 열고 안에서 편지를 발견했다. ".repeat(5)]
  ];
  for (const [language, variant, text] of texts) {
    train.push({ language, variant, text, split: "train", sourceId: "fixture" });
    heldOut.push({ language, variant, text: text + text, split: "test", sourceId: "fixture-test" });
  }
  const tokenizer = trainMultilingualSubwordTokenizer(train, {
    maxVocabulary: 400, maxMergeOperations: 40, minPairFrequency: 2
  });
  const model = trainNeuralSubwordLanguageModel(tokenizer, train, {
    embeddingSize: 4, hiddenSize: 8, contextLength: 3, epochs: 1,
    learningRate: 0.02, maxSamples: 256, perDocumentLimit: 64,
    perLocaleSampleLimit: 64, seed: 17
  });
  assert.equal(model.tokenizerVersion, tokenizer.version);
  assert.ok(model.training.samples >= 100);
  assert.equal(Object.values(model.training.samplesByLocaleAndSource).reduce((sum, count) => sum + count, 0),
    model.training.samples);
  assert.ok(Object.keys(model.training.samplesByLocaleAndSource).length > 0);
  assert.equal(Object.keys(model.training.samplesByLanguage).length, 4);
  assert.equal(new Set(Object.values(model.training.samplesByLanguage)).size, 1);
  assert.ok(model.training.lossByEpoch.every(Number.isFinite));
  const evaluation = evaluateNeuralSubwordLanguageModel(tokenizer, model, heldOut, {
    maxSamples: 256, perDocumentLimit: 64
  });
  assert.ok(evaluation.samples > 0);
  assert.ok(Number.isFinite(evaluation.perplexity));
  const byLanguage = evaluateNeuralSubwordLanguageModelGroups(
    tokenizer, model, heldOut, item => item.language, { maxSamplesPerGroup: 128, perDocumentLimit: 32 }
  );
  assert.equal(Object.keys(byLanguage).length, 4);
  const generated = generateNeuralSubwordText(tokenizer, model, "The author", {
    maxTokens: 16, temperature: 0.85, seed: 30121026
  });
  assert.ok(generated.startsWith("The author"));
  assert.ok(generated.length > "The author".length);
});


test("DATA-30 tiny causal self-attention Transformer trains BPE IDs and generates held-out text", () => {
  const train = [];
  const heldOut = [];
  const texts = [
    ["en", "en", "A traveller entered the house and discovered a hidden letter. ".repeat(3)],
    ["es", "es", "Una viajera entró en la casa y descubrió una carta escondida. ".repeat(3)],
    ["zh", "zh", "旅人走进房子，发现了一封隐藏的信。".repeat(12)],
    ["ko", "ko", "여행자는 집에 들어가 숨겨진 편지를 발견했다. ".repeat(5)]
  ];
  for (const [language, variant, text] of texts) {
    train.push({ language, variant, text, split: "train", sourceId: "fixture" });
    heldOut.push({ language, variant, text: text + text, split: "test", sourceId: "fixture-test" });
  }
  const tokenizer = trainMultilingualSubwordTokenizer(train, {
    maxVocabulary: 400, maxMergeOperations: 40, minPairFrequency: 2
  });
  const model = trainNeuralSubwordTransformer(tokenizer, train, {
    embeddingSize: 4, hiddenSize: 8, contextLength: 3, epochs: 1,
    learningRate: 0.01, maxSamples: 256, perDocumentLimit: 64,
    perLocaleSampleLimit: 64, seed: 27
  });
  assert.match(model.architecture, /causal-self-attention/u);
  assert.ok(model.training.samples >= 100);
  assert.equal(Object.values(model.training.samplesByLocaleAndSource).reduce((sum, count) => sum + count, 0),
    model.training.samples);
  assert.ok(Object.keys(model.training.samplesByLocaleAndSource).length > 0);
  assert.ok(model.training.lossByEpoch.every(Number.isFinite));
  const evaluation = evaluateNeuralSubwordTransformer(tokenizer, model, heldOut, {
    maxSamples: 256, perDocumentLimit: 32
  });
  assert.ok(evaluation.samples > 0);
  assert.ok(Number.isFinite(evaluation.perplexity));
  const byLanguage = evaluateNeuralSubwordTransformerGroups(
    tokenizer, model, heldOut, item => item.language, { maxSamplesPerGroup: 128, perDocumentLimit: 32 }
  );
  assert.equal(Object.keys(byLanguage).length, 4);
  const generated = generateNeuralSubwordTransformerText(tokenizer, model, "A traveller", {
    maxTokens: 16, temperature: 0.85, seed: 30121027
  });
  assert.ok(generated.startsWith("A traveller"));
  assert.ok(generated.length > "A traveller".length);
});


test("DATA-30 compares context length 8 BPE-MLP and Transformer on the same balanced sample budget", () => {
  const train = [];
  const heldOut = [];
  const texts = [
    ["en", "en", "A researcher opened the archive, read the letter, and recorded why the village had moved the bridge. ".repeat(12)],
    ["es", "es", "Una investigadora abrió el archivo, leyó la carta y anotó por qué el pueblo había trasladado el puente. ".repeat(12)],
    ["zh", "zh", "研究人员打开档案，读了信件，并记录村庄为何移动了桥梁。".repeat(18)],
    ["ta", "ta", "ஆராய்ச்சியாளர் காப்பகத்தைத் திறந்து கடிதத்தைப் படித்து, கிராமம் பாலத்தை ஏன் மாற்றியது என்பதைப் பதிவு செய்தார். ".repeat(12)]
  ];
  for (const [language, variant, text] of texts) {
    train.push({ language, variant, text, split: "train", sourceId: "project-original" });
    heldOut.push({ language, variant, text: text + text, split: "test", sourceId: "heldout-fixture" });
  }

  const tokenizer = trainMultilingualSubwordTokenizer(train, {
    maxVocabulary: 512, maxMergeOperations: 48, minPairFrequency: 2
  });
  const common = {
    embeddingSize: 4, hiddenSize: 8, contextLength: 8, epochs: 1,
    maxSamples: 256, perDocumentLimit: 64, perLocaleSampleLimit: 64
  };
  const mlp = trainNeuralSubwordLanguageModel(tokenizer, train, {
    ...common, learningRate: 0.02, seed: 20261210
  });
  const transformer = trainNeuralSubwordTransformer(tokenizer, train, {
    ...common, learningRate: 0.01, seed: 20261211
  });

  assert.equal(mlp.contextLength, 8);
  assert.equal(transformer.contextLength, 8);
  assert.match(transformer.architecture, /causal-self-attention/u);
  assert.equal(mlp.config.contextLength, 8);
  assert.equal(transformer.config.contextLength, 8);
  assert.equal(mlp.training.samples, transformer.training.samples);
  assert.deepEqual(mlp.training.samplesByLocale, transformer.training.samplesByLocale);
  assert.deepEqual(mlp.training.samplesBySource, transformer.training.samplesBySource);
  assert.deepEqual(mlp.training.samplesByLocaleAndSource, transformer.training.samplesByLocaleAndSource);
  assert.equal(Object.keys(mlp.training.samplesByLanguage).length, 4);
  assert.equal(new Set(Object.values(mlp.training.samplesByLanguage)).size, 1);
  assert.deepEqual(mlp.training.samplesByLanguage, transformer.training.samplesByLanguage);
  assert.ok(mlp.training.lossByEpoch.every(Number.isFinite));
  assert.ok(transformer.training.lossByEpoch.every(Number.isFinite));

  const mlpMetrics = evaluateNeuralSubwordLanguageModel(tokenizer, mlp, heldOut, {
    maxSamples: 256, perDocumentLimit: 32, perLocaleSampleLimit: 64
  });
  const transformerMetrics = evaluateNeuralSubwordTransformer(tokenizer, transformer, heldOut, {
    maxSamples: 256, perDocumentLimit: 32, perLocaleSampleLimit: 64
  });
  assert.ok(mlpMetrics.samples > 0 && Number.isFinite(mlpMetrics.crossEntropy));
  assert.ok(transformerMetrics.samples > 0 && Number.isFinite(transformerMetrics.crossEntropy));
  assert.ok(Number.isFinite(mlpMetrics.perplexity));
  assert.ok(Number.isFinite(transformerMetrics.perplexity));

  const mlpByLanguage = evaluateNeuralSubwordLanguageModelGroups(
    tokenizer, mlp, heldOut, item => item.language, { maxSamplesPerGroup: 64, perDocumentLimit: 16 }
  );
  const transformerByLanguage = evaluateNeuralSubwordTransformerGroups(
    tokenizer, transformer, heldOut, item => item.language, { maxSamplesPerGroup: 64, perDocumentLimit: 16 }
  );
  assert.equal(Object.keys(mlpByLanguage).length, 4);
  assert.equal(Object.keys(transformerByLanguage).length, 4);
  assert.ok(Object.values(mlpByLanguage).every(item => item.samples > 0 && Number.isFinite(item.perplexity)));
  assert.ok(Object.values(transformerByLanguage).every(item => item.samples > 0 && Number.isFinite(item.perplexity)));
});
