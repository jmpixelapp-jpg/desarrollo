import type { DocumentSnapshot, EngineFinding } from "./contracts.js";
import {
  createEditorialFinding,
  type EditorialFindingValue
} from "./finding-taxonomy.js";
import {
  CHARACTER_NARRATIVE_AGENCY_AUDIT_VERSION,
  type CharacterNarrativeAgencyAuditReport,
  type CharacterNarrativeAgencySignal
} from "./character-narrative-agency-audit.js";

export const CHARACTER_NARRATIVE_AGENCY_FINDING_ADAPTER_VERSION = "0.2.0" as const;
export const MAX_CHARACTER_AGENCY_FINDING_SIGNALS = 10_000;

export interface CharacterNarrativeAgencyFindingAdapterInput {
  readonly auditId: string;
  readonly snapshot: DocumentSnapshot;
  readonly report: CharacterNarrativeAgencyAuditReport;
}
export interface CharacterNarrativeAgencyFindingAdapterResult {
  readonly status: "complete" | "partial";
  readonly findings: readonly EngineFinding<EditorialFindingValue>[];
  readonly convertedSignalCount: number;
  readonly skippedSignalCount: number;
  readonly limitations: readonly string[];
}
interface Mapping {
  readonly category: EditorialFindingValue["category"];
  readonly explanation: string;
}
const MAPPINGS: Readonly<Record<CharacterNarrativeAgencySignal["reason"], Mapping>> = {
  "expected-character-agency-not-observed": {
    category: "plot-coherence",
    explanation: "La anotación de origen marcó como esperada la agencia del personaje, pero no registró decisiones, acciones, negativas, sacrificios ni iniciativas dentro de la cobertura completa examinada."
  },
  "character-actions-without-explicit-narrative-impact": {
    category: "plot-coherence",
    explanation: "Varias acciones anotadas del personaje no tienen un impacto narrativo explícito registrado en la fuente."
  },
  "character-consequence-without-prior-action": {
    category: "causality",
    explanation: "La consecuencia anotada aparece antes que la primera acción explícita registrada para el personaje en esa línea temporal."
  },
  "character-role-has-no-decision-or-initiative": {
    category: "plot-coherence",
    explanation: "El personaje está anotado como protagonista o antagonista y tiene varios eventos registrados, pero no aparecen decisiones ni iniciativas explícitas en el conjunto auditado."
  }
};
function requireAuditId(value: unknown): asserts value is string {
  if (typeof value !== "string" || !value.trim() || value.length > 160) {
    throw new TypeError("auditId debe ser un identificador no vacío de hasta 160 caracteres.");
  }
}
function validId(value: unknown): value is string {
  return typeof value === "string" && Boolean(value.trim()) && value.length <= 256;
}
function isAgencySignal(value: unknown): value is CharacterNarrativeAgencySignal {
  if (!value || typeof value !== "object") return false;
  const signal = value as Partial<CharacterNarrativeAgencySignal>;
  return typeof signal.reason === "string" &&
    Object.prototype.hasOwnProperty.call(MAPPINGS, signal.reason) &&
    validId(signal.characterId) &&
    ["protagonist", "antagonist", "supporting", "ensemble", "other", "unknown"].includes(String(signal.characterRole)) &&
    validId(signal.timelineId) &&
    Array.isArray(signal.eventIds) && signal.eventIds.length > 0 &&
    signal.eventIds.length <= 10_000 && signal.eventIds.every(validId) &&
    Array.isArray(signal.evidence) && signal.evidence.length > 0 &&
    signal.evidence.length <= 10_000 &&
    signal.evidence.length === signal.eventIds.length &&
    signal.evidence.every(item => item !== null && typeof item === "object");
}

/**
 * Adapta señales de agencia ya anotadas a candidatos editoriales.
 * No infiere centralidad, causalidad ni la calidad de la participación del personaje.
 */
export function adaptCharacterNarrativeAgencyReportToEditorialFindings(
  input: CharacterNarrativeAgencyFindingAdapterInput
): CharacterNarrativeAgencyFindingAdapterResult {
  if (!input || typeof input !== "object") throw new TypeError("input es obligatorio.");
  requireAuditId(input.auditId);
  if (!input.snapshot || typeof input.snapshot !== "object") {
    throw new TypeError("snapshot es obligatorio.");
  }
  if (!input.report || typeof input.report !== "object" ||
      !Array.isArray(input.report.signals)) {
    throw new TypeError("report.signals debe ser una lista.");
  }
  if (input.report.signals.length > MAX_CHARACTER_AGENCY_FINDING_SIGNALS) {
    throw new RangeError("report.signals no puede superar 10.000 señales.");
  }

  if (!Array.isArray(input.report.limitations) || input.report.limitations.length > 1_000 ||
      input.report.limitations.some(item => typeof item !== "string" || !item.trim() || item.length > 2_000)) {
    throw new TypeError("report.limitations debe ser una lista acotada de mensajes.");
  }
  const findings: EngineFinding<EditorialFindingValue>[] = [];
  let skippedSignalCount = 0;
  for (const [index, candidate] of input.report.signals.entries()) {
    if (!isAgencySignal(candidate)) {
      skippedSignalCount += 1;
      continue;
    }
    const signal = candidate;
    const mapping = MAPPINGS[signal.reason];
    const eventIds = [...signal.eventIds].sort();
    const impact = [
      mapping.explanation,
      "Personaje: " + signal.characterId + ".",
      "Papel anotado: " + signal.characterRole + ".",
      "Línea temporal: " + signal.timelineId + ".",
      "Eventos relacionados: " + eventIds.join(", ") + "."
    ].join(" ");
    findings.push(createEditorialFinding(input.snapshot, {
      id: input.auditId + ":character-agency:" + index,
      status: "candidate",
      domain: "plot",
      category: mapping.category,
      severity: "info",
      scope: "document",
      reviewState: "unreviewed",
      recurrenceKey: "character-agency:" + signal.reason + ":" +
        signal.characterId + ":" + signal.timelineId,
      impact,
      recommendation: "Revisar el arco completo, el punto de vista, la agencia colectiva o indirecta y la función de los eventos antes de aceptar, descartar o corregir esta señal.",
      evidence: signal.evidence,
      explanation: mapping.explanation,
      limitations: [
        "El personaje, su papel, la cronología, los eventos, la expectativa de agencia y las etiquetas de impacto proceden de anotaciones previas.",
        "La ausencia de agencia solo se reporta cuando la auditoría fuente recibió cobertura completa y una expectativa explícita; aun así, puede existir agencia colectiva, indirecta o deliberadamente restringida.",
        "La ausencia de impacto explícito anotado no demuestra que una acción carezca de valor dramático, emocional, simbólico o temático.",
        "Una consecuencia anterior a una acción registrada puede reflejar una acción fuera de la cobertura, una causalidad indirecta o una anotación incompleta.",
        "Un protagonista o antagonista sin decisiones explícitas puede responder a una estrategia narrativa válida y no constituye por sí solo un defecto.",
        "El hallazgo permanece candidate/unreviewed y requiere revisión humana; el manuscrito no se modifica."
      ],
      extractor: {
        name: "character-narrative-agency-finding-adapter",
        version: CHARACTER_NARRATIVE_AGENCY_FINDING_ADAPTER_VERSION + "+" +
          CHARACTER_NARRATIVE_AGENCY_AUDIT_VERSION
      }
    }));
  }
  return Object.freeze({
    status: skippedSignalCount > 0 ? "partial" as const : "complete" as const,
    findings: Object.freeze(findings),
    convertedSignalCount: findings.length,
    skippedSignalCount,
    limitations: Object.freeze([
      "Solo se convierten señales conocidas con IDs y evidencias emparejadas.",
      "Las señales describen anotaciones de agencia y no juzgan importancia, protagonismo ni calidad del personaje.",
      "Todos los resultados permanecen candidate/unreviewed y no modifican el manuscrito.",
      ...input.report.limitations
    ])
  });
}
