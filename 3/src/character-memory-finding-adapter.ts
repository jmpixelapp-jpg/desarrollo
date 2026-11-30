import type { DocumentSnapshot, EngineFinding } from "./contracts.js";
import {
  createEditorialFinding,
  type EditorialFindingValue,
  type FindingCategory,
  type FindingSeverity
} from "./finding-taxonomy.js";
import {
  CHARACTER_MEMORY_AUDIT_VERSION,
  type CharacterMemoryAuditReport,
  type CharacterMemoryReviewItem
} from "./character-memory-audit.js";

export const CHARACTER_MEMORY_FINDING_ADAPTER_VERSION = "0.2.0" as const;
export interface CharacterMemoryFindingAdapterInput {
  readonly auditId: string;
  readonly snapshot: DocumentSnapshot;
  readonly report: CharacterMemoryAuditReport;
}
export interface CharacterMemoryFindingAdapterResult {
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
const MAPPINGS: Readonly<Record<CharacterMemoryReviewItem["reason"], Mapping>> = {
  "memory-used-before-formation": {
    domain: "continuity", category: "temporal-continuity", severity: "major",
    explanation: "El personaje utiliza o recuerda un contenido antes de su primera formación registrada; puede existir una experiencia o fuente previa no anotada."
  },
  "memory-used-after-forgetting": {
    domain: "continuity", category: "character-continuity", severity: "moderate",
    explanation: "El personaje utiliza o recuerda un contenido después de un evento de olvido registrado en la misma línea temporal; puede haber recuperación o una nueva formación no anotada."
  },
  "memory-origin-unclassified": {
    domain: "omission", category: "missing-information", severity: "minor",
    explanation: "El personaje se apoya en un recuerdo cuyo origen permanece sin clasificar en la anotación narrativa."
  },
  "memory-correction": {
    domain: "continuity", category: "character-continuity", severity: "info",
    explanation: "La fuente registra una corrección del recuerdo; esto no determina por sí solo quién tenía razón ni si hubo un error narrativo."
  },
  "memory-disputed": {
    domain: "plot", category: "other", severity: "info",
    explanation: "La fuente registra una disputa sobre el recuerdo; no identifica quién dice la verdad ni demuestra engaño."
  }
};
const EVENT_KINDS = ["formed", "recalled", "used", "forgotten", "corrected", "disputed", "unknown"] as const;
const ORIGIN_KINDS = ["personal-experience", "told-by-other", "document", "inference", "unknown"] as const;

function requireAuditId(value: unknown): asserts value is string {
  if (typeof value !== "string" || !value.trim() || value.length > 160) {
    throw new TypeError("auditId debe ser un identificador no vacío de hasta 160 caracteres.");
  }
}
function validId(value: unknown): value is string {
  return typeof value === "string" && value.trim().length > 0 && value.length <= 256;
}

/** Convierte señales de memoria ya anotadas en hallazgos candidatos; no determina la verdad de un recuerdo. */
export function adaptCharacterMemoryReportToEditorialFindings(
  input: CharacterMemoryFindingAdapterInput
): CharacterMemoryFindingAdapterResult {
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
    if (!item || !mapping || !validId(item.characterId) || !validId(item.memoryId) ||
        !validId(item.timelineId) || !validId(item.eventId) ||
        !EVENT_KINDS.includes(item.eventKind) || !ORIGIN_KINDS.includes(item.originKind) ||
        !item.evidence || typeof item.evidence !== "object") {
      skippedReviewItemCount += 1;
      continue;
    }
    const hasRelatedId = item.relatedEventId !== undefined;
    const hasRelatedEvidence = item.relatedEvidence !== undefined;
    if (hasRelatedId !== hasRelatedEvidence ||
        (hasRelatedId && !validId(item.relatedEventId)) ||
        (hasRelatedEvidence && (!item.relatedEvidence || typeof item.relatedEvidence !== "object"))) {
      skippedReviewItemCount += 1;
      continue;
    }
    if ((reason === "memory-used-after-forgetting" ||
         reason === "memory-correction" || reason === "memory-disputed") &&
        (!hasRelatedId || !hasRelatedEvidence)) {
      skippedReviewItemCount += 1;
      continue;
    }
    const evidence = hasRelatedEvidence
      ? [item.evidence, item.relatedEvidence!]
      : [item.evidence];
    const impact = [
      mapping.explanation,
      "Personaje: " + item.characterId + ".",
      "Recuerdo: " + item.memoryId + ".",
      "Línea temporal: " + item.timelineId + ".",
      "Evento: " + item.eventId + ".",
      item.relatedEventId === undefined ? "" : "Evento relacionado: " + item.relatedEventId + ".",
      "Tipo de evento: " + item.eventKind + ".",
      "Origen anotado: " + item.originKind + "."
    ].filter(Boolean).join(" ");
    findings.push(createEditorialFinding(input.snapshot, {
      id: input.auditId + ":character-memory:" + index,
      status: "candidate",
      domain: mapping.domain,
      category: mapping.category,
      severity: mapping.severity,
      scope: "document",
      reviewState: "unreviewed",
      recurrenceKey: "character-memory:" + item.characterId + ":" +
        item.memoryId + ":" + item.timelineId + ":" + item.reason,
      impact,
      recommendation: "Revisar el contexto completo, las fuentes del recuerdo y la secuencia temporal antes de aceptar, descartar o corregir esta señal.",
      evidence,
      explanation: mapping.explanation,
      limitations: [
        "La conversión es una señal candidata, no una contradicción ni un error confirmado.",
        "La identidad del recuerdo, su origen, los eventos de formación/olvido y la cronología proceden de anotaciones narrativas previas.",
        "Un uso anterior a la primera formación registrada puede tener una fuente no anotada; un olvido puede ser seguido por recuperación o nueva formación.",
        "Corregir o disputar un recuerdo no determina la verdad, la intención, el engaño ni quién tiene razón.",
        "La decisión editorial corresponde al usuario."
      ],
      extractor: {
        name: "character-memory-finding-adapter",
        version: CHARACTER_MEMORY_FINDING_ADAPTER_VERSION + "+" + CHARACTER_MEMORY_AUDIT_VERSION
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
      "El adaptador no infiere recuerdos, verdad, olvido psicológico, engaño ni causalidad.",
      "La evidencia principal y relacionada se valida contra el snapshot y la revisión exactos.",
      ...input.report.limitations
    ])
  });
}
