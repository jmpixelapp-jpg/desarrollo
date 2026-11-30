import test from "node:test";
import assert from "node:assert/strict";
import { auditNarrativePreparation } from "../dist/index.js";

const text = "La llave apareció bajo la mesa. Años después, abrió la cámara secreta. El secreto quedó parcialmente explicado.";
const snapshot = { projectId: "p", documentId: "d", revision: 4,
  language: "es", sourceFormat: "txt", text };
function evidence(excerpt, from = 0) {
  const start = text.indexOf(excerpt, from);
  assert.notEqual(start, -1);
  return { projectId: "p", documentId: "d", revision: 4,
    start, end: start + excerpt.length, excerpt };
}
function setup(id, state = "resolved", overrides = {}) {
  return { beatId: id, threadId: "secret-thread", beatKind: "setup",
    status: "supported", setupResolutionState: state,
    evidence: evidence("La llave apareció bajo la mesa."), ...overrides };
}
function payoff(id, assessment = "prepared", overrides = {}) {
  return { beatId: id, threadId: "secret-thread", beatKind: "payoff",
    status: "supported", preparationAssessment: assessment,
    evidence: evidence("Años después, abrió la cámara secreta."),
    ...overrides };
}
function audit(beats) {
  return auditNarrativePreparation({ requestId: "preparation", snapshot, beats });
}

test("accepts a prepared payoff explicitly linked to an earlier setup", () => {
  const result = audit([setup("key"), payoff("opened", "prepared", { linkedSetupId: "key" })]);
  assert.equal(result.preparedPayoffCount, 1);
  assert.equal(result.signals.length, 0);
});

test("reports payoff explicitly marked unprepared", () => {
  const result = audit([payoff("surprise", "unprepared")]);
  assert.equal(result.signals[0].reason, "payoff-marked-without-preparation");
});

test("preserves intentional surprise without classifying it as a defect", () => {
  const result = audit([payoff("twist", "intentional-surprise")]);
  assert.equal(result.intentionalSurpriseCount, 1);
  assert.equal(result.signals.length, 0);
});

test("counts unknown preparation without assuming missing setup", () => {
  const result = audit([payoff("uncertain", "unknown")]);
  assert.equal(result.unknownPreparationCount, 1);
  assert.equal(result.signals.length, 0);
});

test("reports an explicitly awaiting setup without a linked payoff", () => {
  const result = audit([setup("promise", "awaiting-payoff")]);
  assert.equal(result.signals[0].reason, "setup-awaiting-payoff");
});

test("does not report awaiting setup when a payoff is linked", () => {
  const result = audit([
    setup("promise", "awaiting-payoff"),
    payoff("answer", "prepared", { linkedSetupId: "promise" })
  ]);
  assert.ok(!result.signals.some(item => item.reason === "setup-awaiting-payoff"));
});

test("reports a payoff that precedes its linked setup in textual order", () => {
  const result = audit([
    payoff("reveal", "prepared", { linkedSetupId: "later-clue" }),
    setup("later-clue", "resolved", {
      evidence: evidence("El secreto quedó parcialmente explicado.")
    })
  ]);
  assert.ok(result.signals.some(item => item.reason === "payoff-precedes-linked-setup"));
});

test("reports explicitly partial resolution of a linked setup", () => {
  const result = audit([
    setup("mystery"),
    payoff("answer", "prepared", {
      linkedSetupId: "mystery", resolutionQuality: "partial"
    })
  ]);
  assert.ok(result.signals.some(item =>
    item.reason === "payoff-only-partially-resolves-setup"));
});

test("reports a payoff linked to a setup in another narrative thread", () => {
  const result = audit([
    setup("setup-in-a"),
    payoff("payoff-in-b", "prepared", { threadId: "other-thread", linkedSetupId: "setup-in-a" })
  ]);
  const signal = result.signals.find(item =>
    item.reason === "payoff-linked-setup-outside-thread");
  assert.ok(signal);
  assert.deepEqual(signal.beatIds, ["setup-in-a", "payoff-in-b"]);
});

test("does not invent unresolved status for intentionally open and ongoing threads", () => {
  const result = audit([
    setup("open", "intentionally-open"),
    setup("ongoing", "ongoing", { evidence: evidence("El secreto quedó parcialmente explicado.") })
  ]);
  assert.equal(result.intentionallyOpenSetupCount, 1);
  assert.equal(result.ongoingSetupCount, 1);
  assert.equal(result.signals.length, 0);
});

test("excludes ambiguous beats", () => {
  const result = audit([setup("ambiguous", "awaiting-payoff", { status: "ambiguous" })]);
  assert.equal(result.excludedAmbiguousBeats, 1);
  assert.equal(result.indexedBeats, 0);
  assert.equal(result.signals.length, 0);
});

test("validates exact snapshot evidence and revision", () => {
  assert.throws(() => audit([setup("bad", "resolved", {
    evidence: { ...evidence("La llave apareció bajo la mesa."), revision: 5 }
  })]), /snapshot/u);
});

test("validates beat kinds, states and required fields", () => {
  assert.throws(() => audit([{ ...setup("bad"), setupResolutionState: "maybe" }]), /setupResolutionState/u);
  assert.throws(() => audit([{ ...payoff("bad"), preparationAssessment: "maybe" }]), /preparationAssessment/u);
  assert.throws(() => audit([{ ...setup("bad"), beatKind: "mystery" }]), /beatKind/u);
  assert.throws(() => audit([{ ...setup("bad"), beatKind: "payoff" }]), /preparationAssessment/u);
});

test("rejects duplicate beat IDs and duplicate evidence ranges", () => {
  assert.throws(() => audit([
    setup("same"), payoff("same", "prepared")
  ]), /beatId duplicado/u);
  assert.throws(() => audit([
    setup("one"), setup("two")
  ]), /Evidencia duplicada/u);
});

test("isolates thread identities and does not connect unrelated setups", () => {
  const result = audit([
    setup("key"),
    payoff("unrelated", "prepared", { threadId: "other-thread" })
  ]);
  assert.equal(result.indexedThreads, 2);
  assert.ok(result.signals.every(item => item.threadId !== "secret-thread" ||
    item.reason !== "payoff-precedes-linked-setup"));
});

test("enforces input budgets and freezes deterministic results", () => {
  assert.throws(() => auditNarrativePreparation({ requestId: "x",
    snapshot: { ...snapshot, text: "x".repeat(2_000_001) }, beats: [] }), /2.000.000/u);
  assert.throws(() => auditNarrativePreparation({ requestId: "x", snapshot,
    beats: Array(10_001).fill(null) }), /10.000/u);
  const beats = [setup("stable")];
  const result = audit(beats);
  assert.deepEqual(result, audit(beats));
  assert.ok(Object.isFrozen(result));
  assert.ok(Object.isFrozen(result.signals));
  assert.equal(snapshot.text, text);
});
