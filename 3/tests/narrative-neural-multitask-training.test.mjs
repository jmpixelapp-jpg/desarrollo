import test from "node:test";
import assert from "node:assert/strict";
import {
  NARRATIVE_NEURAL_REQUIRED_TASKS,
  trainNarrativeNeuralEngineAcrossAllTasks
} from "../dist/index.js";

function example(id, task, label, origin = "synthetic-test") {
  return {
    id, task, text: "Texto original de prueba para " + task + " " + label,
    label, language: "es", variant: "es-ES",
    provenance: {
      origin, sourceId: "comprension30-neural-test-fixture", workId: id,
      release: "1.0.0", licenseId: "project-fixture", rightsVerified: false,
      purpose: "training", split: "train"
    }
  };
}

const completeTestBatch = NARRATIVE_NEURAL_REQUIRED_TASKS.flatMap((task, index) => [
  example(task + "-a", task, "class-a"),
  example(task + "-b", task, "class-b")
]);

test("requires all eight COMPRENSIÓN-30 capabilities in one multitask training run", () => {
  assert.equal(NARRATIVE_NEURAL_REQUIRED_TASKS.length, 8);
  assert.throws(
    () => trainNarrativeNeuralEngineAcrossAllTasks(completeTestBatch.slice(0, 4), {
      allowSyntheticTestData: true, inputSize: 64, hiddenSize: 8, epochs: 1
    }),
    /faltan capacidades/u
  );
});

test("trains one shared test model with all eight task heads simultaneously", () => {
  const result = trainNarrativeNeuralEngineAcrossAllTasks(completeTestBatch, {
    allowSyntheticTestData: true, inputSize: 64, hiddenSize: 8, epochs: 2, seed: 30
  });
  assert.deepEqual(Object.keys(result.taskCounts).sort(), [...NARRATIVE_NEURAL_REQUIRED_TASKS].sort());
  for (const task of NARRATIVE_NEURAL_REQUIRED_TASKS) assert.equal(result.taskCounts[task], 2);
  const artifact = result.engine.exportArtifact();
  assert.deepEqual(Object.keys(artifact.heads).sort(), [...NARRATIVE_NEURAL_REQUIRED_TASKS].sort());
  assert.equal(artifact.training.provenanceCounts["synthetic-test"], 16);
});

test("blocks synthetic fixtures unless the explicit test-only switch is enabled", () => {
  assert.throws(
    () => trainNarrativeNeuralEngineAcrossAllTasks(completeTestBatch, {
      inputSize: 64, hiddenSize: 8, epochs: 1
    }),
    /solo se admiten con allowSyntheticTestData=true/u
  );
});
