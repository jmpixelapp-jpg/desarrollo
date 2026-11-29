import test from "node:test";
import assert from "node:assert/strict";
import { assessNarrativePronounGrammaticalCompatibility } from "../dist/motor-literario.js";

const context = { projectId: "p1", documentId: "book1", revision: 4 };
const text = "La mujer Ana llegó. Ella sonrió.";
const anaEvidence = { documentId: "book1", revision: 4, start: 10, end: 13, excerpt: "Ana" };
const pronounEvidence = { documentId: "book1", revision: 4, start: 21, end: 25, excerpt: "Ella" };
const assessment = {
  id: "assessment-1", ...context, role: "speaker", pronoun: "Ella",
  pronounEvidence, candidates: [{
    entityId: "ana", entityKind: "character",
    mentionEvidence: anaEvidence, pronounEvidence, distanceInUtf16: 8,
    grammaticalCompatibility: "not-assessed"
  }],
  candidateStatus: "single-candidate", resolutionStatus: "not-confirmed",
  reviewStatus: "candidate"
};
const profile = {
  entityId: "ana", grammaticalGender: "feminine", grammaticalNumber: "singular",
  featureEvidence: { documentId: "book1", revision: 4, start: 4, end: 9, excerpt: "mujer" },
  source: "human-reviewed", status: "validated"
};
const morphology = {
  pronounEvidence, grammaticalGender: "feminine", grammaticalNumber: "singular"
};
function run(overrides = {}) {
  return assessNarrativePronounGrammaticalCompatibility({
    ...context, text, antecedentAssessments: [assessment],
    pronounMorphology: [morphology], entityProfiles: [profile], ...overrides
  });
}

test("marca compatibilidad cuando coinciden los rasgos validados", () => {
  const result = run().assessments[0].candidates[0];
  assert.equal(result.status, "compatible");
  assert.deepEqual(result.comparedFeatures, ["grammaticalGender", "grammaticalNumber"]);
  assert.deepEqual(result.mismatchedFeatures, []);
  assert.equal(result.source, "human-reviewed");
});

test("marca incompatibilidad si al menos un rasgo validado contradice", () => {
  const result = run({ pronounMorphology: [{ ...morphology, grammaticalGender: "masculine" }] })
    .assessments[0].candidates[0];
  assert.equal(result.status, "incompatible");
  assert.deepEqual(result.mismatchedFeatures, ["grammaticalGender"]);
});

test("compara solo los rasgos disponibles y no inventa los ausentes", () => {
  const result = run({
    pronounMorphology: [{ pronounEvidence, grammaticalNumber: "singular" }],
    entityProfiles: [{ ...profile, grammaticalGender: undefined }]
  }).assessments[0].candidates[0];
  assert.equal(result.status, "compatible");
  assert.deepEqual(result.comparedFeatures, ["grammaticalNumber"]);
});

test("deja sin evaluar cuando no existe morfología pronominal suficiente", () => {
  const result = run({ pronounMorphology: [] }).assessments[0].candidates[0];
  assert.equal(result.status, "insufficient-evidence");
  assert.deepEqual(result.comparedFeatures, []);
});

test("no atribuye rasgos al personaje si no existe perfil gramatical validado", () => {
  const result = run({ entityProfiles: [] }).assessments[0].candidates[0];
  assert.equal(result.status, "unprofiled");
  assert.equal(result.profileEvidence, undefined);
});

test("no convierte una coincidencia gramatical en correferencia confirmada", () => {
  const result = run().assessments[0];
  assert.equal(result.resolutionStatus, "not-confirmed");
  assert.equal(result.reviewStatus, "candidate");
});

test("rechaza evidencia gramatical que no coincide con el texto", () => {
  assert.throws(() => run({
    entityProfiles: [{ ...profile, featureEvidence: { ...profile.featureEvidence, excerpt: "hombre" } }]
  }));
});

test("rechaza perfiles contradictorios duplicados en vez de elegir uno", () => {
  assert.throws(() => run({ entityProfiles: [profile, { ...profile, grammaticalGender: "masculine" }] }));
});

test("rechaza perfiles no validados", () => {
  assert.throws(() => run({ entityProfiles: [{ ...profile, status: "candidate" }] }));
});

test("conserva offsets absolutos UTF-16 con baseOffset", () => {
  const prefix = "📚";
  const shifted = value => ({ ...value, start: value.start + prefix.length, end: value.end + prefix.length });
  const shiftedAssessment = {
    ...assessment, pronounEvidence: shifted(pronounEvidence),
    candidates: [{ ...assessment.candidates[0], mentionEvidence: shifted(anaEvidence), pronounEvidence: shifted(pronounEvidence) }]
  };
  const shiftedProfile = { ...profile, featureEvidence: shifted(profile.featureEvidence) };
  const result = assessNarrativePronounGrammaticalCompatibility({
    ...context, text, baseOffset: prefix.length,
    antecedentAssessments: [shiftedAssessment],
    pronounMorphology: [{ ...morphology, pronounEvidence: shifted(pronounEvidence) }],
    entityProfiles: [shiftedProfile]
  });
  assert.equal(result.assessments[0].candidates[0].status, "compatible");
  assert.equal(result.assessments[0].pronounEvidence.start, prefix.length + pronounEvidence.start);
});

test("respeta el límite de evaluaciones y declara cobertura parcial", () => {
  const second = { ...assessment, id: "assessment-2" };
  const result = run({ antecedentAssessments: [assessment, second], maxAssessments: 1 });
  assert.equal(result.assessments.length, 1);
  assert.equal(result.status, "limit-reached");
  assert.equal(result.processedAssessments, 1);
});

test("no modifica perfiles, morfología ni evaluaciones de antecedentes", () => {
  const input = {
    ...context, text, antecedentAssessments: [assessment],
    pronounMorphology: [morphology], entityProfiles: [profile]
  };
  const before = JSON.stringify(input);
  assessNarrativePronounGrammaticalCompatibility(input);
  assert.equal(JSON.stringify(input), before);
});
