import test from "node:test";
import assert from "node:assert/strict";
import {
  NarrativeNeuralSequenceEngine,
  NARRATIVE_NEURAL_SEQUENCE_TASKS,
  calculateNarrativeNeuralWeakLabelRankingMetrics,
  sampleNarrativeSequenceTokens,
  NARRATIVE_NEURAL_STATE_CARRY_RATE_INITIAL,
  NARRATIVE_NEURAL_STATE_CARRY_INPUT_INITIAL_SCALE,
  NARRATIVE_NEURAL_STATE_CARRY_RECURRENT_INITIAL_SCALE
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
          continuityId: "stateful-work-1",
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
  assert.equal(NARRATIVE_NEURAL_STATE_CARRY_INPUT_INITIAL_SCALE, 0.16);
  assert.equal(NARRATIVE_NEURAL_STATE_CARRY_RECURRENT_INITIAL_SCALE, 0.05);
  assert.ok(report.statefulContinuitySequences > 0);
  assert.ok(report.statefulContinuityChunks >= 16);
  assert.ok(report.statefulTokensPerEpoch > 0);
  assert.equal(report.bpttTokens, 32);
  assert.ok(report.truncatedBpttSegmentsPerEpoch > 0);
  assert.ok(report.bpttWindowTokenStepsPerEpoch > 0);
  assert.ok(report.crossChunkBpttTokenStepsPerEpoch > 0);
  assert.ok(report.trainingOperations > 0);
  assert.ok(report.stateCarryGateInputWeightL2 >= 0);
  assert.equal(report.stateCarryRateInitialization, NARRATIVE_NEURAL_STATE_CARRY_RATE_INITIAL);
  assert.equal(report.stateCarryGateInputInitializationScale, NARRATIVE_NEURAL_STATE_CARRY_INPUT_INITIAL_SCALE);
  assert.equal(report.stateCarryGateRecurrentInitializationScale, NARRATIVE_NEURAL_STATE_CARRY_RECURRENT_INITIAL_SCALE);
  assert.ok(report.stateCarryGateInputWeightL2 > 0);
  assert.ok(report.stateCarryGateRecurrentWeightL2 > 0);
  assert.equal(report.gradientClippingNormalization, "mean-per-supervised-example-v1");
});

test("later chapter loss reaches earlier chapter tokens inside the bounded BPTT horizon", () => {
  const paired = NARRATIVE_NEURAL_SEQUENCE_TASKS.flatMap(task => {
    const workId = "paired-bptt-work-" + task;
    const make = (id, text, label, sequenceIndex, sequenceOffset) => ({
      id, task, text, label, language: "es", variant: "es-ES",
      annotation: { status: "synthetic-fixture", reviewerReferences: [] },
      provenance: {
        origin: "synthetic-test", sourceId: "paired-bptt-fixture-v1",
        workId, release: "1.0.0", licenseId: "project-fixture",
        rightsVerified: false, purpose: "training", split: "train"
      },
      continuity: { continuityId: workId, sequenceIndex, sequenceOffset }
    });
    return [
      make("paired-first-" + task, "Mara encontró la carta, la guardó y recordó la promesa.",
        "signal-absent", 0, 0),
      make("paired-second-" + task, "Luis preguntó por la promesa.",
        "signal-present", 1, 256)
    ];
  });
  const firstChunkTokens = 2 + sampleNarrativeSequenceTokens(
    "Mara encontró la carta, la guardó y recordó la promesa.", 64, "es-ES"
  ).length;
  const secondChunkTokens = sampleNarrativeSequenceTokens(
    "Luis preguntó por la promesa.", 64, "es-ES"
  ).length;
  assert.ok(firstChunkTokens >= 8 && firstChunkTokens <= 2048);
  assert.ok(secondChunkTokens > 0);
  const common = {
    allowSyntheticTestData: true, tokenSize: 16, hiddenSize: 8,
    maxTokens: 16, epochs: 1, seed: 7406
  };
  const narrow = NarrativeNeuralSequenceEngine.train(paired, {
    ...common, bpttTokens: firstChunkTokens
  }).exportArtifact().training;
  const wide = NarrativeNeuralSequenceEngine.train(paired, {
    ...common, bpttTokens: firstChunkTokens + secondChunkTokens + 1
  }).exportArtifact().training;
  assert.equal(narrow.crossChunkBpttTokenStepsPerEpoch, 0);
  assert.ok(wide.crossChunkBpttTokenStepsPerEpoch >=
    firstChunkTokens * NARRATIVE_NEURAL_SEQUENCE_TASKS.length);
  assert.ok(wide.truncatedBpttSegmentsPerEpoch < narrow.truncatedBpttSegmentsPerEpoch);
  assert.equal(wide.bpttTokens, firstChunkTokens + secondChunkTokens + 1);
  assert.ok(wide.trainingOperations <= 1_500_000_000);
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
  assert.ok(overall.max > overall.min, "La compuerta inicializada por token/contexto debe mostrar variación observada.");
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


test("weak-label ranking diagnostics are threshold-free, tie-aware and reject one-class claims", () => {
  const perfect = calculateNarrativeNeuralWeakLabelRankingMetrics([
    { probability: 0.9, positive: true },
    { probability: 0.8, positive: true },
    { probability: 0.2, positive: false },
    { probability: 0.1, positive: false }
  ]);
  assert.equal(perfect.status, "evaluable-weak-label-ranking");
  assert.equal(perfect.rocAuc, 1);
  assert.equal(perfect.averagePrecision, 1);

  const reversed = calculateNarrativeNeuralWeakLabelRankingMetrics([
    { probability: 0.1, positive: true },
    { probability: 0.2, positive: true },
    { probability: 0.8, positive: false },
    { probability: 0.9, positive: false }
  ]);
  assert.equal(reversed.rocAuc, 0);
  assert.ok(Math.abs(reversed.averagePrecision - 5 / 12) < 1e-12);

  const tied = calculateNarrativeNeuralWeakLabelRankingMetrics([
    { probability: 0.5, positive: true },
    { probability: 0.5, positive: false }
  ]);
  assert.equal(tied.rocAuc, 0.5);
  assert.equal(tied.averagePrecision, 0.5);

  const noPositive = calculateNarrativeNeuralWeakLabelRankingMetrics([
    { probability: 0.8, positive: false },
    { probability: 0.2, positive: false }
  ]);
  assert.equal(noPositive.status, "not-evaluable-no-positive-support");
  assert.equal(noPositive.rocAuc, null);
  assert.equal(noPositive.averagePrecision, null);
  assert.throws(() => calculateNarrativeNeuralWeakLabelRankingMetrics([
    { probability: 1.1, positive: true }
  ]), /ranking weak-label/u);
});


function weakCalibrationExamples(workId="stateful-calibration-work"){
  return NARRATIVE_NEURAL_SEQUENCE_TASKS.flatMap((task,taskIndex)=>
    ["signal-absent","signal-present"].map((label,labelIndex)=>{
      const sequenceIndex=taskIndex*2+labelIndex;
      return {
        id:"stateful-weak-calibration-"+workId+"-"+task+"-"+label,
        task,text:"Mara conserva la llave y recuerda la promesa del relato "+sequenceIndex+".",
        label,language:"es",variant:"es-ES",
        annotation:{status:"synthetic-fixture",reviewerReferences:[]},
        annotationProvenance:{status:"weak",ruleId:"software-weak-calibration-fixture-v1"},
        provenance:{origin:"synthetic-test",sourceId:"stateful-bptt-software-fixture-v1",
          workId,release:"1.0.0",licenseId:"project-fixture",rightsVerified:false,
          purpose:"calibration",split:"calibration"},
        continuity:{continuityId:workId,sequenceIndex,sequenceOffset:sequenceIndex*64}
      };
    }));
}
test("weak-label threshold calibration uses calibration-only works and never claims gold",()=>{
  const trained=NarrativeNeuralSequenceEngine.train(continuityExamples(),{
    allowSyntheticTestData:true,tokenSize:16,hiddenSize:8,maxTokens:16,bpttTokens:32,
    epochs:1,learningRate:0.01,seed:3012026,gradientClipNorm:100,classLossWeightExponent:0.5
  });
  const before=trained.exportArtifact();
  const calibrated=trained.calibrateWeakLabelDecisionThresholds(weakCalibrationExamples(),{
    allowSyntheticTestData:true
  });
  const after=calibrated.engine.exportArtifact();
  assert.equal(calibrated.report.labelQuality,"weak-label");
  assert.equal(calibrated.report.goldEvaluation,false);
  assert.equal(calibrated.report.productionEligible,false);
  assert.equal(calibrated.report.weightsUpdated,false);
  assert.equal(calibrated.report.examples,16);
  assert.equal(calibrated.report.calibrationWorkCount,1);
  assert.deepEqual(calibrated.report.calibratedTasks,[...NARRATIVE_NEURAL_SEQUENCE_TASKS]);
  assert.deepEqual(calibrated.report.fallbackTasks,[]);
  assert.equal(after.decisionCalibrationQuality,"weak-label");
  assert.equal(after.headCompatibility,"current");
  assert.equal(after.decisionCalibrationWorkHashes.length,1);
  assert.deepEqual(after.inputWeights,before.inputWeights);
  assert.deepEqual(after.recurrentWeights,before.recurrentWeights);
  assert.deepEqual(Object.keys(after.decisionThresholds).sort(),[...NARRATIVE_NEURAL_SEQUENCE_TASKS].sort());
});
test("weak-label threshold calibration rejects train-work leakage",()=>{
  const trained=NarrativeNeuralSequenceEngine.train(continuityExamples(),{
    allowSyntheticTestData:true,tokenSize:16,hiddenSize:8,maxTokens:16,bpttTokens:32,
    epochs:1,learningRate:0.01,seed:3012026,gradientClipNorm:100,classLossWeightExponent:0.5
  });
  assert.throws(()=>trained.calibrateWeakLabelDecisionThresholds(
    weakCalibrationExamples("stateful-work-1"),{allowSyntheticTestData:true}
  ),/Fuga train\/calibration por obra/u);
});
