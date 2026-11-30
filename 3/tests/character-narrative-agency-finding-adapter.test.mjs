import test from "node:test";
import assert from "node:assert/strict";
import {
  adaptCharacterNarrativeAgencyReportToEditorialFindings,
  auditCharacterNarrativeAgency
} from "../dist/index.js";

const text = "Mara dudó ante la puerta. Mara observó el pasillo. Mara esperó junto al muro.";
const snapshot = { projectId: "p", documentId: "d", revision: 3, language: "es", sourceFormat: "txt", text };
function evidence(excerpt) {
  const start = text.indexOf(excerpt);
  assert.notEqual(start, -1);
  return { projectId: "p", documentId: "d", revision: 3, start, end: start + excerpt.length, excerpt };
}
const signal = {
  reason: "expected-character-agency-not-observed",
  characterId: "mara",
  characterRole: "protagonist",
  timelineId: "main",
  eventIds: ["event-1"],
  evidence: [evidence("Mara dudó ante la puerta.")]
};
function adapt(signals) {
  return adaptCharacterNarrativeAgencyReportToEditorialFindings({
    auditId: "agency-audit", snapshot, report: { signals, limitations: ["Fuente de agencia anotada previamente."] }
  });
}
function event(id, excerpt, order, kind, overrides = {}) {
  return {
    eventId: id, characterId: "mara", characterRole: "protagonist",
    timelineId: "main", chronologyOrder: order, eventKind: kind,
    agencyLink: "no-explicit-impact", agencyExpectation: "unknown",
    status: "supported", relatedEntityIds: [], evidence: evidence(excerpt), ...overrides
  };
}

test("converts expected-agency absence to an informational plot candidate", () => {
  const result = adapt([signal]);
  const finding = result.findings[0];
  assert.equal(result.convertedSignalCount, 1);
  assert.equal(finding.status, "candidate");
  assert.equal(finding.value.reviewState, "unreviewed");
  assert.equal(finding.value.domain, "plot");
  assert.equal(finding.value.category, "plot-coherence");
  assert.equal(finding.value.severity, "info");
  assert.equal(finding.evidence.length, 1);
});

test("converts repeated actions without explicit impact while retaining all evidence", () => {
  const result = adapt([{
    ...signal,
    reason: "character-actions-without-explicit-narrative-impact",
    eventIds: ["event-1", "event-2", "event-3"],
    evidence: [
      evidence("Mara dudó ante la puerta."),
      evidence("Mara observó el pasillo."),
      evidence("Mara esperó junto al muro.")
    ]
  }]);
  assert.equal(result.findings[0].evidence.length, 3);
  assert.equal(result.findings[0].value.category, "plot-coherence");
});

test("maps consequence before prior action to causality without asserting causal truth", () => {
  const finding = adapt([{
    ...signal,
    reason: "character-consequence-without-prior-action"
  }]).findings[0];
  assert.equal(finding.value.category, "causality");
  assert.equal(finding.value.severity, "info");
  assert.match(finding.limitations.join(" "), /causalidad indirecta/u);
});

test("converts protagonist or antagonist with no annotated decision as a candidate", () => {
  const finding = adapt([{
    ...signal,
    reason: "character-role-has-no-decision-or-initiative",
    characterRole: "antagonist",
    eventIds: ["event-1", "event-2", "event-3"],
    evidence: [
      evidence("Mara dudó ante la puerta."),
      evidence("Mara observó el pasillo."),
      evidence("Mara esperó junto al muro.")
    ]
  }]).findings[0];
  assert.equal(finding.status, "candidate");
  assert.equal(finding.value.severity, "info");
  assert.match(finding.value.impact, /antagonist/u);
});

test("preserves character, timeline, role and sorted event identifiers", () => {
  const finding = adapt([{
    ...signal,
    eventIds: ["event-z", "event-a"],
    evidence: [evidence("Mara dudó ante la puerta."), evidence("Mara observó el pasillo.")]
  }]).findings[0];
  assert.match(finding.value.impact, /Personaje: mara/u);
  assert.match(finding.value.impact, /Línea temporal: main/u);
  assert.match(finding.value.impact, /event-a, event-z/u);
});

test("skips unknown reasons, empty evidence, and mismatched event/evidence counts", () => {
  const result = adapt([
    { ...signal, reason: "unrecognized-reason" },
    { ...signal, evidence: [] },
    { ...signal, eventIds: ["event-1", "event-2"] }
  ]);
  assert.equal(result.findings.length, 0);
  assert.equal(result.skippedSignalCount, 3);
});

test("rejects evidence from a different project, document or revision via snapshot validation", () => {
  assert.throws(() => adapt([{
    ...signal,
    evidence: [{ ...evidence("Mara dudó ante la puerta."), revision: 2 }]
  }]), /snapshot/u);
});

test("validates audit ID and report shape", () => {
  assert.throws(() => adaptCharacterNarrativeAgencyReportToEditorialFindings({
    auditId: " ", snapshot, report: { signals: [] }
  }), /auditId/u);
  assert.throws(() => adaptCharacterNarrativeAgencyReportToEditorialFindings({
    auditId: "x", snapshot, report: {}
  }), /report.signals/u);
});

test("enforces the 10,000 signal budget", () => {
  assert.throws(() => adaptCharacterNarrativeAgencyReportToEditorialFindings({
    auditId: "x", snapshot, report: { signals: Array(10_001).fill(null) }
  }), /10.000/u);
});

test("is deterministic, immutable and does not modify the manuscript", () => {
  const before = snapshot.text;
  const first = adapt([signal]);
  assert.deepEqual(first, adapt([signal]));
  assert.ok(Object.isFrozen(first));
  assert.ok(Object.isFrozen(first.findings));
  assert.ok(Object.isFrozen(first.findings[0]));
  assert.equal(snapshot.text, before);
});

test("source agency audit emits adapter-ready evidence-backed signals", () => {
  const report = auditCharacterNarrativeAgency({
    requestId: "source",
    snapshot,
    coverage: "complete-document",
    events: [
      event("e1", "Mara dudó ante la puerta.", 1, "reaction", { agencyExpectation: "expected-agency" }),
      event("e2", "Mara observó el pasillo.", 2, "reaction"),
      event("e3", "Mara esperó junto al muro.", 3, "reaction")
    ]
  });
  const result = adapt(report.signals);
  assert.ok(result.findings.length >= 1);
  assert.equal(result.convertedSignalCount, result.findings.length);
});

test("preserves source audit limitations and marks skipped input as partial", () => {
  const complete = adapt([]);
  assert.equal(complete.status, "complete");
  assert.ok(complete.limitations.length >= 4);
  const partial = adapt([{ reason: "unknown-reason" }]);
  assert.equal(partial.status, "partial");
  assert.equal(partial.findings.length, 0);
  assert.ok(partial.limitations.length >= 4);
});
