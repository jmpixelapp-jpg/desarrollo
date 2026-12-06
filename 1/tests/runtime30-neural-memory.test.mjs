import assert from "node:assert/strict";
import test from "node:test";
import { Runtime30NeuralMemory, RUNTIME30_NEURAL_SCHEMA } from "../dist/index.js";

function checkpoint() {
  return {
    schema: RUNTIME30_NEURAL_SCHEMA,
    modelId: "runtime30-memory-test",
    modelVersion: "test",
    manifestSha256: "a".repeat(64),
    sourceIds: ["test"],
    languageTags: ["en", "es"],
    seed: 1,
    epochs: 1,
    learningRate: 0.01,
    vocabulary: ["a", "b", "<unk>"],
    contextWindowSize: 4,
    embeddingSize: 2,
    languageEmbeddings: [0, 0, 0, 0],
    positionEmbeddings: [0, 0, 0, 0, 0, 0, 0, 0],
    embeddings: [1, 0, 0, 1, 0.5, 0.5],
    outputWeights: [0, 0, 0, 0, 0, 0],
    outputBias: [0, 0, 0],
    training: { examples: 1, finalLoss: 1, lossByEpoch: [1] },
  };
}

test("neural memory recalls the nearest exact-language entry using learned embeddings", () => {
  const memory = new Runtime30NeuralMemory(checkpoint());
  memory.remember({ memoryId: "en-a", languageTag: "en", text: "a" });
  memory.remember({ memoryId: "en-b", languageTag: "en", text: "b" });
  memory.remember({ memoryId: "es-a", languageTag: "es", text: "a" });

  const hits = memory.recall("a", "en", 3);
  assert.equal(hits.length, 2);
  assert.equal(hits[0].memoryId, "en-a");
  assert.equal(hits[0].similarity, 1);
  assert.ok(hits[1].similarity < hits[0].similarity);
  assert.ok(hits.every(hit => hit.languageTag === "en"));
});

test("cross-language recall is explicit and returns language provenance", () => {
  const memory = new Runtime30NeuralMemory(checkpoint());
  memory.remember({ memoryId: "en-a", languageTag: "en", text: "a" });
  memory.remember({ memoryId: "es-a", languageTag: "es", text: "a" });

  assert.equal(memory.recall("a", "en", 5).length, 1);
  const hits = memory.recall("a", "en", 5, true);
  assert.equal(hits.length, 2);
  assert.deepEqual(hits.map(hit => hit.languageTag).sort(), ["en", "es"]);
});

test("memory is bounded, replaces duplicate IDs and supports deletion and clearing", () => {
  const memory = new Runtime30NeuralMemory(checkpoint(), { maxEntries: 2 });
  memory.remember({ memoryId: "one", languageTag: "en", text: "a" });
  memory.remember({ memoryId: "two", languageTag: "en", text: "b" });
  memory.remember({ memoryId: "one", languageTag: "en", text: "b" });
  memory.remember({ memoryId: "three", languageTag: "en", text: "a" });

  assert.equal(memory.size, 2);
  assert.equal(memory.recall("a", "en", 5).some(hit => hit.memoryId === "two"), false);
  assert.equal(memory.forget("one"), true);
  assert.equal(memory.forget("missing"), false);
  memory.clear();
  assert.equal(memory.size, 0);
});

test("memory rejects invalid tags, empty text, oversized entries and invalid bounds", () => {
  assert.throws(() => new Runtime30NeuralMemory(checkpoint(), { maxEntries: 0 }), /maxEntries/);
  assert.throws(() => new Runtime30NeuralMemory(checkpoint(), { maxTextCodePoints: 0 }), /maxTextCodePoints/);
  assert.throws(() => new Runtime30NeuralMemory(checkpoint(), { minimumSimilarity: 2 }), /minimumSimilarity/);

  const memory = new Runtime30NeuralMemory(checkpoint(), { maxTextCodePoints: 2 });
  assert.throws(() => memory.remember({ memoryId: "bad", languageTag: "en", text: "" }), /empty or exceeds/);
  assert.throws(() => memory.remember({ memoryId: "bad", languageTag: "en-XX", text: "a" }), /exact canonical/);
  assert.throws(() => memory.remember({ memoryId: "bad", languageTag: "en", text: "abc" }), /empty or exceeds/);
  assert.throws(() => memory.recall("a", "en", 0), /topK/);
});
