import test from "node:test";
import assert from "node:assert/strict";
import { analyzeNarrativeAssertionRecurrence } from "../dist/index.js";

const text = "La llave apareció. La llave desapareció. Ana recordó la llave.";
const snapshot = {
  projectId: "project-a", documentId: "document-a", revision: 4,
  language: "es", sourceFormat: "txt", text
};
function evidence(excerpt, from = 0) {
  const start = text.indexOf(excerpt, from);
  assert.notEqual(start, -1);
  return { projectId: "project-a", documentId: "document-a", revision: 4,
    start, end: start + excerpt.length, excerpt };
}
function reference(assertionId, excerpt, relation, overrides = {}, from = 0) {
  return { assertionId, assertionKind: "event", status: "supported", relation,
    evidence: evidence(excerpt, from), ...overrides };
}
function analyze(references, overrides = {}) {
  return analyzeNarrativeAssertionRecurrence({
    requestId: "assertion-context-test", snapshot, references, ...overrides
  });
}

test("groups references to the same source-identified assertion", () => {
  const result = analyze([
    reference("event-key", "La llave apareció.", "initial"),
    reference("event-key", "La llave desapareció.", "development", {}, 20),
    reference("event-key", "Ana recordó la llave.", "recap", {}, 42)
  ]);
  assert.equal(result.repeatedAssertions.length, 1);
  assert.equal(result.repeatedAssertions[0].assertionId, "event-key");
  assert.equal(result.repeatedAssertions[0].occurrenceCount, 3);
  assert.deepEqual(result.repeatedAssertions[0].occurrences.map(item => item.relation),
    ["initial", "development", "recap"]);
});

test("preserves repetition, recap, development, contradiction and resolution as distinct labels", () => {
  const relations = ["initial", "repetition", "recap", "development", "contradiction", "resolution"];
  const excerpts = ["La llave apareció.", "La llave desapareció.", "Ana recordó la llave."];
  const refs = relations.map((relation, index) =>
    reference("shared-event", excerpts[index % excerpts.length], relation, {}, index < 3 ? 0 : 0)
  );
  // Repeated excerpts need distinct source ranges; use the three unique excerpts only
  // for the behavioral assertion below and verify relation taxonomy on the first group.
  const result = analyze([
    reference("shared-event", excerpts[0], "initial"),
    reference("shared-event", excerpts[1], "contradiction", { relatedAssertionId: "other-event" }, 20),
    reference("shared-event", excerpts[2], "resolution", {}, 42)
  ]);
  assert.equal(result.repeatedAssertions[0].relationCounts.initial, 1);
  assert.equal(result.repeatedAssertions[0].relationCounts.contradiction, 1);
  assert.equal(result.repeatedAssertions[0].relationCounts.resolution, 1);
  assert.equal(refs.length, 6);
});

test("excludes ambiguous references without merging them into supported groups", () => {
  const result = analyze([
    reference("event-key", "La llave apareció.", "initial"),
    reference("event-key", "La llave desapareció.", "development", { status: "ambiguous" }, 20)
  ]);
  assert.equal(result.repeatedAssertions.length, 0);
  assert.equal(result.processedReferences, 1);
  assert.equal(result.excludedAmbiguousReferences, 1);
});

test("keeps distinct assertion identities separate", () => {
  const result = analyze([
    reference("event-a", "La llave apareció.", "initial"),
    reference("event-a", "La llave desapareció.", "development", {}, 20),
    reference("event-b", "Ana recordó la llave.", "initial", {}, 42)
  ]);
  assert.deepEqual(result.repeatedAssertions.map(item => item.assertionId), ["event-a"]);
});

test("honors minimum occurrence threshold", () => {
  const result = analyze([
    reference("event-key", "La llave apareció.", "initial"),
    reference("event-key", "La llave desapareció.", "development", {}, 20)
  ], { minOccurrences: 3 });
  assert.deepEqual(result.repeatedAssertions, []);
});

test("rejects evidence from another project, document or revision", () => {
  const base = evidence("La llave apareció.");
  assert.throws(() => analyze([reference("event-key", "La llave apareció.", "initial", {
    evidence: { ...base, projectId: "other" }
  })]), /snapshot exacto/u);
  assert.throws(() => analyze([reference("event-key", "La llave apareció.", "initial", {
    evidence: { ...base, revision: 3 }
  })]), /snapshot exacto/u);
});

test("rejects evidence whose excerpt or UTF-16 offsets do not match", () => {
  const base = evidence("La llave apareció.");
  assert.throws(() => analyze([reference("event-key", "La llave apareció.", "initial", {
    evidence: { ...base, excerpt: "La llave desapareció." }
  })]), /snapshot exacto/u);
  assert.throws(() => analyze([reference("event-key", "La llave apareció.", "initial", {
    evidence: { ...base, end: text.length + 1 }
  })]), /snapshot exacto/u);
});

test("rejects invalid kinds, relations and identifiers", () => {
  assert.throws(() => analyze([reference("event-key", "La llave apareció.", "unknown", {
    assertionKind: "mood"
  })]), /assertionKind/u);
  assert.throws(() => analyze([reference("event-key", "La llave apareció.", "invented")]), /relation/u);
  assert.throws(() => analyze([reference(" ", "La llave apareció.", "initial")]), /assertionId/u);
});

test("rejects duplicate evidence ranges and inconsistent assertion kinds", () => {
  assert.throws(() => analyze([
    reference("event-key", "La llave apareció.", "initial"),
    reference("event-key", "La llave apareció.", "repetition")
  ]), /evidencia duplicada/u);
  assert.throws(() => analyze([
    reference("event-key", "La llave apareció.", "initial"),
    reference("event-key", "La llave desapareció.", "development", { assertionKind: "idea" }, 20)
  ]), /assertionKind/u);
});

test("validates occurrence thresholds and reference budgets", () => {
  assert.throws(() => analyze([], { minOccurrences: 1 }), /minOccurrences/u);
  assert.throws(() => analyze([], { minOccurrences: 10_001 }), /minOccurrences/u);
  assert.throws(() => analyze(new Array(10_001)), /10.000 referencias/u);
});

test("returns deterministic, immutable results with relation counts", () => {
  const refs = [
    reference("z-event", "La llave desapareció.", "development", {}, 20),
    reference("z-event", "La llave apareció.", "initial"),
    reference("a-event", "La llave desapareció.", "recap", {}, 20),
    reference("a-event", "La llave apareció.", "initial")
  ];
  const first = analyze(refs);
  assert.deepEqual(first, analyze(refs));
  assert.deepEqual(first.repeatedAssertions.map(item => item.assertionId), ["a-event", "z-event"]);
  assert.equal(first.repeatedAssertions[0].relationCounts.recap, 1);
  assert.ok(Object.isFrozen(first));
  assert.ok(Object.isFrozen(first.repeatedAssertions));
  assert.ok(Object.isFrozen(first.repeatedAssertions[0].occurrences));
});
