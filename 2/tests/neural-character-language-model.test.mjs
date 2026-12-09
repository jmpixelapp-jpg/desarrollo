import test from "node:test";
import assert from "node:assert/strict";
import {
  trainNeuralCharacterLanguageModel,
  evaluateNeuralCharacterLanguageModel,
  generateNeuralCharacterText,
  serializeNeuralCharacterLanguageModel,
  summarizeNeuralCharacterVocabularyCoverage,
  filterNeuralCharacterLanguageModelDocuments
} from "../scripts/neural-character-language-model.mjs";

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
  assert.ok(model.training.endOfDocumentSamples > 0, "training must include end-of-document EOS targets");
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

test("retains bounded EOS targets when the global sample budget truncates source buckets", () => {
  const documents = Array.from({ length: 40 }, (_, index) => ({
    text: "A sufficiently long training document number " + index + " with useful context.",
    language: index % 2 === 0 ? "en" : "fr",
    variant: index % 2 === 0 ? "en" : "fr",
    split: "train",
    sampleLimit: 6,
    sourceId: index % 2 === 0 ? "project-original" : "wikimedia-wikisource"
  }));
  const model = trainNeuralCharacterLanguageModel(documents, {
    maxVocabulary: 96, embeddingSize: 4, hiddenSize: 8, epochs: 1,
    maxSamples: 200, perDocumentLimit: 6, seed: 109
  });
  assert.equal(model.training.samples, 200);
  assert.equal(model.training.endOfDocumentSamples, 2);
  assert.ok(model.training.endOfDocumentSamples / model.training.samples <= 0.05);
});

test("two-sample external records do not spend half their budget on EOS", () => {
  const twoSampleDocuments = Array.from({ length: 100 }, (_, index) => ({
    text: "abcdefghij record " + index,
    language: "en", variant: "en", split: "train",
    sampleLimit: 2, sourceId: "amazon-massive"
  }));
  const twoSampleModel = trainNeuralCharacterLanguageModel(twoSampleDocuments, {
    maxVocabulary: 64, embeddingSize: 4, hiddenSize: 8, epochs: 1,
    maxSamples: 200, seed: 107
  });
  assert.equal(twoSampleModel.training.samples, 200);
  assert.equal(twoSampleModel.training.endOfDocumentSamples, 0);

  const threeSampleDocuments = twoSampleDocuments.map(document => ({ ...document, sampleLimit: 3 }));
  const threeSampleModel = trainNeuralCharacterLanguageModel(threeSampleDocuments, {
    maxVocabulary: 64, embeddingSize: 4, hiddenSize: 8, epochs: 1,
    maxSamples: 300, seed: 108
  });
  assert.equal(threeSampleModel.training.samples, 300);
  assert.equal(threeSampleModel.training.endOfDocumentSamples, 100);
});

test("minimum visible generation length delays EOS until the requested characters exist", () => {
  const model = trainNeuralCharacterLanguageModel(training, {
    maxVocabulary: 128, embeddingSize: 8, hiddenSize: 12, epochs: 1, maxSamples: 500, seed: 104
  });
  model.outputBias[2] = 1000;
  const generated = generateNeuralCharacterText(model, "La", {
    maxCharacters: 12, minCharacters: 5, temperature: 0.85, seed: 105
  });
  assert.equal(Array.from(generated).length - Array.from("La").length, 5);
  assert.throws(() => generateNeuralCharacterText(model, "La", {
    maxCharacters: 4, minCharacters: 5
  }), /minCharacters/u);
});

test("accepts an expanded 8192-token vocabulary budget for multilingual scripts", () => {
  const model = trainNeuralCharacterLanguageModel(training, {
    maxVocabulary: 8192, embeddingSize: 8, hiddenSize: 8, epochs: 1, maxSamples: 500, seed: 102
  });
  assert.ok(model.vocabularySize <= 8192);
  assert.throws(() => trainNeuralCharacterLanguageModel(training, {
    maxVocabulary: 16385, embeddingSize: 8, hiddenSize: 8, epochs: 1, maxSamples: 500, seed: 102
  }), /maxVocabulary/u);
});

test("fills the expanded vocabulary with 8189 distinct CJK code points plus reserved tokens", () => {
  const text = Array.from({ length: 8189 }, (_, index) => String.fromCodePoint(0x4E00 + index)).join("");
  const model = trainNeuralCharacterLanguageModel([
    { text, language: "zh", variant: "zh", split: "train" }
  ], {
    maxVocabulary: 8192, embeddingSize: 8, hiddenSize: 8, epochs: 1,
    maxSamples: 128, perDocumentLimit: 128, seed: 103
  });
  assert.equal(model.vocabularySize, 8192);
  assert.equal(model.vocabulary.filter(token => token.startsWith("<")).length, 3);
});

test("allocates shared vocabulary proportionally to CJK character diversity", () => {
  const cjkText = Array.from({ length: 400 }, (_, index) => String.fromCodePoint(0x4E00 + index)).join("");
  const latinText = "the traveller remembers the river and opens the door repeatedly ";
  const documents = [
    { text: cjkText, language: "zh", variant: "zh", split: "train" },
    ...Array.from({ length: 50 }, (_, index) => ({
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


test("filters short mixed-source fragments and reports exclusions without hiding malformed records", () => {
  const documents = [
    { text: "abc", language: "en", variant: "en", split: "train", sourceId: "wikisource" },
    { text: "你好世界", language: "zh", variant: "zh", split: "train", sourceId: "wikisource" },
    { text: "  hola  ", language: "es", variant: "es", split: "train", sourceId: "tatoeba-cc0" },
    { text: "x", language: "en", variant: "en", split: "train", sourceId: "amazon-massive" },
    null
  ];
  const result = filterNeuralCharacterLanguageModelDocuments(documents);
  assert.equal(result.documents.length, 3);
  assert.equal(result.excludedDocuments, 2);
  assert.deepEqual(result.excludedBySource, {
    "amazon-massive": 1,
    "wikisource": 1
  });
  assert.equal(result.documents[0].text, "你好世界");
  assert.equal(result.documents[1].text, "  hola  ");
  assert.equal(result.documents[2], null, "malformed records must reach strict validation");
  assert.throws(() => trainNeuralCharacterLanguageModel(result.documents), /Documento de lenguaje/u);
  assert.throws(() => filterNeuralCharacterLanguageModelDocuments([]), /documentos/u);
});

test("balances the neural sample budget across external corpus sources within each exact locale", () => {
  const documents = [
    ...Array.from({ length: 50 }, (_, index) => ({
      text: "sentence from Tatoeba source " + index,
      language: "en", variant: "en", split: "train", sampleLimit: 1, sourceId: "tatoeba-cc0"
    })),
    ...Array.from({ length: 50 }, (_, index) => ({
      text: "utterance from MASSIVE source " + index,
      language: "en", variant: "en", split: "train", sampleLimit: 1, sourceId: "amazon-massive"
    }))
  ];
  const model = trainNeuralCharacterLanguageModel(documents, {
    maxVocabulary: 96, embeddingSize: 8, hiddenSize: 8, epochs: 1,
    maxSamples: 100, perDocumentLimit: 1, seed: 106
  });
  assert.equal(model.training.samples, 100);
  assert.deepEqual(model.training.samplesBySource, {
    "amazon-massive": 50,
    "tatoeba-cc0": 50
  });
});
