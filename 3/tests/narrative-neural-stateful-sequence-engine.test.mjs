import test from "node:test";
import assert from "node:assert/strict";
import {
  NarrativeNeuralSequenceEngine,
  NARRATIVE_NEURAL_SEQUENCE_TASKS
} from "../dist/narrative-neural-stateful-sequence-engine.js";

function continuityExamples() {
  return NARRATIVE_NEURAL_SEQUENCE_TASKS.flatMap((task, taskIndex) =>
    ["signal-absent", "signal-present"].map((label, labelIndex) => {
      const sequenceIndex = taskIndex * 2 + labelIndex;
      return {
        id: "stateful-" + task + "-" + label,
        task,
        text: "Fragmento narrativo " + sequenceIndex + ": Mara conserva la llave y cambia el estado del relato.",
        label,
        language: "es",
        variant: "es-ES",
        annotation: { status: "synthetic-fixture", reviewerReferences: [] },
        provenance: {
          origin: "synthetic-test",
          sourceId: "stateful-bptt-software-fixture-v1",
          workId: "stateful-work-1",
          release: "1.0.0",
          licenseId: "project-fixture",
          rightsVerified: false,
          purpose: "training",
          split: "train"
        },
        continuity: {
          continuityId: "stateful-continuity-1",
          sequenceIndex,
          sequenceOffset: sequenceIndex * 64
        }
      };
    })
  );
}

test("stateful work-stream training carries recurrent state and BPTT across ordered spans", () => {
  const model = NarrativeNeuralSequenceEngine.train(continuityExamples(), {
    tokenSize: 16,
    hiddenSize: 8,
    maxTokens: 16,
    bpttTokens: 32,
    epochs: 1,
    learningRate: 0.01,
    seed: 3012026,
    gradientClipNorm: 100,
    classLossWeightExponent: 0.5,
    allowSyntheticTestData: true
  });
  const report = model.exportArtifact().training;
  assert.ok(report.statefulContinuitySequences > 0);
  assert.ok(report.statefulContinuityChunks >= 16);
  assert.ok(report.statefulTokensPerEpoch > 0);
  assert.equal(report.bpttTokens, 32);
  assert.ok(report.truncatedBpttSegmentsPerEpoch > 0);
  assert.ok(report.bpttWindowTokenStepsPerEpoch > 0);
  assert.ok(report.crossChunkBpttTokenStepsPerEpoch > 0);
  assert.ok(report.trainingOperations > 0);
  assert.ok(report.stateCarryGateInputWeightL2 >= 0);
  assert.ok(report.stateCarryGateRecurrentWeightL2 >= 0);
  assert.equal(report.gradientClippingNormalization, "mean-per-supervised-example-v1");
});

test("state-carry gate diagnostics are finite, bounded and cover observed train tokens", () => {
  const model = NarrativeNeuralSequenceEngine.train(continuityExamples(), {
    tokenSize: 16,
    hiddenSize: 8,
    maxTokens: 16,
    bpttTokens: 32,
    epochs: 1,
    learningRate: 0.01,
    seed: 3012026,
    gradientClipNorm: 100,
    classLossWeightExponent: 0.5,
    allowSyntheticTestData: true
  });
  const report = model.exportArtifact().training;
  const diagnostics = report.stateCarryGateDiagnostics;
  assert.ok(diagnostics);
  assert.equal(diagnostics.scope, "train-only-post-update");
  const overall = diagnostics.overall;
  assert.ok(overall.tokenSteps > 0);
  assert.ok(overall.hiddenValues > 0);
  assert.ok(Number.isFinite(overall.mean) && overall.mean >= 0 && overall.mean <= 1);
  assert.ok(Number.isFinite(overall.min) && overall.min >= 0 && overall.min <= 1);
  assert.ok(Number.isFinite(overall.max) && overall.max >= 0 && overall.max <= 1);
  assert.equal(overall.histogram.reduce((sum, count) => sum + count, 0), overall.hiddenValues);
  assert.ok(report.stateCarryRateMin >= 0 && report.stateCarryRateMin <= 1);
  assert.ok(report.stateCarryRateMax >= report.stateCarryRateMin && report.stateCarryRateMax <= 1);
});

test("stateful work-stream training rejects synthetic fixtures without explicit software-test permission", () => {
  assert.throws(() => NarrativeNeuralSequenceEngine.train(continuityExamples(), {
    tokenSize: 16,
    hiddenSize: 8,
    maxTokens: 16,
    bpttTokens: 32,
    epochs: 1,
    learningRate: 0.01,
    seed: 3012026,
    gradientClipNorm: 100,
    classLossWeightExponent: 0.5
  }), /Datos sintéticos/u);
});
