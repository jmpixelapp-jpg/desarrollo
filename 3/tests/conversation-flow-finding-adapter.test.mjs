import test from "node:test";
import assert from "node:assert/strict";
import {
  adaptConversationFlowReportToEditorialFindings,
  adaptEditorialFindingsForGlobalCoherence
} from "../dist/index.js";

const text = "Ana revela la clave. Bruno vuelve al tema. Ana repite la clave. Bruno cambia de tema.";
const snapshot = { projectId: "p", documentId: "d", revision: 9, language: "es", sourceFormat: "txt", text };
function evidence(excerpt) {
  const start = text.indexOf(excerpt);
  assert.notEqual(start, -1);
  return { projectId: "p", documentId: "d", revision: 9, start, end: start + excerpt.length, excerpt };
}
function signal(reason, extra = {}) {
  return {
    reason, turnIds: ["turn-1"], speakerIds: ["ana"], sceneId: "scene-1",
    evidence: [evidence("Ana revela la clave.")], ...extra
  };
}
function report(signals) {
  return { indexedTurns: 4, indexedSpeakers: 2, indexedScenes: 1,
    excludedAmbiguousTurns: 0, signals, limitations: ["Fuente conversacional anotada."] };
}
function convert(signals) {
  return adaptConversationFlowReportToEditorialFindings({
    auditId: "conversation-flow-audit", snapshot, report: report(signals)
  });
}

test("converts all four supported conversation flow signals", () => {
  const result = convert([
    signal("known-information-repeated", { informationIds: ["secret"] }),
    signal("exposition-concentration", {
      turnIds: ["turn-1", "turn-2"], speakerIds: ["ana", "bruno"],
      evidence: [evidence("Ana revela la clave."), evidence("Bruno vuelve al tema.")]
    }),
    signal("unmarked-topic-shift", {
      turnIds: ["turn-2", "turn-4"], speakerIds: ["bruno"],
      evidence: [evidence("Bruno vuelve al tema."), evidence("Bruno cambia de tema.")]
    }),
    signal("consecutive-repetition-functions", {
      turnIds: ["turn-2", "turn-3"], speakerIds: ["ana", "bruno"],
      evidence: [evidence("Bruno vuelve al tema."), evidence("Ana repite la clave.")]
    })
  ]);
  assert.equal(result.convertedSignalCount, 4);
  assert.equal(result.skippedSignalCount, 0);
  assert.ok(result.findings.every(finding =>
    finding.status === "candidate" && finding.value.reviewState === "unreviewed"
  ));
});

test("maps known repetition, exposition, topic transition and dialogue repetition", () => {
  const result = convert([
    signal("known-information-repeated", { informationIds: ["secret"] }),
    signal("exposition-concentration"),
    signal("unmarked-topic-shift"),
    signal("consecutive-repetition-functions")
  ]);
  assert.deepEqual(result.findings.map(finding => finding.value.category), [
    "dialogue", "rhythm", "transition", "dialogue"
  ]);
  assert.deepEqual(result.findings.map(finding => finding.value.domain), [
    "style", "style", "structure", "style"
  ]);
});

test("preserves scene, turns, speakers, information IDs and evidence", () => {
  const finding = convert([signal("known-information-repeated", {
    turnIds: ["turn-3"], speakerIds: ["ana", "bruno"],
    informationIds: ["key-location"], evidence: [evidence("Ana repite la clave.")]
  })]).findings[0];
  assert.match(finding.value.impact, /scene-1/u);
  assert.match(finding.value.impact, /turn-3/u);
  assert.match(finding.value.impact, /ana, bruno/u);
  assert.match(finding.value.impact, /key-location/u);
  assert.equal(finding.evidence[0].excerpt, "Ana repite la clave.");
});

test("keeps all patterns informational rather than confirmed defects", () => {
  const result = convert([
    signal("known-information-repeated"),
    signal("exposition-concentration"),
    signal("unmarked-topic-shift"),
    signal("consecutive-repetition-functions")
  ]);
  assert.ok(result.findings.every(finding => finding.value.severity === "info" || finding.value.severity === "minor"));
  assert.ok(result.findings.every(finding => finding.status === "candidate"));
});

test("skips unknown, malformed and evidence-free signals", () => {
  const result = convert([
    signal("unknown-reason"),
    signal("known-information-repeated", { evidence: [] }),
    signal("exposition-concentration", { turnIds: [] }),
    signal("unmarked-topic-shift", { informationIds: ["", "bad"] })
  ]);
  assert.equal(result.findings.length, 0);
  assert.equal(result.skippedSignalCount, 4);
});

test("rejects evidence from a different revision", () => {
  assert.throws(() => convert([
    signal("known-information-repeated", {
      evidence: [{ ...evidence("Ana revela la clave."), revision: 8 }]
    })
  ]), /no coincide/u);
});

test("requires bounded audit ID and signal collection", () => {
  assert.throws(() => adaptConversationFlowReportToEditorialFindings({
    auditId: "", snapshot, report: report([])
  }), /auditId/u);
  assert.throws(() => adaptConversationFlowReportToEditorialFindings({
    auditId: "x".repeat(161), snapshot, report: report([])
  }), /auditId/u);
  assert.throws(() => adaptConversationFlowReportToEditorialFindings({
    auditId: "audit", snapshot, report: report(Array(10_001).fill(null))
  }), /10.000/u);
});

test("does not promote conversation flow candidates into global coherence observations", () => {
  const result = convert([signal("unmarked-topic-shift")]);
  const global = adaptEditorialFindingsForGlobalCoherence(snapshot,
    result.findings.map(finding => ({
      auditId: "conversation-flow-audit", finding, subjectIds: ["ana", "bruno"]
    }))
  );
  assert.equal(global.observations.length, 0);
  assert.equal(global.skippedFindings.length, 1);
  assert.equal(global.skippedFindings[0].reason, "not-supported");
});

test("returns frozen deterministic findings", () => {
  const entries = [signal("known-information-repeated", { informationIds: ["secret"] })];
  const first = convert(entries);
  const second = convert(entries);
  assert.deepEqual(first, second);
  assert.ok(Object.isFrozen(first));
  assert.ok(Object.isFrozen(first.findings));
  assert.ok(Object.isFrozen(first.findings[0]));
  assert.ok(Object.isFrozen(first.findings[0].evidence));
});

test("propagates source limitations and marks skipped signals as partial", () => {
  const sourceLimitations = ["La anotación de turnos no interpreta semántica."];
  const complete = adaptConversationFlowReportToEditorialFindings({
    auditId: "conversation-flow-audit", snapshot,
    report: { ...report([]), limitations: sourceLimitations }
  });
  assert.equal(complete.status, "complete");
  assert.ok(complete.limitations.includes(sourceLimitations[0]));

  const partial = convert([signal("unknown-reason")]);
  assert.equal(partial.status, "partial");
  assert.equal(partial.skippedSignalCount, 1);
});

test("rejects malformed source limitations", () => {
  assert.throws(() => adaptConversationFlowReportToEditorialFindings({
    auditId: "conversation-flow-audit", snapshot,
    report: { ...report([]), limitations: [""] }
  }), /report\.limitations/u);
});
