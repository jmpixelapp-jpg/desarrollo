import test from "node:test";
import assert from "node:assert/strict";
import { trainNeuralCharacterLanguageModel } from "../scripts/neural-character-language-model.mjs";

function trainSyntheticSoftwareFixtureModel(documents, options = {}) {
  return trainNeuralCharacterLanguageModel(documents.map(document => ({
    ...document, sourceId: "synthetic-test:project-original:locale-sampling-fixture"
  })), { ...options, allowSyntheticTestData: true });
}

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

  const model = trainSyntheticSoftwareFixtureModel(documents, {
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
