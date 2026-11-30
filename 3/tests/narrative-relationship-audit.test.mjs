import test from "node:test";
import assert from "node:assert/strict";
import { auditNarrativeRelationshipLinks } from "../dist/index.js";

const text = "La puerta estaba abierta. Después, la puerta quedó cerrada. Ana lo descubrió.";
const snapshot = { projectId: "p", documentId: "d", revision: 2,
  language: "es", sourceFormat: "txt", text };
function ev(value, from = 0) {
  const start = text.indexOf(value, from);
  assert.notEqual(start, -1);
  return { projectId: "p", documentId: "d", revision: 2,
    start, end: start + value.length, excerpt: value };
}
function ref(assertionId, excerpt, relation = "initial", relatedAssertionId, overrides = {}, from = 0) {
  return { assertionId, assertionKind: "event", status: "supported", relation,
    ...(relatedAssertionId === undefined ? {} : { relatedAssertionId }),
    evidence: ev(excerpt, from), ...overrides };
}
function audit(references) {
  return auditNarrativeRelationshipLinks({ requestId: "link-audit", snapshot, references });
}

test("resolves links when both assertion identities are in the input", () => {
  const result = audit([
    ref("door-open", "La puerta estaba abierta."),
    ref("door-closed", "Después, la puerta quedó cerrada.", "development", "door-open", {}, 20)
  ]);
  assert.equal(result.resolvedInInput.length, 1);
  assert.equal(result.resolvedInInput[0].targetAssertionId, "door-open");
  assert.deepEqual(result.targetsOutsideInput, []);
});

test("reports absent targets as outside the input, not as missing from the book", () => {
  const result = audit([
    ref("promise", "Ana lo descubrió.", "resolution", "promise-introduced")
  ]);
  assert.equal(result.targetsOutsideInput.length, 1);
  assert.equal(result.targetsOutsideInput[0].targetAssertionId, "promise-introduced");
  assert.ok(result.limitations.some(item => item.includes("no afirma que un destino ausente no exista")));
});

test("keeps contradiction and resolution labels unchanged", () => {
  const result = audit([
    ref("door-open", "La puerta estaba abierta."),
    ref("door-closed", "Después, la puerta quedó cerrada.", "contradiction", "door-open", {}, 20),
    ref("door-open", "Ana lo descubrió.", "resolution", "door-closed", {}, 60)
  ]);
  assert.deepEqual(result.resolvedInInput.map(edge => edge.relation),
    ["contradiction", "resolution"]);
});

test("excludes ambiguous identities and their links", () => {
  const result = audit([
    ref("source", "La puerta estaba abierta.", "development", "target"),
    ref("target", "Después, la puerta quedó cerrada.", "initial", undefined,
      { status: "ambiguous" }, 20)
  ]);
  assert.equal(result.resolvedInInput.length, 0);
  assert.equal(result.targetsOutsideInput.length, 1);
  assert.equal(result.excludedAmbiguousReferences, 1);
});

test("rejects self-referential links", () => {
  assert.throws(() => audit([
    ref("same", "La puerta estaba abierta.", "repetition", "same")
  ]), /consigo misma/u);
});

test("rejects duplicate relationship evidence", () => {
  assert.throws(() => audit([
    ref("source", "La puerta estaba abierta.", "development", "target"),
    ref("source", "La puerta estaba abierta.", "development", "target")
  ]), /duplicada/u);
});

test("rejects foreign revisions and incorrect excerpts", () => {
  const base = ev("La puerta estaba abierta.");
  assert.throws(() => audit([ref("source", "La puerta estaba abierta.", "initial", undefined, {
    evidence: { ...base, revision: 1 }
  })]), /snapshot exacto/u);
  assert.throws(() => audit([ref("source", "La puerta estaba abierta.", "initial", undefined, {
    evidence: { ...base, excerpt: "texto distinto" }
  })]), /snapshot exacto/u);
});

test("validates malformed relationship IDs even on excluded ambiguous references", () => {
  assert.throws(() => audit([
    ref("uncertain", "La puerta estaba abierta.", "development", " ",
      { status: "ambiguous" })
  ]), /relatedAssertionId/u);
});

test("does not index ambiguous source assertions", () => {
  const result = audit([
    ref("uncertain", "La puerta estaba abierta.", "development", "other",
      { status: "ambiguous" }),
    ref("other", "Después, la puerta quedó cerrada.", "initial", undefined, {}, 20)
  ]);
  assert.deepEqual(result.indexedAssertionIds, ["other"]);
  assert.equal(result.targetsOutsideInput.length, 0);
});

test("sorts edges deterministically and freezes the report", () => {
  const refs = [
    ref("z-source", "Después, la puerta quedó cerrada.", "development", "a-target", {}, 20),
    ref("a-source", "Ana lo descubrió.", "recap", "z-target", {}, 60)
  ];
  const first = audit(refs);
  assert.deepEqual(first, audit(refs));
  assert.deepEqual(first.targetsOutsideInput.map(edge => edge.sourceAssertionId),
    ["z-source", "a-source"]);
  assert.ok(Object.isFrozen(first));
  assert.ok(Object.isFrozen(first.targetsOutsideInput));
});

test("enforces the reference budget, identifiers and controlled labels", () => {
  assert.throws(() => audit(new Array(10_001)), /10.000/u);
  assert.throws(() => audit([ref(" ", "La puerta estaba abierta.")]), /assertionId/u);
  assert.throws(() => audit([ref("event", "La puerta estaba abierta.", "invented")]), /assertionKind o relation/u);
  assert.throws(() => audit([ref("event", "La puerta estaba abierta.", "initial", " ") ]), /relatedAssertionId/u);
});
