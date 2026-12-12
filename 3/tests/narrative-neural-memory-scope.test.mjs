import test from "node:test";
import assert from "node:assert/strict";
import {
  NarrativeNeuralSequenceEngine,
  NARRATIVE_NEURAL_SEQUENCE_TASKS,
  classifyNarrativeDocumentWithSequenceEngine
} from "../dist/index.js";

function makeEngine() {
  const examples = NARRATIVE_NEURAL_SEQUENCE_TASKS.flatMap(task =>
    ["signal-absent", "signal-present"].map(label => ({
      id: task + ":" + label,
      task,
      text: "Una narración describe personajes y acontecimientos: " + task + " " + label,
      label,
      language: "es",
      variant: "es-ES",
      provenance: {
        origin: "synthetic-test",
        sourceId: "memory-scope-fixture-v1",
        workId: task + ":" + label,
        release: "1.0.0",
        licenseId: "project-fixture",
        rightsVerified: false,
        purpose: "training",
        split: "train"
      }
    }))
  );
  return NarrativeNeuralSequenceEngine.train(examples, {
    allowSyntheticTestData: true,
    tokenSize: 16,
    hiddenSize: 8,
    maxTokens: 16,
    epochs: 1,
    seed: 301211
  });
}

function snapshot(projectId, documentId, text = "Mara encontró una carta y recordó la promesa.") {
  return {
    projectId,
    documentId,
    revision: 1,
    language: "es",
    text,
    sourceFormat: "txt"
  };
}

test("recurrent memory requires an explicit stable scope to continue between chapters", () => {
  const engine = makeEngine();
  const first = engine.advanceMemory("Mara encontró la carta.", "es", "es-ES", undefined, "work-17");
  const next = engine.advanceMemory("Al día siguiente regresó.", "es", "es-ES", first, "work-17");

  assert.equal(next.continuityId, "work-17");
  assert.equal(next.chaptersSeen, 2);
  assert.throws(
    () => engine.advanceMemory("Otro relato comienza.", "es", "es-ES", first, "different-work"),
    /otra continuidad/u
  );
  assert.throws(
    () => engine.advanceMemory("Otro capítulo sin ámbito.", "es", "es-ES", first),
    /otra continuidad/u
  );

  const unscoped = engine.advanceMemory("Documento independiente.", "es", "es-ES");
  assert.equal(unscoped.continuityId, undefined);
  assert.throws(
    () => engine.advanceMemory("No debe heredar otro relato.", "es", "es-ES", unscoped, "work-17"),
    /otra continuidad/u
  );
});

test("document adapter isolates chapter memory by explicit work id and project", () => {
  const engine = makeEngine();
  const first = classifyNarrativeDocumentWithSequenceEngine({
    snapshot: snapshot("project-A", "chapter-1"),
    variant: "es-ES",
    engine,
    continuityId: "novel-17"
  });
  assert.equal(first.memoryState.continuityId, "project-A::novel-17");

  const second = classifyNarrativeDocumentWithSequenceEngine({
    snapshot: snapshot("project-A", "chapter-2", "Mara abrió la puerta y encontró a su hermano."),
    variant: "es-ES",
    engine,
    continuityId: "novel-17",
    previousState: first.memoryState
  });
  assert.equal(second.memoryState.chaptersSeen, 2);

  assert.throws(() => classifyNarrativeDocumentWithSequenceEngine({
    snapshot: snapshot("project-A", "unrelated-chapter"),
    variant: "es-ES",
    engine,
    continuityId: "another-novel",
    previousState: first.memoryState
  }), /otra continuidad/u);

  assert.throws(() => classifyNarrativeDocumentWithSequenceEngine({
    snapshot: snapshot("project-A", "chapter-2"),
    variant: "es-ES",
    engine,
    previousState: first.memoryState
  }), /continuityId explícito/u);

  assert.throws(() => classifyNarrativeDocumentWithSequenceEngine({
    snapshot: snapshot("project-B", "chapter-2"),
    variant: "es-ES",
    engine,
    continuityId: "novel-17",
    previousState: first.memoryState
  }), /otra continuidad/u);
});
