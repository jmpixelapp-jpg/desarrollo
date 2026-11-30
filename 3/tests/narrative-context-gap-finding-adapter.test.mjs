import test from "node:test";
import assert from "node:assert/strict";
import {
  adaptNarrativeContextGapReportToEditorialFindings,
  auditNarrativeContextGaps
} from "../dist/index.js";

const text = "El desconocido abrió la caja. Nadie sabía quién era el viajero. Al final reveló su identidad.";
const snapshot = { projectId: "p", documentId: "d", revision: 3, language: "es", sourceFormat: "txt", text };
function evidence(excerpt) {
  const start = text.indexOf(excerpt);
  assert.notEqual(start, -1);
  return { projectId: "p", documentId: "d", revision: 3, start, end: start + excerpt.length, excerpt };
}
function signal(reason, overrides = {}) {
  return {
    reason, dependencyId: "dep-1", sceneId: "scene-1",
    requiredInformationId: "traveler-identity", requirementKind: "identity",
    dependentEvidence: evidence("El desconocido abrió la caja."),
    ...(reason === "context-introduced-after-dependent-passage"
      ? { prerequisiteEvidence: evidence("Al final reveló su identidad.") } : {}),
    ...overrides
  };
}
function adapt(signals) {
  return adaptNarrativeContextGapReportToEditorialFindings({
    auditId: "context-audit", snapshot, report: { signals }
  });
}

test("converts missing context into an unreviewed omission candidate", () => {
  const result = adapt([signal("required-context-marked-missing")]);
  assert.equal(result.convertedSignalCount, 1);
  assert.equal(result.findings[0].status, "candidate");
  assert.equal(result.findings[0].value.reviewState, "unreviewed");
  assert.equal(result.findings[0].value.domain, "omission");
  assert.equal(result.findings[0].value.category, "missing-information");
  assert.equal(result.findings[0].evidence.length, 1);
});

test("preserves both dependent and later prerequisite evidence", () => {
  const result = adapt([signal("context-introduced-after-dependent-passage")]);
  assert.equal(result.findings[0].evidence.length, 2);
  assert.equal(result.findings[0].evidence[1].excerpt, "Al final reveló su identidad.");
});

test("reports intentionally withheld information without calling it a confirmed defect", () => {
  const result = adapt([signal("context-intentionally-withheld")]);
  assert.equal(result.findings[0].value.severity, "info");
  assert.equal(result.findings[0].status, "candidate");
  assert.match(result.findings[0].explanation, /retenida intencionalmente/u);
});

test("preserves source identifiers and scene context", () => {
  const result = adapt([signal("required-context-marked-missing")]);
  assert.match(result.findings[0].value.impact, /scene-1/u);
  assert.match(result.findings[0].value.impact, /traveler-identity/u);
  assert.match(result.findings[0].id, /context-audit:context-gap:0/u);
});

test("skips unknown or malformed signal shapes without fabricating evidence", () => {
  const result = adapt([
    { ...signal("required-context-marked-missing"), reason: "unrecognized" },
    { reason: "required-context-marked-missing", dependencyId: "broken" }
  ]);
  assert.equal(result.findings.length, 0);
  assert.equal(result.skippedSignalCount, 2);
});

test("rejects evidence that does not match the exact snapshot", () => {
  assert.throws(() => adapt([signal("required-context-marked-missing", {
    dependentEvidence: { ...evidence("El desconocido abrió la caja."), revision: 4 }
  })]), /snapshot/u);
});

test("requires later evidence for a late-context signal", () => {
  assert.equal(adapt([{
    ...signal("context-introduced-after-dependent-passage"),
    prerequisiteEvidence: undefined
  }]).skippedSignalCount, 1);
});

test("rejects invalid audit identifiers and malformed reports", () => {
  assert.throws(() => adaptNarrativeContextGapReportToEditorialFindings({
    auditId: " ", snapshot, report: { signals: [] }
  }), /auditId/u);
  assert.throws(() => adaptNarrativeContextGapReportToEditorialFindings({
    auditId: "x", snapshot, report: {}
  }), /report.signals/u);
});

test("enforces the signal budget", () => {
  assert.throws(() => adaptNarrativeContextGapReportToEditorialFindings({
    auditId: "x", snapshot, report: { signals: Array(10_001).fill(null) }
  }), /10.000/u);
});

test("converts deterministically, freezes output and leaves manuscript unchanged", () => {
  const before = snapshot.text;
  const signals = [signal("required-context-marked-missing")];
  const first = adapt(signals);
  assert.deepEqual(first, adapt(signals));
  assert.ok(Object.isFrozen(first));
  assert.ok(Object.isFrozen(first.findings));
  assert.ok(Object.isFrozen(first.findings[0]));
  assert.equal(snapshot.text, before);
});

test("source audit distinguishes missing, withheld, unknown and ambiguous context", () => {
  const result = auditNarrativeContextGaps({
    requestId: "source",
    snapshot,
    dependencies: [
      { dependencyId: "m", sceneId: "s", requiredInformationId: "a", requirementKind: "identity", state: "missing", status: "supported", dependentEvidence: evidence("El desconocido abrió la caja.") },
      { dependencyId: "w", sceneId: "s", requiredInformationId: "b", requirementKind: "identity", state: "intentionally-withheld", status: "supported", dependentEvidence: evidence("Nadie sabía quién era el viajero.") },
      { dependencyId: "u", sceneId: "s", requiredInformationId: "c", requirementKind: "identity", state: "unknown", status: "supported", dependentEvidence: evidence("Al final reveló su identidad.") },
      { dependencyId: "a", sceneId: "s", requiredInformationId: "d", requirementKind: "identity", state: "missing", status: "ambiguous", dependentEvidence: evidence("El desconocido abrió la caja.") }
    ]
  });
  assert.equal(result.missingContextCount, 1);
  assert.equal(result.intentionallyWithheldCount, 1);
  assert.equal(result.unknownContextCount, 1);
  assert.equal(result.excludedAmbiguousDependencies, 1);
  assert.equal(result.signals.length, 2);
});
