import test from "node:test";
import assert from "node:assert/strict";
import { auditConversationFlow } from "../dist/index.js";

const text = "Ana explica el plan. Luis repite el plan. Ana cambia de tema. Luis insiste otra vez.";
const snapshot = { projectId: "p", documentId: "d", revision: 3,
  language: "es", sourceFormat: "txt", text };
function evidence(excerpt, from = 0) {
  const start = text.indexOf(excerpt, from);
  assert.notEqual(start, -1);
  return { projectId: "p", documentId: "d", revision: 3,
    start, end: start + excerpt.length, excerpt };
}
function turn(id, excerpt, overrides = {}, from = 0) {
  return { turnId: id, speakerId: "ana", sceneId: "s1", turnOrder: 1,
    status: "supported", turnFunction: "reaction",
    evidence: evidence(excerpt, from), ...overrides };
}
function audit(turns, overrides = {}) {
  return auditConversationFlow({ requestId: "flow", snapshot, turns, ...overrides });
}

test("flags explicit reuse of information already known by the recipient", () => {
  const result = audit([turn("t", "Luis repite el plan.", {
    speakerId: "luis", recipientId: "ana", informationIds: ["plan"],
    recipientKnowledge: { plan: "known" }
  }, 20)]);
  assert.equal(result.signals[0].reason, "known-information-repeated");
});

test("does not flag unknown or not-applicable information", () => {
  for (const state of ["unknown", "not-applicable"]) {
    const result = audit([turn("t", "Luis repite el plan.", {
      speakerId: "luis", recipientId: "ana", informationIds: ["plan"],
      recipientKnowledge: { plan: state }
    }, 20)]);
    assert.deepEqual(result.signals, []);
  }
});

test("flags consecutive exposition turns at the configured threshold", () => {
  const result = audit([
    turn("a", "Ana explica el plan.", { turnFunction: "exposition", turnOrder: 1 }),
    turn("b", "Luis repite el plan.", { turnFunction: "exposition", turnOrder: 2 }, 20),
    turn("c", "Ana cambia de tema.", { turnFunction: "exposition", turnOrder: 3 }, 39)
  ]);
  assert.ok(result.signals.some(item => item.reason === "exposition-concentration"));
});

test("does not flag exposition runs below threshold", () => {
  const result = audit([
    turn("a", "Ana explica el plan.", { turnFunction: "exposition", turnOrder: 1 }),
    turn("b", "Luis repite el plan.", { turnFunction: "reaction", turnOrder: 2 }, 20)
  ]);
  assert.ok(!result.signals.some(item => item.reason === "exposition-concentration"));
});

test("flags topic changes only when source marks them unmarked", () => {
  const result = audit([
    turn("a", "Ana explica el plan.", { topicId: "plan", turnOrder: 1 }),
    turn("b", "Luis repite el plan.", { topicId: "escape", topicTransition: "unmarked", turnOrder: 2 }, 20)
  ]);
  assert.ok(result.signals.some(item => item.reason === "unmarked-topic-shift"));
});

test("does not flag signaled or unknown topic transitions", () => {
  for (const transition of ["signaled", "unknown"]) {
    const result = audit([
      turn("a", "Ana explica el plan.", { topicId: "plan", turnOrder: 1 }),
      turn("b", "Luis repite el plan.", { topicId: "escape", topicTransition: transition, turnOrder: 2 }, 20)
    ]);
    assert.deepEqual(result.signals, []);
  }
});

test("flags consecutive repetition functions as a review candidate", () => {
  const result = audit([
    turn("a", "Ana explica el plan.", { turnFunction: "repetition", turnOrder: 1 }),
    turn("b", "Luis repite el plan.", { turnFunction: "repetition", turnOrder: 2 }, 20),
    turn("c", "Ana cambia de tema.", { turnFunction: "repetition", turnOrder: 3 }, 39)
  ]);
  assert.ok(result.signals.some(item => item.reason === "consecutive-repetition-functions"));
});

test("isolates runs by scene", () => {
  const result = audit([
    turn("a", "Ana explica el plan.", { turnFunction: "exposition", turnOrder: 1 }),
    turn("b", "Luis repite el plan.", { turnFunction: "exposition", sceneId: "s2", turnOrder: 2 }, 20),
    turn("c", "Ana cambia de tema.", { turnFunction: "exposition", turnOrder: 3 }, 39)
  ]);
  assert.ok(!result.signals.some(item => item.reason === "exposition-concentration"));
});

test("excludes ambiguous turns", () => {
  const result = audit([turn("a", "Ana explica el plan.", {
    status: "ambiguous", turnFunction: "exposition"
  })]);
  assert.equal(result.excludedAmbiguousTurns, 1);
  assert.equal(result.indexedTurns, 0);
});

test("validates exact evidence, duplicate ids and duplicate information ids", () => {
  assert.throws(() => audit([turn("a", "Ana explica el plan.", {
    evidence: { ...evidence("Ana explica el plan."), revision: 9 }
  })]), /snapshot/u);
  assert.throws(() => audit([
    turn("same", "Ana explica el plan."),
    turn("same", "Luis repite el plan.", {}, 20)
  ]), /turnId duplicado/u);
  assert.throws(() => audit([turn("dup-info", "Ana explica el plan.", {
    informationIds: ["plan", "plan"]
  })]), /duplicados/u);
});

test("validates participant, function, transition and knowledge enums", () => {
  assert.throws(() => audit([turn("self", "Ana explica el plan.", {
    recipientId: "ana"
  })]), /no pueden coincidir/u);
  assert.throws(() => audit([turn("bad-function", "Ana explica el plan.", {
    turnFunction: "small-talk"
  })]), /turnFunction/u);
  assert.throws(() => audit([turn("bad-transition", "Ana explica el plan.", {
    topicTransition: "maybe"
  })]), /topicTransition/u);
  assert.throws(() => audit([turn("bad-knowledge", "Ana explica el plan.", {
    informationIds: ["plan"], recipientId: "bruno", recipientKnowledge: { plan: "maybe" }
  })]), /conocimiento/u);
});

test("requires a recipient when knowledge state is supplied", () => {
  assert.throws(() => audit([turn("no-recipient", "Ana explica el plan.", {
    informationIds: ["plan"], recipientKnowledge: { plan: "known" }
  })]), /recipientId es obligatorio/u);
});

test("validates configurable thresholds and text budget", () => {
  assert.throws(() => audit([], { expositionRunThreshold: 1 }), /expositionRunThreshold/u);
  assert.throws(() => audit([], { nonProgressRunThreshold: 101 }), /nonProgressRunThreshold/u);
  const oversized = { ...snapshot, text: "x".repeat(2_000_001) };
  assert.throws(() => auditConversationFlow({ requestId: "q", snapshot: oversized, turns: [] }), /2.000.000/u);
});

test("returns deterministic frozen output and preserves the manuscript", () => {
  const turns = [turn("a", "Ana explica el plan.", {
    informationIds: ["plan"], recipientKnowledge: { plan: "known" }, recipientId: "luis"
  })];
  const before = snapshot.text;
  const result = audit(turns);
  assert.deepEqual(result, audit(turns));
  assert.ok(Object.isFrozen(result));
  assert.ok(Object.isFrozen(result.signals));
  assert.equal(snapshot.text, before);
});
