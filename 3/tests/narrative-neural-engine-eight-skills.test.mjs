import test from "node:test";
import assert from "node:assert/strict";
import { NarrativeNeuralEngine } from "../dist/narrative-neural-engine.js";

const tasks = ["character", "memory", "event", "dialogue", "reference", "temporal", "causal", "coherence"];
function example(id, task, label, split, workId) {
  return {
    id, task, label, text: task + " " + label + " " + id, language: "es", variant: "es-ES",
    provenance: {
      origin: "synthetic-test", sourceId: "fixture-eight-skills-only", workId,
      release: "fixture-1", licenseId: "project-fixture", rightsVerified: false,
      purpose: split === "train" ? "training" : "evaluation", split
    }
  };
}
const training = tasks.flatMap((task, index) => [
  example("train-" + task + "-a", task, "class-a", "train", "train-work-" + index + "-a"),
  example("train-" + task + "-b", task, "class-b", "train", "train-work-" + index + "-b")
]);
const holdout = tasks.map((task, index) =>
  example("test-" + task, task, "class-a", "test", "holdout-work-" + index)
);

test("trains all eight COMPRENSIÓN-30 heads jointly in one synthetic pipeline check", () => {
  const engine = NarrativeNeuralEngine.train(training, {
    inputSize: 128, hiddenSize: 24, epochs: 3, learningRate: 0.04, seed: 20261206
  });
  const artifact = engine.exportArtifact();
  assert.deepEqual(Object.keys(artifact.heads).sort(), [...tasks].sort());
  assert.equal(artifact.training.examplesSeen, 16);
  assert.equal(artifact.training.provenanceCounts["synthetic-test"], 16);
  const evaluation = engine.evaluate(holdout);
  assert.equal(evaluation.examples, 8);
  for (const task of tasks) assert.equal(evaluation.byTask[task].examples, 1);
  assert.equal(artifact.training.provenanceCounts["external-corpus"], 0);
});
