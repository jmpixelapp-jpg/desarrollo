import test from "node:test";
import assert from "node:assert/strict";
import { auditCharacterRelationshipProgression } from "../dist/index.js";

const text = "Ana confía en Bruno. Ana desconfía de Bruno. Ana perdona a Bruno. Ana rompe con Bruno.";
const snapshot = { projectId: "p", documentId: "d", revision: 4,
  language: "es", sourceFormat: "txt", text };
function evidence(excerpt, from = 0) {
  const start = text.indexOf(excerpt, from);
  assert.notEqual(start, -1);
  return { projectId: "p", documentId: "d", revision: 4,
    start, end: start + excerpt.length, excerpt };
}
function event(eventId, excerpt, overrides = {}, from = 0) {
  return { eventId, relationshipId: "ana-bruno", observerCharacterId: "ana",
    otherCharacterId: "bruno", timelineId: "main", chronologyOrder: 1,
    status: "supported", relationshipKind: "friendship",
    eventKind: "established", evidence: evidence(excerpt, from), ...overrides };
}
function audit(events) {
  return auditCharacterRelationshipProgression({ requestId: "relationship-audit", snapshot, events });
}

test("flags an explicitly changed relationship category with both passages", () => {
  const result = audit([
    event("friend", "Ana confía en Bruno.", { chronologyOrder: 1 }),
    event("enemy", "Ana desconfía de Bruno.", {
      chronologyOrder: 2, relationshipKind: "enmity", eventKind: "weakened"
    }, 21)
  ]);
  assert.equal(result.transitionsForReview[0].reason, "relationship-kind-changed");
  assert.equal(result.transitionsForReview[0].previousEventId, "friend");
});

test("flags a source-declared betrayal without calling it an error", () => {
  const result = audit([
    event("start", "Ana confía en Bruno.", { chronologyOrder: 1 }),
    event("betrayal", "Ana desconfía de Bruno.", {
      chronologyOrder: 2, eventKind: "betrayed"
    }, 21)
  ]);
  assert.equal(result.transitionsForReview[0].reason, "relationship-betrayal");
});

test("flags reconciliation as an editorial transition", () => {
  const result = audit([
    event("conflict", "Ana desconfía de Bruno.", { chronologyOrder: 1 }),
    event("reconcile", "Ana perdona a Bruno.", {
      chronologyOrder: 2, eventKind: "reconciled"
    }, 45)
  ]);
  assert.equal(result.transitionsForReview[0].reason, "relationship-reconciliation");
});

test("flags an explicit severance", () => {
  const result = audit([
    event("start", "Ana confía en Bruno.", { chronologyOrder: 1 }),
    event("end", "Ana rompe con Bruno.", {
      chronologyOrder: 2, eventKind: "severed"
    }, 66)
  ]);
  assert.equal(result.transitionsForReview[0].reason, "relationship-severed");
});

test("flags an explicit redefinition", () => {
  const result = audit([
    event("start", "Ana confía en Bruno.", { chronologyOrder: 1 }),
    event("redefine", "Ana desconfía de Bruno.", {
      chronologyOrder: 2, eventKind: "redefined"
    }, 21)
  ]);
  assert.equal(result.transitionsForReview[0].reason, "relationship-redefined");
});

test("does not flag unchanged strengthening or weakening as category changes", () => {
  const result = audit([
    event("start", "Ana confía en Bruno.", { chronologyOrder: 1 }),
    event("stronger", "Ana desconfía de Bruno.", {
      chronologyOrder: 2, eventKind: "strengthened"
    }, 21)
  ]);
  assert.deepEqual(result.transitionsForReview, []);
});

test("keeps each character perspective separate", () => {
  const result = audit([
    event("ana-view", "Ana confía en Bruno.", { chronologyOrder: 1 }),
    event("bruno-view", "Ana desconfía de Bruno.", {
      observerCharacterId: "bruno", otherCharacterId: "ana",
      relationshipId: "bruno-ana", chronologyOrder: 2
    }, 21)
  ]);
  assert.equal(result.indexedRelationships, 2);
  assert.deepEqual(result.transitionsForReview, []);
});

test("isolates relationship identities and timelines", () => {
  const result = audit([
    event("one", "Ana confía en Bruno.", { chronologyOrder: 1 }),
    event("other-id", "Ana desconfía de Bruno.", {
      relationshipId: "other", chronologyOrder: 2
    }, 21),
    event("other-time", "Ana perdona a Bruno.", {
      timelineId: "flashback", chronologyOrder: 2
    }, 45)
  ]);
  assert.equal(result.indexedRelationships, 3);
  assert.deepEqual(result.transitionsForReview, []);
});

test("does not infer relationship transitions from tied chronology or adjacent events", () => {
  const result = audit([
    event("before", "Ana confía en Bruno.", { chronologyOrder: 1 }),
    event("tie-a", "Ana desconfía de Bruno.", {
      chronologyOrder: 2, relationshipKind: "enmity", eventKind: "betrayed"
    }, 21),
    event("tie-b", "Ana perdona a Bruno.", {
      chronologyOrder: 2, relationshipKind: "friendship", eventKind: "reconciled"
    }, 45),
    event("after", "Ana rompe con Bruno.", {
      chronologyOrder: 3, relationshipKind: "enmity", eventKind: "severed"
    }, 66)
  ]);
  assert.equal(result.excludedUnorderedEventPairs, 3);
  assert.deepEqual(result.transitionsForReview, []);
  assert.ok(result.limitations.some(item => /mismo chronologyOrder/u.test(item)));
});

test("excludes ambiguous events", () => {
  const result = audit([
    event("supported", "Ana confía en Bruno.", { chronologyOrder: 1 }),
    event("ambiguous", "Ana desconfía de Bruno.", {
      status: "ambiguous", chronologyOrder: 2, eventKind: "betrayed"
    }, 21)
  ]);
  assert.equal(result.excludedAmbiguousEvents, 1);
  assert.deepEqual(result.transitionsForReview, []);
});

test("rejects self relationships, duplicate IDs and duplicate evidence", () => {
  assert.throws(() => audit([event("self", "Ana confía en Bruno.", {
    otherCharacterId: "ana"
  })]), /consigo mismo/u);
  assert.throws(() => audit([
    event("same", "Ana confía en Bruno."),
    event("same", "Ana desconfía de Bruno.", {}, 21)
  ]), /eventId duplicado/u);
  assert.throws(() => audit([
    event("one", "Ana confía en Bruno."),
    event("two", "Ana confía en Bruno.")
  ]), /Evidencia duplicada/u);
});

test("rejects evidence from another snapshot", () => {
  const item = evidence("Ana confía en Bruno.");
  assert.throws(() => audit([event("bad", "Ana confía en Bruno.", {
    evidence: { ...item, revision: 99 }
  })]), /snapshot exacto/u);
});

test("validates chronology, enums and event budget", () => {
  assert.throws(() => audit([event("bad", "Ana confía en Bruno.", {
    chronologyOrder: 1.5
  })]), /chronologyOrder/u);
  assert.throws(() => audit([event("negative", "Ana confía en Bruno.", {
    chronologyOrder: -1
  })]), /no negativo/u);
  assert.throws(() => audit([event("bad", "Ana confía en Bruno.", {
    relationshipKind: "sibling"
  })]), /relationshipKind o eventKind/u);
  assert.throws(() => audit(new Array(10_001)), /10.000/u);
});

test("returns deterministic immutable output", () => {
  const events = [
    event("start", "Ana confía en Bruno.", { chronologyOrder: 1 }),
    event("end", "Ana rompe con Bruno.", {
      chronologyOrder: 2, eventKind: "severed"
    }, 66)
  ];
  const result = audit(events);
  assert.deepEqual(result, audit(events));
  assert.ok(Object.isFrozen(result));
  assert.ok(Object.isFrozen(result.transitionsForReview));
  assert.ok(Object.isFrozen(result.transitionsForReview[0]));
});


test("rejects evidence offsets that split a UTF-16 surrogate pair", () => {
  const unicodeSnapshot = { ...snapshot, text: "😀" };
  const item = event("unicode", "Ana confía en Bruno.");
  item.evidence = { projectId: "p", documentId: "d", revision: 4,
    start: 1, end: 2, excerpt: String.fromCharCode(0xde00) };
  assert.throws(() => auditCharacterRelationshipProgression({
    requestId: "unicode-boundary", snapshot: unicodeSnapshot, events: [item]
  }), /snapshot exacto/u);
});

test("rejects duplicate event identifiers even when one event is ambiguous", () => {
  assert.throws(() => audit([
    event("same-id", "Ana confía en Bruno.", {
      status: "ambiguous", chronologyOrder: 1
    }),
    event("same-id", "Ana desconfía de Bruno.", {
      status: "supported", chronologyOrder: 2
    }, 21)
  ]), /eventId duplicado/u);
});


test("surfaces reciprocal relationship perspectives that differ at the same narrative order", () => {
  const result = audit([
    event("ana-view", "Ana confía en Bruno.", {
      relationshipId: "shared-ana-bruno", chronologyOrder: 7,
      relationshipKind: "friendship"
    }),
    event("bruno-view", "Ana desconfía de Bruno.", {
      relationshipId: "shared-ana-bruno", observerCharacterId: "bruno",
      otherCharacterId: "ana", chronologyOrder: 7,
      relationshipKind: "enmity"
    }, 21)
  ]);
  const divergence = result.transitionsForReview.find(item =>
    item.reason === "relationship-perspective-divergence");
  assert.ok(divergence);
  assert.equal(divergence.previousKind, "friendship");
  assert.equal(divergence.currentKind, "enmity");
  assert.equal(divergence.previousEvidence.excerpt, "Ana confía en Bruno.");
  assert.equal(divergence.currentEvidence.excerpt, "Ana desconfía de Bruno.");
});

test("does not compare reciprocal perspectives with different relationship IDs or chronology", () => {
  const differentIds = audit([
    event("ana-view", "Ana confía en Bruno.", {
      relationshipId: "ana-view", chronologyOrder: 7,
      relationshipKind: "friendship"
    }),
    event("bruno-view", "Ana desconfía de Bruno.", {
      relationshipId: "bruno-view", observerCharacterId: "bruno",
      otherCharacterId: "ana", chronologyOrder: 7,
      relationshipKind: "enmity"
    }, 21)
  ]);
  assert.ok(!differentIds.transitionsForReview.some(item =>
    item.reason === "relationship-perspective-divergence"));
  const differentOrders = audit([
    event("ana-view", "Ana confía en Bruno.", {
      relationshipId: "shared", chronologyOrder: 7,
      relationshipKind: "friendship"
    }),
    event("bruno-view", "Ana desconfía de Bruno.", {
      relationshipId: "shared", observerCharacterId: "bruno",
      otherCharacterId: "ana", chronologyOrder: 8,
      relationshipKind: "enmity"
    }, 21)
  ]);
  assert.ok(!differentOrders.transitionsForReview.some(item =>
    item.reason === "relationship-perspective-divergence"));
});
