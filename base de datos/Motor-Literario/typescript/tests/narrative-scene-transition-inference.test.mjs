import test from "node:test";
import assert from "node:assert/strict";
import {
  inferNarrativeSceneTransitions,
  MAX_NARRATIVE_SCENE_TRANSITIONS,
  MAX_NARRATIVE_SCENE_TRANSITION_TEXT_UNITS
} from "../dist/motor-literario.js";

function blocks(first, second, extra = {}) {
  const gap = "\\n\\n";
  const start = first.length + gap.length;
  return [
    { id: "a", start: 0, end: first.length, text: first, ...extra.previous },
    { id: "b", start, end: start + second.length, text: second, ...extra.current }
  ];
}

test("detecta un posible salto temporal sin convertirlo en hecho", () => {
  const result = inferNarrativeSceneTransitions({
    blocks: blocks("La puerta se cerró.", "Al día siguiente, regresó al puerto.")
  });
  assert.equal(result.candidates.length, 1);
  assert.equal(result.candidates[0].classification, "contextual-indication");
  assert.ok(result.candidates[0].signals.some(x => x.kind === "temporal-shift"));
  assert.equal(result.candidates[0].reviewStatus, "candidate");
  assert.ok(result.candidates[0].limitations.length >= 4);
});

test("detecta indicio espacial en español, inglés y portugués", () => {
  for (const phrase of ["En otra parte, alguien esperaba.", "Elsewhere, someone waited.", "Em outro lugar, alguém esperava."]) {
    const result = inferNarrativeSceneTransitions({ blocks: blocks("Terminó la conversación.", phrase) });
    assert.ok(result.candidates[0]?.signals.some(x => x.kind === "spatial-shift"), phrase);
  }
});

test("un separador editorial es evidencia explícita, no confirmación de escena", () => {
  const previous = "La puerta se cerró.";
  const separator = "***";
  const current = "La habitación quedó en silencio.";
  const currentStart = previous.length + 2 + separator.length + 2;
  const result = inferNarrativeSceneTransitions({
    blocks: [
      { id: "a", start: 0, end: previous.length, text: previous },
      {
        id: "b", start: currentStart, end: currentStart + current.length, text: current,
        boundaryBefore: { start: previous.length + 2, end: previous.length + 2 + separator.length, text: separator }
      }
    ]
  });
  assert.equal(result.candidates[0].classification, "explicit-boundary");
  assert.ok(result.candidates[0].explanation.includes("no necesariamente"));
});

test("contrasta personajes solo cuando ambos bloques tienen entidades resueltas", () => {
  const result = inferNarrativeSceneTransitions({
    blocks: blocks("Ana abrió la puerta.", "Bruno miró el horizonte.", {
      previous: { context: { characterEntityIds: ["ana"] } },
      current: { context: { characterEntityIds: ["bruno"] } }
    })
  });
  assert.ok(result.candidates[0].signals.some(x => x.kind === "character-focus-contrast"));
  assert.equal(result.candidates[0].classification, "weak-indication");
});

test("la ausencia de menciones no produce inferencia de desaparición ni transición", () => {
  const result = inferNarrativeSceneTransitions({
    blocks: blocks("Ana abrió la puerta.", "La lluvia comenzó a caer.", {
      previous: { context: { characterEntityIds: ["ana"] } },
      current: { context: {} }
    })
  });
  assert.deepEqual(result.candidates, []);
});

test("no interpreta la mera falta de entidades compartidas si un lado no tiene datos", () => {
  const result = inferNarrativeSceneTransitions({
    blocks: blocks("La casa estaba vacía.", "El jardín permanecía oscuro.", {
      previous: { context: { locationEntityIds: ["casa"] } }
    })
  });
  assert.deepEqual(result.candidates, []);
});

test("combina señales independientes sin exceder la confianza máxima", () => {
  const result = inferNarrativeSceneTransitions({
    blocks: blocks("Ana cerró la puerta.", "Al día siguiente, en otra parte, Bruno despertó.", {
      previous: { context: { characterEntityIds: ["ana"], locationEntityIds: ["casa"] } },
      current: { context: { characterEntityIds: ["bruno"], locationEntityIds: ["puerto"] } }
    })
  });
  assert.ok(result.candidates[0].signals.length >= 4);
  assert.ok(result.candidates[0].confidence <= 0.78);
});

test("respeta offsets UTF-16 absolutos y no modifica los bloques", () => {
  const first = "La niña sonrió 😊.";
  const second = "Más tarde, volvió.";
  const start = 700;
  const secondStart = start + first.length + 2;
  const input = {
    blocks: [
      { id: "a", start, end: start + first.length, text: first },
      { id: "b", start: secondStart, end: secondStart + second.length, text: second }
    ]
  };
  const snapshot = JSON.stringify(input);
  const result = inferNarrativeSceneTransitions(input);
  assert.equal(result.candidates[0].offset, secondStart);
  assert.equal(JSON.stringify(input), snapshot);
});

test("valida IDs, offsets, texto, entidades y límites", () => {
  assert.throws(() => inferNarrativeSceneTransitions({ blocks: [{ id: "x", start: 0, end: 2, text: "x" }] }));
  assert.throws(() => inferNarrativeSceneTransitions({ blocks: [
    { id: "x", start: 0, end: 1, text: "x" },
    { id: "x", start: 2, end: 3, text: "y" }
  ] }));
  assert.throws(() => inferNarrativeSceneTransitions({ blocks: [
    { id: "x", start: 0, end: 1, text: "x", context: { characterEntityIds: ["ana", "ana"] } }
  ] }));
  assert.throws(() => inferNarrativeSceneTransitions({ blocks: [], maxTransitions: MAX_NARRATIVE_SCENE_TRANSITIONS + 1 }));
  assert.throws(() => inferNarrativeSceneTransitions({ blocks: [
    { id: "x", start: 0, end: MAX_NARRATIVE_SCENE_TRANSITION_TEXT_UNITS + 1, text: "x".repeat(MAX_NARRATIVE_SCENE_TRANSITION_TEXT_UNITS + 1) }
  ] }));
});

test("sin indicios no inventa transiciones y un solo bloque no se compara", () => {
  assert.deepEqual(inferNarrativeSceneTransitions({ blocks: blocks("El viento soplaba.", "La tarde avanzaba.") }).candidates, []);
  assert.deepEqual(inferNarrativeSceneTransitions({ blocks: [{ id: "only", start: 0, end: 5, text: "Hola." }] }).candidates, []);
});

test("limita el número de resultados y declara truncamiento", () => {
  const input = { blocks: [
    { id: "a", start: 0, end: 1, text: "x" },
    { id: "b", start: 3, end: 20, text: "Al día siguiente." },
    { id: "c", start: 22, end: 39, text: "Al día siguiente." }
  ], maxTransitions: 1 };
  const result = inferNarrativeSceneTransitions(input);
  assert.equal(result.candidates.length, 1);
  assert.equal(result.status, "limit-reached");
});
