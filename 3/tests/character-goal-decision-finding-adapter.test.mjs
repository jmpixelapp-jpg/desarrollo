import test from "node:test";
import assert from "node:assert/strict";
import {
  adaptCharacterGoalDecisionReportToEditorialFindings,
  auditCharacterGoalsDecisionsAndConsequences
} from "../dist/index.js";

const text = "Mara buscó la llave. Mara rechazó la llave. La puerta quedó cerrada. Mara encontró el mapa.";
const snapshot = { projectId: "p", documentId: "d", revision: 4, language: "es", sourceFormat: "txt", text };
function evidence(excerpt) {
  const start = text.indexOf(excerpt);
  assert.notEqual(start, -1);
  return { projectId: "p", documentId: "d", revision: 4, start, end: start + excerpt.length, excerpt };
}
function signal(reason, itemId = "item-1", excerpt = "Mara buscó la llave.") {
  return {
    reason, characterId: "mara", timelineId: "main",
    itemIds: [itemId], evidence: [evidence(excerpt)]
  };
}
function adapt(signals) {
  return adaptCharacterGoalDecisionReportToEditorialFindings({
    auditId: "goal-audit", snapshot, report: { signals, limitations: ["Fuente de objetivos anotada previamente."] }
  });
}

test("converts all eleven goal, decision and consequence signals as candidates", () => {
  const reasons = [
    "decision-conflicts-with-stated-goal",
    "decision-abandons-stated-goal",
    "decision-without-expected-consequence",
    "consequence-without-linked-decision",
    "consequence-linked-to-another-character",
    "goal-fulfilled-without-linked-outcome",
    "expected-goal-outcome-not-observed",
    "decision-consequence-order-inconsistent",
    "decision-consequence-chronology-unordered",
    "goal-link-unresolved",
    "goal-outcome-chronology-unordered"
  ];
  const result = adapt(reasons.map((reason, index) => signal(reason, "item-" + index)));
  assert.equal(result.convertedSignalCount, 11);
  assert.ok(result.findings.every(x => x.status === "candidate"));
  assert.ok(result.findings.every(x => x.value.reviewState === "unreviewed"));
  assert.ok(result.findings.every(x => x.value.severity === "info"));
});

test("maps conflicts and abandoned goals without declaring authorial inconsistency", () => {
  const conflict = adapt([signal("decision-conflicts-with-stated-goal")]).findings[0];
  const abandonment = adapt([signal("decision-abandons-stated-goal")]).findings[0];
  assert.equal(conflict.value.domain, "continuity");
  assert.equal(conflict.value.category, "character-continuity");
  assert.equal(abandonment.value.domain, "plot");
  assert.equal(abandonment.value.category, "open-thread");
  assert.match(conflict.limitations.join(" "), /cambio interno/u);
});

test("maps expected missing consequences and orphan consequences to causality", () => {
  const result = adapt([
    signal("decision-without-expected-consequence"),
    signal("consequence-without-linked-decision")
  ]);
  assert.ok(result.findings.every(x => x.value.category === "causality"));
});

test("maps cross-character links to character continuity", () => {
  const finding = adapt([signal("consequence-linked-to-another-character")]).findings[0];
  assert.equal(finding.value.domain, "continuity");
  assert.equal(finding.value.category, "character-continuity");
});

test("maps unresolved links to missing information and order issues to temporal continuity", () => {
  const unresolved = adapt([signal("goal-link-unresolved")]).findings[0];
  const order = adapt([signal("decision-consequence-order-inconsistent")]).findings[0];
  assert.equal(unresolved.value.category, "missing-information");
  assert.equal(order.value.category, "temporal-continuity");
});

test("preserves character, timeline and sorted related item identifiers", () => {
  const finding = adapt([{
    ...signal("goal-link-unresolved", "ignored"),
    itemIds: ["z-decision", "a-goal"],
    evidence: [evidence("Mara buscó la llave."), evidence("Mara rechazó la llave.")]
  }]).findings[0];
  assert.match(finding.value.impact, /Personaje: mara/u);
  assert.match(finding.value.impact, /Línea temporal: main/u);
  assert.match(finding.value.impact, /a-goal, z-decision/u);
  assert.equal(finding.evidence.length, 2);
});

test("skips unknown, incomplete and mismatched signals", () => {
  const result = adapt([
    signal("not-a-reason"),
    { ...signal("goal-link-unresolved"), evidence: [] },
    { ...signal("goal-link-unresolved"), itemIds: ["a", "b"] }
  ]);
  assert.equal(result.findings.length, 0);
  assert.equal(result.skippedSignalCount, 3);
});

test("rejects evidence from another revision through snapshot validation", () => {
  assert.throws(() => adapt([{
    ...signal("goal-link-unresolved"),
    evidence: [{ ...evidence("Mara buscó la llave."), revision: 3 }]
  }]), /snapshot/u);
});

test("validates audit identifier, report shape and signal budget", () => {
  assert.throws(() => adaptCharacterGoalDecisionReportToEditorialFindings({
    auditId: "", snapshot, report: { signals: [] }
  }), /auditId/u);
  assert.throws(() => adaptCharacterGoalDecisionReportToEditorialFindings({
    auditId: "x", snapshot, report: {}
  }), /report.signals/u);
  assert.throws(() => adaptCharacterGoalDecisionReportToEditorialFindings({
    auditId: "x", snapshot, report: { signals: Array(10_001).fill(null) }
  }), /10.000/u);
});

test("is deterministic, frozen and leaves the manuscript unchanged", () => {
  const first = adapt([signal("goal-link-unresolved")]);
  assert.deepEqual(first, adapt([signal("goal-link-unresolved")]));
  assert.ok(Object.isFrozen(first));
  assert.ok(Object.isFrozen(first.findings));
  assert.ok(Object.isFrozen(first.findings[0]));
  assert.equal(snapshot.text, text);
});

test("source goal-decision audit produces adapter-ready evidence-backed findings", () => {
  const report = auditCharacterGoalsDecisionsAndConsequences({
    requestId: "source",
    snapshot,
    coverage: "complete-document",
    goals: [{
      goalId: "goal-1", characterId: "mara", timelineId: "main",
      phase: "established", expectation: "expected-outcome", status: "supported",
      chronologyOrder: 1, evidence: evidence("Mara buscó la llave.")
    }],
    decisions: [{
      decisionId: "decision-1", characterId: "mara", timelineId: "main",
      goalId: "goal-1", alignment: "conflicts-with-goal",
      consequenceIds: [], consequenceExpected: true, status: "supported",
      chronologyOrder: 2, evidence: evidence("Mara rechazó la llave.")
    }],
    consequences: [{
      consequenceId: "consequence-1", characterId: "mara", timelineId: "main",
      decisionIds: [], goalId: "goal-1", effect: "blocks-goal", status: "supported",
      chronologyOrder: 3, evidence: evidence("La puerta quedó cerrada.")
    }]
  });
  const result = adapt(report.signals);
  assert.ok(report.signals.some(x => x.reason === "decision-conflicts-with-stated-goal"));
  assert.ok(result.findings.length >= 3);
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


test("maps unordered goal outcome chronology to informational temporal continuity", () => {
  const finding = adapt([signal("goal-outcome-chronology-unordered")]).findings[0];
  assert.equal(finding.value.domain, "continuity");
  assert.equal(finding.value.category, "temporal-continuity");
  assert.equal(finding.value.severity, "info");
  assert.match(finding.explanation, /mismo orden cronológico/u);
});


test("maps equal decision-consequence chronology to informational temporal continuity", () => {
  const finding = adapt([signal("decision-consequence-chronology-unordered")]).findings[0];
  assert.equal(finding.value.domain, "continuity");
  assert.equal(finding.value.category, "temporal-continuity");
  assert.equal(finding.value.severity, "info");
  assert.match(finding.explanation, /mismo orden cronológico/u);
});
