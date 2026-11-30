import type { DocumentSnapshot, EngineFinding } from "./contracts.js";
import {
  createEditorialFinding,
  type EditorialFindingValue,
  type FindingCategory,
  type FindingSeverity
} from "./finding-taxonomy.js";
import {
  CHARACTER_CONSEQUENCE_PROPAGATION_AUDIT_VERSION,
  type CharacterConsequencePropagationAuditReport,
  type CharacterConsequencePropagationSignal
} from "./character-consequence-propagation-audit.js";

export const CHARACTER_CONSEQUENCE_FINDING_ADAPTER_VERSION = "0.1.0" as const;

export interface CharacterConsequenceFindingAdapterInput {
  readonly auditId: string;
  readonly snapshot: DocumentSnapshot;
  readonly report: CharacterConsequencePropagationAuditReport;
}
export interface CharacterConsequenceFindingAdapterResult {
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
const MAPPINGS: Readonly<Record<CharacterConsequencePropagationSignal["reason"], Mapping>> = {
  "impact-target-has-no-outgoing-propagation": {
    domain: "plot", category: "other", severity: "info",
    explanation: "El impacto anotado no tiene una continuación registrada; esto no demuestra que la repercusión termine aquí."
  },
  "impact-references-missing-parent": {
    domain: "plot", category: "causality", severity: "moderate",
    explanation: "La cadena de repercusiones referencia un impacto progenitor que no está disponible en el conjunto auditado."
  },
  "impact-parent-chronology-unordered": {
    domain: "continuity", category: "temporal-continuity", severity: "info",
    explanation: "El impacto progenitor y el impacto derivado comparten el mismo orden cronológico; la fuente no establece cuál ocurrió primero y no se interpreta como inversión temporal."
  },
  "impact-parent-is-not-chronologically-earlier": {
    domain: "continuity", category: "temporal-continuity", severity: "major",
    explanation: "El impacto progenitor no aparece antes que el impacto derivado según el orden cronológico anotado."
  },
  "impact-chain-crosses-timeline": {
    domain: "continuity", category: "temporal-continuity", severity: "major",
    explanation: "La cadena de repercusiones conecta impactos pertenecientes a líneas temporales diferentes."
  },
  "impact-chain-crosses-character-identity": {
    domain: "continuity", category: "character-continuity", severity: "major",
    explanation: "La identidad del personaje receptor del impacto anterior no coincide con el personaje origen del siguiente."
  },
  "impact-graph-cycle": {
    domain: "plot", category: "causality", severity: "major",
    explanation: "Las referencias de propagación forman un ciclo en el grafo de impactos."
  },
  "impact-effect-unclassified": {
    domain: "plot", category: "other", severity: "minor",
    explanation: "El tipo de impacto o la relación de propagación permanece sin clasificar."
  },
  "impact-source-and-target-are-same-character": {
    domain: "continuity", category: "character-continuity", severity: "info",
    explanation: "El impacto identifica al mismo personaje como origen y destino; puede representar un cambio interno y requiere interpretación contextual."
  }
};
function requireAuditId(value: unknown): asserts value is string {
  if (typeof value !== "string" || !value.trim() || value.length > 160) {
    throw new TypeError("auditId debe ser un identificador no vacío de hasta 160 caracteres.");
  }
}

/**
 * Convierte señales estructurales de la auditoría de repercusiones en hallazgos
 * editoriales candidate. Nunca las eleva a supported ni aplica cambios al texto.
 */
export function adaptCharacterConsequenceReportToEditorialFindings(
  input: CharacterConsequenceFindingAdapterInput
): CharacterConsequenceFindingAdapterResult {
  if (!input || typeof input !== "object") throw new TypeError("input es obligatorio.");
  requireAuditId(input.auditId);
  if (!input.snapshot || typeof input.snapshot !== "object") throw new TypeError("snapshot es obligatorio.");
  if (!input.report || typeof input.report !== "object" || !Array.isArray(input.report.signals)) {
    throw new TypeError("report.signals debe ser una lista.");
  }
  if (input.report.signals.length > 10_000) {
    throw new RangeError("report.signals supera el límite de 10.000 elementos.");
  }
  if (!Array.isArray(input.report.limitations) || input.report.limitations.length > 1_000 ||
      input.report.limitations.some(item => typeof item !== "string" || !item.trim() || item.length > 2_000)) {
    throw new TypeError("report.limitations debe ser una lista acotada de mensajes.");
  }
  const findings: EngineFinding<EditorialFindingValue>[] = [];
  let skippedSignalCount = 0;
  for (const [index, signal] of input.report.signals.entries()) {
    const reason: unknown = signal?.reason;
    if (!signal || typeof reason !== "string" ||
        !Object.prototype.hasOwnProperty.call(MAPPINGS, reason)) {
      skippedSignalCount += 1;
      continue;
    }
    if (!Array.isArray(signal.evidence) || signal.evidence.length === 0) {
      skippedSignalCount += 1;
      continue;
    }
    const mapping = MAPPINGS[reason as keyof typeof MAPPINGS];
    const ids = [...signal.itemIds].sort();
    const subjects = [...signal.characterIds].sort();
    const impact = [
      mapping.explanation,
      ids.length ? "Impactos relacionados: " + ids.join(", ") + "." : "",
      subjects.length ? "Personajes implicados: " + subjects.join(", ") + "." : ""
    ].filter(Boolean).join(" ");
    findings.push(createEditorialFinding(input.snapshot, {
      id: input.auditId + ":consequence-propagation:" + index,
      status: "candidate",
      domain: mapping.domain,
      category: mapping.category,
      severity: mapping.severity,
      scope: "document",
      reviewState: "unreviewed",
      recurrenceKey: "character-consequence:" + signal.reason + ":" + ids.join(","),
      impact,
      recommendation: "Revisar la anotación de origen y el contexto narrativo antes de aceptar, descartar o corregir esta señal.",
      evidence: signal.evidence,
      explanation: mapping.explanation,
      limitations: [
        "Conversión automática de una señal estructural; no constituye un defecto narrativo confirmado.",
        "La relación de propagación procede de anotaciones previas y no demuestra causalidad.",
        "La decisión editorial corresponde al usuario."
      ],
      extractor: {
        name: "character-consequence-finding-adapter",
        version: CHARACTER_CONSEQUENCE_FINDING_ADAPTER_VERSION + "+" + CHARACTER_CONSEQUENCE_PROPAGATION_AUDIT_VERSION
      }
    }));
  }
  return Object.freeze({
    status: skippedSignalCount > 0 ? "partial" as const : "complete" as const,
    findings: Object.freeze(findings),
    convertedSignalCount: findings.length,
    skippedSignalCount,
    limitations: Object.freeze([
      "Todas las señales convertidas conservan status=candidate y reviewState=unreviewed.",
      "El adaptador no crea relaciones entre hallazgos ni los incorpora como observaciones globales confirmadas.",
      "Cada evidencia se valida contra el snapshot mediante createEditorialFinding."
,        ...input.report.limitations
    ])
  });
}
