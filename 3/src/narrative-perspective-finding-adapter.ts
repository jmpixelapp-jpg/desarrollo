import type { DocumentSnapshot, EngineFinding } from "./contracts.js";
import {
  createEditorialFinding,
  type EditorialFindingValue
} from "./finding-taxonomy.js";
import {
  NARRATIVE_PERSPECTIVE_AUDIT_VERSION,
  type NarrativePerspectiveAuditReport,
  type NarrativePerspectiveReviewItem
} from "./narrative-perspective-audit.js";

export const NARRATIVE_PERSPECTIVE_FINDING_ADAPTER_VERSION = "0.1.0" as const;

export interface NarrativePerspectiveFindingAdapterInput {
  readonly auditId: string;
  readonly snapshot: DocumentSnapshot;
  readonly report: NarrativePerspectiveAuditReport;
}
export interface NarrativePerspectiveFindingAdapterResult {
  readonly status: "complete" | "partial";
  readonly findings: readonly EngineFinding<EditorialFindingValue>[];
  readonly convertedReviewItemCount: number;
  readonly skippedReviewItemCount: number;
  readonly limitations: readonly string[];
}

function validId(value: unknown): value is string {
  return typeof value === "string" && value.trim().length > 0 && value.length <= 256;
}
function validEvidence(value: unknown, snapshot: DocumentSnapshot): value is NarrativePerspectiveReviewItem["evidence"] {
  if (!value || typeof value !== "object") return false;
  const evidence = value as NarrativePerspectiveReviewItem["evidence"];
  return evidence.projectId === snapshot.projectId &&
    evidence.documentId === snapshot.documentId &&
    evidence.revision === snapshot.revision &&
    Number.isSafeInteger(evidence.start) && Number.isSafeInteger(evidence.end) &&
    evidence.start >= 0 && evidence.end > evidence.start &&
    evidence.end <= snapshot.text.length &&
    evidence.excerpt === snapshot.text.slice(evidence.start, evidence.end);
}

/** Convierte referencias durante una ocultación explícita en hallazgos candidatos. */
export function adaptNarrativePerspectiveReportToEditorialFindings(
  input: NarrativePerspectiveFindingAdapterInput
): NarrativePerspectiveFindingAdapterResult {
  if (!input || typeof input !== "object") throw new TypeError("input es obligatorio.");
  if (!validId(input.auditId) || input.auditId.length > 160) {
    throw new TypeError("auditId debe ser un identificador no vacío de hasta 160 caracteres.");
  }
  if (!input.snapshot || typeof input.snapshot !== "object" ||
      typeof input.snapshot.text !== "string") throw new TypeError("snapshot es obligatorio.");
  if (!input.report || typeof input.report !== "object" ||
      !Array.isArray(input.report.reviewItems) || input.report.reviewItems.length > 10_000) {
    throw new TypeError("report.reviewItems debe ser una lista de hasta 10.000 elementos.");
  }
  if (!Array.isArray(input.report.limitations) || input.report.limitations.length > 1_000 ||
      input.report.limitations.some(item => typeof item !== "string" || !item.trim() || item.length > 2_000)) {
    throw new TypeError("report.limitations debe ser una lista acotada de mensajes.");
  }

  const findings: EngineFinding<EditorialFindingValue>[] = [];
  let skippedReviewItemCount = 0;
  for (const [index, item] of input.report.reviewItems.entries()) {
    if (!item || item.reason !== "referenced-while-explicitly-concealed" ||
        !validId(item.eventId) || !validId(item.concealmentEventId) ||
        !validId(item.perspectiveId) || !validId(item.informationId) ||
        !validId(item.timelineId) ||
        !["reader", "narrator", "character"].includes(item.perspectiveKind) ||
        !validEvidence(item.evidence, input.snapshot) ||
        !validEvidence(item.relatedEvidence, input.snapshot)) {
      skippedReviewItemCount += 1;
      continue;
    }
    const explanation = "La perspectiva hace referencia a información después de una ocultación explícita y antes de una revelación ordenada para esa misma perspectiva; puede ser una alusión intencional, una revelación implícita o una anotación incompleta.";
    findings.push(createEditorialFinding(input.snapshot, {
      id: input.auditId + ":narrative-perspective:" + index,
      status: "candidate",
      domain: "continuity",
      category: "temporal-continuity",
      severity: "info",
      scope: "document",
      reviewState: "unreviewed",
      recurrenceKey: "narrative-perspective:" + item.perspectiveKind + ":" +
        item.perspectiveId + ":" + item.informationId + ":" + item.timelineId,
      impact: [
        explanation,
        "Perspectiva: " + item.perspectiveKind + "/" + item.perspectiveId + ".",
        "Información: " + item.informationId + ".",
        "Línea temporal: " + item.timelineId + ".",
        "Referencia: " + item.eventId + ".",
        "Ocultación: " + item.concealmentEventId + "."
      ].join(" "),
      recommendation: "Revisar el contexto completo y las anotaciones de perspectiva antes de decidir si la referencia revela información, funciona como pista o mantiene deliberadamente el misterio.",
      evidence: [item.evidence, item.relatedEvidence],
      explanation,
      limitations: [
        "La señal depende de eventos explícitos aportados por la fuente y no demuestra un error narrativo.",
        "Una pista, ironía dramática, narrador no fiable o referencia ambigua puede ser intencional.",
        "No se infiere conocimiento a partir de la ausencia de eventos.",
        "La decisión editorial corresponde al usuario."
      ],
      extractor: {
        name: "narrative-perspective-finding-adapter",
        version: NARRATIVE_PERSPECTIVE_FINDING_ADAPTER_VERSION + "+" +
          NARRATIVE_PERSPECTIVE_AUDIT_VERSION
      }
    }));
  }
  return Object.freeze({
    status: skippedReviewItemCount > 0 ? "partial" as const : "complete" as const,
    findings: Object.freeze(findings),
    convertedReviewItemCount: findings.length,
    skippedReviewItemCount,
    limitations: Object.freeze([
      "Los hallazgos permanecen candidate/unreviewed y no se promueven a observaciones confirmadas.",
      "El adaptador no interpreta la intención del autor ni decide si el misterio debe revelarse.",
      ...input.report.limitations
    ])
  });
}
