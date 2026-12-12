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
  const annotation = (annotatorId, label) => ({
    annotatorId, annotatorType: "human", independent: true,
    blindToModel: true, blindToOtherAnnotator: true, reviewedEntireExample: true,
    evidenceSpans: label === "signal-absent" ? [] : [{ startUtf16: 0, endUtf16: 1 }],
    rationale: "The reviewer examined the complete input excerpt and recorded the supporting evidence.",
    label
  });
  return [annotation("reviewer-a", a), annotation("reviewer-b", b)];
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
        adjudicatorId: "reviewer-c", adjudicatorType: "human", blindToModel: true, reviewedEntireExample: true, evidenceSpans: [{ startUtf16: 0, endUtf16: 1 }], decision: "class-a", rationale: "The source span explicitly states the event."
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
      { annotatorId: "reviewer-b", annotatorType: "human", independent: true, blindToModel: true, blindToOtherAnnotator: true, reviewedEntireExample: true, evidenceSpans: [{ startUtf16: 0, endUtf16: 1 }], rationale: "Reviewed the complete excerpt.", label: "class-a" },
      { annotatorId: "reviewer-a", annotatorType: "human", independent: true, blindToModel: true, blindToOtherAnnotator: true, reviewedEntireExample: true, evidenceSpans: [{ startUtf16: 0, endUtf16: 1 }], rationale: "Reviewed the complete excerpt.", label: "class-a" }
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
        { annotatorId: "reviewer-c", annotatorType: "human", independent: true, blindToModel: true, blindToOtherAnnotator: true, reviewedEntireExample: true, evidenceSpans: [{ startUtf16: 0, endUtf16: 1 }], rationale: "Reviewed the complete excerpt.", label: "class-a" },
        { annotatorId: "reviewer-d", annotatorType: "human", independent: true, blindToModel: true, blindToOtherAnnotator: true, reviewedEntireExample: true, evidenceSpans: [{ startUtf16: 0, endUtf16: 1 }], rationale: "Reviewed the complete excerpt.", label: "class-a" }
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
          {annotatorId:prefix+"-reviewer-a",annotatorType:"human",independent:true,blindToModel:true,blindToOtherAnnotator:true,reviewedEntireExample:true,evidenceSpans:[{startUtf16:0,endUtf16:1}],rationale:"Reviewed the complete excerpt.",label},
          {annotatorId:prefix+"-reviewer-b",annotatorType:"human",independent:true,blindToModel:true,blindToOtherAnnotator:true,reviewedEntireExample:true,evidenceSpans:[{startUtf16:0,endUtf16:1}],rationale:"Reviewed the complete excerpt.",label}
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
      adjudicatorId: "reviewer-a", adjudicatorType: "human", blindToModel: true, reviewedEntireExample: true, evidenceSpans: [{ startUtf16: 0, endUtf16: 1 }], decision: "class-a", rationale: "Duplicate reviewer."
    }
  }]), /tercera persona/u);
  assert.throws(() => evaluateNarrativeNeuralAgainstIndependentHumanGold(engine, [{
    ...base, adjudication: {
      adjudicatorId: "reviewer-c", adjudicatorType: "human", blindToModel: true, reviewedEntireExample: true, evidenceSpans: [{ startUtf16: 0, endUtf16: 1 }], decision: "class-c", rationale: "Unsupported third label."
    }
  }]), /no presente/u);
});


test("requires blinded independent annotations from both reviewers", () => {
  const engine = trainedEngine();
  const base = {
    documentId: "gold-blinding-review",
    example: example("gold-blinding-review", "event", "class-a", "test", "gold-blinding-work"),
    annotations: annotationPair("class-a", "class-a")
  };
  assert.throws(() => evaluateNarrativeNeuralAgainstIndependentHumanGold(engine, [{
    ...base,
    annotations: [
      { ...base.annotations[0], blindToModel: false },
      base.annotations[1]
    ]
  }]), /cegadas al modelo y entre sí/u);
  assert.throws(() => evaluateNarrativeNeuralAgainstIndependentHumanGold(engine, [{
    ...base,
    annotations: [
      { ...base.annotations[0], blindToOtherAnnotator: false },
      base.annotations[1]
    ]
  }]), /cegadas al modelo y entre sí/u);
  const missingDeclaration = { ...base.annotations[0] };
  delete missingDeclaration.blindToModel;
  assert.throws(() => evaluateNarrativeNeuralAgainstIndependentHumanGold(engine, [{
    ...base,
    annotations: [missingDeclaration, base.annotations[1]]
  }]), /cegadas al modelo y entre sí/u);
});

test("requires a third-party adjudicator to be blind to model output", () => {
  const engine = trainedEngine();
  const base = {
    documentId: "gold-blinding-adjudication",
    example: example("gold-blinding-adjudication", "event", "class-a", "test", "gold-blinding-adjudication-work"),
    annotations: annotationPair("class-a", "class-b"),
    adjudication: {
      adjudicatorId: "reviewer-c", adjudicatorType: "human", blindToModel: true, reviewedEntireExample: true,
      evidenceSpans: [{ startUtf16: 0, endUtf16: 1 }], decision: "class-a", rationale: "The adjudicator reviewed only the source and the two blinded labels."
    }
  };
  assert.throws(() => evaluateNarrativeNeuralAgainstIndependentHumanGold(engine, [{
    ...base,
    adjudication: { ...base.adjudication, blindToModel: false }
  }]), /ciega al modelo/u);
});


test("requires exact evidence spans and complete-scope review for signal labels", () => {
  const training = NARRATIVE_NEURAL_SEQUENCE_TASKS.flatMap(task => [
    example("signal-train-" + task + "-positive", task, "signal-present", "train", "signal-train-positive-" + task),
    example("signal-train-" + task + "-negative", task, "signal-absent", "train", "signal-train-negative-" + task)
  ]);
  const engine = NarrativeNeuralSequenceEngine.train(training, {
    tokenSize: 16, hiddenSize: 8, maxTokens: 8, epochs: 1, seed: 733
  });
  const text = "A character remembers the letter and explains the consequence.";
  const memoryEvidence = text.indexOf("remembers");
  const base = {
    documentId: "gold-evidence-document",
    example: { ...example("gold-evidence-example", "memory", "signal-present", "test", "gold-evidence-work"), text },
    annotations: [
      { annotatorId: "evidence-reviewer-a", annotatorType: "human", independent: true,
        blindToModel: true, blindToOtherAnnotator: true, reviewedEntireExample: true,
        evidenceSpans: [{ startUtf16: memoryEvidence, endUtf16: memoryEvidence + "remembers".length }], rationale: "The verb explicitly expresses remembering.", label: "signal-present" },
      { annotatorId: "evidence-reviewer-b", annotatorType: "human", independent: true,
        blindToModel: true, blindToOtherAnnotator: true, reviewedEntireExample: true,
        evidenceSpans: [{ startUtf16: memoryEvidence, endUtf16: memoryEvidence + "remembers".length }], rationale: "The verb explicitly expresses remembering.", label: "signal-present" }
    ]
  };
  assert.equal(evaluateNarrativeNeuralAgainstIndependentHumanGold(engine, [base]).acceptedRecords, 1);
  assert.throws(() => evaluateNarrativeNeuralAgainstIndependentHumanGold(engine, [{
    ...base, annotations: base.annotations.map(item => ({ ...item, evidenceSpans: [] }))
  }]), /requiere evidencia textual exacta/u);
  assert.throws(() => evaluateNarrativeNeuralAgainstIndependentHumanGold(engine, [{
    ...base, annotations: base.annotations.map(item => ({ ...item, evidenceSpans: [{ startUtf16: 0, endUtf16: text.length + 1 }] }))
  }]), /fuera del texto/u);
  assert.throws(() => evaluateNarrativeNeuralAgainstIndependentHumanGold(engine, [{
    ...base, annotations: base.annotations.map(item => ({ ...item, reviewedEntireExample: false }))
  }]), /revisó el ejemplo completo/u);
  const negative = {
    ...base,
    example: { ...base.example, id: "gold-evidence-negative", text: "A character crosses the room and opens the window.", label: "signal-absent", provenance: { ...base.example.provenance, workId: "gold-evidence-negative-work" } },
    annotations: base.annotations.map(item => ({ ...item, label: "signal-absent", evidenceSpans: [], rationale: "No positive memory signal occurs in the complete excerpt." }))
  };
  assert.equal(evaluateNarrativeNeuralAgainstIndependentHumanGold(engine, [negative]).acceptedRecords, 1);
  assert.throws(() => evaluateNarrativeNeuralAgainstIndependentHumanGold(engine, [{
    ...negative, annotations: negative.annotations.map(item => ({ ...item, evidenceSpans: [{ startUtf16: 0, endUtf16: 1 }] }))
  }]), /no puede declarar un span de evidencia positiva/u);
});
