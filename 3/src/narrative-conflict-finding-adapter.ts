import type { DocumentSnapshot, EngineFinding } from "./contracts.js";
import {
  createEditorialFinding,
  type EditorialFindingValue,
  type FindingCategory,
  type FindingSeverity
} from "./finding-taxonomy.js";
import {
  NARRATIVE_CONFLICT_AUDIT_VERSION,
  type NarrativeConflictAuditReport,
  type NarrativeConflictSignal
} from "./narrative-conflict-audit.js";

export const NARRATIVE_CONFLICT_FINDING_ADAPTER_VERSION = "0.1.0" as const;
export interface NarrativeConflictFindingAdapterInput {
  readonly auditId: string;
  readonly snapshot: DocumentSnapshot;
  readonly report: NarrativeConflictAuditReport;
}
export interface NarrativeConflictFindingAdapterResult {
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
const MAPPINGS: Readonly<Record<NarrativeConflictSignal["reason"], Mapping>> = {
  "conflict-expected-development-not-observed": {
    domain: "plot", category: "plot-coherence", severity: "moderate",
    explanation: "La fuente declaró esperado el desarrollo posterior de un conflicto, pero no lo anotó en la cobertura completa examinada."
  },
  "conflict-resolved-without-prior-development": {
    domain: "structure", category: "pacing", severity: "moderate",
    explanation: "El conflicto aparece anotado como resuelto sin eventos de desarrollo previos en la trayectoria disponible."
  },
  "conflict-explicitly-abandoned": {
    domain: "plot", category: "open-thread", severity: "info",
    explanation: "La fuente anotó un abandono explícito del conflicto; esto requiere comprobar si es una decisión narrativa deliberada."
  },
  "conflict-resumed-after-resolution": {
    domain: "continuity", category: "plot-coherence", severity: "moderate",
    explanation: "La trayectoria contiene desarrollo posterior a un evento marcado como resolución del mismo conflicto."
  },
  "conflict-stalled-across-events": {
    domain: "structure", category: "pacing", severity: "minor",
    explanation: "Varios eventos consecutivos están anotados como estancamiento del conflicto."
  }
};
function requireAuditId(value: unknown): asserts value is string {
  if (typeof value !== "string" || !value.trim() || value.length > 160) {
    throw new TypeError("auditId debe ser un identificador no vacío de hasta 160 caracteres.");
  }
}

/** Convierte señales de trayectorias de conflicto sin decidir su intención artística. */
export function adaptNarrativeConflictReportToEditorialFindings(
  input: NarrativeConflictFindingAdapterInput
): NarrativeConflictFindingAdapterResult {
  if (!input || typeof input !== "object") throw new TypeError("input es obligatorio.");
  requireAuditId(input.auditId);
  if (!input.snapshot || typeof input.snapshot !== "object") throw new TypeError("snapshot es obligatorio.");
  if (!input.report || typeof input.report !== "object" || !Array.isArray(input.report.signals)) {
    throw new TypeError("report.signals debe ser una lista.");
  }
  const findings: EngineFinding<EditorialFindingValue>[] = [];
  let skippedSignalCount = 0;
  for (const [index, signal] of input.report.signals.entries()) {
    const reason: unknown = signal?.reason;
    const mapping = typeof reason === "string" &&
      Object.prototype.hasOwnProperty.call(MAPPINGS, reason)
      ? MAPPINGS[reason as keyof typeof MAPPINGS] : undefined;
    if (!signal || !mapping || !Array.isArray(signal.evidence) || signal.evidence.length === 0 ||
        !Array.isArray(signal.eventIds) || signal.eventIds.length === 0) {
      skippedSignalCount += 1;
      continue;
    }
    const eventIds = [...signal.eventIds].sort();
    const metric = signal.metric === undefined ? "no especificada" : String(signal.metric);
    const impact = [
      mapping.explanation,
      "Conflicto: " + signal.conflictId + ".",
      "Cronología: " + signal.timelineId + ".",
      "Papel anotado: " + signal.conflictRole + ".",
      "Eventos relacionados: " + eventIds.join(", ") + ".",
      "Métrica anotada: " + metric + "."
    ].join(" ");
    findings.push(createEditorialFinding(input.snapshot, {
      id: input.auditId + ":conflict:" + index,
      status: "candidate",
      domain: mapping.domain,
      category: mapping.category,
      severity: mapping.severity,
      scope: "document",
      reviewState: "unreviewed",
      recurrenceKey: "narrative-conflict:" + signal.reason + ":" + signal.conflictId + ":" + signal.timelineId,
      impact,
      recommendation: "Revisar la trayectoria completa y la intención del autor antes de aceptar, descartar o marcar como deliberadamente abierto este hallazgo.",
      evidence: signal.evidence,
      explanation: mapping.explanation,
      limitations: [
        "La conversión es una señal candidata, no un defecto narrativo confirmado.",
        "La identidad, el papel y los eventos del conflicto proceden de anotaciones previas.",
        "Abandono, pausa, estancamiento y reanudación pueden ser decisiones artísticas intencionales.",
        "La decisión editorial corresponde al usuario."
      ],
      extractor: {
        name: "narrative-conflict-finding-adapter",
        version: NARRATIVE_CONFLICT_FINDING_ADAPTER_VERSION + "+" + NARRATIVE_CONFLICT_AUDIT_VERSION
      }
    }));
  }
  return Object.freeze({
    findings: Object.freeze(findings),
    convertedSignalCount: findings.length,
    skippedSignalCount,
    limitations: Object.freeze([
      "Todas las señales convertidas conservan status=candidate y reviewState=unreviewed.",
      "Un conflicto explícitamente abandonado se presenta como información para revisión, no como defecto automático.",
      "La auditoría fuente trabaja sobre conflictos previamente anotados y no descubre conflictos en el texto."
    ])
  });
}
