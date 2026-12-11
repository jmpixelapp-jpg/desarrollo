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
    ["en", "en", "The author opened the old door and found a letter inside. ".repeat(80)],
    ["es", "es", "La autora abrió la puerta antigua y encontró una carta dentro. ".repeat(80)],
    ["zh", "zh", "作者打开了旧门，发现里面有一封信。".repeat(80)],
    ["ko", "ko", "작가는 오래된 문을 열고 안에서 편지를 발견했다. ".repeat(80)]
  ];
  for (const [language, variant, text] of texts) {
    train.push({ language, variant, text, split: "train", sourceId: "fixture" });
    heldOut.push({ language, variant, text: text + text, split: "test", sourceId: "fixture-test" });
  }
  const tokenizer = trainMultilingualSubwordTokenizer(train, {
    maxVocabulary: 400, maxMergeOperations: 8, minPairFrequency: 2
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
  const byLanguage = evaluateNeuralSubwordLanguageModelGroups(
    tokenizer, model, heldOut, item => item.language, { maxSamplesPerGroup: 128, perDocumentLimit: 32 }
  );
  assert.equal(Object.keys(byLanguage).length, 4);
  assert.ok(Object.values(byLanguage).every(metric => metric.samples === 32),
    "language calibration must consume the configured per-document evaluation depth");
  const byVariant = evaluateNeuralSubwordLanguageModelGroups(
    tokenizer, model, heldOut, item => item.variant, { maxSamplesPerGroup: 128, perDocumentLimit: 32 }
  );
  assert.equal(Object.keys(byVariant).length, 4);
  assert.ok(Object.values(byVariant).every(metric => metric.samples === 32),
    "variant calibration must consume more than the previous eight-sample default");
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
    ["en", "en", "A traveller entered the house and discovered a hidden letter. ".repeat(80)],
    ["es", "es", "Una viajera entró en la casa y descubrió una carta escondida. ".repeat(80)],
    ["zh", "zh", "旅人走进房子，发现了一封隐藏的信。".repeat(80)],
    ["ko", "ko", "여행자는 집에 들어가 숨겨진 편지를 발견했다. ".repeat(80)]
  ];
  for (const [language, variant, text] of texts) {
    train.push({ language, variant, text, split: "train", sourceId: "fixture" });
    heldOut.push({ language, variant, text: text + text, split: "test", sourceId: "fixture-test" });
  }
  const tokenizer = trainMultilingualSubwordTokenizer(train, {
    maxVocabulary: 400, maxMergeOperations: 8, minPairFrequency: 2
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
  const byLanguage = evaluateNeuralSubwordTransformerGroups(
    tokenizer, model, heldOut, item => item.language, { maxSamplesPerGroup: 128, perDocumentLimit: 32 }
  );
  assert.equal(Object.keys(byLanguage).length, 4);
  assert.ok(Object.values(byLanguage).every(metric => metric.samples === 32),
    "Transformer language calibration must consume the configured evaluation depth");
  const byVariant = evaluateNeuralSubwordTransformerGroups(
    tokenizer, model, heldOut, item => item.variant, { maxSamplesPerGroup: 128, perDocumentLimit: 32 }
  );
  assert.equal(Object.keys(byVariant).length, 4);
  assert.ok(Object.values(byVariant).every(metric => metric.samples === 32),
    "Transformer variant calibration must consume more than the previous eight-sample default");
  const generated = generateNeuralSubwordTransformerText(tokenizer, model, "A traveller", {
    maxTokens: 16, temperature: 0.85, seed: 30121027
  });
  assert.ok(generated.startsWith("A traveller"));
  assert.ok(generated.length > "A traveller".length);
});


test("DATA-30 scores BPE and Transformer cross-entropy per actual UTF-8 byte", () => {
  const trainingText = "旅行者は古い家を開け、隠された手紙を見つけた。".repeat(80);
  const train = [{ language: "ja", variant: "ja", text: trainingText, split: "train", sourceId: "fixture-train" }];
  const heldText = "🚀日本語の未知文字も正しく符号化する。";
  const heldOut = [{ language: "ja", variant: "ja", text: heldText, split: "test", sourceId: "fixture-test" }];
  const tokenizer = trainMultilingualSubwordTokenizer(train, {
    // Keep several real BPE merges while preserving enough independent contexts
    // for the tiny test model's minimum 100-sample training gate.
    maxVocabulary: 400, maxMergeOperations: 8, minPairFrequency: 2
  });
  const shared = {
    embeddingSize: 4, hiddenSize: 8, contextLength: 3, epochs: 1,
    maxSamples: 512, perDocumentLimit: 256, perLocaleSampleLimit: 512, seed: 30121126
  };
  const mlp = trainNeuralSubwordLanguageModel(tokenizer, train, { ...shared, learningRate: 0.02 });
  const transformer = trainNeuralSubwordTransformer(tokenizer, train, { ...shared, learningRate: 0.01 });
  const expectedBytes = new TextEncoder().encode(heldText).length;
  const options = { maxSamples: 10000, perDocumentLimit: 10000, perLocaleSampleLimit: 10000 };
  const mlpMetrics = evaluateNeuralSubwordLanguageModel(tokenizer, mlp, heldOut, options);
  const transformerMetrics = evaluateNeuralSubwordTransformer(tokenizer, transformer, heldOut, options);
  assert.equal(mlpMetrics.targetUtf8Bytes, expectedBytes);
  assert.equal(transformerMetrics.targetUtf8Bytes, expectedBytes);
  assert.ok(Number.isFinite(mlpMetrics.bitsPerByte) && mlpMetrics.bitsPerByte > 0);
  assert.ok(Number.isFinite(transformerMetrics.bitsPerByte) && transformerMetrics.bitsPerByte > 0);
});


test("DATA-30 raises usable BPE samples when per-document token positions increase", () => {
  const train = [];
  const subjects = ["archivist", "traveller", "researcher", "student", "engineer", "farmer",
    "navigator", "teacher", "gardener", "writer", "cartographer", "physician"];
  const verbs = ["examined", "recorded", "discovered", "compared", "described", "measured",
    "repaired", "collected", "translated", "organized", "investigated", "mapped"];
  const objects = ["the coastal archive", "an ancient bridge", "a mountain village",
    "the public library", "a railway station", "the river crossing", "a local workshop",
    "the market square", "a scientific notebook", "the northern harbour", "a stone garden",
    "the community museum"];
  const text = Array.from({ length: 160 }, (_, index) =>
    "At record " + index + ", the " + subjects[index % subjects.length] + " " +
    verbs[(index * 5) % verbs.length] + " " + objects[(index * 7) % objects.length] +
    " and wrote a detailed account for the next generation."
  ).join(" ");
  const variants = {
    en: ["en", "en-US", "en-GB"],
    es: ["es", "es-ES", "es-MX"]
  };
  for (const [language, locales] of Object.entries(variants)) {
    for (const locale of locales) {
      for (const sourceId of ["owned-original", "licensed-cc0"]) {
        train.push({ language, variant: locale, text, split: "train", sourceId });
      }
    }
  }
  const tokenizer = trainMultilingualSubwordTokenizer(train, {
    maxVocabulary: 400, maxMergeOperations: 8, minPairFrequency: 2
  });
  const shared = {
    embeddingSize: 4, hiddenSize: 8, contextLength: 3, epochs: 1, learningRate: 0.02,
    maxSamples: 6000, perLocaleSampleLimit: 512, perLanguageSampleLimit: 3000, seed: 30121128
  };
  const low = trainNeuralSubwordLanguageModel(tokenizer, train, {
    ...shared, perDocumentLimit: 12, seed: 30121129
  });
  const high = trainNeuralSubwordLanguageModel(tokenizer, train, {
    ...shared, perDocumentLimit: 64, seed: 30121129
  });
  assert.deepEqual(low.training.documentsByLanguage, { en: 6, es: 6 });
  assert.deepEqual(high.training.documentsByLanguage, { en: 6, es: 6 });
  assert.equal(low.training.commonLanguageSampleQuota, 72);
  assert.equal(high.training.commonLanguageSampleQuota, 384);
  assert.deepEqual(low.training.availableSamplesByLanguage, { en: 72, es: 72 });
  assert.deepEqual(high.training.availableSamplesByLanguage, { en: 384, es: 384 });
  assert.equal(low.training.samples, 144);
  assert.equal(high.training.samples, 768);
  assert.deepEqual(high.training.perLocaleSampleQuotasByLanguage, { en: 512, es: 512 });
  assert.deepEqual(high.training.samplesByLanguage, { en: 384, es: 384 });
});

test("DATA-30 limits the BPE training budget equally by base language and distributes it across exact variants", () => {
  const train = [];
  const text = "A writer opens an archive, reads a letter, and records the discovery. ".repeat(6);
  const variants = {
    en: ["en", "en-US", "en-GB", "en-AU"],
    es: ["es", "es-ES"]
  };
  for (const [language, locales] of Object.entries(variants)) {
    for (const locale of locales) {
      for (const sourceId of ["owned-original", "external-cc0"]) {
        for (let copy = 0; copy < 2; copy += 1) {
          train.push({ language, variant: locale, text: text + copy, split: "train", sourceId });
        }
      }
    }
  }
  const tokenizer = trainMultilingualSubwordTokenizer(train, {
    maxVocabulary: 400, maxMergeOperations: 40, minPairFrequency: 2
  });
  const model = trainNeuralSubwordLanguageModel(tokenizer, train, {
    embeddingSize: 4, hiddenSize: 8, contextLength: 3, epochs: 1, learningRate: 0.02,
    maxSamples: 200, perDocumentLimit: 24, perLocaleSampleLimit: 64,
    perLanguageSampleLimit: 50, seed: 30121127
  });
  assert.deepEqual(model.training.samplesByLanguage, { en: 50, es: 50 });
  assert.equal(model.training.samples, 100);
  assert.equal(model.training.commonLanguageSampleQuota, 50);
  assert.ok(model.training.availableSamplesByLanguage.en >= 50);
  assert.ok(model.training.availableSamplesByLanguage.es >= 50);
  assert.deepEqual(model.training.documentsByLanguage, { en: 16, es: 8 });
  assert.deepEqual(model.training.perLocaleSampleQuotasByLanguage, { en: 13, es: 25 });
  assert.equal(Object.keys(model.training.samplesByLocale).length, 6);
  for (const count of Object.values(model.training.samplesByLocale)) assert.ok(count > 0);
  for (const locale of Object.keys(model.training.samplesByLocale)) {
    const sourceCounts = Object.entries(model.training.samplesByLocaleAndSource)
      .filter(([key]) => key.startsWith(locale + "|"))
      .map(([, count]) => count);
    assert.equal(sourceCounts.length, 2);
    assert.ok(Math.abs(sourceCounts[0] - sourceCounts[1]) <= 1,
      "sources should stay interleaved within each exact locale");
  }
});


test("DATA-30 scales the BPE window budget evenly across all 30 languages and 97 exact variants", () => {
  const languages = [
    "ar", "bn", "cs", "da", "de", "el", "en", "es", "fa", "fr",
    "he", "hi", "id", "it", "ja", "ko", "nl", "no", "pl", "pt",
    "ro", "ru", "sv", "ta", "th", "tr", "uk", "ur", "vi", "zh"
  ];
  const train = [];
  for (const [languageIndex, language] of languages.entries()) {
    const variantCount = languageIndex < 7 ? 4 : 3;
    for (let variantIndex = 0; variantIndex < variantCount; variantIndex += 1) {
      const variant = variantIndex === 0 ? language : language + "-x-" + (variantIndex + 1);
      for (let documentIndex = 0; documentIndex < 2; documentIndex += 1) {
        train.push({
          language,
          variant,
          split: "train",
          sourceId: "DATA30-OWNED-ORIGINAL",
          text: ("A project-authored multilingual training passage for locale " +
            variant + " records an event, its cause, the people involved and the result. ")
            .repeat(20) + documentIndex
        });
      }
    }
  }
  const tokenizer = trainMultilingualSubwordTokenizer(train, {
    maxVocabulary: 512, maxMergeOperations: 8, minPairFrequency: 2
  });
  const model = trainNeuralSubwordLanguageModel(tokenizer, train, {
    embeddingSize: 4, hiddenSize: 8, contextLength: 3, epochs: 1,
    learningRate: 0.02, maxSamples: 600, perDocumentLimit: 96,
    perLocaleSampleLimit: 20, perLanguageSampleLimit: 20, seed: 30121211
  });
  assert.equal(model.training.samples, 600);
  assert.equal(model.training.languages.length, 30);
  assert.equal(model.training.variants.length, 97);
  assert.equal(Object.keys(model.training.samplesByLanguage).length, 30);
  assert.equal(Object.keys(model.training.samplesByLocale).length, 97);
  assert.deepEqual(new Set(Object.values(model.training.samplesByLanguage)), new Set([20]));
  assert.ok(Object.values(model.training.samplesByLocale).every(count => count > 0));
  assert.equal(model.training.configuredPerDocumentSampleLimit, 96);
  assert.equal(model.training.configuredPerLanguageSampleLimit, 20);
});


test("DATA-30 BPE sampler enforces source-provided per-document sampleLimit", () => {
  const train = [];
  for (const language of ["bn", "hi"]) {
    for (let documentIndex = 0; documentIndex < 20; documentIndex += 1) {
      train.push({
        language,
        variant: language,
        split: "train",
        sourceId: "licensed-cc0",
        sampleLimit: 8,
        text: ("A long source passage for language " + language +
          " describes a public event, its sequence, the people involved, its cause and outcome. ")
          .repeat(30) + documentIndex
      });
    }
  }
  const tokenizer = trainMultilingualSubwordTokenizer(train, {
    maxVocabulary: 512, maxMergeOperations: 8, minPairFrequency: 2
  });
  const model = trainNeuralSubwordLanguageModel(tokenizer, train, {
    embeddingSize: 4, hiddenSize: 8, contextLength: 3, epochs: 1,
    learningRate: 0.02, maxSamples: 400, perDocumentLimit: 96,
    perLocaleSampleLimit: 256, perLanguageSampleLimit: 200, seed: 30121212
  });
  assert.equal(model.training.configuredPerDocumentSampleLimit, 96);
  assert.deepEqual(model.training.availableSamplesByLanguage, { bn: 160, hi: 160 });
  assert.deepEqual(model.training.samplesByLanguage, { bn: 160, hi: 160 });
  assert.equal(model.training.samples, 320);
  assert.deepEqual(model.training.samplesBySource, { "licensed-cc0": 320 });
});

test("weighted BPE-MLP and Transformer allocate more CC0 windows within the same fixed locale budget", () => {
  const train = [
    ...Array.from({ length: 20 }, (_, index) => ({
      text: ("Project original sentence " + index + " contains stable character contexts. ").repeat(8),
      language: "en", variant: "en", split: "train",
      sourceId: "project-original", sampleLimit: 10
    })),
    ...Array.from({ length: 20 }, (_, index) => ({
      text: ("Tatoeba CC0 sentence " + index + " contains stable character contexts. ").repeat(8),
      language: "en", variant: "en", split: "train",
      sourceId: "tatoeba-cc0", sampleLimit: 10
    }))
  ];
  const tokenizer = trainMultilingualSubwordTokenizer(train, {
    maxVocabulary: 400, maxMergeOperations: 8, minPairFrequency: 2
  });
  const common = {
    embeddingSize: 4, hiddenSize: 8, contextLength: 3, epochs: 1,
    maxSamples: 100, perDocumentLimit: 10, perLocaleSampleLimit: 100,
    perLanguageSampleLimit: 100, seed: 30121131,
    sourceSampleWeights: { "tatoeba-cc0": 4 }
  };
  const mlp = trainNeuralSubwordLanguageModel(tokenizer, train, {
    ...common, learningRate: 0.02
  });
  const transformer = trainNeuralSubwordTransformer(tokenizer, train, {
    ...common, learningRate: 0.01
  });
  for (const model of [mlp, transformer]) {
    assert.equal(model.training.samples, 100);
    assert.deepEqual(model.training.samplesBySource, {
      "project-original": 20, "tatoeba-cc0": 80
    });
    assert.equal(model.training.samplesByLocale["en/en"], 100);
    assert.equal(model.training.sourceSampleWeights["tatoeba-cc0"], 4);
    assert.equal(new Set([
      ...train.filter(row => row.sourceId === "project-original"),
      ...train.filter(row => row.sourceId === "tatoeba-cc0")
    ]).size, 40);
    assert.ok(model.training.lossByEpoch.every(Number.isFinite));
  }
  assert.deepEqual(mlp.training.samplesByLocaleAndSource, transformer.training.samplesByLocaleAndSource);
});
