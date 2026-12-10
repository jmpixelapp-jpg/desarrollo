import test from "node:test";
import assert from "node:assert/strict";
import {
  trainNeuralCharacterLanguageModel,
  evaluateNeuralCharacterLanguageModel,
  generateNeuralCharacterText,
  serializeNeuralCharacterLanguageModel,
  summarizeNeuralCharacterVocabularyCoverage,
  buildNeuralCharacterVocabulary,
  makeNeuralCharacterSamples
} from "../scripts/neural-character-language-model.mjs";
import {
  trainMultilingualByteBpeTokenizer,
  encodeMultilingualByteBpe,
  decodeMultilingualByteBpe,
  evaluateMultilingualByteBpeCoverage
} from "../scripts/multilingual-byte-bpe-tokenizer.mjs";

const training = [
  { text: "La niña encontró una llave junto al río. La llave abrió la puerta azul.", language: "es", variant: "es-ES", split: "train" },
  { text: "La niña recordó el mapa y regresó a la casa. La puerta quedó abierta.", language: "es", variant: "es-MX", split: "train" },
  { text: "The traveller found a silver key beside the river. The key opened a blue door.", language: "en", variant: "en-US", split: "train" },
  { text: "The traveller remembered the map and returned home. The door remained open.", language: "en", variant: "en-GB", split: "train" },
  { text: "العالم وجد مفتاحا قرب النهر ثم فتح الباب.", language: "ar", variant: "ar", split: "train" },
  { text: "日本語の物語では、旅人が古い鍵を見つけて扉を開けた。", language: "ja", variant: "ja", split: "train" }
];
const holdout = [
  { text: "La viajera encontró una llave y abrió la puerta.", language: "es", variant: "es-ES" },
  { text: "A traveller found a key and opened the door.", language: "en", variant: "en-US" }
];

test("trains a Unicode autoregressive neural model and evaluates held-out text", () => {
  const model = trainNeuralCharacterLanguageModel(training, {
    maxVocabulary: 128, embeddingSize: 8, hiddenSize: 12, epochs: 2, maxSamples: 1200, seed: 91
  });
  assert.equal(model.format, "comprension30-neural-character-language-model");
  assert.equal(model.version, "0.3.0");
  assert.equal(model.architecture, "unicode-configurable-context-character-embedding-tanh-softmax-autoregressive-v3");
  assert.equal(model.contextLength, 8);
  assert.equal(model.inputWeights.length, model.hiddenSize * model.embeddingSize * model.contextLength);
  assert.ok(model.training.samples >= 100);
  assert.ok(model.training.lossByEpoch.every(Number.isFinite));
  assert.ok(model.training.languages.includes("ar"));
  assert.ok(model.training.languages.includes("ja"));
  const metrics = evaluateNeuralCharacterLanguageModel(model, holdout, { maxSamples: 200 });
  assert.ok(metrics.samples > 0);
  assert.ok(Number.isFinite(metrics.perplexity) && metrics.perplexity >= 1);
  assert.ok(metrics.nextCharacterAccuracy >= 0 && metrics.nextCharacterAccuracy <= 1);
  const generated = generateNeuralCharacterText(model, "La niña", { maxCharacters: 32, seed: 7 });
  assert.ok(generated.startsWith("La niña"));
  assert.ok(Array.from(generated).length >= Array.from("La niña").length);
  const serialized = JSON.parse(serializeNeuralCharacterLanguageModel(model));
  assert.equal(serialized.format, model.format);
  assert.ok(Array.isArray(serialized.outputWeights));
});

test("accepts an expanded 4096-token vocabulary budget for multilingual scripts", () => {
  const model = trainNeuralCharacterLanguageModel(training, {
    maxVocabulary: 4096, embeddingSize: 8, hiddenSize: 8, epochs: 1, maxSamples: 500, seed: 102
  });
  assert.ok(model.vocabularySize <= 4096);
  assert.throws(() => trainNeuralCharacterLanguageModel(training, {
    maxVocabulary: 4097, embeddingSize: 8, hiddenSize: 8, epochs: 1, maxSamples: 500, seed: 102
  }), /maxVocabulary/u);
});

test("fills the expanded vocabulary with 4093 distinct code points plus reserved tokens", () => {
  const text = Array.from({ length: 4093 }, (_, index) => String.fromCodePoint(0x4E00 + index)).join("");
  const model = trainNeuralCharacterLanguageModel([
    { text, language: "zh", variant: "zh", split: "train" }
  ], {
    maxVocabulary: 4096, embeddingSize: 8, hiddenSize: 8, epochs: 1,
    maxSamples: 128, perDocumentLimit: 128, seed: 103
  });
  assert.equal(model.vocabularySize, 4096);
  assert.equal(model.vocabulary.filter(token => token.startsWith("<")).length, 3);
});

test("allocates shared vocabulary proportionally to CJK character diversity", () => {
  const cjkText = Array.from({ length: 400 }, (_, index) => String.fromCodePoint(0x4E00 + index)).join("");
  const latinText = "the traveller remembers the river and opens the door repeatedly ";
  const documents = [
    { text: cjkText, language: "zh", variant: "zh", split: "train" },
    ...Array.from({ length: 20 }, (_, index) => ({
      text: latinText + index, language: "en", variant: "en", split: "train"
    }))
  ];
  const model = trainNeuralCharacterLanguageModel(documents, {
    maxVocabulary: 128, embeddingSize: 8, hiddenSize: 8, epochs: 1, maxSamples: 500, seed: 98
  });
  const cjkTokens = model.vocabulary.filter(character => /^[\u4E00-\u9FFF]$/u.test(character));
  const latinTokens = model.vocabulary.filter(character => /^[a-z]$/u.test(character));
  assert.ok(cjkTokens.length >= 110, "CJK quota should scale with the 400-codepoint inventory");
  assert.ok(latinTokens.length >= 5, "Latin coverage must remain represented");
  assert.ok(model.vocabulary.length <= 128);
});

test("reports exact Unicode vocabulary coverage by base language and target variant", () => {
  const model = trainNeuralCharacterLanguageModel(training, {
    maxVocabulary: 128, embeddingSize: 8, hiddenSize: 8, epochs: 1, maxSamples: 500, seed: 97
  });
  const held = [
    { text: "La niña", language: "es", variant: "es-ES" },
    { text: "日本語の物語", language: "ja", variant: "ja" }
  ];
  const coverage = summarizeNeuralCharacterVocabularyCoverage(model, held);
  assert.equal(coverage.es.documents, 1);
  assert.equal(coverage["es/es-ES"].documents, 1);
  assert.equal(coverage.ja.documents, 1);
  assert.equal(coverage["ja/ja"].documents, 1);
  for (const entry of Object.values(coverage)) {
    assert.equal(entry.codePoints, entry.coveredCodePoints + entry.unknownCodePoints);
    assert.equal(entry.uniqueCodePoints, entry.coveredUniqueCodePoints + entry.unknownUniqueCodePoints);
    assert.ok(entry.codePointCoverage >= 0 && entry.codePointCoverage <= 1);
    assert.ok(entry.uniqueCodePointCoverage >= 0 && entry.uniqueCodePointCoverage <= 1);
  }
  assert.equal(coverage["ja/ja"].unknownCodePoints, 0);
  assert.throws(() => summarizeNeuralCharacterVocabularyCoverage(model, []), /documentos/u);
});

test("supports configurable context windows and rejects unsafe sizes", () => {
  const model = trainNeuralCharacterLanguageModel(training, {
    maxVocabulary: 96, embeddingSize: 8, hiddenSize: 8, epochs: 1,
    maxSamples: 500, contextLength: 12, seed: 95
  });
  assert.equal(model.contextLength, 12);
  assert.equal(model.inputWeights.length, model.hiddenSize * model.embeddingSize * 12);
  const generated = generateNeuralCharacterText(model, "La niña recordó", { maxCharacters: 12, seed: 96 });
  assert.ok(generated.startsWith("La niña recordó"));
  assert.throws(() => trainNeuralCharacterLanguageModel(training, { contextLength: 17 }), /contextLength/u);
});

test("rejects evaluation leakage into the training split and invalid generation limits", () => {
  assert.throws(() => trainNeuralCharacterLanguageModel([{ ...training[0], split: "test" }]), /Partición/u);
  const model = trainNeuralCharacterLanguageModel(training, { maxVocabulary: 64, maxSamples: 400, epochs: 1 });
  assert.throws(() => generateNeuralCharacterText(model, "", { maxCharacters: 0 }), /maxCharacters/u);
  assert.throws(() => evaluateNeuralCharacterLanguageModel(model, []), /documentos/u);
});

test("honors a smaller per-document sample budget for large sentence corpora", () => {
  const sentences = Array.from({ length: 100 }, (_, index) => ({
    text: "A short CC0 sentence for language model training number " + index + ".",
    language: "en", variant: "en", split: "train", sampleLimit: 2
  }));
  const model = trainNeuralCharacterLanguageModel(sentences, {
    maxVocabulary: 64, embeddingSize: 8, hiddenSize: 8, epochs: 1,
    maxSamples: 500, perDocumentLimit: 96, seed: 92
  });
  assert.equal(model.training.samples, 200);
});

test("accepts short CC0 sentences and balances samples across minority language variants", () => {
  const documents = [
    ...Array.from({ length: 90 }, (_, index) => ({
      text: "this " + index, language: "en", variant: "en", split: "train", sampleLimit: 10
    })),
    ...Array.from({ length: 30 }, (_, index) => ({
      text: "مرحبا " + index, language: "ar", variant: "ar", split: "train", sampleLimit: 10
    })),
    ...Array.from({ length: 30 }, (_, index) => ({
      text: "日本語です" + index, language: "ja", variant: "ja", split: "train", sampleLimit: 10
    }))
  ];
  const model = trainNeuralCharacterLanguageModel(documents, {
    maxVocabulary: 64, embeddingSize: 8, hiddenSize: 8, epochs: 1,
    maxSamples: 300, perDocumentLimit: 96, seed: 93
  });
  assert.equal(model.training.samples, 300);
  assert.deepEqual(Object.keys(model.training.samplesByLocale), ["ar/ar", "en/en", "ja/ja"]);
  assert.deepEqual(Object.values(model.training.samplesByLocale), [100, 100, 100]);
  assert.ok(model.vocabulary.includes("م"));
  assert.ok(model.vocabulary.includes("日"));
});

test("accepts four-codepoint sentences used by the CC0 sentence corpus", () => {
  const documents = Array.from({ length: 120 }, (_, index) => ({
    text: index % 3 === 0 ? "hola" : index % 3 === 1 ? "你好世界" : "مرحبا",
    language: index % 3 === 0 ? "es" : index % 3 === 1 ? "zh" : "ar",
    variant: index % 3 === 0 ? "es" : index % 3 === 1 ? "zh" : "ar",
    split: "train", sampleLimit: 2
  }));
  const model = trainNeuralCharacterLanguageModel(documents, {
    maxVocabulary: 64, embeddingSize: 8, hiddenSize: 8, epochs: 1, maxSamples: 200, seed: 94
  });
  assert.equal(model.training.samples, 200);
});

test("excludes BOS probability from the autoregressive sampling range", () => {
  const model = trainNeuralCharacterLanguageModel(training, {
    maxVocabulary: 96, embeddingSize: 8, hiddenSize: 8, epochs: 1,
    maxSamples: 500, seed: 101
  });
  const characterId = model.vocabulary.indexOf("a");
  assert.ok(characterId >= 3, "fixture character must be in the learned vocabulary");
  model.outputWeights.fill(0);
  model.outputBias.fill(-1000);
  model.outputBias[0] = 1000;
  model.outputBias[characterId] = 999;
  const generated = generateNeuralCharacterText(model, "test", {
    maxCharacters: 1, temperature: 0.85, seed: 6400
  });
  assert.equal(generated, "testa", "BOS must not consume sampling probability or stall generation");
});

test("compares byte-BPE with Unicode-character baseline using lossless byte fallback", () => {
  const tokenizer = trainMultilingualByteBpeTokenizer(training, {
    maxMerges: 24, maxBytesPerLocale: 4096, maxBytesPerDocument: 2048
  });
  const multilingual = [...training, { text: "𑁍🪷漢字", language: "ta", variant: "ta-IN" }];
  for (const item of multilingual) {
    assert.equal(
      decodeMultilingualByteBpe(encodeMultilingualByteBpe(item.text, tokenizer), tokenizer),
      item.text.normalize("NFC")
    );
  }
  const coverage = evaluateMultilingualByteBpeCoverage(tokenizer, holdout);
  assert.equal(Object.keys(coverage).length, 2);
  const unseenCoverage = evaluateMultilingualByteBpeCoverage(tokenizer, [
    { text: "🪷𑁍", language: "ta", variant: "ta-IN" }
  ]);
  assert.ok(unseenCoverage["ta/ta-IN"].byteFallbackRate > 0);
  for (const metric of Object.values(coverage)) {
    assert.ok(metric.tokens > 0);
    assert.ok(metric.bytesPerToken > 0);
    assert.ok(metric.tokensPerCodePoint > 0);
    assert.ok(metric.byteFallbackRate >= 0 && metric.byteFallbackRate <= 1);
  }
});

test("keeps project-original and external source samples represented inside each exact locale", () => {
  const documents = [
    ...Array.from({ length: 30 }, (_, index) => ({
      text: "Original project narrative source sentence " + index + " with a key and a door.",
      language: "en", variant: "en-US", split: "train", sourceId: "project-original"
    })),
    ...Array.from({ length: 500 }, (_, index) => ({
      text: "CC0 sentence source " + index + " about a traveller and a river.",
      language: "en", variant: "en-US", split: "train", sourceId: "tatoeba-cc0", sampleLimit: 2
    }))
  ];
  const model = trainNeuralCharacterLanguageModel(documents, {
    maxVocabulary: 128, embeddingSize: 8, hiddenSize: 8, epochs: 1,
    maxSamples: 120, perDocumentLimit: 4, seed: 108
  });
  assert.ok(model.training.samplesBySource["project-original"] > 0);
  assert.ok(model.training.samplesBySource["tatoeba-cc0"] > 0);
  assert.ok(model.training.samplesByLocaleAndSource["en/en-US|project-original"] > 0);
  assert.ok(model.training.samplesByLocaleAndSource["en/en-US|tatoeba-cc0"] > 0);
});

test("keeps exact locale sample budgets equal when only some locales have a second source", () => {
  const documents = [
    {
      text: "Original English narrative. ".repeat(20),
      language: "en", variant: "en", split: "train", sourceId: "project-original"
    },
    ...Array.from({ length: 100 }, (_, index) => ({
      text: "CC0 sentence " + index + " with a traveller.",
      language: "en", variant: "en", split: "train", sourceId: "tatoeba-cc0", sampleLimit: 2
    })),
    {
      text: "قصة عربية قصيرة عن مسافر ونهر ومفتاح. ".repeat(20),
      language: "ar", variant: "ar", split: "train", sourceId: "project-original"
    }
  ];
  const model = trainNeuralCharacterLanguageModel(documents, {
    maxVocabulary: 256, embeddingSize: 8, hiddenSize: 8, epochs: 1,
    maxSamples: 240, perDocumentLimit: 120, seed: 109
  });
  assert.equal(model.training.samplesByLocale["en/en"], 120);
  assert.equal(model.training.samplesByLocale["ar/ar"], 120);
  assert.equal(model.training.samplesBySource["project-original"], 180);
  assert.equal(model.training.samplesBySource["tatoeba-cc0"], 60);
});

test("project-original samples span the complete short document and include EOS", () => {
  const documents = [{
    text: "abcd", language: "en", variant: "en-US", split: "train",
    sourceId: "project-original"
  }];
  const vocabulary = buildNeuralCharacterVocabulary(documents, 32);
  const samples = makeNeuralCharacterSamples(documents, vocabulary, {
    maxSamples: 5, perDocumentLimit: 160, contextLength: 2
  });
  assert.deepEqual(samples.map(sample => vocabulary[sample[1]]), ["a", "b", "c", "d", "<EOS>"]);
});

test("explicit short-sentence sample limits take distributed interior positions", () => {
  const documents = [{
    text: "abcdefghij", language: "en", variant: "en", split: "train",
    sourceId: "tatoeba-cc0", sampleLimit: 2
  }];
  const vocabulary = buildNeuralCharacterVocabulary(documents, 32);
  const samples = makeNeuralCharacterSamples(documents, vocabulary, {
    maxSamples: 2, perDocumentLimit: 160, contextLength: 2
  });
  assert.deepEqual(samples.map(sample => vocabulary[sample[1]]), ["c", "h"]);
});
