import test from "node:test";
import assert from "node:assert/strict";
import { NarrativeNeuralSequenceEngine, NARRATIVE_NEURAL_SEQUENCE_TASKS } from "../dist/index.js";
import { understandMultilingualProject } from "../dist/multilingual-project-understanding.js";

function example(id, task, label) {
  return { id, task, text: "La narración ordena personajes y acontecimientos: " + task + " " + label,
    label, language: "es", variant: "es-ES",
    provenance: { origin: "synthetic-test", sourceId: "project-memory-fixture-v1", workId: id,
      release: "1.0.0", licenseId: "project-fixture", rightsVerified: false,
      purpose: "training", split: "train" } };
}
function trainedEngine() {
  const examples = NARRATIVE_NEURAL_SEQUENCE_TASKS.flatMap(task => [
    example(task + "-a", task, "class-a"), example(task + "-b", task, "class-b")
  ]);
  return NarrativeNeuralSequenceEngine.train(examples, {
    allowSyntheticTestData: true, tokenSize: 24, hiddenSize: 12, maxTokens: 32, epochs: 2, seed: 441
  });
}
function snapshot(documentId, text, revision) {
  return { projectId: "checkpoint-project", documentId, revision, language: "es", variantTag: "es-ES",
    sourceFormat: "txt", text };
}
test("round-trips project neural memory checkpoints across independent project calls", () => {
  const engine = trainedEngine();
  const first = understandMultilingualProject({
    projectId: "checkpoint-project", neuralEngine: engine,
    documents: [{ snapshot: snapshot("chapter-1", "Mara llegó al pueblo al amanecer.", 1),
      narrativeId: "main-story", chapterOrder: 1 }]
  });
  assert.equal(first.neuralMemoryCheckpoints.length, 1);
  assert.equal(first.neuralMemoryCheckpoints[0].lastChapterOrder, 1);
  assert.equal(first.neuralMemoryCheckpoints[0].state.chaptersSeen, 1);
  const second = understandMultilingualProject({
    projectId: "checkpoint-project", neuralEngine: engine,
    neuralMemoryCheckpoints: first.neuralMemoryCheckpoints,
    documents: [{ snapshot: snapshot("chapter-2", "Mara recordó la conversación y volvió a casa.", 2),
      narrativeId: "main-story", chapterOrder: 2 }]
  });
  assert.equal(second.neuralMemoryCheckpoints[0].lastChapterOrder, 2);
  assert.equal(second.neuralMemoryCheckpoints[0].state.chaptersSeen, 2);
  assert.ok(second.neuralMemoryCheckpoints[0].state.processedChunks >
    first.neuralMemoryCheckpoints[0].state.processedChunks);
});
test("rejects cross-project, duplicate and out-of-order neural memory checkpoints", () => {
  const engine = trainedEngine();
  const first = understandMultilingualProject({
    projectId: "checkpoint-project", neuralEngine: engine,
    documents: [{ snapshot: snapshot("chapter-1", "Mara llegó al pueblo.", 1),
      narrativeId: "main-story", chapterOrder: 3 }]
  });
  const checkpoint = first.neuralMemoryCheckpoints[0];
  assert.throws(() => understandMultilingualProject({
    projectId: "another-project", neuralEngine: engine, neuralMemoryCheckpoints: [checkpoint],
    documents: [{ snapshot: { ...snapshot("chapter-x", "Mara volvió.", 4), projectId: "another-project" },
      narrativeId: "main-story", chapterOrder: 4 }]
  }), /otro proyecto/u);
  assert.throws(() => understandMultilingualProject({
    projectId: "checkpoint-project", neuralEngine: engine, neuralMemoryCheckpoints: [checkpoint],
    documents: [{ snapshot: snapshot("chapter-2", "Mara volvió.", 2),
      narrativeId: "main-story", chapterOrder: 3 }]
  }), /estrictamente creciente/u);
  assert.throws(() => understandMultilingualProject({
    projectId: "checkpoint-project", neuralEngine: engine,
    neuralMemoryCheckpoints: [checkpoint, checkpoint],
    documents: [{ snapshot: snapshot("chapter-2", "Mara volvió.", 2),
      narrativeId: "main-story", chapterOrder: 4 }]
  }), /Checkpoint duplicado/u);
});
