import type { DocumentSnapshot, TextEvidence } from "./contracts.js";

export const CHARACTER_DIALOGUE_AUDIT_VERSION = "0.2.0" as const;
export const MAX_CHARACTER_DIALOGUE_EVENTS = 10_000;
export const MAX_CHARACTER_DIALOGUE_TEXT_UNITS = 2_000_000;

export type CharacterDialogueEventKind =
  | "question" | "answer" | "disclosure" | "secret"
  | "denial" | "correction" | "reference" | "unknown";
export type CharacterKnowledgeAtUtterance = "known" | "not-yet-known" | "unknown";
export type CharacterDiscourseMode = "direct" | "indirect" | "free-indirect" | "reported" | "unclassified";

export interface CharacterDialogueEventInput {
  readonly utteranceId: string;
  readonly speakerId: string;
  readonly recipientId: string;
  readonly timelineId: string;
  readonly chronologyOrder: number;
  readonly status: "supported" | "ambiguous";
  readonly eventKind: CharacterDialogueEventKind;
  /** Forma de representación del discurso declarada por la anotación; no se infiere del texto. */
  readonly discourseMode?: CharacterDiscourseMode;
  /** Identidad de información estable aportada por la fuente, si corresponde. */
  readonly informationId?: string;
  /** Para respuestas: ID de la pregunta contestada, si la fuente la enlaza. */
  readonly linkedQuestionId?: string;
  /** Estado de conocimiento del destinatario ANTES de esta intervención, según la fuente. */
  readonly recipientKnowledgeBefore?: CharacterKnowledgeAtUtterance;
  readonly evidence: TextEvidence;
}

export interface CharacterDialogueReviewItem {
  readonly reason:
    | "recipient-did-not-yet-know-information"
    | "answer-linked-question-not-in-input"
    | "answer-linked-question-ambiguous"
    | "answer-precedes-question"
    | "answer-question-order-unresolved"
    | "answer-participants-do-not-match";
  readonly utteranceId: string;
  readonly relatedUtteranceId?: string;
  readonly speakerId: string;
  readonly recipientId: string;
  readonly informationId?: string;
  readonly evidence: TextEvidence;
  readonly relatedEvidence?: TextEvidence;
}

export interface CharacterDialogueAuditInput {
  readonly requestId: string;
  readonly snapshot: DocumentSnapshot;
  readonly events: readonly CharacterDialogueEventInput[];
}

export interface CharacterDialogueAuditReport {
  readonly indexedUtterances: number;
  readonly indexedCharacters: number;
  readonly excludedAmbiguousUtterances: number;
  readonly discourseModeCounts: Readonly<Record<CharacterDiscourseMode, number>>;
  readonly reviewItems: readonly CharacterDialogueReviewItem[];
  readonly limitations: readonly string[];
}

const EVENT_KINDS: readonly CharacterDialogueEventKind[] = [
  "question", "answer", "disclosure", "secret", "denial",
  "correction", "reference", "unknown"
];
const DISCOURSE_MODES: readonly CharacterDiscourseMode[] = ["direct", "indirect", "free-indirect", "reported", "unclassified"];
const KNOWLEDGE_STATES: readonly CharacterKnowledgeAtUtterance[] = [
  "known", "not-yet-known", "unknown"
];

function splitsSurrogatePair(text: string, offset: number): boolean {
  if (offset <= 0 || offset >= text.length) return false;
  const before = text.charCodeAt(offset - 1);
  const after = text.charCodeAt(offset);
  return before >= 0xd800 && before <= 0xdbff &&
    after >= 0xdc00 && after <= 0xdfff;
}

function requireIdentifier(value: unknown, label: string): asserts value is string {
  if (typeof value !== "string" || !value.trim() || value !== value.trim() || value.length > 256) {
    throw new TypeError(label + " debe ser un identificador no vacío de hasta 256 unidades.");
  }
}

/**
 * Audita intercambios conversacionales ya identificados por la fuente.
 * No interpreta semánticamente el diálogo ni deduce quién conoce cada secreto.
 */
export function auditCharacterDialogue(
  input: CharacterDialogueAuditInput
): CharacterDialogueAuditReport {
  if (!input || typeof input !== "object") throw new TypeError("input es obligatorio.");
  requireIdentifier(input.requestId, "requestId");
  const snapshot = input.snapshot;
  if (!snapshot || typeof snapshot !== "object") throw new TypeError("snapshot es obligatorio.");
  requireIdentifier(snapshot.projectId, "snapshot.projectId");
  requireIdentifier(snapshot.documentId, "snapshot.documentId");
  if (!Number.isSafeInteger(snapshot.revision) || snapshot.revision < 0 ||
      typeof snapshot.text !== "string") throw new TypeError("snapshot inválido.");
  if (snapshot.text.length > MAX_CHARACTER_DIALOGUE_TEXT_UNITS) throw new RangeError("El texto supera el límite de 2.000.000 unidades UTF-16.");
  if (!Array.isArray(input.events) || input.events.length > MAX_CHARACTER_DIALOGUE_EVENTS) {
    throw new RangeError("events debe contener hasta 10.000 intervenciones.");
  }

  const indexed = new Map<string, CharacterDialogueEventInput>();
  const ambiguousUtterances = new Map<string, CharacterDialogueEventInput>();
  const ranges = new Set<string>();
  const seenUtteranceIds = new Set<string>();
  const characters = new Set<string>();
  let excludedAmbiguousUtterances = 0;

  for (let index = 0; index < input.events.length; index += 1) {
    const event = input.events[index];
    if (!event || typeof event !== "object") {
      throw new TypeError("events[" + index + "] debe ser un objeto.");
    }
    requireIdentifier(event.utteranceId, "utteranceId");
    requireIdentifier(event.speakerId, "speakerId");
    requireIdentifier(event.recipientId, "recipientId");
    requireIdentifier(event.timelineId, "timelineId");
    if (event.speakerId === event.recipientId) {
      throw new RangeError("El hablante y el destinatario no pueden ser el mismo personaje.");
    }
    if (!Number.isSafeInteger(event.chronologyOrder) || event.chronologyOrder < 0) {
      throw new TypeError("chronologyOrder debe ser un entero seguro no negativo.");
    }
    if (event.status !== "supported" && event.status !== "ambiguous") {
      throw new TypeError("status no admitido.");
    }
    if (!EVENT_KINDS.includes(event.eventKind)) throw new TypeError("eventKind no admitido.");
    if (event.discourseMode !== undefined && !DISCOURSE_MODES.includes(event.discourseMode)) throw new TypeError("discourseMode no admitido.");
    if (event.recipientKnowledgeBefore !== undefined &&
        !KNOWLEDGE_STATES.includes(event.recipientKnowledgeBefore)) {
      throw new TypeError("recipientKnowledgeBefore no admitido.");
    }
    if (event.informationId !== undefined) requireIdentifier(event.informationId, "informationId");
    if (event.linkedQuestionId !== undefined) requireIdentifier(event.linkedQuestionId, "linkedQuestionId");
    if (event.linkedQuestionId !== undefined && event.eventKind !== "answer") {
      throw new TypeError("linkedQuestionId solo se admite en una respuesta.");
    }
    if (event.eventKind === "answer" && !event.linkedQuestionId) {
      throw new TypeError("Una respuesta requiere linkedQuestionId explícito.");
    }
    if (event.eventKind === "answer" && event.linkedQuestionId === event.utteranceId) {
      throw new RangeError("Una respuesta no puede enlazarse a sí misma como pregunta.");
    }
    const evidence = event.evidence;
    if (!evidence || typeof evidence !== "object" ||
        evidence.projectId !== snapshot.projectId ||
        evidence.documentId !== snapshot.documentId ||
        evidence.revision !== snapshot.revision ||
        !Number.isSafeInteger(evidence.start) || !Number.isSafeInteger(evidence.end) ||
        evidence.start < 0 || evidence.end <= evidence.start ||
        evidence.end > snapshot.text.length ||
        splitsSurrogatePair(snapshot.text, evidence.start) ||
        splitsSurrogatePair(snapshot.text, evidence.end) ||
        evidence.excerpt !== snapshot.text.slice(evidence.start, evidence.end)) {
      throw new RangeError("La evidencia de events[" + index + "] no coincide con el snapshot exacto.");
    }
    if (seenUtteranceIds.has(event.utteranceId)) throw new RangeError("utteranceId duplicado.");
    seenUtteranceIds.add(event.utteranceId);
    if (event.status === "ambiguous") {
      excludedAmbiguousUtterances += 1;
      ambiguousUtterances.set(event.utteranceId, event);
      continue;
    }
    const rangeKey = JSON.stringify([event.speakerId, event.recipientId, event.timelineId,
      evidence.start, evidence.end]);
    if (ranges.has(rangeKey)) throw new RangeError("Evidencia duplicada para el mismo intercambio.");
    ranges.add(rangeKey);
    indexed.set(event.utteranceId, event);
    characters.add(event.speakerId);
    characters.add(event.recipientId);
  }

  const reviewItems: CharacterDialogueReviewItem[] = [];
  for (const event of indexed.values()) {
    if ((event.eventKind === "reference" || event.eventKind === "answer") &&
        event.recipientKnowledgeBefore === "not-yet-known") {
      reviewItems.push(Object.freeze({
        reason: "recipient-did-not-yet-know-information",
        utteranceId: event.utteranceId,
        speakerId: event.speakerId,
        recipientId: event.recipientId,
        ...(event.informationId ? { informationId: event.informationId } : {}),
        evidence: Object.freeze({ ...event.evidence })
      }));
    }
    if (event.eventKind !== "answer" || !event.linkedQuestionId) continue;
    const question = indexed.get(event.linkedQuestionId);
    const ambiguousQuestion = ambiguousUtterances.get(event.linkedQuestionId);
    if (ambiguousQuestion?.eventKind === "question" && ambiguousQuestion.timelineId === event.timelineId) {
      reviewItems.push(Object.freeze({
        reason: "answer-linked-question-ambiguous",
        utteranceId: event.utteranceId,
        relatedUtteranceId: ambiguousQuestion.utteranceId,
        speakerId: event.speakerId,
        recipientId: event.recipientId,
        ...(event.informationId ? { informationId: event.informationId } : {}),
        evidence: Object.freeze({ ...event.evidence }),
        relatedEvidence: Object.freeze({ ...ambiguousQuestion.evidence })
      }));
      continue;
    }
    if (!question || question.eventKind !== "question" || question.timelineId !== event.timelineId) {
      reviewItems.push(Object.freeze({
        reason: "answer-linked-question-not-in-input",
        utteranceId: event.utteranceId,
        relatedUtteranceId: event.linkedQuestionId,
        speakerId: event.speakerId,
        recipientId: event.recipientId,
        ...(event.informationId ? { informationId: event.informationId } : {}),
        evidence: Object.freeze({ ...event.evidence })
      }));
      continue;
    }
    if (event.chronologyOrder < question.chronologyOrder) {
      reviewItems.push(Object.freeze({
        reason: "answer-precedes-question",
        utteranceId: event.utteranceId,
        relatedUtteranceId: question.utteranceId,
        speakerId: event.speakerId,
        recipientId: event.recipientId,
        evidence: Object.freeze({ ...event.evidence }),
        relatedEvidence: Object.freeze({ ...question.evidence })
      }));
    } else if (event.chronologyOrder === question.chronologyOrder) {
      reviewItems.push(Object.freeze({
        reason: "answer-question-order-unresolved",
        utteranceId: event.utteranceId,
        relatedUtteranceId: question.utteranceId,
        speakerId: event.speakerId,
        recipientId: event.recipientId,
        evidence: Object.freeze({ ...event.evidence }),
        relatedEvidence: Object.freeze({ ...question.evidence })
      }));
    }
    if (event.speakerId !== question.recipientId ||
        event.recipientId !== question.speakerId) {
      reviewItems.push(Object.freeze({
        reason: "answer-participants-do-not-match",
        utteranceId: event.utteranceId,
        relatedUtteranceId: question.utteranceId,
        speakerId: event.speakerId,
        recipientId: event.recipientId,
        evidence: Object.freeze({ ...event.evidence }),
        relatedEvidence: Object.freeze({ ...question.evidence })
      }));
    }
  }
  reviewItems.sort((a, b) => a.evidence.start - b.evidence.start ||
    a.utteranceId.localeCompare(b.utteranceId) || a.reason.localeCompare(b.reason));

  const discourseModeCounts: Record<CharacterDiscourseMode, number> = {direct:0,indirect:0,"free-indirect":0,reported:0,unclassified:0};
  for (const event of indexed.values()) discourseModeCounts[event.discourseMode ?? "unclassified"] += 1;

  return Object.freeze({
    indexedUtterances: indexed.size,
    indexedCharacters: characters.size,
    excludedAmbiguousUtterances,
    discourseModeCounts: Object.freeze(discourseModeCounts),
    reviewItems: Object.freeze(reviewItems),
    limitations: Object.freeze([
      "La segmentación de intervenciones, hablante, destinatario, acto conversacional, IDs de información y cronología son aportados por la fuente.",
      "El motor solo marca desconocimiento cuando la fuente declara not-yet-known antes de la intervención; known y unknown no se reinterpretan.",
      "La modalidad direct/indirect/free-indirect/reported se conserva solo cuando la fuente la anota; unclassified no se fuerza a discurso directo.",
      "Una respuesta enlazada a una pregunta solo se comprueba por orden y participantes; no se evalúa si responde semánticamente lo preguntado.",
      "Una pregunta o respuesta sin enlace explícito no se empareja por proximidad textual. Un enlace ausente en este lote puede estar en otro capítulo o documento.",
      "Mentiras, secretos, ironía, evasivas, malentendidos, narradores no fiables y conocimiento previo pueden ser deliberados. Las señales no son errores confirmados.",
      "No se infieren adquisición, difusión, intención ni causalidad a partir del diálogo; los eventos ambiguos se excluyen y el manuscrito permanece intacto."
    ])
  });
}
