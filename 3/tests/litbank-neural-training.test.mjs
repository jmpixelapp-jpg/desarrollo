import test from "node:test";
import assert from "node:assert/strict";
import { NarrativeNeuralEngine } from "../dist/narrative-neural-engine.js";
import { prepareLitBankNeuralTrainingExamples } from "../scripts/train-litbank-neural-sample.mjs";

test("trains the original neural heads on rights-verified LitBank annotations in memory", async () => {
  const prepared = await prepareLitBankNeuralTrainingExamples();
  assert.ok(prepared.examples.length > 100);
  assert.deepEqual(Object.keys(prepared.taskCounts).sort(), ["character", "dialogue", "event", "reference"]);
  assert.ok(prepared.examples.every(row =>
    row.provenance.origin === "external-corpus" &&
    row.provenance.licenseId === "CC-BY-4.0" &&
    row.provenance.rightsVerified === true &&
    row.provenance.trainingAllowed === true &&
    row.provenance.workId === "alice-adventures-in-wonderland"
  ));
  const engine = NarrativeNeuralEngine.train(prepared.examples, {
    inputSize: 128, hiddenSize: 16, epochs: 2, seed: 301206, requireAllTasks: false
  });
  const artifact = engine.exportArtifact();
  assert.equal(artifact.training.examplesSeen, prepared.examples.length);
  assert.equal(artifact.training.provenanceCounts["external-corpus"], prepared.examples.length);
  assert.ok(artifact.training.finalTrainingLoss >= 0);
  assert.equal(artifact.training.languages.join(","), "en");
  assert.equal(artifact.training.variants.join(","), "en-GB");
  assert.ok(!JSON.stringify(artifact).includes(prepared.examples[0].text));
  assert.equal(prepared.audit.spanIntegrity, "all-annotations-aligned");
});
