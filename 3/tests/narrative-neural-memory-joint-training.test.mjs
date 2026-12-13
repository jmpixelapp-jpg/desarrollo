import test from "node:test";
import assert from "node:assert/strict";
import {
  NARRATIVE_NEURAL_SEQUENCE_TASKS,
  NarrativeNeuralSequenceEngine,
  NarrativeMemoryRetrievalEngine,
  encodeNarrativeMemoryQuery,
  trainNarrativeMemoryEncoderFromRetrieval
} from "../dist/index.js";

function makeEncoder() {
  const examples = NARRATIVE_NEURAL_SEQUENCE_TASKS.flatMap(task => [
    {
      id: task + "-start-gradient-a",
      task,
      text: "Mara encontró la carta y recordó la promesa.",
      label: "class-a",
      language: "es",
      variant: "es-ES",
      annotation: { status: "synthetic-fixture" },
      provenance: {
        origin: "synthetic-test",
        sourceId: "bptt-start-gradient-fixture",
        workId: task + "-work-a",
        release: "1.0.0",
        licenseId: "project-fixture",
        rightsVerified: false,
        purpose: "training",
        split: "train"
      }
    },
    {
      id: task + "-start-gradient-b",
      task,
      text: "Luis preguntó por la llave y abrió la ventana.",
      label: "class-b",
      language: "es",
      variant: "es-ES",
      annotation: { status: "synthetic-fixture" },
      provenance: {
        origin: "synthetic-test",
        sourceId: "bptt-start-gradient-fixture",
        workId: task + "-work-b",
        release: "1.0.0",
        licenseId: "project-fixture",
        rightsVerified: false,
        purpose: "training",
        split: "train"
      }
    }
  ]);
  return NarrativeNeuralSequenceEngine.train(examples, {
    allowSyntheticTestData: true,
    tokenSize: 16,
    hiddenSize: 8,
    maxTokens: 64,
    bpttTokens: 128,
    epochs: 1,
    seed: 20261213
  });
}

test("BPTT routes a transition start-state seed to exactly the preceding fragment end, before the boundary token", () => {
  const encoder = makeEncoder();
  const before = encoder.exportArtifact();
  const gradient = [1, -0.7, 0.4, -0.2, 0.8, -0.5, 0.3, -0.9];
  const shared = {
    split: "train",
    origin: "synthetic-test",
    annotationStatus: "synthetic-fixture",
    encoderModelVersion: encoder.encoderModelVersion,
    language: "es",
    variant: "es-ES",
    continuityId: "start-state-before-boundary",
    retrievalLoss: 1
  };
  const fromStart = encoder.applyTrainingStateGradients([{
    ...shared,
    segments: [
      { text: "Mara guardó la llave en el cajón." },
      { text: "Después cerró la puerta.", startStateGradient: gradient }
    ]
  }], {
    allowSyntheticTestData: true,
    learningRate: 0.01,
    bpttTokens: 128
  });
  // The adapter's h_before for fragment 2 is precisely the state after
  // fragment 1 and before the boundary token. Seeding fragment 1's end must
  // therefore produce a bit-identical update to seeding fragment 2's start.
  const fromPreviousEnd = encoder.applyTrainingStateGradients([{
    ...shared,
    segments: [
      { text: "Mara guardó la llave en el cajón.", endStateGradient: gradient },
      { text: "Después cerró la puerta." }
    ]
  }], {
    allowSyntheticTestData: true,
    learningRate: 0.01,
    bpttTokens: 128
  });
  assert.equal(fromStart.report.supervisedStates, 1);
  assert.deepEqual(fromStart.engine.exportArtifact(), fromPreviousEnd.engine.exportArtifact(),
    "startStateGradient must land on the preceding fragment's final state, not on the boundary token");
  assert.notDeepEqual(fromStart.engine.exportArtifact().inputWeights, before.inputWeights);
  assert.notEqual(fromStart.report.updatedEncoderModelVersion, encoder.encoderModelVersion);
});

test("BPTT rejects a first-fragment start seed because the adapter subtracts the constant pre-locale zero state", () => {
  const encoder = makeEncoder();
  assert.throws(() => encoder.applyTrainingStateGradients([{
    split: "train",
    origin: "synthetic-test",
    annotationStatus: "synthetic-fixture",
    encoderModelVersion: encoder.encoderModelVersion,
    language: "es",
    variant: "es-ES",
    continuityId: "invalid-first-fragment-start-seed",
    retrievalLoss: 1,
    segments: [{
      text: "Mara guardó la llave en el cajón.",
      startStateGradient: [1, 0, 0, 0, 0, 0, 0, 0]
    }]
  }], {
    allowSyntheticTestData: true,
    learningRate: 0.01,
    bpttTokens: 128
  }), /estado anterior a un fragmento no inicial/u);
});

test("joint retrieval BPTT routes transition-delta negative gradients to both exact pre-fragment states", () => {
  const encoder = makeEncoder();
  const requests = Array.from({ length: 8 }, (_, index) => {
    const workId = "transition-work-" + index;
    return {
      queryId: "transition-query-" + index,
      workId,
      sourceId: "transition-source-fixture",
      language: "es",
      variant: "es-ES",
      continuityId: workId,
      querySequenceIndex: 2,
      queryText: "¿Quién guardó la llave?",
      queryEvidenceId: "transition-query-evidence-" + index,
      split: "train",
      origin: "synthetic-test",
      candidateRepresentation: "transition-delta",
      annotation: {
        status: "synthetic-fixture",
        queryEvidenceId: "transition-query-evidence-" + index,
        reviewerReferences: []
      },
      precedingFragments: [
        {
          fragmentId: "key-" + index,
          text: "Mara guardó la llave en el cajón número " + index + ".",
          sequenceIndex: 0,
          evidenceId: "key-evidence-" + index,
          candidate: true,
          answer: true
        },
        {
          fragmentId: "box-" + index,
          text: "Luis dejó la caja junto a la ventana número " + index + ".",
          sequenceIndex: 1,
          evidenceId: "box-evidence-" + index,
          candidate: true,
          answer: false
        }
      ]
    };
  });
  const groups = requests.map(request => encodeNarrativeMemoryQuery(encoder, request));
  const retrieval = NarrativeMemoryRetrievalEngine.train(groups, {
    allowSyntheticTestData: true,
    hiddenSize: 8,
    epochs: 4,
    learningRate: 0.02,
    seed: 20261214
  });
  const sequences = requests.map((request, index) => ({
    queryId: request.queryId,
    continuityId: request.continuityId,
    segments: [
      {
        role: "candidate",
        text: request.precedingFragments[0].text,
        sequenceIndex: 0,
        fragmentId: "key-" + index,
        factId: "key-" + index,
        evidenceId: "key-evidence-" + index,
        answer: true
      },
      {
        role: "candidate",
        text: request.precedingFragments[1].text,
        sequenceIndex: 1,
        fragmentId: "box-" + index,
        factId: "box-" + index,
        evidenceId: "box-evidence-" + index,
        answer: false
      },
      {
        role: "query",
        text: request.queryText,
        sequenceIndex: 2
      }
    ]
  }));
  const meanLoss = (head, encodedGroups) =>
    encodedGroups.reduce((sum, group) => sum + head.differentiateTrainingGroup(group).loss, 0) / encodedGroups.length;
  const lossBefore = meanLoss(retrieval, groups);
  const result = trainNarrativeMemoryEncoderFromRetrieval(
    encoder,
    retrieval,
    groups,
    sequences,
    { allowSyntheticTestData: true, learningRate: 0.005, bpttTokens: 128 }
  );
  assert.equal(result.report.queries, 8);
  assert.equal(result.report.retrievalHeadInvalidated, true);
  assert.equal(result.report.multitaskHeadsInvalidated, true);
  assert.ok(result.report.encoderUpdate.supervisedStates > 8,
    "transition-delta must supervise positive end states and negative pre-fragment states");
  assert.notEqual(result.engine.encoderModelVersion, encoder.encoderModelVersion);
  assert.equal(result.engine.exportArtifact().headCompatibility, "requires-retraining");
  // Test-only frozen scorer: version is rebound solely to measure whether one
  // sufficiently small encoder step moves the original retrieval objective
  // downhill. This stale head is invalid for production and is not retained.
  const frozenScorer = NarrativeMemoryRetrievalEngine.fromArtifact({
    ...retrieval.exportArtifact(),
    encoderModelVersion: result.engine.encoderModelVersion
  });
  const updatedGroups = requests.map(request => encodeNarrativeMemoryQuery(result.engine, request));
  const lossAfter = meanLoss(frozenScorer, updatedGroups);
  assert.ok(lossAfter < lossBefore,
    "one-step retrieval-driven BPTT should reduce the frozen retrieval objective on its training fixtures");
});
