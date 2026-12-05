import test from "node:test";
import assert from "node:assert/strict";
import {
  adaptCharacterKnowledgeReportToEditorialFindings,
  adaptEditorialFindingsForGlobalCoherence
} from "../dist/index.js";

const text = "Mara oyó el rumor. Mara utilizó la clave. Mara descubrió la verdad.";
const snapshot = { projectId: "p", documentId: "d", revision: 3, language: "es", sourceFormat: "txt", text };
function evidence(excerpt) {
  const start = text.indexOf(excerpt);
  assert.notEqual(start, -1);
  return { projectId: "p", documentId: "d", revision: 3, start, end: start + excerpt.length, excerpt };
}
function item(reason, extra = {}) {
  return {
    characterId: "mara", knowledgeId: "secret-code", timelineId: "main",
    eventId: "event-2", eventKind: "used", epistemicKind: "rumor",
    evidence: evidence("Mara utilizó la clave."), reason, ...extra
  };
}
function report(reviewItems) {
  return { indexedEvents: 3, indexedCharacters: 1, indexedKnowledgeItems: 1,
    excludedAmbiguousEvents: 0, reviewItems, limitations: ["Fuente anotada previamente."] };
}
function convert(reviewItems) {
  return adaptCharacterKnowledgeReportToEditorialFindings({
    auditId: "character-knowledge-audit", snapshot, report: report(reviewItems)
  });
}

test("converts all six supported epistemic review reasons to candidate findings", () => {
  const reasons = [
    "used-before-first-acquisition", "relied-on-rumor", "relied-on-suspicion",
    "relied-on-deception", "epistemic-status-unclassified", "knowledge-correction"
  ];
  const result = convert(reasons.map(reason => item(reason)));
  assert.equal(result.convertedReviewItemCount, 6);
  assert.equal(result.skippedReviewItemCount, 0);
  assert.ok(result.findings.every(finding =>
    finding.status === "candidate" && finding.value.reviewState === "unreviewed"
  ));
});

test("converts reliance after forgetting with both chronological evidence passages", () => {
  const result = convert([item("relied-on-after-forgetting", {
    relatedEventId: "forget-event",
    relatedEvidence: evidence("Mara oyó el rumor.")
  })]);
  assert.equal(result.convertedReviewItemCount, 1);
  assert.equal(result.findings[0].value.category, "character-continuity");
  assert.equal(result.findings[0].value.severity, "major");
  assert.deepEqual(result.findings[0].evidence.map(value => value.excerpt), [
    "Mara utilizó la clave.", "Mara oyó el rumor."
  ]);
});

test("converts reliance after explicit rejection with both passages", () => {
  const result = convert([item("relied-on-after-rejection", {
    relatedEventId: "reject-event",
    relatedEvidence: evidence("Mara oyó el rumor.")
  })]);
  assert.equal(result.convertedReviewItemCount, 1);
  assert.equal(result.skippedReviewItemCount, 0);
  assert.equal(result.findings[0].value.category, "character-continuity");
  assert.equal(result.findings[0].value.severity, "moderate");
  assert.deepEqual(result.findings[0].evidence.map(value => value.excerpt), [
    "Mara utilizó la clave.", "Mara oyó el rumor."
  ]);
});

test("requires forgetting evidence for reliance-after-forgetting findings", () => {
  const result = convert([item("relied-on-after-forgetting")]);
  assert.equal(result.convertedReviewItemCount, 0);
  assert.equal(result.skippedReviewItemCount, 1);
});

test("maps temporal knowledge inconsistency and epistemic uncertainty to controlled categories", () => {
  const result = convert([
    item("used-before-first-acquisition"),
    item("epistemic-status-unclassified"),
    item("knowledge-correction")
  ]);
  assert.deepEqual(result.findings.map(finding => finding.value.category), [
    "temporal-continuity", "missing-information", "character-continuity"
  ]);
  assert.deepEqual(result.findings.map(finding => finding.value.severity), [
    "major", "minor", "info"
  ]);
});

test("preserves character, knowledge, timeline, event IDs and epistemic label", () => {
  const finding = convert([item("relied-on-deception", {
    relatedEventId: "event-1", relatedEvidence: evidence("Mara oyó el rumor.")
  })]).findings[0];
  assert.match(finding.value.impact, /mara/u);
  assert.match(finding.value.impact, /secret-code/u);
  assert.match(finding.value.impact, /main/u);
  assert.match(finding.value.impact, /event-2/u);
  assert.match(finding.value.impact, /event-1/u);
  assert.match(finding.value.impact, /rumor/u);
  assert.deepEqual(finding.evidence.map(value => value.excerpt), [
    "Mara utilizó la clave.", "Mara oyó el rumor."
  ]);
});

test("keeps rumor, suspicion and deception as informational review candidates", () => {
  const result = convert([
    item("relied-on-rumor"), item("relied-on-suspicion"), item("relied-on-deception")
  ]);
  assert.ok(result.findings.every(finding => finding.value.severity === "info"));
  assert.ok(result.findings.every(finding => finding.status === "candidate"));
});

test("skips unknown and malformed review items without inventing findings", () => {
  const result = convert([
    item("unknown-reason"),
    item("knowledge-correction", { evidence: null }),
    item("knowledge-correction", { characterId: "x".repeat(257) })
  ]);
  assert.equal(result.findings.length, 0);
  assert.equal(result.skippedReviewItemCount, 3);
});

test("rejects primary and related evidence from another revision", () => {
  assert.throws(() => convert([
    item("knowledge-correction", { evidence: { ...evidence("Mara utilizó la clave."), revision: 4 } })
  ]), /no coincide/u);
  assert.throws(() => convert([
    item("knowledge-correction", { relatedEvidence: { ...evidence("Mara oyó el rumor."), revision: 4 } })
  ]), /no coincide/u);
});

test("requires bounded audit ID and review item collection", () => {
  assert.throws(() => adaptCharacterKnowledgeReportToEditorialFindings({
    auditId: "", snapshot, report: report([])
  }), /auditId/u);
  assert.throws(() => adaptCharacterKnowledgeReportToEditorialFindings({
    auditId: "x".repeat(161), snapshot, report: report([])
  }), /auditId/u);
  assert.throws(() => adaptCharacterKnowledgeReportToEditorialFindings({
    auditId: "audit", snapshot, report: report(Array(10_001).fill(null))
  }), /10.000/u);
});

test("does not promote knowledge candidates into global coherence observations", () => {
  const result = convert([item("used-before-first-acquisition")]);
  const global = adaptEditorialFindingsForGlobalCoherence(snapshot,
    result.findings.map(finding => ({
      auditId: "character-knowledge-audit", finding, subjectIds: ["mara"]
    }))
  );
  assert.equal(global.observations.length, 0);
  assert.equal(global.skippedFindings.length, 1);
  assert.equal(global.skippedFindings[0].reason, "not-supported");
});

test("returns frozen deterministic output", () => {
  const first = convert([item("knowledge-correction")]);
  const second = convert([item("knowledge-correction")]);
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


test("converts explicit source-before-recipient chronology with both evidence passages", () => {
  const result = convert([item("acquired-before-source-knew", {
    sourceId: "luis", relatedEventId: "source-acquisition",
    relatedEvidence: evidence("Mara oyó el rumor.")
  })]);
  assert.equal(result.convertedReviewItemCount, 1);
  assert.equal(result.findings[0].value.severity, "major");
  assert.match(result.findings[0].value.impact, /luis/u);
  assert.deepEqual(result.findings[0].evidence.map(value => value.excerpt), [
    "Mara utilizó la clave.", "Mara oyó el rumor."
  ]);
});

test("requires source identity and source evidence for transfer chronology findings", () => {
  const result = convert([
    item("acquired-before-source-knew", {
      relatedEventId: "source-acquisition",
      relatedEvidence: evidence("Mara oyó el rumor.")
    }),
    item("acquired-before-source-knew", {
      sourceId: "luis", relatedEventId: "source-acquisition"
    })
  ]);
  assert.equal(result.convertedReviewItemCount, 0);
  assert.equal(result.skippedReviewItemCount, 2);
});
