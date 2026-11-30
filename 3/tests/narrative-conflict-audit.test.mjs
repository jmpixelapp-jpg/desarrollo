import test from "node:test";
import assert from "node:assert/strict";
import { auditNarrativeConflicts } from "../dist/index.js";

const text = "El rival desafió a Mara. Mara perdió la llave. El rival bloqueó la salida. Mara encontró otra ruta. El rival se retiró.";
const snapshot = { projectId: "p", documentId: "d", revision: 2,
  language: "es", sourceFormat: "txt", text };
function ev(excerpt, from = 0) {
  const start = text.indexOf(excerpt, from);
  assert.notEqual(start, -1);
  return { projectId: "p", documentId: "d", revision: 2,
    start, end: start + excerpt.length, excerpt };
}
function event(id, excerpt, order, kind, overrides = {}) {
  return { eventId: id, conflictId: "c1", timelineId: "main",
    conflictRole: "central", eventKind: kind,
    developmentEffect: "unknown", developmentExpectation: "unknown",
    status: "supported", chronologyOrder: order, intensity: 4,
    participantIds: ["mara", "rival"], evidence: ev(excerpt), ...overrides };
}
function audit(events, options = {}) {
  return auditNarrativeConflicts({ requestId: "conflicts", snapshot,
    coverage: "complete-document", events, ...options });
}

test("summarizes conflict development, obstacles, turning points and participants", () => {
  const result = audit([
    event("e1", "El rival desafió a Mara.", 1, "introduced"),
    event("e2", "Mara perdió la llave.", 2, "obstructed"),
    event("e3", "El rival bloqueó la salida.", 3, "turning-point")
  ]);
  const summary = result.summaries[0];
  assert.equal(summary.developmentCount, 2);
  assert.equal(summary.obstacleCount, 1);
  assert.equal(summary.turningPointCount, 1);
  assert.deepEqual(summary.participantIds, ["mara", "rival"]);
});

test("reports an explicitly expected conflict with no later development only on complete coverage", () => {
  const introduced = event("e1", "El rival desafió a Mara.", 1, "introduced",
    { developmentExpectation: "expected-development" });
  assert.ok(audit([introduced]).signals.some(x => x.reason === "conflict-expected-development-not-observed"));
  assert.ok(!audit([introduced], { coverage: "partial" }).signals.some(
    x => x.reason === "conflict-expected-development-not-observed"));
});

test("does not flag optional or unknown development expectations", () => {
  const result = audit([
    event("e1", "El rival desafió a Mara.", 1, "introduced",
      { developmentExpectation: "optional-development" })
  ]);
  assert.ok(!result.signals.some(x => x.reason === "conflict-expected-development-not-observed"));
});

test("recognizes development after an introduction", () => {
  const result = audit([
    event("e1", "El rival desafió a Mara.", 1, "introduced",
      { developmentExpectation: "expected-development" }),
    event("e2", "Mara perdió la llave.", 2, "obstructed")
  ]);
  assert.ok(!result.signals.some(x => x.reason === "conflict-expected-development-not-observed"));
});

test("reports a resolution without prior development as a review signal", () => {
  const result = audit([
    event("e1", "El rival se retiró.", 1, "resolved")
  ]);
  assert.ok(result.signals.some(x => x.reason === "conflict-resolved-without-prior-development"));
});

test("does not report resolution without prior development when prior development exists", () => {
  const result = audit([
    event("e1", "El rival desafió a Mara.", 1, "introduced"),
    event("e2", "Mara perdió la llave.", 2, "obstructed"),
    event("e3", "El rival se retiró.", 3, "resolved")
  ]);
  assert.ok(!result.signals.some(x => x.reason === "conflict-resolved-without-prior-development"));
});

test("reports development after a declared resolution", () => {
  const result = audit([
    event("e1", "Mara perdió la llave.", 1, "obstructed"),
    event("e2", "El rival se retiró.", 2, "resolved"),
    event("e3", "El rival bloqueó la salida.", 3, "escalated")
  ]);
  assert.ok(result.signals.some(x => x.reason === "conflict-resumed-after-resolution"));
});

test("preserves intentional openness without treating it as abandonment", () => {
  const result = audit([
    event("e1", "El rival desafió a Mara.", 1, "introduced"),
    event("e2", "El rival se retiró.", 2, "intentionally-open")
  ]);
  assert.ok(!result.signals.some(x => x.reason === "conflict-explicitly-abandoned"));
});

test("reports explicit abandonment without guessing authorial intent", () => {
  const result = audit([
    event("e1", "El rival se retiró.", 1, "abandoned")
  ]);
  assert.ok(result.signals.some(x => x.reason === "conflict-explicitly-abandoned"));
});

test("reports consecutive explicitly stalled events at the configured threshold", () => {
  const result = audit([
    event("e1", "El rival desafió a Mara.", 1, "developed", { developmentEffect: "stalls" }),
    event("e2", "Mara perdió la llave.", 2, "developed", { developmentEffect: "stalls" }),
    event("e3", "El rival bloqueó la salida.", 3, "developed", { developmentEffect: "stalls" })
  ]);
  assert.ok(result.signals.some(x => x.reason === "conflict-stalled-across-events" && x.metric === 3));
});

test("does not report stall runs below threshold or interrupted by progress", () => {
  const result = audit([
    event("e1", "El rival desafió a Mara.", 1, "developed", { developmentEffect: "stalls" }),
    event("e2", "Mara perdió la llave.", 2, "developed", { developmentEffect: "advances" }),
    event("e3", "El rival bloqueó la salida.", 3, "developed", { developmentEffect: "stalls" })
  ]);
  assert.ok(!result.signals.some(x => x.reason === "conflict-stalled-across-events"));
});

test("excludes ambiguous events from counts and conclusions", () => {
  const result = audit([
    event("e1", "El rival desafió a Mara.", 1, "introduced"),
    event("e2", "Mara perdió la llave.", 2, "obstructed", { status: "ambiguous" })
  ]);
  assert.equal(result.indexedEvents, 1);
  assert.equal(result.excludedAmbiguousEvents, 1);
  assert.equal(result.summaries[0].developmentCount, 0);
});

test("validates exact snapshot evidence and event identity", () => {
  assert.throws(() => audit([event("e1", "El rival desafió a Mara.", 1, "introduced", {
    evidence: { ...ev("El rival desafió a Mara."), revision: 3 }
  })]), /evidencia no coincide/u);
  assert.throws(() => audit([event("e1", "El rival desafió a Mara.", 1, "introduced", {
    conflictId: " "
  })]), /conflictId/u);
});

test("validates enumerations, intensity, chronology and participant IDs", () => {
  assert.throws(() => audit([event("e1", "El rival desafió a Mara.", 1, "bad")]), /eventKind/u);
  assert.throws(() => audit([event("e1", "El rival desafió a Mara.", 1, "introduced", {
    intensity: 11
  })]), /intensity/u);
  assert.throws(() => audit([event("e1", "El rival desafió a Mara.", -1, "introduced")]), /chronologyOrder/u);
  assert.throws(() => audit([event("e1", "El rival desafió a Mara.", 1, "introduced", {
    participantIds: ["mara", "mara"]
  })]), /participantId duplicado/u);
});

test("rejects duplicate IDs, evidence ranges, chronology and conflicting roles", () => {
  assert.throws(() => audit([
    event("e1", "El rival desafió a Mara.", 1, "introduced"),
    event("e1", "Mara perdió la llave.", 2, "obstructed")
  ]), /eventId duplicado/u);
  assert.throws(() => audit([
    event("e1", "El rival desafió a Mara.", 1, "introduced"),
    event("e2", "El rival desafió a Mara.", 2, "obstructed")
  ]), /Evidencia duplicada/u);
  assert.throws(() => audit([
    event("e1", "El rival desafió a Mara.", 1, "introduced"),
    event("e2", "Mara perdió la llave.", 1, "obstructed")
  ]), /chronologyOrder duplicado/u);
  assert.throws(() => audit([
    event("e1", "El rival desafió a Mara.", 1, "introduced"),
    event("e2", "Mara perdió la llave.", 2, "obstructed", { conflictRole: "secondary" })
  ]), /conflictRole/u);
});

test("validates coverage, thresholds and resource limits", () => {
  assert.throws(() => audit([], { coverage: "unknown" }), /coverage/u);
  assert.throws(() => audit([], { stallThreshold: 1 }), /stallThreshold/u);
  assert.throws(() => auditNarrativeConflicts({ requestId: "x",
    snapshot: { ...snapshot, text: "x".repeat(2_000_001) },
    coverage: "partial", events: [] }), /2.000.000/u);
  assert.throws(() => auditNarrativeConflicts({ requestId: "x", snapshot,
    coverage: "partial", events: Array(10_001).fill(null) }), /10.000/u);
});

test("returns deterministic immutable results without mutating the input", () => {
  const events = [event("e1", "El rival desafió a Mara.", 1, "introduced")];
  const first = audit(events);
  assert.deepEqual(first, audit(events));
  assert.ok(Object.isFrozen(first));
  assert.ok(Object.isFrozen(first.summaries));
  assert.ok(Object.isFrozen(first.summaries[0].participantIds));
  assert.ok(Object.isFrozen(first.signals));
  assert.equal(events.length, 1);
});
