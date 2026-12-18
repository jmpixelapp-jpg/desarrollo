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
    example("train-" + task + "-b", task, "class-b", "train", "train-work-" + task + "-b"),
    example("train-" + task + "-c", task, "class-c", "train", "train-work-" + task + "-c")
  ]);
  return NarrativeNeuralSequenceEngine.train(training, {
    tokenSize: 16, hiddenSize: 8, maxTokens: 8, epochs: 1, seed: 731
  });
}

function annotationPair(a, b) {
  return [
    { annotatorId: "reviewer-a", annotatorType: "human", independent: true, label: a, evidence: { start: 0, end: 31, quote: "A character remembers the event" } },
    { annotatorId: "reviewer-b", annotatorType: "human", independent: true, label: b, evidence: { start: 0, end: 31, quote: "A character remembers the event" } }
  ];
}

test("verifies complete source coverage only with a contiguous full-text span manifest and accepted required tasks", () => {
  const engine = trainedEngine();
  const base = example("gold-manifest-span", "event", "class-a", "test", "gold-manifest-work");
  const sourceText = base.text;
  const record = {
    documentId: "gold-manifest-doc",
    example: {
      ...base,
      continuity: { continuityId: "gold-manifest-doc", sequenceIndex: 0, sequenceOffset: 0, sequenceSpanId: "span-0" }
    },
    annotations: annotationPair("class-a", "class-a")
  };
  const manifest = {
    documentId: "gold-manifest-doc", language: "en", variant: "en-US",
    sourceId: base.provenance.sourceId, workId: base.provenance.workId,
    release: base.provenance.release, sourceText,
    spans: [{ spanId: "span-0", start: 0, end: sourceText.length, requiredTasks: ["event"] }]
  };
  const verified = evaluateNarrativeNeuralAgainstIndependentHumanGold(engine, [record], [manifest]);
  assert.equal(verified.narrativeCoverage.fullTextCoverageVerified, true);
  assert.equal(verified.narrativeCoverage.expectedSpans, 1);
  assert.equal(verified.narrativeCoverage.coveredSpans, 1);
  assert.equal(verified.narrativeCoverage.spanCoverageByDocument["gold-manifest-doc"].complete, true);

  const incompleteManifest = {
    ...manifest,
    spans: [{ ...manifest.spans[0], requiredTasks: ["event", "causal"] }]
  };
  const incomplete = evaluateNarrativeNeuralAgainstIndependentHumanGold(engine, [record], [incompleteManifest]);
  assert.equal(incomplete.narrativeCoverage.fullTextCoverageVerified, false);
  assert.deepEqual(incomplete.narrativeCoverage.spanCoverageByDocument["gold-manifest-doc"].uncoveredSpanIds, ["span-0"]);
});

test("rejects source-span manifests with gaps, overlaps or truncated source text", () => {
  const engine = trainedEngine();
  const base = example("gold-manifest-invalid", "event", "class-a", "test", "gold-manifest-invalid-work");
  const record = {
    documentId: "gold-manifest-invalid-doc",
    example: {
      ...base,
      continuity: { continuityId: "gold-manifest-invalid-doc", sequenceIndex: 0, sequenceOffset: 0, sequenceSpanId: "span-0" }
    },
    annotations: annotationPair("class-a", "class-a")
  };
  const sourceText = base.text;
  const manifest = {
    documentId: "gold-manifest-invalid-doc", language: "en", variant: "en-US",
    sourceId: base.provenance.sourceId, workId: base.provenance.workId,
    release: base.provenance.release, sourceText,
    spans: [
      { spanId: "span-0", start: 0, end: 10, requiredTasks: ["event"] },
      { spanId: "span-1", start: 11, end: sourceText.length, requiredTasks: ["event"] }
    ]
  };
  assert.throws(
    () => evaluateNarrativeNeuralAgainstIndependentHumanGold(engine, [record], [manifest]),
    /contiguos, válidos y declarar tareas requeridas/u
  );
});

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
  assert.equal(report.narrativeCoverage.completionDefinition, "all-eight-tasks-have-accepted-labels");
  assert.equal(report.narrativeCoverage.fullTextCoverageVerified, false);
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
        decision: "class-a", rationale: "The source span explicitly states the event.", evidence: { start: 0, end: 31, quote: "A character remembers the event" }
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
  }]), /material original del proyecto/u);
  assert.throws(() => evaluateNarrativeNeuralAgainstIndependentHumanGold(engine, [{
    ...base, example: {
      ...base.example,
      provenance: { ...base.example.provenance, rightsVerified: false }
    }
  }]), /derechos verificados/u);
  assert.throws(() => evaluateNarrativeNeuralAgainstIndependentHumanGold(engine, [{
    ...base, example: {
      ...base.example,
      provenance: { ...base.example.provenance, licenseId: "" }
    }
  }]), /derechos verificados/u);
  assert.throws(() => evaluateNarrativeNeuralAgainstIndependentHumanGold(engine, [{
    ...base, annotations: [
      base.annotations[0],
      { ...base.annotations[1], annotatorId: "reviewer-a" }
    ]
  }]), /personas distintas/u);
  assert.throws(() => evaluateNarrativeNeuralAgainstIndependentHumanGold(engine, [{
    ...base, annotations: [
      { ...base.annotations[0], evidence: { start: 0, end: 8, quote: "invented" } },
      base.annotations[1]
    ]
  }]), /fragmento literal y verificable/u);
  assert.throws(() => evaluateNarrativeNeuralAgainstIndependentHumanGold(engine, [{
    ...base,
    annotations: annotationPair("class-a", "class-b"),
    adjudication: {
      adjudicatorId: "reviewer-c", adjudicatorType: "human",
      decision: "class-a", rationale: "Invalid source quote.",
      evidence: { start: 0, end: 8, quote: "invented" }
    }
  }]), /fragmento literal y verificable/u);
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
      { annotatorId: "reviewer-b", annotatorType: "human", independent: true, label: "class-a", evidence: { start: 0, end: 31, quote: "A character remembers the event" } },
      { annotatorId: "reviewer-a", annotatorType: "human", independent: true, label: "class-a", evidence: { start: 0, end: 31, quote: "A character remembers the event" } }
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

test("rejects source evidence that is whitespace-only or splits a UTF-16 surrogate pair", () => {
  const engine = trainedEngine();
  const base = {
    documentId: "gold-evidence-boundaries",
    example: example("gold-evidence-boundaries", "event", "class-a", "test", "gold-evidence-work"),
    annotations: annotationPair("class-a", "class-a")
  };
  assert.throws(() => evaluateNarrativeNeuralAgainstIndependentHumanGold(engine, [{
    ...base,
    annotations: [
      { ...base.annotations[0], evidence: { start: 1, end: 2, quote: " " } },
      base.annotations[1]
    ]
  }]), /fragmento literal y verificable/u);
  const emojiText = "😀" + base.example.text;
  assert.throws(() => evaluateNarrativeNeuralAgainstIndependentHumanGold(engine, [{
    ...base,
    example: { ...base.example, text: emojiText },
    annotations: [
      { ...base.annotations[0], evidence: { start: 1, end: 2, quote: emojiText.slice(1, 2) } },
      { ...base.annotations[1], evidence: { start: 2, end: 33, quote: emojiText.slice(2, 33) } }
    ]
  }]), /fragmento literal y verificable/u);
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
        { annotatorId: "reviewer-c", annotatorType: "human", independent: true, label: "class-a", evidence: { start: 0, end: 31, quote: "A character remembers the event" } },
        { annotatorId: "reviewer-d", annotatorType: "human", independent: true, label: "class-a", evidence: { start: 0, end: 31, quote: "A character remembers the event" } }
      ]
    }
  ];
  assert.throws(
    () => evaluateNarrativeNeuralAgainstIndependentHumanGold(engine, records),
    /mismo par de anotadores/u
  );
});

test("does not collide reviewer-pair identities when annotator IDs contain the old delimiter", () => {
  const engine = trainedEngine();
  const records = [
    {
      documentId: "gold-reviewer-collision-a",
      example: example("gold-reviewer-collision-a", "memory", "class-a", "test", "gold-reviewer-collision-work-a"),
      annotations: [
        { annotatorId: "a\\u0000b", annotatorType: "human", independent: true, label: "class-a", evidence: { start: 0, end: 31, quote: "A character remembers the event" } },
        { annotatorId: "c", annotatorType: "human", independent: true, label: "class-a", evidence: { start: 0, end: 31, quote: "A character remembers the event" } }
      ]
    },
    {
      documentId: "gold-reviewer-collision-b",
      example: example("gold-reviewer-collision-b", "memory", "class-a", "test", "gold-reviewer-collision-work-b"),
      annotations: [
        { annotatorId: "a", annotatorType: "human", independent: true, label: "class-a", evidence: { start: 0, end: 31, quote: "A character remembers the event" } },
        { annotatorId: "b\\u0000c", annotatorType: "human", independent: true, label: "class-a", evidence: { start: 0, end: 31, quote: "A character remembers the event" } }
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
          {annotatorId:prefix+"-reviewer-a",annotatorType:"human",independent:true,label,evidence: { start: 0, end: 31, quote: "A character remembers the event" }},
          {annotatorId:prefix+"-reviewer-b",annotatorType:"human",independent:true,label,evidence: { start: 0, end: 31, quote: "A character remembers the event" }}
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

test("requires a third human adjudicator and permits correction to another trained class", () => {
  const engine = trainedEngine();
  const base = {
    documentId: "gold-doc-adjudication",
    example: example("gold-adjudication", "event", "class-a", "test", "gold-work-adjudication"),
    annotations: annotationPair("class-a", "class-b")
  };
  assert.throws(() => evaluateNarrativeNeuralAgainstIndependentHumanGold(engine, [{
    ...base, adjudication: {
      adjudicatorId: "reviewer-a", adjudicatorType: "human",
      decision: "class-a", rationale: "Duplicate reviewer.", evidence: { start: 0, end: 31, quote: "A character remembers the event" }
    }
  }]), /tercera persona/u);
  assert.throws(() => evaluateNarrativeNeuralAgainstIndependentHumanGold(engine, [{
    ...base, adjudication: {
      adjudicatorId: "reviewer-c", adjudicatorType: "human",
      decision: "class-d", rationale: "This class is outside the trained task ontology.", evidence: { start: 0, end: 31, quote: "A character remembers the event" }
    }
  }]), /clase no presente/u);
  const report = evaluateNarrativeNeuralAgainstIndependentHumanGold(engine, [{
    ...base, adjudication: {
      adjudicatorId: "reviewer-c", adjudicatorType: "human",
      decision: "class-c", rationale: "The source evidence supports a third ontology class missed by both initial reviewers.", evidence: { start: 0, end: 31, quote: "A character remembers the event" }
    }
  }]);
  assert.equal(report.acceptedRecords, 1);
  assert.equal(report.adjudicatedDisagreements, 1);
  assert.equal(report.unresolvedDisagreements, 0);
  assert.equal(report.engineMetrics.examples, 1);
});
