import type { DocumentSnapshot, TextEvidence } from "./contracts.js";
import type { CharacterDialogueEventInput } from "./character-dialogue-audit.js";

export const NARRATIVE_PROJECT_DIALOGUE_EXCHANGE_AUDIT_VERSION = "0.1.0" as const;
export type NarrativeProjectDialogueExchangeStatus =
  | "linked-question-valid"
  | "linked-question-ambiguous"
  | "linked-question-not-found"
  | "timeline-mismatch"
  | "answer-precedes-question"
  | "order-unresolved"
  | "participants-mismatch";
export interface NarrativeProjectDialogueExchangeFinding {
  readonly answerUtteranceId: string;
  readonly questionUtteranceId: string;
  readonly answerDocumentId: string;
  readonly questionDocumentId?: string;
  readonly status: NarrativeProjectDialogueExchangeStatus;
  readonly answerEvidence: TextEvidence;
  readonly questionEvidence?: TextEvidence;
  readonly explanation: string;
}
export interface NarrativeProjectDialogueExchangeAuditReport {
  readonly version: typeof NARRATIVE_PROJECT_DIALOGUE_EXCHANGE_AUDIT_VERSION;
  readonly projectId: string;
  readonly findings: readonly NarrativeProjectDialogueExchangeFinding[];
  readonly counts: Readonly<{
    answers: number;
    linkedAcrossDocuments: number;
    validLinks: number;
    unresolvedLinks: number;
    orderProblems: number;
    participantProblems: number;
    ambiguousEndpoints: number;
  }>;
  readonly limitations: readonly string[];
}
function validId(value: unknown): value is string {
  return typeof value === "string" && !!value.trim() && value === value.trim() && value.length <= 256;
}
function validEvidence(e: TextEvidence, s: DocumentSnapshot): boolean {
  return !!e && e.projectId === s.projectId && e.documentId === s.documentId &&
    e.revision === s.revision && Number.isSafeInteger(e.start) &&
    Number.isSafeInteger(e.end) && e.start >= 0 && e.end > e.start &&
    e.end <= s.text.length && e.excerpt === s.text.slice(e.start, e.end);
}
/** Audits only explicit question links across the supplied project documents. */
export function auditNarrativeProjectDialogueExchanges(input: {
  readonly projectId: string;
  readonly snapshots: readonly DocumentSnapshot[];
  readonly events: readonly CharacterDialogueEventInput[];
}): NarrativeProjectDialogueExchangeAuditReport {
  if (!input || !validId(input.projectId) || !Array.isArray(input.snapshots) ||
      !Array.isArray(input.events) || input.events.length > 10000) {
    throw new TypeError("Se requieren proyecto, snapshots y hasta 10.000 intervenciones.");
  }
  const snapshots = new Map<string, DocumentSnapshot>();
  for (const snapshot of input.snapshots) {
    if (!snapshot || snapshot.projectId !== input.projectId || !validId(snapshot.documentId) ||
        snapshots.has(snapshot.documentId) || typeof snapshot.text !== "string" ||
        !Number.isSafeInteger(snapshot.revision) || snapshot.revision < 0) {
      throw new RangeError("Snapshot duplicado, inválido o ajeno al proyecto.");
    }
    snapshots.set(snapshot.documentId, snapshot);
  }
  const events = new Map<string, { turn: CharacterDialogueEventInput; documentId: string }>();
  for (const [index, turn] of input.events.entries()) {
    if (!turn || !validId(turn.utteranceId) || events.has(turn.utteranceId) ||
        !validId(turn.speakerId) || !validId(turn.recipientId) ||
        turn.speakerId === turn.recipientId || !validId(turn.timelineId) ||
        !Number.isSafeInteger(turn.chronologyOrder) || turn.chronologyOrder < 0 ||
        !["supported", "ambiguous"].includes(turn.status) ||
        !["question", "answer", "disclosure", "secret", "denial", "correction", "reference", "unknown"].includes(turn.eventKind)) {
      throw new TypeError("Intervención inválida o ID duplicado en índice " + index + ".");
    }
    const snapshot = snapshots.get(turn.evidence.documentId);
    if (!snapshot || !validEvidence(turn.evidence, snapshot)) {
      throw new RangeError("La evidencia de la intervención no coincide con un snapshot exacto.");
    }
    if (turn.linkedQuestionId !== undefined && !validId(turn.linkedQuestionId)) {
      throw new TypeError("linkedQuestionId debe ser un identificador no vacío de hasta 256 caracteres, sin espacios externos.");
    }
    if (turn.eventKind === "answer" && turn.linkedQuestionId === undefined) {
      throw new TypeError("Una respuesta requiere linkedQuestionId explícito.");
    }
    if (turn.eventKind !== "answer" && turn.linkedQuestionId !== undefined) {
      throw new TypeError("linkedQuestionId solo se admite en intervenciones anotadas como answer.");
    }
    events.set(turn.utteranceId, { turn, documentId: snapshot.documentId });
  }
  const findings: NarrativeProjectDialogueExchangeFinding[] = [];
  let linkedAcrossDocuments = 0;
  for (const { turn: answer, documentId: answerDocumentId } of events.values()) {
    if (answer.eventKind !== "answer" || !answer.linkedQuestionId) continue;
    const endpoint = events.get(answer.linkedQuestionId);
    if (!endpoint) {
      findings.push(Object.freeze({
        answerUtteranceId: answer.utteranceId,
        questionUtteranceId: answer.linkedQuestionId,
        answerDocumentId,
        status: "linked-question-not-found",
        answerEvidence: Object.freeze({ ...answer.evidence }),
        explanation: "El enlace explícito no encuentra la pregunta en los documentos suministrados; puede estar fuera del lote o faltar la anotación."
      }));
      continue;
    }
    const question = endpoint.turn;
    const questionDocumentId = endpoint.documentId;
    if (answerDocumentId !== questionDocumentId) linkedAcrossDocuments += 1;
    if (answer.status === "ambiguous" || question.status === "ambiguous") {
      findings.push(Object.freeze({
        answerUtteranceId: answer.utteranceId,
        questionUtteranceId: question.utteranceId,
        answerDocumentId,
        questionDocumentId,
        status: "linked-question-ambiguous",
        answerEvidence: Object.freeze({ ...answer.evidence }),
        questionEvidence: Object.freeze({ ...question.evidence }),
        explanation: "Al menos uno de los extremos tiene atribución ambigua; no se valida el intercambio."
      }));
      continue;
    }
    let status: NarrativeProjectDialogueExchangeStatus = "linked-question-valid";
    let explanation = "El enlace explícito apunta a una pregunta anterior de la misma línea temporal y los participantes se invierten correctamente.";
    if (question.eventKind !== "question") {
      status = "linked-question-not-found";
      explanation = "El ID enlazado existe, pero no está anotado como pregunta.";
    } else if (answer.timelineId !== question.timelineId) {
      status = "timeline-mismatch";
      explanation = "Pregunta y respuesta pertenecen a líneas temporales distintas.";
    } else if (answer.chronologyOrder < question.chronologyOrder) {
      status = "answer-precedes-question";
      explanation = "El orden declarado sitúa la respuesta antes de la pregunta.";
    } else if (answer.chronologyOrder === question.chronologyOrder) {
      status = "order-unresolved";
      explanation = "La cronología declarada no permite establecer qué intervención ocurrió primero.";
    } else if (answer.speakerId !== question.recipientId ||
               answer.recipientId !== question.speakerId) {
      status = "participants-mismatch";
      explanation = "Los hablantes y destinatarios no se invierten entre pregunta y respuesta.";
    }
    findings.push(Object.freeze({
      answerUtteranceId: answer.utteranceId,
      questionUtteranceId: question.utteranceId,
      answerDocumentId,
      questionDocumentId,
      status,
      answerEvidence: Object.freeze({ ...answer.evidence }),
      questionEvidence: Object.freeze({ ...question.evidence }),
      explanation
    }));
  }
  findings.sort((a, b) => a.answerDocumentId.localeCompare(b.answerDocumentId) ||
    a.answerEvidence.start - b.answerEvidence.start || a.answerUtteranceId.localeCompare(b.answerUtteranceId));
  return Object.freeze({
    version: NARRATIVE_PROJECT_DIALOGUE_EXCHANGE_AUDIT_VERSION,
    projectId: input.projectId,
    findings: Object.freeze(findings),
    counts: Object.freeze({
      answers: findings.length,
      linkedAcrossDocuments,
      validLinks: findings.filter(item => item.status === "linked-question-valid").length,
      unresolvedLinks: findings.filter(item => item.status === "linked-question-not-found" || item.status === "linked-question-ambiguous").length,
      orderProblems: findings.filter(item => item.status === "answer-precedes-question" || item.status === "order-unresolved" || item.status === "timeline-mismatch").length,
      participantProblems: findings.filter(item => item.status === "participants-mismatch").length,
      ambiguousEndpoints: findings.filter(item => item.status === "linked-question-ambiguous").length
    }),
    limitations: Object.freeze([
      "Solo se siguen enlaces linkedQuestionId explícitos; no se emparejan preguntas y respuestas por proximidad ni por parecido semántico.",
      "El orden chronologyOrder se compara únicamente cuando ambas intervenciones comparten timelineId; su validez editorial depende de la fuente.",
      "Un enlace estructural válido no demuestra que la respuesta conteste semánticamente la pregunta.",
      "No se infieren comprensión, sinceridad, adquisición de conocimiento, causalidad ni intención.",
      "Una pregunta ausente puede pertenecer a un documento no incluido; se informa como no encontrada, no como inexistente."
    ])
  });
}
