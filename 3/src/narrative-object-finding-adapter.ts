import type { DocumentSnapshot, EngineFinding } from "./contracts.js";
import { createFindingAdapterDiagnostics, getFindingAdapterCoverageStatus, validateFindingAdapterLimitations } from "./finding-adapter-contract.js";
import { createEditorialFinding, type EditorialFindingValue } from "./finding-taxonomy.js";
import { NARRATIVE_OBJECT_CONTINUITY_VERSION, type NarrativeObjectAuditReport, type NarrativeObjectReviewItem } from "./narrative-object-continuity-audit.js";

export const NARRATIVE_OBJECT_FINDING_ADAPTER_VERSION = "0.1.0" as const;
export const MAX_NARRATIVE_OBJECT_FINDING_SIGNALS = 10_000;

export interface NarrativeObjectFindingAdapterInput {
  readonly auditId: string;
  readonly snapshot: DocumentSnapshot;
  readonly report: NarrativeObjectAuditReport;
}
export interface NarrativeObjectFindingAdapterResult {
  readonly status: "complete" | "partial";
  readonly findings: readonly EngineFinding<EditorialFindingValue>[];
  readonly convertedSignalCount: number;
  readonly skippedSignalCount: number;
  readonly limitations: readonly string[];
  readonly warnings: readonly string[];
  readonly omissions: readonly string[];
}

function requireAuditId(value: unknown): asserts value is string {
  if (typeof value !== "string" || !value.trim() || value.length > 160) {
    throw new TypeError("auditId debe ser un identificador no vacío de hasta 160 caracteres.");
  }
}
function splitsSurrogatePair(text: string, offset: number): boolean {
  if (offset <= 0 || offset >= text.length) return false;
  const before = text.charCodeAt(offset - 1), after = text.charCodeAt(offset);
  return before >= 0xd800 && before <= 0xdbff && after >= 0xdc00 && after <= 0xdfff;
}
function validEvidence(value: unknown, snapshot: DocumentSnapshot): boolean {
  if (!value || typeof value !== "object") return false;
  const e = value as Record<string, unknown>;
  if (e.projectId !== snapshot.projectId || e.documentId !== snapshot.documentId ||
      e.revision !== snapshot.revision || !Number.isSafeInteger(e.start) ||
      !Number.isSafeInteger(e.end) || (e.start as number) < 0 ||
      (e.end as number) <= (e.start as number) || (e.end as number) > snapshot.text.length ||
      typeof e.excerpt !== "string") return false;
  return !splitsSurrogatePair(snapshot.text, e.start as number) &&
    !splitsSurrogatePair(snapshot.text, e.end as number) &&
    snapshot.text.slice(e.start as number, e.end as number) === e.excerpt;
}
function isReviewItem(value: unknown, snapshot: DocumentSnapshot): value is NarrativeObjectReviewItem {
  if (!value || typeof value !== "object") return false;
  const item = value as Partial<NarrativeObjectReviewItem>;
  return typeof item.objectId === "string" && !!item.objectId.trim() &&
    typeof item.timelineId === "string" && !!item.timelineId.trim() &&
    typeof item.eventId === "string" && !!item.eventId.trim() &&
    typeof item.relatedEventId === "string" && !!item.relatedEventId.trim() &&
    item.eventId !== item.relatedEventId &&
    ["object-used-while-lost", "object-used-after-destruction", "object-found-after-destruction"].includes(item.reason ?? "") &&
    validEvidence(item.evidence, snapshot) && validEvidence(item.relatedEvidence, snapshot);
}

/** Convierte señales del auditor de objetos a hallazgos editoriales comunes; no reinterpreta eventos. */
export function adaptNarrativeObjectReportToEditorialFindings(
  input: NarrativeObjectFindingAdapterInput
): NarrativeObjectFindingAdapterResult {
  if (!input || typeof input !== "object") throw new TypeError("input es obligatorio.");
  requireAuditId(input.auditId);
  if (!input.snapshot || typeof input.snapshot !== "object" ||
      typeof input.snapshot.text !== "string") throw new TypeError("snapshot es obligatorio.");
  if (!input.report || typeof input.report !== "object" ||
      !Array.isArray(input.report.reviewItems)) throw new TypeError("report.reviewItems debe ser una lista.");
  if (input.report.reviewItems.length > MAX_NARRATIVE_OBJECT_FINDING_SIGNALS) {
    throw new RangeError("report.reviewItems no puede superar 10.000 señales.");
  }
  const sourceLimitations = validateFindingAdapterLimitations(input.report.limitations);
  const excluded = input.report.excludedAmbiguousEvents + input.report.excludedUnorderedEvents;
  if (!Number.isSafeInteger(excluded) || excluded < 0) throw new RangeError("Los contadores de exclusión del auditor no son válidos.");
  const findings: EngineFinding<EditorialFindingValue>[] = [];
  let skippedSignalCount = 0;
  for (const [index, candidate] of input.report.reviewItems.entries()) {
    if (!isReviewItem(candidate, input.snapshot)) {
      skippedSignalCount += 1;
      continue;
    }
    const reasonText: Record<NarrativeObjectReviewItem["reason"], string> = {
      "object-used-while-lost": "El objeto se utiliza después de una pérdida registrada y antes de una recuperación registrada.",
      "object-used-after-destruction": "El objeto se utiliza después de un evento de destrucción registrado.",
      "object-found-after-destruction": "Se registra la reaparición o recuperación del objeto después de su destrucción."
    };
    const recommendation: Record<NarrativeObjectReviewItem["reason"], string> = {
      "object-used-while-lost": "Revisar si hubo una recuperación, préstamo, copia, sustitución o cambio de identidad del objeto que no esté representado en los eventos.",
      "object-used-after-destruction": "Revisar si la destrucción fue aparente, si hubo reparación, sustitución, copia o si los eventos pertenecen a una línea temporal distinta.",
      "object-found-after-destruction": "Revisar si la destrucción fue aparente o si la reaparición se explica por reparación, copia, sustitución, recuerdo o narración no lineal."
    };
    const explanation = reasonText[candidate.reason];
    findings.push(createEditorialFinding(input.snapshot, {
      id: input.auditId + ":object-continuity:" + index,
      status: "candidate", domain: "continuity", category: "object-continuity",
      severity: "info", scope: "document", reviewState: "unreviewed",
      recurrenceKey: "object-continuity:" + candidate.objectId + ":" + candidate.timelineId + ":" + candidate.relatedEventId + ":" + candidate.eventId,
      impact: explanation + " Objeto: " + candidate.objectId + ". Línea temporal: " + candidate.timelineId + ".",
      recommendation: recommendation[candidate.reason],
      evidence: [candidate.relatedEvidence, candidate.evidence],
      explanation,
      limitations: [
        "La identidad del objeto y los eventos proceden de la auditoría fuente; el adaptador no extrae ni resuelve objetos.",
        "La señal no confirma una contradicción: puede existir una explicación narrativa legítima o una anotación fuente incompleta.",
        "Solo se convierten señales con ambas evidencias exactas del snapshot actual.",
        "El hallazgo permanece candidate/unreviewed y requiere revisión humana; el manuscrito no se modifica."
      ],
      extractor: { name: "narrative-object-finding-adapter",
        version: NARRATIVE_OBJECT_FINDING_ADAPTER_VERSION + "+" + NARRATIVE_OBJECT_CONTINUITY_VERSION }
    }));
  }
  return Object.freeze({
    status: getFindingAdapterCoverageStatus(skippedSignalCount, excluded),
    ...createFindingAdapterDiagnostics(skippedSignalCount, excluded, "señales de continuidad de objetos"),
    findings: Object.freeze(findings), convertedSignalCount: findings.length, skippedSignalCount,
    limitations: Object.freeze([...sourceLimitations,
      "La cobertura es parcial si el auditor excluyó eventos ambiguos o empatados, o si una señal no pudo validarse.",
      "Los hallazgos conservan las dos evidencias que relacionan el evento previo y el posterior."
    ])
  });
}
