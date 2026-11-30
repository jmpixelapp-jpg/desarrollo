import test from "node:test";
import assert from "node:assert/strict";
import { auditNarrativeContextGaps } from "../dist/index.js";

const text = "El desconocido abrió la caja. Nadie sabía quién era el viajero. Al final reveló su identidad.";
const snapshot = { projectId: "p", documentId: "d", revision: 3,
  language: "es", sourceFormat: "txt", text };
function evidence(excerpt, from = 0) {
  const start = text.indexOf(excerpt, from);
  assert.notEqual(start, -1);
  return { projectId: "p", documentId: "d", revision: 3,
    start, end: start + excerpt.length, excerpt };
}
function dep(id, state, overrides = {}) {
  return { dependencyId: id, sceneId: "scene-1", requiredInformationId: "traveler-identity",
    requirementKind: "identity", state, status: "supported",
    dependentEvidence: evidence("El desconocido abrió la caja."), ...overrides };
}
function audit(dependencies) {
  return auditNarrativeContextGaps({ requestId: "context", snapshot, dependencies });
}

test("reports a context requirement explicitly marked missing", () => {
  const result = audit([dep("missing", "missing")]);
  assert.equal(result.missingContextCount, 1);
  assert.equal(result.signals[0].reason, "required-context-marked-missing");
});

test("reports prerequisite information introduced after dependent passage", () => {
  const result = audit([dep("late", "introduced-later", {
    prerequisiteEvidence: evidence("Al final reveló su identidad.")
  })]);
  assert.equal(result.lateContextCount, 1);
  assert.equal(result.signals[0].reason, "context-introduced-after-dependent-passage");
});

test("accepts context established before the dependent passage without a warning", () => {
  const result = audit([dep("prior", "available-before", {
    dependentEvidence: evidence("Nadie sabía quién era el viajero."),
    prerequisiteEvidence: evidence("El desconocido abrió la caja.")
  })]);
  assert.equal(result.indexedDependencies, 1);
  assert.equal(result.signals.length, 0);
});

test("distinguishes intentionally withheld information from missing context", () => {
  const result = audit([dep("mystery", "intentionally-withheld")]);
  assert.equal(result.intentionallyWithheldCount, 1);
  assert.equal(result.missingContextCount, 0);
  assert.equal(result.signals[0].reason, "context-intentionally-withheld");
});

test("unknown context is counted but never reported as missing", () => {
  const result = audit([dep("unknown", "unknown")]);
  assert.equal(result.unknownContextCount, 1);
  assert.equal(result.missingContextCount, 0);
  assert.equal(result.signals.length, 0);
});

test("excludes ambiguous dependencies from counts and signals", () => {
  const result = audit([dep("ambiguous", "missing", { status: "ambiguous" })]);
  assert.equal(result.excludedAmbiguousDependencies, 1);
  assert.equal(result.indexedDependencies, 0);
  assert.equal(result.signals.length, 0);
});

test("requires evidence for available-before and introduced-later", () => {
  assert.throws(() => audit([dep("no-prior", "available-before")]), /prerequisiteEvidence/u);
  assert.throws(() => audit([dep("no-later", "introduced-later")]), /prerequisiteEvidence/u);
});

test("validates chronological ordering of prerequisite evidence", () => {
  assert.throws(() => audit([dep("not-prior", "available-before", {
    prerequisiteEvidence: evidence("Al final reveló su identidad.")
  })]), /evidencia previa/u);
  assert.throws(() => audit([dep("not-later", "introduced-later", {
    prerequisiteEvidence: evidence("El desconocido abrió la caja.")
  })]), /posterior/u);
});

test("validates exact snapshot evidence and revision", () => {
  assert.throws(() => audit([dep("bad", "missing", {
    dependentEvidence: { ...evidence("El desconocido abrió la caja."), revision: 4 }
  })]), /snapshot/u);
});

test("rejects duplicate dependency IDs and duplicate dependency ranges", () => {
  assert.throws(() => audit([
    dep("same", "missing"),
    dep("same", "missing", { requiredInformationId: "another" })
  ]), /dependencyId duplicado/u);
  assert.throws(() => audit([
    dep("one", "missing"),
    dep("two", "missing")
  ]), /duplicada/u);
});

test("validates identifiers, requirement kinds, states and statuses", () => {
  assert.throws(() => audit([dep("", "missing")]), /dependencyId/u);
  assert.throws(() => audit([dep("kind", "missing", { requirementKind: "emotion" })]), /requirementKind/u);
  assert.throws(() => audit([dep("state", "maybe")]), /state/u);
  assert.throws(() => audit([dep("status", "missing", { status: "uncertain" })]), /status/u);
});

test("isolates scenes and information identities", () => {
  const result = audit([
    dep("a", "missing"),
    dep("b", "intentionally-withheld", { sceneId: "scene-2", requiredInformationId: "secret" })
  ]);
  assert.equal(result.indexedDependencies, 2);
  assert.equal(result.signals.length, 2);
  assert.notEqual(result.signals[0].sceneId, result.signals[1].sceneId);
});

test("enforces text and dependency budgets", () => {
  assert.throws(() => auditNarrativeContextGaps({ requestId: "x", snapshot: {
    ...snapshot, text: "x".repeat(2_000_001)
  }, dependencies: [] }), /2.000.000/u);
  assert.throws(() => auditNarrativeContextGaps({ requestId: "x", snapshot,
    dependencies: Array(10_001).fill(null) }), /10.000/u);
});

test("returns deterministic frozen reports and preserves manuscript", () => {
  const dependencies = [dep("missing", "missing")];
  const before = snapshot.text;
  const result = audit(dependencies);
  assert.deepEqual(result, audit(dependencies));
  assert.ok(Object.isFrozen(result));
  assert.ok(Object.isFrozen(result.signals));
  assert.ok(Object.isFrozen(result.signals[0]));
  assert.equal(snapshot.text, before);
});
