import test from "node:test";
import assert from "node:assert/strict";
import {
  adaptDialogueQualityReportToEditorialFindings,
  adaptEditorialFindingsForGlobalCoherence
} from "../dist/index.js";

const text = "Ana pregunta por la llave. Ana repite la pregunta. Bruno explica durante mucho tiempo.";
const snapshot = { projectId: "p", documentId: "d", revision: 8, language: "es", sourceFormat: "txt", text };
function evidence(excerpt) {
  const start = text.indexOf(excerpt);
  assert.notEqual(start, -1);
  return { projectId: "p", documentId: "d", revision: 8, start, end: start + excerpt.length, excerpt };
}
function signal(reason, extra = {}) {
  return {
    reason, utteranceIds: ["u1"], speakerIds: ["ana"], sceneId: "scene-1",
    evidence: [evidence("Ana pregunta por la llave.")], ...extra
  };
}
function report(signals) {
  return { indexedUtterances: 3, indexedSpeakers: 2, indexedScenes: 1,
    excludedAmbiguousUtterances: 0, speakerProfiles: [], signals,
    limitations: ["Mediciones estructurales previas."] };
}
function convert(signals) {
  return adaptDialogueQualityReportToEditorialFindings({
    auditId: "dialogue-quality-audit", snapshot, report: report(signals)
  });
}

test("converts repeated utterance, long monologue and unanswered-in-scene signals", () => {
  const result = convert([
    signal("repeated-identical-utterance", {
      utteranceIds: ["u1", "u2"], evidence: [
        evidence("Ana pregunta por la llave."),
        evidence("Ana repite la pregunta.")
      ]
    }),
    signal("long-monologue", {
      utteranceIds: ["u3"], speakerIds: ["bruno"], metric: 125,
      evidence: [evidence("Bruno explica durante mucho tiempo.")]
    }),
    signal("question-without-linked-answer-in-scene")
  ]);
  assert.equal(result.convertedSignalCount, 3);
  assert.equal(result.skippedSignalCount, 0);
  assert.ok(result.findings.every(finding =>
    finding.status === "candidate" && finding.value.reviewState === "unreviewed"
  ));
});

test("maps dialogue metrics to controlled editorial categories", () => {
  const result = convert([
    signal("repeated-identical-utterance"),
    signal("long-monologue", { metric: 90 }),
    signal("question-without-linked-answer-in-scene")
  ]);
  assert.deepEqual(result.findings.map(finding => finding.value.category), [
    "dialogue", "rhythm", "open-thread"
  ]);
  assert.deepEqual(result.findings.map(finding => finding.value.domain), [
    "style", "style", "plot"
  ]);
});

test("preserves scene, speaker, utterance IDs and metric", () => {
  const finding = convert([signal("long-monologue", {
    utteranceIds: ["monologue-1"], speakerIds: ["bruno"], metric: 125,
    evidence: [evidence("Bruno explica durante mucho tiempo.")]
  })]).findings[0];
  assert.match(finding.value.impact, /scene-1/u);
  assert.match(finding.value.impact, /monologue-1/u);
  assert.match(finding.value.impact, /bruno/u);
  assert.match(finding.value.impact, /125/u);
  assert.equal(finding.evidence[0].excerpt, "Bruno explica durante mucho tiempo.");
});

test("keeps long monologue and repeated utterance as informational candidates", () => {
  const result = convert([
    signal("long-monologue", { metric: 300 }),
    signal("repeated-identical-utterance")
  ]);
  assert.ok(result.findings.every(finding => finding.value.severity === "info"));
  assert.ok(result.findings.every(finding => finding.status === "candidate"));
});

test("does not invent evidence for global possible voice similarity", () => {
  const result = convert([signal("possible-voice-similarity", {
    utteranceIds: [], speakerIds: ["ana", "bruno"], sceneId: "*",
    metric: 0.92, evidence: []
  })]);
  assert.equal(result.findings.length, 0);
  assert.equal(result.skippedSignalCount, 1);
  assert.match(result.limitations[1], /no se convierten/u);
});

test("skips unknown and malformed signals", () => {
  const result = convert([
    signal("unknown-reason"),
    signal("long-monologue", { evidence: [] }),
    signal("repeated-identical-utterance", { utteranceIds: [] }),
    signal("possible-voice-similarity", { metric: 1.5, utteranceIds: [], speakerIds: ["a", "b"], evidence: [] })
  ]);
  assert.equal(result.findings.length, 0);
  assert.equal(result.skippedSignalCount, 4);
});

test("rejects evidence from a different revision", () => {
  assert.throws(() => convert([
    signal("repeated-identical-utterance", {
      evidence: [{ ...evidence("Ana pregunta por la llave."), revision: 7 }]
    })
  ]), /no coincide/u);
});

test("requires bounded audit ID and signal collection", () => {
  assert.throws(() => adaptDialogueQualityReportToEditorialFindings({
    auditId: "", snapshot, report: report([])
  }), /auditId/u);
  assert.throws(() => adaptDialogueQualityReportToEditorialFindings({
    auditId: "x".repeat(161), snapshot, report: report([])
  }), /auditId/u);
  assert.throws(() => adaptDialogueQualityReportToEditorialFindings({
    auditId: "audit", snapshot, report: report(Array(10_001).fill(null))
  }), /10.000/u);
});

test("does not promote dialogue quality candidates into global coherence observations", () => {
  const result = convert([signal("repeated-identical-utterance")]);
  const global = adaptEditorialFindingsForGlobalCoherence(snapshot,
    result.findings.map(finding => ({
      auditId: "dialogue-quality-audit", finding, subjectIds: ["ana"]
    }))
  );
  assert.equal(global.observations.length, 0);
  assert.equal(global.skippedFindings.length, 1);
  assert.equal(global.skippedFindings[0].reason, "not-supported");
});

test("returns frozen deterministic output", () => {
  const entries = [signal("long-monologue", { metric: 90 })];
  const first = convert(entries);
  const second = convert(entries);
  assert.deepEqual(first, second);
  assert.ok(Object.isFrozen(first));
  assert.ok(Object.isFrozen(first.findings));
  assert.ok(Object.isFrozen(first.findings[0]));
  assert.ok(Object.isFrozen(first.findings[0].evidence));
});

test("propagates source limitations and marks skipped signals as partial", () => {
  const sourceLimitations = ["La cobertura léxica no interpreta intención."];
  const complete = adaptDialogueQualityReportToEditorialFindings({
    auditId: "dialogue-quality-audit", snapshot,
    report: { ...report([]), limitations: sourceLimitations }
  });
  assert.equal(complete.status, "complete");
  assert.ok(complete.limitations.includes(sourceLimitations[0]));

  const partial = convert([signal("unknown-reason")]);
  assert.equal(partial.status, "partial");
  assert.equal(partial.skippedSignalCount, 1);
});

test("rejects malformed source limitations", () => {
  assert.throws(() => adaptDialogueQualityReportToEditorialFindings({
    auditId: "dialogue-quality-audit", snapshot,
    report: { ...report([]), limitations: [""] }
  }), /report\.limitations/u);
});
