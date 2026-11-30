import test from "node:test";
import assert from "node:assert/strict";
import { auditNarrativeSubplots } from "../dist/index.js";

const text = "La carta llegó al pueblo. El alcalde la ocultó. Años después, alguien la encontró. La historia terminó. La carta desapareció. El testigo regresó. La investigación comenzó de nuevo.";
const snapshot = { projectId: "p", documentId: "d", revision: 2,
  language: "es", sourceFormat: "txt", text };
function evidence(excerpt, from = 0) {
  const start = text.indexOf(excerpt, from);
  assert.notEqual(start, -1);
  return { projectId: "p", documentId: "d", revision: 2,
    start, end: start + excerpt.length, excerpt };
}
function event(id, kind, order, excerpt, overrides = {}) {
  return { eventId: id, threadId: "letter", timelineId: "main",
    threadKind: "mystery", eventKind: kind, status: "supported",
    chronologyOrder: order, evidence: evidence(excerpt), ...overrides };
}
function audit(events, coverage = "complete-document") {
  return auditNarrativeSubplots({ requestId: "subplots", snapshot, coverage, events });
}

test("summarizes a thread with introduction, development and resolution", () => {
  const result = audit([
    event("a", "introduced", 1, "La carta llegó al pueblo."),
    event("b", "advanced", 2, "El alcalde la ocultó."),
    event("c", "resolved", 3, "Años después, alguien la encontró.")
  ]);
  assert.equal(result.indexedThreads, 1);
  assert.equal(result.summaries[0].hasResolution, true);
  assert.equal(result.signals.length, 0);
});

test("reports a paused thread at document end only with complete coverage", () => {
  const paused = event("pause", "paused", 1, "El alcalde la ocultó.");
  assert.equal(audit([paused]).signals[0].reason, "thread-paused-at-document-end");
  assert.equal(audit([paused], "partial").signals.length, 0);
});

test("does not equate a pause with abandonment", () => {
  const result = audit([event("pause", "paused", 1, "El alcalde la ocultó.")]);
  assert.equal(result.summaries[0].hasExplicitAbandonment, false);
  assert.ok(!result.signals.some(item => item.reason === "thread-explicitly-abandoned"));
});

test("reports abandonment only when explicitly annotated", () => {
  const result = audit([event("abandoned", "abandoned", 1, "El alcalde la ocultó.")]);
  assert.ok(result.signals.some(item => item.reason === "thread-explicitly-abandoned"));
});

test("detects a thread reopened after explicit abandonment", () => {
  const result = audit([
    event("abandoned", "abandoned", 1, "La carta llegó al pueblo."),
    event("reopened", "advanced", 2, "El alcalde la ocultó.")
  ]);
  assert.ok(result.signals.some(item => item.reason === "thread-reopened-after-abandonment"));
});

test("detects advancement after an explicit resolution", () => {
  const result = audit([
    event("resolved", "resolved", 1, "La carta llegó al pueblo."),
    event("continued", "advanced", 2, "El alcalde la ocultó.")
  ]);
  assert.ok(result.signals.some(item => item.reason === "thread-resumed-after-resolution"));
});

test("audits every abandonment and resolution cycle instead of only the first", () => {
  const result = audit([
    event("abandon-1", "abandoned", 1, "La carta llegó al pueblo."),
    event("advance-1", "advanced", 2, "El alcalde la ocultó."),
    event("abandon-2", "abandoned", 3, "Años después, alguien la encontró."),
    event("advance-2", "advanced", 4, "La historia terminó."),
    event("resolve-2", "resolved", 5, "La carta desapareció."),
    event("advance-3", "advanced", 6, "El testigo regresó.")
  ]);
  assert.equal(result.signals.filter(x => x.reason === "thread-explicitly-abandoned").length, 2);
  assert.equal(result.signals.filter(x => x.reason === "thread-reopened-after-abandonment").length, 2);
  assert.equal(result.signals.filter(x => x.reason === "thread-resumed-after-resolution").length, 1);
  assert.deepEqual(
    result.signals.filter(x => x.reason === "thread-explicitly-abandoned").map(x => x.eventIds[0]),
    ["abandon-1", "abandon-2"]
  );
});

test("does not flag intentionally open or unknown terminal states", () => {
  const result = audit([
    event("open", "intentionally-open", 1, "La carta llegó al pueblo."),
    event("unknown", "unknown", 1, "El alcalde la ocultó.", {
      threadId: "other", evidence: evidence("El alcalde la ocultó.")
    })
  ]);
  assert.equal(result.signals.length, 0);
});

test("isolates distinct thread IDs and timelines", () => {
  const result = audit([
    event("one", "introduced", 1, "La carta llegó al pueblo."),
    event("two", "paused", 1, "El alcalde la ocultó.", {
      threadId: "other", timelineId: "alternate", evidence: evidence("El alcalde la ocultó.")
    })
  ]);
  assert.equal(result.indexedThreads, 2);
  assert.equal(result.summaries.length, 2);
});

test("excludes ambiguous events", () => {
  const result = audit([event("maybe", "paused", 1, "La carta llegó al pueblo.", { status: "ambiguous" })]);
  assert.equal(result.excludedAmbiguousEvents, 1);
  assert.equal(result.indexedEvents, 0);
  assert.equal(result.signals.length, 0);
});

test("validates exact evidence and snapshot revision", () => {
  assert.throws(() => audit([event("bad", "introduced", 1, "La carta llegó al pueblo.", {
    evidence: { ...evidence("La carta llegó al pueblo."), revision: 3 }
  })]), /snapshot/u);
});

test("validates identifiers, enums and chronology order", () => {
  assert.throws(() => audit([event("", "introduced", 1, "La carta llegó al pueblo.")]), /eventId/u);
  assert.throws(() => audit([event("bad", "invented", 1, "La carta llegó al pueblo.")]), /eventKind/u);
  assert.throws(() => audit([event("bad", "introduced", -1, "La carta llegó al pueblo.")]), /chronologyOrder/u);
  assert.throws(() => audit([event("bad", "introduced", 1.2, "La carta llegó al pueblo.")]), /chronologyOrder/u);
});

test("rejects duplicate event IDs, evidence ranges and chronology orders", () => {
  assert.throws(() => audit([
    event("same", "introduced", 1, "La carta llegó al pueblo."),
    event("same", "advanced", 2, "El alcalde la ocultó.")
  ]), /eventId duplicado/u);
  assert.throws(() => audit([
    event("one", "introduced", 1, "La carta llegó al pueblo."),
    event("two", "advanced", 2, "La carta llegó al pueblo.")
  ]), /Evidencia duplicada/u);
  assert.throws(() => audit([
    event("one", "introduced", 1, "La carta llegó al pueblo."),
    event("two", "advanced", 1, "El alcalde la ocultó.")
  ]), /chronologyOrder duplicado/u);
});

test("rejects thread kind changes within a timeline", () => {
  assert.throws(() => audit([
    event("one", "introduced", 1, "La carta llegó al pueblo."),
    event("two", "advanced", 2, "El alcalde la ocultó.", { threadKind: "goal" })
  ]), /threadKind/u);
});

test("validates coverage and input budgets", () => {
  assert.throws(() => auditNarrativeSubplots({
    requestId: "x", snapshot, coverage: "maybe", events: []
  }), /coverage/u);
  assert.throws(() => auditNarrativeSubplots({
    requestId: "x", snapshot: { ...snapshot, text: "x".repeat(2_000_001) },
    coverage: "partial", events: []
  }), /2.000.000/u);
  assert.throws(() => auditNarrativeSubplots({
    requestId: "x", snapshot, coverage: "partial", events: Array(10_001).fill(null)
  }), /10.000/u);
});

test("returns deterministic deeply frozen collections without mutating the snapshot", () => {
  const events = [event("pause", "paused", 1, "La carta llegó al pueblo.")];
  const first = audit(events);
  const second = audit(events);
  assert.deepEqual(first, second);
  assert.ok(Object.isFrozen(first));
  assert.ok(Object.isFrozen(first.summaries));
  assert.ok(Object.isFrozen(first.signals));
  assert.ok(Object.isFrozen(first.signals[0].evidence));
  assert.equal(snapshot.text, text);
});

test("sorts events by source chronology rather than text offset", () => {
  const result = audit([
    event("later", "paused", 20, "La carta llegó al pueblo."),
    event("earlier", "introduced", 10, "El alcalde la ocultó.")
  ]);
  assert.equal(result.summaries[0].firstEvent, "introduced");
  assert.equal(result.summaries[0].lastEvent, "paused");
});
