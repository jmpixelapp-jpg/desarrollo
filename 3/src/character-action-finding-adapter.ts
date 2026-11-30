import type { DocumentSnapshot, EngineFinding } from "./contracts.js";
import {
  createEditorialFinding,
  type EditorialFindingValue,
  type FindingCategory,
  type FindingSeverity
} from "./finding-taxonomy.js";
import {
  CHARACTER_ACTION_AUDIT_VERSION,
  type CharacterActionAuditReport,
  type CharacterActionReviewItem
} from "./character-action-audit.js";

export const CHARACTER_ACTION_FINDING_ADAPTER_VERSION = "0.2.0" as const;
export interface CharacterActionFindingAdapterInput {
  readonly auditId: string;
  readonly snapshot: DocumentSnapshot;
  readonly report: CharacterActionAuditReport;
}
export interface CharacterActionFindingAdapterResult {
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
const MAPPINGS: Readonly<Record<CharacterActionReviewItem["reason"], Mapping>> = {
  "action-conflicts-with-motivation": {
    domain: "continuity", category: "character-continuity", severity: "moderate",
    explanation: "La acción está anotada como contraria a una motivación vinculada del personaje; puede representar sacrificio, coacción, engaño o transformación deliberada."
  },
  "action-abandons-motivation": {
    domain: "plot", category: "open-thread", severity: "info",
    explanation: "La fuente etiqueta la acción como abandono de una motivación; esto no demuestra que el objetivo esté olvidado ni que el arco quede sin resolver."
  },
  "consequence-link-unclassified": {
    domain: "plot", category: "causality", severity: "minor",
    explanation: "La acción referencia una consecuencia, pero la relación entre ambas permanece sin clasificar en la anotación de origen."
  },
  "motivation-link-unclassified": {
    domain: "plot", category: "missing-information", severity: "minor",
    explanation: "La acción referencia una motivación, pero la relación entre ambas permanece sin clasificar en la anotación de origen."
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

/** Convierte señales acción-motivación ya anotadas en hallazgos candidatos; no deduce la semántica de acciones. */
export function adaptCharacterActionReportToEditorialFindings(
  input: CharacterActionFindingAdapterInput
): CharacterActionFindingAdapterResult {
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
    if (!item || !mapping || !validId(item.characterId) || !validId(item.actionId) ||
        !item.evidence || typeof item.evidence !== "object") {
      skippedReviewItemCount += 1;
      continue;
    }
    const motivationId = item.motivationId;
    const consequenceId = item.consequenceId;
    if (motivationId !== undefined && !validId(motivationId) ||
        consequenceId !== undefined && !validId(consequenceId)) {
      skippedReviewItemCount += 1;
      continue;
    }
    const impact = [
      mapping.explanation,
      "Personaje: " + item.characterId + ".",
      "Acción: " + item.actionId + ".",
      motivationId === undefined ? "" : "Motivación: " + motivationId + ".",
      consequenceId === undefined ? "" : "Consecuencia: " + consequenceId + ".",
      "Relación con la motivación: " + item.motivationRelation + ".",
      item.consequenceRelation === undefined ? "" : "Relación con la consecuencia: " + item.consequenceRelation + "."
    ].filter(Boolean).join(" ");
    findings.push(createEditorialFinding(input.snapshot, {
      id: input.auditId + ":character-action:" + index,
      status: "candidate",
      domain: mapping.domain,
      category: mapping.category,
      severity: mapping.severity,
      scope: "document",
      reviewState: "unreviewed",
      recurrenceKey: "character-action:" + item.characterId + ":" + item.actionId + ":" + item.reason,
      impact,
      recommendation: "Revisar la motivación, las circunstancias y las consecuencias de la acción en el arco completo antes de aceptar, descartar o corregir esta señal.",
      evidence: [item.evidence],
      explanation: mapping.explanation,
      limitations: [
        "La conversión es una señal candidata, no una contradicción ni un defecto confirmado.",
        "La motivación, la acción y las relaciones con sus consecuencias proceden de anotaciones narrativas previas.",
        "Una acción aparentemente contraria puede responder a coacción, sacrificio, engaño, cambio de prioridades o información no disponible en el fragmento.",
        "Las etiquetas causales de origen no demuestran causalidad por sí solas.",
        "La decisión editorial corresponde al usuario."
      ],
      extractor: {
        name: "character-action-finding-adapter",
        version: CHARACTER_ACTION_FINDING_ADAPTER_VERSION + "+" + CHARACTER_ACTION_AUDIT_VERSION
      }
    }));
  }
  return Object.freeze({
    status: skippedReviewItemCount > 0 ? "partial" as const : "complete" as const,
    findings: Object.freeze(findings),
    convertedReviewItemCount: findings.length,
    skippedReviewItemCount,
    limitations: Object.freeze([
      "Todas las salidas permanecen candidate/unreviewed y no se convierten en observaciones confirmadas de coherencia global.",
      "El adaptador no infiere motivaciones, causalidad ni la intención del personaje.",
      "La evidencia se valida contra el snapshot y la revisión exactos."
,        ...input.report.limitations
    ])
  });
}
