import test from "node:test";
import assert from "node:assert/strict";
import {
  evaluateNarrativeNeuralAgainstIndependentHumanGold,
  NarrativeNeuralSequenceEngine,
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
    { annotatorId: "reviewer-a", annotatorType: "human", independent: true, label: a, evidenceSpans: [{ start: 0, end: 1, quote: "A" }], evidenceStatus: "explicit" },
    { annotatorId: "reviewer-b", annotatorType: "human", independent: true, label: b, evidenceSpans: [{ start: 0, end: 1, quote: "A" }], evidenceStatus: "explicit" }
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
  assert.ok(report.limitations.some(item => item.includes("solo evalúan presencia/ausencia")));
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
      { annotatorId: "reviewer-b", annotatorType: "human", independent: true, label: "class-a", evidenceSpans: [{ start: 0, end: 1, quote: "A" }], evidenceStatus: "explicit" },
      { annotatorId: "reviewer-a", annotatorType: "human", independent: true, label: "class-a", evidenceSpans: [{ start: 0, end: 1, quote: "A" }], evidenceStatus: "explicit" }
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
        { annotatorId: "reviewer-c", annotatorType: "human", independent: true, label: "class-a", evidenceSpans: [{ start: 0, end: 1, quote: "A" }], evidenceStatus: "explicit" },
        { annotatorId: "reviewer-d", annotatorType: "human", independent: true, label: "class-a", evidenceSpans: [{ start: 0, end: 1, quote: "A" }], evidenceStatus: "explicit" }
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
          {annotatorId:prefix+"-reviewer-a",annotatorType:"human",independent:true,label,evidenceSpans:[{start:0,end:1,quote:"A"}],evidenceStatus:"explicit"},
          {annotatorId:prefix+"-reviewer-b",annotatorType:"human",independent:true,label,evidenceSpans:[{start:0,end:1,quote:"A"}],evidenceStatus:"explicit"}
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

test("requires exact source-grounded evidence spans for each independent human annotation", () => {
  const engine = trainedEngine();
  const base = {
    documentId: "gold-evidence-required",
    example: example("gold-evidence-required", "event", "class-a", "test", "gold-evidence-work"),
    annotations: annotationPair("class-a", "class-a")
  };
  const missing = base.annotations.map(({ evidenceSpans, ...annotation }) => annotation);
  assert.throws(() => evaluateNarrativeNeuralAgainstIndependentHumanGold(engine, [{
    ...base, annotations: missing
  }]), /estado y al menos una evidencia/u);
  const mismatched = base.annotations.map((annotation, index) => index === 0
    ? { ...annotation, evidenceSpans: [{ start: 0, end: 1, quote: "B" }] }
    : annotation);
  assert.throws(() => evaluateNarrativeNeuralAgainstIndependentHumanGold(engine, [{
    ...base, annotations: mismatched
  }]), /coincidir exactamente con offsets/u);
  const invalidOffsets = base.annotations.map((annotation, index) => index === 0
    ? { ...annotation, evidenceSpans: [{ start: 0, end: 9999, quote: "A" }] }
    : annotation);
  assert.throws(() => evaluateNarrativeNeuralAgainstIndependentHumanGold(engine, [{
    ...base, annotations: invalidOffsets
  }]), /coincidir exactamente con offsets/u);
});


test("excludes ambiguous and unresolved evidence even when annotators agree on the class", () => {
  const engine = trainedEngine();
  const base = {
    documentId: "gold-evidence-status",
    example: example("gold-evidence-status", "event", "class-a", "test", "gold-evidence-status-work"),
    annotations: annotationPair("class-a", "class-a")
  };
  const ambiguous = {
    ...base,
    annotations: base.annotations.map(annotation => ({ ...annotation, evidenceStatus: "ambiguous" })),
    adjudication: {
      adjudicatorId: "reviewer-c", adjudicatorType: "human",
      decision: "class-a", rationale: "Class agreement cannot resolve ambiguous source evidence."
    }
  };
  const unresolved = {
    ...base,
    documentId: "gold-evidence-unresolved",
    example: example("gold-evidence-unresolved", "event", "class-a", "test", "gold-evidence-unresolved-work"),
    annotations: base.annotations.map(annotation => ({ ...annotation, evidenceStatus: "unresolved" }))
  };
  const definite = {
    ...base,
    documentId: "gold-evidence-definite",
    example: example("gold-evidence-definite", "event", "class-a", "test", "gold-evidence-definite-work")
  };
  const report = evaluateNarrativeNeuralAgainstIndependentHumanGold(engine, [ambiguous, unresolved, definite]);
  assert.equal(report.acceptedRecords, 1);
  assert.equal(report.ambiguousEvidenceRecords, 1);
  assert.equal(report.unresolvedEvidenceRecords, 1);
  assert.equal(report.excludedRecords, 2);
  assert.equal(report.engineMetrics.examples, 1);
  assert.equal(report.agreementByTask.event.examples, 1);
});


test("counts ambiguous and unresolved records as submitted but not accepted narrative coverage", () => {
  const engine = trainedEngine();
  const base = {
    documentId: "gold-submitted-vs-accepted",
    example: example("gold-submitted-event", "event", "class-a", "test", "gold-submitted-work"),
    annotations: annotationPair("class-a", "class-a")
  };
  const ambiguous = {
    ...base,
    annotations: base.annotations.map(annotation => ({ ...annotation, evidenceStatus: "ambiguous" }))
  };
  const report = evaluateNarrativeNeuralAgainstIndependentHumanGold(engine, [
    ambiguous,
    {
      ...base,
      documentId: "gold-submitted-accepted",
      example: example("gold-accepted-memory", "memory", "class-a", "test", "gold-accepted-work"),
      annotations: annotationPair("class-a", "class-a")
    }
  ]);
  assert.equal(report.submittedRecords, 2);
  assert.equal(report.acceptedRecords, 1);
  assert.deepEqual(report.narrativeCoverage.byDocument["gold-submitted-vs-accepted"].submittedTasks, ["event"]);
  assert.deepEqual(report.narrativeCoverage.byDocument["gold-submitted-vs-accepted"].acceptedTasks, []);
  assert.deepEqual(report.narrativeCoverage.byDocument["gold-submitted-vs-accepted"].missingTasks, NARRATIVE_NEURAL_SEQUENCE_TASKS);
  assert.equal(report.narrativeCoverage.byDocument["gold-submitted-vs-accepted"].complete, false);
  assert.equal(report.narrativeCoverage.incompleteDocuments, 2);
});


test("requires third-person adjudication for implicit causal evidence even when annotators agree", () => {
  const engine = trainedEngine();
  const base = {
    documentId: "gold-implicit-causal",
    example: example("gold-implicit-causal", "causal", "class-a", "test", "gold-implicit-causal-work"),
    annotations: annotationPair("class-a", "class-a").map(annotation => ({
      ...annotation,
      evidenceStatus: "implicit"
    }))
  };
  const control = {
    documentId: "gold-explicit-causal-control",
    example: example("gold-explicit-causal-control", "causal", "class-a", "test", "gold-explicit-causal-control-work"),
    annotations: annotationPair("class-a", "class-a")
  };
  const withoutAdjudication = evaluateNarrativeNeuralAgainstIndependentHumanGold(engine, [base, control]);
  assert.equal(withoutAdjudication.acceptedRecords, 1);
  assert.equal(withoutAdjudication.unresolvedImplicitCausalRecords, 1);
  assert.equal(withoutAdjudication.excludedRecords, 1);
  assert.equal(withoutAdjudication.engineMetrics.examples, 1);
  assert.throws(() => evaluateNarrativeNeuralAgainstIndependentHumanGold(engine, [{
    ...base,
    adjudication: {
      adjudicatorId: "reviewer-a", adjudicatorType: "human",
      decision: "class-a", rationale: "Invalid same reviewer."
    }
  }, control]), /tercera persona/u);
  const adjudicated = evaluateNarrativeNeuralAgainstIndependentHumanGold(engine, [{
    ...base,
    adjudication: {
      adjudicatorId: "reviewer-c", adjudicatorType: "human",
      decision: "class-a", rationale: "The complete narrative supports this implicit causal link."
    }
  }, control]);
  assert.equal(adjudicated.acceptedRecords, 2);
  assert.equal(adjudicated.adjudicatedImplicitCausalRecords, 1);
  assert.equal(adjudicated.unresolvedImplicitCausalRecords, 0);
});


test("rejects human-gold records without verified source rights provenance", () => {
  const engine = trainedEngine();
  const base = {
    documentId: "gold-rights-check",
    example: example("gold-rights-check", "event", "class-a", "test", "gold-rights-work"),
    annotations: annotationPair("class-a", "class-a")
  };
  assert.throws(() => evaluateNarrativeNeuralAgainstIndependentHumanGold(engine, [{
    ...base,
    example: {
      ...base.example,
      provenance: { ...base.example.provenance, rightsVerified: false }
    }
  }]), /derechos verificados/u);
  assert.throws(() => evaluateNarrativeNeuralAgainstIndependentHumanGold(engine, [{
    ...base,
    example: {
      ...base.example,
      provenance: {
        ...base.example.provenance,
        origin: "external-corpus",
        rightsEvidenceUrl: "http://example.org/rights",
        jurisdiction: "BR"
      }
    }
  }]), /evidencia HTTPS y jurisdicción/u);
});
