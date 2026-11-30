import test from "node:test";
import assert from "node:assert/strict";
import { auditCharacterMotivationProgression } from "../dist/index.js";

const text = "Quiero encontrar a mi hermano. La búsqueda se vuelve peligrosa. Decido abandonar la búsqueda. Al final encuentra a su hermano.";
const snapshot = { projectId: "p", documentId: "d", revision: 4,
  language: "es", sourceFormat: "txt", text };
function evidence(excerpt, from = 0) {
  const start = text.indexOf(excerpt, from);
  assert.notEqual(start, -1);
  return { projectId: "p", documentId: "d", revision: 4,
    start, end: start + excerpt.length, excerpt };
}
function ref(characterId, motivationId, excerpt, phase, overrides = {}, from = 0) {
  return { characterId, motivationId, status: "supported", phase,
    evidence: evidence(excerpt, from), ...overrides };
}
function audit(references) {
  return auditCharacterMotivationProgression({ requestId: "motivation-test", snapshot, references });
}

test("creates a review signal for an explicitly changed motivation", () => {
  const result = audit([
    ref("ana", "find-brother", "Quiero encontrar a mi hermano.", "initial"),
    ref("ana", "find-brother", "La búsqueda se vuelve peligrosa.", "challenged", {}, 31)
  ]);
  assert.equal(result.transitionsForReview.length, 1);
  assert.equal(result.transitionsForReview[0].reviewReason, "motivation-challenged");
  assert.equal(result.transitionsForReview[0].previousPhase, "initial");
});

test("distinguishes changed, abandoned and fulfilled motivation labels", () => {
  const result = audit([
    ref("ana", "goal-a", "Quiero encontrar a mi hermano.", "initial"),
    ref("ana", "goal-a", "La búsqueda se vuelve peligrosa.", "changed", {}, 31),
    ref("ana", "goal-a", "Decido abandonar la búsqueda.", "abandoned", {}, 64),
    ref("ana", "goal-a", "Al final encuentra a su hermano.", "fulfilled", {}, 94)
  ]);
  assert.deepEqual(result.transitionsForReview.map(item => item.reviewReason),
    ["motivation-changed", "motivation-abandoned", "motivation-fulfilled"]);
});
test("does not flag initial or reaffirmed phases as a change signal", () => {
  const result = audit([
    ref("ana", "goal", "Quiero encontrar a mi hermano.", "initial"),
    ref("ana", "goal", "La búsqueda se vuelve peligrosa.", "reaffirmed", {}, 31)
  ]);
  assert.deepEqual(result.transitionsForReview, []);
});

test("does not merge different characters or different motivations", () => {
  const result = audit([
    ref("ana", "goal-a", "Quiero encontrar a mi hermano.", "initial"),
    ref("luis", "goal-a", "La búsqueda se vuelve peligrosa.", "changed", {}, 31),
    ref("ana", "goal-b", "Decido abandonar la búsqueda.", "abandoned", {}, 64)
  ]);
  assert.deepEqual(result.transitionsForReview, []);
  assert.equal(result.indexedCharacters, 2);
  assert.equal(result.indexedMotivations, 3);
});

test("excludes ambiguous references", () => {
  const result = audit([
    ref("ana", "goal", "Quiero encontrar a mi hermano.", "initial"),
    ref("ana", "goal", "La búsqueda se vuelve peligrosa.", "changed",
      { status: "ambiguous" }, 31)
  ]);
  assert.equal(result.indexedReferences, 1);
  assert.equal(result.excludedAmbiguousReferences, 1);
  assert.deepEqual(result.transitionsForReview, []);
});

test("reports unknown phase for human review without interpreting it", () => {
  const result = audit([
    ref("ana", "goal", "Quiero encontrar a mi hermano.", "initial"),
    ref("ana", "goal", "La búsqueda se vuelve peligrosa.", "unknown", {}, 31)
  ]);
  assert.equal(result.transitionsForReview[0].reviewReason, "phase-unclassified");
});

test("rejects duplicated evidence for one motivation", () => {
  assert.throws(() => audit([
    ref("ana", "goal", "Quiero encontrar a mi hermano.", "initial"),
    ref("ana", "goal", "Quiero encontrar a mi hermano.", "changed")
  ]), /evidencia está duplicada/u);
});

test("rejects evidence from another revision or mismatched text", () => {
  const base = evidence("Quiero encontrar a mi hermano.");
  assert.throws(() => audit([ref("ana", "goal", "Quiero encontrar a mi hermano.", "initial", {
    evidence: { ...base, revision: 3 }
  })]), /snapshot exacto/u);
  assert.throws(() => audit([ref("ana", "goal", "Quiero encontrar a mi hermano.", "initial", {
    evidence: { ...base, excerpt: "otro" }
  })]), /snapshot exacto/u);
});

test("validates identifiers, phase values and reference budget", () => {
  assert.throws(() => audit([ref(" ", "goal", "Quiero encontrar a mi hermano.", "initial")]), /characterId/u);
  assert.throws(() => audit([ref("ana", "goal", "Quiero encontrar a mi hermano.", "invented")]), /phase/u);
  assert.throws(() => audit(new Array(10_001)), /10.000/u);
});

test("sorts transitions deterministically and freezes output", () => {
  const references = [
    ref("ana", "goal", "Quiero encontrar a mi hermano.", "initial"),
    ref("ana", "goal", "La búsqueda se vuelve peligrosa.", "changed", {}, 31)
  ];
  const result = audit(references);
  assert.deepEqual(result, audit(references));
  assert.ok(Object.isFrozen(result));
  assert.ok(Object.isFrozen(result.transitionsForReview));
  assert.ok(Object.isFrozen(result.transitionsForReview[0]));
});


test("rejects duplicate motivation evidence when one reference is ambiguous", () => {
  assert.throws(() => audit([
    ref("ana", "goal", "Quiero encontrar a mi hermano.", "initial", { status: "ambiguous" }),
    ref("ana", "goal", "Quiero encontrar a mi hermano.", "initial")
  ]), /evidencia está duplicada/u);
});
