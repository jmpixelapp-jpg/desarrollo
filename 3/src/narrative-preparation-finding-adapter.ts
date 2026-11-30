import type { DocumentSnapshot, EngineFinding } from "./contracts.js";
import { createFindingAdapterDiagnostics, getFindingAdapterCoverageStatus, validateFindingAdapterLimitations } from "./finding-adapter-contract.js";
import {
  createEditorialFinding,
  type EditorialFindingValue,
  type FindingCategory,
  type FindingSeverity
} from "./finding-taxonomy.js";
import {
  NARRATIVE_PREPARATION_AUDIT_VERSION,
  type NarrativePreparationAuditReport,
  type NarrativePreparationSignal
} from "./narrative-preparation-audit.js";

export const NARRATIVE_PREPARATION_FINDING_ADAPTER_VERSION = "0.2.0" as const;
export interface NarrativePreparationFindingAdapterInput {
  readonly auditId: string;
  readonly snapshot: DocumentSnapshot;
  readonly report: NarrativePreparationAuditReport;
}
export interface NarrativePreparationFindingAdapterResult {
  readonly status: "complete" | "partial";
  readonly findings: readonly EngineFinding<EditorialFindingValue>[];
  readonly convertedSignalCount: number;
  readonly skippedSignalCount: number;
  readonly limitations: readonly string[];
  readonly warnings: readonly string[];
  readonly omissions: readonly string[];
}
interface Mapping {
  readonly domain: EditorialFindingValue["domain"];
  readonly category: FindingCategory;
  readonly severity: FindingSeverity;
  readonly explanation: string;
}
const MAPPINGS: Readonly<Record<NarrativePreparationSignal["reason"], Mapping>> = {
  "payoff-marked-without-preparation": {
    domain: "plot", category: "plot-coherence", severity: "major",
    explanation: "La fuente marcó una resolución o revelación como no preparada; deben revisarse indicios sutiles, simbólicos y distribuidos antes de concluir que carece de preparación."
  },
  "payoff-precedes-linked-setup": {
    domain: "continuity", category: "temporal-continuity", severity: "info",
    explanation: "El payoff aparece antes que el setup al que está vinculado en el orden textual; puede tratarse de narración no lineal, recuerdo o anticipación."
  },
  "setup-awaiting-payoff": {
    domain: "plot", category: "open-thread", severity: "info",
    explanation: "La fuente marcó un setup como pendiente de resolución y no aportó un payoff enlazado en el conjunto examinado."
  },
  "payoff-only-partially-resolves-setup": {
    domain: "plot", category: "plot-coherence", severity: "minor",
    explanation: "La fuente valoró el payoff como resolución parcial del setup vinculado; la apertura restante puede ser deliberada."
  },
  "payoff-linked-setup-outside-thread": {
    domain: "continuity", category: "temporal-continuity", severity: "info",
    explanation: "El payoff referencia un setup existente que pertenece a otro hilo narrativo; revisar la identidad del vínculo sin fusionar ni reasignar hilos."
  }
};
function requireAuditId(value: unknown): asserts value is string {
  if (typeof value !== "string" || !value.trim() || value.length > 160) {
    throw new TypeError("auditId debe ser un identificador no vacío de hasta 160 caracteres.");
  }
}

/** Adapta señales de preparación y resolución sin decidir la intención artística. */
export function adaptNarrativePreparationReportToEditorialFindings(
  input: NarrativePreparationFindingAdapterInput
): NarrativePreparationFindingAdapterResult {
  if (!input || typeof input !== "object") throw new TypeError("input es obligatorio.");
  requireAuditId(input.auditId);
  if (!input.snapshot || typeof input.snapshot !== "object") throw new TypeError("snapshot es obligatorio.");
  if (!input.report || typeof input.report !== "object" || !Array.isArray(input.report.signals)) {
    throw new TypeError("report.signals debe ser una lista.");
  }
  const sourceLimitations = validateFindingAdapterLimitations(input.report.limitations);
  const sourceExcludedCount = input.report.excludedAmbiguousBeats ?? 0;
  const findings: EngineFinding<EditorialFindingValue>[] = [];
  let skippedSignalCount = 0;
  for (const [index, signal] of input.report.signals.entries()) {
    const reason: unknown = signal?.reason;
    const mapping = typeof reason === "string" &&
      Object.prototype.hasOwnProperty.call(MAPPINGS, reason)
      ? MAPPINGS[reason as keyof typeof MAPPINGS] : undefined;
    if (!signal || !mapping || !Array.isArray(signal.evidence) || signal.evidence.length === 0 ||
        !Array.isArray(signal.beatIds) || signal.beatIds.length === 0 ||
        typeof signal.threadId !== "string" || !signal.threadId.trim()) {
      skippedSignalCount += 1;
      continue;
    }
    const beatIds = [...signal.beatIds].sort();
    const impact = [
      mapping.explanation,
      "Hilo narrativo: " + signal.threadId + ".",
      "Beats relacionados: " + beatIds.join(", ") + "."
    ].join(" ");
    findings.push(createEditorialFinding(input.snapshot, {
      id: input.auditId + ":preparation:" + index,
      status: "candidate",
      domain: mapping.domain,
      category: mapping.category,
      severity: mapping.severity,
      scope: "document",
      reviewState: "unreviewed",
      recurrenceKey: "narrative-preparation:" + signal.reason + ":" + signal.threadId + ":" + beatIds.join(","),
      impact,
      recommendation: "Revisar el hilo completo, la cobertura del documento, el orden narrativo y la intención del autor antes de aceptar o descartar la señal.",
      evidence: signal.evidence,
      explanation: mapping.explanation,
      limitations: [
        "La conversión es una señal candidata, no un defecto narrativo confirmado.",
        "Setups, payoffs, vínculos e intencionalidad proceden de anotaciones previas; no se descubren semánticamente aquí.",
        "La ausencia de preparación anotada no descarta indicios simbólicos, sutiles o distribuidos.",
        "Un setup pendiente o una resolución parcial pueden ser deliberados, y el orden textual no equivale necesariamente al orden cronológico.",
        "La decisión editorial corresponde al usuario."
      ],
      extractor: {
        name: "narrative-preparation-finding-adapter",
        version: NARRATIVE_PREPARATION_FINDING_ADAPTER_VERSION + "+" + NARRATIVE_PREPARATION_AUDIT_VERSION
      }
    }));
  }
  return Object.freeze({
    status: getFindingAdapterCoverageStatus(skippedSignalCount, sourceExcludedCount),
    ...createFindingAdapterDiagnostics(skippedSignalCount, sourceExcludedCount, "señales de preparación"), findings: Object.freeze(findings),
    convertedSignalCount: findings.length,
    skippedSignalCount,
    limitations: Object.freeze([...sourceLimitations,
      "Todas las señales convertidas conservan status=candidate y reviewState=unreviewed.",
      "La sorpresa intencional, la preparación desconocida y los setups ongoing/intentionally-open no generan señales por sí solos.",
      "Las conclusiones dependen de la cobertura y anotaciones suministradas por la auditoría fuente."
    ])
  });
}
