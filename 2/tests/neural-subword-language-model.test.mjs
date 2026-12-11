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
  generateNeuralSubwordTransformerText,
  assertSubwordExternalSourcesUsed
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


test("DATA-30 reallocates sample budget from sparse locales without breaking round-robin balance", () => {
  const train = [{
    language: "en", variant: "en",
    text: "alpha beta gamma delta epsilon zeta eta theta iota kappa lambda mu",
    split: "train", sourceId: "project-original"
  }];
  for (let index = 0; index < 20; index += 1) {
    train.push({
      language: "es", variant: "es",
      text: "la puerta antigua contiene una carta y una nota adicional ".repeat(2),
      split: "train", sourceId: "tatoeba-cc0"
    });
    train.push({
      language: "fr", variant: "fr",
      text: "la porte ancienne contient une lettre et une note supplémentaire ".repeat(2),
      split: "train", sourceId: "wikimedia-wikisource"
    });
  }

  const tokenizer = trainMultilingualSubwordTokenizer(train, {
    maxVocabulary: 384, maxMergeOperations: 24, minPairFrequency: 2
  });
  const model = trainNeuralSubwordLanguageModel(tokenizer, train, {
    embeddingSize: 4, hiddenSize: 8, contextLength: 3, epochs: 1,
    learningRate: 0.02, maxSamples: 120, perDocumentLimit: 5,
    perLocaleSampleLimit: 64, seed: 301211
  });

  const byLocale = model.training.samplesByLocale;
  assert.equal(model.training.samples, 120,
    "the sampler must use the available global budget after reallocating sparse-locale quota");
  assert.equal(byLocale["en/en"], 5,
    "the sparse locale must contribute all of its available samples and no synthetic padding");
  assert.equal(byLocale["es/es"] + byLocale["fr/fr"], 115);
  assert.ok(Math.abs(byLocale["es/es"] - byLocale["fr/fr"]) <= 1,
    "remaining locales must stay balanced while the global cap is filled");
  assert.equal(
    model.training.samplingStrategy,
    "round-robin-by-locale-with-underfilled-quota-reallocation-and-source-interleave-bpe-v2"
  );
  assert.equal(
    Object.values(model.training.samplesByLocaleAndSource).reduce((sum, count) => sum + count, 0),
    model.training.samples
  );
});


test("DATA-30 reports exact UTF-8 target bytes for BPE and Transformer, including byte fallback", () => {
  const trainingText = "the multilingual author writes a careful note about language and evidence. ".repeat(24);
  const train = [{
    language: "en", variant: "en", text: trainingText,
    split: "train", sourceId: "project-original"
  }];
  const tokenizer = trainMultilingualSubwordTokenizer(train, {
    maxVocabulary: 384, maxMergeOperations: 24, minPairFrequency: 2
  });
  const mlp = trainNeuralSubwordLanguageModel(tokenizer, train, {
    embeddingSize: 4, hiddenSize: 8, contextLength: 3, epochs: 1,
    learningRate: 0.02, maxSamples: 180, perDocumentLimit: 180,
    perLocaleSampleLimit: 180, seed: 301212
  });
  const transformer = trainNeuralSubwordTransformer(tokenizer, train, {
    embeddingSize: 4, hiddenSize: 8, contextLength: 3, epochs: 1,
    learningRate: 0.01, maxSamples: 180, perDocumentLimit: 180,
    perLocaleSampleLimit: 180, seed: 301213
  });

  const probeText = "日本語の鍵🧪é";
  const heldOut = [{
    language: "ja", variant: "ja", text: probeText,
    split: "test", sourceId: "held-out-unseen-script"
  }];
  const expectedBytes = new TextEncoder().encode(probeText).length;
  const options = {
    maxSamples: 512, perDocumentLimit: 512, perLocaleSampleLimit: 512
  };

  const mlpMetrics = evaluateNeuralSubwordLanguageModel(tokenizer, mlp, heldOut, options);
  const transformerMetrics = evaluateNeuralSubwordTransformer(tokenizer, transformer, heldOut, options);

  assert.equal(mlpMetrics.targetUtf8Bytes, expectedBytes);
  assert.equal(transformerMetrics.targetUtf8Bytes, expectedBytes);
  assert.ok(Number.isFinite(mlpMetrics.bitsPerByte) && mlpMetrics.bitsPerByte > 0);
  assert.ok(Number.isFinite(transformerMetrics.bitsPerByte) && transformerMetrics.bitsPerByte > 0);
  assert.ok(Math.abs(mlpMetrics.bitsPerByte -
    (mlpMetrics.crossEntropy * mlpMetrics.samples / Math.LN2 / expectedBytes)) < 1e-12);
  assert.ok(Math.abs(transformerMetrics.bitsPerByte -
    (transformerMetrics.crossEntropy * transformerMetrics.samples / Math.LN2 / expectedBytes)) < 1e-12);
});


test("DATA-30 external source gate requires every admitted dataset to contribute training samples", () => {
  const result = assertSubwordExternalSourcesUsed(
    ["tatoeba-cc0", "wikimedia-wikisource", "tatoeba-cc0"],
    {
      "AREA2-DATA30-ORIGINAL-WRITTEN-CORPUS": 100,
      "tatoeba-cc0": 23,
      "wikimedia-wikisource": 41
    }
  );
  assert.deepEqual(result, {
    admittedExternalSourceIds: ["tatoeba-cc0", "wikimedia-wikisource"],
    externalSamplesBySource: {
      "tatoeba-cc0": 23,
      "wikimedia-wikisource": 41
    },
    allAdmittedExternalSourcesUsed: true
  });
});

test("DATA-30 external source gate blocks an admitted corpus with zero gradient samples", () => {
  assert.throws(() => assertSubwordExternalSourcesUsed(
    ["tatoeba-cc0", "wikimedia-wikisource"],
    { "tatoeba-cc0": 23, "wikimedia-wikisource": 0 }
  ), /wikimedia-wikisource/u);
  assert.throws(() => assertSubwordExternalSourcesUsed(
    ["tatoeba-cc0"],
    { "tatoeba-cc0": -1 }
  ), /entero no negativo/u);
});

test("DATA-30 external source gate treats an explicit original-only smoke as an empty valid set", () => {
  assert.deepEqual(
    assertSubwordExternalSourcesUsed([], { "AREA2-DATA30-ORIGINAL-WRITTEN-CORPUS": 500 }),
    { admittedExternalSourceIds: [], externalSamplesBySource: {}, allAdmittedExternalSourcesUsed: true }
  );
});
