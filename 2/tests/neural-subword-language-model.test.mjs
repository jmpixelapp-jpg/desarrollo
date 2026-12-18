import test from "node:test";
import assert from "node:assert/strict";
import { trainMultilingualSubwordTokenizer } from "../scripts/multilingual-subword-tokenizer.mjs";
import {
  encodeNeuralSubwordTrainingDocuments,
  summarizeNeuralSubwordEncodingCoverage,
  trainNeuralSubwordLanguageModel,
  evaluateNeuralSubwordLanguageModel,
  evaluateNeuralSubwordLanguageModelGroups,
  generateNeuralSubwordText,
  trainNeuralSubwordTransformer,
  evaluateNeuralSubwordTransformer,
  evaluateNeuralSubwordTransformerGroups,
  generateNeuralSubwordTransformerText,
  measureGlobalGradientClip
} from "../scripts/neural-subword-language-model.mjs";

test("global Transformer gradient clipping uses one finite norm and preserves relative layer scale", () => {
  const first = new Float64Array([3, 4]);
  const second = new Float64Array([0, 12]);
  const result = measureGlobalGradientClip([first, second], 6.5);
  assert.equal(result.gradientNorm, 13);
  assert.equal(result.clipScale, 0.5);
  assert.equal(result.clipped, true);
  assert.deepEqual(Array.from(first), [3, 4], "measurement must not mutate gradient buffers");
  assert.deepEqual(Array.from(second), [0, 12], "measurement must not mutate gradient buffers");

  const belowThreshold = measureGlobalGradientClip([first, second], 20);
  assert.equal(belowThreshold.clipScale, 1);
  assert.equal(belowThreshold.clipped, false);
  assert.throws(() => measureGlobalGradientClip([new Float64Array([1, Number.NaN])], 1),
    /gradiente global contiene valores no finitos/u);
  assert.throws(() => measureGlobalGradientClip([new Float64Array([1])], 0),
    /umbral.*positivo y finito/u);
  const large = measureGlobalGradientClip([new Float64Array([1e200, 1e200])], 1e100);
  assert.ok(Number.isFinite(large.gradientNorm));
  assert.ok(Math.abs(large.gradientNorm / 1e200 - Math.SQRT2) < 1e-12);
  assert.ok(large.clipScale > 0 && large.clipScale < 1e-100);
  assert.throws(() => measureGlobalGradientClip(
    [new Float64Array([Number.MAX_VALUE, Number.MAX_VALUE])], 1
  ), /excede el rango numérico finito/u);
  const sharedGradient = new Float64Array([3, 4]);
  const duplicatedParameterGradient = measureGlobalGradientClip(
    [sharedGradient, sharedGradient], 5
  );
  assert.equal(duplicatedParameterGradient.gradientNorm, Math.sqrt(50),
    "the same derivative applied to two independent parameter tensors counts twice");
  const tiny = measureGlobalGradientClip([new Float64Array([3e-13, 4e-13])], 1e-13);
  assert.equal(tiny.gradientNorm, 5e-13);
  assert.ok(Math.abs(tiny.clipScale - 0.2) < 1e-12,
    "small but nonzero gradients must use the exact clipping ratio");
  assert.equal(measureGlobalGradientClip([new Float64Array([0, 0])], 1e-20).clipScale, 1);
});


test("MLP optimizer applies one finite global clipping scale to all parameter groups", () => {
  const train = [
    { language: "en", variant: "en", split: "train", sourceId: "fixture",
      text: "A traveller entered the house and discovered a hidden letter. ".repeat(80) },
    { language: "es", variant: "es", split: "train", sourceId: "fixture",
      text: "Una viajera entró en la casa y descubrió una carta escondida. ".repeat(80) },
    { language: "zh", variant: "zh", split: "train", sourceId: "fixture",
      text: "旅人走进房子，发现了一封隐藏的信。".repeat(80) },
    { language: "ko", variant: "ko", split: "train", sourceId: "fixture",
      text: "여행자는 집에 들어가 숨겨진 편지를 발견했다. ".repeat(80) }
  ];
  const tokenizer = trainMultilingualSubwordTokenizer(train, {
    maxVocabulary: 400, maxMergeOperations: 8, minPairFrequency: 2
  });
  const common = {
    embeddingSize: 4, hiddenSize: 8, contextLength: 3, epochs: 1,
    learningRate: 0.02, maxSamples: 256, perDocumentLimit: 64,
    perLocaleSampleLimit: 64, seed: 1701
  };
  const clipped = trainNeuralSubwordLanguageModel(tokenizer, train, {
    ...common, gradientClipNorm: 1e-8
  });
  const reference = trainNeuralSubwordLanguageModel(tokenizer, train, {
    ...common, gradientClipNorm: 100
  });
  assert.equal(clipped.config.gradientClipNorm, 1e-8);
  assert.equal(clipped.training.gradientClipNorm, 1e-8);
  assert.equal(clipped.training.gradientNormByEpoch.length, 1);
  assert.equal(clipped.training.clippedStepsByEpoch.length, 1);
  assert.ok(clipped.training.clippedStepsByEpoch[0] > 0,
    "the deliberately low threshold must clip actual optimizer updates");
  assert.ok(clipped.training.gradientNormByEpoch.every(item =>
    Number.isFinite(item.mean) && Number.isFinite(item.maximum) && item.maximum >= item.mean));
  const parameterKeys = ["embeddings", "inputWeights", "inputBias", "outputWeights", "outputBias"];
  for (const key of parameterKeys) {
    assert.ok(Array.from(clipped[key]).every(Number.isFinite), key + " must remain finite");
  }
  const updateDistance = parameterKeys.reduce((sum, key) => {
    const a = clipped[key], b = reference[key];
    return sum + a.reduce((total, value, index) => total + (value - b[index]) ** 2, 0);
  }, 0);
  assert.ok(updateDistance > 1e-12,
    "global clipping must measurably change the complete MLP parameter update");
});

test("licensed external training gets a separate per-locale sample ceiling", () => {
  const train = [];
  for (const [language, variant, sourceId, text] of [
    ["bn", "bn", "AREA2-DATA30-ORIGINAL", "বাংলা ভাষার নিজস্ব প্রকল্প পাঠ্য এবং বর্ণনা। ".repeat(20)],
    ["bn", "bn-BD", "AREA2-DATA30-ORIGINAL", "বাংলাদেশি বাংলা প্রকল্প পাঠ্য এবং কথোপকথন। ".repeat(20)],
    ["bn", "bn-IN", "AREA2-DATA30-ORIGINAL", "ভারতীয় বাংলা প্রকল্প পাঠ্য এবং বিবরণ। ".repeat(20)],
    ["bn", "bn", "ai4bharat-indiccorp-v2-5k", "বাংলা ভাষার অনুমোদিত বহিরাগত কর্পাস পাঠ। ".repeat(20)]
  ]) {
    for (let index = 0; index < 10; index += 1) {
      train.push({ language, variant, sourceId, split: "train",
        documentId: sourceId + "-" + variant + "-" + index, text: text + index + "।" });
    }
  }
  const tokenizer = trainMultilingualSubwordTokenizer(train, {
    maxVocabulary: 400, maxMergeOperations: 16, minPairFrequency: 2
  });
  const options = {
    embeddingSize: 4, hiddenSize: 8, contextLength: 2, epochs: 1,
    learningRate: 0.01, maxSamples: 100, perDocumentLimit: 10,
    perLocaleSampleLimit: 20, perExternalLocaleSampleLimit: 40,
    perLanguageSampleLimit: 100, balanceSourceFamilies: true, seed: 30121819
  };
  const mlp = trainNeuralSubwordLanguageModel(tokenizer, train, options);
  const transformer = trainNeuralSubwordTransformer(tokenizer, train, options);
  for (const model of [mlp, transformer]) {
    assert.equal(model.training.samples, 100);
    assert.equal(model.training.samplesBySource["ai4bharat-indiccorp-v2-5k"], 40);
    assert.equal(model.training.samplesBySource["AREA2-DATA30-ORIGINAL"], 60);
    assert.equal(model.training.configuredPerLocaleSampleLimit, 20);
    assert.equal(model.training.configuredPerExternalLocaleSampleLimit, 40);
    assert.deepEqual(model.training.licensedExternalLocaleCountByLanguage, { bn: 1 });
  }
});

test("a low-resource language no longer caps the optimizer sample budget for every language", () => {
  const train = [
    { language: "en", variant: "en", sourceId: "AREA2-DATA30-ORIGINAL", split: "train",
      documentId: "en-scarce", text: "abc" },
    ...Array.from({ length: 10 }, (_, index) => ({
      language: "es", variant: "es", sourceId: "AREA2-DATA30-ORIGINAL", split: "train",
      documentId: "es-" + index,
      text: "La historia continúa con palabras y contexto suficientes para entrenar el modelo. ".repeat(8)
    })),
    ...Array.from({ length: 10 }, (_, index) => ({
      language: "zh", variant: "zh", sourceId: "AREA2-DATA30-ORIGINAL", split: "train",
      documentId: "zh-" + index,
      text: "故事继续发展，包含足够的文字和上下文用于训练模型。".repeat(8)
    }))
  ];
  const tokenizer = trainMultilingualSubwordTokenizer(train, {
    maxVocabulary: 300, maxMergeOperations: 0
  });
  const model = trainNeuralSubwordLanguageModel(tokenizer, train, {
    embeddingSize: 8, hiddenSize: 8, contextLength: 2, epochs: 1,
    learningRate: 0.01, maxSamples: 300, perDocumentLimit: 10,
    perLocaleSampleLimit: 100, perLanguageSampleLimit: 100, seed: 30121617
  });
  assert.equal(model.training.samplesByLanguage.en, 4,
    "the scarce language must use only the samples it actually has");
  assert.equal(model.training.samplesByLanguage.es, 100);
  assert.equal(model.training.samplesByLanguage.zh, 100);
  assert.equal(model.training.samples, 204,
    "available capacity from stronger languages must not be discarded because English is scarce");
  assert.equal(model.training.selectedSamplesByLanguage.en, 4);
  assert.equal(model.training.selectedSamplesByLanguage.es, 100);
  assert.equal(model.training.selectedSamplesByLanguage.zh, 100);
  assert.equal(model.training.unusedSampleBudget, 96);
  assert.deepEqual(model.training.perLanguageSampleQuotas, { en: 4, es: 100, zh: 100 });

  const transformer = trainNeuralSubwordTransformer(tokenizer, train, {
    embeddingSize: 4, hiddenSize: 8, contextLength: 2, epochs: 1,
    learningRate: 0.01, maxSamples: 300, perDocumentLimit: 10,
    perLocaleSampleLimit: 100, perLanguageSampleLimit: 100, seed: 30121617
  });
  assert.equal(transformer.training.samples, 204);
  assert.deepEqual(transformer.training.selectedSamplesByLanguage, { en: 4, es: 100, zh: 100 });
  assert.deepEqual(transformer.training.perLanguageSampleQuotas, { en: 4, es: 100, zh: 100 });
  assert.equal(transformer.training.unusedSampleBudget, 96);
});


test("DATA-30 reports byte-fallback burden by base language and exact variant", () => {
  const train = [
    { language: "en", variant: "en", split: "train", text: "the archive keeps its record " .repeat(8) },
    { language: "ta", variant: "ta", split: "train", text: "தமிழ் மொழியில் எழுதப்பட்ட உரை ".repeat(8) },
    { language: "zh", variant: "zh", split: "train", text: "中文文本用于测试模型 ".repeat(8) }
  ];
  const tokenizer = trainMultilingualSubwordTokenizer(train, {
    maxVocabulary: 400, maxMergeOperations: 12, minPairFrequency: 2
  });
  const evaluation = [
    ...train,
    { language: "en", variant: "en-US", split: "test", text: "The archive 🧪 keeps its record." }
  ];
  const report = summarizeNeuralSubwordEncodingCoverage(tokenizer, evaluation);
  assert.equal(report.overall.documents, 4);
  assert.equal(report.byLanguage.en.documents, 2);
  assert.equal(report.byVariant["en-US"].documents, 1);
  assert.equal(report.byLanguageVariant["en/en"].documents, 1);
  assert.equal(report.byLanguageVariant["en/en-US"].documents, 1);
  assert.equal(report.byLanguageVariant["zh/zh"].byteFallbackBytes, 0);
  assert.equal(
    Object.values(report.byLanguageVariant).reduce((sum, item) => sum + item.documents, 0),
    report.overall.documents,
    "exact language/variant buckets must partition all encoded documents"
  );
  assert.ok(report.byLanguage.en.byteFallbackBytes > 0,
    "unseen emoji must be counted as UTF-8 byte fallback");
  assert.equal(report.byLanguage.ta.byteFallbackBytes, 0,
    "Tamil characters observed during tokenizer training should not require byte fallback");
  assert.equal(report.byLanguage.zh.byteFallbackBytes, 0,
    "Han characters observed during tokenizer training should not require byte fallback");
  assert.ok(report.overall.byteFallbackByteRate > 0);
  assert.ok(report.overall.byteFallbackTokenRate > 0);
  assert.ok(report.overall.byteFallbackByteRate <= 1);
  assert.ok(report.overall.byteFallbackTokenRate <= 1);
  assert.equal(
    Object.values(report.byLanguage).reduce((sum, item) => sum + item.byteFallbackBytes, 0),
    report.overall.byteFallbackBytes
  );
  assert.equal(
    Object.values(report.byVariant).reduce((sum, item) => sum + item.tokens, 0),
    report.overall.tokens
  );

  const heldOut = summarizeNeuralSubwordEncodingCoverage(tokenizer, [
    { language: "en", variant: "en-US", split: "test", text: "A never-seen 🧬 glyph." },
    { language: "ta", variant: "ta", split: "test", text: train[1].text }
  ]);
  assert.ok(heldOut.overall.byteFallbackBytes > 0,
    "held-out text must expose characters absent from tokenizer training");
  assert.equal(heldOut.byLanguage.ta.byteFallbackBytes, 0,
    "held-out known-script text must preserve direct character coverage");
  assert.equal(heldOut.byVariant["en-US"].documents, 1);
});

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
  assert.ok(Object.values(byLanguage).every(metric =>
    metric.documents === 1 && metric.samplesPerDocument === 32 && metric.sampleLimit === 128),
  "language diagnostics must disclose document depth, per-document sample density and the configured cap");
  const byVariant = evaluateNeuralSubwordLanguageModelGroups(
    tokenizer, model, heldOut, item => item.variant, { maxSamplesPerGroup: 128, perDocumentLimit: 32 }
  );
  assert.equal(Object.keys(byVariant).length, 4);
  assert.ok(Object.values(byVariant).every(metric => metric.samples === 32),
    "variant calibration must consume more than the previous eight-sample default");
  assert.ok(Object.values(byVariant).every(metric =>
    metric.documents === 1 && metric.samplesPerDocument === 32 && metric.sampleLimit === 128),
  "variant diagnostics must disclose document depth, per-document sample density and the configured cap");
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
    learningRate: 0.01, gradientClipNorm: 1e-6, maxSamples: 256, perDocumentLimit: 64,
    perLocaleSampleLimit: 64, seed: 27
  });
  assert.equal(model.config.gradientClipNorm, 1e-6,
    "the Transformer must persist its global gradient-clipping threshold");
  assert.match(model.architecture, /causal-self-attention/u);
  assert.ok(model.training.samples >= 100);
  assert.equal(Object.values(model.training.samplesByLocaleAndSource).reduce((sum, count) => sum + count, 0),
    model.training.samples);
  assert.ok(Object.keys(model.training.samplesByLocaleAndSource).length > 0);
  assert.ok(model.training.lossByEpoch.every(Number.isFinite));
  assert.equal(model.training.clippedStepsByEpoch.length, 1);
  assert.ok(model.training.clippedStepsByEpoch[0] > 0,
    "the low clipping threshold must actually clip optimizer steps");
  assert.ok(model.training.gradientNormByEpoch.every(item =>
    Number.isFinite(item.mean) && Number.isFinite(item.maximum) && item.maximum >= item.mean));
  const parameterKeys = ["embeddings", "positionEmbeddings", "queryWeights", "keyWeights",
    "valueWeights", "feedForwardIn", "feedForwardOut", "outputWeights"];
  for (const key of parameterKeys) {
    assert.ok(Array.from(model[key]).every(Number.isFinite), key + " must remain finite after clipped updates");
  }
  const unclippedReference = trainNeuralSubwordTransformer(tokenizer, train, {
    embeddingSize: 4, hiddenSize: 8, contextLength: 3, epochs: 1,
    learningRate: 0.01, gradientClipNorm: 100, maxSamples: 256, perDocumentLimit: 64,
    perLocaleSampleLimit: 64, seed: 27
  });
  const clippedVsReferenceDistance = parameterKeys.reduce((sum, key) => {
    const clipped = model[key], reference = unclippedReference[key];
    return sum + clipped.reduce((total, value, index) =>
      total + (value - reference[index]) ** 2, 0);
  }, 0);
  assert.ok(clippedVsReferenceDistance > 1e-12,
    "global gradient clipping must measurably change the optimizer update");
  const evaluation = evaluateNeuralSubwordTransformer(tokenizer, model, heldOut, {
    maxSamples: 256, perDocumentLimit: 32
  });
  assert.ok(evaluation.samples > 0);
  assert.ok(Number.isFinite(evaluation.perplexity));
  assert.equal(evaluation.unknownTargets, 0,
    "Transformer evaluation must report the actual unknown-token target count");
  assert.ok(evaluation.targetUtf8Bytes > 0);
  assert.ok(Number.isFinite(evaluation.bitsPerByte) && evaluation.bitsPerByte > 0);
  const byLanguage = evaluateNeuralSubwordTransformerGroups(
    tokenizer, model, heldOut, item => item.language, { maxSamplesPerGroup: 128, perDocumentLimit: 32 }
  );
  assert.equal(Object.keys(byLanguage).length, 4);
  assert.ok(Object.values(byLanguage).every(metric => metric.samples === 32),
    "Transformer language calibration must consume the configured evaluation depth");
  assert.ok(Object.values(byLanguage).every(metric =>
    metric.documents === 1 && metric.samplesPerDocument === 32 && metric.sampleLimit === 128),
  "Transformer language diagnostics must disclose document depth, per-document sample density and the configured cap");
  const byVariant = evaluateNeuralSubwordTransformerGroups(
    tokenizer, model, heldOut, item => item.variant, { maxSamplesPerGroup: 128, perDocumentLimit: 32 }
  );
  assert.equal(Object.keys(byVariant).length, 4);
  assert.ok(Object.values(byVariant).every(metric => metric.samples === 32),
    "Transformer variant calibration must consume more than the previous eight-sample default");
  assert.ok(Object.values(byVariant).every(metric =>
    metric.documents === 1 && metric.samplesPerDocument === 32 && metric.sampleLimit === 128),
  "Transformer variant diagnostics must disclose document depth, per-document sample density and the configured cap");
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
    assert.equal(Object.values(model.training.samplesByLanguageAndSource)
      .reduce((sum, count) => sum + count, 0), model.training.samples);
    for (const language of ["en", "es"]) {
      const sourceCounts = Object.entries(model.training.samplesByLanguageAndSource)
        .filter(([key]) => key.startsWith(language + "|"));
      assert.equal(sourceCounts.reduce((sum, [, count]) => sum + count, 0), 50);
      assert.ok(sourceCounts.some(([key, count]) => key === language + "|tatoeba-cc0" && count > 0));
    }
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


test("DATA-30 only requires source-family admission when family balancing is enabled", () => {
  const train = [
    { language: "en", variant: "en-US", text: "A short archival account. ".repeat(20), split: "train", sourceId: "unclassified-fixture" }
  ];
  const tokenizer = trainMultilingualSubwordTokenizer(train, {
    maxVocabulary: 300, maxMergeOperations: 4, minPairFrequency: 2
  });
  assert.doesNotThrow(() => trainNeuralSubwordLanguageModel(tokenizer, train, {
    embeddingSize: 4, hiddenSize: 8, contextLength: 3, epochs: 1,
    maxSamples: 128, perDocumentLimit: 128, perLocaleSampleLimit: 128,
    perLanguageSampleLimit: 128, seed: 30121128, balanceSourceFamilies: false
  }));
  assert.throws(() => trainNeuralSubwordLanguageModel(tokenizer, train, {
    embeddingSize: 4, hiddenSize: 8, contextLength: 3, epochs: 1,
    maxSamples: 128, perDocumentLimit: 128, perLocaleSampleLimit: 128,
    perLanguageSampleLimit: 128, seed: 30121128, balanceSourceFamilies: true
  }), /sin admisión explícita para entrenamiento/u);
});


test("DATA-30 shares one validated BPE encoding cache across MLP and Transformer without changing training", () => {
  const train = [
    { language: "en", variant: "en", text: "The archive preserves a careful account of the old bridge. ".repeat(30), split: "train", sourceId: "AREA2-DATA30-TEST-PROJECT-SOURCE",
      documentId: "cache-en-doc-1", sourceVersion: "owned-v1", sourceLicense: "project-original",
      sourceRecordId: "owned-record-1", sourceSha256: "a".repeat(64), provenanceId: "owned-source-1", sampleLimit: 17 },
    { language: "es", variant: "es", text: "El archivo conserva un relato cuidadoso del puente antiguo. ".repeat(30), split: "train", sourceId: "tatoeba-cc0",
      documentId: "cache-es-doc-1", sourceVersion: "2026-12-17", sourceLicense: "cc0-1.0",
      sourceRecordId: "tatoeba-record-1", sourceSha256: "b".repeat(64), provenanceId: "tatoeba-record-1", sampleLimit: 19 }
  ];
  const tokenizer = trainMultilingualSubwordTokenizer(train, {
    maxVocabulary: 400, maxMergeOperations: 8, minPairFrequency: 2
  });
  const encodedDocuments = encodeNeuralSubwordTrainingDocuments(tokenizer, train);
  assert.equal(encodedDocuments.length, train.length);
  assert.ok(encodedDocuments.every(item => item.tokenIds.length === item.tokenByteLengths.length));
  assert.ok(encodedDocuments.every(item => /^[a-f0-9]{64}$/u.test(item.tokenizerFingerprint)));
  assert.equal(new Set(encodedDocuments.map(item => item.tokenizerFingerprint)).size, 1);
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
  }), /validaciones fallidas: texto/u);

  const wrongSource = encodedDocuments.map(item => ({ ...item }));
  wrongSource[0].sourceId = "unapproved-source";
  assert.throws(() => trainNeuralSubwordLanguageModel(tokenizer, train, {
    ...shared, encodedDocuments: wrongSource
  }), /validaciones fallidas: sourceId/u);

  for (const field of ["documentId", "sourceRecordId", "sourceVersion", "sourceLicense", "sourceSha256", "provenanceId", "sampleLimit"]) {
    const altered = encodedDocuments.map(item => ({ ...item }));
    const original = altered[0][field];
    altered[0][field] = typeof original === "number" ? original + 1 : original + "-changed";
    assert.throws(() => trainNeuralSubwordLanguageModel(tokenizer, train, {
      ...shared, encodedDocuments: altered
    }), /no corresponde/u, "cache reuse must reject a changed " + field);
  }

  const invalidTokenId = encodedDocuments.map(item => ({ ...item, tokenIds: [...item.tokenIds] }));
  invalidTokenId[0].tokenIds[0] = tokenizer.vocabulary.length;
  assert.throws(() => trainNeuralSubwordLanguageModel(tokenizer, train, {
    ...shared, encodedDocuments: invalidTokenId
  }), /no corresponde/u, "cache reuse must reject token IDs outside the fitted vocabulary");

  // Keep all cached IDs in-vocabulary and preserve the exact UTF-8 byte
  // total, but change one one-byte token so the cache decodes to different text.
  // Length-only validation would accept this corrupted training input.
  const sameLengthTokenMutation = encodedDocuments.map(item => ({
    ...item, tokenIds: [...item.tokenIds]
  }));
  const oneBytePosition = sameLengthTokenMutation[0].tokenByteLengths.findIndex(length => length === 1);
  const zeroByteTokenId = tokenizer.vocabulary.indexOf("b:00");
  assert.notEqual(oneBytePosition, -1, "fixture must contain a one-byte token");
  assert.ok(zeroByteTokenId >= 3, "byte fallback token must exist in the vocabulary");
  assert.notEqual(sameLengthTokenMutation[0].tokenIds[oneBytePosition], zeroByteTokenId,
    "fixture token must differ from the zero byte");
  assert.equal(
    sameLengthTokenMutation[0].tokenByteLengths.reduce((sum, length) => sum + length, 0),
    new TextEncoder().encode(train[0].text).byteLength,
    "the mutated token sequence must retain the original byte-length receipt"
  );
  sameLengthTokenMutation[0].tokenIds[oneBytePosition] = zeroByteTokenId;
  assert.throws(() => trainNeuralSubwordLanguageModel(tokenizer, train, {
    ...shared, encodedDocuments: sameLengthTokenMutation
  }), /no corresponde/u,
  "cache reuse must reject in-vocabulary token IDs that decode to different text");

  const invalidByteLength = encodedDocuments.map(item => ({ ...item, tokenByteLengths: [...item.tokenByteLengths] }));
  invalidByteLength[0].tokenByteLengths[0] += 1;
  assert.throws(() => trainNeuralSubwordLanguageModel(tokenizer, train, {
    ...shared, encodedDocuments: invalidByteLength
  }), /no corresponde/u, "cache reuse must reject byte-length receipts inconsistent with UTF-8 text");

  const otherTokenizer = trainMultilingualSubwordTokenizer(train, {
    maxVocabulary: 400, maxMergeOperations: 0, minPairFrequency: 2
  });
  assert.equal(otherTokenizer.version, tokenizer.version,
    "format version is shared and must not be mistaken for a vocabulary identity");
  assert.notDeepEqual(otherTokenizer.vocabulary, tokenizer.vocabulary);
  assert.throws(() => trainNeuralSubwordLanguageModel(otherTokenizer, train, {
    ...shared, encodedDocuments
  }), /no corresponde/u,
  "a tokenization cache from a different vocabulary must not be reused silently");
});


test("DATA-30 BPE MLP and Transformer resume exactly from fingerprinted epoch checkpoints", () => {
  const train = [
    { language: "en", variant: "en-US", text: "The archivist opened the box and found a letter describing the old bridge. ".repeat(80), split: "train", sourceId: "AREA2-DATA30-TEST-OWNED" },
    { language: "es", variant: "es-ES", text: "La archivista abrió la caja y encontró una carta sobre el puente antiguo. ".repeat(80), split: "train", sourceId: "AREA2-DATA30-TEST-OWNED" },
    { language: "zh", variant: "zh", text: "档案员打开盒子，发现一封描述古桥的信。".repeat(80), split: "train", sourceId: "AREA2-DATA30-TEST-OWNED" }
  ];
  const tokenizer = trainMultilingualSubwordTokenizer(train, {
    maxVocabulary: 400, maxMergeOperations: 8, minPairFrequency: 2
  });
  const shared = {
    embeddingSize: 4, hiddenSize: 8, contextLength: 3,
    learningRate: 0.02, maxSamples: 256, perDocumentLimit: 64,
    perLocaleSampleLimit: 64, seed: 7812, balanceSourceFamilies: false
  };
  const candidates = [
    {
      id: "bpe-mlp-resume-test",
      trainModel: trainNeuralSubwordLanguageModel,
      learningRate: 0.02,
      weightKeys: ["embeddings", "inputWeights", "inputBias", "outputWeights", "outputBias"]
    },
    {
      id: "bpe-transformer-resume-test",
      trainModel: trainNeuralSubwordTransformer,
      learningRate: 0.015,
      weightKeys: ["embeddings", "positionEmbeddings", "queryWeights", "keyWeights", "valueWeights",
        "feedForwardIn", "feedForwardBias", "feedForwardOut", "feedForwardOutBias", "outputWeights", "outputBias"]
    }
  ];

  for (const candidate of candidates) {
    let checkpoint = null;
    const options = { ...shared, learningRate: candidate.learningRate };
    const firstEpoch = candidate.trainModel(tokenizer, train, {
      ...options, epochs: 3, checkpointId: candidate.id,
      onEpochCheckpoint: value => { checkpoint = value; }
    });
    assert.ok(checkpoint, candidate.id + " must emit an epoch checkpoint");
    assert.equal(checkpoint.nextEpoch, 3);
    assert.equal(firstEpoch.training.completedEpochs, 3);
    assert.equal(firstEpoch.training.checkpointingEnabled, true);

    const uninterrupted = candidate.trainModel(tokenizer, train, { ...options, epochs: 6 });
    const resumed = candidate.trainModel(tokenizer, train, {
      ...options, epochs: 6, checkpointId: candidate.id, resumeCheckpoint: checkpoint
    });
    for (const key of candidate.weightKeys) {
      assert.deepEqual(Array.from(resumed[key]), Array.from(uninterrupted[key]),
        candidate.id + " must reproduce " + key + " exactly after resume");
    }
    assert.deepEqual(resumed.training.lossByEpoch, uninterrupted.training.lossByEpoch);
    assert.equal(resumed.training.resumedFromEpoch, 3);
    assert.equal(resumed.training.completedEpochs, 6);
    assert.equal(resumed.training.checkpointingEnabled, true);
  }
});

test("DATA-30 BPE checkpoints reject changed source text, tokenizer or optimizer configuration", () => {
  const train = [
    { language: "en", variant: "en-US", text: "The archivist found a letter in the old wooden box. ".repeat(90), split: "train", sourceId: "AREA2-DATA30-TEST-OWNED" },
    { language: "es", variant: "es-ES", text: "La archivista encontró una carta en la caja antigua de madera. ".repeat(90), split: "train", sourceId: "AREA2-DATA30-TEST-OWNED" }
  ];
  const tokenizer = trainMultilingualSubwordTokenizer(train, {
    maxVocabulary: 400, maxMergeOperations: 8, minPairFrequency: 2
  });
  const options = {
    embeddingSize: 4, hiddenSize: 8, contextLength: 3, epochs: 1,
    learningRate: 0.02, maxSamples: 256, perDocumentLimit: 64,
    perLocaleSampleLimit: 64, seed: 7813
  };
  let checkpoint = null;
  trainNeuralSubwordLanguageModel(tokenizer, train, {
    ...options, checkpointId: "bpe-mlp-fingerprint-test",
    onEpochCheckpoint: value => { checkpoint = value; }
  });
  assert.ok(checkpoint);

  const changedTokenizer = trainMultilingualSubwordTokenizer(train, {
    maxVocabulary: 400, maxMergeOperations: 4, minPairFrequency: 2
  });
  assert.notDeepEqual(changedTokenizer.vocabulary, tokenizer.vocabulary);
  assert.throws(() => trainNeuralSubwordLanguageModel(changedTokenizer, train, {
    ...options, checkpointId: "bpe-mlp-fingerprint-test", resumeCheckpoint: checkpoint
  }), /no coincide/u);

  const changedText = train.map((item, index) => index === 0
    ? { ...item, text: item.text + " changed source material" } : item);
  assert.throws(() => trainNeuralSubwordLanguageModel(tokenizer, changedText, {
    ...options, checkpointId: "bpe-mlp-fingerprint-test", resumeCheckpoint: checkpoint
  }), /no coincide/u);
  assert.throws(() => trainNeuralSubwordLanguageModel(tokenizer, train, {
    ...options, learningRate: 0.03,
    checkpointId: "bpe-mlp-fingerprint-test", resumeCheckpoint: checkpoint
  }), /no coincide/u);
  assert.throws(() => trainNeuralSubwordTransformer(tokenizer, train, {
    ...options, checkpointId: "bpe-mlp-fingerprint-test", resumeCheckpoint: checkpoint
  }), /no coincide/u);
});


test("trains both native subword architectures with a 16-token narrative context window", () => {
  const train = [
    { language: "es", variant: "es-ES", sourceId: "AREA2-DATA30-ORIGINAL", split: "train",
      documentId: "long-context-es", text: ("Mara guardó la llave bajo el puente. Leo regresó cuando terminó la tormenta. ").repeat(45) },
    { language: "en", variant: "en", sourceId: "AREA2-DATA30-ORIGINAL", split: "train",
      documentId: "long-context-en", text: ("Mara kept the key beneath the bridge. Leo returned after the storm had passed. ").repeat(45) }
  ];
  const tokenizer = trainMultilingualSubwordTokenizer(train, {
    maxVocabulary: 300, maxMergeOperations: 0
  });
  const shared = {
    embeddingSize: 4, hiddenSize: 8, contextLength: 16, epochs: 1,
    maxSamples: 200, perDocumentLimit: 100, perLocaleSampleLimit: 100,
    perLanguageSampleLimit: 100, seed: 30121716
  };
  const mlp = trainNeuralSubwordLanguageModel(tokenizer, train, shared);
  const transformer = trainNeuralSubwordTransformer(tokenizer, train, shared);
  assert.equal(mlp.contextLength, 16);
  assert.equal(transformer.contextLength, 16);
  assert.equal(mlp.training.samples, 200);
  assert.equal(transformer.training.samples, 200);
  assert.equal(mlp.training.completedEpochs, 1);
  assert.equal(transformer.training.completedEpochs, 1);
  assert.equal(typeof generateNeuralSubwordTransformerText(tokenizer, transformer,
    "Mara guardó la llave", { maxTokens: 4, seed: 30121717 }), "string");
});

test("UTF-8 byte-window evaluation scores the same document byte coordinates across locales", () => {
  const train = [
    { language: "zh", variant: "zh", split: "train", documentId: "train-zh",
      text: "春天的故事继续发展，人物沿着河岸寻找失踪的朋友。".repeat(100) },
    { language: "ja", variant: "ja", split: "train", documentId: "train-ja",
      text: "春の物語は続き、登場人物は川岸で友人を探しています。".repeat(100) }
  ];
  const heldOut = [
    { language: "zh", variant: "zh", split: "test", documentId: "heldout-zh",
      text: "清晨，孩子发现门没有上锁，于是沿着小路回到村庄。".repeat(2) },
    { language: "ja", variant: "ja", split: "test", documentId: "heldout-ja",
      text: "朝、子どもは扉が開いていることに気づき、小道を歩いて村へ戻った。".repeat(2) }
  ];
  const tokenizer = trainMultilingualSubwordTokenizer(train, {
    maxVocabulary: 512, maxMergeOperations: 32, minPairFrequency: 2
  });
  const trainingOptions = {
    embeddingSize: 4, hiddenSize: 8, contextLength: 2, epochs: 1,
    learningRate: 0.01, maxSamples: 512, perDocumentLimit: 128,
    perLocaleSampleLimit: 256, perLanguageSampleLimit: 256, seed: 30121818
  };
  const mlp = trainNeuralSubwordLanguageModel(tokenizer, train, trainingOptions);
  const transformer = trainNeuralSubwordTransformer(tokenizer, train, trainingOptions);
  const options = {
    maxSamples: 64, perDocumentLimit: 4,
    samplingUnit: "utf8-byte-window-v1"
  };
  const expectedBytes = heldOut.reduce((sum, document) =>
    sum + new TextEncoder().encode(document.text).byteLength, 0);
  for (const metrics of [
    evaluateNeuralSubwordLanguageModel(tokenizer, mlp, heldOut, options),
    evaluateNeuralSubwordTransformer(tokenizer, transformer, heldOut, options)
  ]) {
    assert.equal(metrics.samplingUnit, "utf8-byte-window-v1");
    assert.equal(metrics.samples, 8);
    assert.equal(metrics.byteWindowCount, 8);
    assert.equal(metrics.targetUtf8Bytes, expectedBytes,
      "the selected byte windows must partition all held-out document bytes");
    assert.match(metrics.byteWindowPositionFingerprint, /^[a-f0-9]{64}$/u);
    assert.ok(Number.isFinite(metrics.effectiveSamples) &&
      metrics.effectiveSamples > metrics.samples,
      "byte-window loss must be expanded by window bytes / predicted-token bytes");
    assert.ok(Number.isFinite(metrics.bitsPerByte) && metrics.bitsPerByte > 0.5,
      "window loss must be scaled by the predicted token's UTF-8 length, not diluted by window bytes");
  }
  const grouped = evaluateNeuralSubwordTransformerGroups(
    tokenizer, transformer, heldOut, item => item.language,
    { maxSamplesPerGroup: 64, perDocumentLimit: 4, samplingUnit: "utf8-byte-window-v1" }
  );
  assert.deepEqual(Object.keys(grouped), ["ja", "zh"]);
  assert.ok(Object.values(grouped).every(metrics =>
    metrics.samplingUnit === "utf8-byte-window-v1" &&
    metrics.byteWindowCount === 4 &&
    metrics.targetUtf8Bytes > 0 &&
    /^[a-f0-9]{64}$/u.test(metrics.byteWindowPositionFingerprint)
  ));

  // A tokenizer with a different merge budget must still be evaluated on
  // identical document/byte coordinates, not on tokenizer-relative offsets.
  const alternateTokenizer = trainMultilingualSubwordTokenizer(train, {
    maxVocabulary: 384, maxMergeOperations: 8, minPairFrequency: 2
  });
  const alternateModel = trainNeuralSubwordLanguageModel(
    alternateTokenizer, train, trainingOptions
  );
  const alternateMetrics = evaluateNeuralSubwordLanguageModel(
    alternateTokenizer, alternateModel, heldOut, options
  );
  const baselineMetrics = evaluateNeuralSubwordLanguageModel(
    tokenizer, mlp, heldOut, options
  );
  assert.notDeepEqual(alternateTokenizer.vocabulary, tokenizer.vocabulary,
    "the fixture must exercise two genuinely different vocabularies");
  assert.equal(alternateMetrics.samples, baselineMetrics.samples);
  assert.equal(alternateMetrics.targetUtf8Bytes, baselineMetrics.targetUtf8Bytes);
  assert.equal(
    alternateMetrics.byteWindowPositionFingerprint,
    baselineMetrics.byteWindowPositionFingerprint,
    "different tokenizers must score exactly the same held-out UTF-8 windows"
  );
});
