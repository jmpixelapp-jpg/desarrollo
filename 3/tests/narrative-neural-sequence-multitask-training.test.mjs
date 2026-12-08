import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { trainNarrativeSequenceEngineAcrossAllTasks, NARRATIVE_NEURAL_SEQUENCE_TASKS } from "../dist/index.js";

function example(id, task, label, split, workId) {
  return {
    id, task, text: "La narración conecta " + task + " con " + label + " a través de los capítulos.",
    label, language: "es", variant: "es-ES",
    provenance: {
      origin: "synthetic-test", sourceId: "sequence-runner-fixture-v1", workId,
      release: "1.0.0", licenseId: "project-fixture", rightsVerified: false,
      purpose: split === "train" ? "training" : "evaluation", split
    }
  };
}
const training = NARRATIVE_NEURAL_SEQUENCE_TASKS.flatMap(task => [
  example("train-" + task + "-a", task, "class-a", "train", "train-work-" + task + "-a"),
  example("train-" + task + "-b", task, "class-b", "train", "train-work-" + task + "-b")
]);
const holdout = NARRATIVE_NEURAL_SEQUENCE_TASKS.flatMap(task => [
  example("test-" + task + "-a", task, "class-a", "test", "test-work-" + task + "-a"),
  example("test-" + task + "-b", task, "class-b", "test", "test-work-" + task + "-b")
]);
const config = { allowSyntheticTestData: true, tokenSize: 24, hiddenSize: 12, maxTokens: 32, epochs: 2, seed: 301207 };

test("runs one sequential model across all eight tasks and evaluates an isolated holdout", () => {
  const result = trainNarrativeSequenceEngineAcrossAllTasks(training, holdout, config);
  assert.equal(result.trainingExamples, 16);
  assert.equal(result.holdoutExamples, 16);
  assert.equal(Object.keys(result.taskCounts).length, 8);
  assert.equal(result.holdoutByTask.causal.examples, 2);
  assert.equal(result.productionEligible, false);
  assert.deepEqual(result.languages, ["es"]);
});

test("rejects undersized training batches and a single-class holdout before training", () => {
  assert.throws(
    () => trainNarrativeSequenceEngineAcrossAllTasks(training.slice(0, 14), holdout, config),
    /al menos 16 ejemplos/u
  );
  const oneClass = holdout.map(item => item.task === "coherence" ? { ...item, label: "class-a" } : item);
  assert.throws(
    () => trainNarrativeSequenceEngineAcrossAllTasks(training, oneClass, config),
    /dos clases en train y test/u
  );
});

test("rejects shared example identifiers and work-level train/test leakage", () => {
  const duplicateId = { ...holdout[0], id: training[0].id };
  assert.throws(
    () => trainNarrativeSequenceEngineAcrossAllTasks(training, [duplicateId, ...holdout.slice(1)], config),
    /ID duplicado/u
  );
  const leaked = { ...holdout[0], provenance: { ...holdout[0].provenance, workId: training[0].provenance.workId } };
  assert.throws(
    () => trainNarrativeSequenceEngineAcrossAllTasks(training, [leaked, ...holdout.slice(1)], config),
    /Fuga train\/test por obra/u
  );
});

test("refuses synthetic examples unless the explicit test-only switch is enabled", () => {
  const { allowSyntheticTestData: _testOnly, ...productionConfig } = config;
  assert.throws(
    () => trainNarrativeSequenceEngineAcrossAllTasks(training, holdout, productionConfig),
    /synthetic-test/u
  );
});


test("calibration prior uses unrebalanced DATA-77 development documents, never source-manifest validation or test", async () => {
  const script = await readFile(new URL("../scripts/train-narrative-neural-multitask.mjs", import.meta.url), "utf8");
  const priorIndex = script.indexOf("const projectOriginalTrainingPrior=");
  const rebalanceIndex = script.indexOf("const splitDocs=rebalanceArea2OriginalWritingSplits(docs)");
  const calibrationIndex = script.indexOf("candidate.calibrateDecisionThresholds(");
  assert.ok(priorIndex >= 0 && rebalanceIndex > priorIndex);
  assert.ok(calibrationIndex > rebalanceIndex);
  assert.match(script, /\.filter\(doc=>doc\.partition==="development"\)\s*\.flatMap\(annotateArea2OriginalWriting\)/u);
  assert.match(script, /candidate\.calibrateDecisionThresholds\(\s*calibrationSupported,\s*projectOriginalTrainingPrior\s*\)/u);
  assert.match(script, /calibrationPriorSource:"unrebalanced DATA-77 source-development partition only; source-manifest validation and test excluded"/u);
  assert.doesNotMatch(script, /training\.filter\(example=>example\.provenance\.origin==="project-original"\)/u);
});
