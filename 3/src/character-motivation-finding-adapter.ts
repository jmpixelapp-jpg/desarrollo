import type { DocumentSnapshot, EngineFinding } from "./contracts.js";
import {
  createEditorialFinding,
  type EditorialFindingValue,
  type FindingCategory,
  type FindingSeverity
} from "./finding-taxonomy.js";
import {
  CHARACTER_MOTIVATION_AUDIT_VERSION,
  type CharacterMotivationAuditReport,
  type CharacterMotivationTransition
} from "./character-motivation-audit.js";

export const CHARACTER_MOTIVATION_FINDING_ADAPTER_VERSION = "0.2.0" as const;
export interface CharacterMotivationFindingAdapterInput {
  readonly auditId: string;
  readonly snapshot: DocumentSnapshot;
  readonly report: CharacterMotivationAuditReport;
}
export interface CharacterMotivationFindingAdapterResult {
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
const MAPPINGS: Readonly<Record<CharacterMotivationTransition["reviewReason"], Mapping>> = {
  "motivation-challenged": {
    domain: "continuity", category: "character-continuity", severity: "info",
    explanation: "La motivación aparece desafiada en una transición anotada; esto puede formar parte de una prueba o conflicto deliberado del personaje."
  },
  "motivation-changed": {
    domain: "continuity", category: "character-continuity", severity: "moderate",
    explanation: "La motivación cambia entre dos referencias anotadas; conviene revisar la preparación narrativa y los acontecimientos intermedios."
  },
  "motivation-abandoned": {
    domain: "plot", category: "open-thread", severity: "info",
    explanation: "La motivación aparece abandonada en la anotación; esto no demuestra que el objetivo quede olvidado ni que el arco esté incompleto."
  },
  "motivation-fulfilled": {
    domain: "plot", category: "other", severity: "info",
    explanation: "La fuente etiqueta la motivación como cumplida; debe comprobarse si sus consecuencias y su función narrativa también quedan resueltas."
  },
  "phase-unclassified": {
    domain: "omission", category: "missing-information", severity: "minor",
    explanation: "La fase actual de la motivación permanece sin clasificar en la anotación de origen."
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

/** Convierte transiciones de motivación ya anotadas en hallazgos editoriales candidatos. */
export function adaptCharacterMotivationReportToEditorialFindings(
  input: CharacterMotivationFindingAdapterInput
): CharacterMotivationFindingAdapterResult {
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
    const reason: unknown = transition?.reviewReason;
    const mapping = typeof reason === "string" && Object.prototype.hasOwnProperty.call(MAPPINGS, reason)
      ? MAPPINGS[reason as keyof typeof MAPPINGS] : undefined;
    if (!transition || !mapping || !validId(transition.characterId) ||
        !validId(transition.motivationId) || !transition.previousEvidence ||
        !transition.currentEvidence || typeof transition.previousEvidence !== "object" ||
        typeof transition.currentEvidence !== "object") {
      skippedTransitionCount += 1;
      continue;
    }
    const impact = [
      mapping.explanation,
      "Personaje: " + transition.characterId + ".",
      "Motivación: " + transition.motivationId + ".",
      "Fase anterior: " + transition.previousPhase + ".",
      "Fase actual: " + transition.currentPhase + "."
    ].join(" ");
    findings.push(createEditorialFinding(input.snapshot, {
      id: input.auditId + ":character-motivation:" + index,
      status: "candidate",
      domain: mapping.domain,
      category: mapping.category,
      severity: mapping.severity,
      scope: "document",
      reviewState: "unreviewed",
      recurrenceKey: "character-motivation:" + transition.characterId + ":" +
        transition.motivationId + ":" + transition.reviewReason,
      impact,
      recommendation: "Revisar ambas evidencias, los acontecimientos intermedios y el arco completo antes de aceptar, descartar o corregir esta señal.",
      evidence: [transition.previousEvidence, transition.currentEvidence],
      explanation: mapping.explanation,
      limitations: [
        "La transición procede de fases de motivación anotadas; no demuestra por sí sola incoherencia ni olvido narrativo.",
        "Una motivación desafiada, cambiada, abandonada o cumplida puede representar evolución deliberada.",
        "La comparación de origen utiliza referencias de la misma identidad characterId/motivationId y el orden textual disponible; no reconstruye una cronología global.",
        "La decisión editorial corresponde al usuario."
      ],
      extractor: {
        name: "character-motivation-finding-adapter",
        version: CHARACTER_MOTIVATION_FINDING_ADAPTER_VERSION + "+" + CHARACTER_MOTIVATION_AUDIT_VERSION
      }
    }));
  }
  return Object.freeze({
    status: skippedTransitionCount > 0 ? "partial" as const : "complete" as const,
    findings: Object.freeze(findings),
    convertedTransitionCount: findings.length,
    skippedTransitionCount,
    limitations: Object.freeze([
      "Todas las salidas permanecen candidate/unreviewed y no se promueven a observaciones confirmadas de coherencia global.",
      "El adaptador no infiere deseos, motivaciones, causalidad ni intenciones.",
      "Ambas evidencias se validan contra el snapshot y la revisión exactos.",
      ...input.report.limitations
    ])
  });
}
