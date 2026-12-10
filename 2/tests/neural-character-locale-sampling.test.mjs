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
  assert.equal(model.training.samplingStrategy, "deterministic-round-robin-by-locale-and-source-with-per-locale-ceiling-v2");
  assert.equal(model.training.perLocaleSampleLimit, 12);
});


test("DATA-30 informa pérdida, perplejidad y precisión por idioma y variante exacta", async () => {
  const { evaluateNeuralCharacterLanguageModel } = await import("../scripts/neural-character-language-model.mjs");
  const training = [
    ...Array.from({ length: 30 }, () => ({
      text: "the river remembers every quiet journey",
      language: "en", variant: "en-US", split: "train", sampleLimit: 2
    })),
    ...Array.from({ length: 30 }, () => ({
      text: "la rivière garde chaque voyage tranquille",
      language: "fr", variant: "fr-FR", split: "train", sampleLimit: 2
    }))
  ];
  const model = trainNeuralCharacterLanguageModel(training, {
    maxVocabulary: 96, embeddingSize: 4, hiddenSize: 8, contextLength: 4,
    epochs: 1, maxSamples: 120, perDocumentLimit: 2, perLocaleSampleLimit: 60, seed: 144
  });
  const evaluation = [
    { text: "the river remembers this journey", language: "en", variant: "en-US" },
    { text: "la rivière garde ce voyage", language: "fr", variant: "fr-FR" }
  ];
  const metrics = evaluateNeuralCharacterLanguageModel(model, evaluation, { maxSamples: 200 });
  assert.deepEqual(Object.keys(metrics.byLocale), ["en/en-US", "fr/fr-FR"]);
  assert.deepEqual(Object.keys(metrics.byLanguage), ["en", "fr"]);
  for (const result of [...Object.values(metrics.byLocale), ...Object.values(metrics.byLanguage)]) {
    assert.ok(result.samples > 0);
    assert.ok(Number.isFinite(result.crossEntropy) && result.crossEntropy >= 0);
    assert.ok(Number.isFinite(result.perplexity) && result.perplexity >= 1);
    assert.ok(result.nextCharacterAccuracy >= 0 && result.nextCharacterAccuracy <= 1);
  }
  assert.equal(metrics.macroByLanguage.languages, 2);
  assert.ok(Number.isFinite(metrics.macroByLanguage.crossEntropy));
});
