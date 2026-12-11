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
  assert.ok(model.training.lossByEpoch.every(Number.isFinite));
  const evaluation = evaluateNeuralSubwordLanguageModel(tokenizer, model, heldOut, {
    maxSamples: 256, perDocumentLimit: 64
  });
  assert.ok(evaluation.samples > 0);
  assert.ok(Number.isFinite(evaluation.perplexity));
  assert.ok(evaluation.targetUtf8Bytes > 0);
  assert.ok(Number.isFinite(evaluation.bitsPerByte) && evaluation.bitsPerByte > 0);
  assert.ok(Math.abs(evaluation.bitsPerByte -
    (evaluation.crossEntropy * evaluation.samples / Math.LN2 / evaluation.targetUtf8Bytes)) < 1e-12);
  const byLanguage = evaluateNeuralSubwordLanguageModelGroups(
    tokenizer, model, heldOut, item => item.language, { maxSamplesPerGroup: 128, perDocumentLimit: 32 }
  );
  assert.equal(Object.keys(byLanguage).length, 4);
  assert.ok(Object.values(byLanguage).every(item => item.targetUtf8Bytes > 0 &&
    Number.isFinite(item.bitsPerByte) && item.bitsPerByte > 0));
  const byVariant = evaluateNeuralSubwordLanguageModelGroups(
    tokenizer, model, heldOut, item => item.variant, { maxSamplesPerGroup: 128, perDocumentLimit: 32 }
  );
  assert.equal(Object.keys(byVariant).length, 4);
  assert.ok(Object.values(byVariant).every(item => Number.isFinite(item.bitsPerByte) && item.bitsPerByte > 0));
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
  assert.ok(Math.abs(evaluation.bitsPerByte -
    (evaluation.crossEntropy * evaluation.samples / Math.LN2 / evaluation.targetUtf8Bytes)) < 1e-12);
  const byLanguage = evaluateNeuralSubwordTransformerGroups(
    tokenizer, model, heldOut, item => item.language, { maxSamplesPerGroup: 128, perDocumentLimit: 32 }
  );
  assert.equal(Object.keys(byLanguage).length, 4);
  assert.ok(Object.values(byLanguage).every(item => item.targetUtf8Bytes > 0 &&
    Number.isFinite(item.bitsPerByte) && item.bitsPerByte > 0));
  const byVariant = evaluateNeuralSubwordTransformerGroups(
    tokenizer, model, heldOut, item => item.variant, { maxSamplesPerGroup: 128, perDocumentLimit: 32 }
  );
  assert.equal(Object.keys(byVariant).length, 4);
  assert.ok(Object.values(byVariant).every(item => Number.isFinite(item.bitsPerByte) && item.bitsPerByte > 0));
  const generated = generateNeuralSubwordTransformerText(tokenizer, model, "A traveller", {
    maxTokens: 16, temperature: 0.85, seed: 30121027
  });
  assert.ok(generated.startsWith("A traveller"));
  assert.ok(generated.length > "A traveller".length);
});

test("balances BPE MLP and Transformer samples by language, exact variant, source and document", () => {
  const documents = [];
  const spanishVariants = ["es-ES", "es-MX", "es-AR", "es-419", "es-US"];
  for (const variant of spanishVariants) {
    for (let index = 0; index < 10; index += 1) {
      documents.push({
        text: "La viajera encontró una llave cerca del río y abrió la puerta número " + index + ".",
        language: "es", variant, split: "train",
        sourceId: index % 2 === 0 ? "project-original" : "licensed-external",
        documentId: variant + "-" + index
      });
    }
  }
  for (let index = 0; index < 50; index += 1) {
    documents.push({
      text: "The traveller found a silver key beside the river and opened the old door number " + index + ".",
      language: "en", variant: "en-US", split: "train",
      sourceId: "licensed-external", documentId: "en-" + index
    });
  }
  const tokenizer = trainMultilingualSubwordTokenizer(documents, {
    maxVocabulary: 512, maxMergeOperations: 64, minPairFrequency: 2
  });
  const options = {
    embeddingSize: 4, hiddenSize: 8, contextLength: 3, epochs: 1,
    learningRate: 0.02, maxSamples: 200, perDocumentLimit: 2,
    perLocaleSampleLimit: 128, seed: 301211
  };
  const mlp = trainNeuralSubwordLanguageModel(tokenizer, documents, options);
  const transformer = trainNeuralSubwordTransformer(tokenizer, documents, options);
  const expectedLanguages = { en: 100, es: 100 };
  assert.deepEqual(mlp.training.samplesByLanguage, expectedLanguages);
  assert.deepEqual(transformer.training.samplesByLanguage, expectedLanguages);
  assert.deepEqual(mlp.training.documentsByLanguage, { en: 50, es: 50 });
  assert.deepEqual(transformer.training.documentsByLanguage, { en: 50, es: 50 });
  assert.equal(mlp.training.documentsByLocale["en/en-US"], 50);
  assert.equal(transformer.training.documentsByLocale["en/en-US"], 50);
  for (const variant of spanishVariants) {
    assert.equal(mlp.training.documentsByLocale["es/" + variant], 10);
    assert.equal(transformer.training.documentsByLocale["es/" + variant], 10);
  }
  assert.equal(mlp.training.minimumPerLanguageSampleQuota, 50);
  assert.equal(transformer.training.minimumPerLanguageSampleQuota, 50);
  assert.equal(mlp.training.languageSampleAllocationPolicy,
    "sqrt-capacity-with-half-language-share-minimum-v2");
  assert.equal(transformer.training.languageSampleAllocationPolicy,
    "sqrt-capacity-with-half-language-share-minimum-v2");
  const expectedLocales = {
    "en/en-US": 100,
    ...Object.fromEntries(spanishVariants.map(variant => ["es/" + variant, 20]))
  };
  assert.deepEqual(mlp.training.samplesByLocale, expectedLocales);
  assert.deepEqual(transformer.training.samplesByLocale, expectedLocales);
  assert.deepEqual(mlp.training.samplesByLocaleAndSource, transformer.training.samplesByLocaleAndSource);
  for (const variant of spanishVariants) {
    assert.equal(mlp.training.samplesByLocaleAndSource["es/" + variant + "|licensed-external"], 10);
    assert.equal(mlp.training.samplesByLocaleAndSource["es/" + variant + "|project-original"], 10);
  }
  assert.equal(mlp.training.samples, 200);
  assert.equal(transformer.training.samples, 200);
  assert.match(mlp.training.samplingStrategy, /language-variant-source-document/u);
  assert.match(transformer.training.samplingStrategy, /language-variant-source-document/u);
});
