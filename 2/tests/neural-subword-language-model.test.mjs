import test from "node:test";
import assert from "node:assert/strict";
import { trainMultilingualSubwordTokenizer } from "../scripts/multilingual-subword-tokenizer.mjs";
import {
  encodeNeuralSubwordTrainingDocuments,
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


test("BPE-MLP and Transformer respect source-specific per-document sample limits", () => {
  const train = Array.from({ length: 16 }, (_, index) => ({
    language: "en",
    variant: "en",
    text: ("Wikipedia source sample " + index +
      " contains a distinct article introduction with enough words for subword training. ").repeat(24),
    split: "train",
    sourceId: "wikimedia-wikipedia",
    sampleLimit: 8
  }));
  const tokenizer = trainMultilingualSubwordTokenizer(train, {
    maxVocabulary: 512, maxMergeOperations: 16, minPairFrequency: 2
  });
  const encoded = encodeNeuralSubwordTrainingDocuments(tokenizer, train);
  assert.ok(encoded.every(item => item.sampleLimit === 8));
  const options = {
    embeddingSize: 4, hiddenSize: 8, contextLength: 3, epochs: 1,
    learningRate: 0.02, maxSamples: 256, perDocumentLimit: 64,
    perLocaleSampleLimit: 256, perLanguageSampleLimit: 256, seed: 30121401
  };
  const mlp = trainNeuralSubwordLanguageModel(tokenizer, train, {
    ...options, encodedDocuments: encoded
  });
  const transformer = trainNeuralSubwordTransformer(tokenizer, train, {
    ...options, encodedDocuments: encoded
  });
  assert.equal(mlp.training.samples, 128);
  assert.equal(transformer.training.samples, 128);
  assert.equal(mlp.training.samplesBySource["wikimedia-wikipedia"], 128);
  assert.equal(transformer.training.samplesBySource["wikimedia-wikipedia"], 128);
  const mismatched = encoded.map(item => ({ ...item }));
  mismatched[0].sampleLimit = 64;
  assert.throws(() => trainNeuralSubwordLanguageModel(tokenizer, train, {
    ...options, encodedDocuments: mismatched
  }), /no corresponde/u);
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


test("BPE MLP and Transformer balance licensed feeds against project shards per base language", () => {
  const train = [];
  const variants = {
    en: ["en", "en-GB", "en-US"],
    es: ["es", "es-ES"]
  };
  const projectSources = [
    "AREA2-DATA30-TEST-PROJECT-SOURCE",
    "AREA2-DATA92-TEST-PROJECT-SOURCE",
    "AREA2-DATA93-TEST-PROJECT-SOURCE",
    "AREA2-DATA94-TEST-PROJECT-SOURCE"
  ];
  const sentences = {
    en: "The community archive preserves a record and a careful account of the event. ",
    es: "El archivo comunitario conserva un registro y un relato cuidadoso del suceso. "
  };
  for (const [language, tags] of Object.entries(variants)) {
    for (const variant of tags) {
      const sourceIds = variant === language
        ? [...projectSources, "tatoeba-cc0"]
        : projectSources;
      for (const sourceId of sourceIds) {
        for (let index = 0; index < 8; index += 1) {
          train.push({
            language, variant,
            text: (sentences[language] + sourceId + " independent record " + index + ". ").repeat(24),
            split: "train", sourceId
          });
        }
      }
    }
  }
  const tokenizer = trainMultilingualSubwordTokenizer(train, {
    maxVocabulary: 512, maxMergeOperations: 16, minPairFrequency: 2
  });
  const options = {
    embeddingSize: 4, hiddenSize: 8, contextLength: 3, epochs: 1,
    maxSamples: 100, perDocumentLimit: 12, perLocaleSampleLimit: 32,
    perLanguageSampleLimit: 50, balanceSourceFamilies: true, seed: 30121213
  };
  const models = [
    trainNeuralSubwordLanguageModel(tokenizer, train, { ...options, learningRate: 0.02 }),
    trainNeuralSubwordTransformer(tokenizer, train, { ...options, learningRate: 0.01 })
  ];
  for (const model of models) {
    assert.deepEqual(model.training.samplesByLanguage, { en: 50, es: 50 });
    assert.equal(Object.values(model.training.samplesBySourceFamily)
      .reduce((sum, count) => sum + count, 0), 100);
    assert.ok(Math.abs(model.training.samplesBySourceFamily["licensed-external"] -
      model.training.samplesBySourceFamily["project-original"]) <= 4,
    "family totals may differ by at most one odd locale quota per base language");
    assert.equal(model.training.sourceFamilyBalancing, true);
    assert.match(model.training.samplingStrategy, /source-family/u);
    for (const language of ["en", "es"]) {
      const byFamily = new Map();
      for (const [key, count] of Object.entries(model.training.samplesByLocaleAndSourceFamily)) {
        const locale = key.slice(0, key.indexOf("|"));
        if (locale.slice(0, locale.indexOf("/")) !== language) continue;
        const family = key.slice(key.indexOf("|") + 1);
        byFamily.set(family, (byFamily.get(family) ?? 0) + count);
      }
      assert.equal([...byFamily.values()].reduce((sum, count) => sum + count, 0), 50);
      assert.ok(Math.abs((byFamily.get("licensed-external") ?? 0) -
        (byFamily.get("project-original") ?? 0)) <= 2);
    }
  }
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


test("DATA-30 shares one validated BPE encoding cache across MLP and Transformer without changing training", () => {
  const train = [
    { language: "en", variant: "en", text: "The archive preserves a careful account of the old bridge. ".repeat(30), split: "train", sourceId: "AREA2-DATA30-TEST-PROJECT-SOURCE" },
    { language: "es", variant: "es", text: "El archivo conserva un relato cuidadoso del puente antiguo. ".repeat(30), split: "train", sourceId: "tatoeba-cc0" }
  ];
  const tokenizer = trainMultilingualSubwordTokenizer(train, {
    maxVocabulary: 400, maxMergeOperations: 8, minPairFrequency: 2
  });
  const encodedDocuments = encodeNeuralSubwordTrainingDocuments(tokenizer, train);
  assert.equal(encodedDocuments.length, train.length);
  assert.ok(encodedDocuments.every(item => item.tokenIds.length === item.tokenByteLengths.length));
  const shared = {
    embeddingSize: 4, hiddenSize: 8, contextLength: 3, epochs: 1,
    maxSamples: 256, perDocumentLimit: 64, perLocaleSampleLimit: 64, seed: 991
  };
  for (const [trainModel, learningRate] of [
    [trainNeuralSubwordLanguageModel, 0.02],
    [trainNeuralSubwordTransformer, 0.01]
  ]) {
    const regular = trainModel(tokenizer, train, { ...shared, learningRate, balanceSourceFamilies: true });
    const cached = trainModel(tokenizer, train, {
      ...shared, learningRate, balanceSourceFamilies: true, encodedDocuments
    });
    assert.deepEqual(cached.training, regular.training);
    assert.deepEqual(cached.embeddings, regular.embeddings);
    assert.deepEqual(cached.outputWeights, regular.outputWeights);
    assert.deepEqual(cached.outputBias, regular.outputBias);
    assert.deepEqual(cached.training.lossByEpoch, regular.training.lossByEpoch);
  }
  assert.throws(() => trainNeuralSubwordLanguageModel(tokenizer, train, {
    ...shared, encodedDocuments: encodedDocuments.slice(1)
  }), /número de documentos/u);
  const mismatched = encodedDocuments.map(item => ({ ...item }));
  mismatched[0].text = "different source";
  assert.throws(() => trainNeuralSubwordTransformer(tokenizer, train, {
    ...shared, encodedDocuments: mismatched
  }), /no corresponde/u);
});

test("DATA-30 BPE MLP reutiliza buffers sin filtrar estado temporal ni perder determinismo", () => {
  const train = [
    { language: "en", variant: "en", text: "A careful reader opens the archive and records each finding. ".repeat(48), split: "train", sourceId: "unspecified" },
    { language: "es", variant: "es", text: "Una lectora cuidadosa abre el archivo y registra cada hallazgo. ".repeat(48), split: "train", sourceId: "unspecified" },
    { language: "zh", variant: "zh", text: "细心的读者打开档案并记录每一项发现。".repeat(48), split: "train", sourceId: "unspecified" }
  ];
  const tokenizer = trainMultilingualSubwordTokenizer(train, {
    maxVocabulary: 400, maxMergeOperations: 8, minPairFrequency: 2
  });
  const options = {
    embeddingSize: 4, hiddenSize: 8, contextLength: 3, epochs: 2,
    learningRate: 0.02, maxSamples: 256, perDocumentLimit: 64,
    perLocaleSampleLimit: 64, seed: 30121313
  };
  const first = trainNeuralSubwordLanguageModel(tokenizer, train, options);
  const second = trainNeuralSubwordLanguageModel(tokenizer, train, options);
  assert.deepEqual(second, first, "same data and seed must produce identical model weights and receipts");
  assert.deepEqual(Object.keys(first).sort(), [
    "architecture", "config", "contextLength", "embeddingSize", "embeddings",
    "format", "hiddenSize", "inputBias", "inputWeights", "outputBias",
    "outputWeights", "tokenizerVersion", "training", "version", "vocabularySize"
  ].sort(), "temporary forward and gradient workspaces must remain outside the serialized model");
  assert.ok(first.training.lossByEpoch.every(Number.isFinite));
});

test("DATA-30 Transformer reutiliza buffers de activación y gradiente sin alterar el determinismo ni el checkpoint", () => {
  const texts = [
    ["en", "en", "The archivist opened the old coastal archive and recorded every letter. "],
    ["es", "es", "La archivera abrió el antiguo archivo costero y registró cada carta. "],
    ["zh", "zh", "档案管理员打开古老的海岸档案馆，仔细记录每一封信。"],
    ["ko", "ko", "기록 관리자는 오래된 해안 기록 보관소를 열고 모든 편지를 주의 깊게 기록했다. "]
  ];
  const train = [];
  for (const [language, variant, sentence] of texts) {
    for (let index = 0; index < 8; index += 1) {
      train.push({
        language, variant, split: "train", sourceId: "wikimedia-wikipedia",
        sampleLimit: 16, text: (sentence + "Record " + index + ". ").repeat(24)
      });
    }
  }
  const tokenizer = trainMultilingualSubwordTokenizer(train, {
    maxVocabulary: 400, maxMergeOperations: 12, minPairFrequency: 2
  });
  const options = {
    embeddingSize: 4, hiddenSize: 8, contextLength: 3, epochs: 1,
    learningRate: 0.015, maxSamples: 256, perDocumentLimit: 16,
    perLocaleSampleLimit: 128, perLanguageSampleLimit: 64,
    seed: 30121415
  };
  const first = trainNeuralSubwordTransformer(tokenizer, train, options);
  const second = trainNeuralSubwordTransformer(tokenizer, train, options);
  assert.deepEqual(second, first, "same data and seed must reproduce all Transformer weights and receipts");
  assert.equal(first.training.samplesBySource["wikimedia-wikipedia"], 256);
  assert.deepEqual(Object.keys(first).sort(), [
    "architecture", "config", "contextLength", "embeddingSize", "embeddings",
    "feedForwardBias", "feedForwardIn", "feedForwardOut", "feedForwardOutBias",
    "format", "hiddenSize", "keyWeights", "outputBias", "outputWeights",
    "positionEmbeddings", "queryWeights", "tokenizerVersion", "training",
    "valueWeights", "version", "vocabularySize"
  ].sort(), "temporary activation and gradient buffers must remain outside the serialized model");
  assert.ok(first.training.lossByEpoch.every(Number.isFinite));
});
