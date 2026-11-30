import test from "node:test";
import assert from "node:assert/strict";
import {
  adaptNarrativePerspectiveReportToEditorialFindings,
  adaptEditorialFindingsForGlobalCoherence
} from "../dist/index.js";

const text = "La puerta guarda el secreto. Una sombra deja una pista. El narrador oculta la clave. El lector descubre la verdad. Mara menciona la clave. Luis revela el secreto.";
const snapshot = { projectId: "p", documentId: "d", revision: 1,
  language: "es", sourceFormat: "txt", text };
function evidence(excerpt) {
  const start = text.indexOf(excerpt);
  assert.notEqual(start, -1);
  return { projectId: "p", documentId: "d", revision: 1,
    start, end: start + excerpt.length, excerpt };
}
function item(extra = {}) {
  return {
    reason: "referenced-while-explicitly-concealed",
    eventId: "reader-reference", concealmentEventId: "reader-conceal",
    perspectiveId: "reader", perspectiveKind: "reader",
    informationId: "secret", timelineId: "main",
    evidence: evidence("El lector descubre la verdad."),
    relatedEvidence: evidence("La puerta guarda el secreto."),
    ...extra
  };
}
function report(reviewItems) {
  return { indexedEvents: 3, indexedPerspectives: 1, indexedInformationItems: 1,
    excludedAmbiguousEvents: 0, excludedUnorderedEvents: 0,
    reviewItems, firstReveals: [], limitations: ["Eventos explícitos de prueba."] };
}
function convert(reviewItems) {
  return adaptNarrativePerspectiveReportToEditorialFindings({
    auditId: "perspective-audit", snapshot, report: report(reviewItems)
  });
}

test("converts explicit concealment references to informational candidate findings", () => {
  const result = convert([item()]);
  assert.equal(result.status, "complete");
  assert.equal(result.convertedReviewItemCount, 1);
  assert.equal(result.skippedReviewItemCount, 0);
  assert.equal(result.findings[0].status, "candidate");
  assert.equal(result.findings[0].value.reviewState, "unreviewed");
  assert.equal(result.findings[0].value.severity, "info");
  assert.equal(result.findings[0].value.category, "temporal-continuity");
  assert.deepEqual(result.findings[0].evidence.map(value => value.excerpt), [
    "El lector descubre la verdad.", "La puerta guarda el secreto."
  ]);
});

test("preserves perspective, information, event and concealment identities", () => {
  const finding = convert([item({
    perspectiveId: "mara", perspectiveKind: "character",
    eventId: "reference-7", concealmentEventId: "conceal-3",
    informationId: "hidden-key", timelineId: "flashback"
  })]).findings[0];
  assert.match(finding.value.impact, /character\/mara/u);
  assert.match(finding.value.impact, /hidden-key/u);
  assert.match(finding.value.impact, /reference-7/u);
  assert.match(finding.value.impact, /conceal-3/u);
  assert.match(finding.value.impact, /flashback/u);
});

test("requires both evidence passages and every explicit identity", () => {
  const result = convert([
    item({ relatedEvidence: undefined }),
    item({ concealmentEventId: "" }),
    item({ perspectiveKind: "unknown" })
  ]);
  assert.equal(result.findings.length, 0);
  assert.equal(result.skippedReviewItemCount, 3);
  assert.equal(result.status, "partial");
});

test("skips primary and related evidence from another snapshot revision", () => {
  const primary = convert([item({
    evidence: { ...evidence("El lector descubre la verdad."), revision: 2 }
  })]);
  const related = convert([item({
    relatedEvidence: { ...evidence("La puerta guarda el secreto."), revision: 2 }
  })]);
  assert.equal(primary.findings.length, 0);
  assert.equal(primary.skippedReviewItemCount, 1);
  assert.equal(related.findings.length, 0);
  assert.equal(related.skippedReviewItemCount, 1);
});

test("does not promote perspective candidates into global coherence observations", () => {
  const result = convert([item()]);
  const global = adaptEditorialFindingsForGlobalCoherence(snapshot,
    result.findings.map(finding => ({
      auditId: "perspective-audit", finding, subjectIds: ["reader", "secret"]
    }))
  );
  assert.equal(global.observations.length, 0);
  assert.equal(global.skippedFindings.length, 1);
  assert.equal(global.skippedFindings[0].reason, "not-supported");
});

test("skips unknown and malformed items without fabricating findings", () => {
  const result = convert([
    item({ reason: "unknown-reason" }),
    item({ evidence: null }),
    item({ perspectiveId: "x".repeat(257) })
  ]);
  assert.equal(result.findings.length, 0);
  assert.equal(result.skippedReviewItemCount, 3);
});

test("preserves source limitations and deterministic immutable output", () => {
  const first = convert([item()]);
  const second = convert([item()]);
  assert.deepEqual(first, second);
  assert.ok(Object.isFrozen(first));
  assert.ok(Object.isFrozen(first.findings));
  assert.ok(Object.isFrozen(first.findings[0]));
  assert.ok(first.limitations.includes("Eventos explícitos de prueba."));
});
