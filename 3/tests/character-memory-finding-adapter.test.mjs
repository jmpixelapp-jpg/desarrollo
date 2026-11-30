import test from "node:test";
import assert from "node:assert/strict";
import {
  adaptCharacterMemoryReportToEditorialFindings,
  adaptEditorialFindingsForGlobalCoherence
} from "../dist/index.js";

const text = "Lia recuerda la tormenta. Lia olvida la tormenta. Lia corrige el recuerdo. Lia discute el recuerdo.";
const snapshot = { projectId: "p", documentId: "d", revision: 4, language: "es", sourceFormat: "txt", text };
function evidence(excerpt) {
  const start = text.indexOf(excerpt);
  assert.notEqual(start, -1);
  return { projectId: "p", documentId: "d", revision: 4, start, end: start + excerpt.length, excerpt };
}
function item(reason, extra = {}) {
  return {
    characterId: "lia", memoryId: "storm", timelineId: "main",
    eventId: "event-current", eventKind: "used", originKind: "personal-experience",
    evidence: evidence("Lia olvida la tormenta."), reason, ...extra
  };
}
function report(reviewItems) {
  return { indexedEvents: 4, indexedCharacters: 1, indexedMemories: 1,
    excludedAmbiguousEvents: 0, reviewItems, limitations: ["Fuente narrativa anotada previamente."] };
}
function convert(reviewItems) {
  return adaptCharacterMemoryReportToEditorialFindings({
    auditId: "character-memory-audit", snapshot, report: report(reviewItems)
  });
}

test("converts all five supported memory review reasons to candidate findings", () => {
  const reasons = [
    "memory-used-before-formation", "memory-used-after-forgetting",
    "memory-origin-unclassified", "memory-correction", "memory-disputed"
  ];
  const result = convert(reasons.map(reason => item(reason, {
    relatedEventId: ["memory-used-after-forgetting", "memory-correction", "memory-disputed"].includes(reason)
      ? "event-previous" : undefined,
    relatedEvidence: ["memory-used-after-forgetting", "memory-correction", "memory-disputed"].includes(reason)
      ? evidence("Lia recuerda la tormenta.") : undefined
  })));
  assert.equal(result.convertedReviewItemCount, 5);
  assert.equal(result.skippedReviewItemCount, 0);
  assert.ok(result.findings.every(finding =>
    finding.status === "candidate" && finding.value.reviewState === "unreviewed"
  ));
});

test("maps memory chronology, origin gaps and correction/dispute to controlled categories", () => {
  const result = convert([
    item("memory-used-before-formation"),
    item("memory-used-after-forgetting", {
      relatedEventId: "forget-event", relatedEvidence: evidence("Lia recuerda la tormenta.")
    }),
    item("memory-origin-unclassified"),
    item("memory-correction", {
      relatedEventId: "source-event", relatedEvidence: evidence("Lia recuerda la tormenta.")
    }),
    item("memory-disputed", {
      relatedEventId: "source-event", relatedEvidence: evidence("Lia recuerda la tormenta.")
    })
  ]);
  assert.deepEqual(result.findings.map(finding => finding.value.category), [
    "temporal-continuity", "character-continuity", "missing-information",
    "character-continuity", "other"
  ]);
  assert.deepEqual(result.findings.map(finding => finding.value.severity), [
    "major", "moderate", "minor", "info", "info"
  ]);
});

test("preserves character, memory, timeline, event IDs, origin and exact evidence", () => {
  const finding = convert([item("memory-correction", {
    relatedEventId: "event-origin",
    relatedEvidence: evidence("Lia recuerda la tormenta.")
  })]).findings[0];
  assert.match(finding.value.impact, /lia/u);
  assert.match(finding.value.impact, /storm/u);
  assert.match(finding.value.impact, /main/u);
  assert.match(finding.value.impact, /event-current/u);
  assert.match(finding.value.impact, /event-origin/u);
  assert.match(finding.value.impact, /personal-experience/u);
  assert.deepEqual(finding.evidence.map(value => value.excerpt), [
    "Lia olvida la tormenta.", "Lia recuerda la tormenta."
  ]);
  assert.equal(finding.extractor.name, "character-memory-finding-adapter");
});

test("does not decide who is right in correction or dispute signals", () => {
  const result = convert([
    item("memory-correction", {
      relatedEventId: "event-origin", relatedEvidence: evidence("Lia recuerda la tormenta.")
    }),
    item("memory-disputed", {
      relatedEventId: "event-origin", relatedEvidence: evidence("Lia recuerda la tormenta.")
    })
  ]);
  assert.ok(result.findings.every(finding => finding.value.severity === "info"));
  assert.ok(result.findings.every(finding => finding.status === "candidate"));
  assert.ok(result.findings.every(finding => /no determina|no identifica/u.test(finding.explanation)));
});

test("skips unknown, malformed and incomplete related references", () => {
  const result = convert([
    item("unknown-reason"),
    item("memory-correction", { evidence: null }),
    item("memory-correction", { characterId: "x".repeat(257) }),
    item("memory-correction", { relatedEventId: "event-origin" }),
    item("memory-disputed", { relatedEvidence: evidence("Lia recuerda la tormenta.") }),
    item("memory-correction", { eventKind: "dream" })
  ]);
  assert.equal(result.findings.length, 0);
  assert.equal(result.skippedReviewItemCount, 6);
});

test("rejects primary or related evidence from a different revision", () => {
  assert.throws(() => convert([
    item("memory-origin-unclassified", {
      evidence: { ...evidence("Lia olvida la tormenta."), revision: 3 }
    })
  ]), /no coincide/u);
  assert.throws(() => convert([
    item("memory-correction", {
      relatedEventId: "event-origin",
      relatedEvidence: { ...evidence("Lia recuerda la tormenta."), revision: 3 }
    })
  ]), /no coincide/u);
});

test("requires bounded audit ID and review item collection", () => {
  assert.throws(() => adaptCharacterMemoryReportToEditorialFindings({
    auditId: "", snapshot, report: report([])
  }), /auditId/u);
  assert.throws(() => adaptCharacterMemoryReportToEditorialFindings({
    auditId: "x".repeat(161), snapshot, report: report([])
  }), /auditId/u);
  assert.throws(() => adaptCharacterMemoryReportToEditorialFindings({
    auditId: "audit", snapshot, report: report(Array(10_001).fill(null))
  }), /10.000/u);
});

test("does not promote memory candidates into global coherence observations", () => {
  const result = convert([item("memory-used-before-formation")]);
  const global = adaptEditorialFindingsForGlobalCoherence(snapshot,
    result.findings.map(finding => ({
      auditId: "character-memory-audit", finding, subjectIds: ["lia"]
    }))
  );
  assert.equal(global.observations.length, 0);
  assert.equal(global.skippedFindings.length, 1);
  assert.equal(global.skippedFindings[0].reason, "not-supported");
});

test("returns frozen deterministic findings", () => {
  const entries = [item("memory-correction", {
    relatedEventId: "event-origin",
    relatedEvidence: evidence("Lia recuerda la tormenta.")
  })];
  const first = convert(entries);
  const second = convert(entries);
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
  const partial = convert([{ reason: "unknown-reason" }]);
  assert.equal(partial.status, "partial");
  assert.equal(partial.findings.length, 0);
  assert.ok(partial.limitations.length >= 4);
});
