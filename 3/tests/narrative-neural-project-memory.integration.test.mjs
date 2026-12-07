import test from "node:test";
import assert from "node:assert/strict";
import {
  InMemoryNarrativeNeuralSequenceMemoryRepository,
  NarrativeNeuralSequenceEngine,
  NarrativeNeuralSequenceMemorySession,
  NARRATIVE_NEURAL_SEQUENCE_TASKS,
  NARRATIVE_NEURAL_SEQUENCE_VERSION,
  understandMultilingualProject,
  understandMultilingualProjectWithNeuralMemory
} from "../dist/index.js";

function example(id, task, label) {
  return {
    id, task, text: "La historia presenta personajes, recuerdos y acontecimientos: " + task + " " + label,
    label, language: "es", variant: "es-ES",
    provenance: {
      origin: "synthetic-test", sourceId: "project-memory-fixture", workId: id,
      release: "1.0.0", licenseId: "project-fixture", rightsVerified: false,
      purpose: "training", split: "train"
    }
  };
}
function trainedEngine() {
  const examples = NARRATIVE_NEURAL_SEQUENCE_TASKS.flatMap(task => [
    example(task + "-a", task, "class-a"),
    example(task + "-b", task, "class-b")
  ]);
  return NarrativeNeuralSequenceEngine.train(examples, {
    allowSyntheticTestData: true, tokenSize: 16, hiddenSize: 8, maxTokens: 16, epochs: 1, seed: 301207
  });
}
function snapshot(documentId, text, narrativeId = "story-a") {
  return {
    projectId: "project-a", documentId, revision: 1, language: "es", variantTag: "es-ES",
    narrativeId, text, sourceFormat: "txt"
  };
}

test("project understanding carries recurrent model state across explicitly ordered chapters", async () => {
  const first = snapshot("chapter-1", "Mara encontró una carta y recordó la promesa.");
  const second = snapshot("chapter-2", "Al día siguiente, Mara cumplió la promesa.");
  const repository = new InMemoryNarrativeNeuralSequenceMemoryRepository();
  const session = new NarrativeNeuralSequenceMemorySession(repository, [trainedEngine()]);
  const report = await understandMultilingualProjectWithNeuralMemory({
    projectId: "project-a",
    documents: [
      { snapshot: second, chapterOrder: 2 },
      { snapshot: first, chapterOrder: 1 }
    ]
  }, session);

  const firstReport = report.documents.find(item => item.documentId === "chapter-1");
  const secondReport = report.documents.find(item => item.documentId === "chapter-2");
  assert.equal(firstReport.neuralMemoryState.chaptersSeen, 1);
  assert.equal(secondReport.neuralMemoryState.chaptersSeen, 2);
  assert.equal(report.documents[0].documentId, "chapter-2");
  assert.equal(report.counts.neuralDocuments, 2);
  assert.equal(report.counts.neuralMemoryDocuments, 2);
  const stored = await repository.load({
    projectId: "project-a", narrativeId: "story-a", modelVersion: NARRATIVE_NEURAL_SEQUENCE_VERSION,
    language: "es", variant: "es-ES"
  });
  assert.equal(stored.chaptersSeen, 2);
  assert.equal(stored.processedChunks, secondReport.neuralMemoryState.processedChunks);
});

test("project memory refuses implicit chapter order and duplicate order within one narrative", async () => {
  const repository = new InMemoryNarrativeNeuralSequenceMemoryRepository();
  const session = new NarrativeNeuralSequenceMemorySession(repository, [trainedEngine()]);
  const first = snapshot("chapter-1", "Mara llegó.");
  const second = snapshot("chapter-2", "Mara volvió.");
  await assert.rejects(
    understandMultilingualProjectWithNeuralMemory({
      projectId: "project-a", documents: [{ snapshot: first }, { snapshot: second, chapterOrder: 2 }]
    }, session),
    /chapterOrder entero explícito/u
  );
  await assert.rejects(
    understandMultilingualProjectWithNeuralMemory({
      projectId: "project-a", documents: [{ snapshot: first, chapterOrder: 1 }, { snapshot: second, chapterOrder: 1 }]
    }, session),
    /chapterOrder duplicado/u
  );
});

test("rejects incomplete precomputed neural reports instead of silently reanalyzing chapters", () => {
  const chapter = snapshot("chapter-1", "Mara llegó.");
  assert.throws(() => understandMultilingualProject({
    projectId: "project-a", documents: [{ snapshot: chapter }], neuralReports: []
  }), /exactamente un informe por snapshot/u);
});
