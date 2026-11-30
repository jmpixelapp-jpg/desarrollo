import test from "node:test";
import assert from "node:assert/strict";
import {
  adaptNarrativeExpositionReportToEditorialFindings,
  auditNarrativeExposition
} from "../dist/index.js";

const text = "La puerta estaba abierta. —La puerta está abierta— dijo Ana.";
const snapshot = { projectId: "p", documentId: "d", revision: 2, language: "es", sourceFormat: "txt", text };
function evidence(excerpt) {
  const start = text.indexOf(excerpt);
  assert.notEqual(start, -1);
  return { projectId: "p", documentId: "d", revision: 2, start, end: start + excerpt.length, excerpt };
}
const repeated = {
  reason: "information-repeated-across-narration-and-dialogue",
  sceneId: "scene-1",
  blockIds: ["n1", "d1"],
  informationIds: ["door-open"],
  evidence: [evidence("La puerta estaba abierta."), evidence("La puerta está abierta")]
};
function adapt(signals) {
  return adaptNarrativeExpositionReportToEditorialFindings({
    auditId: "exposition-audit", snapshot, report: { signals, limitations: [] }
  });
}

test("converts cross-mode repetition into an unreviewed style candidate", () => {
  const result = adapt([repeated]);
  assert.equal(result.convertedSignalCount, 1);
  assert.equal(result.findings[0].status, "candidate");
  assert.equal(result.findings[0].value.reviewState, "unreviewed");
  assert.equal(result.findings[0].value.domain, "style");
  assert.equal(result.findings[0].value.category, "repetition");
  assert.equal(result.findings[0].value.severity, "info");
  assert.equal(result.findings[0].evidence.length, 2);
});

test("preserves scene, information and block identifiers", () => {
  const finding = adapt([repeated]).findings[0];
  assert.match(finding.value.impact, /scene-1/u);
  assert.match(finding.value.impact, /door-open/u);
  assert.match(finding.value.impact, /d1, n1/u);
});

test("skips narrative and dialogue dominance metrics", () => {
  const result = adapt([
    { reason: "narration-dominates-scene", sceneId: "scene-1", blockIds: ["n1"], metric: 0.95, evidence: [evidence("La puerta estaba abierta.")] },
    { reason: "dialogue-dominates-scene", sceneId: "scene-1", blockIds: ["d1"], metric: 0.95, evidence: [evidence("La puerta está abierta")] }
  ]);
  assert.equal(result.findings.length, 0);
  assert.equal(result.skippedSignalCount, 2);
});

test("skips malformed repetition signals without inventing evidence", () => {
  const result = adapt([{ ...repeated, evidence: [] }, { ...repeated, informationIds: [] }]);
  assert.equal(result.findings.length, 0);
  assert.equal(result.skippedSignalCount, 2);
});

test("rejects evidence that belongs to another revision", () => {
  assert.throws(() => adapt([{
    ...repeated,
    evidence: [{ ...evidence("La puerta estaba abierta."), revision: 3 }, evidence("La puerta está abierta")]
  }]), /snapshot/u);
});

test("validates audit identifier and report shape", () => {
  assert.throws(() => adaptNarrativeExpositionReportToEditorialFindings({
    auditId: "", snapshot, report: { signals: [] }
  }), /auditId/u);
  assert.throws(() => adaptNarrativeExpositionReportToEditorialFindings({
    auditId: "x", snapshot, report: {}
  }), /report.signals/u);
});

test("enforces the signal budget", () => {
  assert.throws(() => adaptNarrativeExpositionReportToEditorialFindings({
    auditId: "x", snapshot, report: { signals: Array(10_001).fill(null) }
  }), /10.000/u);
});

test("deduplicates information IDs in recurrence identity", () => {
  const result = adapt([{ ...repeated, informationIds: ["door-open", "door-open"] }]);
  assert.equal(result.findings[0].value.recurrenceKey, "narrative-exposition:cross-mode-repeat:scene-1:door-open");
});

test("is deterministic, frozen and does not change source text", () => {
  const before = snapshot.text;
  const first = adapt([repeated]);
  assert.deepEqual(first, adapt([repeated]));
  assert.ok(Object.isFrozen(first));
  assert.ok(Object.isFrozen(first.findings));
  assert.ok(Object.isFrozen(first.findings[0]));
  assert.equal(snapshot.text, before);
});

test("source audit emits distinct evidence for repeated information across modes", () => {
  const result = auditNarrativeExposition({
    requestId: "source", snapshot,
    blocks: [
      { blockId: "n1", sceneId: "scene-1", blockOrder: 1, mode: "narration", status: "supported", informationIds: ["door-open"], evidence: evidence("La puerta estaba abierta.") },
      { blockId: "d1", sceneId: "scene-1", blockOrder: 2, mode: "dialogue", status: "supported", informationIds: ["door-open"], evidence: evidence("La puerta está abierta") }
    ]
  });
  const resultAdapter = adapt(result.signals);
  assert.equal(resultAdapter.findings.length, 1);
  assert.equal(resultAdapter.findings[0].evidence.length, 2);
});


test("reports partial coverage when a source signal is omitted and preserves source limitations", () => {
  const result = adaptNarrativeExpositionReportToEditorialFindings({ auditId: "coverage-audit", snapshot,
    report: { signals: [null], limitations: ["Límite declarado por la auditoría fuente"] } });
  assert.equal(result.status, "partial");
  assert.equal(result.skippedSignalCount, 1);
  assert.ok(result.limitations.includes("Límite declarado por la auditoría fuente"));
  assert.deepEqual(result.warnings, []);
  assert.ok(result.omissions.some(item => item.includes("omitió 1")));
});

test("rejects malformed source limitation metadata", () => {
  assert.throws(() => adaptNarrativeExpositionReportToEditorialFindings({ auditId: "coverage-audit", snapshot,
    report: { signals: [], limitations: ["", 42] } }), /report.limitations/u);
});

test("marks coverage partial when the source excluded ambiguous material", () => {
  const result = adaptNarrativeExpositionReportToEditorialFindings({ auditId: "coverage-audit", snapshot,
    report: { signals: [], limitations: [], excludedAmbiguousBlocks: 1 } });
  assert.equal(result.status, "partial");
});
