import test from "node:test";
import assert from "node:assert/strict";
import {
  adaptNarrativeRhythmReportToEditorialFindings,
  auditNarrativeRhythm
} from "../dist/index.js";

const text = "La puerta tembló. Ana contuvo el aliento. El golpe resonó.";
const snapshot = { projectId: "p", documentId: "d", revision: 5, language: "es", sourceFormat: "txt", text };
function evidence(excerpt) {
  const start = text.indexOf(excerpt);
  assert.notEqual(start, -1);
  return { projectId: "p", documentId: "d", revision: 5, start, end: start + excerpt.length, excerpt };
}
const baseSignal = {
  reason: "sharp-tension-shift-between-scenes",
  sceneIds: ["scene-1", "scene-2"],
  beatIds: ["beat-1", "beat-2"],
  metric: 7,
  evidence: [evidence("La puerta tembló."), evidence("Ana contuvo el aliento.")]
};
function adapt(signals) {
  return adaptNarrativeRhythmReportToEditorialFindings({
    auditId: "rhythm-audit", snapshot, report: { signals, limitations: [] }
  });
}

test("converts a sharp tension shift to an informational candidate", () => {
  const result = adapt([baseSignal]);
  assert.equal(result.convertedSignalCount, 1);
  assert.equal(result.findings[0].status, "candidate");
  assert.equal(result.findings[0].value.reviewState, "unreviewed");
  assert.equal(result.findings[0].value.domain, "style");
  assert.equal(result.findings[0].value.category, "rhythm");
  assert.equal(result.findings[0].value.severity, "info");
  assert.equal(result.findings[0].evidence.length, 2);
});

test("preserves scene IDs, beat IDs and metric", () => {
  const finding = adapt([baseSignal]).findings[0];
  assert.match(finding.value.impact, /scene-1, scene-2/u);
  assert.match(finding.value.impact, /beat-1, beat-2/u);
  assert.match(finding.value.impact, /Métrica anotada: 7/u);
});

test("converts long high-tension scene without calling its length a defect", () => {
  const finding = adapt([{
    ...baseSignal,
    reason: "long-scene-with-high-annotated-tension",
    sceneIds: ["scene-2"],
    beatIds: ["beat-2"],
    evidence: [evidence("Ana contuvo el aliento.")]
  }]).findings[0];
  assert.equal(finding.value.severity, "info");
  assert.match(finding.explanation, /escena extensa/u);
  assert.match(finding.limitations.join(" "), /no demuestra exceso de longitud/u);
});

test("converts a peak without subsequent release as a review candidate", () => {
  const finding = adapt([{
    ...baseSignal,
    reason: "peak-without-subsequent-annotated-release",
    sceneIds: ["scene-2"],
    beatIds: ["beat-2"],
    metric: 9,
    evidence: [evidence("El golpe resonó.")]
  }]).findings[0];
  assert.equal(finding.status, "candidate");
  assert.match(finding.explanation, /pico/u);
});

test("skips unknown, incomplete and out-of-range metric signals", () => {
  const result = adapt([
    { ...baseSignal, reason: "unknown-pattern" },
    { ...baseSignal, evidence: [] },
    { ...baseSignal, metric: 11 }
  ]);
  assert.equal(result.findings.length, 0);
  assert.equal(result.skippedSignalCount, 3);
});

test("rejects evidence from a different snapshot revision", () => {
  assert.throws(() => adapt([{
    ...baseSignal,
    evidence: [{ ...evidence("La puerta tembló."), revision: 4 }, evidence("Ana contuvo el aliento.")]
  }]), /snapshot/u);
});

test("validates audit ID and report shape", () => {
  assert.throws(() => adaptNarrativeRhythmReportToEditorialFindings({
    auditId: " ", snapshot, report: { signals: [] }
  }), /auditId/u);
  assert.throws(() => adaptNarrativeRhythmReportToEditorialFindings({
    auditId: "x", snapshot, report: {}
  }), /report.signals/u);
});

test("enforces the 10,000 signal budget", () => {
  assert.throws(() => adaptNarrativeRhythmReportToEditorialFindings({
    auditId: "x", snapshot, report: { signals: Array(10_001).fill(null) }
  }), /10.000/u);
});

test("is deterministic, frozen and does not mutate the source manuscript", () => {
  const before = snapshot.text;
  const first = adapt([baseSignal]);
  assert.deepEqual(first, adapt([baseSignal]));
  assert.ok(Object.isFrozen(first));
  assert.ok(Object.isFrozen(first.findings));
  assert.ok(Object.isFrozen(first.findings[0]));
  assert.equal(snapshot.text, before);
});

test("source rhythm audit emits evidence-backed shift, long-scene and peak signals", () => {
  const result = auditNarrativeRhythm({
    requestId: "source-audit",
    snapshot,
    longSceneWordThreshold: 50,
    tensionShiftThreshold: 4,
    scenes: [
      {
        sceneId: "scene-1", sceneOrder: 1, status: "supported", wordCount: 20,
        beats: [
          { beatId: "beat-1", sceneId: "scene-1", status: "supported", beatFunction: "action", tensionMovement: "rise", tensionLevel: 1, chronologyOrder: 1, evidence: evidence("La puerta tembló.") },
          { beatId: "beat-1b", sceneId: "scene-1", status: "supported", beatFunction: "reflection", tensionMovement: "hold", tensionLevel: 2, chronologyOrder: 2, evidence: evidence("Ana contuvo el aliento.") }
        ]
      },
      {
        sceneId: "scene-2", sceneOrder: 2, status: "supported", wordCount: 100,
        beats: [
          { beatId: "beat-2", sceneId: "scene-2", status: "supported", beatFunction: "revelation", tensionMovement: "peak", tensionLevel: 9, chronologyOrder: 1, evidence: evidence("El golpe resonó.") }
        ]
      }
    ]
  });
  assert.ok(result.signals.some(x => x.reason === "sharp-tension-shift-between-scenes"));
  assert.ok(result.signals.some(x => x.reason === "long-scene-with-high-annotated-tension"));
  assert.ok(result.signals.some(x => x.reason === "peak-without-subsequent-annotated-release"));
  const adapted = adapt(result.signals);
  assert.equal(adapted.findings.length, 3);
});


test("reports partial coverage when a source signal is omitted and preserves source limitations", () => {
  const result = adaptNarrativeRhythmReportToEditorialFindings({ auditId: "coverage-audit", snapshot,
    report: { signals: [null], limitations: ["Límite declarado por la auditoría fuente"] } });
  assert.equal(result.status, "partial");
  assert.equal(result.skippedSignalCount, 1);
  assert.ok(result.limitations.includes("Límite declarado por la auditoría fuente"));
  assert.deepEqual(result.warnings, []);
  assert.ok(result.omissions.some(item => item.includes("omitió 1")));
});

test("rejects malformed source limitation metadata", () => {
  assert.throws(() => adaptNarrativeRhythmReportToEditorialFindings({ auditId: "coverage-audit", snapshot,
    report: { signals: [], limitations: ["", 42] } }), /report.limitations/u);
});

test("marks coverage partial when the source excluded ambiguous material", () => {
  const result = adaptNarrativeRhythmReportToEditorialFindings({ auditId: "coverage-audit", snapshot,
    report: { signals: [], limitations: [], excludedAmbiguousScenes: 1 } });
  assert.equal(result.status, "partial");
});
