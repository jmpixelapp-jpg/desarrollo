import test from "node:test";
import assert from "node:assert/strict";
import {
  evaluateNarrativeNeuralRelationsAgainstIndependentHumanGold,
  NarrativeNeuralRelationPairEngine
} from "../dist/index.js";

function pair(id, task, label, split, workId) {
  const purpose = split === "train" ? "training" : "evaluation";
  return {
    id, task,
    sourceEventText: "La lluvia comenzó sobre el camino.",
    targetEventText: "El camino se mojó por la lluvia.",
    relationLabel: label, language: "es", variant: "es",
    provenance: {
      origin: "project-original", sourceId: "project-authored-gold-fixture",
      workId, release: "1", licenseId: "project-owned-original",
      rightsVerified: true, purpose, split
    }
  };
}
function trainingRows() {
  const rows = [];
  for (let index = 0; index < 8; index += 1) {
    rows.push(pair("train-cause-" + index, "causal", "cause-before", "train", "train-cause-" + index));
    rows.push(pair("train-prevent-" + index, "causal", "prevent", "train", "train-prevent-" + index));
    rows.push(pair("train-before-" + index, "temporal", "before", "train", "train-before-" + index));
    rows.push(pair("train-after-" + index, "temporal", "after", "train", "train-after-" + index));
    rows.push(pair("train-support-" + index, "coherence", "supports", "train", "train-support-" + index));
    rows.push(pair("train-contradict-" + index, "coherence", "contradicts", "train", "train-contradict-" + index));
  }
  return rows;
}
function engine() {
  return NarrativeNeuralRelationPairEngine.train(trainingRows(), {
    featureSize: 24, hiddenSize: 16, epochs: 2, seed: 991
  });
}
function annotations(a, b) {
  return [
    { annotatorId: "reviewer-a", annotatorType: "human", independent: true, label: a },
    { annotatorId: "reviewer-b", annotatorType: "human", independent: true, label: b }
  ];
}
test("evaluates relation predictions against two independent human annotations", () => {
  const model = engine();
  const records = [{
    documentId: "gold-document-1",
    pair: pair("gold-causal-1", "causal", "cause-before", "test", "gold-work-1"),
    annotations: annotations("cause-before", "cause-before")
  }];
  const report = evaluateNarrativeNeuralRelationsAgainstIndependentHumanGold(model, records);
  assert.equal(report.goldEvaluation, true);
  assert.equal(report.productionEligible, false);
  assert.equal(report.submittedRecords, 1);
  assert.equal(report.acceptedRecords, 1);
  assert.equal(report.engineMetrics.causal.examples, 1);
  assert.equal(report.agreementByTask.causal.observedAgreement, 1);
  assert.equal(report.agreementByTaskLanguageVariant["causal/es/es"].examples, 1);
});
test("excludes unresolved disagreements and requires a third-person adjudication", () => {
  const model = engine();
  const records = [
    {
      documentId: "gold-consensus",
      pair: pair("gold-consensus", "causal", "cause-before", "test", "gold-work-consensus"),
      annotations: annotations("cause-before", "cause-before")
    },
    {
      documentId: "gold-adjudicated",
      pair: pair("gold-adjudicated", "causal", "cause-before", "test", "gold-work-adjudicated"),
      annotations: annotations("cause-before", "prevent"),
      adjudication: {
        adjudicatorId: "reviewer-c", adjudicatorType: "human",
        decision: "cause-before", rationale: "The source explicitly causes the target."
      }
    },
    {
      documentId: "gold-unresolved",
      pair: pair("gold-unresolved", "causal", "cause-before", "test", "gold-work-unresolved"),
      annotations: annotations("cause-before", "prevent")
    }
  ];
  const report = evaluateNarrativeNeuralRelationsAgainstIndependentHumanGold(model, records);
  assert.equal(report.acceptedRecords, 2);
  assert.equal(report.adjudicatedDisagreements, 1);
  assert.equal(report.unresolvedDisagreements, 1);
  assert.equal(report.excludedRecords, 1);
  assert.equal(report.engineMetrics.causal.examples, 2);
  assert.equal(report.agreementByTask.causal.examples, 3);
});
test("rejects non-original, synthetic, duplicate and training-leaked gold records", () => {
  const model = engine();
  const base = {
    documentId: "gold-doc",
    pair: pair("gold-pair", "causal", "cause-before", "test", "gold-work"),
    annotations: annotations("cause-before", "cause-before")
  };
  assert.throws(() => evaluateNarrativeNeuralRelationsAgainstIndependentHumanGold(model, [{
    ...base, pair: { ...base.pair, provenance: { ...base.pair.provenance, origin: "synthetic-test" } }
  }]), /originales del proyecto/u);
  assert.throws(() => evaluateNarrativeNeuralRelationsAgainstIndependentHumanGold(model, [base, base]), /duplicado/u);
  assert.throws(() => evaluateNarrativeNeuralRelationsAgainstIndependentHumanGold(model, [{
    ...base, pair: pair("gold-leak", "causal", "cause-before", "train", "train-cause-0")
  }]), /test\/evaluation/u);
  assert.throws(() => evaluateNarrativeNeuralRelationsAgainstIndependentHumanGold(model, [{
    ...base,
    annotations: [
      base.annotations[0],
      { ...base.annotations[1], annotatorId: "reviewer-a" }
    ]
  }]), /personas distintas/u);
});
test("does not combine distinct work identities under one gold document id", () => {
  const model = engine();
  const first = {
    documentId: "same-document",
    pair: pair("gold-first", "causal", "cause-before", "test", "gold-work-first"),
    annotations: annotations("cause-before", "cause-before")
  };
  const second = {
    documentId: "same-document",
    pair: pair("gold-second", "causal", "cause-before", "test", "gold-work-second"),
    annotations: annotations("cause-before", "cause-before")
  };
  assert.throws(() => evaluateNarrativeNeuralRelationsAgainstIndependentHumanGold(model, [first, second]),
    /no puede combinar obras/u);
});
