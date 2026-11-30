import test from "node:test";
import assert from "node:assert/strict";
import { auditNarrativePerspectives } from "../dist/index.js";

const text = "La puerta guarda el secreto. Una sombra deja una pista. El narrador oculta la clave. El lector descubre la verdad. Mara menciona la clave. Luis revela el secreto.";
const snapshot = { projectId: "p", documentId: "d", revision: 1,
  language: "es", sourceFormat: "txt", text };
function evidence(excerpt, from = 0) {
  const start = text.indexOf(excerpt, from);
  assert.notEqual(start, -1);
  return { projectId: "p", documentId: "d", revision: 1,
    start, end: start + excerpt.length, excerpt };
}
function event(eventId, excerpt, overrides = {}, from = 0) {
  return { eventId, perspectiveId: "reader", perspectiveKind: "reader",
    informationId: "hidden-key", timelineId: "main", chronologyOrder: 1,
    status: "supported", eventKind: "concealed",
    evidence: evidence(excerpt), ...overrides };
}
function audit(events) {
  return auditNarrativePerspectives({ requestId: "perspective-audit", snapshot, events });
}

test("flags a reference only after explicit concealment and before reveal", () => {
  const result = audit([
    event("conceal", "La puerta guarda el secreto.", { chronologyOrder: 1 }),
    event("hint", "Una sombra deja una pista.", {
      eventKind: "hinted", chronologyOrder: 2
    }, 32),
    event("reference", "El lector descubre la verdad.", {
      eventKind: "referenced", chronologyOrder: 3
    }, 97),
    event("reveal", "Luis revela el secreto.", {
      eventKind: "revealed", chronologyOrder: 4
    }, 135)
  ]);
  assert.equal(result.reviewItems.length, 1);
  assert.equal(result.reviewItems[0].reason, "referenced-while-explicitly-concealed");
  assert.equal(result.reviewItems[0].concealmentEventId, "conceal");
  assert.equal(result.reviewItems[0].evidence.excerpt, "El lector descubre la verdad.");
});

test("a hint does not end explicit concealment", () => {
  const result = audit([
    event("conceal", "La puerta guarda el secreto.", { chronologyOrder: 1 }),
    event("hint", "Una sombra deja una pista.", {
      eventKind: "hinted", chronologyOrder: 2
    }, 32),
    event("reference", "Mara menciona la clave.", {
      eventKind: "referenced", chronologyOrder: 3,
      perspectiveKind: "character", perspectiveId: "mara"
    }, 135)
  ]);
  assert.equal(result.reviewItems.length, 0);
});

test("does not flag references after the perspective has received a reveal", () => {
  const result = audit([
    event("conceal", "La puerta guarda el secreto.", { chronologyOrder: 1 }),
    event("reveal", "Luis revela el secreto.", {
      eventKind: "revealed", chronologyOrder: 2
    }, 135),
    event("reference", "El lector descubre la verdad.", {
      eventKind: "referenced", chronologyOrder: 3
    }, 97)
  ]);
  assert.deepEqual(result.reviewItems, []);
  assert.equal(result.firstReveals.length, 1);
  assert.equal(result.firstReveals[0].eventId, "reveal");
});

test("does not infer concealment or ignorance from a missing concealment event", () => {
  const result = audit([
    event("reference", "El lector descubre la verdad.", {
      eventKind: "referenced", chronologyOrder: 3
    }, 97)
  ]);
  assert.deepEqual(result.reviewItems, []);
});

test("keeps reader, narrator and character perspectives independent", () => {
  const result = audit([
    event("reader-conceal", "La puerta guarda el secreto.", { chronologyOrder: 1 }),
    event("reader-reference", "El lector descubre la verdad.", {
      eventKind: "referenced", chronologyOrder: 2
    }, 97),
    event("character-reveal", "Mara menciona la clave.", {
      perspectiveKind: "character", perspectiveId: "mara",
      eventKind: "revealed", chronologyOrder: 1
    }, 135),
    event("narrator-hint", "Una sombra deja una pista.", {
      perspectiveKind: "narrator", perspectiveId: "omniscient",
      eventKind: "hinted", chronologyOrder: 1
    }, 32)
  ]);
  assert.equal(result.indexedPerspectives, 3);
  assert.equal(result.reviewItems.length, 1);
  assert.equal(result.reviewItems[0].perspectiveKind, "reader");
  assert.equal(result.firstReveals.length, 1);
  assert.equal(result.firstReveals[0].perspectiveId, "mara");
});

test("does not mix information identities or timelines", () => {
  const result = audit([
    event("conceal", "La puerta guarda el secreto.", { chronologyOrder: 1 }),
    event("other-secret", "El lector descubre la verdad.", {
      eventKind: "referenced", informationId: "other-secret", chronologyOrder: 2
    }, 97),
    event("other-timeline", "Mara menciona la clave.", {
      eventKind: "referenced", timelineId: "flashback", chronologyOrder: 2
    }, 135)
  ]);
  assert.deepEqual(result.reviewItems, []);
});

test("does not infer order when concealment and reference are tied", () => {
  const result = audit([
    event("conceal", "La puerta guarda el secreto.", { chronologyOrder: 4 }),
    event("reference", "El lector descubre la verdad.", {
      eventKind: "referenced", chronologyOrder: 4
    }, 97)
  ]);
  assert.deepEqual(result.reviewItems, []);
  assert.equal(result.excludedUnorderedEvents, 2);
});

test("does not infer order when reveal and reference are tied", () => {
  const result = audit([
    event("conceal", "La puerta guarda el secreto.", { chronologyOrder: 1 }),
    event("reveal", "Luis revela el secreto.", {
      eventKind: "revealed", chronologyOrder: 4
    }, 135),
    event("reference", "El lector descubre la verdad.", {
      eventKind: "referenced", chronologyOrder: 4
    }, 97)
  ]);
  assert.deepEqual(result.reviewItems, []);
  assert.ok(result.excludedUnorderedEvents >= 2);
});

test("counts a tied reveal and reference as unordered without prior concealment", () => {
  const result = audit([
    event("reveal", "Luis revela el secreto.", {
      eventKind: "revealed", chronologyOrder: 4
    }),
    event("reference", "El lector descubre la verdad.", {
      eventKind: "referenced", chronologyOrder: 4
    }, 85)
  ]);
  assert.deepEqual(result.reviewItems, []);
  assert.equal(result.excludedUnorderedEvents, 2);
});

test("an unordered conceal-and-reveal transition leaves no inferred state", () => {
  const result = audit([
    event("conceal", "La puerta guarda el secreto.", { chronologyOrder: 3 }),
    event("reveal", "Luis revela el secreto.", {
      eventKind: "revealed", chronologyOrder: 3
    }, 135),
    event("reference", "El lector descubre la verdad.", {
      eventKind: "referenced", chronologyOrder: 4
    }, 97)
  ]);
  assert.deepEqual(result.reviewItems, []);
});

test("counts each event once when concealment, reveal and reference share an order", () => {
  const result = audit([
    event("conceal-first", "La puerta guarda el secreto.", { chronologyOrder: 1 }),
    event("conceal-tied", "Una sombra deja una pista.", { chronologyOrder: 4 }, 29),
    event("reveal-tied", "Luis revela el secreto.", {
      eventKind: "revealed", chronologyOrder: 4
    }, 139),
    event("reference-tied", "El lector descubre la verdad.", {
      eventKind: "referenced", chronologyOrder: 4
    }, 85)
  ]);
  assert.deepEqual(result.reviewItems, []);
  assert.equal(result.excludedUnorderedEvents, 3);
});

test("excludes ambiguous events but validates duplicate IDs across them", () => {
  const result = audit([event("ambiguous", "La puerta guarda el secreto.", {
    status: "ambiguous"
  })]);
  assert.equal(result.indexedEvents, 0);
  assert.equal(result.excludedAmbiguousEvents, 1);
  assert.throws(() => audit([
    event("same", "La puerta guarda el secreto.", { status: "ambiguous" }),
    event("same", "Una sombra deja una pista.", {
      eventKind: "hinted"
    }, 32)
  ]), /eventId duplicado/u);
});

test("validates chronology, evidence and perspective identity", () => {
  assert.throws(() => audit([event("negative", "La puerta guarda el secreto.", {
    chronologyOrder: -1
  })]), /no negativo/u);
  assert.throws(() => audit([event("bad-evidence", "La puerta guarda el secreto.", {
    evidence: { ...evidence("La puerta guarda el secreto."), revision: 9 }
  })]), /snapshot exacto/u);
  assert.throws(() => audit([
    event("reader", "La puerta guarda el secreto."),
    event("mara", "Una sombra deja una pista.", {
      perspectiveKind: "character", perspectiveId: "reader", eventKind: "hinted"
    }, 32)
  ]), /no puede cambiar/u);
});

test("preserves all first reveals tied at the earliest chronology order", () => {
  const result = audit([
    event("reveal-a", "La puerta guarda el secreto.", {
      eventKind: "revealed", chronologyOrder: 2
    }),
    event("reveal-b", "Una sombra deja una pista.", {
      eventKind: "revealed", chronologyOrder: 2
    }, 32),
    event("reveal-later", "Luis revela el secreto.", {
      eventKind: "revealed", chronologyOrder: 3
    }, 135)
  ]);
  assert.deepEqual(result.firstReveals.map(item => item.eventId), ["reveal-a", "reveal-b"]);
});

test("returns deterministic immutable output", () => {
  const events = [
    event("conceal", "La puerta guarda el secreto.", { chronologyOrder: 1 }),
    event("reference", "El lector descubre la verdad.", {
      eventKind: "referenced", chronologyOrder: 2
    }, 97)
  ];
  const first = audit(events);
  assert.deepEqual(first, audit(events));
  assert.ok(Object.isFrozen(first));
  assert.ok(Object.isFrozen(first.reviewItems));
  assert.ok(Object.isFrozen(first.reviewItems[0]));
});
