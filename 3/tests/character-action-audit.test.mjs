import test from "node:test";
import assert from "node:assert/strict";
import { auditCharacterActionsAgainstMotivations } from "../dist/index.js";

const text = "Ana protege el mapa. Ana entrega el mapa al enemigo. La ciudad cae.";
const snapshot = { projectId: "p", documentId: "d", revision: 5,
  language: "es", sourceFormat: "txt", text };
function evidence(excerpt, from = 0) {
  const start = text.indexOf(excerpt, from);
  assert.notEqual(start, -1);
  return { projectId: "p", documentId: "d", revision: 5,
    start, end: start + excerpt.length, excerpt };
}
function action(actionId, excerpt, overrides = {}, from = 0) {
  return { characterId: "ana", actionId, status: "supported",
    motivationRelation: "supports", evidence: evidence(excerpt, from), ...overrides };
}
function audit(references) {
  return auditCharacterActionsAgainstMotivations({ requestId: "action-audit", snapshot, references });
}

test("flags an explicitly conflicting action for review, not as a confirmed error", () => {
  const result = audit([action("give-map", "Ana entrega el mapa al enemigo.",
    { motivationId: "protect-city", motivationRelation: "conflicts" }, 21)]);
  assert.equal(result.reviewItems.length, 1);
  assert.equal(result.reviewItems[0].reason, "action-conflicts-with-motivation");
  assert.equal(result.reviewItems[0].motivationId, "protect-city");
});

test("distinguishes abandonment from conflict", () => {
  const result = audit([action("leave-map", "Ana entrega el mapa al enemigo.",
    { motivationId: "protect-city", motivationRelation: "abandons" }, 21)]);
  assert.equal(result.reviewItems[0].reason, "action-abandons-motivation");
});

test("keeps explicitly aligned actions out of the review queue", () => {
  const result = audit([action("protect-map", "Ana protege el mapa.",
    { motivationId: "protect-city", motivationRelation: "advances" })]);
  assert.deepEqual(result.reviewItems, []);
});

test("does not infer motivation relations when no motivation is linked", () => {
  const result = audit([action("fall", "La ciudad cae.",
    { motivationRelation: "unknown" }, 53)]);
  assert.deepEqual(result.reviewItems, []);
});

test("flags unclassified linked motivation and consequence relations", () => {
  const result = audit([action("give-map", "Ana entrega el mapa al enemigo.",
    { motivationId: "protect-city", motivationRelation: "unknown",
      consequenceId: "city-fall", consequenceRelation: "unknown" }, 21)]);
  assert.deepEqual(result.reviewItems.map(item => item.reason),
    ["consequence-link-unclassified", "motivation-link-unclassified"]);
});

test("preserves causal relation labels without claiming causality", () => {
  const result = audit([action("give-map", "Ana entrega el mapa al enemigo.",
    { consequenceId: "city-fall", consequenceRelation: "contributes-to" }, 21)]);
  assert.deepEqual(result.reviewItems, []);
  assert.equal(result.indexedActions, 1);
});

test("excludes ambiguous actions", () => {
  const result = audit([action("give-map", "Ana entrega el mapa al enemigo.",
    { status: "ambiguous", motivationId: "protect-city", motivationRelation: "conflicts" }, 21)]);
  assert.equal(result.indexedActions, 0);
  assert.equal(result.excludedAmbiguousActions, 1);
  assert.deepEqual(result.reviewItems, []);
});

test("rejects duplicate action identity and duplicate evidence", () => {
  assert.throws(() => audit([
    action("same", "Ana protege el mapa."),
    action("same", "La ciudad cae.", {}, 53)
  ]), /actionId duplicado/u);
  assert.throws(() => audit([
    action("one", "Ana protege el mapa."),
    action("two", "Ana protege el mapa.")
  ]), /Evidencia de acción duplicada/u);
});

test("rejects foreign revisions and incorrect evidence excerpts", () => {
  const base = evidence("Ana protege el mapa.");
  assert.throws(() => audit([action("one", "Ana protege el mapa.", {
    evidence: { ...base, revision: 4 }
  })]), /snapshot exacto/u);
  assert.throws(() => audit([action("one", "Ana protege el mapa.", {
    evidence: { ...base, excerpt: "texto diferente" }
  })]), /snapshot exacto/u);
});

test("validates relation labels, linked consequence requirements and limits", () => {
  assert.throws(() => audit([action("one", "Ana protege el mapa.", {
    motivationRelation: "invalid"
  })]), /motivationRelation/u);
  assert.throws(() => audit([action("one", "Ana protege el mapa.", {
    consequenceId: "fall"
  })]), /consequenceRelation/u);
  assert.throws(() => audit(new Array(10_001)), /10.000/u);
});

test("sorts results deterministically and freezes report", () => {
  const refs = [
    action("give-map", "Ana entrega el mapa al enemigo.",
      { motivationId: "protect-city", motivationRelation: "conflicts" }, 21),
    action("fall", "La ciudad cae.", { motivationRelation: "unknown" }, 53)
  ];
  const result = audit(refs);
  assert.deepEqual(result, audit(refs));
  assert.ok(Object.isFrozen(result));
  assert.ok(Object.isFrozen(result.reviewItems));
  assert.ok(Object.isFrozen(result.reviewItems[0]));
});


test("rejects duplicate action identity when one reference is ambiguous", () => {
  assert.throws(() => audit([
    action("same", "Ana protege el mapa.", { status: "ambiguous" }),
    action("same", "La ciudad cae.", {}, 53)
  ]), /actionId duplicado/u);
});
