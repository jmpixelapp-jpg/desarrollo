import test from "node:test";
import assert from "node:assert/strict";
import { trainNeuralCharacterLanguageModel } from "../scripts/neural-character-language-model.mjs";

test("DATA-30 limita muestras por locale incluso cuando sobra presupuesto global", () => {
  const documents = [];
  const alphabet = "abcdefghijklmnopqrstuvwxyz0123456789";
  for (let languageIndex = 0; languageIndex < 10; languageIndex += 1) {
    const copies = languageIndex === 0 ? 1 : 4;
    for (let copy = 0; copy < copies; copy += 1) {
      documents.push({
        text: (alphabet + " " + languageIndex + " ").repeat(4),
        language: "language-" + languageIndex,
        variant: "language-" + languageIndex,
        split: "train"
      });
    }
  }

  const model = trainNeuralCharacterLanguageModel(documents, {
    maxVocabulary: 64,
    embeddingSize: 4,
    hiddenSize: 8,
    contextLength: 4,
    epochs: 1,
    learningRate: 0.01,
    maxSamples: 2000,
    perDocumentLimit: 20,
    perLocaleSampleLimit: 12,
    seed: 42
  });

  const counts = Object.values(model.training.samplesByLocale);
  assert.equal(counts.length, 10);
  assert.deepEqual(counts, Array(10).fill(12));
  assert.equal(model.training.samples, 120);
  assert.equal(model.training.samplingStrategy, "tempered-sqrt-capacity-language-variant-source-document-with-half-share-minimum-v2");
  assert.equal(model.training.perLocaleSampleLimit, 12);
});


test("compares the retained legacy sampler with language-balanced sampling at a matched sample budget", () => {
  const documents = [];
  for (let index = 0; index < 100; index += 1) {
    documents.push({
      text: ("La viajera encontró una llave junto al río y abrió la puerta. " + index + " ").repeat(3),
      language: "es", variant: "es-ES", split: "train",
      sourceId: index % 2 === 0 ? "project-original" : "licensed-external",
      documentId: "es-" + index
    });
  }
  const englishVariants = ["en-US", "en-GB", "en-AU", "en-CA"];
  for (const variant of englishVariants) {
    for (let index = 0; index < 25; index += 1) {
      documents.push({
        text: ("The traveller found a key beside the river and opened the door. " + index + " ").repeat(3),
        language: "en", variant, split: "train",
        sourceId: index % 2 === 0 ? "project-original" : "licensed-external",
        documentId: variant + "-" + index
      });
    }
  }
  const common = {
    maxVocabulary: 256, embeddingSize: 8, hiddenSize: 8,
    contextLength: 8, epochs: 1, learningRate: 0.02,
    maxSamples: 300, perDocumentLimit: 100, seed: 301211
  };
  const legacy = trainNeuralCharacterLanguageModel(documents, {
    ...common, perLocaleSampleLimit: 60, samplingStrategy: "legacy-locale-v2"
  });
  const balanced = trainNeuralCharacterLanguageModel(documents, {
    ...common, perLocaleSampleLimit: 20000, samplingStrategy: "tempered-language-v2"
  });
  assert.equal(legacy.training.samples, balanced.training.samples);
  assert.equal(legacy.training.samples, 300);
  assert.equal(legacy.training.samplingStrategy,
    "deterministic-round-robin-by-locale-and-source-with-per-locale-ceiling-v2");
  assert.equal(balanced.training.samplingStrategy,
    "tempered-sqrt-capacity-language-variant-source-document-with-half-share-minimum-v2");
  assert.equal(legacy.training.samplesByLanguage.es, 60);
  assert.equal(legacy.training.samplesByLanguage.en, 240);
  assert.equal(balanced.training.samplesByLanguage.es, 150);
  assert.equal(balanced.training.samplesByLanguage.en, 150);
  assert.equal(balanced.training.minimumPerLanguageSampleQuota, 75);
  assert.equal(balanced.training.languageSampleAllocationPolicy,
    "sqrt-capacity-with-half-language-share-minimum-v2");

  const remainder = trainNeuralCharacterLanguageModel(documents, {
    ...common, maxSamples: 301, perLocaleSampleLimit: 20000,
    samplingStrategy: "tempered-language-v2"
  });
  assert.equal(remainder.training.samples, 301);
  assert.equal(remainder.training.minimumPerLanguageSampleQuota, 75);
  assert.equal(remainder.training.samplesByLanguage.en, 151);
  assert.equal(remainder.training.samplesByLanguage.es, 150);
  assert.equal(remainder.training.samplesByLanguage.en + remainder.training.samplesByLanguage.es, 301);
});
