import test from "node:test";
import assert from "node:assert/strict";
import {
  adaptNarrativeTimelineReportToEditorialFindings,
  auditNarrativeTimeline
} from "../dist/index.js";

const text = "La batalla terminó. Antes ocurrió la huida. Luego llegó la carta.";
const snapshot = { projectId: "p", documentId: "d", revision: 3,
  language: "es", sourceFormat: "txt", text };
function evidence(excerpt, from = 0) {
  const start = text.indexOf(excerpt, from);
  assert.notEqual(start, -1);
  return { projectId: "p", documentId: "d", revision: 3,
    start, end: start + excerpt.length, excerpt };
}
const inversion = {
  timelineId: "main",
  earlierInNarrative: {
    assertionId: "battle-end", chronologyOrder: 3,
    evidence: evidence("La batalla terminó.")
  },
  laterInNarrative: {
    assertionId: "escape", chronologyOrder: 2,
    evidence: evidence("Antes ocurrió la huida.", 20)
  },
  interpretation: "nonlinear-order-or-source-review"
};
function adapt(orderInversions) {
  return adaptNarrativeTimelineReportToEditorialFindings({
    auditId: "timeline-audit", snapshot, report: { orderInversions, limitations: [] }
  });
}

test("converts an order inversion to an informational temporal candidate", () => {
  const result = adapt([inversion]);
  assert.equal(result.convertedInversionCount, 1);
  assert.equal(result.skippedInversionCount, 0);
  assert.equal(result.findings[0].status, "candidate");
  assert.equal(result.findings[0].value.reviewState, "unreviewed");
  assert.equal(result.findings[0].value.domain, "continuity");
  assert.equal(result.findings[0].value.category, "temporal-continuity");
  assert.equal(result.findings[0].value.severity, "info");
  assert.equal(result.findings[0].evidence.length, 2);
});

test("preserves timeline, assertion IDs and temporal order", () => {
  const finding = adapt([inversion]).findings[0];
  assert.match(finding.value.impact, /Línea temporal: main/u);
  assert.match(finding.value.impact, /battle-end \(orden 3\)/u);
  assert.match(finding.value.impact, /escape \(orden 2\)/u);
  assert.equal(finding.value.recurrenceKey,
    "narrative-timeline:main:battle-end:escape");
});

test("does not classify a nonlinear sequence as a confirmed contradiction", () => {
  const finding = adapt([inversion]).findings[0];
  assert.equal(finding.status, "candidate");
  assert.equal(finding.value.severity, "info");
  assert.match(finding.explanation, /orden temporal anotado/u);
  assert.match(finding.limitations.join(" "), /no constituye por sí misma una contradicción/u);
});

test("skips malformed inversions and equal assertion identities", () => {
  const result = adapt([
    { ...inversion, interpretation: "contradiction" },
    { ...inversion, laterInNarrative: { ...inversion.laterInNarrative,
      assertionId: "battle-end" } },
    { ...inversion, earlierInNarrative: { ...inversion.earlierInNarrative,
      chronologyOrder: 1 } }
  ]);
  assert.equal(result.findings.length, 0);
  assert.equal(result.skippedInversionCount, 3);
});

test("skips negative temporal positions and overlong source identifiers", () => {
  const negative = {
    ...inversion,
    earlierInNarrative: { ...inversion.earlierInNarrative, chronologyOrder: -1 },
    laterInNarrative: { ...inversion.laterInNarrative, chronologyOrder: -2 }
  };
  const overlong = {
    ...inversion,
    timelineId: "t".repeat(257)
  };
  const result = adapt([negative, overlong]);
  assert.equal(result.findings.length, 0);
  assert.equal(result.skippedInversionCount, 2);
  assert.equal(result.status, "partial");
});

test("skips evidence whose excerpt does not match the exact snapshot", () => {
  const malformed = {
    ...inversion,
    earlierInNarrative: {
      ...inversion.earlierInNarrative,
      evidence: { ...inversion.earlierInNarrative.evidence, excerpt: "texto alterado" }
    }
  };
  const result = adapt([malformed]);
  assert.equal(result.convertedInversionCount, 0);
  assert.equal(result.skippedInversionCount, 1);
  assert.equal(result.status, "partial");
});

test("skips evidence offsets that split a UTF-16 surrogate pair", () => {
  const emojiSnapshot = { ...snapshot, text: "😀" + text };
  const splitEvidence = {
    projectId: "p", documentId: "d", revision: 3,
    start: 1, end: 2, excerpt: String.fromCharCode(0xde00)
  };
  const candidate = {
    ...inversion,
    earlierInNarrative: { ...inversion.earlierInNarrative, evidence: splitEvidence },
    laterInNarrative: {
      ...inversion.laterInNarrative,
      evidence: { ...inversion.laterInNarrative.evidence,
        start: inversion.laterInNarrative.evidence.start + 2,
        end: inversion.laterInNarrative.evidence.end + 2 }
    }
  };
  const result = adaptNarrativeTimelineReportToEditorialFindings({
    auditId: "surrogate-audit", snapshot: emojiSnapshot,
    report: { orderInversions: [candidate], limitations: [] }
  });
  assert.equal(result.skippedInversionCount, 1);
  assert.equal(result.findings.length, 0);
});

test("rejects evidence from another project, document or revision", () => {
  assert.throws(() => adapt([{
    ...inversion,
    earlierInNarrative: { ...inversion.earlierInNarrative,
      evidence: { ...inversion.earlierInNarrative.evidence, revision: 2 } }
  }]), /snapshot/u);
});

test("validates audit ID and report shape", () => {
  assert.throws(() => adaptNarrativeTimelineReportToEditorialFindings({
    auditId: " ", snapshot, report: { orderInversions: [] }
  }), /auditId/u);
  assert.throws(() => adaptNarrativeTimelineReportToEditorialFindings({
    auditId: "x", snapshot, report: {}
  }), /report.orderInversions/u);
});

test("enforces the 10,000 inversion budget", () => {
  assert.throws(() => adaptNarrativeTimelineReportToEditorialFindings({
    auditId: "x", snapshot, report: { orderInversions: Array(10_001).fill(null) }
  }), /10.000/u);
});

test("is deterministic, frozen and does not mutate the source manuscript", () => {
  const before = snapshot.text;
  const first = adapt([inversion]);
  assert.deepEqual(first, adapt([inversion]));
  assert.ok(Object.isFrozen(first));
  assert.ok(Object.isFrozen(first.findings));
  assert.ok(Object.isFrozen(first.findings[0]));
  assert.equal(snapshot.text, before);
});

test("adapts only inversions produced by the timeline auditor", () => {
  const report = auditNarrativeTimeline({
    requestId: "timeline-source",
    snapshot,
    events: [
      { assertionId: "battle-end", timelineId: "main", status: "supported",
        chronologyOrder: 3, evidence: evidence("La batalla terminó.") },
      { assertionId: "escape", timelineId: "main", status: "supported",
        chronologyOrder: 2, evidence: evidence("Antes ocurrió la huida.", 20) },
      { assertionId: "letter", timelineId: "main", status: "supported",
        chronologyOrder: 4, evidence: evidence("Luego llegó la carta.", 43) }
    ]
  });
  assert.equal(report.orderInversions.length, 1);
  const result = adapt(report.orderInversions);
  assert.equal(result.convertedInversionCount, 1);
  assert.equal(result.findings[0].evidence.length, 2);
});

test("keeps ambiguous events excluded upstream", () => {
  const report = auditNarrativeTimeline({
    requestId: "timeline-ambiguous",
    snapshot,
    events: [
      { assertionId: "battle-end", timelineId: "main", status: "supported",
        chronologyOrder: 3, evidence: evidence("La batalla terminó.") },
      { assertionId: "escape", timelineId: "main", status: "ambiguous",
        chronologyOrder: 2, evidence: evidence("Antes ocurrió la huida.", 20) }
    ]
  });
  assert.equal(report.excludedAmbiguousEvents, 1);
  assert.deepEqual(adapt(report.orderInversions).findings, []);
});


test("reports partial coverage when a source signal is omitted and preserves source limitations", () => {
  const result = adaptNarrativeTimelineReportToEditorialFindings({ auditId: "coverage-audit", snapshot,
    report: { orderInversions: [null], limitations: ["Límite declarado por la auditoría fuente"] } });
  assert.equal(result.status, "partial");
  assert.equal(result.skippedInversionCount, 1);
  assert.ok(result.limitations.includes("Límite declarado por la auditoría fuente"));
  assert.deepEqual(result.warnings, []);
  assert.ok(result.omissions.some(item => item.includes("omitió 1")));
});

test("rejects malformed source limitation metadata", () => {
  assert.throws(() => adaptNarrativeTimelineReportToEditorialFindings({ auditId: "coverage-audit", snapshot,
    report: { orderInversions: [], limitations: ["", 42] } }), /report.limitations/u);
});

test("marks coverage partial when the source excluded ambiguous material", () => {
  const result = adaptNarrativeTimelineReportToEditorialFindings({ auditId: "coverage-audit", snapshot,
    report: { orderInversions: [], limitations: [], excludedAmbiguousEvents: 1 } });
  assert.equal(result.status, "partial");
});
