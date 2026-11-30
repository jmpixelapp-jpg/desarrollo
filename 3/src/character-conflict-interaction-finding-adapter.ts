import type { DocumentSnapshot, EngineFinding } from "./contracts.js";
import {
  createEditorialFinding,
  type EditorialFindingValue,
  type FindingCategory,
  type FindingSeverity
} from "./finding-taxonomy.js";
import {
  CHARACTER_CONFLICT_INTERACTION_AUDIT_VERSION,
  type CharacterConflictInteractionAuditReport,
  type CharacterConflictInteractionSignal
} from "./character-conflict-interaction-audit.js";

export const CHARACTER_CONFLICT_INTERACTION_FINDING_ADAPTER_VERSION = "0.2.0" as const;

export interface CharacterConflictInteractionFindingAdapterInput {
  readonly auditId: string;
  readonly snapshot: DocumentSnapshot;
  readonly report: CharacterConflictInteractionAuditReport;
}
export interface CharacterConflictInteractionFindingAdapterResult {
  readonly status: "complete" | "partial";
  readonly findings: readonly EngineFinding<EditorialFindingValue>[];
  readonly convertedSignalCount: number;
  readonly skippedSignalCount: number;
  readonly limitations: readonly string[];
}
interface Mapping {
  readonly domain: EditorialFindingValue["domain"];
  readonly category: FindingCategory;
  readonly severity: FindingSeverity;
  readonly explanation: string;
}
const MAPPINGS: Readonly<Record<CharacterConflictInteractionSignal["reason"], Mapping>> = {
  "conflict-participant-without-interaction-record": {
    domain: "plot", category: "missing-information", severity: "info",
    explanation: "Un participante anotado en el conflicto no tiene una intervención individual registrada en el conjunto examinado; esto no demuestra pasividad ni ausencia de acciones."
  },
  "interaction-character-not-listed-as-participant": {
    domain: "continuity", category: "character-continuity", severity: "moderate",
    explanation: "La persona anotada como autora de una interacción no figura entre los participantes del evento de conflicto asociado."
  },
  "interaction-references-unknown-conflict-event": {
    domain: "plot", category: "other", severity: "moderate",
    explanation: "La interacción referencia un evento de conflicto que no está disponible con la misma identidad y línea temporal en el conjunto auditado."
  },
  "interaction-chronology-after-conflict-resolution": {
    domain: "continuity", category: "temporal-continuity", severity: "major",
    explanation: "Una interacción aparece cronológicamente después de un evento anotado como resolución del conflicto al que pertenece."
  },
  "conflict-event-has-no-character-interaction": {
    domain: "plot", category: "other", severity: "info",
    explanation: "Un evento del conflicto no tiene una interacción individual asociada en las anotaciones disponibles."
  },
  "relationship-change-without-relationship-reference": {
    domain: "continuity", category: "relationship-continuity", severity: "moderate",
    explanation: "La interacción declara un cambio de relación, pero no incluye el identificador de la relación afectada."
  },
  "interaction-without-explicit-effect": {
    domain: "plot", category: "other", severity: "minor",
    explanation: "La interacción está anotada sin un efecto explícito sobre el conflicto, la relación o los personajes."
  }
};
function requireAuditId(value: unknown): asserts value is string {
  if (typeof value !== "string" || !value.trim() || value.length > 160) {
    throw new TypeError("auditId debe ser un identificador no vacío de hasta 160 caracteres.");
  }
}
function stringIds(value: unknown): value is readonly string[] {
  return Array.isArray(value) && value.length <= 10_000 &&
    value.every(item => typeof item === "string" && item.trim().length > 0 && item.length <= 256);
}

/** Convierte señales de interacciones ya anotadas en hallazgos editoriales candidatos. */
export function adaptCharacterConflictInteractionReportToEditorialFindings(
  input: CharacterConflictInteractionFindingAdapterInput
): CharacterConflictInteractionFindingAdapterResult {
  if (!input || typeof input !== "object") throw new TypeError("input es obligatorio.");
  requireAuditId(input.auditId);
  if (!input.snapshot || typeof input.snapshot !== "object") throw new TypeError("snapshot es obligatorio.");
  if (!input.report || typeof input.report !== "object" || !Array.isArray(input.report.signals)) {
    throw new TypeError("report.signals debe ser una lista.");
  }
  if (input.report.signals.length > 10_000) throw new RangeError("report.signals supera el límite de 10.000 elementos.");

  if (!Array.isArray(input.report.limitations) || input.report.limitations.length > 1_000 ||
      input.report.limitations.some(item => typeof item !== "string" || !item.trim() || item.length > 2_000)) {
    throw new TypeError("report.limitations debe ser una lista acotada de mensajes.");
  }
  const findings: EngineFinding<EditorialFindingValue>[] = [];
  let skippedSignalCount = 0;
  for (const [index, signal] of input.report.signals.entries()) {
    const reason: unknown = signal?.reason;
    const mapping = typeof reason === "string" && Object.prototype.hasOwnProperty.call(MAPPINGS, reason)
      ? MAPPINGS[reason as keyof typeof MAPPINGS] : undefined;
    if (!signal || !mapping || !Array.isArray(signal.evidence) ||
        signal.evidence.length === 0 || signal.evidence.length > 100 ||
        !stringIds(signal.itemIds) || !stringIds(signal.characterIds)) {
      skippedSignalCount += 1;
      continue;
    }
    const itemIds = [...signal.itemIds].sort();
    const characterIds = [...signal.characterIds].sort();
    const impact = [
      mapping.explanation,
      "Conflicto: " + signal.conflictId + ".",
      "Línea temporal: " + signal.timelineId + ".",
      itemIds.length ? "Eventos o interacciones relacionados: " + itemIds.join(", ") + "." : "",
      characterIds.length ? "Personajes implicados: " + characterIds.join(", ") + "." : ""
    ].filter(Boolean).join(" ");
    findings.push(createEditorialFinding(input.snapshot, {
      id: input.auditId + ":character-conflict-interaction:" + index,
      status: "candidate",
      domain: mapping.domain,
      category: mapping.category,
      severity: mapping.severity,
      scope: "document",
      reviewState: "unreviewed",
      recurrenceKey: "character-conflict-interaction:" + signal.reason + ":" +
        signal.conflictId + ":" + signal.timelineId + ":" + itemIds.join(","),
      impact,
      recommendation: "Contrastar las anotaciones de participantes, eventos, interacciones y cronología con el pasaje completo antes de aceptar, descartar o corregir esta señal.",
      evidence: signal.evidence,
      explanation: mapping.explanation,
      limitations: [
        "La conversión es una señal candidata y no un defecto narrativo confirmado.",
        "La ausencia de una interacción individual puede deberse a focalización, acción indirecta, participación colectiva o cobertura incompleta.",
        "Los eventos, participantes, relaciones, efectos y cronologías proceden de anotaciones previas; este adaptador no los vuelve a extraer ni confirma causalidad.",
        "Una interacción posterior a una resolución puede representar una falsa resolución, un nuevo ciclo o una anotación imprecisa.",
        "La decisión editorial corresponde al usuario."
      ],
      extractor: {
        name: "character-conflict-interaction-finding-adapter",
        version: CHARACTER_CONFLICT_INTERACTION_FINDING_ADAPTER_VERSION + "+" + CHARACTER_CONFLICT_INTERACTION_AUDIT_VERSION
      }
    }));
  }
  return Object.freeze({
    status: skippedSignalCount > 0 ? "partial" as const : "complete" as const,
    findings: Object.freeze(findings),
    convertedSignalCount: findings.length,
    skippedSignalCount,
    limitations: Object.freeze([
      "Todas las salidas permanecen candidate/unreviewed; ninguna se promueve automáticamente a supported.",
      "El adaptador no infiere participantes, identidades, motivaciones, efectos ni causalidad.",
      "Cada evidencia primaria se valida contra el snapshot y la revisión exactos."
,        ...input.report.limitations
    ])
  });
}
