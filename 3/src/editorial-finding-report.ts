import { EDITORIAL_FINDING_BATCH_VERSION, type EditorialFindingBatch } from "./editorial-finding-batch.js";
import type { EditorialFindingValue, RelatedEditorialEvidence } from "./finding-taxonomy.js";
import type { EngineFinding, TextEvidence } from "./contracts.js";

export const PRIORITIZED_EDITORIAL_REPORT_VERSION = "1.0.0" as const;
export const EDITORIAL_PRIORITY_MODEL = "severity-only-v1" as const;
export type EditorialPriority = "critical" | "high" | "normal" | "low";

export interface PrioritizedEditorialEvidence {
  readonly index: number;
  readonly projectId: string;
  readonly documentId: string;
  readonly revision: number;
  readonly start: number;
  readonly end: number;
  readonly excerpt: string;
  readonly page?: number;
  readonly chapterId?: string;
  readonly blockId?: string;
}

export interface PrioritizedEditorialRelatedEvidence extends PrioritizedEditorialEvidence {
  readonly relationKind: RelatedEditorialEvidence["relationKind"];
  readonly sourceId: string;
  readonly sourceTimestamp?: number;
}

export interface PrioritizedEditorialReportItem {
  readonly findingId: string;
  readonly sourceId: string;
  readonly priority: EditorialPriority;
  readonly priorityReason: string;
  readonly domain: EditorialFindingValue["domain"];
  readonly category: EditorialFindingValue["category"];
  readonly severity: EditorialFindingValue["severity"];
  readonly scope: EditorialFindingValue["scope"];
  readonly evidenceStatus: EngineFinding<EditorialFindingValue>["status"];
  readonly reviewState: EditorialFindingValue["reviewState"];
  readonly impact: string;
  readonly explanation: string;
  readonly recommendation?: string;
  readonly evidence: readonly PrioritizedEditorialEvidence[];
  readonly relatedEvidence: readonly PrioritizedEditorialRelatedEvidence[];
  readonly limitations: readonly string[];
  readonly extractor: { readonly name: string; readonly version: string };
}

export interface PrioritizedEditorialReport {
  readonly version: typeof PRIORITIZED_EDITORIAL_REPORT_VERSION;
  readonly priorityModel: typeof EDITORIAL_PRIORITY_MODEL;
  readonly status: "complete" | "partial";
  readonly totalFindings: number;
  readonly items: readonly PrioritizedEditorialReportItem[];
  readonly sources: EditorialFindingBatch["sources"];
  readonly warnings: EditorialFindingBatch["warnings"];
  readonly omissions: EditorialFindingBatch["omissions"];
  readonly confidence: {
    readonly status: "not-calibrated";
    readonly explanation: string;
  };
  readonly limitations: readonly string[];
}

const PRIORITY_BY_SEVERITY: Readonly<Record<EditorialFindingValue["severity"], EditorialPriority>> = Object.freeze({
  critical: "critical",
  major: "high",
  moderate: "normal",
  minor: "low",
  info: "low"
});
const PRIORITY_ORDER: Readonly<Record<EditorialPriority, number>> = Object.freeze({
  critical: 4, high: 3, normal: 2, low: 1
});

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}
function compareText(left: string, right: string): number {
  return left < right ? -1 : left > right ? 1 : 0;
}
function copyEvidence(item: TextEvidence, index: number): PrioritizedEditorialEvidence {
  if (!isRecord(item) ||
      typeof item.projectId !== "string" || !item.projectId.trim() ||
      typeof item.documentId !== "string" || !item.documentId.trim() ||
      !Number.isSafeInteger(item.revision) || item.revision < 0 ||
      !Number.isSafeInteger(item.start) || item.start < 0 ||
      !Number.isSafeInteger(item.end) || item.end <= item.start ||
      typeof item.excerpt !== "string" || !item.excerpt.length) {
    throw new TypeError("La evidencia del hallazgo contiene una localización inválida.");
  }
  return Object.freeze({
    index, projectId: item.projectId, documentId: item.documentId,
    revision: item.revision, start: item.start, end: item.end,
    excerpt: item.excerpt,
    ...(item.page === undefined ? {} : { page: item.page }),
    ...(item.chapterId === undefined ? {} : { chapterId: item.chapterId }),
    ...(item.blockId === undefined ? {} : { blockId: item.blockId })
  });
}

function copyRelatedEvidence(item: RelatedEditorialEvidence, index: number): PrioritizedEditorialRelatedEvidence {
  if (!isRecord(item) ||
      typeof item.projectId !== "string" || !item.projectId.trim() ||
      typeof item.documentId !== "string" || !item.documentId.trim() ||
      !Number.isSafeInteger(item.revision) || item.revision < 0 ||
      !Number.isSafeInteger(item.start) || item.start < 0 ||
      !Number.isSafeInteger(item.end) || item.end <= item.start ||
      typeof item.excerpt !== "string" || !item.excerpt.length ||
      !["approved-profile-source", "previous-revision", "cross-document-reference", "causal-source", "other"].includes(item.relationKind) ||
      typeof item.sourceId !== "string" || !item.sourceId.trim() ||
      (item.sourceTimestamp !== undefined && (!Number.isSafeInteger(item.sourceTimestamp) || item.sourceTimestamp < 0))) {
    throw new TypeError("La evidencia relacionada contiene una localización o procedencia inválida.");
  }
  return Object.freeze({
    index, projectId: item.projectId, documentId: item.documentId,
    revision: item.revision, start: item.start, end: item.end,
    excerpt: item.excerpt, relationKind: item.relationKind,
    sourceId: item.sourceId,
    ...(item.sourceTimestamp === undefined ? {} : { sourceTimestamp: item.sourceTimestamp }),
    ...(item.page === undefined ? {} : { page: item.page }),
    ...(item.chapterId === undefined ? {} : { chapterId: item.chapterId }),
    ...(item.blockId === undefined ? {} : { blockId: item.blockId })
  });
}

/** Prioriza por gravedad ya declarada; no calcula confianza ni confirma hallazgos. */
export function createPrioritizedEditorialReport(
  batch: EditorialFindingBatch
): PrioritizedEditorialReport {
  if (!isRecord(batch) ||
      !Array.isArray(batch.findings) || !Array.isArray(batch.findingSources) ||
      !Array.isArray(batch.sources) || !Array.isArray(batch.warnings) ||
      !Array.isArray(batch.omissions) ||
      batch.version !== EDITORIAL_FINDING_BATCH_VERSION ||
      (batch.status !== "complete" && batch.status !== "partial")) {
    throw new TypeError("batch no cumple el contrato de lote editorial.");
  }
  if (batch.findingSources.length !== batch.findings.length) {
    throw new RangeError("Cada hallazgo debe conservar exactamente una referencia de procedencia.");
  }
  const knownSources = new Set<string>();
  for (const source of batch.sources) {
    if (!isRecord(source) || typeof source.sourceId !== "string" || !source.sourceId.trim()) {
      throw new TypeError("El lote contiene una fuente sin sourceId válido.");
    }
    if (knownSources.has(source.sourceId)) throw new RangeError("El lote contiene sourceId duplicado.");
    knownSources.add(source.sourceId);
  }
  const sourceByFinding = new Map<string, string>();
  for (const reference of batch.findingSources) {
    if (!isRecord(reference) ||
        typeof reference.sourceId !== "string" || typeof reference.findingId !== "string" ||
        !reference.sourceId.trim() || !reference.findingId.trim()) {
      throw new TypeError("findingSources contiene una referencia inválida.");
    }
    if (!knownSources.has(reference.sourceId)) throw new RangeError("findingSources referencia una fuente inexistente.");
    if (sourceByFinding.has(reference.findingId)) throw new RangeError("findingSources contiene un findingId duplicado.");
    sourceByFinding.set(reference.findingId, reference.sourceId);
  }
  const items: PrioritizedEditorialReportItem[] = [];
  const seenFindings = new Set<string>();
  for (const finding of batch.findings) {
    if (!isRecord(finding) || typeof finding.id !== "string" || !finding.id.trim() ||
        !isRecord(finding.value) || typeof finding.value.severity !== "string") {
      throw new TypeError("El lote contiene un hallazgo inválido.");
    }
    if (seenFindings.has(finding.id)) throw new RangeError("El lote contiene findingId duplicado.");
    seenFindings.add(finding.id);
    const sourceId = sourceByFinding.get(finding.id);
    if (!sourceId) throw new RangeError("El hallazgo no tiene procedencia registrada.");
    const typedFinding = finding as unknown as EngineFinding<EditorialFindingValue>;
    const value = typedFinding.value;
    const priority = PRIORITY_BY_SEVERITY[value.severity];
    if (!priority) throw new TypeError("El hallazgo contiene una gravedad no admitida.");
    if (!Array.isArray(typedFinding.evidence) || typedFinding.evidence.length === 0 ||
        !Array.isArray(typedFinding.limitations) || !typedFinding.extractor ||
        typeof typedFinding.extractor.name !== "string" ||
        typeof typedFinding.extractor.version !== "string" ||
        typeof typedFinding.explanation !== "string") {
      throw new TypeError("El hallazgo no contiene explicación, evidencia o procedencia válida.");
    }
    items.push(Object.freeze({
      findingId: typedFinding.id, sourceId, priority,
      priorityReason: "Gravedad editorial declarada: " + value.severity + ".",
      domain: value.domain, category: value.category, severity: value.severity,
      scope: value.scope, evidenceStatus: typedFinding.status,
      reviewState: value.reviewState, impact: value.impact,
      explanation: typedFinding.explanation,
      ...(value.recommendation === undefined ? {} : { recommendation: value.recommendation }),
      evidence: Object.freeze(typedFinding.evidence.map((item, index) => copyEvidence(item, index))),
      relatedEvidence: Object.freeze((value.relatedEvidence ?? []).map((item, index) => copyRelatedEvidence(item, index))),
      limitations: Object.freeze([...typedFinding.limitations]),
      extractor: Object.freeze({ name: typedFinding.extractor.name, version: typedFinding.extractor.version })
    }));
  }
  if (sourceByFinding.size !== seenFindings.size) {
    throw new RangeError("findingSources contiene referencias a hallazgos que no están en el lote.");
  }
  items.sort((left, right) =>
    PRIORITY_ORDER[right.priority] - PRIORITY_ORDER[left.priority] ||
    compareText(left.findingId, right.findingId)
  );
  return Object.freeze({
    version: PRIORITIZED_EDITORIAL_REPORT_VERSION,
    priorityModel: EDITORIAL_PRIORITY_MODEL,
    status: batch.status,
    totalFindings: items.length,
    items: Object.freeze(items),
    sources: batch.sources,
    warnings: batch.warnings,
    omissions: batch.omissions,
    confidence: Object.freeze({
      status: "not-calibrated",
      explanation: "No se asigna una probabilidad numérica: la taxonomía no dispone de un protocolo de calibración validado."
    }),
    limitations: Object.freeze([
      "La prioridad es una banda determinista derivada únicamente de la gravedad declarada por el adaptador.",
      "No se recalculan gravedad, confianza, causalidad ni estado de evidencia.",
      "Las localizaciones de evidencia son referencias UTF-16; la navegación visual corresponde al anfitrión.",
      "Solo se muestra la recomendación ya suministrada por la fuente; no se generan alternativas editoriales."
    ])
  });
}
