import test from "node:test";
import assert from "node:assert/strict";
import { associateNarrativeQuestionsAndResponses } from "../dist/motor-literario.js";

const context = { projectId: "p1", documentId: "book1", revision: 4 };
function candidate(id, kind, text, start) {
  const evidence = { documentId: context.documentId, revision: context.revision, start, end: start + text.length, excerpt: text };
  return {
    id, ...context, kind, evidence, triggerEvidence: evidence,
    trigger: text, epistemicFrame: "uncertain", associationStatus: "not-assessed",
    confidence: "medium", reviewStatus: "candidate"
  };
}
const text = "¿Dónde está la llave? Luis respondió a la pregunta: «En el cajón».";
const questionText = "¿Dónde está la llave?";
const responseText = "Luis respondió a la pregunta: «En el cajón».";
const referenceText = "respondió a la pregunta";
function fixture() {
  const q = candidate("q1", "question", questionText, text.indexOf(questionText));
  const r = candidate("r1", "response", responseText, text.indexOf(responseText));
  const evidence = { documentId: context.documentId, revision: context.revision,
    start: text.indexOf(referenceText), end: text.indexOf(referenceText) + referenceText.length, excerpt: referenceText };
  return { input: { ...context, text, candidates: [q, r],
    proposals: [{ id: "link1", questionOrRequestCandidateIds: ["q1"], responseCandidateId: "r1",
      relationKind: "answers-question", provenance: "text-explicit-reference", evidence }] }, q, r, evidence };
}

test("acepta una referencia explícita y conserva la procedencia", () => {
  const { input } = fixture();
  const result = associateNarrativeQuestionsAndResponses(input);
  assert.equal(result.associations[0].status, "associated");
  assert.equal(result.associations[0].questionOrRequestCandidateId, "q1");
  assert.equal(result.associations[0].provenance, "text-explicit-reference");
  assert.equal(result.associations[0].semanticSufficiency, "not-assessed");
  assert.equal(result.associations[0].fulfillmentStatus, "not-assessed");
});

test("conserva ambigüedad cuando la referencia puede apuntar a varias preguntas", () => {
  const { input } = fixture();
  const secondQuestion = "¿Quién tiene la llave?";
  input.text += " " + secondQuestion;
  const q2 = candidate("q2", "question", secondQuestion, input.text.indexOf(secondQuestion));
  input.candidates = [...input.candidates, q2];
  input.proposals[0].questionOrRequestCandidateIds = ["q1", "q2"];
  const result = associateNarrativeQuestionsAndResponses(input);
  assert.equal(result.associations[0].status, "ambiguous");
  assert.equal(result.associations[0].questionOrRequestCandidateId, undefined);
  assert.equal(result.rejectedByAmbiguity, 1);
});

test("admite una asociación explícita revisada por una persona", () => {
  const { input } = fixture();
  input.proposals[0].provenance = "human-reviewed";
  const result = associateNarrativeQuestionsAndResponses(input);
  assert.equal(result.associations[0].provenance, "human-reviewed");
});

test("no asocia por mera proximidad: sin propuesta no produce vínculos", () => {
  const { input } = fixture();
  input.proposals = [];
  assert.equal(associateNarrativeQuestionsAndResponses(input).associations.length, 0);
});

test("rechaza evidencia que no coincide literalmente con la fuente", () => {
  const { input } = fixture();
  input.proposals[0].evidence = { ...input.proposals[0].evidence, excerpt: "respondió a otra cosa" };
  assert.throws(() => associateNarrativeQuestionsAndResponses(input), /evidencia/i);
});

test("rechaza candidatos de otra revisión o documento", () => {
  const { input } = fixture();
  input.candidates[1] = { ...input.candidates[1], revision: 3 };
  assert.throws(() => associateNarrativeQuestionsAndResponses(input), /revisión/i);
});

test("rechaza IDs de candidatos inexistentes y relaciones incompatibles", () => {
  const { input } = fixture();
  input.proposals[0].questionOrRequestCandidateIds = ["missing"];
  assert.throws(() => associateNarrativeQuestionsAndResponses(input), /inexistente/i);
  const f = fixture();
  f.input.proposals[0].relationKind = "responds-to-request";
  assert.throws(() => associateNarrativeQuestionsAndResponses(f.input), /compatible/i);
});

test("rechaza propuestas duplicadas y candidatos duplicados", () => {
  const { input } = fixture();
  input.proposals.push({ ...input.proposals[0] });
  assert.throws(() => associateNarrativeQuestionsAndResponses(input), /duplicada/i);
  const f = fixture();
  f.input.candidates.push({ ...f.input.candidates[0] });
  assert.throws(() => associateNarrativeQuestionsAndResponses(f.input), /duplicado/i);
});

test("valida desplazamiento base con offsets UTF-16 absolutos", () => {
  const prefix = "📚";
  const { input } = fixture();
  input.baseOffset = prefix.length;
  for (const c of input.candidates) {
    c.evidence = { ...c.evidence, start: c.evidence.start + prefix.length, end: c.evidence.end + prefix.length };
    c.triggerEvidence = c.evidence;
  }
  input.proposals[0].evidence = { ...input.proposals[0].evidence,
    start: input.proposals[0].evidence.start + prefix.length, end: input.proposals[0].evidence.end + prefix.length };
  assert.equal(associateNarrativeQuestionsAndResponses(input).associations[0].status, "associated");
});

test("limita propuestas y hace visible el truncamiento", () => {
  const { input } = fixture();
  input.maxProposals = 1;
  input.proposals.push({ ...input.proposals[0], id: "link2" });
  const result = associateNarrativeQuestionsAndResponses(input);
  assert.equal(result.status, "limit-reached");
  assert.equal(result.processedProposals, 1);
});

test("no muta candidatos ni propuestas recibidos", () => {
  const { input } = fixture();
  const before = JSON.stringify(input);
  associateNarrativeQuestionsAndResponses(input);
  assert.equal(JSON.stringify(input), before);
});
