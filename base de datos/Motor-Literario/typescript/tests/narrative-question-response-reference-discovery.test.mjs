import test from "node:test";
import assert from "node:assert/strict";
import {
  discoverNarrativeQuestionResponseReferences,
  MAX_NARRATIVE_QUESTION_RESPONSE_REFERENCES
} from "../dist/motor-literario.js";

const context = { projectId: "p1", documentId: "book1", revision: 2 };
function candidate(id, kind, excerpt, source, extra = {}) {
  const start = source.indexOf(excerpt);
  const evidence = { documentId: context.documentId, revision: context.revision,
    start, end: start + excerpt.length, excerpt };
  return { id, ...context, kind, evidence, triggerEvidence: evidence, trigger: excerpt,
    epistemicFrame: "uncertain", associationStatus: "not-assessed",
    confidence: "medium", reviewStatus: "candidate", ...extra };
}
function run(text, candidates, extra = {}) {
  return discoverNarrativeQuestionResponseReferences({ ...context, text, candidates, ...extra });
}

test("detecta referencia explícita a una pregunta y propone vínculo sin confirmarlo", () => {
  const text = "¿Dónde está? Luis respondió: En respuesta a tu pregunta, está en casa.";
  const q = candidate("q1", "question", "¿Dónde está?", text);
  const r = candidate("r1", "response", "Luis respondió: En respuesta a tu pregunta, está en casa.", text);
  const result = run(text, [q, r]);
  assert.equal(result.references.length, 1);
  assert.equal(result.references[0].status, "proposal-ready");
  assert.equal(result.references[0].proposal.questionOrRequestCandidateIds[0], "q1");
  assert.equal(result.references[0].proposal.responseCandidateId, "r1");
  assert.equal(result.references[0].proposal.provenance, "text-explicit-reference");
});

test("conserva ambigüedad cuando existen varias preguntas posibles", () => {
  const text = "¿Dónde está? ¿Quién lo tiene? Luis respondió respecto a lo que me preguntaste.";
  const q1 = candidate("q1", "question", "¿Dónde está?", text);
  const q2 = candidate("q2", "question", "¿Quién lo tiene?", text);
  const r = candidate("r1", "response", "Luis respondió respecto a lo que me preguntaste.", text);
  const result = run(text, [q1, q2, r]);
  assert.equal(result.references[0].status, "ambiguous-target");
  assert.deepEqual(result.references[0].targetCandidateIds, ["q1", "q2"]);
  assert.equal(result.references[0].proposal, undefined);
});

test("reconoce referencias a solicitudes y rechazos de solicitudes", () => {
  const text = "Ana pidió ayuda. En respuesta a tu petición, iré mañana. No puedo acceder a tu petición.";
  const req = candidate("req1", "request", "Ana pidió ayuda.", text);
  const r1 = candidate("r1", "response", "En respuesta a tu petición, iré mañana.", text);
  const r2 = candidate("r2", "response", "No puedo acceder a tu petición.", text);
  const result = run(text, [req, r1, r2]);
  assert.ok(result.references.some(x => x.relationKind === "responds-to-request" && x.status === "proposal-ready"));
  assert.ok(result.references.some(x => x.relationKind === "refuses-request" && x.status === "proposal-ready"));
});

test("reconoce patrones en inglés y portugués", () => {
  const text = "I replied in response to your request. Em resposta à sua pergunta, sim.";
  const req = candidate("req1", "request", "I replied in response to your request.", text);
  const q = candidate("q1", "question", "Em resposta à sua pergunta, sim.", text);
  const r1 = candidate("r1", "response", "I replied in response to your request.", text);
  const r2 = candidate("r2", "response", "Em resposta à sua pergunta, sim.", text);
  const result = run(text, [req, q, r1, r2]);
  assert.equal(result.references.length, 2);
  assert.ok(result.references.every(x => x.status === "proposal-ready"));
});

test("no asocia por mera proximidad ni por un simple verbo de respuesta", () => {
  const text = "¿Vendrás? Luis respondió: Sí.";
  const q = candidate("q1", "question", "¿Vendrás?", text);
  const r = candidate("r1", "response", "Luis respondió: Sí.", text);
  assert.equal(run(text, [q, r]).references.length, 0);
});

test("no inventa una respuesta cuando no existe candidato de respuesta en la oración", () => {
  const text = "¿Vendrás? En respuesta a tu pregunta, sí.";
  const q = candidate("q1", "question", "¿Vendrás?", text);
  const result = run(text, [q]);
  assert.equal(result.references[0].status, "missing-response-candidate");
  assert.equal(result.references[0].proposal, undefined);
});

test("no inventa destino si no hay pregunta o solicitud compatible", () => {
  const text = "Luis respondió en respuesta a tu pregunta.";
  const r = candidate("r1", "response", text, text);
  assert.equal(run(text, [r]).references[0].status, "unresolved-target");
});

test("valida revisión y evidencia literal de candidatos", () => {
  const text = "¿Qué? En respuesta a tu pregunta, sí.";
  const q = candidate("q1", "question", "¿Qué?", text);
  const r = candidate("r1", "response", "En respuesta a tu pregunta, sí.", text);
  assert.throws(() => run(text, [{ ...q, revision: 1 }, r]), /revisión/i);
  assert.throws(() => run(text, [{ ...q, evidence: { ...q.evidence, excerpt: "alterado" } }, r]), /evidencia/i);
});

test("conserva offsets absolutos UTF-16 con desplazamiento base", () => {
  const prefix = "📚";
  const text = "¿Qué? En respuesta a tu pregunta, sí.";
  const q0 = candidate("q1", "question", "¿Qué?", text);
  const r0 = candidate("r1", "response", "En respuesta a tu pregunta, sí.", text);
  const shift = c => ({ ...c, evidence: { ...c.evidence, start: c.evidence.start + prefix.length, end: c.evidence.end + prefix.length },
    triggerEvidence: { ...c.triggerEvidence, start: c.triggerEvidence.start + prefix.length, end: c.triggerEvidence.end + prefix.length } });
  const result = run(text, [shift(q0), shift(r0)], { baseOffset: prefix.length });
  assert.equal(result.references[0].evidence.start, prefix.length + text.indexOf("En respuesta"));
});

test("limita el número de referencias y valida la configuración", () => {
  assert.throws(() => run("x", [], { maxReferences: MAX_NARRATIVE_QUESTION_RESPONSE_REFERENCES + 1 }));
  const text = Array.from({ length: 3 }, () => "En respuesta a tu pregunta.").join("\n");
  const result = run(text, [], { maxReferences: 1 });
  assert.equal(result.references.length, 1);
  assert.equal(result.status, "limit-reached");
});

test("no muta el texto ni los candidatos", () => {
  const text = "¿Qué? En respuesta a tu pregunta, sí.";
  const q = candidate("q1", "question", "¿Qué?", text);
  const r = candidate("r1", "response", "En respuesta a tu pregunta, sí.", text);
  const before = JSON.stringify([text, q, r]);
  run(text, [q, r]);
  assert.equal(JSON.stringify([text, q, r]), before);
});
