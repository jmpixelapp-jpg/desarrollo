import type { DocumentSnapshot, EngineFinding } from "./contracts.js";
import {
  createEditorialFinding,
  type EditorialFindingValue,
  type FindingCategory,
  type FindingSeverity
} from "./finding-taxonomy.js";
import {
  CHARACTER_RELATIONSHIP_AUDIT_VERSION,
  type CharacterRelationshipAuditReport,
  type CharacterRelationshipTransition
} from "./character-relationship-audit.js";

export const CHARACTER_RELATIONSHIP_FINDING_ADAPTER_VERSION = "0.2.0" as const;

export interface CharacterRelationshipFindingAdapterInput {
  readonly auditId: string;
  readonly snapshot: DocumentSnapshot;
  readonly report: CharacterRelationshipAuditReport;
}
export interface CharacterRelationshipFindingAdapterResult {
  readonly status: "complete" | "partial";
  readonly findings: readonly EngineFinding<EditorialFindingValue>[];
  readonly convertedTransitionCount: number;
  readonly skippedTransitionCount: number;
  readonly limitations: readonly string[];
}
interface Mapping {
  readonly domain: EditorialFindingValue["domain"];
  readonly category: FindingCategory;
  readonly severity: FindingSeverity;
  readonly explanation: string;
}
const MAPPINGS: Readonly<Record<CharacterRelationshipTransition["reason"], Mapping>> = {
  "relationship-kind-changed": {
    domain: "continuity", category: "relationship-continuity", severity: "moderate",
    explanation: "La clase de relación anotada cambia entre dos acontecimientos; el cambio puede ser intencional y requiere revisar su contexto."
  },
  "relationship-betrayal": {
    domain: "continuity", category: "relationship-continuity", severity: "info",
    explanation: "La fuente etiqueta una traición en la trayectoria de la relación; no implica por sí misma un defecto narrativo."
  },
  "relationship-reconciliation": {
    domain: "continuity", category: "relationship-continuity", severity: "info",
    explanation: "La fuente etiqueta una reconciliación; conviene revisar su preparación sin asumir que esté ausente."
  },
  "relationship-severed": {
    domain: "continuity", category: "relationship-continuity", severity: "info",
    explanation: "La fuente etiqueta una ruptura o terminación del vínculo; no demuestra que el arco esté mal resuelto."
  },
  "relationship-redefined": {
    domain: "continuity", category: "relationship-continuity", severity: "info",
    explanation: "La fuente etiqueta una redefinición de la relación entre personajes."
  },
  "relationship-unclassified": {
    domain: "continuity", category: "relationship-continuity", severity: "minor",
    explanation: "La clase o el acontecimiento relacional permanece sin clasificar en la anotación de origen."
  },
  "relationship-perspective-divergence": {
    domain: "continuity", category: "relationship-continuity", severity: "info",
    explanation: "Dos perspectivas recíprocas anotadas para el mismo vínculo y orden temporal difieren en la categoría relacional; la divergencia puede ser deliberada y no demuestra contradicción."
  }
};

function requireAuditId(value: unknown): asserts value is string {
  if (typeof value !== "string" || !value.trim() || value.length > 160) {
    throw new TypeError("auditId debe ser un identificador no vacío de hasta 160 caracteres.");
  }
}

/** Convierte transiciones relacionales anotadas en hallazgos editoriales candidatos. */
export function adaptCharacterRelationshipReportToEditorialFindings(
  input: CharacterRelationshipFindingAdapterInput
): CharacterRelationshipFindingAdapterResult {
  if (!input || typeof input !== "object") throw new TypeError("input es obligatorio.");
  requireAuditId(input.auditId);
  if (!input.snapshot || typeof input.snapshot !== "object") throw new TypeError("snapshot es obligatorio.");
  if (!input.report || typeof input.report !== "object" ||
      !Array.isArray(input.report.transitionsForReview)) {
    throw new TypeError("report.transitionsForReview debe ser una lista.");
  }

  if (input.report.transitionsForReview.length > 10_000) {
    throw new RangeError("report.transitionsForReview supera el límite de 10.000 elementos.");
  }
  if (!Array.isArray(input.report.limitations) || input.report.limitations.length > 1_000 ||
      input.report.limitations.some(item => typeof item !== "string" || !item.trim() || item.length > 2_000)) {
    throw new TypeError("report.limitations debe ser una lista acotada de mensajes.");
  }
  const findings: EngineFinding<EditorialFindingValue>[] = [];
  let skippedTransitionCount = 0;
  for (const [index, transition] of input.report.transitionsForReview.entries()) {
    const reason: unknown = transition?.reason;
    if (!transition || typeof transition !== "object" ||
        typeof reason !== "string" ||
        !Object.prototype.hasOwnProperty.call(MAPPINGS, reason) ||
        !transition.previousEvidence || !transition.currentEvidence) {
      skippedTransitionCount += 1;
      continue;
    }
    const mapping = MAPPINGS[reason as keyof typeof MAPPINGS];
    const evidence = [transition.previousEvidence, transition.currentEvidence];
    const impact = [
      mapping.explanation,
      "Relación: " + transition.relationshipId + ".",
      "Personajes: " + transition.observerCharacterId + " y " + transition.otherCharacterId + ".",
      "Transición: " + transition.previousKind + " → " + transition.currentKind + ".",
      "Acontecimientos: " + transition.previousEventId + " → " + transition.currentEventId + "."
    ].join(" ");
    findings.push(createEditorialFinding(input.snapshot, {
      id: input.auditId + ":character-relationship:" + index,
      status: "candidate",
      domain: mapping.domain,
      category: mapping.category,
      severity: mapping.severity,
      scope: "document",
      reviewState: "unreviewed",
      recurrenceKey: "character-relationship:" + transition.relationshipId + ":" + transition.reason,
      impact,
      recommendation: "Contrastar ambas evidencias con el contexto y la perspectiva de los personajes antes de aceptar o descartar la señal.",
      evidence,
      explanation: mapping.explanation,
      limitations: [
        "La señal procede de eventos relacionales anotados; no demuestra que la transición sea incorrecta.",
        "Las perspectivas de los personajes no se consideran recíprocas automáticamente.",
        "La preparación, motivación y valoración editorial requieren contexto adicional y revisión humana."
      ],
      extractor: {
        name: "character-relationship-finding-adapter",
        version: CHARACTER_RELATIONSHIP_FINDING_ADAPTER_VERSION + "+" + CHARACTER_RELATIONSHIP_AUDIT_VERSION
      }
    }));
  }
  return Object.freeze({
    status: skippedTransitionCount > 0 ? "partial" as const : "complete" as const,
    findings: Object.freeze(findings),
    convertedTransitionCount: findings.length,
    skippedTransitionCount,
    limitations: Object.freeze([
      "Todas las salidas permanecen candidate/unreviewed; ninguna se promueve automáticamente a supported.",
      "Se conservan las evidencias anterior y actual y se validan contra el snapshot exacto.",
      "El adaptador no infiere reciprocidad, causalidad, motivación ni defectos de continuidad.",
      ...input.report.limitations
    ])
  });
}
