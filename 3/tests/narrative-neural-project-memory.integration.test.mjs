import test from "node:test";
import assert from "node:assert/strict";
import {
  InMemoryNarrativeNeuralSequenceMemoryRepository,
  NarrativeNeuralSequenceEngine,
  NarrativeNeuralSequenceMemorySession,
  NARRATIVE_NEURAL_SEQUENCE_TASKS,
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
  const model = trainedEngine();
  const session = new NarrativeNeuralSequenceMemorySession(repository, [model]);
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
    projectId: "project-a", narrativeId: "story-a", modelVersion: model.memoryModelVersion,
    language: "es", variant: "es-ES"
  });
  assert.equal(stored.chaptersSeen, 2);
  assert.equal(stored.processedChunks, secondReport.neuralMemoryState.processedChunks);
});

test("project memory requires an explicit stable narrativeId", async () => {
  const repository = new InMemoryNarrativeNeuralSequenceMemoryRepository();
  const session = new NarrativeNeuralSequenceMemorySession(repository, [trainedEngine()]);
  const { narrativeId, ...withoutNarrativeId } = snapshot("chapter-without-story", "Mara llegó.");
  await assert.rejects(
    understandMultilingualProjectWithNeuralMemory({
      projectId: "project-a", documents: [{ snapshot: withoutNarrativeId, chapterOrder: 1 }]
    }, session),
    /narrativeId y chapterOrder explícitos/u
  );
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

test("rejects cross-project snapshots before writing recurrent memory", async () => {
  const repository = new InMemoryNarrativeNeuralSequenceMemoryRepository();
  const session = new NarrativeNeuralSequenceMemorySession(repository, [trainedEngine()]);
  const foreign = { ...snapshot("foreign-chapter", "Mara llegó."), projectId: "project-b" };
  await assert.rejects(
    understandMultilingualProjectWithNeuralMemory({
      projectId: "project-a", documents: [{ snapshot: foreign, chapterOrder: 1 }]
    }, session),
    /proyecto correcto/u
  );
  assert.equal(await repository.load({
    projectId: "project-b", narrativeId: "story-a",
    modelVersion: session.engines[0].memoryModelVersion, language: "es", variant: "es-ES"
  }), undefined);
});

test("rejects incomplete precomputed neural reports instead of silently reanalyzing chapters", () => {
  const chapter = snapshot("chapter-1", "Mara llegó.");
  assert.throws(() => understandMultilingualProject({
    projectId: "project-a", documents: [{ snapshot: chapter }], neuralReports: []
  }), /exactamente un informe por snapshot/u);
});


test("isolates recurrent memory for interleaved narratives in one project-wide analysis", async () => {
  const model = trainedEngine();
  const repository = new InMemoryNarrativeNeuralSequenceMemoryRepository();
  const session = new NarrativeNeuralSequenceMemorySession(repository, [model]);
  const documents = [
    { snapshot: snapshot("b-chapter-2", "Lucía resolvió el enigma al amanecer.", "story-b"), chapterOrder: 2 },
    { snapshot: snapshot("a-chapter-2", "Mara regresó con la carta.", "story-a"), chapterOrder: 2 },
    { snapshot: snapshot("b-chapter-1", "Lucía encontró una llave en el jardín.", "story-b"), chapterOrder: 1 },
    { snapshot: snapshot("a-chapter-1", "Mara descubrió una carta en la estación.", "story-a"), chapterOrder: 1 }
  ];
  const report = await understandMultilingualProjectWithNeuralMemory({
    projectId: "project-a",
    documents
  }, session);

  assert.deepEqual(report.documents.map(item => item.documentId), [
    "b-chapter-2", "a-chapter-2", "b-chapter-1", "a-chapter-1"
  ]);
  for (const [narrativeId, prefix] of [["story-a", "a"], ["story-b", "b"]]) {
    const first = report.documents.find(item => item.documentId === prefix + "-chapter-1");
    const second = report.documents.find(item => item.documentId === prefix + "-chapter-2");
    assert.equal(first.neuralMemoryState.chaptersSeen, 1);
    assert.equal(second.neuralMemoryState.chaptersSeen, 2);
    const stored = await repository.load({
      projectId: "project-a", narrativeId, modelVersion: model.memoryModelVersion,
      language: "es", variant: "es-ES"
    });
    assert.equal(stored.chaptersSeen, 2);
    assert.equal(stored.processedChunks, second.neuralMemoryState.processedChunks);
  }
});
