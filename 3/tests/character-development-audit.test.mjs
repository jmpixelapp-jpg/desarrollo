import test from "node:test";
import assert from "node:assert/strict";
import { auditCharacterDevelopment } from "../dist/index.js";

const text = "Mara valora la honestidad. Mara desafía su miedo. Mara abandona su principio. Mara acepta su cambio.";
const snapshot = { projectId: "p", documentId: "d", revision: 5,
  language: "es", sourceFormat: "txt", text };
function evidence(excerpt, from = 0) {
  const start = text.indexOf(excerpt, from);
  assert.notEqual(start, -1);
  return { projectId: "p", documentId: "d", revision: 5,
    start, end: start + excerpt.length, excerpt };
}
function event(eventId, excerpt, overrides = {}, from = 0) {
  return { eventId, characterId: "mara", aspectId: "honesty",
    aspectKind: "value", timelineId: "main", chronologyOrder: 1,
    status: "supported", eventKind: "introduced",
    evidence: evidence(excerpt, from), ...overrides };
}
function audit(events) {
  return auditCharacterDevelopment({ requestId: "development-review", snapshot, events });
}

test("flags an explicitly challenged personal aspect", () => {
  const result = audit([
    event("start", "Mara valora la honestidad.", { chronologyOrder: 1 }),
    event("challenge", "Mara desafía su miedo.", {
      aspectId: "fear", aspectKind: "fear", eventKind: "challenged", chronologyOrder: 2
    }, 27)
  ]);
  assert.equal(result.transitionsForReview.length, 0);
  const sameAspect = audit([
    event("start", "Mara valora la honestidad.", { chronologyOrder: 1 }),
    event("challenge", "Mara desafía su miedo.", {
      eventKind: "challenged", chronologyOrder: 2
    }, 27)
  ]);
  assert.equal(sameAspect.transitionsForReview[0].reason, "character-aspect-challenged");
});

test("flags explicit change, reversal, abandonment, embrace and resolution", () => {
  const cases = [
    ["changed", "character-aspect-changed"],
    ["reversed", "character-aspect-reversed"],
    ["abandoned", "character-aspect-abandoned"],
    ["embraced", "character-aspect-embraced"],
    ["resolved", "character-aspect-resolved"]
  ];
  for (const [eventKind, reason] of cases) {
    const result = audit([
      event("before", "Mara valora la honestidad.", { chronologyOrder: 1 }),
      event("after", "Mara abandona su principio.", {
        eventKind, chronologyOrder: 2
      }, 0)
    ]);
    assert.equal(result.transitionsForReview[0].reason, reason);
  }
});

test("flags an aspect category change for the same stable identity", () => {
  const result = audit([
    event("before", "Mara valora la honestidad.", { chronologyOrder: 1 }),
    event("after", "Mara abandona su principio.", {
      aspectKind: "principle", eventKind: "reinforced", chronologyOrder: 2
    }, 0)
  ]);
  assert.equal(result.transitionsForReview[0].reason, "character-aspect-kind-changed");
});

test("does not flag introduction or reinforcement alone", () => {
  const result = audit([
    event("first", "Mara valora la honestidad.", { chronologyOrder: 1 }),
    event("second", "Mara abandona su principio.", {
      eventKind: "reinforced", chronologyOrder: 2
    }, 0)
  ]);
  assert.deepEqual(result.transitionsForReview, []);
});

test("isolates characters, aspects and timelines", () => {
  const result = audit([
    event("one", "Mara valora la honestidad.", { chronologyOrder: 1 }),
    event("other-character", "Mara desafía su miedo.", {
      characterId: "lia", chronologyOrder: 2
    }, 27),
    event("other-aspect", "Mara abandona su principio.", {
      aspectId: "courage", chronologyOrder: 2
    }, 0),
    event("other-timeline", "Mara acepta su cambio.", {
      timelineId: "flashback", chronologyOrder: 2
    }, 0)
  ]);
  assert.equal(result.indexedAspects, 4);
  assert.deepEqual(result.transitionsForReview, []);
});

test("excludes ambiguous events from progression", () => {
  const result = audit([
    event("supported", "Mara valora la honestidad.", { chronologyOrder: 1 }),
    event("ambiguous", "Mara abandona su principio.", {
      status: "ambiguous", eventKind: "abandoned", chronologyOrder: 2
    }, 0)
  ]);
  assert.equal(result.excludedAmbiguousEvents, 1);
  assert.deepEqual(result.transitionsForReview, []);
});

test("rejects duplicate IDs and evidence ranges", () => {
  assert.throws(() => audit([
    event("same", "Mara valora la honestidad."),
    event("same", "Mara desafía su miedo.", {}, 27)
  ]), /eventId duplicado/u);
  assert.throws(() => audit([
    event("one", "Mara valora la honestidad."),
    event("two", "Mara valora la honestidad.")
  ]), /Evidencia duplicada/u);
});

test("rejects evidence outside the exact snapshot", () => {
  const item = evidence("Mara valora la honestidad.");
  assert.throws(() => audit([event("bad", "Mara valora la honestidad.", {
    evidence: { ...item, revision: 44 }
  })]), /snapshot exacto/u);
});

test("validates chronology and enumerations", () => {
  assert.throws(() => audit([event("bad", "Mara valora la honestidad.", {
    chronologyOrder: 2.25
  })]), /chronologyOrder/u);
  assert.throws(() => audit([event("negative", "Mara valora la honestidad.", {
    chronologyOrder: -1
  })]), /no negativo/u);
  assert.throws(() => audit([event("bad", "Mara valora la honestidad.", {
    aspectKind: "mood-swing"
  })]), /aspectKind o eventKind/u);
});

test("rejects malformed event records and excessive input", () => {
  assert.throws(() => audit([null]), /objeto/u);
  assert.throws(() => audit(new Array(10_001)), /10.000/u);
});

test("orders events by source chronology rather than text position", () => {
  const result = audit([
    event("later-in-story", "Mara abandona su principio.", {
      chronologyOrder: 20, eventKind: "abandoned"
    }, 0),
    event("earlier-in-story", "Mara valora la honestidad.", {
      chronologyOrder: 10
    })
  ]);
  assert.equal(result.transitionsForReview[0].previousEventId, "earlier-in-story");
  assert.equal(result.transitionsForReview[0].currentEventId, "later-in-story");
});

test("returns deterministic deeply frozen review output", () => {
  const events = [
    event("before", "Mara valora la honestidad.", { chronologyOrder: 1 }),
    event("after", "Mara abandona su principio.", {
      eventKind: "abandoned", chronologyOrder: 2
    }, 0)
  ];
  const result = audit(events);
  assert.deepEqual(result, audit(events));
  assert.ok(Object.isFrozen(result));
  assert.ok(Object.isFrozen(result.transitionsForReview));
  assert.ok(Object.isFrozen(result.transitionsForReview[0]));
  assert.ok(Object.isFrozen(result.transitionsForReview[0].previousEvidence));
});

test("keeps the manuscript unchanged and preserves both evidence excerpts", () => {
  const before = snapshot.text;
  const result = audit([
    event("before", "Mara valora la honestidad.", { chronologyOrder: 1 }),
    event("after", "Mara abandona su principio.", {
      eventKind: "abandoned", chronologyOrder: 2
    }, 0)
  ]);
  assert.equal(snapshot.text, before);
  assert.equal(result.transitionsForReview[0].previousEvidence.excerpt,
    "Mara valora la honestidad.");
  assert.equal(result.transitionsForReview[0].currentEvidence.excerpt,
    "Mara abandona su principio.");
});


test("does not infer development transitions across tied chronology groups", () => {
  const result = audit([
    event("before", "Mara valora la honestidad.", {
      chronologyOrder: 1
    }),
    event("tie-a", "Mara desafía su miedo.", {
      chronologyOrder: 2, eventKind: "challenged"
    }, 27),
    event("tie-b", "Mara abandona su principio.", {
      chronologyOrder: 2, eventKind: "abandoned"
    }),
    event("after", "Mara acepta su cambio.", {
      chronologyOrder: 3, eventKind: "changed"
    })
  ]);
  assert.equal(result.excludedUnorderedEventPairs, 3);
  assert.deepEqual(result.transitionsForReview, []);
  assert.ok(result.limitations.some(item => /mismo chronologyOrder/u.test(item)));
});

test("rejects evidence offsets that split a UTF-16 surrogate pair", () => {
  const unicodeSnapshot = { ...snapshot, text: "😀" };
  const item = event("unicode", "Mara valora la honestidad.");
  item.evidence = { projectId: "p", documentId: "d", revision: 5,
    start: 1, end: 2, excerpt: String.fromCharCode(0xde00) };
  assert.throws(() => auditCharacterDevelopment({
    requestId: "unicode-boundary", snapshot: unicodeSnapshot, events: [item]
  }), /snapshot exacto/u);
});

test("rejects duplicate event identifiers even when one event is ambiguous", () => {
  assert.throws(() => audit([
    event("same-id", "Mara valora la honestidad.", {
      status: "ambiguous", chronologyOrder: 1
    }),
    event("same-id", "Mara desafía su miedo.", {
      status: "supported", chronologyOrder: 2
    }, 27)
  ]), /eventId duplicado/u);
});


test("uses locale-independent UTF-16 ordinal ordering for character IDs", () => {
  const characters = ["ä", "a", "Z"];
  const events = [];
  for (const characterId of characters) {
    events.push(
      event(characterId + "-before", "Mara valora la honestidad.", {
        characterId, chronologyOrder: 1
      }),
      event(characterId + "-after", "Mara abandona su principio.", {
        characterId, chronologyOrder: 2, eventKind: "changed"
      }, 0)
    );
  }
  const result = audit(events);
  assert.deepEqual(result.transitionsForReview.map(item => item.characterId),
    ["Z", "a", "ä"]);
});
