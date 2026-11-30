import type { DocumentSnapshot, EngineFinding, TextEvidence } from "./contracts.js";
import { createFindingAdapterDiagnostics, getFindingAdapterCoverageStatus, validateFindingAdapterLimitations } from "./finding-adapter-contract.js";
import { createEditorialFinding, type EditorialFindingValue } from "./finding-taxonomy.js";

export const NARRATIVE_OPEN_THREAD_FINDING_ADAPTER_VERSION = "0.1.0" as const;

export type UpstreamOpenThreadStatus =
  | "possible-resolution" | "partial-resolution" | "contradictory-evidence"
  | "unresolved-candidate" | "insufficient-evidence";

export interface UpstreamOpenThreadAssessment {
  readonly threadId: string;
  readonly kind: "question" | "conflict" | "goal" | "promise" | "threat" |
    "commitment" | "object" | "mystery" | "other";
  readonly label: string;
  readonly status: UpstreamOpenThreadStatus;
  readonly openingEvidence: readonly Omit<TextEvidence, "projectId">[];
  readonly developmentEvidence: readonly Omit<TextEvidence, "projectId">[];
  readonly partialResolutionEvidence: readonly Omit<TextEvidence, "projectId">[];
  readonly resolutionEvidence: readonly Omit<TextEvidence, "projectId">[];
  readonly contradictionEvidence: readonly Omit<TextEvidence, "projectId">[];
  readonly firstChapterOrder: number | null;
  readonly lastChapterOrder: number | null;
  readonly interveningChapterOrders: readonly number[];
  readonly conclusion: string;
  readonly limitations: readonly string[];
  readonly reviewStatus: "candidate";
}

export interface UpstreamOpenThreadAuditReport {
  readonly assessments: readonly UpstreamOpenThreadAssessment[];
  readonly status: "complete" | "limit-reached";
  readonly inspectedThreads: number;
}

export interface NarrativeOpenThreadFindingAdapterInput {
  readonly auditId: string;
  readonly snapshot: DocumentSnapshot;
  readonly report: UpstreamOpenThreadAuditReport;
}

export interface NarrativeOpenThreadFindingAdapterResult {
  readonly status: "complete" | "partial";
  readonly findings: readonly EngineFinding<EditorialFindingValue>[];
  readonly convertedAssessmentCount: number;
  readonly skippedAssessmentCount: number;
  readonly limitations: readonly string[];
  readonly warnings: readonly string[];
  readonly omissions: readonly string[];
}

interface Mapping {
  readonly domain: EditorialFindingValue["domain"];
  readonly category: EditorialFindingValue["category"];
  readonly severity: EditorialFindingValue["severity"];
  readonly explanation: string;
}

const MAPPINGS: Readonly<Record<UpstreamOpenThreadStatus, Mapping>> = {
  "possible-resolution": {
    domain: "plot", category: "plot-coherence", severity: "info",
    explanation: "La fuente aporta una evidencia etiquetada como posible resolución; no confirma por sí sola que la promesa, pregunta o misterio esté satisfecho."
  },
  "partial-resolution": {
    domain: "plot", category: "unresolved-arc", severity: "info",
    explanation: "La fuente identifica una resolución parcial o evidencias mixtas de cierre; el alcance de lo pendiente requiere revisión."
  },
  "contradictory-evidence": {
    domain: "continuity", category: "plot-coherence", severity: "moderate",
    explanation: "La fuente agrupa evidencias que contradicen o reabren el estado propuesto del hilo narrativo."
  },
  "unresolved-candidate": {
    domain: "plot", category: "unresolved-arc", severity: "info",
    explanation: "No se aportó una evidencia de resolución verificable; el hilo permanece como candidato pendiente, no como abandono demostrado."
  },
  "insufficient-evidence": {
    domain: "plot", category: "open-thread", severity: "info",
    explanation: "La evidencia disponible no permite evaluar el cierre del hilo; no se infiere que esté olvidado o abandonado."
  }
};

function validId(value: unknown): value is string {
  return typeof value === "string" && value.trim().length > 0 && value.length <= 256;
}

function normalizeEvidence(
  values: readonly Omit<TextEvidence, "projectId">[],
  snapshot: DocumentSnapshot
): TextEvidence[] | null {
  if (!Array.isArray(values)) return null;
  const result: TextEvidence[] = [];
  for (const item of values) {
    if (!item || typeof item !== "object" ||
        item.documentId !== snapshot.documentId ||
        item.revision !== snapshot.revision ||
        !Number.isSafeInteger(item.start) || !Number.isSafeInteger(item.end) ||
        item.start < 0 || item.end <= item.start ||
        item.end > snapshot.text.length ||
        typeof item.excerpt !== "string" ||
        item.excerpt !== snapshot.text.slice(item.start, item.end) ||
        item.status === "stale") return null;
    result.push(Object.freeze({ projectId: snapshot.projectId, ...item }));
  }
  return result;
}

/**
 * Adapta evaluaciones de hilos ya agrupados por el motor anfitrión.
 * No vuelve a descubrir ni reclasificar promesas, misterios o resoluciones.
 */
export function adaptNarrativeOpenThreadReportToEditorialFindings(
  input: NarrativeOpenThreadFindingAdapterInput
): NarrativeOpenThreadFindingAdapterResult {
  if (!input || typeof input !== "object") throw new TypeError("input es obligatorio.");
  if (!validId(input.auditId) || input.auditId.length > 160) {
    throw new TypeError("auditId debe ser un identificador no vacío de hasta 160 caracteres.");
  }
  const snapshot = input.snapshot;
  if (!snapshot || typeof snapshot !== "object" ||
      !validId(snapshot.projectId) || !validId(snapshot.documentId) ||
      !Number.isSafeInteger(snapshot.revision) || snapshot.revision < 0 ||
      typeof snapshot.text !== "string") {
    throw new TypeError("snapshot inválido.");
  }
  const report = input.report;
  if (!report || typeof report !== "object" || !Array.isArray(report.assessments) ||
      !["complete", "limit-reached"].includes(report.status) ||
      !Number.isSafeInteger(report.inspectedThreads) || report.inspectedThreads < 0) {
    throw new TypeError("report de hilos abiertos inválido.");
  }
  if (report.assessments.length > 10_000) throw new RangeError("assessments supera 10.000 elementos.");

  const findings: EngineFinding<EditorialFindingValue>[] = [];
  const seenThreadIds = new Set<string>();
  let skippedAssessmentCount = 0;
  const limitations = new Set<string>([
    "La fuente upstream agrupa las evidencias y asigna sus roles; este adaptador no descubre ni verifica semánticamente la pertenencia al hilo.",
    "Todos los hallazgos permanecen como candidatos editoriales sin confirmar cierre, abandono u olvido.",
    "La ausencia de evidencia posterior no demuestra que una promesa, misterio o conflicto haya sido olvidado.",
    "La evidencia upstream carece de projectId en su DTO; el adaptador solo lo incorpora después de validar documento, revisión, offsets y extracto contra el snapshot recibido."
  ]);

  const assessments = report.assessments as readonly UpstreamOpenThreadAssessment[];
  for (const [index, assessment] of assessments.entries()) {
    if (!assessment || typeof assessment !== "object" ||
        !validId(assessment.threadId) || !validId(assessment.label) ||
        !["question", "conflict", "goal", "promise", "threat", "commitment",
          "object", "mystery", "other"].includes(assessment.kind) ||
        !Object.prototype.hasOwnProperty.call(MAPPINGS, assessment.status) ||
        assessment.reviewStatus !== "candidate" ||
        typeof assessment.conclusion !== "string" || !assessment.conclusion.trim() ||
        !Array.isArray(assessment.limitations) ||
        assessment.limitations.some((item: unknown) => typeof item !== "string" || !item.trim()) ||
        (assessment.firstChapterOrder !== null &&
          (!Number.isSafeInteger(assessment.firstChapterOrder) || assessment.firstChapterOrder < 0)) ||
        (assessment.lastChapterOrder !== null &&
          (!Number.isSafeInteger(assessment.lastChapterOrder) || assessment.lastChapterOrder < 0)) ||
        !Array.isArray(assessment.interveningChapterOrders) ||
        assessment.interveningChapterOrders.some((order: number) => !Number.isSafeInteger(order) || order < 0)) {
      skippedAssessmentCount += 1;
      continue;
    }
    if (seenThreadIds.has(assessment.threadId)) {
      skippedAssessmentCount += 1;
      continue;
    }
    seenThreadIds.add(assessment.threadId);

    const evidenceGroups = [
      assessment.openingEvidence, assessment.developmentEvidence,
      assessment.partialResolutionEvidence, assessment.resolutionEvidence,
      assessment.contradictionEvidence
    ];
    const evidence: TextEvidence[] = [];
    let invalidEvidence = false;
    for (const group of evidenceGroups) {
      const normalized = normalizeEvidence(group, snapshot);
      if (!normalized) { invalidEvidence = true; break; }
      evidence.push(...normalized);
    }
    const uniqueEvidence = new Map<string, TextEvidence>();
    for (const item of evidence) {
      uniqueEvidence.set(JSON.stringify([item.start, item.end, item.excerpt]), item);
    }
    if (invalidEvidence || uniqueEvidence.size === 0) {
      skippedAssessmentCount += 1;
      continue;
    }

    const mapping = MAPPINGS[assessment.status as UpstreamOpenThreadStatus];
    const explanation = mapping.explanation;
    const evidenceByRole = [
      ["apertura", assessment.openingEvidence],
      ["desarrollo", assessment.developmentEvidence],
      ["resolución parcial", assessment.partialResolutionEvidence],
      ["resolución", assessment.resolutionEvidence],
      ["contradicción", assessment.contradictionEvidence]
    ].filter(([, items]) => (items as readonly unknown[]).length > 0)
      .map(([role, items]) => role + ": " + (items as readonly unknown[]).length)
      .join("; ");
    const impact = [
      explanation,
      "Hilo: " + assessment.label + " (" + assessment.threadId + ").",
      "Tipo: " + assessment.kind + ".",
      "Estado fuente: " + assessment.status + ".",
      "Evidencias por función: " + evidenceByRole + ".",
      "Orden de capítulos aportado por la fuente: " +
        (assessment.firstChapterOrder === null ? "desconocido" : assessment.firstChapterOrder) +
        "–" + (assessment.lastChapterOrder === null ? "desconocido" : assessment.lastChapterOrder) + ".",
      assessment.conclusion
    ].join(" ");

    findings.push(createEditorialFinding(snapshot, {
      id: input.auditId + ":open-thread:" + assessment.threadId,
      status: "candidate",
      domain: mapping.domain,
      category: mapping.category,
      severity: mapping.severity,
      scope: "document",
      reviewState: "unreviewed",
      recurrenceKey: "narrative-open-thread:" + assessment.kind + ":" + assessment.threadId,
      impact,
      recommendation: "Revisar el contexto completo y la intención narrativa antes de aceptar, descartar o marcar este hilo como deliberadamente abierto.",
      evidence: [...uniqueEvidence.values()],
      explanation,
      limitations: [
        "La evaluación de estado procede de la auditoría upstream y no es una conclusión semántica definitiva.",
        "Una resolución puede ser provisional, irónica, falsa o posteriormente revertida.",
        "Un hilo sin resolución aportada no equivale a abandono ni olvido.",
        ...assessment.limitations
      ],
      extractor: {
        name: "narrative-open-thread-finding-adapter",
        version: NARRATIVE_OPEN_THREAD_FINDING_ADAPTER_VERSION
      }
    }));
    for (const limitation of assessment.limitations) limitations.add(limitation);
  }

  const diagnostics = createFindingAdapterDiagnostics(
    skippedAssessmentCount, 0, "evaluaciones de hilos abiertos"
  );
  return Object.freeze({
    status: skippedAssessmentCount > 0 || report.status === "limit-reached" ? "partial" as const : "complete" as const,
    findings: Object.freeze(findings),
    convertedAssessmentCount: findings.length,
    skippedAssessmentCount,
    limitations: Object.freeze([...limitations]),
    warnings: diagnostics.warnings,
    omissions: Object.freeze([
      ...diagnostics.omissions,
      ...(report.status === "limit-reached" ? ["La auditoría upstream alcanzó su límite de hilos; el conjunto de evaluaciones puede estar incompleto."] : [])
    ])
  });
}
