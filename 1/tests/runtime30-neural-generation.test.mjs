import assert from "node:assert/strict";
import test from "node:test";
import { trainRuntime30NeuralModel } from "../dist/runtime30-neural-engine.js";
import { generateRuntime30NeuralText } from "../dist/runtime30-neural-generation.js";

const trainingDocuments = [
  { sourceId: "generation-en-1", languageTag: "en", text: "the cat sat on the mat. the cat ran home. the cat slept." },
  { sourceId: "generation-en-2", languageTag: "en", text: "the dog ran home. the dog sat by the gate. the dog slept." },
  { sourceId: "generation-es-1", languageTag: "es", text: "el gato duerme en casa. el gato corre. el gato vuelve." },
  { sourceId: "generation-es-2", languageTag: "es", text: "el perro corre en casa. el perro duerme. el perro vuelve." }
];

const checkpoint = trainRuntime30NeuralModel(trainingDocuments, {
  authorizedSourceIds: new Set(trainingDocuments.map(item => item.sourceId)),
  manifestSha256: "d".repeat(64),
  seed: 77,
  epochs: 3,
  embeddingSize: 8,
  maxVocabulary: 64
});

test("genera una continuación autoregresiva acotada desde el checkpoint propio", () => {
  const result = generateRuntime30NeuralText(checkpoint, "the cat ", {
    languageTag: "en",
    maxNewCodePoints: 24,
    topK: 32,
    temperature: 0
  });
  assert.equal(result.languageTag, "en");
  assert.ok(result.generatedCodePointCount > 0);
  assert.ok(result.generatedCodePointCount <= 24);
  assert.equal(result.generatedCodePointCount, Array.from(result.generatedText).length);
  assert.equal(result.continuation, "the cat " + result.generatedText);
  assert.equal(result.decoding.strategy, "greedy");
  assert.ok(!result.generatedText.includes("�"));
  assert.match(result.warning, /not evidence of grammaticality/u);
});

test("el muestreo top-K es reproducible con la misma semilla", () => {
  const options = { languageTag: "es", maxNewCodePoints: 32, topK: 12, temperature: 0.8, seed: 91827 };
  const first = generateRuntime30NeuralText(checkpoint, "el gato ", options);
  const second = generateRuntime30NeuralText(checkpoint, "el gato ", options);
  assert.equal(first.generatedText, second.generatedText);
  assert.deepEqual(first.decoding, second.decoding);
});

test("no hereda una variante regional no entrenada desde el idioma base", () => {
  assert.throws(() => generateRuntime30NeuralText(checkpoint, "the cat ", {
    languageTag: "en-US", maxNewCodePoints: 8
  }), /exact language tag/u);
});

test("valida límites, contexto y semilla", () => {
  assert.throws(() => generateRuntime30NeuralText(checkpoint, "", { languageTag: "en" }), /non-empty context/u);
  assert.throws(() => generateRuntime30NeuralText(checkpoint, "the cat", { languageTag: "en", maxNewCodePoints: 0 }), /maxNewCodePoints/u);
  assert.throws(() => generateRuntime30NeuralText(checkpoint, "the cat", { languageTag: "en", topK: 33 }), /topK/u);
  assert.throws(() => generateRuntime30NeuralText(checkpoint, "the cat", { languageTag: "en", temperature: 4 }), /temperature/u);
  assert.throws(() => generateRuntime30NeuralText(checkpoint, "the cat", { languageTag: "en", seed: 1.5 }), /seed/u);
});
