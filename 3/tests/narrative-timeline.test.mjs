import test from "node:test";
import assert from "node:assert/strict";
import { auditNarrativeTimeline } from "../dist/index.js";

const text = "La batalla terminó. Antes ocurrió la huida. Luego llegó la carta.";
const snapshot = { projectId: "p", documentId: "d", revision: 3,
  language: "es", sourceFormat: "txt", text };
function evidence(excerpt, from = 0) {
  const start = text.indexOf(excerpt, from);
  assert.notEqual(start, -1);
  return { projectId: "p", documentId: "d", revision: 3,
    start, end: start + excerpt.length, excerpt };
}
function event(assertionId, excerpt, chronologyOrder, overrides = {}, from = 0) {
  return { assertionId, timelineId: "main", status: "supported", chronologyOrder,
    evidence: evidence(excerpt, from), ...overrides };
}
function audit(events) {
  return auditNarrativeTimeline({ requestId: "timeline-test", snapshot, events });
}

test("detects a presentation order inversion without calling it an error", () => {
  const result = audit([
    event("battle-end", "La batalla terminó.", 3),
    event("escape", "Antes ocurrió la huida.", 2, {}, 20),
    event("letter", "Luego llegó la carta.", 4, {}, 43)
  ]);
  assert.equal(result.orderInversions.length, 1);
  assert.equal(result.orderInversions[0].earlierInNarrative.assertionId, "battle-end");
  assert.equal(result.orderInversions[0].laterInNarrative.assertionId, "escape");
  assert.equal(result.orderInversions[0].interpretation, "nonlinear-order-or-source-review");
});

test("does not report an inversion when narrative and chronology orders agree", () => {
  const result = audit([
    event("escape", "La batalla terminó.", 1),
    event("battle", "Antes ocurrió la huida.", 2, {}, 20)
  ]);
  assert.deepEqual(result.orderInversions, []);
});

test("does not compare independent timelines", () => {
  const result = audit([
    event("a", "La batalla terminó.", 9, { timelineId: "dream" }),
    event("b", "Antes ocurrió la huida.", 1, { timelineId: "memory" }, 20)
  ]);
  assert.deepEqual(result.orderInversions, []);
});

test("does not treat equal chronology positions as an inversion", () => {
  const result = audit([
    event("a", "La batalla terminó.", 2),
    event("b", "Antes ocurrió la huida.", 2, {}, 20)
  ]);
  assert.deepEqual(result.orderInversions, []);
});

test("excludes ambiguous events", () => {
  const result = audit([
    event("a", "La batalla terminó.", 3),
    event("b", "Antes ocurrió la huida.", 2, { status: "ambiguous" }, 20)
  ]);
  assert.equal(result.indexedEvents, 1);
  assert.equal(result.excludedAmbiguousEvents, 1);
  assert.deepEqual(result.orderInversions, []);
});

test("rejects duplicate assertion identities", () => {
  assert.throws(() => audit([
    event("same", "La batalla terminó.", 1),
    event("same", "Antes ocurrió la huida.", 2, {}, 20)
  ]), /assertionId duplicado/u);
});

test("rejects assertion identity collisions between ambiguous and supported events", () => {
  assert.throws(() => audit([
    event("same", "La batalla terminó.", 1, { status: "ambiguous" }),
    event("same", "Antes ocurrió la huida.", 2, {}, 20)
  ]), /assertionId duplicado en el lote temporal/u);
});

test("rejects evidence range collisions when one event is ambiguous", () => {
  assert.throws(() => audit([
    event("ambiguous", "La batalla terminó.", 1, { status: "ambiguous" }),
    event("supported", "La batalla terminó.", 2)
  ]), /Evidencia temporal duplicada/u);
});

test("rejects duplicate evidence ranges within one timeline", () => {
  assert.throws(() => audit([
    event("a", "La batalla terminó.", 1),
    event("b", "La batalla terminó.", 2)
  ]), /Evidencia temporal duplicada/u);
});

test("rejects foreign revisions and mismatched excerpts", () => {
  const base = evidence("La batalla terminó.");
  assert.throws(() => audit([event("a", "La batalla terminó.", 1, {
    evidence: { ...base, revision: 2 }
  })]), /snapshot exacto/u);
  assert.throws(() => audit([event("a", "La batalla terminó.", 1, {
    evidence: { ...base, excerpt: "otro texto" }
  })]), /snapshot exacto/u);
});

test("validates chronology order and identifiers", () => {
  assert.throws(() => audit([event("a", "La batalla terminó.", 1.5)]), /entero seguro no negativo/u);
  assert.throws(() => audit([event("a", "La batalla terminó.", -1)]), /entero seguro no negativo/u);
  assert.throws(() => audit([event(" ", "La batalla terminó.", 1)]), /assertionId/u);
  assert.throws(() => audit([event("a", "La batalla terminó.", 1, { timelineId: " " })]), /timelineId/u);
});

test("sorts inversion records deterministically and freezes output", () => {
  const events = [
    event("third", "Luego llegó la carta.", 4, {}, 43),
    event("first", "La batalla terminó.", 3),
    event("second", "Antes ocurrió la huida.", 2, {}, 20)
  ];
  const first = audit(events);
  assert.deepEqual(first, audit(events));
  assert.ok(Object.isFrozen(first));
  assert.ok(Object.isFrozen(first.orderInversions));
  assert.ok(Object.isFrozen(first.orderInversions[0]));
});

test("enforces the inversion output budget without truncating silently", () => {
  const excerpts = Array.from({ length: 143 }, (_, index) => "Evento" + index + ";");
  const longText = excerpts.join("");
  const longSnapshot = { ...snapshot, text: longText };
  let offset = 0;
  const events = excerpts.map((excerpt, index) => {
    const start = offset;
    offset += excerpt.length;
    return {
      assertionId: "event-" + index,
      timelineId: "main",
      status: "supported",
      chronologyOrder: excerpts.length - index,
      evidence: { projectId: "p", documentId: "d", revision: 3,
        start, end: start + excerpt.length, excerpt }
    };
  });
  assert.throws(() => auditNarrativeTimeline({
    requestId: "timeline-budget", snapshot: longSnapshot, events
  }), /límite de 10.000 inversiones/u);
});

test("fast-paths a fully ordered timeline", () => {
  const result = audit([
    event("a", "La batalla terminó.", 0),
    event("b", "Antes ocurrió la huida.", 1, {}, 20),
    event("c", "Luego llegó la carta.", 2, {}, 43)
  ]);
  assert.deepEqual(result.orderInversions, []);
});

test("enforces the event budget", () => {
  assert.throws(() => audit(new Array(10_001)), /10.000/u);
});
