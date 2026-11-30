import test from "node:test";
import assert from "node:assert/strict";
import {
  adaptCharacterActionReportToEditorialFindings,
  adaptEditorialFindingsForGlobalCoherence
} from "../dist/index.js";

const text = "Ana protege el mapa. Ana entrega el mapa al enemigo. La ciudad cae.";
const snapshot = { projectId: "p", documentId: "d", revision: 5, language: "es", sourceFormat: "txt", text };
function evidence(excerpt = "Ana entrega el mapa al enemigo.") {
  const start = text.indexOf(excerpt);
  assert.notEqual(start, -1);
  return { projectId: "p", documentId: "d", revision: 5, start, end: start + excerpt.length, excerpt };
}
function item(reason, extra = {}) {
  return {
    characterId: "ana", actionId: "give-map", motivationId: "protect-city",
    motivationRelation: "conflicts", reason, evidence: evidence(), ...extra
  };
}
function report(reviewItems) {
  return { indexedActions: 1, indexedCharacters: 1, excludedAmbiguousActions: 0,
    reviewItems, limitations: ["Fuente narrativa anotada previamente."] };
}
function convert(reviewItems) {
  return adaptCharacterActionReportToEditorialFindings({
    auditId: "character-action-audit", snapshot, report: report(reviewItems)
  });
}

test("converts all four supported action review reasons to candidate findings", () => {
  const reasons = [
    "action-conflicts-with-motivation", "action-abandons-motivation",
    "consequence-link-unclassified", "motivation-link-unclassified"
  ];
  const result = convert(reasons.map(reason => item(reason)));
  assert.equal(result.convertedReviewItemCount, 4);
  assert.equal(result.skippedReviewItemCount, 0);
  assert.ok(result.findings.every(finding =>
    finding.status === "candidate" && finding.value.reviewState === "unreviewed"
  ));
});

test("maps action-motivation and unclassified links to controlled categories", () => {
  const result = convert([
    item("action-conflicts-with-motivation"),
    item("action-abandons-motivation"),
    item("consequence-link-unclassified", { consequenceId: "city-fall", consequenceRelation: "unknown" }),
    item("motivation-link-unclassified", { motivationRelation: "unknown" })
  ]);
  assert.deepEqual(result.findings.map(finding => finding.value.category), [
    "character-continuity", "open-thread", "causality", "missing-information"
  ]);
});

test("preserves character, action, motivation, consequence and exact evidence", () => {
  const finding = convert([item("consequence-link-unclassified", {
    consequenceId: "city-fall", consequenceRelation: "unknown"
  })]).findings[0];
  assert.match(finding.value.impact, /ana/u);
  assert.match(finding.value.impact, /give-map/u);
  assert.match(finding.value.impact, /protect-city/u);
  assert.match(finding.value.impact, /city-fall/u);
  assert.equal(finding.evidence[0].excerpt, "Ana entrega el mapa al enemigo.");
  assert.equal(finding.extractor.name, "character-action-finding-adapter");
});

test("treats abandonment as informational and not as a confirmed unresolved arc", () => {
  const finding = convert([item("action-abandons-motivation")]).findings[0];
  assert.equal(finding.value.severity, "info");
  assert.match(finding.explanation, /no demuestra que el objetivo esté olvidado/u);
});

test("skips unknown, malformed and overlong identifiers", () => {
  const result = convert([
    item("unknown-reason"),
    item("action-conflicts-with-motivation", { evidence: null }),
    item("action-conflicts-with-motivation", { characterId: "x".repeat(257) })
  ]);
  assert.equal(result.findings.length, 0);
  assert.equal(result.skippedReviewItemCount, 3);
});

test("rejects evidence from a different revision", () => {
  assert.throws(() => convert([
    item("action-conflicts-with-motivation", { evidence: { ...evidence(), revision: 4 } })
  ]), /no coincide/u);
});

test("requires bounded audit ID and review item collection", () => {
  assert.throws(() => adaptCharacterActionReportToEditorialFindings({
    auditId: "", snapshot, report: report([])
  }), /auditId/u);
  assert.throws(() => adaptCharacterActionReportToEditorialFindings({
    auditId: "x".repeat(161), snapshot, report: report([])
  }), /auditId/u);
  assert.throws(() => adaptCharacterActionReportToEditorialFindings({
    auditId: "audit", snapshot, report: report(Array(10_001).fill(null))
  }), /10.000/u);
});

test("does not promote action candidates into global coherence observations", () => {
  const result = convert([item("action-conflicts-with-motivation")]);
  const global = adaptEditorialFindingsForGlobalCoherence(snapshot,
    result.findings.map(finding => ({
      auditId: "character-action-audit", finding, subjectIds: ["ana"]
    }))
  );
  assert.equal(global.observations.length, 0);
  assert.equal(global.skippedFindings.length, 1);
  assert.equal(global.skippedFindings[0].reason, "not-supported");
});

test("returns frozen deterministic output", () => {
  const first = convert([item("action-conflicts-with-motivation")]);
  const second = convert([item("action-conflicts-with-motivation")]);
  assert.deepEqual(first, second);
  assert.ok(Object.isFrozen(first));
  assert.ok(Object.isFrozen(first.findings));
  assert.ok(Object.isFrozen(first.findings[0]));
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
