import test from "node:test";
import assert from "node:assert/strict";
import {
  evaluateNarrativeNeuralAgainstIndependentHumanGold,
  NarrativeNeuralSequenceEngine,
  NARRATIVE_NEURAL_HUMAN_GOLD_MAX_MISSING_SEQUENCE_INDEX_PREVIEW,
  NARRATIVE_NEURAL_SEQUENCE_TASKS
} from "../dist/index.js";

function example(id, task, label, split, workId) {
  return {
    id, task, text: "A character remembers the event and explains why it happened: " + id,
    label, language: "en", variant: "en-US",
    provenance: {
      origin: "project-original", sourceId: "gold-fixture-source", workId,
      release: "fixture-1", licenseId: "project-created-internal", rightsVerified: true,
      purpose: split === "train" ? "training" : "evaluation",
      split
    }
  };
}

function trainedEngine() {
  const training = NARRATIVE_NEURAL_SEQUENCE_TASKS.flatMap(task => [
    example("train-" + task + "-a", task, "class-a", "train", "train-work-" + task + "-a"),
    example("train-" + task + "-b", task, "class-b", "train", "train-work-" + task + "-b")
  ]);
  return NarrativeNeuralSequenceEngine.train(training, {
    tokenSize: 16, hiddenSize: 8, maxTokens: 8, epochs: 1, seed: 731
  });
}

function annotationPair(a, b) {
  return [
    { annotatorId: "reviewer-a", annotatorType: "human", independent: true, label: a },
    { annotatorId: "reviewer-b", annotatorType: "human", independent: true, label: b }
  ];
}

test("runs the actual engine against two independent human annotations and reports agreement", () => {
  const engine = trainedEngine();
  const records = [{
    documentId: "gold-doc-1",
    example: example("gold-1", "event", "class-a", "test", "gold-work-1"),
    annotations: annotationPair("class-a", "class-a")
  }];
  const report = evaluateNarrativeNeuralAgainstIndependentHumanGold(engine, records);
  assert.equal(report.goldEvaluation, true);
  assert.equal(report.productionEligible, false);
  assert.equal(report.submittedRecords, 1);
  assert.equal(report.acceptedRecords, 1);
  assert.equal(report.engineMetrics.examples, 1);
  assert.equal(report.agreementByTask.event.observedAgreement, 1);
  assert.equal(report.agreementByTask.event.cohenKappa, null);
  assert.equal(report.localeCoverage.targetLanguageVariantCount, 97);
  assert.equal(report.localeCoverage.representedLanguageVariantCount, 1);
  assert.equal(report.localeCoverage.byLanguageVariant["en/en-US"].submittedRecords, 1);
  assert.equal(report.localeCoverage.byLanguageVariant["en/en-US"].acceptedRecords, 1);
  assert.equal(report.localeCoverage.byLanguageVariant["en/en-US"].missingTasks.length, 7);
  assert.ok(report.localeCoverage.missingLanguageVariantPairs.includes("es/es-ES"));
});

test("excludes unresolved disagreements and accepts a separately adjudicated disagreement", () => {
  const engine = trainedEngine();
  const records = [
    {
      documentId: "gold-doc-consensus",
      example: example("gold-consensus", "event", "class-a", "test", "gold-work-consensus"),
      annotations: annotationPair("class-a", "class-a")
    },
    {
      documentId: "gold-doc-adjudicated",
      example: example("gold-adjudicated", "event", "class-a", "test", "gold-work-adjudicated"),
      annotations: annotationPair("class-a", "class-b"),
      adjudication: {
        adjudicatorId: "reviewer-c", adjudicatorType: "human",
        decision: "class-a", rationale: "The source span explicitly states the event."
      }
    },
    {
      documentId: "gold-doc-unresolved",
      example: example("gold-unresolved", "event", "class-a", "test", "gold-work-unresolved"),
      annotations: annotationPair("class-a", "class-b")
    }
  ];
  const report = evaluateNarrativeNeuralAgainstIndependentHumanGold(engine, records);
  assert.equal(report.acceptedRecords, 2);
  assert.equal(report.adjudicatedDisagreements, 1);
  assert.equal(report.unresolvedDisagreements, 1);
  assert.equal(report.excludedRecords, 1);
  assert.equal(report.engineMetrics.examples, 2);
  assert.equal(report.agreementByTask.event.examples, 3);
  assert.ok(report.agreementByTask.event.cohenKappa !== null);
});

test("rejects synthetic data, non-independent annotators, duplicate documents and train leakage", () => {
  const engine = trainedEngine();
  const base = {
    documentId: "gold-doc",
    example: example("gold-example", "event", "class-a", "test", "gold-work"),
    annotations: annotationPair("class-a", "class-a")
  };
  assert.throws(() => evaluateNarrativeNeuralAgainstIndependentHumanGold(engine, [{
    ...base, example: {
      ...base.example,
      provenance: { ...base.example.provenance, origin: "synthetic-test" }
    }
  }]), /sintéticos/u);
  assert.throws(() => evaluateNarrativeNeuralAgainstIndependentHumanGold(engine, [{
    ...base, annotations: [
      base.annotations[0],
      { ...base.annotations[1], annotatorId: "reviewer-a" }
    ]
  }]), /personas distintas/u);
  assert.throws(() => evaluateNarrativeNeuralAgainstIndependentHumanGold(engine, [base, base]), /duplicado/u);
  assert.throws(() => evaluateNarrativeNeuralAgainstIndependentHumanGold(engine, [{
    ...base,
    example: example("gold-leak", "event", "class-a", "train", "train-work-event-a")
  }]), /test\/evaluation/u);
});

test("measures all eight tasks within one complete narrative and stabilizes reviewer axes", () => {
  const engine = trainedEngine();
  const records = NARRATIVE_NEURAL_SEQUENCE_TASKS.map(task => ({
    documentId: "same-complete-narrative",
    example: example("gold-story-" + task, task, "class-a", "test", "gold-story-work"),
    annotations: annotationPair("class-a", "class-a")
  }));
  records.push({
    documentId: "same-complete-narrative",
    example: example("gold-story-event-second-span", "event", "class-a", "test", "gold-story-work"),
    annotations: [
      { annotatorId: "reviewer-b", annotatorType: "human", independent: true, label: "class-a" },
      { annotatorId: "reviewer-a", annotatorType: "human", independent: true, label: "class-a" }
    ]
  });
  const report = evaluateNarrativeNeuralAgainstIndependentHumanGold(engine, records);
  assert.equal(report.acceptedRecords, 9);
  assert.equal(report.engineMetrics.examples, 9);
  assert.equal(report.agreementByTask.event.observedAgreement, 1);
  assert.equal(report.narrativeCoverage.documents, 1);
  assert.equal(report.narrativeCoverage.completeDocuments, 1);
  assert.equal(report.narrativeCoverage.incompleteDocuments, 0);
  assert.equal(report.narrativeCoverage.byDocument["same-complete-narrative"].complete, true);
  assert.deepEqual(report.narrativeCoverage.byDocument["same-complete-narrative"].missingTasks, []);
});

test("rejects mixed annotator pairs within a task before pooling Cohen kappa", () => {
  const engine = trainedEngine();
  const records = [
    {
      documentId: "gold-rater-pair-a",
      example: example("gold-rater-pair-a", "memory", "class-a", "test", "gold-rater-work-a"),
      annotations: annotationPair("class-a", "class-a")
    },
    {
      documentId: "gold-rater-pair-b",
      example: example("gold-rater-pair-b", "memory", "class-a", "test", "gold-rater-work-b"),
      annotations: [
        { annotatorId: "reviewer-c", annotatorType: "human", independent: true, label: "class-a" },
        { annotatorId: "reviewer-d", annotatorType: "human", independent: true, label: "class-a" }
      ]
    }
  ];
  assert.throws(
    () => evaluateNarrativeNeuralAgainstIndependentHumanGold(engine, records),
    /mismo par de anotadores/u
  );
});

test("calculates independent Cohen kappa per exact language variant without pooling different reviewer pairs", () => {
  const training = NARRATIVE_NEURAL_SEQUENCE_TASKS.flatMap(task => [
    ...["class-a","class-b"].map((label,index) => ({
      ...example("train-en-"+task+"-"+index,task,label,"train","train-en-"+task+"-"+index),
      language:"en",variant:"en-US"
    })),
    ...["class-a","class-b"].map((label,index) => ({
      ...example("train-es-"+task+"-"+index,task,label,"train","train-es-"+task+"-"+index),
      language:"es",variant:"es-ES"
    }))
  ]);
  const engine = NarrativeNeuralSequenceEngine.train(training,{tokenSize:16,hiddenSize:8,maxTokens:8,epochs:1,seed:732});
  const records = [];
  for (const [language,variant,prefix] of [["en","en-US","english"],["es","es-ES","spanish"]]) {
    for (const [index,label] of ["class-a","class-b"].entries()) {
      const base=example("gold-"+prefix+"-"+index,"memory",label,"test","gold-"+prefix+"-work-"+index);
      records.push({
        documentId:"gold-"+prefix+"-"+index,
        example:{...base,language,variant},
        annotations:[
          {annotatorId:prefix+"-reviewer-a",annotatorType:"human",independent:true,label},
          {annotatorId:prefix+"-reviewer-b",annotatorType:"human",independent:true,label}
        ]
      });
    }
  }
  const report=evaluateNarrativeNeuralAgainstIndependentHumanGold(engine,records);
  assert.equal(report.agreementByTask.memory.reviewerPairCount,2);
  assert.equal(report.agreementByTask.memory.observedAgreement,null);
  assert.equal(report.agreementByTask.memory.cohenKappa,null);
  assert.equal(report.agreementByTaskLanguageVariant["memory/en/en-US"].cohenKappa,1);
  assert.equal(report.agreementByTaskLanguageVariant["memory/es/es-ES"].cohenKappa,1);
});


test("rejects stitching task labels from different document identities into one complete narrative", () => {
  const engine = trainedEngine();
  const base = {
    documentId: "forged-complete-story",
    example: example("gold-story-event", "event", "class-a", "test", "gold-story-work"),
    annotations: annotationPair("class-a", "class-a")
  };
  const mutations = [
    ["language", { language: "es" }],
    ["variant", { variant: "es-ES" }],
    ["source", { provenance: { ...base.example.provenance, sourceId: "other-source" } }],
    ["work", { provenance: { ...base.example.provenance, workId: "other-work" } }],
    ["release", { provenance: { ...base.example.provenance, release: "other-release" } }]
  ];
  for (const [name, mutation] of mutations) {
    const secondExample = {
      ...example("gold-story-memory-" + name, "memory", "class-a", "test", "gold-story-work"),
      ...(mutation.language ? { language: mutation.language } : {}),
      ...(mutation.variant ? { variant: mutation.variant } : {}),
      ...(mutation.provenance ? { provenance: mutation.provenance } : {})
    };
    assert.throws(
      () => evaluateNarrativeNeuralAgainstIndependentHumanGold(engine, [
        base,
        { ...base, example: secondExample }
      ]),
      /no puede combinar obras, fuentes, releases ni variantes/u
    );
  }
});


test("rejects a gold record tagged with a non-target locale instead of silently counting regional coverage", () => {
  const engine = trainedEngine();
  const base = {
    documentId: "gold-out-of-catalog",
    example: example("gold-out-of-catalog", "event", "class-a", "test", "gold-work-out-of-catalog"),
    annotations: annotationPair("class-a", "class-a")
  };
  assert.throws(
    () => evaluateNarrativeNeuralAgainstIndependentHumanGold(engine, [{
      ...base,
      example: { ...base.example, language: "en", variant: "en-GB-x-unreviewed" }
    }]),
    /pareja exacta idioma\/variante/u
  );
});


test("reports multi-chapter gold coverage and internal sequence gaps without imputing missing chapters", () => {
  const engine = trainedEngine();
  const makeRecord = (workId, chapter, sequenceIndex, task) => {
    const documentId = workId + "-chapter-" + chapter;
    const base = example(
      "gold-" + workId + "-" + chapter + "-" + task,
      task, "class-a", "test", workId
    );
    return {
      documentId,
      example: {
        ...base,
        continuity: { continuityId: workId, sequenceIndex }
      },
      annotations: annotationPair("class-a", "class-a")
    };
  };
  const records = [
    makeRecord("gold-work-contiguous", "one", 0, "event"),
    makeRecord("gold-work-contiguous", "two", 1, "memory"),
    makeRecord("gold-work-gapped", "one", 0, "event"),
    makeRecord("gold-work-gapped", "three", 2, "memory"),
    makeRecord("gold-work-starts-late", "three", 2, "dialogue")
  ];
  const report = evaluateNarrativeNeuralAgainstIndependentHumanGold(engine, records);
  const continuity = report.continuityCoverage;
  assert.equal(continuity.groups, 3);
  assert.equal(continuity.recordsWithContinuity, 5);
  assert.equal(continuity.recordsWithoutContinuity, 0);
  assert.equal(continuity.multiChapterGroups, 2);
  assert.equal(continuity.completeFromStartGroups, 1);
  assert.equal(continuity.groupsWithInternalGaps, 1);
  assert.equal(continuity.groupsNotStartingAtZero, 1);
  assert.equal(continuity.groupsWithIncompleteCoverage, 2);
  assert.equal(continuity.maximumObservedSequenceIndex, 2);
  assert.deepEqual(
    continuity.byContinuityId["gold-work-contiguous"].sequenceIndexes,
    [0, 1]
  );
  assert.deepEqual(
    continuity.byContinuityId["gold-work-contiguous"].missingSequenceIndexes,
    []
  );
  assert.equal(
    continuity.byContinuityId["gold-work-contiguous"].continuousFromStart,
    true
  );
  assert.deepEqual(
    continuity.byContinuityId["gold-work-gapped"].sequenceIndexes,
    [0, 2]
  );
  assert.deepEqual(
    continuity.byContinuityId["gold-work-gapped"].missingSequenceIndexes,
    [1]
  );
  assert.equal(
    continuity.byContinuityId["gold-work-gapped"].continuousFromStart,
    false
  );
  assert.equal(continuity.byContinuityId["gold-work-gapped"].missingPrefixLength, 0);
  assert.equal(continuity.byContinuityId["gold-work-gapped"].missingSequenceIndexesTruncated, false);
  assert.deepEqual(
    continuity.byContinuityId["gold-work-starts-late"].sequenceIndexes,
    [2]
  );
  assert.deepEqual(
    continuity.byContinuityId["gold-work-starts-late"].missingSequenceIndexes,
    []
  );
  assert.equal(continuity.byContinuityId["gold-work-starts-late"].missingPrefixLength, 2);
  assert.equal(continuity.byContinuityId["gold-work-starts-late"].startsAtZero, false);
  assert.equal(continuity.byContinuityId["gold-work-starts-late"].continuousFromStart, false);
  assert.equal(report.acceptedRecords, 5);
  assert.equal(report.engineMetrics.examples, 5);
});


test("bounds the total preview of large chapter gaps across many gold works", () => {
  const engine = trainedEngine();
  const workIds = ["gold-large-gap-work-a", "gold-large-gap-work-b"];
  const records = workIds.flatMap(workId => [0, 1_000_000].map((sequenceIndex, index) => {
    const documentId = workId + "-chapter-" + sequenceIndex;
    const base = example(
      workId + "-" + index,
      index === 0 ? "event" : "memory",
      "class-a",
      "test",
      workId
    );
    return {
      documentId,
      example: {
        ...base,
        continuity: { continuityId: workId, sequenceIndex }
      },
      annotations: annotationPair("class-a", "class-a")
    };
  }));
  const report = evaluateNarrativeNeuralAgainstIndependentHumanGold(engine, records);
  const first = report.continuityCoverage.byContinuityId["gold-large-gap-work-a"];
  const second = report.continuityCoverage.byContinuityId["gold-large-gap-work-b"];
  const previewed = Object.values(report.continuityCoverage.byContinuityId)
    .reduce((sum, group) => sum + group.missingSequenceIndexes.length, 0);
  assert.equal(report.continuityCoverage.missingSequenceIndexPreviewLimit,
    NARRATIVE_NEURAL_HUMAN_GOLD_MAX_MISSING_SEQUENCE_INDEX_PREVIEW);
  assert.equal(previewed, NARRATIVE_NEURAL_HUMAN_GOLD_MAX_MISSING_SEQUENCE_INDEX_PREVIEW);
  assert.equal(first.missingSequenceIndexes.length, NARRATIVE_NEURAL_HUMAN_GOLD_MAX_MISSING_SEQUENCE_INDEX_PREVIEW);
  assert.equal(first.missingSequenceIndexesTruncated, true);
  assert.equal(second.missingSequenceIndexes.length, 0);
  assert.equal(second.missingSequenceIndexesTruncated, true);
  assert.equal(report.continuityCoverage.groupsWithInternalGaps, 2);
  assert.equal(report.continuityCoverage.groupsWithIncompleteCoverage, 2);
});
test("rejects gold continuity that mixes sources, releases, locales or work IDs", () => {
  const engine = trainedEngine();
  const baseExample = example(
    "gold-continuity-base", "event", "class-a", "test", "gold-continuity-work"
  );
  const base = {
    documentId: "gold-continuity-chapter-0",
    example: {
      ...baseExample,
      continuity: { continuityId: "gold-continuity-work", sequenceIndex: 0 }
    },
    annotations: annotationPair("class-a", "class-a")
  };
  const mutations = [
    {
      name: "wrong work identity",
      example: {
        ...example("gold-continuity-wrong-work", "memory", "class-a", "test", "gold-continuity-work"),
        continuity: { continuityId: "another-work", sequenceIndex: 1 }
      },
      pattern: /continuityId=workId/u
    },
    {
      name: "source",
      example: {
        ...example("gold-continuity-other-source", "memory", "class-a", "test", "gold-continuity-work"),
        provenance: { ...base.example.provenance, sourceId: "other-source" },
        continuity: { continuityId: "gold-continuity-work", sequenceIndex: 1 }
      },
      pattern: /no puede combinar obras, fuentes, releases ni variantes/u
    },
    {
      name: "release",
      example: {
        ...example("gold-continuity-other-release", "memory", "class-a", "test", "gold-continuity-work"),
        provenance: { ...base.example.provenance, release: "other-release" },
        continuity: { continuityId: "gold-continuity-work", sequenceIndex: 1 }
      },
      pattern: /no puede combinar obras, fuentes, releases ni variantes/u
    },
    {
      name: "locale",
      example: {
        ...example("gold-continuity-other-locale", "memory", "class-a", "test", "gold-continuity-work"),
        language: "es",
        variant: "es-ES",
        continuity: { continuityId: "gold-continuity-work", sequenceIndex: 1 }
      },
      pattern: /no puede combinar obras, fuentes, releases ni variantes/u
    },
    {
      name: "license",
      example: {
        ...example("gold-continuity-other-license", "memory", "class-a", "test", "gold-continuity-work"),
        provenance: { ...base.example.provenance, licenseId: "other-license" },
        continuity: { continuityId: "gold-continuity-work", sequenceIndex: 1 }
      },
      pattern: /no puede combinar obras, fuentes, releases ni variantes/u
    }
  ];
  for (const mutation of mutations) {
    assert.throws(
      () => evaluateNarrativeNeuralAgainstIndependentHumanGold(engine, [
        base,
        {
          documentId: "gold-continuity-chapter-1",
          example: mutation.example,
          annotations: annotationPair("class-a", "class-a")
        }
      ]),
      mutation.pattern,
      mutation.name
    );
  }
});

test("requires a third human adjudicator and forbids inventing an unannotated label", () => {
  const engine = trainedEngine();
  const base = {
    documentId: "gold-doc-adjudication",
    example: example("gold-adjudication", "event", "class-a", "test", "gold-work-adjudication"),
    annotations: annotationPair("class-a", "class-b")
  };
  assert.throws(() => evaluateNarrativeNeuralAgainstIndependentHumanGold(engine, [{
    ...base, adjudication: {
      adjudicatorId: "reviewer-a", adjudicatorType: "human",
      decision: "class-a", rationale: "Duplicate reviewer."
    }
  }]), /tercera persona/u);
  assert.throws(() => evaluateNarrativeNeuralAgainstIndependentHumanGold(engine, [{
    ...base, adjudication: {
      adjudicatorId: "reviewer-c", adjudicatorType: "human",
      decision: "class-c", rationale: "Unsupported third label."
    }
  }]), /no presente/u);
});
