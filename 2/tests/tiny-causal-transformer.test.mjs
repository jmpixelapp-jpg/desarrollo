import test from "node:test";
import assert from "node:assert/strict";
import { trainTinyCausalTransformer, evaluateTinyCausalTransformer, generateTinyCausalTransformerText, serializeTinyCausalTransformer } from "../scripts/tiny-causal-transformer.mjs";

const train = [
  { text: "La viajera encontró una llave junto al río y abrió la puerta azul.", language: "es", variant: "es-ES", split: "train", sourceId: "original" },
  { text: "The traveller found a key beside the river and opened the blue door.", language: "en", variant: "en-US", split: "train", sourceId: "original" },
  { text: "العالمة وجدت مفتاحا قرب النهر وفتحت الباب الأزرق.", language: "ar", variant: "ar", split: "train", sourceId: "original" },
  { text: "旅人は川のそばで鍵を見つけ、青い扉を開けた。", language: "ja", variant: "ja", split: "train", sourceId: "original" },
  { text: "La investigadora siguió el sendero hasta la antigua biblioteca y encontró un mapa.", language: "es", variant: "es-ES", split: "train", sourceId: "tatoeba-cc0" },
  { text: "La exploradora siguió el camino hasta la biblioteca antigua y halló un mapa.", language: "es", variant: "es-ES", split: "train", sourceId: "wikimedia-wikisource" }
];
const held = [
  { text: "La viajera encontró una llave y abrió la puerta.", language: "es", variant: "es-ES" },
  { text: "A traveller found a key and opened the door.", language: "en", variant: "en-US" }
];

test("trains a deterministic tiny causal self-attention model and scores held-out text", () => {
  const options = { tokenizerMaxVocabulary: 320, tokenizerMaxMergeOperations: 32, dimension: 8, contextLength: 6, epochs: 2, maxSamples: 300, perDocumentLimit: 32, perLocaleSampleLimit: 100, seed: 7 };
  const a = trainTinyCausalTransformer(train, options);
  const b = trainTinyCausalTransformer(train, options);
  assert.equal(a.architecture, "single-layer-single-head-causal-self-attention-residual-positionwise-tanh-ffn-softmax-bpe-byte-fallback");
  assert.equal(a.tokenizer.training.byteFallbackTokens, 256);
  assert.ok(a.tokenizer.training.observedSources.includes("tatoeba-cc0"));
  assert.ok(a.tokenizer.training.observedSources.includes("wikimedia-wikisource"));
  assert.ok(a.tokenizer.merges.length > 0);
  assert.ok(a.training.sourceSamples["tatoeba-cc0"] > 0);
  assert.ok(a.training.sourceSamples["wikimedia-wikisource"] > 0);
  assert.deepEqual(a.training.lossByEpoch, b.training.lossByEpoch);
  assert.ok(a.training.lossByEpoch.every(Number.isFinite));
  const metrics = evaluateTinyCausalTransformer(a, held, { maxSamples: 100, perDocumentLimit: 24 });
  assert.ok(metrics.samples > 0);
  assert.ok(Number.isFinite(metrics.crossEntropy) && metrics.perplexity >= 1);
  assert.ok(Number.isFinite(metrics.estimatedNllPerCodepoint) && metrics.estimatedNllPerCodepoint > 0);
  assert.equal(metrics.codepoints, held.reduce((sum, doc) => sum + Array.from(doc.text).length, 0));
  assert.ok(Number.isFinite(metrics.byVariant["es-ES"].estimatedNllPerCodepoint));
  assert.equal(metrics.byVariant["es-ES"].codepoints, Array.from(held[0].text).length);
  assert.ok(metrics.accuracy >= 0 && metrics.accuracy <= 1);
  assert.deepEqual(Object.keys(metrics.byLanguage).sort(), ["en", "es"]);
  assert.deepEqual(Object.keys(metrics.byVariant).sort(), ["en-US", "es-ES"]);
  assert.ok(generateTinyCausalTransformerText(a, "La viajera", { maxCharacters: 8 }).startsWith("La viajera"));
  const restored = JSON.parse(serializeTinyCausalTransformer(a));
  assert.equal(restored.format, a.format);
  assert.equal(restored.wq.length, 64);
  assert.equal(restored.wf1.length, 128);
  assert.equal(restored.wf2.length, 128);
  assert.ok(restored.wf1.every(Number.isFinite) && restored.wf2.every(Number.isFinite));
  assert.ok(restored.tokenizer.merges.length > 0);
});

test("rejects calibration/test documents in training and malformed settings", () => {
  assert.throws(() => trainTinyCausalTransformer([{ ...train[0], split: "test" }]), /solo admite/u);
  assert.throws(() => trainTinyCausalTransformer(train, { dimension: 2 }), /dimension/u);
  assert.throws(() => trainTinyCausalTransformer(train, { tokenizerMaxVocabulary: 200 }), /tokenizerMaxVocabulary/u);
});

test("round-robins documents within each source and respects per-document sample limits", () => {
  const documents = [];
  for (let index = 0; index < 6; index++) {
    documents.push({
      text: ("Original document " + index + " contiene suficiente texto para múltiples objetivos. ").repeat(4),
      language: "es", variant: "es", split: "train", sourceId: "original", documentId: "orig-" + index
    });
    documents.push({
      text: ("Tatoeba sentence " + index + " contiene texto de prueba. ").repeat(4),
      language: "es", variant: "es", split: "train", sourceId: "tatoeba-cc0", documentId: "tat-" + index,
      sampleLimit: 2
    });
    documents.push({
      text: ("Wikisource fragment " + index + " contiene un pasaje literario. ").repeat(4),
      language: "es", variant: "es", split: "train", sourceId: "wikimedia-wikisource", documentId: "wiki-" + index
    });
  }
  const model = trainTinyCausalTransformer(documents, {
    tokenizerMaxVocabulary: 320, tokenizerMaxMergeOperations: 20,
    dimension: 8, contextLength: 6, epochs: 1, maxSamples: 300,
    perDocumentLimit: 12, perLocaleSampleLimit: 120, seed: 19
  });
  assert.ok(model.training.sourceDocuments.original >= 5);
  assert.ok(model.training.sourceDocuments["tatoeba-cc0"] >= 5);
  assert.ok(model.training.sourceDocuments["wikimedia-wikisource"] >= 5);
  assert.ok(model.training.samplesByLocaleAndSource["es/es|original"] > 0);
  assert.ok(model.training.samplesByLocaleAndSource["es/es|tatoeba-cc0"] > 0);
  assert.ok(model.training.documentsByLocaleAndSource["es/es|wikimedia-wikisource"] >= 5);
  assert.ok(model.training.sourceSamples["tatoeba-cc0"] <= model.training.sourceDocuments["tatoeba-cc0"] * 2);
  assert.ok(model.training.sourceSamples["original"] > model.training.sourceDocuments.original);
});
