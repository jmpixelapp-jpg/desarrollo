import type { DocumentSnapshot, EngineFinding } from "./contracts.js";
import {
  createEditorialFinding,
  type EditorialFindingValue,
  type FindingCategory,
  type FindingSeverity
} from "./finding-taxonomy.js";
import {
  CHARACTER_DIALOGUE_AUDIT_VERSION,
  type CharacterDialogueAuditReport,
  type CharacterDialogueReviewItem
} from "./character-dialogue-audit.js";

export const CHARACTER_DIALOGUE_FINDING_ADAPTER_VERSION = "0.2.0" as const;
export interface CharacterDialogueFindingAdapterInput {
  readonly auditId: string;
  readonly snapshot: DocumentSnapshot;
  readonly report: CharacterDialogueAuditReport;
}
export interface CharacterDialogueFindingAdapterResult {
  readonly status: "complete" | "partial";
  readonly findings: readonly EngineFinding<EditorialFindingValue>[];
  readonly convertedReviewItemCount: number;
  readonly skippedReviewItemCount: number;
  readonly limitations: readonly string[];
}
interface Mapping {
  readonly domain: EditorialFindingValue["domain"];
  readonly category: FindingCategory;
  readonly severity: FindingSeverity;
  readonly explanation: string;
}
const MAPPINGS: Readonly<Record<CharacterDialogueReviewItem["reason"], Mapping>> = {
  "recipient-did-not-yet-know-information": {
    domain: "continuity", category: "character-continuity", severity: "info",
    explanation: "La intervención se dirige a un personaje cuyo conocimiento previo está anotado como todavía inexistente; puede tratarse de una revelación deliberada."
  },
  "answer-linked-question-not-in-input": {
    domain: "omission", category: "missing-information", severity: "minor",
    explanation: "La respuesta enlaza una pregunta que no aparece en este conjunto de intervenciones; puede estar en otro fragmento, capítulo o documento."
  },
  "answer-linked-question-ambiguous": {
    domain: "continuity", category: "character-continuity", severity: "info",
    explanation: "La respuesta apunta a una pregunta cuya atribución es ambigua; ambos fragmentos deben revisarse sin aceptar automáticamente el enlace."
  },
  "answer-precedes-question": {
    domain: "continuity", category: "temporal-continuity", severity: "moderate",
    explanation: "El orden narrativo anotado sitúa la respuesta antes de la pregunta enlazada; puede existir una cronología no lineal o una anotación incompleta."
  },
  "answer-question-order-unresolved": {
    domain: "continuity", category: "temporal-continuity", severity: "info",
    explanation: "La pregunta y la respuesta enlazadas comparten el mismo orden cronológico anotado; no puede establecerse cuál ocurrió primero."
  },
  "answer-participants-do-not-match": {
    domain: "continuity", category: "character-continuity", severity: "moderate",
    explanation: "Los participantes de la respuesta no corresponden a los de la pregunta enlazada según los IDs anotados; puede existir una respuesta dirigida a un tercero o una atribución incorrecta."
  }
};
function requireAuditId(value: unknown): asserts value is string {
  if (typeof value !== "string" || !value.trim() || value.length > 160) {
    throw new TypeError("auditId debe ser un identificador no vacío de hasta 160 caracteres.");
  }
}
function validId(value: unknown): value is string {
  return typeof value === "string" && value.trim().length > 0 && value.length <= 256;
}

/** Convierte señales de intercambio conversacional ya anotadas en hallazgos candidatos. */
export function adaptCharacterDialogueReportToEditorialFindings(
  input: CharacterDialogueFindingAdapterInput
): CharacterDialogueFindingAdapterResult {
  if (!input || typeof input !== "object") throw new TypeError("input es obligatorio.");
  requireAuditId(input.auditId);
  if (!input.snapshot || typeof input.snapshot !== "object") throw new TypeError("snapshot es obligatorio.");
  if (!input.report || typeof input.report !== "object" ||
      !Array.isArray(input.report.reviewItems)) {
    throw new TypeError("report.reviewItems debe ser una lista.");
  }
  if (input.report.reviewItems.length > 10_000) {
    throw new RangeError("report.reviewItems supera el límite de 10.000 elementos.");
  }
  if (!Array.isArray(input.report.limitations) || input.report.limitations.length > 1_000 ||
      input.report.limitations.some(item => typeof item !== "string" || !item.trim() || item.length > 2_000)) {
    throw new TypeError("report.limitations debe ser una lista acotada de mensajes.");
  }
  const findings: EngineFinding<EditorialFindingValue>[] = [];
  let skippedReviewItemCount = 0;
  for (const [index, item] of input.report.reviewItems.entries()) {
    const reason: unknown = item?.reason;
    const mapping = typeof reason === "string" && Object.prototype.hasOwnProperty.call(MAPPINGS, reason)
      ? MAPPINGS[reason as keyof typeof MAPPINGS] : undefined;
    if (!item || !mapping || !validId(item.utteranceId) ||
        !validId(item.speakerId) || !validId(item.recipientId) ||
        !item.evidence || typeof item.evidence !== "object") {
      skippedReviewItemCount += 1;
      continue;
    }
    if (item.informationId !== undefined && !validId(item.informationId)) {
      skippedReviewItemCount += 1;
      continue;
    }
    if (reason === "answer-linked-question-not-in-input" &&
        !validId(item.relatedUtteranceId)) {
      skippedReviewItemCount += 1;
      continue;
    }
    const pairedReason = reason === "answer-linked-question-ambiguous" ||
      reason === "answer-precedes-question" ||
      reason === "answer-question-order-unresolved" ||
      reason === "answer-participants-do-not-match";
    if (pairedReason !== Boolean(item.relatedUtteranceId && item.relatedEvidence)) {
      skippedReviewItemCount += 1;
      continue;
    }
    if (item.relatedUtteranceId !== undefined && !validId(item.relatedUtteranceId)) {
      skippedReviewItemCount += 1;
      continue;
    }
    const evidence = item.relatedEvidence === undefined
      ? [item.evidence] : [item.evidence, item.relatedEvidence];
    const impact = [
      mapping.explanation,
      "Intervención: " + item.utteranceId + ".",
      "Hablante: " + item.speakerId + ".",
      "Destinatario: " + item.recipientId + ".",
      item.relatedUtteranceId === undefined ? "" : "Intervención relacionada: " + item.relatedUtteranceId + ".",
      item.informationId === undefined ? "" : "Información: " + item.informationId + "."
    ].filter(Boolean).join(" ");
    findings.push(createEditorialFinding(input.snapshot, {
      id: input.auditId + ":character-dialogue:" + index,
      status: "candidate",
      domain: mapping.domain,
      category: mapping.category,
      severity: mapping.severity,
      scope: "document",
      reviewState: "unreviewed",
      recurrenceKey: "character-dialogue:" + item.speakerId + ":" +
        item.recipientId + ":" + item.utteranceId + ":" + reason,
      impact,
      recommendation: "Revisar la atribución, la secuencia de intervenciones y el contexto conversacional completo antes de aceptar, descartar o corregir esta señal.",
      evidence,
      explanation: mapping.explanation,
      limitations: [
        "La conversión es una señal candidata basada en intervenciones, participantes, enlaces y conocimiento previo anotados por la fuente.",
        "Una revelación a quien aún no conoce la información puede ser intencional; una pregunta ausente del lote puede estar en otro pasaje.",
        "El orden y los participantes no permiten evaluar si la respuesta contesta semánticamente la pregunta.",
        "El adaptador no infiere secretos, mentiras, conocimiento, intención, naturalidad ni calidad del diálogo.",
        "La decisión editorial corresponde al usuario."
      ],
      extractor: {
        name: "character-dialogue-finding-adapter",
        version: CHARACTER_DIALOGUE_FINDING_ADAPTER_VERSION + "+" + CHARACTER_DIALOGUE_AUDIT_VERSION
      }
    }));
  }
  return Object.freeze({
    status: skippedReviewItemCount > 0 ? "partial" as const : "complete" as const,
    findings: Object.freeze(findings),
    convertedReviewItemCount: findings.length,
    skippedReviewItemCount,
    limitations: Object.freeze([
      "Todas las salidas permanecen candidate/unreviewed y no se promueven a observaciones confirmadas de coherencia global.",
      "Una pregunta enlazada ausente del lote no se considera necesariamente ausente de la obra.",
      "La evidencia primaria y, cuando procede, la relacionada se validan contra el snapshot y la revisión exactos.",
      ...input.report.limitations
    ])
  });
}
