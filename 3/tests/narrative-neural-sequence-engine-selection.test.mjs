import test from "node:test";
import assert from "node:assert/strict";
import {
  NarrativeNeuralSequenceEngine,
  NARRATIVE_NEURAL_SEQUENCE_TASKS,
  selectNarrativeNeuralSequenceEngineForDocument
} from "../dist/index.js";

function train(origin, examplesPerTask = 2) {
  const examples = NARRATIVE_NEURAL_SEQUENCE_TASKS.flatMap(task =>
    Array.from({ length: examplesPerTask }, (_, index) => ({
      id: origin + "-" + task + "-" + index,
      task,
      text: "Mara recuerda la carta y mantiene la promesa " + task + " " + index,
      label: index % 2 === 0 ? "signal-absent" : "signal-present",
      language: "es",
      variant: "es-ES",
      provenance: {
        origin,
        sourceId: "checkpoint-selection-fixture",
        workId: origin + "-work-" + task + "-" + index,
        release: "1.0.0",
        licenseId: origin === "project-original" ? "project-created-internal" : "project-fixture",
        rightsVerified: origin === "project-original",
        purpose: "training",
        split: "train"
      }
    }))
  );
  return NarrativeNeuralSequenceEngine.train(examples, {
    tokenSize: 16, hiddenSize: 8, maxTokens: 8, epochs: 1, seed: 301218,
    allowSyntheticTestData: origin === "synthetic-test"
  });
}

function withProvenanceCounts(engine, provenanceCounts) {
  const artifact = engine.exportArtifact();
  return NarrativeNeuralSequenceEngine.fromArtifact({
    ...artifact,
    training: { ...artifact.training, provenanceCounts }
  });
}

test("document routing abstains when only synthetic, external or provenance-empty checkpoints exist", () => {
  const synthetic = train("synthetic-test");
  const externalLegacy = withProvenanceCounts(synthetic, {
    "external-corpus": 16, "project-original": 0, "synthetic-test": 0
  });
  const empty = withProvenanceCounts(synthetic, {
    "external-corpus": 0, "project-original": 0, "synthetic-test": 0
  });
  assert.equal(
    selectNarrativeNeuralSequenceEngineForDocument([synthetic, externalLegacy, empty], "es", "es-ES"),
    undefined
  );
});

test("document routing rejects every mixed-origin checkpoint, including synthetic contamination", () => {
  const project = train("project-original");
  const mixedExternal = withProvenanceCounts(project, {
    "external-corpus": 1, "project-original": 15, "synthetic-test": 0
  });
  const mixedSynthetic = withProvenanceCounts(project, {
    "external-corpus": 0, "project-original": 15, "synthetic-test": 1
  });
  const mixedUnknown = withProvenanceCounts(project, {
    "external-corpus": 0, "project-original": 15, "synthetic-test": 0, "unknown-origin": 1
  });
  assert.equal(
    selectNarrativeNeuralSequenceEngineForDocument(
      [project, mixedExternal, mixedSynthetic, mixedUnknown], "es", "es-ES"
    ),
    project
  );
});

test("document routing selects the largest exclusively project-original checkpoint", () => {
  const smaller = train("project-original", 2);
  const larger = train("project-original", 3);
  assert.equal(
    selectNarrativeNeuralSequenceEngineForDocument([smaller, larger], "es", "es-ES"),
    larger
  );
});

test("document routing abstains for missing or unsupported exact locale pairs", () => {
  const project = train("project-original");
  assert.equal(selectNarrativeNeuralSequenceEngineForDocument([project], "es", undefined), undefined);
  assert.equal(selectNarrativeNeuralSequenceEngineForDocument([project], "es", "es-MX"), undefined);
  assert.equal(selectNarrativeNeuralSequenceEngineForDocument([project], "fr", "fr-FR"), undefined);
});
