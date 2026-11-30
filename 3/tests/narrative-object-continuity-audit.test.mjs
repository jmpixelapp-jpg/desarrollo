import test from "node:test";
import assert from "node:assert/strict";
import { auditNarrativeObjectContinuity } from "../dist/index.js";

const text = "La llave aparece. Ana pierde la llave. Ana encuentra la llave. Ana usa la llave. La llave se destruye.";
const snapshot = { projectId: "p", documentId: "d", revision: 1,
  language: "es", sourceFormat: "txt", text };
function evidence(excerpt, from = 0) {
  const start = text.indexOf(excerpt, from);
  assert.notEqual(start, -1);
  return { projectId: "p", documentId: "d", revision: 1,
    start, end: start + excerpt.length, excerpt };
}
function event(eventId, excerpt, overrides = {}, from = 0) {
  return { eventId, objectId: "key", timelineId: "main",
    chronologyOrder: 1, status: "supported", eventKind: "introduced",
    evidence: evidence(excerpt, from), ...overrides };
}
function audit(events) {
  return auditNarrativeObjectContinuity({ requestId: "object-continuity", snapshot, events });
}

test("flags use while an object remains explicitly lost", () => {
  const result = audit([
    event("lost", "Ana pierde la llave.", { eventKind: "lost", chronologyOrder: 1 }),
    event("use", "Ana usa la llave.", { eventKind: "used", chronologyOrder: 2 })
  ]);
  assert.equal(result.reviewItems[0].reason, "object-used-while-lost");
  assert.equal(result.reviewItems[0].relatedEventId, "lost");
});

test("a found event restores availability after a loss", () => {
  const result = audit([
    event("lost", "Ana pierde la llave.", { eventKind: "lost", chronologyOrder: 1 }),
    event("found", "Ana encuentra la llave.", { eventKind: "found", chronologyOrder: 2 }),
    event("use", "Ana usa la llave.", { eventKind: "used", chronologyOrder: 3 })
  ]);
  assert.deepEqual(result.reviewItems, []);
});

test("flags use after destruction and later reappearance for review", () => {
  const result = audit([
    event("destroyed", "La llave se destruye.", { eventKind: "destroyed", chronologyOrder: 1 }),
    event("found", "Ana encuentra la llave.", { eventKind: "found", chronologyOrder: 2 }),
    event("use", "Ana usa la llave.", { eventKind: "used", chronologyOrder: 3 })
  ]);
  assert.deepEqual(result.reviewItems.map(item => item.reason), [
    "object-found-after-destruction",
    "object-used-after-destruction"
  ]);
  assert.equal(result.reviewItems[1].relatedEventId, "destroyed");
});

test("only an explicit repair restores availability after destruction", () => {
  const result = audit([
    event("destroyed", "La llave se destruye.", { eventKind: "destroyed", chronologyOrder: 1 }),
    event("found", "Ana encuentra la llave.", { eventKind: "found", chronologyOrder: 2 }),
    event("repaired", "Ana usa la llave.", { eventKind: "repaired", chronologyOrder: 3 }),
    event("use", "La llave aparece.", { eventKind: "used", chronologyOrder: 4 })
  ]);
  assert.deepEqual(result.reviewItems.map(item => item.reason), [
    "object-found-after-destruction"
  ]);
});

test("a later loss cannot erase a prior destruction before recovery", () => {
  const result = audit([
    event("destroyed", "La llave se destruye.", { eventKind: "destroyed", chronologyOrder: 1 }),
    event("lost", "Ana pierde la llave.", { eventKind: "lost", chronologyOrder: 2 }),
    event("found", "Ana encuentra la llave.", { eventKind: "found", chronologyOrder: 3 }),
    event("use", "Ana usa la llave.", { eventKind: "used", chronologyOrder: 4 })
  ]);
  assert.deepEqual(result.reviewItems.map(item => item.reason), [
    "object-found-after-destruction",
    "object-used-after-destruction"
  ]);
  assert.equal(result.reviewItems[1].relatedEventId, "destroyed");
});

test("a later loss cannot downgrade destruction for subsequent use", () => {
  const result = audit([
    event("destroyed", "La llave se destruye.", { eventKind: "destroyed", chronologyOrder: 1 }),
    event("lost", "Ana pierde la llave.", { eventKind: "lost", chronologyOrder: 2 }),
    event("use", "Ana usa la llave.", { eventKind: "used", chronologyOrder: 3 })
  ]);
  assert.equal(result.reviewItems.length, 1);
  assert.equal(result.reviewItems[0].reason, "object-used-after-destruction");
  assert.equal(result.reviewItems[0].relatedEventId, "destroyed");
});

test("isolates stable object identities and timelines", () => {
  const result = audit([
    event("lost", "Ana pierde la llave.", { eventKind: "lost", chronologyOrder: 1 }),
    event("other-object", "Ana usa la llave.", {
      objectId: "copy", eventKind: "used", chronologyOrder: 2
    }),
    event("other-timeline", "Ana usa la llave.", {
      timelineId: "flashback", eventKind: "used", chronologyOrder: 2
    })
  ]);
  assert.deepEqual(result.reviewItems, []);
  assert.equal(result.indexedObjects, 2);
});

test("excludes ambiguous events and tied chronology", () => {
  const ambiguous = audit([
    event("lost", "Ana pierde la llave.", {
      status: "ambiguous", eventKind: "lost", chronologyOrder: 1
    }),
    event("use", "Ana usa la llave.", { eventKind: "used", chronologyOrder: 2 })
  ]);
  assert.equal(ambiguous.excludedAmbiguousEvents, 1);
  assert.deepEqual(ambiguous.reviewItems, []);

  const tied = audit([
    event("lost", "Ana pierde la llave.", { eventKind: "lost", chronologyOrder: 1 }),
    event("found-a", "Ana encuentra la llave.", { eventKind: "found", chronologyOrder: 2 }),
    event("found-b", "La llave aparece.", { eventKind: "found", chronologyOrder: 2 }, 0),
    event("use", "Ana usa la llave.", { eventKind: "used", chronologyOrder: 3 })
  ]);
  assert.equal(tied.excludedUnorderedEvents, 2);
  assert.equal(tied.reviewItems.length, 1);
  assert.equal(tied.reviewItems[0].reason, "object-used-while-lost");
});

test("validates duplicate IDs, evidence, identifiers and event budget", () => {
  assert.throws(() => audit([
    event("same", "Ana pierde la llave.", { eventKind: "lost" }),
    event("same", "Ana usa la llave.", { eventKind: "used" })
  ]), /eventId duplicado/u);
  assert.throws(() => audit([event("bad", "Ana usa la llave.", {
    evidence: { ...evidence("Ana usa la llave."), revision: 2 }
  })]), /snapshot exacto/u);
  assert.throws(() => audit([event("bad", "Ana usa la llave.", {
    objectId: " "
  })]), /objectId/u);
  assert.throws(() => audit(new Array(10_001)), /10.000/u);
});

test("rejects evidence offsets splitting a Unicode surrogate pair", () => {
  const unicodeSnapshot = { ...snapshot, text: "😀" };
  const invalid = event("unicode", "Ana usa la llave.");
  invalid.evidence = { projectId: "p", documentId: "d", revision: 1,
    start: 1, end: 2, excerpt: String.fromCharCode(0xde00) };
  assert.throws(() => auditNarrativeObjectContinuity({
    requestId: "unicode", snapshot: unicodeSnapshot, events: [invalid]
  }), /snapshot exacto/u);
});

test("returns deterministic immutable reports", () => {
  const events = [
    event("lost", "Ana pierde la llave.", { eventKind: "lost", chronologyOrder: 1 }),
    event("use", "Ana usa la llave.", { eventKind: "used", chronologyOrder: 2 })
  ];
  const result = audit(events);
  assert.deepEqual(result, audit(events));
  assert.ok(Object.isFrozen(result));
  assert.ok(Object.isFrozen(result.reviewItems));
  assert.ok(Object.isFrozen(result.reviewItems[0]));
});
