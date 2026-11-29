import test from "node:test";
import assert from "node:assert/strict";
import {
  discoverNarrativeQuestionsAndResponses,
  MAX_NARRATIVE_QUESTION_RESPONSE_CANDIDATES
} from "../dist/motor-literario.js";

const context = { projectId: "p1", documentId: "book1", revision: 3 };
function discover(text, extra = {}) {
  return discoverNarrativeQuestionsAndResponses({ ...context, text, ...extra });
}

test("extrae preguntas directas y conserva evidencia y offsets UTF-16", () => {
  const text = "Ana miró a Luis. ¿Dónde está la llave?";
  const result = discover(text, { baseOffset: 120 });
  const question = result.candidates.find(item => item.kind === "question");
  assert.ok(question);
  assert.equal(question.questionKind, "direct");
  assert.equal(question.evidence.excerpt, "¿Dónde está la llave?");
  assert.equal(question.evidence.start, 120 + text.indexOf("¿Dónde"));
  assert.equal(text.slice(question.triggerEvidence.start - 120, question.triggerEvidence.end - 120), question.trigger);
});

test("detecta interrogativa indirecta sin signo de interrogación", () => {
  const result = discover("Ana preguntó si Luis regresaría antes del amanecer.");
  assert.equal(result.candidates[0].questionKind, "indirect");
});

test("reconoce auto-pregunta como candidata sin atribuirla a otro personaje", () => {
  const result = discover("Ana se preguntó qué había detrás de la puerta.");
  assert.equal(result.candidates[0].questionKind, "self-question-candidate");
});

test("marca preguntas retóricas como candidatas, no como clasificación definitiva", () => {
  const result = discover("¿Acaso alguien podía conocer la verdad?");
  assert.ok(result.candidates.some(item => item.questionKind === "direct"));
  assert.ok(result.candidates.some(item => item.questionKind === "rhetorical-candidate"));
});

test("detecta solicitudes y directivas reportadas sin confundirlas con preguntas", () => {
  const request = discover("Ana pidió a Luis que cerrara la ventana.");
  assert.ok(request.candidates.some(item => item.kind === "request" && item.requestKind === "request-candidate"));
  const directive = discover("El capitán ordenó que todos abandonaran el barco.");
  assert.ok(directive.candidates.some(item => item.kind === "request" && item.requestKind === "directive-candidate"));
});

test("no clasifica el adverbio no aislado como respuesta negativa", () => {
  const result = discover("Ana no sabía dónde estaba la llave.");
  assert.equal(result.candidates.some(item => item.responseKind === "negative-response-candidate"), false);
});

test("detecta respuesta directa explícitamente marcada", () => {
  const result = discover("Luis respondió: «La llave está en el cajón».");
  const response = result.candidates.find(item => item.kind === "response");
  assert.equal(response.responseKind, "direct-answer-candidate");
  assert.equal(response.epistemicFrame, "direct-dialogue-or-quote");
});

test("distingue señales de respuesta parcial, evasiva, negativa y aclaratoria", () => {
  const cases = [
    ["Luis respondió parcialmente a la pregunta.", "partial-answer-candidate"],
    ["Luis evadió la pregunta y cambió de tema.", "evasive-response-candidate"],
    ["Luis negó haber tomado la llave.", "negative-response-candidate"],
    ["Luis dijo: quiero decir que volveré mañana.", "clarification-candidate"]
  ];
  for (const [text, expected] of cases) {
    assert.ok(discover(text).candidates.some(item => item.responseKind === expected), text);
  }
});

test("no inventa una respuesta ni marca una pregunta como no contestada por ausencia", () => {
  const result = discover("¿Dónde está la llave? Ana salió de la habitación.");
  assert.equal(result.candidates.filter(item => item.kind === "question").length, 1);
  assert.equal(result.candidates.some(item => item.kind === "response"), false);
});

test("no asocia una respuesta por mera proximidad", () => {
  const result = discover("¿Dónde está la llave? Luis respondió: «No lo sé».");
  const question = result.candidates.find(item => item.kind === "question");
  const response = result.candidates.find(item => item.kind === "response");
  assert.equal(question.associationStatus, "not-assessed");
  assert.equal(response.associationStatus, "not-assessed");
});

test("conserva pregunta y respuesta como candidatos distintos en el mismo pasaje", () => {
  const result = discover("Ana preguntó: «¿Vendrás?» Luis respondió: «Sí».");
  assert.ok(result.candidates.some(item => item.kind === "question"));
  assert.ok(result.candidates.some(item => item.kind === "response"));
});

test("valida contexto y offsets absolutos", () => {
  assert.throws(() => discover("¿Sí?", { revision: -1 }));
  assert.throws(() => discover("¿Sí?", { baseOffset: -1 }));
  assert.throws(() => discover("¿Sí?", { maxCandidates: MAX_NARRATIVE_QUESTION_RESPONSE_CANDIDATES + 1 }));
});

test("informa truncamiento por presupuesto de candidatos", () => {
  const result = discover("¿Uno? ¿Dos? ¿Tres?", { maxCandidates: 1 });
  assert.equal(result.candidates.length, 1);
  assert.equal(result.status, "limit-reached");
});

test("limita el análisis y reporta segmentos inspeccionados", () => {
  const result = discover(Array.from({ length: 31_000 }, (_, i) => `¿Pregunta ${i}?`).join("\n"), { maxCandidates: 1 });
  assert.equal(result.status, "limit-reached");
  assert.ok(result.scannedSegments <= 30_000);
});


test("detecta respuestas explícitas en plural sin reducir los hablantes a uno", () => {
  const result = discoverNarrativeQuestionsAndResponses({ ...context, text: "«Nos iremos», respondieron Ana y Bruno." });
  assert.ok(result.candidates.some(item => item.kind === "response" && item.responseKind === "direct-answer-candidate"));
});
