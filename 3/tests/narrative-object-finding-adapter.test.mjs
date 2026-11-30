import test from "node:test";
import assert from "node:assert/strict";
import { adaptNarrativeObjectReportToEditorialFindings } from "../dist/index.js";

const text = "Ana pierde la llave. Ana usa la llave.";
const snapshot = { projectId: "p", documentId: "d", revision: 2,
  language: "es", sourceFormat: "txt", text };
function ev(excerpt) {
  const start = text.indexOf(excerpt);
  assert.notEqual(start, -1);
  return { projectId: "p", documentId: "d", revision: 2,
    start, end: start + excerpt.length, excerpt };
}
const signal = {
  objectId: "key", timelineId: "main", eventId: "use", relatedEventId: "lost",
  reason: "object-used-while-lost", eventKind: "used", priorEventKind: "lost",
  evidence: ev("Ana usa la llave."), relatedEvidence: ev("Ana pierde la llave.")
};
function adapt(reviewItems = [signal], overrides = {}) {
  return adaptNarrativeObjectReportToEditorialFindings({
    auditId: "object-audit", snapshot,
    report: { reviewItems, excludedAmbiguousEvents: 0, excludedUnorderedEvents: 0,
      limitations: [], ...overrides }
  });
}

test("converts object continuity signal to common editorial taxonomy", () => {
  const result = adapt();
  assert.equal(result.convertedSignalCount, 1);
  assert.equal(result.skippedSignalCount, 0);
  assert.equal(result.findings[0].status, "candidate");
  assert.equal(result.findings[0].value.domain, "continuity");
  assert.equal(result.findings[0].value.category, "object-continuity");
  assert.equal(result.findings[0].value.severity, "info");
  assert.equal(result.findings[0].value.reviewState, "unreviewed");
  assert.equal(result.findings[0].evidence.length, 2);
});

test("preserves both event references and offers a cautious recommendation", () => {
  const finding = adapt().findings[0];
  assert.match(finding.value.impact, /Objeto: key/u);
  assert.match(finding.value.impact, /Línea temporal: main/u);
  assert.match(finding.value.recommendation, /recuperación/u);
  assert.equal(finding.evidence[0].excerpt, "Ana pierde la llave.");
  assert.equal(finding.evidence[1].excerpt, "Ana usa la llave.");
});

test("converts all supported object review reasons without asserting contradiction", () => {
  const reasons = ["object-used-while-lost", "object-used-after-destruction",
    "object-found-after-destruction"];
  for (const reason of reasons) {
    const result = adapt([{ ...signal, reason }]);
    assert.equal(result.findings.length, 1);
    assert.equal(result.findings[0].status, "candidate");
    assert.match(result.findings[0].limitations.join(" "), /no confirma una contradicción/u);
  }
});

test("skips malformed or stale evidence and marks coverage partial", () => {
  const result = adapt([{ ...signal, evidence: { ...signal.evidence, revision: 1 } }]);
  assert.equal(result.skippedSignalCount, 1);
  assert.equal(result.status, "partial");
  assert.deepEqual(result.findings, []);
  assert.ok(result.omissions.some(item => /omitió 1/u.test(item)));
});

test("marks coverage partial when source events were excluded", () => {
  const result = adapt([], { excludedAmbiguousEvents: 1, excludedUnorderedEvents: 2 });
  assert.equal(result.status, "partial");
  assert.ok(result.omissions.some(item => /excluyó 3/u.test(item)));
});

test("rejects invalid audit IDs, reports and signal budgets", () => {
  assert.throws(() => adaptNarrativeObjectReportToEditorialFindings({
    auditId: " ", snapshot, report: { reviewItems: [], limitations: [] }
  }), /auditId/u);
  assert.throws(() => adaptNarrativeObjectReportToEditorialFindings({
    auditId: "x", snapshot, report: {}
  }), /reviewItems/u);
  assert.throws(() => adapt(Array(10_001).fill(signal)), /10.000/u);
});

test("rejects evidence that splits a UTF-16 surrogate pair", () => {
  const emojiSnapshot = { ...snapshot, text: "😀" + text };
  const split = { ...signal.evidence, start: 1, end: 2,
    excerpt: String.fromCharCode(0xde00) };
  const result = adaptNarrativeObjectReportToEditorialFindings({
    auditId: "unicode", snapshot: emojiSnapshot,
    report: { reviewItems: [{ ...signal, evidence: split }],
      excludedAmbiguousEvents: 0, excludedUnorderedEvents: 0, limitations: [] }
  });
  assert.equal(result.skippedSignalCount, 1);
  assert.equal(result.findings.length, 0);
});

test("is deterministic, immutable and leaves the source text untouched", () => {
  const before = snapshot.text;
  const first = adapt();
  assert.deepEqual(first, adapt());
  assert.ok(Object.isFrozen(first));
  assert.ok(Object.isFrozen(first.findings));
  assert.ok(Object.isFrozen(first.findings[0]));
  assert.equal(snapshot.text, before);
});
