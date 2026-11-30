import test from "node:test";
import assert from "node:assert/strict";
import {
  adaptCharacterConflictInteractionReportToEditorialFindings,
  adaptEditorialFindingsForGlobalCoherence
} from "../dist/index.js";

const text = "El grupo inició el asedio. Mara desafió a Leo. Leo negoció la retirada. El conflicto terminó.";
const snapshot = { projectId: "p", documentId: "d", revision: 1, language: "es", sourceFormat: "txt", text };
function evidence(part = "Mara desafió a Leo.") {
  const start = text.indexOf(part);
  assert.notEqual(start, -1);
  return { projectId: "p", documentId: "d", revision: 1, start, end: start + part.length, excerpt: part };
}
function signal(reason, extra = {}) {
  return {
    reason,
    conflictId: "siege",
    timelineId: "main",
    characterIds: ["mara", "leo"],
    itemIds: ["event-1", "interaction-1"],
    evidence: [evidence()],
    ...extra
  };
}
function report(signals) {
  return {
    indexedConflictEvents: 2, indexedInteractions: 2, indexedConflicts: 1,
    indexedCharacters: 2, excludedAmbiguousItems: 0, summaries: [], signals,
    limitations: ["Fuente anotada previamente."]
  };
}
function convert(signals) {
  return adaptCharacterConflictInteractionReportToEditorialFindings({
    auditId: "character-conflict-audit", snapshot, report: report(signals)
  });
}

test("converts all seven known interaction signals into candidate findings", () => {
  const reasons = [
    "conflict-participant-without-interaction-record",
    "interaction-character-not-listed-as-participant",
    "interaction-references-unknown-conflict-event",
    "interaction-chronology-after-conflict-resolution",
    "conflict-event-has-no-character-interaction",
    "relationship-change-without-relationship-reference",
    "interaction-without-explicit-effect"
  ];
  const result = convert(reasons.map(reason => signal(reason)));
  assert.equal(result.convertedSignalCount, 7);
  assert.equal(result.skippedSignalCount, 0);
  assert.ok(result.findings.every(finding =>
    finding.status === "candidate" && finding.value.reviewState === "unreviewed"
  ));
});

test("maps chronology, relationship and participant inconsistencies to controlled categories", () => {
  const result = convert([
    signal("interaction-chronology-after-conflict-resolution"),
    signal("relationship-change-without-relationship-reference"),
    signal("interaction-character-not-listed-as-participant")
  ]);
  assert.deepEqual(result.findings.map(finding => finding.value.category), [
    "temporal-continuity", "relationship-continuity", "character-continuity"
  ]);
  assert.deepEqual(result.findings.map(finding => finding.value.severity), [
    "major", "moderate", "moderate"
  ]);
});

test("preserves conflict, timeline, item IDs, characters and exact evidence", () => {
  const finding = convert([signal("interaction-references-unknown-conflict-event")]).findings[0];
  assert.match(finding.value.impact, /siege/u);
  assert.match(finding.value.impact, /main/u);
  assert.match(finding.value.impact, /event-1, interaction-1/u);
  assert.match(finding.value.impact, /leo, mara/u);
  assert.equal(finding.evidence[0].excerpt, "Mara desafió a Leo.");
  assert.equal(finding.extractor.name, "character-conflict-interaction-finding-adapter");
});

test("keeps missing participant interactions informational rather than asserting passivity", () => {
  const finding = convert([signal("conflict-participant-without-interaction-record")]).findings[0];
  assert.equal(finding.value.severity, "info");
  assert.match(finding.explanation, /no demuestra pasividad/u);
});

test("skips unknown, malformed and oversized signals without inventing findings", () => {
  const result = convert([
    signal("unknown-reason"),
    signal("interaction-without-explicit-effect", { evidence: [] }),
    signal("interaction-without-explicit-effect", { itemIds: ["x".repeat(257)] })
  ]);
  assert.equal(result.findings.length, 0);
  assert.equal(result.skippedSignalCount, 3);
});

test("rejects evidence from another revision through the editorial finding factory", () => {
  assert.throws(() => convert([
    signal("interaction-chronology-after-conflict-resolution", {
      evidence: [{ ...evidence(), revision: 9 }]
    })
  ]), /no coincide/u);
});

test("requires a bounded audit ID and bounded signal collection", () => {
  assert.throws(() => adaptCharacterConflictInteractionReportToEditorialFindings({
    auditId: "", snapshot, report: report([])
  }), /auditId/u);
  assert.throws(() => adaptCharacterConflictInteractionReportToEditorialFindings({
    auditId: "x".repeat(161), snapshot, report: report([])
  }), /auditId/u);
  assert.throws(() => adaptCharacterConflictInteractionReportToEditorialFindings({
    auditId: "audit", snapshot, report: { ...report([]), signals: Array(10_001).fill(null) }
  }), /10.000/u);
});

test("does not promote candidates to global coherence observations", () => {
  const result = convert([signal("interaction-chronology-after-conflict-resolution")]);
  const global = adaptEditorialFindingsForGlobalCoherence(snapshot,
    result.findings.map(finding => ({
      auditId: "character-conflict-audit", finding, subjectIds: ["mara", "leo"]
    }))
  );
  assert.equal(global.observations.length, 0);
  assert.equal(global.skippedFindings.length, 1);
  assert.equal(global.skippedFindings[0].reason, "not-supported");
});

test("returns frozen deterministic findings and limitations", () => {
  const first = convert([signal("relationship-change-without-relationship-reference")]);
  const second = convert([signal("relationship-change-without-relationship-reference")]);
  assert.deepEqual(first, second);
  assert.ok(Object.isFrozen(first));
  assert.ok(Object.isFrozen(first.findings));
  assert.ok(Object.isFrozen(first.findings[0]));
  assert.ok(Object.isFrozen(first.findings[0].evidence));
});

test("preserves source audit limitations and marks skipped input as partial", () => {
  const complete = convert([]);
  assert.equal(complete.status, "complete");
  assert.ok(complete.limitations.some(value => /Fuente|anotada|previamente|conjunto|conocidas|registradas/u.test(value)));
  const partial = convert([{ reason: "unknown-reason" }]);
  assert.equal(partial.status, "partial");
  assert.equal(partial.findings.length, 0);
  assert.ok(partial.limitations.includes(complete.limitations[complete.limitations.length - 1]));
});
