import test from "node:test";
import assert from "node:assert/strict";
import { assessNarrativeVerbSubjectCompatibility } from "../dist/motor-literario.js";

function evidence(text, start, end, baseOffset = 0) {
  return {
    documentId: "chapter-1", revision: 4,
    start: start + baseOffset, end: end + baseOffset,
    excerpt: text.slice(start, end)
  };
}

function inputFor({
  text = "Ana salió.",
  verbStart = 4,
  verbEnd = 9,
  verbOverrides = {},
  subjectOverrides = {},
  baseOffset = 0,
  candidates = [{}]
} = {}) {
  const verbEvidence = evidence(text, verbStart, verbEnd, baseOffset);
  const verb = {
    id: "verb-1", projectId: "book-1", documentId: "chapter-1", revision: 4,
    sentenceId: "sentence-1", clauseId: "clause-1",
    language: "es", lemma: "salir", surface: verbEvidence.excerpt,
    person: 3, number: "singular", mood: "indicative", tense: "past",
    voice: "active", source: "human-reviewed", status: "validated",
    evidence: verbEvidence, ...verbOverrides
  };
  const subjectCandidates = candidates.map((candidate, index) => {
    const start = candidate.start ?? 0;
    const end = candidate.end ?? 3;
    const subjectEvidence = evidence(text, start, end, baseOffset);
    return {
      entityId: candidate.entityId ?? "character:ana",
      language: candidate.language ?? verb.language,
      projectId: "book-1", documentId: "chapter-1", revision: 4,
      sentenceId: candidate.sentenceId ?? "sentence-0",
      clauseId: candidate.clauseId ?? "clause-0",
      person: candidate.person ?? 3,
      number: candidate.number ?? "singular",
      source: candidate.source ?? "human-reviewed",
      status: candidate.status ?? "validated",
      evidence: subjectEvidence,
      ...subjectOverrides,
      ...candidate.overrides
    };
  });
  return {
    projectId: "book-1", documentId: "chapter-1", revision: 4,
    text, baseOffset, verb, subjectCandidates
  };
}

test("acepta concordancia validada de tercera persona singular", () => {
  const [result] = assessNarrativeVerbSubjectCompatibility(inputFor());
  assert.equal(result.status, "compatible");
  assert.equal(result.reason, "person-and-number-agree");
  assert.equal(result.resolutionStatus, "not-confirmed");
});

test("detecta incompatibilidad simultánea de persona y número", () => {
  const [result] = assessNarrativeVerbSubjectCompatibility(inputFor({
    verbOverrides: { person: 1, number: "plural" }
  }));
  assert.equal(result.status, "incompatible");
  assert.equal(result.reason, "person-and-number-mismatch");
});

test("distingue incompatibilidad de persona", () => {
  const [result] = assessNarrativeVerbSubjectCompatibility(inputFor({
    verbOverrides: { person: 1 }
  }));
  assert.equal(result.reason, "person-mismatch");
});

test("distingue incompatibilidad de número", () => {
  const [result] = assessNarrativeVerbSubjectCompatibility(inputFor({
    verbOverrides: { number: "plural" }
  }));
  assert.equal(result.reason, "number-mismatch");
});

test("no inventa persona cuando la morfología no la aporta", () => {
  const [result] = assessNarrativeVerbSubjectCompatibility(inputFor({
    verbOverrides: { person: null }
  }));
  assert.equal(result.status, "insufficient-evidence");
  assert.equal(result.reason, "missing-verb-person");
});

test("no inventa número cuando la morfología no lo aporta", () => {
  const [result] = assessNarrativeVerbSubjectCompatibility(inputFor({
    verbOverrides: { number: null }
  }));
  assert.equal(result.reason, "missing-verb-number");
});

test("las formas no finitas no se usan para concordancia personal", () => {
  const [result] = assessNarrativeVerbSubjectCompatibility(inputFor({
    verbOverrides: { person: null, number: null, mood: "infinitive", tense: "non-finite" }
  }));
  assert.equal(result.status, "not-applicable");
  assert.equal(result.reason, "non-finite-verb");
});

test("un imperativo requiere análisis del destinatario y no atribución de sujeto narrativo", () => {
  const [result] = assessNarrativeVerbSubjectCompatibility(inputFor({
    verbOverrides: { mood: "imperative" }
  }));
  assert.equal(result.status, "not-applicable");
  assert.equal(result.reason, "imperative-requires-addressee-analysis");
});

test("permite comparar morfología con antecedente de una cláusula anterior sin confirmar correferencia", () => {
  const [result] = assessNarrativeVerbSubjectCompatibility(inputFor());
  assert.equal(result.candidateEntityId, "character:ana");
  assert.equal(result.status, "compatible");
  assert.equal(result.resolutionStatus, "not-confirmed");
});

test("admite concordancia de primera persona plural en portugués", () => {
  const text = "Nós entramos.";
  const [result] = assessNarrativeVerbSubjectCompatibility(inputFor({
    text, verbStart: 4, verbEnd: 12,
    verbOverrides: { language: "pt", person: 1, number: "plural", lemma: "entrar", surface: "entramos" },
    candidates: [{ person: 1, number: "plural", start: 0, end: 3 }]
  }));
  assert.equal(result.status, "compatible");
});

test("admite concordancia de tercera persona singular en inglés", () => {
  const text = "She walks.";
  const [result] = assessNarrativeVerbSubjectCompatibility(inputFor({
    text, verbStart: 4, verbEnd: 9,
    verbOverrides: { language: "en", lemma: "walk", surface: "walks", tense: "present" },
    candidates: [{ person: 3, number: "singular", start: 0, end: 3 }]
  }));
  assert.equal(result.status, "compatible");
});

test("valida offsets UTF-16 absolutos con baseOffset", () => {
  const text = "Ana salió.";
  const [result] = assessNarrativeVerbSubjectCompatibility(inputFor({
    text, baseOffset: 2
  }));
  assert.equal(result.status, "compatible");
  assert.equal(result.verbEvidence.start, 6);
});

test("rechaza evidencia verbal cuyo fragmento no coincide", () => {
  assert.throws(() => assessNarrativeVerbSubjectCompatibility(inputFor({
    verbOverrides: {
      evidence: { documentId: "chapter-1", revision: 4, start: 4, end: 9, excerpt: "entró" }
    }
  })), /no coincide con el texto/);
});

test("rechaza anotaciones morfológicas no validadas", () => {
  assert.throws(() => assessNarrativeVerbSubjectCompatibility(inputFor({
    verbOverrides: { status: "candidate" }
  })), /debe estar validada/);
});

test("rechaza perfiles de sujeto de otra revisión", () => {
  assert.throws(() => assessNarrativeVerbSubjectCompatibility(inputFor({
    subjectOverrides: { revision: 3 }
  })), /mismo documento y revisión/);
});

test("rechaza IDs duplicados de candidatos", () => {
  assert.throws(() => assessNarrativeVerbSubjectCompatibility(inputFor({
    candidates: [{}, {}]
  })), /único/);
});

test("no muta anotaciones ni texto de entrada", () => {
  const input = inputFor();
  const before = JSON.stringify(input);
  assessNarrativeVerbSubjectCompatibility(input);
  assert.equal(JSON.stringify(input), before);
});

test("devuelve una lista vacía cuando no hay candidatos", () => {
  assert.deepEqual(assessNarrativeVerbSubjectCompatibility(inputFor({ candidates: [] })), []);
});


test("no usa etiquetas morfológicas desconocidas para declarar compatibilidad", () => {
  const [result] = assessNarrativeVerbSubjectCompatibility(inputFor({
    verbOverrides: { mood: "unknown", tense: "unknown", person: 3, number: "singular" }
  }));
  assert.equal(result.status, "insufficient-evidence");
  assert.equal(result.reason, "unknown-morphology");
});

test("rechaza perfiles sin identificación de cláusula", () => {
  assert.throws(() => assessNarrativeVerbSubjectCompatibility(inputFor({
    subjectOverrides: { clauseId: "" }
  })), /misma cláusula/);
});


test("rechaza una forma finita etiquetada como tiempo no finito", () => {
  assert.throws(() => assessNarrativeVerbSubjectCompatibility(inputFor({
    verbOverrides: { tense: "non-finite" }
  })), /forma finita/);
});


test("no compara concordancia entre anotaciones de idiomas distintos", () => {
  const [result] = assessNarrativeVerbSubjectCompatibility(inputFor({
    verbOverrides: { language: "en" },
    candidates: [{ language: "es" }]
  }));
  assert.equal(result.status, "insufficient-evidence");
  assert.equal(result.reason, "language-mismatch");
  assert.equal(result.resolutionStatus, "not-confirmed");
});
