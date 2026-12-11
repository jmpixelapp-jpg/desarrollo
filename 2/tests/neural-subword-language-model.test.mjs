import test from "node:test";
import assert from "node:assert/strict";
import { trainMultilingualSubwordTokenizer, encodeMultilingualSubwordText } from "../scripts/multilingual-subword-tokenizer.mjs";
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
  assert.ok(model.training.lossByEpoch.every(Number.isFinite));
  const evaluation = evaluateNeuralSubwordLanguageModel(tokenizer, model, heldOut, {
    maxSamples: 256, perDocumentLimit: 64
  });
  assert.ok(evaluation.samples > 0);
  assert.ok(Number.isFinite(evaluation.perplexity));
  assert.ok(evaluation.targetUtf8Bytes > 0);
  assert.ok(Number.isFinite(evaluation.bitsPerByte) && evaluation.bitsPerByte > 0);
  const byteProbeText = "A🙂漢";
  const byteProbeTokens = encodeMultilingualSubwordText(tokenizer, byteProbeText, { addSpecialTokens: false });
  const byteProbe = evaluateNeuralSubwordLanguageModel(tokenizer, model, [{
    text: byteProbeText, language: "zh", variant: "zh", split: "test", sourceId: "utf8-probe"
  }], {
    maxSamples: byteProbeTokens.length + 1, perDocumentLimit: byteProbeTokens.length + 1,
    perLocaleSampleLimit: byteProbeTokens.length + 1
  });
  assert.equal(byteProbe.samples, byteProbeTokens.length + 1);
  assert.equal(byteProbe.targetUtf8Bytes, new TextEncoder().encode(byteProbeText).length);
  assert.ok(Math.abs(byteProbe.bitsPerByte -
    (byteProbe.crossEntropy * byteProbe.samples) /
    (Math.LN2 * byteProbe.targetUtf8Bytes)) < 1e-12);
  const byLanguage = evaluateNeuralSubwordLanguageModelGroups(
    tokenizer, model, heldOut, item => item.language, { maxSamplesPerGroup: 128, perDocumentLimit: 32 }
  );
  assert.equal(Object.keys(byLanguage).length, 4);
  assert.ok(Object.values(byLanguage).every(item =>
    item.targetUtf8Bytes > 0 && Number.isFinite(item.bitsPerByte) && item.bitsPerByte > 0));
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
  assert.ok(evaluation.targetUtf8Bytes > 0);
  assert.ok(Number.isFinite(evaluation.bitsPerByte) && evaluation.bitsPerByte > 0);
  const byteProbeText = "A🙂漢";
  const byteProbeTokens = encodeMultilingualSubwordText(tokenizer, byteProbeText, { addSpecialTokens: false });
  const byteProbe = evaluateNeuralSubwordTransformer(tokenizer, model, [{
    text: byteProbeText, language: "zh", variant: "zh", split: "test", sourceId: "utf8-probe"
  }], {
    maxSamples: byteProbeTokens.length + 1, perDocumentLimit: byteProbeTokens.length + 1,
    perLocaleSampleLimit: byteProbeTokens.length + 1
  });
  assert.equal(byteProbe.samples, byteProbeTokens.length + 1);
  assert.equal(byteProbe.targetUtf8Bytes, new TextEncoder().encode(byteProbeText).length);
  assert.ok(Math.abs(byteProbe.bitsPerByte -
    (byteProbe.crossEntropy * byteProbe.samples) /
    (Math.LN2 * byteProbe.targetUtf8Bytes)) < 1e-12);
  const byLanguage = evaluateNeuralSubwordTransformerGroups(
    tokenizer, model, heldOut, item => item.language, { maxSamplesPerGroup: 128, perDocumentLimit: 32 }
  );
  assert.equal(Object.keys(byLanguage).length, 4);
  assert.ok(Object.values(byLanguage).every(item =>
    item.targetUtf8Bytes > 0 && Number.isFinite(item.bitsPerByte) && item.bitsPerByte > 0));
  const generated = generateNeuralSubwordTransformerText(tokenizer, model, "A traveller", {
    maxTokens: 16, temperature: 0.85, seed: 30121027
  });
  assert.ok(generated.startsWith("A traveller"));
  assert.ok(generated.length > "A traveller".length);
});


test("BPE-MLP and Transformer honor per-document caps and preserve source balance", () => {
  const training = [
    ...Array.from({ length: 25 }, (_, index) => ({
      text: "external sentence text repeated for a stable tokenizer sample " + index,
      language: "en", variant: "en-US", split: "train",
      sourceId: "tatoeba-cc0", sampleLimit: 2
    })),
    ...Array.from({ length: 25 }, (_, index) => ({
      text: "original narrative text repeated for a stable tokenizer sample " + index,
      language: "en", variant: "en-US", split: "train",
      sourceId: "AREA2-DATA30-ORIGINAL-WRITTEN-CORPUS", sampleLimit: 2
    }))
  ];
  const tokenizer = trainMultilingualSubwordTokenizer(training, {
    maxVocabulary: 512, maxMergeOperations: 64, minPairFrequency: 2
  });
  const config = {
    embeddingSize: 8, hiddenSize: 12, contextLength: 4, epochs: 1,
    learningRate: 0.02, maxSamples: 100, perDocumentLimit: 12,
    perLocaleSampleLimit: 128, seed: 20261211
  };
  const mlp = trainNeuralSubwordLanguageModel(tokenizer, training, config);
  const transformer = trainNeuralSubwordTransformer(tokenizer, training, {
    ...config, learningRate: 0.015
  });
  assert.equal(mlp.training.samples, 100);
  assert.equal(transformer.training.samples, 100);
  assert.deepEqual(mlp.training.samplesBySource, {
    "AREA2-DATA30-ORIGINAL-WRITTEN-CORPUS": 50,
    "tatoeba-cc0": 50
  });
  assert.deepEqual(transformer.training.samplesBySource, mlp.training.samplesBySource);
});

test("BPE samplers reject malformed per-document sample limits", () => {
  const training = [{
    text: "this source sample has enough text to tokenize",
    language: "en", variant: "en-US", split: "train",
    sourceId: "tatoeba-cc0", sampleLimit: 0
  }];
  const tokenizer = trainMultilingualSubwordTokenizer(training, {
    maxVocabulary: 512, maxMergeOperations: 32, minPairFrequency: 2
  });
  assert.throws(() => trainNeuralSubwordLanguageModel(tokenizer, training, {
    epochs: 1, maxSamples: 16, perDocumentLimit: 12
  }), /límite de muestreo documental/u);
  assert.throws(() => trainNeuralSubwordTransformer(tokenizer, training, {
    epochs: 1, maxSamples: 16, perDocumentLimit: 12
  }), /límite de muestreo documental/u);
});
