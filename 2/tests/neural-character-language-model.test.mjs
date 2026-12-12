import test from "node:test";
import assert from "node:assert/strict";
import {
  trainNeuralCharacterLanguageModel,
  getNeuralCharacterSourceFamily,
  evaluateNeuralCharacterLanguageModel,
  generateNeuralCharacterText,
  serializeNeuralCharacterLanguageModel,
  summarizeNeuralCharacterVocabularyCoverage,
  buildNeuralCharacterVocabulary,
  makeNeuralCharacterSamples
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
function asSyntheticSoftwareFixtures(documents) {
  return documents.map(document => {
    const original = document.sourceId;
    const family = original === "licensed-cc0" ||
      original === "tatoeba-cc0" ||
      original === "ai4bharat-indiccorp-v2-5k" ||
      original === "mozilla-common-voice" ||
      original === "multilingual-open-text-mot" ||
      original === "wikimedia-wikisource"
      ? "licensed-external"
      : "project-original";
    return { ...document, sourceId: "synthetic-test:" + family + ":" + String(original ?? "unspecified") };
  });
}

function trainSyntheticSoftwareFixtureModel(documents, options = {}) {
  return trainNeuralCharacterLanguageModel(asSyntheticSoftwareFixtures(documents), {
    ...options, allowSyntheticTestData: true
  });
}


test("trains a Unicode autoregressive neural model and evaluates held-out text", () => {
  const model = trainSyntheticSoftwareFixtureModel(training, {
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
  assert.ok(metrics.targetUtf8Bytes > 0);
  assert.ok(Number.isFinite(metrics.bitsPerByte) && metrics.bitsPerByte > 0);
  const generated = generateNeuralCharacterText(model, "La niña", { maxCharacters: 32, seed: 7 });
  assert.ok(generated.startsWith("La niña"));
  assert.ok(Array.from(generated).length >= Array.from("La niña").length);
  const serialized = JSON.parse(serializeNeuralCharacterLanguageModel(model));
  assert.equal(serialized.format, model.format);
  assert.ok(Array.isArray(serialized.outputWeights));
});

test("accepts an expanded 4096-token vocabulary budget for multilingual scripts", () => {
  const model = trainSyntheticSoftwareFixtureModel(training, {
    maxVocabulary: 4096, embeddingSize: 8, hiddenSize: 8, epochs: 1, maxSamples: 500, seed: 102
  });
  assert.ok(model.vocabularySize <= 4096);
  assert.throws(() => trainSyntheticSoftwareFixtureModel(training, {
    maxVocabulary: 4097, embeddingSize: 8, hiddenSize: 8, epochs: 1, maxSamples: 500, seed: 102
  }), /maxVocabulary/u);
});

test("fills the expanded vocabulary with 4093 distinct code points plus reserved tokens", () => {
  const text = Array.from({ length: 4093 }, (_, index) => String.fromCodePoint(0x4E00 + index)).join("");
  const model = trainSyntheticSoftwareFixtureModel([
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
  const model = trainSyntheticSoftwareFixtureModel(documents, {
    maxVocabulary: 128, embeddingSize: 8, hiddenSize: 8, epochs: 1, maxSamples: 500, seed: 98
  });
  const cjkTokens = model.vocabulary.filter(character => /^[\u4E00-\u9FFF]$/u.test(character));
  const latinTokens = model.vocabulary.filter(character => /^[a-z]$/u.test(character));
  assert.ok(cjkTokens.length >= 110, "CJK quota should scale with the 400-codepoint inventory");
  assert.ok(latinTokens.length >= 5, "Latin coverage must remain represented");
  assert.ok(model.vocabulary.length <= 128);
});

test("reports exact Unicode vocabulary coverage by base language and target variant", () => {
  const model = trainSyntheticSoftwareFixtureModel(training, {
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
  const model = trainSyntheticSoftwareFixtureModel(training, {
    maxVocabulary: 96, embeddingSize: 8, hiddenSize: 8, epochs: 1,
    maxSamples: 500, contextLength: 12, seed: 95
  });
  assert.equal(model.contextLength, 12);
  assert.equal(model.inputWeights.length, model.hiddenSize * model.embeddingSize * 12);
  const generated = generateNeuralCharacterText(model, "La niña recordó", { maxCharacters: 12, seed: 96 });
  assert.ok(generated.startsWith("La niña recordó"));
  assert.throws(() => trainSyntheticSoftwareFixtureModel(training, { contextLength: 17 }), /contextLength/u);
});

test("rejects evaluation leakage into the training split and invalid generation limits", () => {
  assert.throws(() => trainSyntheticSoftwareFixtureModel([{ ...training[0], split: "test" }]), /Partición/u);
  const model = trainSyntheticSoftwareFixtureModel(training, { maxVocabulary: 64, maxSamples: 400, epochs: 1 });
  assert.throws(() => generateNeuralCharacterText(model, "", { maxCharacters: 0 }), /maxCharacters/u);
  assert.throws(() => evaluateNeuralCharacterLanguageModel(model, []), /documentos/u);
});

test("honors a smaller per-document sample budget for large sentence corpora", () => {
  const sentences = Array.from({ length: 100 }, (_, index) => ({
    text: "A short CC0 sentence for language model training number " + index + ".",
    language: "en", variant: "en", split: "train", sampleLimit: 2
  }));
  const model = trainSyntheticSoftwareFixtureModel(sentences, {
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
  const model = trainSyntheticSoftwareFixtureModel(documents, {
    maxVocabulary: 64, embeddingSize: 8, hiddenSize: 8, epochs: 1,
    maxSamples: 300, perDocumentLimit: 96, seed: 93
  });
  assert.equal(model.training.samples, 300);
  assert.deepEqual(Object.keys(model.training.samplesByLocale), ["ar/ar", "en/en", "ja/ja"]);
  assert.deepEqual(Object.values(model.training.samplesByLocale), [100, 100, 100]);
  assert.ok(model.vocabulary.includes("م"));
  assert.ok(model.vocabulary.includes("日"));
});

test("uses a wider per-document sample budget for short external text without exceeding EOS", () => {
  const documents = [{
    text: "abcdefghijkl", language: "en", variant: "en", split: "train",
    sourceId: "tatoeba-cc0", sampleLimit: 8
  }];
  const vocabulary = buildNeuralCharacterVocabulary(documents, 64);
  const samples = makeNeuralCharacterSamples(documents, vocabulary, {
    maxSamples: 100, perDocumentLimit: 96, perLocaleSampleLimit: 32, contextLength: 8
  });
  assert.equal(samples.length, 8);
  assert.ok(samples.some(sample => sample[1] === 2), "external short-text sampling must include EOS");
  assert.ok(samples.every(sample => sample[3] === "tatoeba-cc0"));
});

test("accepts four-codepoint sentences used by the CC0 sentence corpus", () => {
  const documents = Array.from({ length: 120 }, (_, index) => ({
    text: index % 3 === 0 ? "hola" : index % 3 === 1 ? "你好世界" : "مرحبا",
    language: index % 3 === 0 ? "es" : index % 3 === 1 ? "zh" : "ar",
    variant: index % 3 === 0 ? "es" : index % 3 === 1 ? "zh" : "ar",
    split: "train", sampleLimit: 2
  }));
  const model = trainSyntheticSoftwareFixtureModel(documents, {
    maxVocabulary: 64, embeddingSize: 8, hiddenSize: 8, epochs: 1, maxSamples: 200, seed: 94
  });
  assert.equal(model.training.samples, 200);
});

test("excludes BOS probability from the autoregressive sampling range", () => {
  const model = trainSyntheticSoftwareFixtureModel(training, {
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

test("balances training samples across source provenance within each exact locale", () => {
  const documents = [
    ...Array.from({ length: 12 }, (_, index) => ({
      text: "original corpus sample " + index + " contains enough words",
      language: "en", variant: "en-US", split: "train",
      sourceId: "project-original"
    })),
    ...Array.from({ length: 12 }, (_, index) => ({
      text: "external corpus sample " + index + " contains enough words",
      language: "en", variant: "en-US", split: "train",
      sourceId: "tatoeba-cc0"
    }))
  ];
  const vocabulary = buildNeuralCharacterVocabulary(documents, 128);
  const samples = makeNeuralCharacterSamples(documents, vocabulary, {
    maxSamples: 20, perDocumentLimit: 10, contextLength: 4, perLocaleSampleLimit: 20
  });
  const bySource = new Map();
  for (const sample of samples) bySource.set(sample[3], (bySource.get(sample[3]) ?? 0) + 1);
  assert.equal(samples.length, 20);
  assert.deepEqual([...bySource.entries()].sort(), [["project-original", 10], ["tatoeba-cc0", 10]]);
});

test("source-family labels require explicit approved external training provenance", () => {
  assert.throws(() => trainNeuralCharacterLanguageModel([training[0]], {
    maxVocabulary: 64, embeddingSize: 4, hiddenSize: 8, epochs: 1, maxSamples: 100
  }), /sourceId requerido/u,
  "training provenance must be checked before any fitting when sourceId is omitted");
  for (const sourceId of [
    "AREA2-DATA30-ORIGINAL-WRITTEN-CORPUS",
    "AREA2-DATA97-ORIGINAL-ARGUMENTATIVE-ESSAY-SUPPLEMENT",
    "AREA2-DATA110-ORIGINAL-COMMUNITY-SERVICE-STORIES-30",
    "AREA2-DATA115-ORIGINAL-COMMUNITY-ARCHIVE-NOTES-30",
    "AREA2-DATA136-ORIGINAL-COMMUNITY-ARCHIVE-RESTORATION-NOTES-30"
  ]) {
    assert.throws(() => getNeuralCharacterSourceFamily(sourceId), /sin admisión explícita/u);
  }
  for (const sourceId of ["ai4bharat-indiccorp-v2-5k", "mozilla-common-voice",
    "tatoeba-cc0", "wikimedia-wikisource", "multilingual-open-text-mot"]) {
    assert.equal(getNeuralCharacterSourceFamily(sourceId), "licensed-external");
  }
  assert.throws(() => getNeuralCharacterSourceFamily(""), /sourceId requerido/u);
  assert.throws(() => getNeuralCharacterSourceFamily("unregistered-external-snapshot"),
    /sin admisión explícita/u);
  assert.throws(() => getNeuralCharacterSourceFamily("synthetic-test:project-original:AREA2-DATA30"), /allowSyntheticTestData=true/u);
  assert.equal(getNeuralCharacterSourceFamily("synthetic-test:project-original:AREA2-DATA30", { allowSyntheticTestData: true }),
    "synthetic-test:project-original");
  assert.equal(getNeuralCharacterSourceFamily("synthetic-test:licensed-external:tatoeba-cc0", { allowSyntheticTestData: true }),
    "synthetic-test:licensed-external");
  assert.throws(() => getNeuralCharacterSourceFamily("amazon-massive"),
    /sin admisión explícita/u);
});

test("family-balanced sampling prevents project shards from crowding out licensed external feeds", () => {
  const documents = [];
  for (const sourceId of [
    "AREA2-DATA30-ORIGINAL-WRITTEN-CORPUS",
    "AREA2-DATA92-ORIGINAL-DIARY-SUPPLEMENT",
    "AREA2-DATA93-ORIGINAL-DIALOGUE-SUPPLEMENT",
    "tatoeba-cc0"
  ]) {
    for (let index = 0; index < 8; index += 1) {
      documents.push({
        text: (sourceId + " independent multilingual training text " + index + ". ").repeat(8),
        language: "en", variant: "en-US", split: "train", sourceId, sampleLimit: 8
      });
    }
  }
  const options = {
    maxSamples: 100, perDocumentLimit: 8, perLocaleSampleLimit: 100,
    contextLength: 4, epochs: 1, seed: 30121212
  };
  const baseline = trainSyntheticSoftwareFixtureModel(documents, {
    maxVocabulary: 128, embeddingSize: 4, hiddenSize: 8, ...options
  });
  const familyBalanced = trainSyntheticSoftwareFixtureModel(documents, {
    maxVocabulary: 128, embeddingSize: 4, hiddenSize: 8,
    ...options,
    samplingStrategy: "round-robin-by-exact-locale-and-source-family-v4"
  });
  assert.equal(baseline.training.samples, 100);
  assert.equal(familyBalanced.training.samples, 100);
  assert.deepEqual(baseline.training.samplesBySourceFamily, {
    "synthetic-test:licensed-external": 25, "synthetic-test:project-original": 75
  });
  assert.deepEqual(familyBalanced.training.samplesBySourceFamily, {
    "synthetic-test:licensed-external": 50, "synthetic-test:project-original": 50
  });
  assert.equal(familyBalanced.training.samplesBySource["synthetic-test:licensed-external:tatoeba-cc0"], 50);
  assert.equal(familyBalanced.training.samplingStrategy,
    "round-robin-by-exact-locale-and-source-family-v4");
});

test("includes EOS targets when sampling short documents", () => {
  const documents = [{ text: "hola", language: "es", variant: "es", split: "train", sourceId: "fixture" }];
  const vocabulary = buildNeuralCharacterVocabulary(documents, 64);
  const samples = makeNeuralCharacterSamples(documents, vocabulary, {
    maxSamples: 2, perDocumentLimit: 2, contextLength: 4, perLocaleSampleLimit: 2
  });
  assert.ok(samples.some(sample => sample[1] === 2), "short-document sampling must include the EOS target");
});

test("reports UTF-8 bits per byte using the actual Unicode target-byte denominator", () => {
  const model = trainSyntheticSoftwareFixtureModel(training, {
    maxVocabulary: 128, embeddingSize: 8, hiddenSize: 8, epochs: 1, maxSamples: 500, seed: 107
  });
  const metrics = evaluateNeuralCharacterLanguageModel(model, [
    { text: "日本語の鍵", language: "ja", variant: "ja" }
  ], { maxSamples: 100 });
  assert.equal(metrics.samples, 6, "five code points plus EOS are scored");
  assert.equal(metrics.targetUtf8Bytes, 15, "the five Japanese code points occupy fifteen UTF-8 bytes");
  assert.ok(Math.abs(metrics.bitsPerByte -
    (metrics.crossEntropy * metrics.samples / Math.LN2 / 15)) < 1e-12);
});


test("equal-base-language sampling gives each language the same budget across its exact variants", () => {
  const documents = [];
  const variants = {
    en: ["en", "en-GB", "en-US"],
    es: ["es", "es-ES"]
  };
  for (const [language, tags] of Object.entries(variants)) {
    for (const variant of tags) {
      for (const sourceId of ["project-original", "licensed-cc0"]) {
        for (let index = 0; index < 12; index += 1) {
          documents.push({
            text: (language + " " + variant + " " + sourceId +
              " documents contain useful context and enough characters. ").repeat(12) + index,
            language, variant, split: "train", sourceId, sampleLimit: 64
          });
        }
      }
    }
  }
  const vocabulary = buildNeuralCharacterVocabulary(documents, 128);
  const options = {
    maxSamples: 100, perDocumentLimit: 96, perLocaleSampleLimit: 32,
    perLanguageSampleLimit: 50, contextLength: 4,
    samplingStrategy: "round-robin-by-base-language-exact-locale-and-source-v3"
  };
  const samples = makeNeuralCharacterSamples(documents, vocabulary, options);
  assert.equal(samples.length, 100);
  const counts = new Map();
  for (const sample of samples) {
    const language = sample[2].slice(0, sample[2].indexOf("/"));
    counts.set(language, (counts.get(language) ?? 0) + 1);
  }
  assert.deepEqual([...counts.entries()].sort(), [["en", 50], ["es", 50]]);

  const model = trainSyntheticSoftwareFixtureModel(documents, {
    maxVocabulary: 128, embeddingSize: 4, hiddenSize: 8, contextLength: 4,
    epochs: 1, learningRate: 0.02, seed: 30121130, ...options
  });
  assert.deepEqual(model.training.samplesByLanguage, { en: 50, es: 50 });
  assert.equal(model.training.samplingStrategy, options.samplingStrategy);
  assert.equal(model.training.samplingDiagnostics.commonLanguageSampleQuota, 50);
  assert.equal(Object.keys(model.training.samplesByLocale).length, 5);
});
