import test from "node:test";
import assert from "node:assert/strict";
import {
  assessNarrativeSceneContinuity,
  MAX_NARRATIVE_SCENE_CONTINUITY_BLOCKS
} from "../dist/motor-literario.js";

const projectId = "project-1";
const documentId = "book-1";
const revision = 3;
function evidence(text, start) {
  return { documentId, revision, start, end: start + text.length, excerpt: text };
}
function action(id, surface, start, mentionedCharacterIds = []) {
  return {
    id, projectId, documentId, revision, kind: "action", action: "abrir",
    actionEvidence: evidence(surface, start), mentionedCharacterIds
  };
}
function input(text, blocks, extra = {}) {
  return {
    projectId, documentId, revision, text, blocks,
    observations: [], eventChainLinks: [], locationTransitions: [],
    temporalReferences: [], ...extra
  };
}

test("vincula acciones entre bloques solo con un enlace textual ya descubierto", () => {
  const text = "Ana abrió la puerta.\n\nLuego, Ana entró.";
  const firstStart = text.indexOf("abrió");
  const secondStart = text.indexOf("entró");
  const first = action("a1", "abrió", firstStart, ["ana"]);
  const second = action("a2", "entró", secondStart, ["ana"]);
  const bridgeStart = firstStart + "abrió".length;
  const bridgeEnd = secondStart;
  const bridge = text.slice(bridgeStart, bridgeEnd);
  const markerStart = text.indexOf("Luego");
  const link = {
    id: "chain-1", projectId, documentId, revision,
    fromActionId: "a1", toActionId: "a2", markerKind: "temporal",
    marker: "Luego", markerEvidence: evidence("Luego", markerStart),
    bridgeEvidence: evidence(bridge, bridgeStart),
    sharedCharacterIds: ["ana"], paragraphBreakCount: 1,
    gapLength: bridge.length, reviewStatus: "candidate"
  };
  const result = assessNarrativeSceneContinuity(input(text, [
    { id: "b1", start: 0, end: text.indexOf("\n") },
    { id: "b2", start: text.indexOf("\n\n") + 2, end: text.length }
  ], { observations: [first, second], eventChainLinks: [link] }));
  assert.equal(result.assessments.length, 1);
  assert.equal(result.assessments[0].status, "linked-evidence");
  assert.ok(result.assessments[0].signals.some(signal => signal.kind === "cross-block-event-link"));
  assert.ok(result.assessments[0].nonConclusions.some(value => value.includes("misma escena")));
});

test("personaje compartido aporta continuidad de referencias, no presencia física", () => {
  const text = "Ana caminó.\n\nAna recordó el viaje.";
  const firstStart = text.indexOf("caminó");
  const secondStart = text.indexOf("recordó");
  const result = assessNarrativeSceneContinuity(input(text, [
    { id: "b1", start: 0, end: text.indexOf("\n") },
    { id: "b2", start: text.indexOf("\n\n") + 2, end: text.length }
  ], { observations: [
    action("a1", "caminó", firstStart, ["ana"]),
    action("a2", "recordó", secondStart, ["ana"])
  ] }));
  assert.equal(result.assessments[0].status, "insufficient-evidence");
  assert.ok(result.assessments[0].signals.some(signal => signal.kind === "shared-character-mentions"));
});

test("acciones sin enlace se informan como laguna, nunca como trama rota", () => {
  const text = "Ana salió.\n\nBruno llegó.";
  const result = assessNarrativeSceneContinuity(input(text, [
    { id: "b1", start: 0, end: text.indexOf("\n") },
    { id: "b2", start: text.indexOf("\n\n") + 2, end: text.length }
  ], { observations: [
    action("a1", "salió", text.indexOf("salió"), ["ana"]),
    action("a2", "llegó", text.indexOf("llegó"), ["bruno"])
  ] }));
  assert.equal(result.assessments[0].status, "unlinked-actions");
  assert.ok(result.assessments[0].conclusion.includes("permanece sin resolver"));
  assert.ok(result.assessments[0].nonConclusions.some(value => value.includes("abandonada")));
});

test("conserva movimiento explícito y distingue efectos prospectivos o no aplicados", () => {
  const text = "Ana llegó al puerto.\n\nBruno salió de casa.";
  const firstStart = text.indexOf("llegó");
  const secondStart = text.indexOf("salió");
  const actions = [
    action("a1", "llegó", firstStart, ["ana"]),
    action("a2", "salió", secondStart, ["bruno"])
  ];
  const transition = {
    id: "loc-1", projectId, documentId, revision,
    observationId: "a1", locationEntityId: "port", transition: "arrived",
    effectStatus: "candidate",
    actionEvidence: evidence("llegó", firstStart),
    relationEvidence: evidence(" al ", firstStart + "llegó".length),
    locationEvidence: evidence("puerto", text.indexOf("puerto")),
    reviewStatus: "candidate"
  };
  const result = assessNarrativeSceneContinuity(input(text, [
    { id: "b1", start: 0, end: text.indexOf("\n") },
    { id: "b2", start: text.indexOf("\n\n") + 2, end: text.length }
  ], { observations: actions, locationTransitions: [transition] }));
  assert.equal(result.assessments[0].status, "movement-evidence");
  assert.ok(result.assessments[0].signals.some(signal => signal.kind === "explicit-location-movement"));
});

test("asocia referencias temporales al bloque correcto sin resolver anclas", () => {
  const text = "La puerta se cerró.\n\nAl día siguiente, regresó.";
  const temporalStart = text.indexOf("Al día siguiente");
  const reference = {
    id: "time-1", projectId, documentId, revision,
    kind: "relative-order", surface: "Al día siguiente",
    relation: "next-day-after", anchorRequired: true,
    absoluteResolution: "unresolved-relative",
    evidence: evidence("Al día siguiente", temporalStart),
    reviewStatus: "candidate"
  };
  const result = assessNarrativeSceneContinuity(input(text, [
    { id: "b1", start: 0, end: text.indexOf("\n") },
    { id: "b2", start: text.indexOf("\n\n") + 2, end: text.length }
  ], { temporalReferences: [reference] }));
  assert.ok(result.assessments[0].signals.some(signal => signal.kind === "temporal-reference"));
  assert.ok(result.assessments[0].signals.find(signal => signal.kind === "temporal-reference").detail.includes("next-day-after"));
});

test("no inventa evaluación si no hay observaciones ni referencias", () => {
  const text = "Una frase.\n\nOtra frase.";
  const result = assessNarrativeSceneContinuity(input(text, [
    { id: "b1", start: 0, end: text.indexOf("\n") },
    { id: "b2", start: text.indexOf("\n\n") + 2, end: text.length }
  ]));
  assert.deepEqual(result.assessments, []);
  assert.equal(result.inspectedBlockPairs, 1);
});

test("valida documento, evidencia, IDs y offsets", () => {
  const text = "Ana llegó.";
  const good = action("a1", "llegó", text.indexOf("llegó"), ["ana"]);
  assert.throws(() => assessNarrativeSceneContinuity(input(text, [
    { id: "b1", start: 0, end: text.length },
    { id: "b1", start: text.length + 1, end: text.length + 2 }
  ])));
  assert.throws(() => assessNarrativeSceneContinuity(input(text, [
    { id: "b1", start: 0, end: text.length }
  ], { observations: [{ ...good, actionEvidence: evidence("falso", 0) }] })));
  assert.throws(() => assessNarrativeSceneContinuity(input(text, [
    { id: "b1", start: 0, end: text.length }
  ], { observations: [good, good] })));
  assert.throws(() => assessNarrativeSceneContinuity(input(text, [], {
    maxAssessments: MAX_NARRATIVE_SCENE_CONTINUITY_BLOCKS
  })));
});

test("limita evaluaciones y declara truncamiento", () => {
  const text = "Uno.\n\nAl día siguiente, dos.\n\nAl día siguiente, tres.";
  const p1 = text.indexOf("\n\n");
  const p2 = text.indexOf("\n\n", p1 + 2);
  const refs = [p1 + 2, p2 + 2].map((start, i) => ({
    id: "t" + i, projectId, documentId, revision,
    kind: "relative-order", surface: "Al día siguiente",
    relation: "next-day-after", anchorRequired: true,
    absoluteResolution: "unresolved-relative",
    evidence: evidence("Al día siguiente", start),
    reviewStatus: "candidate"
  }));
  const result = assessNarrativeSceneContinuity(input(text, [
    { id: "b1", start: 0, end: p1 },
    { id: "b2", start: p1 + 2, end: p2 },
    { id: "b3", start: p2 + 2, end: text.length }
  ], { temporalReferences: refs, maxAssessments: 1 }));
  assert.equal(result.assessments.length, 1);
  assert.equal(result.status, "limit-reached");
});
