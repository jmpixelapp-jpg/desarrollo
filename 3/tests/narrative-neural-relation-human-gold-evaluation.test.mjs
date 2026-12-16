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
    sourceEventText: label === "no-relation" ? "Mara compró una lámpara." : "La lluvia comenzó sobre el camino.",
    targetEventText: label === "no-relation" ? "El barco cruzó el océano." : "El camino se mojó por la lluvia.",
    relationLabel: label, language: "es", variant: "es",
    provenance: {
      origin: "project-original", sourceId: "project-authored-gold-fixture",
      workId, release: "1", licenseId: "project-created-internal",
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
    rows.push(pair("train-none-causal-" + index, "causal", "no-relation", "train", "train-none-causal-" + index));
    rows.push(pair("train-none-temporal-" + index, "temporal", "no-relation", "train", "train-none-temporal-" + index));
    rows.push(pair("train-none-coherence-" + index, "coherence", "no-relation", "train", "train-none-coherence-" + index));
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
  },{
    documentId: "gold-document-2",
    pair: pair("gold-causal-2", "causal", "cause-before", "test", "gold-work-2"),
    annotations: annotations("cause-before", "cause-before")
  },{
    documentId: "gold-document-3",
    pair: pair("gold-none-1", "causal", "no-relation", "test", "gold-work-3"),
    annotations: annotations("no-relation", "no-relation")
  },{
    documentId: "gold-document-4",
    pair: pair("gold-none-2", "causal", "no-relation", "test", "gold-work-4"),
    annotations: annotations("no-relation", "no-relation")
  }];
  const report = evaluateNarrativeNeuralRelationsAgainstIndependentHumanGold(model, records);
  assert.equal(report.goldEvaluation, true);
  assert.equal(report.productionEligible, false);
  assert.equal(report.submittedRecords, 4);
  assert.equal(report.acceptedRecords, 4);
  assert.equal(report.engineMetrics.causal.examples, 4);
  assert.equal(report.noRelationSupportByTaskLanguageVariant["causal/es/es"], 2);
  assert.equal(report.agreementByTask.causal.observedAgreement, 1);
  assert.equal(report.agreementByTaskLanguageVariant["causal/es/es"].examples, 4);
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
    },
    {
      documentId: "gold-none",
      pair: pair("gold-none", "causal", "no-relation", "test", "gold-work-none"),
      annotations: annotations("no-relation", "no-relation")
    },
    {
      documentId: "gold-none-2",
      pair: pair("gold-none-2", "causal", "no-relation", "test", "gold-work-none-2"),
      annotations: annotations("no-relation", "no-relation")
    }
  ];
  const report = evaluateNarrativeNeuralRelationsAgainstIndependentHumanGold(model, records);
  assert.equal(report.acceptedRecords, 4);
  assert.equal(report.adjudicatedDisagreements, 1);
  assert.equal(report.unresolvedDisagreements, 1);
  assert.equal(report.excludedRecords, 1);
  assert.equal(report.engineMetrics.causal.examples, 4);
  assert.equal(report.agreementByTask.causal.examples, 5);
  assert.equal(report.noRelationSupportByTaskLanguageVariant["causal/es/es"], 2);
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

test("rejects a gold set without explicit no-relation negatives",()=>{
  const model=engine();
  const record={
    documentId:"positive-only",
    pair:pair("positive-only","causal","cause-before","test","positive-only-work"),
    annotations:annotations("cause-before","cause-before")
  };
  assert.throws(()=>evaluateNarrativeNeuralRelationsAgainstIndependentHumanGold(model,[record]),
    /pares positivos y no-relation/u);
});


test("rejects labels missing from the exact trained locale even when present in the task head", () => {
  const spanishRows = trainingRows();
  const mexicanRows = spanishRows
    .filter(row => row.task === "causal" && row.relationLabel !== "no-relation")
    .map((row, index) => ({
      ...row,
      id: "mx-train-" + index,
      variant: "es-MX",
      provenance: { ...row.provenance, workId: "mx-train-work-" + index }
    }));
  const model = NarrativeNeuralRelationPairEngine.train([...spanishRows, ...mexicanRows], {
    featureSize: 24, hiddenSize: 16, epochs: 2, seed: 992
  });
  const positive = pair("mx-gold-positive", "causal", "cause-before", "test", "mx-gold-work-positive");
  const negative = pair("mx-gold-negative", "causal", "no-relation", "test", "mx-gold-work-negative");
  const records = [
    {
      documentId: "mx-gold-positive-document",
      pair: { ...positive, variant: "es-MX" },
      annotations: annotations("cause-before", "cause-before")
    },
    {
      documentId: "mx-gold-negative-document",
      pair: { ...negative, variant: "es-MX" },
      annotations: annotations("no-relation", "no-relation")
    }
  ];
  assert.throws(
    () => evaluateNarrativeNeuralRelationsAgainstIndependentHumanGold(model, records),
    /variante exacta/u
  );
});


test("allows a third-class decision by an independent human adjudicator", () => {
  const model = engine();
  const records = [
    {
      documentId: "third-class-positive",
      pair: pair("third-class-positive", "causal", "cause-before", "test", "third-class-work-positive"),
      annotations: annotations("cause-before", "cause-before")
    },
    {
      documentId: "third-class-positive-2",
      pair: pair("third-class-positive-2", "causal", "cause-before", "test", "third-class-work-positive-2"),
      annotations: annotations("cause-before", "cause-before")
    },
    {
      documentId: "third-class-adjudicated",
      pair: pair("third-class-adjudicated", "causal", "cause-before", "test", "third-class-work-adjudicated"),
      annotations: annotations("cause-before", "prevent"),
      adjudication: {
        adjudicatorId: "reviewer-c",
        adjudicatorType: "human",
        decision: "no-relation",
        rationale: "The two events are independent; neither causes nor prevents the other."
      }
    },
    {
      documentId: "third-class-negative",
      pair: pair("third-class-negative", "causal", "no-relation", "test", "third-class-work-negative"),
      annotations: annotations("no-relation", "no-relation")
    }
  ];
  const report = evaluateNarrativeNeuralRelationsAgainstIndependentHumanGold(model, records);
  assert.equal(report.acceptedRecords, 4);
  assert.equal(report.adjudicatedDisagreements, 1);
  assert.equal(report.noRelationSupportByTaskLanguageVariant["causal/es/es"], 2);
  assert.equal(report.engineMetrics.causal.examples, 4);
});


test("rejects human gold with an unknown or non-project-created license", () => {
  const model = engine();
  const record = {
    documentId: "unknown-license",
    pair: {
      ...pair("unknown-license", "causal", "cause-before", "test", "unknown-license-work"),
      provenance: {
        ...pair("unknown-license-provenance", "causal", "cause-before", "test", "unknown-license-work").provenance,
        licenseId: "unknown"
      }
    },
    annotations: annotations("cause-before", "cause-before")
  };
  assert.throws(
    () => evaluateNarrativeNeuralRelationsAgainstIndependentHumanGold(model, [record]),
    /project-created-internal/u
  );
});
