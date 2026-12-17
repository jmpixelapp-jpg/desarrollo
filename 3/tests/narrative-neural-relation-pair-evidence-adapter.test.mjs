import test from "node:test";
import assert from "node:assert/strict";
import { NarrativeNeuralRelationPairEngine } from "../dist/narrative-neural-relation-pair-engine.js";
import { classifyNarrativeEventPairsWithNeuralRelationEngine } from "../dist/narrative-neural-relation-pair-evidence-adapter.js";

function trainingRows() {
  const rows = [];
  for (let index = 0; index < 6; index += 1) {
    const provenance = (workId) => ({
      origin: "project-original", sourceId: "adapter-fixture",
      workId, release: "1", licenseId: "project-owned-original",
      rightsVerified: true, purpose: "training", split: "train"
    });
    rows.push({
      id: "cause-" + index, task: "causal",
      sourceEventText: "La lluvia comenzó " + index + ".",
      targetEventText: "El camino se mojó " + index + ".",
      relationLabel: "cause-before", language: "es", variant: "es",
      provenance: provenance("cause-work-" + index)
    });
    rows.push({
      id: "prevent-" + index, task: "causal",
      sourceEventText: "El muro bloqueó el agua " + index + ".",
      targetEventText: "El pueblo permaneció seco " + index + ".",
      relationLabel: "prevent", language: "es", variant: "es",
      provenance: provenance("prevent-work-" + index)
    });
    rows.push({
      id: "before-" + index, task: "temporal",
      sourceEventText: "Mara salió de casa " + index + ".",
      targetEventText: "Después llegó al puerto " + index + ".",
      relationLabel: "before", language: "es", variant: "es",
      provenance: provenance("before-work-" + index)
    });
    rows.push({
      id: "after-" + index, task: "temporal",
      sourceEventText: "El puerto cerró " + index + ".",
      targetEventText: "Más tarde partió el barco " + index + ".",
      relationLabel: "after", language: "es", variant: "es",
      provenance: provenance("after-work-" + index)
    });
    rows.push({
      id: "supports-" + index, task: "coherence",
      sourceEventText: "La carta confirma la promesa " + index + ".",
      targetEventText: "Mara cumple la promesa " + index + ".",
      relationLabel: "supports", language: "es", variant: "es",
      provenance: provenance("supports-work-" + index)
    });
    rows.push({
      id: "contradicts-" + index, task: "coherence",
      sourceEventText: "La carta niega el viaje " + index + ".",
      targetEventText: "Mara recuerda el viaje " + index + ".",
      relationLabel: "contradicts", language: "es", variant: "es",
      provenance: provenance("contradicts-work-" + index)
    });
  }
  return rows;
}

function fixture() {
  const source = "La lluvia comenzó.";
  const target = "El camino se mojó.";
  const text = source + " " + target;
  const snapshot = {
    projectId: "project-1", documentId: "document-1", revision: 4,
    language: "es", text
  };
  const evidence = (start, end) => ({
    projectId: snapshot.projectId, documentId: snapshot.documentId,
    revision: snapshot.revision, start, end, excerpt: text.slice(start, end)
  });
  const event = (id, sentenceIndex, start, end) => ({
    id, sentenceIndex, evidence: evidence(start, end),
    kind: "action", status: "candidate",
    predicateSignals: [], temporalSignals: [], negationSignals: [],
    modalitySignals: [], participantReferenceSignals: [], dialogueSignals: []
  });
  const signalReport = {
    projectId: snapshot.projectId, documentId: snapshot.documentId,
    revision: snapshot.revision, language: snapshot.language,
    eventCandidates: [
      event("event-source", 0, 0, source.length),
      event("event-target", 1, source.length + 1, text.length)
    ]
  };
  return { snapshot, signalReport };
}

function engine() {
  return NarrativeNeuralRelationPairEngine.train(trainingRows(), {
    featureSize: 24, hiddenSize: 16, epochs: 4, learningRate: 0.02, seed: 20261219
  });
}

test("scores explicit directed event pairs against exact document evidence", () => {
  const { snapshot, signalReport } = fixture();
  const report = classifyNarrativeEventPairsWithNeuralRelationEngine({
    snapshot, signalReport, variant: "es", engine: engine(),
    pairs: [{ id: "pair-1", task: "causal", sourceEventId: "event-source", targetEventId: "event-target" }]
  });
  assert.equal(report.pairCount, 1);
  assert.equal(report.abstainedCount, 0);
  assert.equal(report.productionEligible, false);
  assert.equal(report.results[0].sourceEvidence.excerpt, "La lluvia comenzó.");
  assert.equal(report.results[0].targetEvidence.excerpt, "El camino se mojó.");
  assert.equal(report.results[0].status, "candidate");
});

test("abstains when the exact language variant was not represented in relation training", () => {
  const { snapshot, signalReport } = fixture();
  const report = classifyNarrativeEventPairsWithNeuralRelationEngine({
    snapshot, signalReport, variant: "es-MX", engine: engine(),
    pairs: [{ id: "pair-1", task: "causal", sourceEventId: "event-source", targetEventId: "event-target" }]
  });
  assert.equal(report.abstainedCount, 1);
  assert.equal(report.results[0].status, "insufficient-evidence");
  assert.equal(report.results[0].prediction.abstained, true);
});

test("rejects event evidence from a different document revision", () => {
  const { snapshot, signalReport } = fixture();
  const altered = {
    ...signalReport,
    eventCandidates: signalReport.eventCandidates.map(event => ({
      ...event, evidence: { ...event.evidence, revision: 3 }
    }))
  };
  assert.throws(() => classifyNarrativeEventPairsWithNeuralRelationEngine({
    snapshot, signalReport: altered, variant: "es", engine: engine(),
    pairs: [{ id: "pair-1", task: "causal", sourceEventId: "event-source", targetEventId: "event-target" }]
  }), /snapshot exacto/u);
});

test("rejects duplicate, self-referential and missing event pairs", () => {
  const { snapshot, signalReport } = fixture();
  const model = engine();
  const request = { id: "pair-1", task: "causal", sourceEventId: "event-source", targetEventId: "event-target" };
  assert.throws(() => classifyNarrativeEventPairsWithNeuralRelationEngine({
    snapshot, signalReport, variant: "es", engine: model, pairs: [request, request]
  }), /ID de solicitud de relación duplicado/u);
  assert.throws(() => classifyNarrativeEventPairsWithNeuralRelationEngine({
    snapshot, signalReport, variant: "es", engine: model,
    pairs: [{ ...request, id: "pair-2", targetEventId: "event-source" }]
  }), /dirección del par/u);
  assert.throws(() => classifyNarrativeEventPairsWithNeuralRelationEngine({
    snapshot, signalReport, variant: "es", engine: model,
    pairs: [{ ...request, id: "pair-3", targetEventId: "missing" }]
  }), /evento ausente/u);
});
