import type { DocumentSnapshot, EngineFinding } from "./contracts.js";
import {
  createEditorialFinding,
  type EditorialFindingValue,
  type FindingCategory,
  type FindingSeverity
} from "./finding-taxonomy.js";
import {
  NARRATIVE_THREAD_IMPACT_AUDIT_VERSION,
  type NarrativeThreadImpactAuditReport,
  type NarrativeThreadImpactSignal
} from "./narrative-thread-impact-audit.js";

export const NARRATIVE_THREAD_IMPACT_FINDING_ADAPTER_VERSION = "0.1.0" as const;

export interface NarrativeThreadImpactFindingAdapterInput {
  readonly auditId: string;
  readonly snapshot: DocumentSnapshot;
  readonly report: NarrativeThreadImpactAuditReport;
}
export interface NarrativeThreadImpactFindingAdapterResult {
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
const MAPPINGS: Readonly<Record<NarrativeThreadImpactSignal["reason"], Mapping>> = {
  "impact-references-unknown-event": {
    domain: "plot", category: "causality", severity: "moderate",
    explanation: "Un vínculo entre líneas narrativas referencia un evento que no está disponible en el conjunto auditado."
  },
  "impact-event-thread-mismatch": {
    domain: "continuity", category: "plot-coherence", severity: "major",
    explanation: "La línea narrativa declarada en el vínculo no coincide con la línea asignada al evento de origen o destino."
  },
  "impact-crosses-timelines": {
    domain: "continuity", category: "temporal-continuity", severity: "major",
    explanation: "El vínculo conecta eventos pertenecientes a líneas temporales incompatibles."
  },
  "impact-events-chronology-unordered": {
    domain: "continuity", category: "temporal-continuity", severity: "info",
    explanation: "Los eventos de origen y destino comparten el mismo orden cronológico; las anotaciones no establecen cuál ocurrió primero y no se interpreta como inversión temporal."
  },
  "impact-source-not-chronologically-earlier": {
    domain: "continuity", category: "temporal-continuity", severity: "major",
    explanation: "El evento origen no precede cronológicamente al evento destino según el orden anotado."
  },
  "impact-is-not-cross-thread": {
    domain: "plot", category: "plot-coherence", severity: "minor",
    explanation: "El vínculo se declara entre líneas narrativas, pero sus dos eventos pertenecen a la misma línea."
  },
  "impact-kind-unclassified": {
    domain: "plot", category: "other", severity: "minor",
    explanation: "La clase de repercusión o la relación entre líneas narrativas permanece sin clasificar."
  },
  "impact-has-no-affected-character": {
    domain: "plot", category: "missing-information", severity: "info",
    explanation: "El vínculo no identifica personajes afectados; la ausencia puede deberse al alcance de las anotaciones suministradas."
  },
  "thread-event-has-no-cross-thread-link": {
    domain: "plot", category: "open-thread", severity: "info",
    explanation: "Hay eventos de una línea narrativa participante que no tienen un vínculo transversal registrado en el conjunto auditado."
  }
};
function requireAuditId(value: unknown): asserts value is string {
  if (typeof value !== "string" || !value.trim() || value.length > 160) {
    throw new TypeError("auditId debe ser un identificador no vacío de hasta 160 caracteres.");
  }
}

/**
 * Convierte señales de vínculos entre tramas al contrato editorial común.
 * Las señales permanecen candidate/unreviewed: falta de anotación no equivale
 * a defecto narrativo y los enlaces explícitos no demuestran causalidad.
 */
export function adaptNarrativeThreadImpactReportToEditorialFindings(
  input: NarrativeThreadImpactFindingAdapterInput
): NarrativeThreadImpactFindingAdapterResult {
  if (!input || typeof input !== "object") throw new TypeError("input es obligatorio.");
  requireAuditId(input.auditId);
  if (!input.snapshot || typeof input.snapshot !== "object") throw new TypeError("snapshot es obligatorio.");
  if (!input.report || typeof input.report !== "object" || !Array.isArray(input.report.signals)) {
    throw new TypeError("report.signals debe ser una lista.");
  }
  const typedSignals: readonly NarrativeThreadImpactSignal[] = input.report.signals;
  const findings: EngineFinding<EditorialFindingValue>[] = [];
  let skippedSignalCount = 0;
  for (const [index, signal] of typedSignals.entries()) {
    const reason: unknown = signal?.reason;
    if (!signal || typeof reason !== "string" ||
        !Object.prototype.hasOwnProperty.call(MAPPINGS, reason) ||
        !Array.isArray(signal.evidence) || signal.evidence.length === 0) {
      skippedSignalCount += 1;
      continue;
    }
    const mapping = MAPPINGS[reason as keyof typeof MAPPINGS];
    const threadIds = [...signal.threadIds].sort();
    const eventIds = [...signal.eventIds].sort();
    const impactIds = [...signal.impactIds].sort();
    const characterIds = [...signal.characterIds].sort();
    const impact = [
      mapping.explanation,
      threadIds.length ? "Líneas narrativas: " + threadIds.join(", ") + "." : "",
      eventIds.length ? "Eventos: " + eventIds.join(", ") + "." : "",
      impactIds.length ? "Vínculos: " + impactIds.join(", ") + "." : "",
      characterIds.length ? "Personajes afectados anotados: " + characterIds.join(", ") + "." : ""
    ].filter(Boolean).join(" ");
    findings.push(createEditorialFinding(input.snapshot, {
      id: input.auditId + ":thread-impact:" + index,
      status: "candidate",
      domain: mapping.domain,
      category: mapping.category,
      severity: mapping.severity,
      scope: "document",
      reviewState: "unreviewed",
      recurrenceKey: "narrative-thread-impact:" + signal.reason + ":" + impactIds.join(",") + ":" + eventIds.join(","),
      impact,
      recommendation: "Contrastar las anotaciones de eventos y líneas narrativas con el manuscrito completo antes de aceptar o descartar esta señal.",
      evidence: signal.evidence,
      explanation: mapping.explanation,
      limitations: [
        "La conversión automática produce una señal candidata, no un defecto confirmado.",
        "La falta de un vínculo registrado no demuestra que una trama carezca de repercusiones.",
        "Los vínculos anotados no demuestran causalidad ni intención.",
        "La decisión editorial corresponde al usuario."
      ],
      extractor: {
        name: "narrative-thread-impact-finding-adapter",
        version: NARRATIVE_THREAD_IMPACT_FINDING_ADAPTER_VERSION + "+" + NARRATIVE_THREAD_IMPACT_AUDIT_VERSION
      }
    }));
  }
  return Object.freeze({
    findings: Object.freeze(findings),
    convertedSignalCount: findings.length,
    skippedSignalCount,
    limitations: Object.freeze([
      "Todas las señales convertidas conservan status=candidate y reviewState=unreviewed.",
      "El adaptador no crea enlaces entre hallazgos ni observaciones globales confirmadas.",
      "Cada evidencia se valida contra el snapshot mediante createEditorialFinding."
    ])
  });
}
