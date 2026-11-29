import test from "node:test";
import assert from "node:assert/strict";
import { assessNarrativePronounSyntacticContext } from "../dist/motor-literario.js";

const context = { projectId: "p1", documentId: "book1", revision: 2 };
const text = "Ana vio a Bruno. Él se fue.";
const ana = { documentId: "book1", revision: 2, start: 0, end: 3, excerpt: "Ana" };
const bruno = { documentId: "book1", revision: 2, start: 10, end: 15, excerpt: "Bruno" };
const pronoun = { documentId: "book1", revision: 2, start: 17, end: 19, excerpt: "Él" };
const assessment = {
  id: "antecedent-1", ...context, role: "speaker", pronoun: "Él",
  pronounEvidence: pronoun, candidates: [{
    entityId: "bruno", entityKind: "character",
    mentionEvidence: bruno, pronounEvidence: pronoun, distanceInUtf16: 2,
    grammaticalCompatibility: "not-assessed"
  }],
  candidateStatus: "single-candidate", resolutionStatus: "not-confirmed",
  reviewStatus: "candidate"
};
const syntax = {
  pronounEvidence: pronoun, syntacticFunction: "subject",
  clauseId: "clause-2", sentenceId: "sentence-2",
  source: "human-reviewed", status: "validated"
};
const antecedentSyntax = {
  entityId: "bruno", mentionEvidence: bruno,
  syntacticFunction: "direct-object", clauseId: "clause-1",
  sentenceId: "sentence-1", source: "validated-parser", status: "validated"
};
const relation = {
  entityId: "bruno", pronounEvidence: pronoun, antecedentEvidence: bruno,
  relation: "separate-clauses", source: "human-reviewed", status: "validated"
};
function run(overrides = {}) {
  return assessNarrativePronounSyntacticContext({
    ...context, text, antecedentAssessments: [assessment],
    pronounSyntax: [syntax], antecedentSyntax: [antecedentSyntax],
    clauseRelations: [relation], ...overrides
  });
}

test("expone funciones sintácticas validadas sin confundirlas con identidad", () => {
  const result = run().assessments[0];
  assert.equal(result.pronounFunction, "subject");
  assert.equal(result.candidates[0].antecedentFunction, "direct-object");
  assert.equal(result.resolutionStatus, "not-confirmed");
});

test("clasifica una relación entre cláusulas a partir de anotación validada", () => {
  const candidate = run().assessments[0].candidates[0];
  assert.equal(candidate.clauseRelation, "separate-clauses");
  assert.equal(candidate.structuralContext, "cross-clause");
});

test("distingue cláusulas coordinadas", () => {
  const candidate = run({
    clauseRelations: [{ ...relation, relation: "coordinated-clauses" }]
  }).assessments[0].candidates[0];
  assert.equal(candidate.structuralContext, "coordinated");
});

test("no confunde relación subordinada con coordinación", () => {
  const candidate = run({
    clauseRelations: [{ ...relation, relation: "matrix-to-subordinate" }]
  }).assessments[0].candidates[0];
  assert.equal(candidate.structuralContext, "cross-clause");
  assert.equal(candidate.clauseRelation, "matrix-to-subordinate");
});

test("marca reflexividad para análisis de binding especializado, no para resolverla", () => {
  const result = run({
    pronounSyntax: [{ ...syntax, syntacticFunction: "reflexive" }]
  }).assessments[0];
  assert.equal(result.pronounFunction, "reflexive");
  assert.equal(result.candidates[0].bindingAssessment, "requires-specialized-binding-analysis");
  assert.equal(result.resolutionStatus, "not-confirmed");
});

test("no inventa funciones ni relaciones ausentes", () => {
  const result = run({
    pronounSyntax: [], antecedentSyntax: [], clauseRelations: []
  }).assessments[0];
  assert.equal(result.pronounFunction, "not-provided");
  assert.equal(result.candidates[0].antecedentFunction, undefined);
  assert.equal(result.candidates[0].structuralContext, "unknown");
  assert.equal(result.candidates[0].clauseRelation, "not-provided");
});

test("rechaza evidencia que no coincide con el texto", () => {
  assert.throws(() => run({
    pronounSyntax: [{ ...syntax, pronounEvidence: { ...pronoun, excerpt: "El" } }]
  }));
});

test("rechaza anotaciones sin validación o con función desconocida", () => {
  assert.throws(() => run({
    pronounSyntax: [{ ...syntax, status: "candidate" }]
  }));
  assert.throws(() => run({
    pronounSyntax: [{ ...syntax, syntacticFunction: "agent" }]
  }));
});

test("rechaza relaciones de cláusula duplicadas para el mismo par", () => {
  assert.throws(() => run({ clauseRelations: [relation, relation] }));
});

test("conserva offsets UTF-16 absolutos con prefijo suplementario", () => {
  const prefix = "📖";
  const shift = evidence => ({ ...evidence, start: evidence.start + prefix.length, end: evidence.end + prefix.length });
  const shiftedPronoun = shift(pronoun);
  const shiftedBruno = shift(bruno);
  const shiftedAssessment = {
    ...assessment, pronounEvidence: shiftedPronoun,
    candidates: [{ ...assessment.candidates[0], mentionEvidence: shiftedBruno, pronounEvidence: shiftedPronoun }]
  };
  const result = assessNarrativePronounSyntacticContext({
    ...context, text, baseOffset: prefix.length,
    antecedentAssessments: [shiftedAssessment],
    pronounSyntax: [{ ...syntax, pronounEvidence: shiftedPronoun }],
    antecedentSyntax: [{ ...antecedentSyntax, mentionEvidence: shiftedBruno }],
    clauseRelations: [{ ...relation, pronounEvidence: shiftedPronoun, antecedentEvidence: shiftedBruno }]
  });
  assert.equal(result.assessments[0].candidates[0].structuralContext, "cross-clause");
});

test("declara el truncamiento sin ocultar evaluaciones pendientes", () => {
  const second = { ...assessment, id: "antecedent-2" };
  const result = run({ antecedentAssessments: [assessment, second], maxAssessments: 1 });
  assert.equal(result.status, "limit-reached");
  assert.equal(result.processedAssessments, 1);
});

test("no modifica las anotaciones ni los candidatos recibidos", () => {
  const input = {
    ...context, text, antecedentAssessments: [assessment],
    pronounSyntax: [syntax], antecedentSyntax: [antecedentSyntax],
    clauseRelations: [relation]
  };
  const before = JSON.stringify(input);
  assessNarrativePronounSyntacticContext(input);
  assert.equal(JSON.stringify(input), before);
});

test("rechaza anotaciones sintácticas huérfanas que no pertenecen a candidatos", () => {
  const other = { ...bruno, start: 0, end: 3, excerpt: "Ana" };
  assert.throws(() => run({
    antecedentSyntax: [{ ...antecedentSyntax, mentionEvidence: other }]
  }));
});

test("rechaza relaciones entre pronombres y antecedentes no evaluados", () => {
  assert.throws(() => run({
    clauseRelations: [{ ...relation, entityId: "another-character" }]
  }));
});
