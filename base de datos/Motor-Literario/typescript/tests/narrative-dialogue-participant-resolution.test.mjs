import test from "node:test";
import assert from "node:assert/strict";
import {
  discoverNarrativeDialogueSpeakers,
  discoverNarrativeQuestionsAndResponses,
  resolveNarrativeDialogueParticipants
} from "../dist/motor-literario.js";

const ana = { projectId: "p1", id: "ana", kind: "character", canonicalName: "Ana", normalizedName: "ana", aliases: [], evidence: [], firstSeenAt: 0, lastSeenAt: 0, extractionVersion: 1 };
const bruno = { ...ana, id: "bruno", canonicalName: "Bruno", normalizedName: "bruno" };
const context = { projectId: "p1", documentId: "book1", revision: 3 };
function run(text, entities = [ana, bruno], baseOffset = 0) {
  const interventions = discoverNarrativeQuestionsAndResponses({ ...context, text, baseOffset }).candidates;
  const dialogueSegments = discoverNarrativeDialogueSpeakers({ ...context, text, entities, baseOffset });
  return resolveNarrativeDialogueParticipants({ ...context, text, entities, interventions, dialogueSegments, baseOffset });
}

test("identifica quién pregunta y a quién dirige la pregunta sin intercambiar los roles", () => {
  const text = "Ana preguntó a Bruno: «¿Dónde está la llave?»";
  const result = run(text);
  const assignment = result.assignments.find(item => item.interventionKind === "question");
  assert.equal(assignment.speakerStatus, "explicit-single");
  assert.equal(assignment.speakerCandidates[0].entityId, ana.id);
  assert.equal(assignment.addresseeStatus, "explicit-single");
  assert.equal(assignment.addresseeCandidates[0].entityId, bruno.id);
  assert.notEqual(assignment.speakerCandidates[0].entityId, assignment.addresseeCandidates[0].entityId);
});

test("identifica al emisor de una respuesta y su destinatario explícito", () => {
  const text = "«La llave está aquí», respondió Bruno a Ana.";
  const result = run(text);
  const assignment = result.assignments.find(item => item.interventionKind === "response");
  assert.equal(assignment.speakerCandidates[0].entityId, bruno.id);
  assert.equal(assignment.addresseeCandidates[0].entityId, ana.id);
});

test("no atribuye una intervención sin etiqueta explícita al último personaje mencionado", () => {
  const text = "Ana miró a Bruno.\n«No lo sé», respondió.";
  const result = run(text);
  const assignment = result.assignments.find(item => item.interventionKind === "response");
  assert.equal(assignment.speakerStatus, "unresolved");
  assert.deepEqual(assignment.speakerCandidates, []);
});

test("conserva ambigüedad cuando dos personajes aparecen como emisores explícitos", () => {
  const text = "«Nos iremos», respondieron Ana y Bruno. ¿Estás listo?";
  const result = run(text);
  const assignment = result.assignments.find(item => item.interventionKind === "question");
  assert.equal(assignment.speakerStatus, "not-dialogue");
  const dialogue = result.assignments.find(item => item.interventionKind === "response");
  assert.equal(dialogue.speakerStatus, "ambiguous");
  assert.equal(dialogue.speakerCandidates.length, 2);
});

test("identifica emisor y destinatario de una solicitud reportada con diálogo explícito", () => {
  const text = "Ana pidió a Bruno: «Cierra la puerta»";
  const result = run(text);
  const assignment = result.assignments.find(item => item.interventionKind === "request");
  assert.equal(assignment.speakerStatus, "explicit-single");
  assert.equal(assignment.speakerCandidates[0].entityId, ana.id);
  assert.equal(assignment.addresseeStatus, "explicit-single");
  assert.equal(assignment.addresseeCandidates[0].entityId, bruno.id);
});

test("no confunde un personaje mencionado dentro de la pregunta con su destinatario", () => {
  const text = "Ana preguntó: «¿Vas a ver a Bruno?»";
  const result = run(text);
  const assignment = result.assignments.find(item => item.interventionKind === "question");
  assert.equal(assignment.speakerCandidates[0].entityId, ana.id);
  assert.equal(assignment.addresseeStatus, "unresolved");
  assert.deepEqual(assignment.addresseeCandidates, []);
});

test("no inventa destinatario cuando la etiqueta no contiene una relación preposicional explícita", () => {
  const text = "Ana preguntó: «¿Vienes?»";
  const result = run(text, [ana]);
  const assignment = result.assignments.find(item => item.interventionKind === "question");
  assert.equal(assignment.speakerCandidates[0].entityId, ana.id);
  assert.equal(assignment.addresseeStatus, "unresolved");
});

test("mantiene sin participante las intervenciones narradas fuera del diálogo reconocido", () => {
  const text = "Ana preguntó si Bruno volvería antes del amanecer.";
  const result = run(text);
  const assignment = result.assignments.find(item => item.interventionKind === "question");
  assert.equal(assignment.speakerStatus, "not-dialogue");
  assert.equal(assignment.addresseeStatus, "not-dialogue");
});

test("valida proyecto, revisión y evidencia literal", () => {
  const text = "Ana preguntó a Bruno: «¿Vienes?»";
  const interventions = discoverNarrativeQuestionsAndResponses({ ...context, text }).candidates;
  const dialogueSegments = discoverNarrativeDialogueSpeakers({ ...context, text, entities: [ana, bruno] });
  assert.throws(() => resolveNarrativeDialogueParticipants({
    ...context, text, entities: [ana, bruno], interventions: [{ ...interventions[0], revision: 2 }],
    dialogueSegments
  }), /proyecto, documento o revisión/);
  assert.throws(() => resolveNarrativeDialogueParticipants({
    ...context, text, entities: [ana, bruno],
    interventions: [{ ...interventions[0], evidence: { ...interventions[0].evidence, excerpt: "falso" } }],
    dialogueSegments
  }), /evidencia/);
});

test("conserva offsets UTF-16 absolutos con prefijo emoji", () => {
  const prefix = "📚";
  const text = "Ana preguntó a Bruno: «¿Vienes?»";
  const result = run(text, [ana, bruno], prefix.length);
  const assignment = result.assignments.find(item => item.interventionKind === "question");
  assert.equal(assignment.speakerCandidates[0].nameEvidence.excerpt, "Ana");
  assert.equal(assignment.speakerCandidates[0].nameEvidence.start, prefix.length + text.indexOf("Ana"));
  assert.equal(assignment.addresseeCandidates[0].nameEvidence.start, prefix.length + text.indexOf("Bruno"));
});

test("informa el límite de asignaciones sin presentar una muestra como completa", () => {
  const text = "Ana preguntó: «¿Vienes?» ¿Y mañana?";
  const interventions = discoverNarrativeQuestionsAndResponses({ ...context, text }).candidates;
  const dialogueSegments = discoverNarrativeDialogueSpeakers({ ...context, text, entities: [ana] });
  const result = resolveNarrativeDialogueParticipants({
    ...context, text, entities: [ana], interventions, dialogueSegments, maxAssignments: 1
  });
  assert.equal(result.status, "limit-reached");
  assert.equal(result.processedInterventions, 1);
});

test("no muta candidatos, segmentos ni entidades", () => {
  const text = "Ana preguntó a Bruno: «¿Vienes?»";
  const interventions = discoverNarrativeQuestionsAndResponses({ ...context, text }).candidates;
  const dialogueSegments = discoverNarrativeDialogueSpeakers({ ...context, text, entities: [ana, bruno] });
  const before = JSON.stringify([interventions, dialogueSegments, ana, bruno]);
  resolveNarrativeDialogueParticipants({ ...context, text, entities: [ana, bruno], interventions, dialogueSegments });
  assert.equal(JSON.stringify([interventions, dialogueSegments, ana, bruno]), before);
});

test("rechaza un hablante que no pertenece a las entidades del proyecto", () => {
  const text = "Ana preguntó: «¿Vienes?»";
  const interventions = discoverNarrativeQuestionsAndResponses({ ...context, text }).candidates;
  const dialogueSegments = discoverNarrativeDialogueSpeakers({ ...context, text, entities: [ana] });
  const forged = dialogueSegments.map(segment => ({
    ...segment,
    speakerCandidates: segment.speakerCandidates.map(speaker => ({ ...speaker, entityId: "foreign-character" }))
  }));
  assert.throws(() => resolveNarrativeDialogueParticipants({
    ...context, text, entities: [ana], interventions, dialogueSegments: forged
  }), /entidad-personaje/);
});

test("resuelve quién formula una pregunta indirecta sin convertir al sujeto subordinado en destinatario", () => {
  const text = "Ana preguntó si Bruno regresaría antes del amanecer.";
  const result = run(text);
  const assignment = result.assignments.find(item => item.interventionKind === "question");
  assert.equal(assignment.participantSource, "narrator-reported");
  assert.equal(assignment.speakerStatus, "narrator-reported");
  assert.equal(assignment.speakerCandidates[0].entityId, ana.id);
  assert.equal(assignment.addresseeStatus, "unresolved");
  assert.deepEqual(assignment.addresseeCandidates, []);
});

test("resuelve destinatario de una pregunta indirecta solo cuando la preposición lo explicita", () => {
  const text = "Ana preguntó a Bruno si regresaría antes del amanecer.";
  const result = run(text);
  const assignment = result.assignments.find(item => item.interventionKind === "question");
  assert.equal(assignment.speakerCandidates[0].entityId, ana.id);
  assert.equal(assignment.addresseeStatus, "narrator-reported");
  assert.equal(assignment.addresseeCandidates[0].entityId, bruno.id);
});

test("resuelve emisor y destinatario de una solicitud narrada indirectamente", () => {
  const text = "Ana pidió a Bruno que cerrara la puerta.";
  const result = run(text);
  const assignment = result.assignments.find(item => item.interventionKind === "request");
  assert.equal(assignment.participantSource, "narrator-reported");
  assert.equal(assignment.speakerCandidates[0].entityId, ana.id);
  assert.equal(assignment.addresseeCandidates[0].entityId, bruno.id);
});

test("resuelve quién responde en una respuesta indirecta narrada", () => {
  const text = "Luis respondió que no sabía dónde estaba la llave.";
  const result = run(text);
  const assignment = result.assignments.find(item => item.interventionKind === "response");
  assert.equal(assignment.participantSource, "narrator-reported");
  assert.equal(assignment.speakerStatus, "narrator-reported");
  assert.equal(assignment.speakerCandidates[0].entityId, "luis");
});

test("no atribuye una construcción invertida ambigua al complemento indirecto", () => {
  const text = "A Ana preguntó Luis si volvería.";
  const result = run(text, [ana, { ...ana, id: "luis", canonicalName: "Luis", normalizedName: "luis" }]);
  const assignment = result.assignments.find(item => item.interventionKind === "question");
  assert.equal(assignment.speakerStatus, "unresolved");
  assert.deepEqual(assignment.speakerCandidates, []);
});

test("marca como narrada una intervención con verbo explícito aunque no se identifique al personaje", () => {
  const text = "El viajero preguntó si alguien había llegado.";
  const result = run(text, []);
  const assignment = result.assignments.find(item => item.interventionKind === "question");
  assert.equal(assignment.participantSource, "narrator-reported");
  assert.equal(assignment.speakerStatus, "unresolved");
  assert.deepEqual(assignment.speakerCandidates, []);
});

test("distingue correctamente varios verbos de habla dentro de una misma oración", () => {
  const text = "Ana preguntó si Bruno regresaría y Luis respondió que no lo sabía.";
  const result = run(text, [ana, bruno, { ...ana, id: "luis", canonicalName: "Luis", normalizedName: "luis" }]);
  const question = result.assignments.find(item => item.interventionKind === "question");
  const response = result.assignments.find(item => item.interventionKind === "response");
  assert.equal(question.speakerCandidates[0].entityId, ana.id);
  assert.equal(question.addresseeStatus, "unresolved");
  assert.equal(response.speakerCandidates[0].entityId, "luis");
});

test("resuelve participantes en pregunta indirecta en portugués", () => {
  const text = "Ana perguntou a Bruno se ele voltaria amanhã.";
  const result = run(text);
  const assignment = result.assignments.find(item => item.interventionKind === "question");
  assert.equal(assignment.participantSource, "narrator-reported");
  assert.equal(assignment.speakerCandidates[0].entityId, ana.id);
  assert.equal(assignment.addresseeCandidates[0].entityId, bruno.id);
});

test("resuelve al emisor de una respuesta indirecta en portugués", () => {
  const luis = { ...ana, id: "luis", canonicalName: "Luis", normalizedName: "luis" };
  const text = "Luis respondeu que não sabia onde estava a chave.";
  const result = run(text, [ana, bruno, luis]);
  const assignment = result.assignments.find(item => item.interventionKind === "response");
  assert.equal(assignment.participantSource, "narrator-reported");
  assert.equal(assignment.speakerCandidates[0].entityId, "luis");
});

test("no reduce un sujeto coordinado narrado a solo el último personaje", () => {
  const text = "Ana y Bruno respondieron que volverían mañana.";
  const result = run(text);
  const assignment = result.assignments.find(item => item.interventionKind === "response");
  assert.equal(assignment.participantSource, "narrator-reported");
  assert.equal(assignment.speakerStatus, "unresolved");
  assert.deepEqual(assignment.speakerCandidates, []);
});

test("reconoce un vocativo explícito como destinatario del diálogo", () => {
  const text = "«Bruno, ¿vienes mañana?» preguntó Ana.";
  const result = run(text);
  const assignment = result.assignments.find(item => item.interventionKind === "question");
  assert.equal(assignment.addresseeStatus, "explicit-single");
  assert.equal(assignment.addresseeCandidates[0].entityId, bruno.id);
  assert.equal(assignment.addresseeCandidates[0].nameEvidence.excerpt, "Bruno");
});

test("registra un pronombre sujeto sin inventar su identidad", () => {
  const text = "Él respondió que no sabía dónde estaba la llave.";
  const result = run(text, []);
  const assignment = result.assignments.find(item => item.interventionKind === "response");
  assert.equal(assignment.speakerStatus, "unresolved");
  assert.deepEqual(assignment.unresolvedPronounReferences.map(item => ({
    role: item.role, pronoun: item.pronoun, resolutionStatus: item.resolutionStatus
  })), [{ role: "speaker", pronoun: "Él", resolutionStatus: "unresolved" }]);
});

test("registra clítico de destinatario sin asignarlo al último personaje mencionado", () => {
  const text = "Ana le preguntó si regresaría.";
  const result = run(text);
  const assignment = result.assignments.find(item => item.interventionKind === "question");
  assert.equal(assignment.speakerCandidates[0].entityId, ana.id);
  assert.equal(assignment.unresolvedPronounReferences[0].role, "addressee");
  assert.equal(assignment.unresolvedPronounReferences[0].pronoun, "le");
  assert.equal(assignment.addresseeStatus, "unresolved");
});

test("registra complemento pronominal explícito en lugar de inventar identidad", () => {
  const text = "Ana respondió a él que volvería.";
  const result = run(text);
  const assignment = result.assignments.find(item => item.interventionKind === "response");
  assert.equal(assignment.speakerCandidates[0].entityId, ana.id);
  assert.ok(assignment.unresolvedPronounReferences.some(item => item.role === "addressee" && item.pronoun === "él"));
  assert.equal(assignment.addresseeStatus, "unresolved");
});

test("mantiene sin resolver el sujeto omitido de una intervención reportada", () => {
  const text = "Preguntó si volvería antes del amanecer.";
  const result = run(text, []);
  const assignment = result.assignments.find(item => item.interventionKind === "question");
  assert.equal(assignment.participantSource, "narrator-reported");
  assert.equal(assignment.speakerStatus, "unresolved");
  assert.deepEqual(assignment.speakerCandidates, []);
});

test("conserva offsets UTF-16 absolutos para referencias pronominales", () => {
  const prefix = "📚";
  const text = "Él respondió que no sabía.";
  const result = run(text, [], prefix.length);
  const assignment = result.assignments.find(item => item.interventionKind === "response");
  const reference = assignment.unresolvedPronounReferences[0];
  assert.equal(reference.evidence.excerpt, "Él");
  assert.equal(reference.evidence.start, prefix.length + text.indexOf("Él"));
  assert.equal(text.slice(reference.evidence.start - prefix.length, reference.evidence.end - prefix.length), "Él");
});

test("no interpreta un verbo de habla dentro de las palabras citadas como atribución del narrador", () => {
  const text = "Ana preguntó: «¿Él respondió?»";
  const result = run(text);
  const assignment = result.assignments.find(item => item.interventionKind === "response");
  assert.equal(assignment.speakerStatus, "not-dialogue");
  assert.deepEqual(assignment.speakerCandidates, []);
  assert.deepEqual(assignment.unresolvedPronounReferences, []);
});
