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
  { text: "La niña encontró una llave junto al río. La llave abrió la puerta azul.", language: "es", variant: "es-ES", split: "train", sourceId: "AREA2-TEST-OWNED-CORPUS" },
  { text: "La niña recordó el mapa y regresó a la casa. La puerta quedó abierta.", language: "es", variant: "es-MX", split: "train", sourceId: "AREA2-TEST-OWNED-CORPUS" },
  { text: "The traveller found a silver key beside the river. The key opened a blue door.", language: "en", variant: "en-US", split: "train", sourceId: "AREA2-TEST-OWNED-CORPUS" },
  { text: "The traveller remembered the map and returned home. The door remained open.", language: "en", variant: "en-GB", split: "train", sourceId: "AREA2-TEST-OWNED-CORPUS" },
  { text: "العالم وجد مفتاحا قرب النهر ثم فتح الباب.", language: "ar", variant: "ar", split: "train", sourceId: "AREA2-TEST-OWNED-CORPUS" },
  { text: "日本語の物語では、旅人が古い鍵を見つけて扉を開けた。", language: "ja", variant: "ja", split: "train", sourceId: "AREA2-TEST-OWNED-CORPUS" }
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
    { text, language: "zh", variant: "zh", split: "train", sourceId: "AREA2-TEST-CJK-CORPUS" }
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
    { text: cjkText, language: "zh", variant: "zh", split: "train", sourceId: "AREA2-TEST-CJK-CORPUS" },
    ...Array.from({ length: 20 }, (_, index) => ({
      text: latinText + index, language: "en", variant: "en", split: "train", sourceId: "AREA2-TEST-LATIN-CORPUS"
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
    language: "en", variant: "en", split: "train", sourceId: "AREA2-TEST-SENTENCES", sampleLimit: 2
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
      text: "this " + index, language: "en", variant: "en", split: "train", sourceId: "AREA2-TEST-SHORT-SENTENCES", sampleLimit: 10
    })),
    ...Array.from({ length: 30 }, (_, index) => ({
      text: "مرحبا " + index, language: "ar", variant: "ar", split: "train", sourceId: "AREA2-TEST-SHORT-SENTENCES", sampleLimit: 10
    })),
    ...Array.from({ length: 30 }, (_, index) => ({
      text: "日本語です" + index, language: "ja", variant: "ja", split: "train", sourceId: "AREA2-TEST-SHORT-SENTENCES", sampleLimit: 10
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
    split: "train", sourceId: "AREA2-TEST-CC0-FOUR-CODEPOINT", sampleLimit: 2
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

test("balances training samples across source provenance within each exact locale", () => {
  const documents = [
    ...Array.from({ length: 12 }, (_, index) => ({
      text: "original corpus sample " + index + " contains enough words",
      language: "en", variant: "en-US", split: "train",
      sourceId: "AREA2-DATA30-TEST-PROJECT-SOURCE"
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
  assert.deepEqual([...bySource.entries()].sort(), [["AREA2-DATA30-TEST-PROJECT-SOURCE", 10], ["tatoeba-cc0", 10]]);
});

test("source-family labels require explicit approved external training provenance", () => {
  assert.equal(getNeuralCharacterSourceFamily("AREA2-DATA30-ORIGINAL-WRITTEN-CORPUS"), "project-original");
  assert.equal(getNeuralCharacterSourceFamily("AREA2-DATA136-ORIGINAL-COMMUNITY-ARCHIVE-RESTORATION-NOTES-30"), "project-original");
  for (const sourceId of ["ai4bharat-indiccorp-v2-5k", "mozilla-common-voice",
    "tatoeba-cc0", "wikimedia-wikisource", "multilingual-open-text-mot"]) {
    assert.equal(getNeuralCharacterSourceFamily(sourceId), "licensed-external");
  }
  assert.throws(() => getNeuralCharacterSourceFamily(""), /sourceId requerido/u);
  assert.equal(getNeuralCharacterSourceFamily("unspecified"), "unclassified");
  assert.throws(() => getNeuralCharacterSourceFamily("unregistered-external-snapshot"),
    /sin admisión explícita/u);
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
  const baseline = trainNeuralCharacterLanguageModel(documents, {
    maxVocabulary: 128, embeddingSize: 4, hiddenSize: 8, ...options
  });
  const familyBalanced = trainNeuralCharacterLanguageModel(documents, {
    maxVocabulary: 128, embeddingSize: 4, hiddenSize: 8,
    ...options,
    samplingStrategy: "round-robin-by-exact-locale-and-source-family-v4"
  });
  assert.equal(baseline.training.samples, 100);
  assert.equal(familyBalanced.training.samples, 100);
  assert.deepEqual(baseline.training.samplesBySourceFamily, {
    "licensed-external": 25, "project-original": 75
  });
  assert.deepEqual(familyBalanced.training.samplesBySourceFamily, {
    "licensed-external": 50, "project-original": 50
  });
  assert.equal(familyBalanced.training.samplesBySource["tatoeba-cc0"], 50);
  assert.equal(familyBalanced.training.samplingStrategy,
    "round-robin-by-exact-locale-and-source-family-v4");
});

test("v5 balances source families across regional variants within each base-language budget", () => {
  const documents = [];
  const variants = {
    en: ["en", "en-GB", "en-US"],
    es: ["es", "es-ES"]
  };
  for (const [language, tags] of Object.entries(variants)) {
    for (const variant of tags) {
      const sourceIds = variant === language
        ? ["AREA2-DATA30-TEST-PROJECT-SOURCE", "tatoeba-cc0"]
        : ["AREA2-DATA30-TEST-PROJECT-SOURCE"];
      for (const sourceId of sourceIds) {
        for (let index = 0; index < 8; index += 1) {
          documents.push({
            text: (language + " " + variant + " " + sourceId +
              " independent training document with enough text. ").repeat(8) + index,
            language, variant, split: "train", sourceId, sampleLimit: 64
          });
        }
      }
    }
  }
  const options = {
    maxSamples: 100, perDocumentLimit: 64, perLocaleSampleLimit: 32,
    perLanguageSampleLimit: 50, contextLength: 4,
    samplingStrategy: "round-robin-by-base-language-and-source-family-across-variants-v5"
  };
  const model = trainNeuralCharacterLanguageModel(documents, {
    maxVocabulary: 128, embeddingSize: 4, hiddenSize: 8,
    epochs: 1, seed: 30121213, ...options
  });

  assert.deepEqual(model.training.samplesByLanguage, { en: 50, es: 50 });
  assert.equal(model.training.samplingDiagnostics.commonLanguageSampleQuota, 50);
  assert.equal(Object.keys(model.training.samplesByLocale).length, 5);
  for (const language of ["en", "es"]) {
    const byFamily = new Map();
    for (const [localeAndSource, count] of Object.entries(model.training.samplesByLocaleAndSource)) {
      const separator = localeAndSource.indexOf("|");
      const locale = localeAndSource.slice(0, separator);
      const sourceId = localeAndSource.slice(separator + 1);
      const sampleLanguage = locale.slice(0, locale.indexOf("/"));
      if (sampleLanguage !== language) continue;
      const family = getNeuralCharacterSourceFamily(sourceId);
      byFamily.set(family, (byFamily.get(family) ?? 0) + count);
    }
    assert.equal([...byFamily.values()].reduce((sum, count) => sum + count, 0), 50);
    assert.ok(Math.abs((byFamily.get("licensed-external") ?? 0) -
      (byFamily.get("project-original") ?? 0)) <= 2);
  }
});

test("v6 preserves per-language caps without truncating every language to the minimum available count", () => {
  const documents = [];
  const variants = {
    en: ["en", "en-GB", "en-US"],
    es: ["es", "es-ES"]
  };
  for (const [language, tags] of Object.entries(variants)) {
    for (const variant of tags) {
      const sourceIds = variant === language
        ? ["AREA2-DATA30-TEST-PROJECT-SOURCE", "tatoeba-cc0"]
        : ["AREA2-DATA30-TEST-PROJECT-SOURCE"];
      for (const sourceId of sourceIds) {
        for (let index = 0; index < 8; index += 1) {
          documents.push({
            text: (language + " " + variant + " " + sourceId +
              " independently written sample sentence for training. ").repeat(8) + index,
            language, variant, split: "train", sourceId, sampleLimit: 64
          });
        }
      }
    }
  }
  documents.push({
    text: "हिन्दी में सीमित लेकिन सत्यापित प्रशिक्षण उदाहरण।",
    language: "hi", variant: "hi", split: "train",
    sourceId: "ai4bharat-indiccorp-v2-5k", sampleLimit: 7
  });
  const model = trainNeuralCharacterLanguageModel(documents, {
    maxVocabulary: 128, embeddingSize: 4, hiddenSize: 8,
    epochs: 1, seed: 30121214, maxSamples: 150,
    perDocumentLimit: 64, perLocaleSampleLimit: 32,
    perLanguageSampleLimit: 50, contextLength: 4,
    samplingStrategy: "round-robin-by-base-language-family-with-available-sample-cap-v6"
  });

  assert.deepEqual(model.training.samplesByLanguage, { en: 50, es: 50, hi: 7 });
  assert.equal(model.training.samples, 107);
  assert.equal(model.training.samplingDiagnostics.commonLanguageSampleQuota, 7);
  assert.deepEqual(model.training.samplingDiagnostics.selectedSamplesByLanguage, {
    en: 50, es: 50, hi: 7
  });
  assert.ok(Object.values(model.training.samplesByLanguage).every(count => count <= 50));
  assert.equal(model.training.samplingStrategy,
    "round-robin-by-base-language-family-with-available-sample-cap-v6");
  assert.equal(model.training.sourceFamilyBalancing, true);
  assert.equal(model.training.sourceFamilyBalancing, true);
});

test("v7 weights licensed external samples to 20 percent across regional variants", () => {
  const documents = [];
  const variants = {
    en: ["en", "en-GB", "en-US"],
    es: ["es", "es-ES"]
  };
  for (const [language, tags] of Object.entries(variants)) {
    for (const variant of tags) {
      const sourceIds = variant === language
        ? ["AREA2-DATA30-TEST-PROJECT-SOURCE", "tatoeba-cc0"]
        : ["AREA2-DATA30-TEST-PROJECT-SOURCE"];
      for (const sourceId of sourceIds) {
        for (let index = 0; index < 8; index += 1) {
          documents.push({
            text: (language + " " + variant + " " + sourceId +
              " independently authored training sentence for weighted sampling. ").repeat(8) + index,
            language, variant, split: "train", sourceId, sampleLimit: 64
          });
        }
      }
    }
  }
  const options = {
    maxVocabulary: 128, embeddingSize: 4, hiddenSize: 8, epochs: 1,
    seed: 30121215, maxSamples: 100, perDocumentLimit: 64,
    perLocaleSampleLimit: 32, perLanguageSampleLimit: 50,
    contextLength: 4,
    samplingStrategy: "round-robin-by-base-language-weighted-source-family-across-variants-v7",
    licensedExternalSampleShare: 0.2
  };
  const model = trainNeuralCharacterLanguageModel(documents, options);

  assert.deepEqual(model.training.samplesByLanguage, { en: 50, es: 50 });
  assert.equal(model.training.samples, 100);
  assert.deepEqual(model.training.samplesBySourceFamily, {
    "licensed-external": 20, "project-original": 80
  });
  assert.equal(model.training.samplesBySource["tatoeba-cc0"], 20);
  assert.deepEqual(
    model.training.samplingDiagnostics.sourceFamilySampleQuotasByLanguage,
    {
      en: { "project-original": 40, "licensed-external": 10 },
      es: { "project-original": 40, "licensed-external": 10 }
    }
  );
  assert.equal(model.training.sourceFamilyBalancing, true);
  assert.equal(model.training.samplingStrategy,
    "round-robin-by-base-language-weighted-source-family-across-variants-v7");
  assert.throws(() => trainNeuralCharacterLanguageModel(documents, {
    ...options, licensedExternalSampleShare: 0
  }), /licensedExternalSampleShare debe estar entre 0 y 0.5/u);
});

test("v7 never exceeds the external share when project-original supply is scarce", () => {
  const documents = [];
  for (const sourceId of ["AREA2-DATA30-TEST-PROJECT-SOURCE", "tatoeba-cc0"]) {
    for (let index = 0; index < 8; index += 1) {
      documents.push({
        text: ("हिन्दी का स्वतंत्र प्रशिक्षण उदाहरण " + sourceId + " ").repeat(8) + index,
        language: "hi", variant: "hi", split: "train", sourceId, sampleLimit: 64
      });
    }
  }
  const model = trainNeuralCharacterLanguageModel(documents, {
    maxVocabulary: 128, embeddingSize: 4, hiddenSize: 8, epochs: 1,
    seed: 30121216, maxSamples: 200, perDocumentLimit: 64,
    perLocaleSampleLimit: 100, perLanguageSampleLimit: 200,
    contextLength: 4,
    samplingStrategy: "round-robin-by-base-language-weighted-source-family-across-variants-v7",
    licensedExternalSampleShare: 0.2
  });

  assert.equal(model.training.samples, 125);
  assert.deepEqual(model.training.samplesByLanguage, { hi: 125 });
  assert.deepEqual(model.training.samplesBySourceFamily, {
    "licensed-external": 25, "project-original": 100
  });
  assert.deepEqual(model.training.samplingDiagnostics.sourceFamilySampleQuotasByLanguage, {
    hi: { "project-original": 100, "licensed-external": 25 }
  });
  assert.equal(
    model.training.samplesBySourceFamily["licensed-external"] / model.training.samples,
    0.2
  );
});

test("v8 preserves paired reference counts per language while replacing at most 20 percent with licensed external samples", () => {
  const documents = [];
  const variants = {
    en: ["en", "en-GB", "en-US"],
    es: ["es", "es-ES"]
  };
  for (const [language, tags] of Object.entries(variants)) {
    for (const variant of tags) {
      const sourceIds = variant === language
        ? ["AREA2-DATA30-TEST-PROJECT-SOURCE", "tatoeba-cc0"]
        : ["AREA2-DATA30-TEST-PROJECT-SOURCE"];
      for (const sourceId of sourceIds) {
        for (let index = 0; index < 8; index += 1) {
          documents.push({
            text: (language + " " + variant + " " + sourceId +
              " independent training material for paired multilingual source sampling. ").repeat(8) + index,
            language, variant, split: "train", sourceId, sampleLimit: 64
          });
        }
      }
    }
  }
  const quotas = { en: 60, es: 40 };
  const localeQuotas = {
    "en/en": 20, "en/en-GB": 20, "en/en-US": 20,
    "es/es": 20, "es/es-ES": 20
  };
  const options = {
    maxVocabulary: 128, embeddingSize: 4, hiddenSize: 8, epochs: 1,
    seed: 30121217, maxSamples: 100, perDocumentLimit: 64,
    perLocaleSampleLimit: 100, perLanguageSampleLimit: 100,
    perLanguageSampleQuotasByLanguage: quotas,
    perLocaleSampleQuotasByLocale: localeQuotas,
    contextLength: 4,
    samplingStrategy: "round-robin-by-base-language-paired-budget-weighted-source-family-v8",
    licensedExternalSampleShare: 0.2
  };
  const model = trainNeuralCharacterLanguageModel(documents, options);

  assert.deepEqual(model.training.samplesByLanguage, quotas);
  assert.deepEqual(model.training.samplesByLocale, localeQuotas);
  assert.equal(model.training.samples, 100);
  assert.deepEqual(model.training.samplesBySourceFamily, {
    "licensed-external": 20, "project-original": 80
  });
  assert.deepEqual(model.training.samplingDiagnostics.sourceFamilySampleQuotasByLanguage, {
    en: { "project-original": 48, "licensed-external": 12 },
    es: { "project-original": 32, "licensed-external": 8 }
  });
  assert.deepEqual(
    model.training.samplingDiagnostics.selectedSamplesByLanguage,
    quotas
  );
  assert.deepEqual(
    model.training.samplingDiagnostics.configuredPerLanguageSampleQuotasByLanguage,
    quotas
  );
  assert.deepEqual(
    model.training.samplingDiagnostics.configuredPerLocaleSampleQuotasByLocale,
    localeQuotas
  );
  assert.equal(model.training.sourceFamilyBalancing, true);
  assert.equal(model.training.samplingStrategy,
    "round-robin-by-base-language-paired-budget-weighted-source-family-v8");
  assert.throws(() => trainNeuralCharacterLanguageModel(documents, {
    ...options, perLanguageSampleQuotasByLanguage: { en: 60 }
  }), /v8 requiere una cuota explícita/u);
});

test("v8 applies independent licensed-external shares by base language", () => {
  const documents = [];
  for (const language of ["en", "es"]) {
    for (const sourceId of ["AREA2-DATA30-TEST-PROJECT-SOURCE", "tatoeba-cc0"]) {
      for (let index = 0; index < 8; index += 1) {
        documents.push({
          text: (language + " " + sourceId +
            " independent public training material for language-specific quotas. ").repeat(8) + index,
          language, variant: language, split: "train", sourceId, sampleLimit: 64
        });
      }
    }
  }
  const quotas = { en: 50, es: 50 };
  const localeQuotas = { "en/en": 50, "es/es": 50 };
  const shares = { en: 0, es: 0.2 };
  const options = {
    maxVocabulary: 128, embeddingSize: 4, hiddenSize: 8, epochs: 1,
    seed: 30121218, maxSamples: 100, perDocumentLimit: 64,
    perLocaleSampleLimit: 100, perLanguageSampleLimit: 100,
    perLanguageSampleQuotasByLanguage: quotas,
    perLocaleSampleQuotasByLocale: localeQuotas,
    licensedExternalSampleShareByLanguage: shares,
    contextLength: 4,
    samplingStrategy: "round-robin-by-base-language-paired-budget-weighted-source-family-v8",
    licensedExternalSampleShare: 0.2
  };
  const model = trainNeuralCharacterLanguageModel(documents, options);
  assert.deepEqual(model.training.samplesByLanguage, quotas);
  assert.deepEqual(model.training.samplesByLocale, localeQuotas);
  assert.equal(model.training.samples, 100);
  assert.deepEqual(model.training.samplesBySourceFamily, {
    "licensed-external": 10, "project-original": 90
  });
  assert.deepEqual(model.training.samplingDiagnostics.sourceFamilySampleQuotasByLanguage, {
    en: { "project-original": 50, "licensed-external": 0 },
    es: { "project-original": 40, "licensed-external": 10 }
  });
  assert.deepEqual(
    model.training.samplingDiagnostics.configuredLicensedExternalSampleShareByLanguage,
    shares
  );
  assert.throws(() => trainNeuralCharacterLanguageModel(documents, {
    ...options, licensedExternalSampleShareByLanguage: { en: 0, es: 0.7 }
  }), /cada proporción externa por idioma debe estar entre 0 y menos de 0\.5/u);
  assert.throws(() => trainNeuralCharacterLanguageModel(documents, {
    ...options, licensedExternalSampleShareByLanguage: { en: 0 }
  }), /mapa de proporciones externas debe incluir exactamente/u);
});

test("v8 applies independent licensed-external shares by base language", () => {
  const documents = [];
  for (const language of ["en", "es"]) {
    for (const sourceId of ["AREA2-DATA30-TEST-PROJECT-SOURCE", "tatoeba-cc0"]) {
      for (let index = 0; index < 8; index += 1) {
        documents.push({
          text: (language + " " + sourceId +
            " independent public training material for language-specific quotas. ").repeat(8) + index,
          language, variant: language, split: "train", sourceId, sampleLimit: 64
        });
      }
    }
  }
  const quotas = { en: 50, es: 50 };
  const localeQuotas = { "en/en": 50, "es/es": 50 };
  const shares = { en: 0, es: 0.2 };
  const options = {
    maxVocabulary: 128, embeddingSize: 4, hiddenSize: 8, epochs: 1,
    seed: 30121218, maxSamples: 100, perDocumentLimit: 64,
    perLocaleSampleLimit: 100, perLanguageSampleLimit: 100,
    perLanguageSampleQuotasByLanguage: quotas,
    perLocaleSampleQuotasByLocale: localeQuotas,
    licensedExternalSampleShareByLanguage: shares,
    contextLength: 4,
    samplingStrategy: "round-robin-by-base-language-paired-budget-weighted-source-family-v8",
    licensedExternalSampleShare: 0.2
  };
  const model = trainNeuralCharacterLanguageModel(documents, options);
  assert.deepEqual(model.training.samplesByLanguage, quotas);
  assert.deepEqual(model.training.samplesByLocale, localeQuotas);
  assert.equal(model.training.samples, 100);
  assert.deepEqual(model.training.samplesBySourceFamily, {
    "licensed-external": 10, "project-original": 90
  });
  assert.equal(model.training.samplesBySource["tatoeba-cc0"], 10);
  assert.deepEqual(model.training.samplingDiagnostics.sourceFamilySampleQuotasByLanguage, {
    en: { "project-original": 50, "licensed-external": 0 },
    es: { "project-original": 40, "licensed-external": 10 }
  });
  assert.deepEqual(
    model.training.samplingDiagnostics.configuredLicensedExternalSampleShareByLanguage,
    shares
  );
  assert.throws(() => trainNeuralCharacterLanguageModel(documents, {
    ...options, licensedExternalSampleShareByLanguage: { en: 0, es: 0.7 }
  }), /cada proporción externa por idioma debe estar entre 0 y menos de 0\.5/u);
  assert.throws(() => trainNeuralCharacterLanguageModel(documents, {
    ...options, licensedExternalSampleShareByLanguage: { en: 0 }
  }), /mapa de proporciones externas debe incluir exactamente los 30 idiomas presentes/u);
});

test("includes EOS targets when sampling short documents", () => {
  const documents = [{ text: "hola", language: "es", variant: "es", split: "train", sourceId: "AREA2-TEST-FIXTURE" }];
  const vocabulary = buildNeuralCharacterVocabulary(documents, 64);
  const samples = makeNeuralCharacterSamples(documents, vocabulary, {
    maxSamples: 2, perDocumentLimit: 2, contextLength: 4, perLocaleSampleLimit: 2
  });
  assert.ok(samples.some(sample => sample[1] === 2), "short-document sampling must include the EOS target");
});

test("reports UTF-8 bits per byte using the actual Unicode target-byte denominator", () => {
  const model = trainNeuralCharacterLanguageModel(training, {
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
      for (const sourceId of ["AREA2-TEST-PROJECT-SOURCE", "tatoeba-cc0"]) {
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

  const model = trainNeuralCharacterLanguageModel(documents, {
    maxVocabulary: 128, embeddingSize: 4, hiddenSize: 8, contextLength: 4,
    epochs: 1, learningRate: 0.02, seed: 30121130, ...options
  });
  assert.deepEqual(model.training.samplesByLanguage, { en: 50, es: 50 });
  assert.equal(model.training.samplingStrategy, options.samplingStrategy);
  assert.equal(model.training.samplingDiagnostics.commonLanguageSampleQuota, 50);
  assert.equal(Object.keys(model.training.samplesByLocale).length, 5);
});
