import test from "node:test";
import assert from "node:assert/strict";
import {
  adaptCharacterMotivationReportToEditorialFindings,
  adaptEditorialFindingsForGlobalCoherence
} from "../dist/index.js";

const text = "Mara buscaba proteger el archivo. Mara dudó de su misión. Mara abandonó la búsqueda.";
const snapshot = { projectId: "p", documentId: "d", revision: 7, language: "es", sourceFormat: "txt", text };
function evidence(excerpt) {
  const start = text.indexOf(excerpt);
  assert.notEqual(start, -1);
  return { projectId: "p", documentId: "d", revision: 7, start, end: start + excerpt.length, excerpt };
}
function transition(reviewReason, extra = {}) {
  return {
    characterId: "mara", motivationId: "protect-archive",
    previousPhase: "initial", currentPhase: "changed",
    previousEvidence: evidence("Mara buscaba proteger el archivo."),
    currentEvidence: evidence("Mara dudó de su misión."),
    reviewReason, ...extra
  };
}
function report(transitionsForReview) {
  return { indexedReferences: 3, indexedCharacters: 1, indexedMotivations: 1,
    excludedAmbiguousReferences: 0, transitionsForReview, limitations: ["Fuente anotada."] };
}
function convert(transitionsForReview) {
  return adaptCharacterMotivationReportToEditorialFindings({
    auditId: "character-motivation-audit", snapshot, report: report(transitionsForReview)
  });
}

test("converts all five supported motivation transition reasons", () => {
  const reasons = [
    "motivation-challenged", "motivation-changed", "motivation-abandoned",
    "motivation-fulfilled", "phase-unclassified"
  ];
  const result = convert(reasons.map(reason => transition(reason)));
  assert.equal(result.convertedTransitionCount, 5);
  assert.equal(result.skippedTransitionCount, 0);
  assert.ok(result.findings.every(finding =>
    finding.status === "candidate" && finding.value.reviewState === "unreviewed"
  ));
});

test("maps transitions to controlled editorial categories and severity", () => {
  const result = convert([
    transition("motivation-challenged"), transition("motivation-changed"),
    transition("motivation-abandoned"), transition("motivation-fulfilled"),
    transition("phase-unclassified")
  ]);
  assert.deepEqual(result.findings.map(finding => finding.value.category), [
    "character-continuity", "character-continuity", "open-thread", "other", "missing-information"
  ]);
  assert.deepEqual(result.findings.map(finding => finding.value.severity), [
    "info", "moderate", "info", "info", "minor"
  ]);
});

test("preserves character, motivation, phases and both exact evidence fragments", () => {
  const finding = convert([transition("motivation-changed")]).findings[0];
  assert.match(finding.value.impact, /mara/u);
  assert.match(finding.value.impact, /protect-archive/u);
  assert.match(finding.value.impact, /initial/u);
  assert.match(finding.value.impact, /changed/u);
  assert.deepEqual(finding.evidence.map(value => value.excerpt), [
    "Mara buscaba proteger el archivo.", "Mara dudó de su misión."
  ]);
});

test("keeps abandonment informational rather than treating it as an unresolved plot thread", () => {
  const finding = convert([transition("motivation-abandoned")]).findings[0];
  assert.equal(finding.value.severity, "info");
  assert.match(finding.explanation, /no demuestra que el objetivo quede olvidado/u);
});

test("skips unknown and malformed transitions", () => {
  const result = convert([
    transition("unknown-reason"),
    transition("motivation-changed", { currentEvidence: null }),
    transition("motivation-changed", { characterId: "x".repeat(257) })
  ]);
  assert.equal(result.findings.length, 0);
  assert.equal(result.skippedTransitionCount, 3);
});

test("rejects previous or current evidence from a different revision", () => {
  assert.throws(() => convert([
    transition("motivation-changed", {
      previousEvidence: { ...evidence("Mara buscaba proteger el archivo."), revision: 6 }
    })
  ]), /no coincide/u);
  assert.throws(() => convert([
    transition("motivation-changed", {
      currentEvidence: { ...evidence("Mara dudó de su misión."), revision: 6 }
    })
  ]), /no coincide/u);
});

test("requires bounded audit ID and transition collection", () => {
  assert.throws(() => adaptCharacterMotivationReportToEditorialFindings({
    auditId: "", snapshot, report: report([])
  }), /auditId/u);
  assert.throws(() => adaptCharacterMotivationReportToEditorialFindings({
    auditId: "x".repeat(161), snapshot, report: report([])
  }), /auditId/u);
  assert.throws(() => adaptCharacterMotivationReportToEditorialFindings({
    auditId: "audit", snapshot, report: report(Array(10_001).fill(null))
  }), /10.000/u);
});

test("does not promote motivation candidates to global coherence observations", () => {
  const result = convert([transition("motivation-changed")]);
  const global = adaptEditorialFindingsForGlobalCoherence(snapshot,
    result.findings.map(finding => ({
      auditId: "character-motivation-audit", finding, subjectIds: ["mara"]
    }))
  );
  assert.equal(global.observations.length, 0);
  assert.equal(global.skippedFindings.length, 1);
  assert.equal(global.skippedFindings[0].reason, "not-supported");
});

test("returns frozen deterministic findings", () => {
  const first = convert([transition("motivation-fulfilled")]);
  const second = convert([transition("motivation-fulfilled")]);
  assert.deepEqual(first, second);
  assert.ok(Object.isFrozen(first));
  assert.ok(Object.isFrozen(first.findings));
  assert.ok(Object.isFrozen(first.findings[0]));
  assert.ok(Object.isFrozen(first.findings[0].evidence));
});

test("preserves source audit limitations and marks skipped input as partial", () => {
  const complete = convert([]);
  assert.equal(complete.status, "complete");
  assert.ok(complete.limitations.length >= 4);
  const partial = convert([{ reviewReason: "unknown-reason" }]);
  assert.equal(partial.status, "partial");
  assert.equal(partial.findings.length, 0);
  assert.ok(partial.limitations.length >= 4);
});
