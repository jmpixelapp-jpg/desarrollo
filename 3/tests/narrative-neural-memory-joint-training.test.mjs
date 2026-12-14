import test from "node:test";
import assert from "node:assert/strict";
import {
  NARRATIVE_NEURAL_SEQUENCE_TASKS,
  NARRATIVE_NEURAL_SEQUENCE_VERSION,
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

test("encoder and memory checkpoint identities use full SHA-256 and change with any recurrent weight", () => {
  const encoder = makeEncoder();
  const artifact = encoder.exportArtifact();
  assert.ok(encoder.encoderModelVersion.startsWith(NARRATIVE_NEURAL_SEQUENCE_VERSION + "@"));
  assert.match(encoder.encoderModelVersion, /@[0-9a-f]{64}$/u);
  assert.ok(encoder.memoryModelVersion.startsWith(NARRATIVE_NEURAL_SEQUENCE_VERSION + "@"));
  assert.match(encoder.memoryModelVersion, /@[0-9a-f]{64}$/u);
  const changed = JSON.parse(JSON.stringify(artifact));
  changed.recurrentBias[0] += 1e-12;
  const changedEncoder = NarrativeNeuralSequenceEngine.fromArtifact(changed);
  assert.notEqual(changedEncoder.encoderModelVersion, encoder.encoderModelVersion,
    "a recurrent-weight change must invalidate retrieval states even when numerically tiny");
  assert.notEqual(changedEncoder.memoryModelVersion, encoder.memoryModelVersion,
    "the complete sequence checkpoint identity must also change");
  assert.equal(NarrativeNeuralSequenceEngine.fromArtifact(artifact).encoderModelVersion,
    encoder.encoderModelVersion, "identical artifacts must have deterministic identities");
});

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

test("joint BPTT uses a mean per-query gradient so duplicating a query does not change its update", () => {
  const encoder = makeEncoder();
  const gradient = [0.7, -0.4, 0.2, -0.9, 0.5, -0.1, 0.3, -0.6];
  const example = {
    split: "train",
    origin: "synthetic-test",
    annotationStatus: "synthetic-fixture",
    encoderModelVersion: encoder.encoderModelVersion,
    language: "es",
    variant: "es-ES",
    continuityId: "batch-normalization-invariant",
    retrievalLoss: 0.8,
    segments: [
      { text: "Mara guardó la llave en el cajón." },
      { text: "Después cerró la puerta.", endStateGradient: gradient }
    ]
  };
  const single = encoder.applyTrainingStateGradients([example], {
    allowSyntheticTestData: true,
    learningRate: 0.003,
    gradientClipNorm: 2,
    bpttTokens: 128
  });
  const duplicated = encoder.applyTrainingStateGradients([
    example,
    { ...example, continuityId: "batch-normalization-invariant-copy" }
  ], {
    allowSyntheticTestData: true,
    learningRate: 0.003,
    gradientClipNorm: 2,
    bpttTokens: 128
  });
  const singleArtifact = single.engine.exportArtifact();
  const duplicatedArtifact = duplicated.engine.exportArtifact();
  for (const field of [
    "inputWeights", "recurrentWeights", "recurrentBias", "recurrentCarryBias",
    "recurrentCarryInputWeights", "recurrentCarryRecurrentWeights"
  ]) {
    const flatten = value => Array.isArray(value) ? value.flat(Infinity) : [value];
    const left = flatten(singleArtifact[field]);
    const right = flatten(duplicatedArtifact[field]);
    assert.equal(right.length, left.length, field + " shape");
    for (let index = 0; index < left.length; index++) {
      assert.ok(Math.abs(left[index] - right[index]) <= 1e-14,
        field + " must be invariant to duplicating a query (index " + index + ")");
    }
  }
  assert.ok(Math.abs(duplicated.report.gradientNorm - single.report.gradientNorm) <= 1e-14);
  assert.equal(duplicated.report.sequences, 2);
  assert.equal(single.report.sequences, 1);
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
    const workIndex = Math.floor(index / 2);
    const asksForKey = index % 2 === 0;
    const workId = "transition-work-" + workIndex;
    const keyText = "Mara guardó la llave en el cajón número " + workIndex + ".";
    const boxText = "Luis dejó la caja junto a la ventana número " + workIndex + ".";
    const precedingFragments = [
      {
        fragmentId: "opening-" + workIndex,
        text: "La casa permaneció cerrada durante toda la mañana.",
        sequenceIndex: 0
      },
      {
        fragmentId: "key-" + workIndex,
        text: keyText,
        sequenceIndex: 1,
        evidenceId: "key-evidence-" + workIndex,
        candidate: true,
        answer: asksForKey
      },
      ...Array.from({ length: 3 }, (_, contextIndex) => ({
        fragmentId: "middle-context-" + workIndex + "-" + contextIndex,
        text: "La narradora describió el pasillo y sus ventanas, sección " + contextIndex + ".",
        sequenceIndex: contextIndex + 2
      })),
      {
        fragmentId: "box-" + workIndex,
        text: boxText,
        sequenceIndex: 5,
        evidenceId: "box-evidence-" + workIndex,
        candidate: true,
        answer: !asksForKey
      },
      ...Array.from({ length: 4 }, (_, contextIndex) => ({
        fragmentId: "closing-context-" + workIndex + "-" + contextIndex,
        text: "Más tarde cambió la luz del corredor, observación " + contextIndex + ".",
        sequenceIndex: contextIndex + 6
      }))
    ];
    return {
      queryId: "transition-query-" + index,
      workId,
      sourceId: "transition-source-fixture",
      language: "es",
      variant: "es-ES",
      continuityId: workId,
      querySequenceIndex: 10,
      queryText: asksForKey ? "¿Quién guardó la llave?" : "¿Quién dejó la caja?",
      queryEvidenceId: "transition-query-evidence-" + index,
      split: "train",
      origin: "synthetic-test",
      candidateRepresentation: "transition-delta",
      annotation: {
        status: "synthetic-fixture",
        queryEvidenceId: "transition-query-evidence-" + index,
        reviewerReferences: []
      },
      precedingFragments
    };
  });
  for (let workIndex = 0; workIndex < 4; workIndex++) {
    const oldQuery = requests[workIndex * 2];
    const newQuery = requests[workIndex * 2 + 1];
    assert.equal(oldQuery.workId, newQuery.workId);
    assert.equal(oldQuery.continuityId, newQuery.continuityId);
    assert.deepEqual(
      oldQuery.precedingFragments.map(({ fragmentId, text, sequenceIndex }) =>
        ({ fragmentId, text, sequenceIndex })),
      newQuery.precedingFragments.map(({ fragmentId, text, sequenceIndex }) =>
        ({ fragmentId, text, sequenceIndex })),
      "old and new queries must share the exact same source facts and intervening context"
    );
    assert.equal(oldQuery.precedingFragments.filter(fragment => !fragment.candidate).length, 8);
  }
  const groups = requests.map(request => encodeNarrativeMemoryQuery(encoder, request));
  const retrieval = NarrativeMemoryRetrievalEngine.train(groups, {
    allowSyntheticTestData: true,
    hiddenSize: 8,
    epochs: 4,
    learningRate: 0.02,
    seed: 20261214
  });
  const sequences = requests.map(request => ({
    queryId: request.queryId,
    continuityId: request.continuityId,
    segments: [
      ...request.precedingFragments.map(fragment => fragment.candidate
        ? {
            role: "candidate",
            text: fragment.text,
            sequenceIndex: fragment.sequenceIndex,
            fragmentId: fragment.fragmentId,
            factId: fragment.fragmentId,
            evidenceId: fragment.evidenceId,
            answer: fragment.answer
          }
        : {
            role: "context",
            text: fragment.text,
            sequenceIndex: fragment.sequenceIndex,
            fragmentId: fragment.fragmentId
          }),
      {
        role: "query",
        text: request.queryText,
        sequenceIndex: request.querySequenceIndex
      }
    ]
  }));
  const tamperedQueryGroup = {
    ...groups[0],
    queryState: groups[0].queryState.map((value, index) => index === 0 ? value + 0.01 : value)
  };
  assert.throws(() => trainNarrativeMemoryEncoderFromRetrieval(
    encoder, retrieval, [tamperedQueryGroup], [sequences[0]],
    { allowSyntheticTestData: true, bpttTokens: 128 }
  ), /estado de consulta no coincide con la recodificación/u,
  "a matching source hash and encoder version must not authorize forged query vectors");
  const tamperedFactGroup = {
    ...groups[0],
    candidates: groups[0].candidates.map((candidate, index) => index === 0
      ? { ...candidate, factState: candidate.factState.map((value, dimension) =>
          dimension === 0 ? value - 0.01 : value) }
      : candidate)
  };
  assert.throws(() => trainNarrativeMemoryEncoderFromRetrieval(
    encoder, retrieval, [tamperedFactGroup], [sequences[0]],
    { allowSyntheticTestData: true, bpttTokens: 128 }
  ), /estados candidatos no coinciden con la recodificación/u,
  "candidate vectors must be verified against the exact source sequence before BPTT");
  const meanLoss = (head, encodedGroups) =>
    encodedGroups.reduce((sum, group) => sum + head.differentiateTrainingGroup(group).loss, 0) / encodedGroups.length;
  const lossBefore = meanLoss(retrieval, groups);
  const originalArtifact = encoder.exportArtifact();
  const objectiveForEncoder = model => {
    const frozenScorer = NarrativeMemoryRetrievalEngine.fromArtifact({
      ...retrieval.exportArtifact(),
      encoderModelVersion: model.encoderModelVersion
    });
    const encoded = requests.map(request => encodeNarrativeMemoryQuery(model, request));
    return meanLoss(frozenScorer, encoded);
  };
  const parameters = [
    { field: "inputWeights", row: 0, column: 0 },
    { field: "recurrentWeights", row: 0, column: 0 },
    { field: "recurrentCarryRecurrentWeights", row: 0, column: 0 },
    { field: "recurrentCarryBias", index: 0 }
  ];
  const epsilon = 1e-5;
  const finiteDifferences = parameters.map(parameter => {
    const perturbedObjective = direction => {
      const artifact = JSON.parse(JSON.stringify(originalArtifact));
      if (parameter.index === undefined) {
        artifact[parameter.field][parameter.row][parameter.column] += direction * epsilon;
      } else {
        artifact[parameter.field][parameter.index] += direction * epsilon;
      }
      return objectiveForEncoder(NarrativeNeuralSequenceEngine.fromArtifact(artifact));
    };
    return (perturbedObjective(1) - perturbedObjective(-1)) / (2 * epsilon);
  });
  const learningRate = 1e-4;
  const result = trainNarrativeMemoryEncoderFromRetrieval(
    encoder,
    retrieval,
    groups,
    sequences,
    {
      allowSyntheticTestData: true,
      learningRate,
      gradientClipNorm: 100,
      bpttTokens: 128
    }
  );
  const clippingScale = Math.min(1, 100 / result.report.encoderUpdate.gradientNorm);
  const updatedArtifact = result.engine.exportArtifact();
  for (let index = 0; index < parameters.length; index++) {
    const parameter = parameters[index];
    const analyticGradient = parameter.index === undefined
      ? -(updatedArtifact[parameter.field][parameter.row][parameter.column] -
          originalArtifact[parameter.field][parameter.row][parameter.column]) / (learningRate * clippingScale)
      : -(updatedArtifact[parameter.field][parameter.index] -
          originalArtifact[parameter.field][parameter.index]) / (learningRate * clippingScale);
    assert.ok(Math.abs(analyticGradient - finiteDifferences[index]) < 2e-3,
      parameter.field + " end-to-end retrieval-loss gradient must match central finite differences");
  }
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


test("BPTT parameter gradient for transition-delta matches a central finite difference", () => {
  const encoder = makeEncoder();
  const request = {
    queryId: "finite-difference-query",
    workId: "finite-difference-work",
    sourceId: "finite-difference-source",
    language: "es",
    variant: "es-ES",
    continuityId: "finite-difference-continuity",
    querySequenceIndex: 2,
    queryText: "¿Quién guardó la llave?",
    queryEvidenceId: "finite-difference-query-evidence",
    split: "train",
    origin: "synthetic-test",
    candidateRepresentation: "transition-delta",
    annotation: {
      status: "synthetic-fixture",
      queryEvidenceId: "finite-difference-query-evidence",
      reviewerReferences: []
    },
    precedingFragments: [
      {
        fragmentId: "finite-difference-key",
        text: "Mara guardó la llave en el cajón.",
        sequenceIndex: 0,
        evidenceId: "finite-difference-key-evidence",
        candidate: true,
        answer: true
      },
      {
        fragmentId: "finite-difference-box",
        text: "Luis dejó la caja junto a la ventana.",
        sequenceIndex: 1,
        evidenceId: "finite-difference-box-evidence",
        candidate: true,
        answer: false
      }
    ]
  };
  const queryGradient = [0.13, -0.07, 0.11, -0.05, 0.09, -0.03, 0.08, -0.12];
  const firstFactGradient = [-0.04, 0.12, -0.08, 0.06, -0.1, 0.03, 0.07, -0.02];
  const secondFactGradient = [0.09, -0.03, 0.05, -0.11, 0.02, 0.08, -0.06, 0.04];
  const dot = (left, right) => left.reduce((sum, value, index) => sum + value * right[index], 0);
  const objective = model => {
    const group = encodeNarrativeMemoryQuery(model, request);
    return dot(group.queryState, queryGradient) +
      dot(group.candidates[0].factState, firstFactGradient) +
      dot(group.candidates[1].factState, secondFactGradient);
  };
  const originalArtifact = encoder.exportArtifact();
  const epsilon = 1e-5;
  const perturbedObjective = direction => {
    const artifact = JSON.parse(JSON.stringify(originalArtifact));
    artifact.inputWeights[0][0] += direction * epsilon;
    return objective(NarrativeNeuralSequenceEngine.fromArtifact(artifact));
  };
  const finiteDifference = (perturbedObjective(1) - perturbedObjective(-1)) / (2 * epsilon);
  const result = encoder.applyTrainingStateGradients([{
    split: "train",
    origin: "synthetic-test",
    annotationStatus: "synthetic-fixture",
    encoderModelVersion: encoder.encoderModelVersion,
    language: "es",
    variant: "es-ES",
    continuityId: request.continuityId,
    retrievalLoss: 1,
    segments: [
      {
        text: request.precedingFragments[0].text,
        endStateGradient: firstFactGradient.map(value => value * 0.5)
      },
      {
        text: request.precedingFragments[1].text,
        startStateGradient: secondFactGradient.map(value => value * -0.5),
        endStateGradient: secondFactGradient.map(value => value * 0.5)
      },
      { text: request.queryText, endStateGradient: queryGradient }
    ]
  }], {
    allowSyntheticTestData: true,
    learningRate: 1e-4,
    gradientClipNorm: 100,
    bpttTokens: 128
  });
  const clippingScale = Math.min(1, 100 / result.report.gradientNorm);
  const analyticGradient = -(
    result.engine.exportArtifact().inputWeights[0][0] - originalArtifact.inputWeights[0][0]
  ) / (1e-4 * clippingScale);
  assert.ok(Math.abs(analyticGradient - finiteDifference) < 5e-4,
    "BPTT input-weight derivative must match the derivative of the exact query and transition-delta states");
});


test("BPTT recurrent and retention parameter families match central finite differences", () => {
  const encoder = makeEncoder();
  const request = {
    queryId: "recurrent-finite-difference-query",
    workId: "recurrent-finite-difference-work",
    sourceId: "recurrent-finite-difference-source",
    language: "es",
    variant: "es-ES",
    continuityId: "recurrent-finite-difference-continuity",
    querySequenceIndex: 2,
    queryText: "¿Quién guardó la llave?",
    queryEvidenceId: "recurrent-finite-difference-query-evidence",
    split: "train",
    origin: "synthetic-test",
    candidateRepresentation: "transition-delta",
    annotation: {
      status: "synthetic-fixture",
      queryEvidenceId: "recurrent-finite-difference-query-evidence",
      reviewerReferences: []
    },
    precedingFragments: [
      {
        fragmentId: "recurrent-finite-difference-key",
        text: "Mara guardó la llave en el cajón.",
        sequenceIndex: 0,
        evidenceId: "recurrent-finite-difference-key-evidence",
        candidate: true,
        answer: true
      },
      {
        fragmentId: "recurrent-finite-difference-box",
        text: "Luis dejó la caja junto a la ventana.",
        sequenceIndex: 1,
        evidenceId: "recurrent-finite-difference-box-evidence",
        candidate: true,
        answer: false
      }
    ]
  };
  const queryGradient = [0.13, -0.07, 0.11, -0.05, 0.09, -0.03, 0.08, -0.12];
  const firstFactGradient = [-0.04, 0.12, -0.08, 0.06, -0.1, 0.03, 0.07, -0.02];
  const secondFactGradient = [0.09, -0.03, 0.05, -0.11, 0.02, 0.08, -0.06, 0.04];
  const dot = (left, right) => left.reduce((sum, value, index) => sum + value * right[index], 0);
  const objective = model => {
    const group = encodeNarrativeMemoryQuery(model, request);
    return dot(group.queryState, queryGradient) +
      dot(group.candidates[0].factState, firstFactGradient) +
      dot(group.candidates[1].factState, secondFactGradient);
  };
  const originalArtifact = encoder.exportArtifact();
  const parameters = [
    { field: "recurrentWeights", row: 0, column: 0 },
    { field: "recurrentBias", index: 0 },
    { field: "recurrentCarryInputWeights", row: 0, column: 0 },
    { field: "recurrentCarryRecurrentWeights", row: 0, column: 0 },
    { field: "recurrentCarryBias", index: 0 }
  ];
  for (const parameter of parameters) {
    const epsilon = 1e-5;
    const perturbedObjective = direction => {
      const artifact = JSON.parse(JSON.stringify(originalArtifact));
      if (parameter.index === undefined) {
        artifact[parameter.field][parameter.row][parameter.column] += direction * epsilon;
      } else {
        artifact[parameter.field][parameter.index] += direction * epsilon;
      }
      return objective(NarrativeNeuralSequenceEngine.fromArtifact(artifact));
    };
    const finiteDifference = (perturbedObjective(1) - perturbedObjective(-1)) / (2 * epsilon);
    const result = encoder.applyTrainingStateGradients([{
      split: "train",
      origin: "synthetic-test",
      annotationStatus: "synthetic-fixture",
      encoderModelVersion: encoder.encoderModelVersion,
      language: "es",
      variant: "es-ES",
      continuityId: request.continuityId,
      retrievalLoss: 1,
      segments: [
        {
          text: request.precedingFragments[0].text,
          endStateGradient: firstFactGradient.map(value => value * 0.5)
        },
        {
          text: request.precedingFragments[1].text,
          startStateGradient: secondFactGradient.map(value => value * -0.5),
          endStateGradient: secondFactGradient.map(value => value * 0.5)
        },
        { text: request.queryText, endStateGradient: queryGradient }
      ]
    }], {
      allowSyntheticTestData: true,
      learningRate: 1e-4,
      gradientClipNorm: 100,
      bpttTokens: 128
    });
    const clippingScale = Math.min(1, 100 / result.report.gradientNorm);
    const updatedArtifact = result.engine.exportArtifact();
    const analyticGradient = parameter.index === undefined
      ? -(updatedArtifact[parameter.field][parameter.row][parameter.column] -
          originalArtifact[parameter.field][parameter.row][parameter.column]) / (1e-4 * clippingScale)
      : -(updatedArtifact[parameter.field][parameter.index] -
          originalArtifact[parameter.field][parameter.index]) / (1e-4 * clippingScale);
    assert.ok(Math.abs(analyticGradient - finiteDifference) < 1e-3,
      parameter.field + " BPTT derivative must match central finite differences");
  }
});


test("retrieval BPTT preserves candidate gradients across a long intervening narrative context", () => {
  const encoder = makeEncoder();
  const precedingFragments = [{
    fragmentId: "long-range-key",
    text: "Mara guardó la llave en el cajón.",
    sequenceIndex: 0,
    evidenceId: "long-range-key-evidence",
    candidate: true,
    answer: true
  }];
  for (let index = 1; index <= 16; index++) {
    precedingFragments.push({
      fragmentId: "long-range-context-" + index,
      text: "El pasillo permaneció vacío durante la noche número " + index + ".",
      sequenceIndex: index,
      candidate: false
    });
  }
  precedingFragments.push({
    fragmentId: "long-range-box",
    text: "Luis dejó la caja junto a la ventana.",
    sequenceIndex: 17,
    evidenceId: "long-range-box-evidence",
    candidate: true,
    answer: false
  });
  const request = {
    queryId: "long-range-query",
    workId: "long-range-work",
    sourceId: "long-range-source",
    language: "es",
    variant: "es-ES",
    continuityId: "long-range-continuity",
    querySequenceIndex: 18,
    queryText: "¿Quién guardó la llave?",
    queryEvidenceId: "long-range-query-evidence",
    split: "train",
    origin: "synthetic-test",
    candidateRepresentation: "transition-delta",
    annotation: {
      status: "synthetic-fixture",
      queryEvidenceId: "long-range-query-evidence",
      reviewerReferences: []
    },
    precedingFragments
  };
  const queryGradient = [0.13, -0.07, 0.11, -0.05, 0.09, -0.03, 0.08, -0.12];
  const firstFactGradient = [-0.04, 0.12, -0.08, 0.06, -0.1, 0.03, 0.07, -0.02];
  const secondFactGradient = [0.09, -0.03, 0.05, -0.11, 0.02, 0.08, -0.06, 0.04];
  const dot = (left, right) => left.reduce((sum, value, index) => sum + value * right[index], 0);
  const objective = model => {
    const group = encodeNarrativeMemoryQuery(model, request);
    return dot(group.queryState, queryGradient) +
      dot(group.candidates[0].factState, firstFactGradient) +
      dot(group.candidates[1].factState, secondFactGradient);
  };
  const originalArtifact = encoder.exportArtifact();
  const epsilon = 1e-5;
  const finiteDifferenceFor = (field, row, column) => {
    const perturbedObjective = direction => {
      const artifact = JSON.parse(JSON.stringify(originalArtifact));
      artifact[field][row][column] += direction * epsilon;
      return objective(NarrativeNeuralSequenceEngine.fromArtifact(artifact));
    };
    return (perturbedObjective(1) - perturbedObjective(-1)) / (2 * epsilon);
  };
  const gradients = [
    { field: "recurrentWeights", row: 0, column: 0 },
    { field: "recurrentCarryRecurrentWeights", row: 0, column: 0 }
  ];
  const finiteDifferences = gradients.map(parameter =>
    finiteDifferenceFor(parameter.field, parameter.row, parameter.column));
  const segments = precedingFragments.map((fragment, index) => ({
    text: fragment.text,
    ...(index === 0 ? { endStateGradient: firstFactGradient.map(value => value * 0.5) } : {}),
    ...(index === 17 ? {
      startStateGradient: secondFactGradient.map(value => value * -0.5),
      endStateGradient: secondFactGradient.map(value => value * 0.5)
    } : {})
  }));
  segments.push({ text: request.queryText, endStateGradient: queryGradient });
  const result = encoder.applyTrainingStateGradients([{
    split: "train",
    origin: "synthetic-test",
    annotationStatus: "synthetic-fixture",
    encoderModelVersion: encoder.encoderModelVersion,
    language: "es",
    variant: "es-ES",
    continuityId: request.continuityId,
    retrievalLoss: 1,
    segments
  }], {
    allowSyntheticTestData: true,
    learningRate: 1e-4,
    gradientClipNorm: 100,
    bpttTokens: 512
  });
  const clippingScale = Math.min(1, 100 / result.report.gradientNorm);
  const updatedArtifact = result.engine.exportArtifact();
  for (let index = 0; index < gradients.length; index++) {
    const parameter = gradients[index];
    const analyticGradient = -(
      updatedArtifact[parameter.field][parameter.row][parameter.column] -
      originalArtifact[parameter.field][parameter.row][parameter.column]
    ) / (1e-4 * clippingScale);
    assert.ok(Math.abs(analyticGradient - finiteDifferences[index]) < 1e-3,
      parameter.field + " must propagate the early candidate's gradient through all intervening context fragments");
  }
  assert.ok(result.report.tokenSteps > 128,
    "the regression must exercise a sequence beyond the default 128-token BPTT horizon");
});



test("joint replay BPTT improves both retained and newly introduced narrative facts", () => {
  const encoder = makeEncoder();
  const requests = Array.from({ length: 8 }, (_, index) => {
    const isNew = index % 2 === 1;
    const workIndex = Math.floor(index / 2);
    const workId = "replay-work-" + workIndex;
    return {
      queryId: "replay-query-" + index,
      workId,
      sourceId: "replay-source-fixture",
      language: "es",
      variant: "es-ES",
      continuityId: "replay-continuity-" + workIndex,
      querySequenceIndex: 10,
      queryText: isNew ? "¿Quién dejó la caja junto a la ventana?" : "¿Quién guardó la llave?",
      queryEvidenceId: "replay-query-evidence-" + index,
      split: "train",
      origin: "synthetic-test",
      candidateRepresentation: "transition-delta",
      annotation: {
        status: "synthetic-fixture",
        queryEvidenceId: "replay-query-evidence-" + index,
        reviewerReferences: []
      },
      precedingFragments: [
        {
          fragmentId: "replay-key-" + workIndex,
          text: "Mara guardó la llave en el cajón número " + workIndex + ".",
          sequenceIndex: 0,
          evidenceId: "replay-key-evidence-" + workIndex,
          candidate: true,
          answer: !isNew
        },
        ...Array.from({ length: 8 }, (_, contextIndex) => ({
          fragmentId: "replay-context-" + workIndex + "-" + contextIndex,
          text: "El corredor permaneció en silencio durante la escena " + contextIndex + ".",
          sequenceIndex: contextIndex + 1,
          candidate: false
        })),
        {
          fragmentId: "replay-box-" + workIndex,
          text: "Luis dejó la caja junto a la ventana número " + workIndex + ".",
          sequenceIndex: 9,
          evidenceId: "replay-box-evidence-" + workIndex,
          candidate: true,
          answer: isNew
        }
      ]
    };
  });
  const groups = requests.map(request => encodeNarrativeMemoryQuery(encoder, request));
  const retrieval = NarrativeMemoryRetrievalEngine.train(groups, {
    allowSyntheticTestData: true,
    hiddenSize: 8,
    epochs: 8,
    learningRate: 0.02,
    seed: 20261215
  });
  const sequences = requests.map((request, index) => ({
    queryId: request.queryId,
    continuityId: request.continuityId,
    segments: [
      ...request.precedingFragments.map(fragment => ({
        role: fragment.candidate ? "candidate" : "context",
        text: fragment.text,
        sequenceIndex: fragment.sequenceIndex,
        fragmentId: fragment.fragmentId,
        ...(fragment.candidate ? {
          factId: fragment.fragmentId,
          evidenceId: fragment.evidenceId,
          answer: fragment.answer
        } : {})
      })),
      { role: "query", text: request.queryText, sequenceIndex: 10 }
    ]
  }));
  const meanLoss = (head, encodedGroups) =>
    encodedGroups.reduce((sum, group) => sum + head.differentiateTrainingGroup(group).loss, 0) /
    encodedGroups.length;
  const oldGroups = groups.filter((_, index) => index % 2 === 0);
  const newGroups = groups.filter((_, index) => index % 2 === 1);
  const lossBeforeOld = meanLoss(retrieval, oldGroups);
  const lossBeforeNew = meanLoss(retrieval, newGroups);
  const result = trainNarrativeMemoryEncoderFromRetrieval(
    encoder, retrieval, groups, sequences,
    {
      allowSyntheticTestData: true,
      learningRate: 1e-4,
      gradientClipNorm: 100,
      bpttTokens: 128
    }
  );
  // Rebind the frozen test scorer only to measure representation drift. The
  // stale scorer is never retained as a production-compatible retrieval head.
  const frozenScorer = NarrativeMemoryRetrievalEngine.fromArtifact({
    ...retrieval.exportArtifact(),
    encoderModelVersion: result.engine.encoderModelVersion
  });
  const updatedGroups = requests.map(request => encodeNarrativeMemoryQuery(result.engine, request));
  const lossAfterOld = meanLoss(frozenScorer, updatedGroups.filter((_, index) => index % 2 === 0));
  const lossAfterNew = meanLoss(frozenScorer, updatedGroups.filter((_, index) => index % 2 === 1));
  assert.ok(lossAfterOld < lossBeforeOld,
    "replay supervision must not sacrifice the older fact family");
  assert.ok(lossAfterNew < lossBeforeNew,
    "joint replay supervision must also learn the newly introduced fact family");
  const newOnlyResult = trainNarrativeMemoryEncoderFromRetrieval(
    encoder, retrieval, newGroups, sequences.filter((_, index) => index % 2 === 1),
    {
      allowSyntheticTestData: true,
      learningRate: 1e-4,
      gradientClipNorm: 100,
      bpttTokens: 128
    }
  );
  const newOnlyScorer = NarrativeMemoryRetrievalEngine.fromArtifact({
    ...retrieval.exportArtifact(),
    encoderModelVersion: newOnlyResult.engine.encoderModelVersion
  });
  const oldGroupsAfterNewOnly = requests.filter((_, index) => index % 2 === 0).map(request =>
    encodeNarrativeMemoryQuery(newOnlyResult.engine, request));
  const lossAfterOldWithoutReplay = meanLoss(newOnlyScorer, oldGroupsAfterNewOnly);
  assert.ok(lossAfterOld < lossAfterOldWithoutReplay,
    "replaying prior facts must retain them better than learning only the new fact family");
  assert.equal(result.report.queries, 8);
  assert.equal(result.report.retrievalHeadInvalidated, true);
  assert.equal(result.engine.exportArtifact().headCompatibility, "requires-retraining");
});
