import test from "node:test";
import assert from "node:assert/strict";
import { discoverNarrativeEllipticalSubjects } from "../dist/motor-literario.js";

const ana = {
  projectId: "book-1", id: "character:ana", kind: "character",
  canonicalName: "Ana", normalizedName: "ana", aliases: [],
  evidence: [], firstSeenAt: 1, lastSeenAt: 1, extractionVersion: 1
};
const bruno = { ...ana, id: "character:bruno", canonicalName: "Bruno", normalizedName: "bruno" };

function observation(id, start, end, subjectId, mentioned = []) {
  return {
    id, projectId: "book-1", documentId: "chapter-1", revision: 2,
    kind: "action", action: "caminar", surface: "salió",
    grammaticalTense: "past-preterite",
    epistemicFrame: "narrator-asserted",
    ...(subjectId ? { grammaticalSubjectCandidate: {
      entityId: subjectId, voice: "active",
      evidence: { documentId: "chapter-1", revision: 2, start, end: start + 3, excerpt: "Ana" }
    } } : {}),
    mentionedCharacterIds: mentioned,
    mentionedEntityIds: [], entityMentionEvidence: [],
    polarity: "affirmed", confidence: "medium", reviewStatus: "candidate",
    actionEvidence: { documentId: "chapter-1", revision: 2, start: end - 5, end, excerpt: "salió" },
    evidence: { documentId: "chapter-1", revision: 2, start, end, excerpt: "Ana salió." }
  };
}
function discover(text, observations, entities = [ana], overrides = {}) {
  const baseOffset = overrides.baseOffset ?? 0;
  const evidenceFor = evidence => ({
    ...evidence,
    excerpt: text.slice(evidence.start - baseOffset, evidence.end - baseOffset)
  });
  const normalizedObservations = observations.map(item => {
    const evidence = evidenceFor(item.evidence);
    return {
      ...item,
      evidence,
      actionEvidence: evidence,
      surface: evidence.excerpt,
      ...(item.grammaticalSubjectCandidate ? {
        grammaticalSubjectCandidate: {
          ...item.grammaticalSubjectCandidate,
          evidence: evidenceFor(item.grammaticalSubjectCandidate.evidence)
        }
      } : {}),
      ...(item.unresolvedReferences ? {
        unresolvedReferences: item.unresolvedReferences.map(reference => ({
          ...reference, evidence: evidenceFor(reference.evidence)
        }))
      } : {})
    };
  });
  return discoverNarrativeEllipticalSubjects({
    projectId: "book-1", documentId: "chapter-1", revision: 2,
    text, observations: normalizedObservations, entities, ...overrides
  });
}

test("propone continuidad de sujeto omitido tras sujeto activo explícito", () => {
  const text = "Ana abrió la puerta. Después salió corriendo.";
  const first = observation("o1", 0, 20, ana.id, [ana.id]);
  const second = observation("o2", 21, text.length, undefined, []);
  const [candidate] = discover(text, [first, second]);
  assert.equal(candidate.candidateEntityId, ana.id);
  assert.equal(candidate.observationId, "o2");
  assert.equal(candidate.status, "candidate");
  assert.equal(candidate.basis, "adjacent-explicit-subject-without-intervening-character-mention");
});

test("no propaga sujetos desde una acción anterior que ya era hipotética", () => {
  const text = "Ana abrió la puerta. Después salió corriendo. Luego regresó.";
  const first = observation("o1", 0, 20, ana.id, [ana.id]);
  const second = observation("o2", 21, 45, undefined, []);
  const third = observation("o3", 46, text.length, undefined, []);
  const candidates = discover(text, [first, second, third]);
  assert.deepEqual(candidates.map(item => item.observationId), ["o2"]);
});

test("se abstiene cuando aparece otro personaje entre acciones", () => {
  const text = "Ana abrió la puerta. Bruno entró. Después salió.";
  const first = observation("o1", 0, 20, ana.id, [ana.id]);
  const second = observation("o2", 21, 33, bruno.id, [bruno.id]);
  const third = observation("o3", 34, text.length, undefined, []);
  assert.deepEqual(discover(text, [first, third], [ana, bruno]), []);
});

test("se abstiene ante saltos de párrafo", () => {
  const text = "Ana abrió la puerta.\n\nDespués salió.";
  const first = observation("o1", 0, 20, ana.id, [ana.id]);
  const second = observation("o2", 22, text.length, undefined, []);
  assert.deepEqual(discover(text, [first, second]), []);
});

test("respeta la distancia máxima y los offsets UTF-16 absolutos", () => {
  const prefix = "😀 ";
  const text = "Ana abrió la puerta.  Después salió.";
  const first = observation("o1", prefix.length, prefix.length + 20, ana.id, [ana.id]);
  const second = observation("o2", prefix.length + 22, prefix.length + text.length, undefined, []);
  assert.equal(discover(text, [first, second], [ana], { baseOffset: prefix.length }).length, 1);
  assert.deepEqual(discover(text, [first, second], [ana], { baseOffset: prefix.length, maxDistance: 1 }), []);
});

test("rechaza observaciones de otra revisión o fuera del documento", () => {
  const invalid = { ...observation("o1", 0, 10, ana.id, [ana.id]), revision: 3 };
  assert.throws(() => discover("Ana salió.", [invalid]), /mismo documento/);
});

test("no interpreta menciones parciales dentro de palabras como personajes intermedios", () => {
  const text = "Ana abrió la puerta. Anabel salió.";
  const first = observation("o1", 0, 20, ana.id, [ana.id]);
  const second = observation("o2", 21, text.length, undefined, []);
  assert.equal(discover(text, [first, second]).length, 1);
});

test("rechaza evidencia de sujeto antecedente de otro documento", () => {
  const first = {
    ...observation("o1", 0, 20, ana.id, [ana.id]),
    grammaticalSubjectCandidate: {
      entityId: ana.id, voice: "active",
      evidence: { documentId: "other", revision: 2, start: 0, end: 3, excerpt: "Ana" }
    }
  };
  const second = observation("o2", 21, 35, undefined, []);
  assert.throws(() => discover("Ana abrió la puerta. Después salió.", [first, second]),
    /evidencia de sujeto gramatical/);
});

test("trata metacaracteres del nombre como texto literal al buscar menciones intermedias", () => {
  const special = {
    ...ana,
    id: "character:special",
    canonicalName: "A.*",
    normalizedName: "a.*"
  };
  const text = "Ana abrió la puerta. Ax se escondió. Después salió.";
  const first = observation("o1", 0, 20, ana.id, [ana.id]);
  const second = observation("o2", text.indexOf("Después"), text.length, undefined, []);
  assert.equal(discover(text, [first, second], [ana, special]).length, 1,
    "A.* no debe comportarse como una expresión comodín que coincida con Ax");
});

test("reconoce la mención literal de un nombre que contiene metacaracteres", () => {
  const special = {
    ...ana,
    id: "character:special",
    canonicalName: "A.*",
    normalizedName: "a.*"
  };
  const text = "Ana abrió la puerta. A.* se escondió. Después salió.";
  const first = observation("o1", 0, 20, ana.id, [ana.id]);
  const second = observation("o2", text.indexOf("Después"), text.length, undefined, []);
  assert.deepEqual(discover(text, [first, second], [ana, special]), [],
    "la mención literal del personaje intermedio debe impedir la propagación");
});



test("no atribuye el sujeto omitido cuando la acción contiene una referencia pronominal pendiente", () => {
  const text = "Ana abrió la puerta. Después ella salió.";
  const first = observation("o1", 0, 20, ana.id, [ana.id]);
  const second = {
    ...observation("o2", 21, text.length, undefined, []),
    unresolvedReferences: [{
      pronoun: "ella", candidateEntityIds: [ana.id],
      evidence: { documentId: "chapter-1", revision: 2, start: 29, end: 33, excerpt: "ella" }
    }]
  };
  assert.deepEqual(discover(text, [first, second]), []);
});

test("no interpreta infinitivos ni gerundios como nuevas cláusulas finitas", () => {
  const text = "Ana abrió la puerta. Después de salir, sonrió.";
  const first = observation("o1", 0, 20, ana.id, [ana.id]);
  const second = {
    ...observation("o2", 21, text.length, undefined, []),
    grammaticalTense: "gerund"
  };
  assert.deepEqual(discover(text, [first, second]), []);
});

test("no propaga sujeto dentro de un marco mental o de discurso referido", () => {
  const text = "Ana abrió la puerta. Después salió.";
  const first = {
    ...observation("o1", 0, 20, ana.id, [ana.id]),
    epistemicFrame: "character-belief"
  };
  const second = observation("o2", 21, text.length, undefined, []);
  assert.deepEqual(discover(text, [first, second]), []);
});

test("rechaza evidencia de sujeto que pertenece al texto pero no al nombre de la entidad", () => {
  const text = "Ana abrió la puerta. Después salió.";
  const first = {
    ...observation("o1", 0, 20, ana.id, [ana.id]),
    grammaticalSubjectCandidate: {
      entityId: ana.id, voice: "active",
      evidence: { documentId: "chapter-1", revision: 2, start: 13, end: 19, excerpt: "puerta" }
    }
  };
  const second = observation("o2", 21, text.length, undefined, []);
  assert.throws(() => discover(text, [first, second]), /nombre o alias/);
});

test("rechaza sujetos gramaticales de entidades no mencionadas en la observación", () => {
  const text = "Ana abrió la puerta. Después salió.";
  const first = observation("o1", 0, 20, ana.id, []);
  const second = observation("o2", 21, text.length, undefined, []);
  assert.throws(() => discover(text, [first, second]), /personaje mencionado/);
});

test("rechaza IDs de observación duplicados", () => {
  const text = "Ana abrió la puerta. Después salió.";
  const first = observation("o1", 0, 20, ana.id, [ana.id]);
  const second = observation("o1", 21, text.length, undefined, []);
  assert.throws(() => discover(text, [first, second]), /únicas/);
});

test("rechaza observaciones con evidencia de acción fuera de su segmento", () => {
  const text = "Ana abrió la puerta. Después salió.";
  const firstEvidence = { documentId: "chapter-1", revision: 2, start: 0, end: 20, excerpt: text.slice(0, 20) };
  const secondEvidence = { documentId: "chapter-1", revision: 2, start: 21, end: text.length, excerpt: text.slice(21) };
  const first = {
    ...observation("o1", 0, 20, ana.id, [ana.id]),
    evidence: firstEvidence, actionEvidence: firstEvidence, surface: firstEvidence.excerpt,
    grammaticalSubjectCandidate: {
      entityId: ana.id, voice: "active",
      evidence: { documentId: "chapter-1", revision: 2, start: 0, end: 3, excerpt: "Ana" }
    }
  };
  const second = {
    ...observation("o2", 21, text.length, undefined, []),
    evidence: secondEvidence, surface: "Ana",
    actionEvidence: { documentId: "chapter-1", revision: 2, start: 0, end: 3, excerpt: "Ana" }
  };
  assert.throws(() => discoverNarrativeEllipticalSubjects({
    projectId: "book-1", documentId: "chapter-1", revision: 2,
    text, observations: [first, second], entities: [ana]
  }), /contenida en la observación/);
});


test("se abstiene ante separadores de párrafo CRLF y Unicode", () => {
  for (const separator of [String.fromCharCode(13, 10, 32, 9, 13, 10), String.fromCharCode(0x2029)]) {
    const text = "Ana abrió la puerta." + separator + "Después salió.";
    const first = observation("o1", 0, 20, ana.id, [ana.id]);
    const start = text.indexOf("Después");
    const second = observation("o2", start, text.length, undefined, []);
    assert.deepEqual(discover(text, [first, second]), []);
  }
});

test("rechaza contradicciones entre mención única y lista de personajes", () => {
  const text = "Ana abrió la puerta. Después salió.";
  const first = {
    ...observation("o1", 0, 20, ana.id, [ana.id]),
    singleMentionedCharacterId: bruno.id
  };
  const second = observation("o2", 21, text.length, undefined, []);
  assert.throws(() => discover(text, [first, second]), /mención única/);
});


test("rechaza referencias pronominales cuya forma literal no coincide con la evidencia", () => {
  const text = "Ana abrió la puerta. Después ella salió.";
  const first = observation("o1", 0, 20, ana.id, [ana.id]);
  const second = {
    ...observation("o2", 21, text.length, undefined, []),
    unresolvedReferences: [{
      pronoun: "él", candidateEntityIds: [ana.id],
      evidence: { documentId: "chapter-1", revision: 2, start: 29, end: 33, excerpt: "ella" }
    }]
  };
  assert.throws(() => discover(text, [first, second]), /coincidir con el pronombre/);
});

test("rechaza objetos como candidatos de una referencia a personaje", () => {
  const object = { ...ana, id: "object:door", kind: "object", canonicalName: "Puerta" };
  const text = "Ana abrió la puerta. Después ella salió.";
  const first = observation("o1", 0, 20, ana.id, [ana.id]);
  const second = {
    ...observation("o2", 21, text.length, undefined, []),
    unresolvedReferences: [{
      pronoun: "ella", candidateEntityIds: [object.id],
      evidence: { documentId: "chapter-1", revision: 2, start: 29, end: 33, excerpt: "ella" }
    }]
  };
  assert.throws(() => discover(text, [first, second], [ana, object]), /entidad personaje inexistente/);
});
