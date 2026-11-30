import type { DocumentSnapshot, EngineFinding } from "./contracts.js";
import { createFindingAdapterDiagnostics, getFindingAdapterCoverageStatus, validateFindingAdapterLimitations } from "./finding-adapter-contract.js";
import {
  createEditorialFinding,
  type EditorialFindingValue
} from "./finding-taxonomy.js";
import {
  NARRATIVE_TIMELINE_VERSION,
  type NarrativeOrderInversion,
  type NarrativeTimelineReport
} from "./narrative-timeline.js";

export const NARRATIVE_TIMELINE_FINDING_ADAPTER_VERSION = "0.2.0" as const;
export const MAX_NARRATIVE_TIMELINE_FINDING_SIGNALS = 10_000;

export interface NarrativeTimelineFindingAdapterInput {
  readonly auditId: string;
  readonly snapshot: DocumentSnapshot;
  readonly report: NarrativeTimelineReport;
}
export interface NarrativeTimelineFindingAdapterResult {
  readonly status: "complete" | "partial";
  readonly findings: readonly EngineFinding<EditorialFindingValue>[];
  readonly convertedInversionCount: number;
  readonly skippedInversionCount: number;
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
  const before = text.charCodeAt(offset - 1);
  const after = text.charCodeAt(offset);
  return before >= 0xd800 && before <= 0xdbff && after >= 0xdc00 && after <= 0xdfff;
}

function isValidEvidenceForSnapshot(value: unknown, snapshot: DocumentSnapshot): value is NarrativeOrderInversion["earlierInNarrative"]["evidence"] {
  if (!value || typeof value !== "object") return false;
  const evidence = value as Partial<NarrativeOrderInversion["earlierInNarrative"]["evidence"]>;
  if ((evidence.projectId !== undefined && evidence.projectId !== snapshot.projectId) ||
      (evidence.documentId !== undefined && evidence.documentId !== snapshot.documentId) ||
      (evidence.revision !== undefined && evidence.revision !== snapshot.revision)) {
    throw new RangeError("La evidencia de la inversión pertenece a otro proyecto, documento o revisión; no se puede mezclar con este snapshot.");
  }
  if (evidence.projectId !== snapshot.projectId ||
      evidence.documentId !== snapshot.documentId ||
      evidence.revision !== snapshot.revision ||
      !Number.isSafeInteger(evidence.start) ||
      !Number.isSafeInteger(evidence.end) ||
      (evidence.start ?? -1) < 0 ||
      (evidence.end ?? 0) <= (evidence.start ?? 0) ||
      (evidence.end ?? Number.MAX_SAFE_INTEGER) > snapshot.text.length ||
      typeof evidence.excerpt !== "string") return false;
  return !splitsSurrogatePair(snapshot.text, evidence.start!) &&
    !splitsSurrogatePair(snapshot.text, evidence.end!) &&
    snapshot.text.slice(evidence.start!, evidence.end!) === evidence.excerpt;
}

function isValidEvidencePair(value: unknown, snapshot: DocumentSnapshot): value is NarrativeOrderInversion {
  if (!value || typeof value !== "object") return false;
  const inversion = value as Partial<NarrativeOrderInversion>;
  const earlier = inversion.earlierInNarrative;
  const later = inversion.laterInNarrative;
  if (!earlier || !later) return false;
  return typeof inversion.timelineId === "string" && Boolean(inversion.timelineId.trim()) &&
    inversion.timelineId.length <= 256 && inversion.interpretation === "nonlinear-order-or-source-review" &&
    typeof earlier.assertionId === "string" && Boolean(earlier.assertionId.trim()) && earlier.assertionId.length <= 256 &&
    typeof later.assertionId === "string" && Boolean(later.assertionId.trim()) && later.assertionId.length <= 256 &&
    earlier.assertionId !== later.assertionId &&
    Number.isSafeInteger(earlier.chronologyOrder) && earlier.chronologyOrder >= 0 &&
    Number.isSafeInteger(later.chronologyOrder) && later.chronologyOrder >= 0 &&
    earlier.chronologyOrder > later.chronologyOrder &&
    isValidEvidenceForSnapshot(earlier.evidence, snapshot) &&
    isValidEvidenceForSnapshot(later.evidence, snapshot);
}

/**
 * Convierte inversiones de orden ya anotadas en candidatos editoriales.
 * Una inversión puede ser flashback, anticipación o montaje; no se etiqueta
 * como contradicción ni como defecto de continuidad automáticamente.
 */
export function adaptNarrativeTimelineReportToEditorialFindings(
  input: NarrativeTimelineFindingAdapterInput
): NarrativeTimelineFindingAdapterResult {
  if (!input || typeof input !== "object") throw new TypeError("input es obligatorio.");
  requireAuditId(input.auditId);
  if (!input.snapshot || typeof input.snapshot !== "object") {
    throw new TypeError("snapshot es obligatorio.");
  }
  if (!input.report || typeof input.report !== "object" ||
      !Array.isArray(input.report.orderInversions)) {
    throw new TypeError("report.orderInversions debe ser una lista.");
  }
  if (input.report.orderInversions.length > MAX_NARRATIVE_TIMELINE_FINDING_SIGNALS) {
    throw new RangeError("report.orderInversions no puede superar 10.000 señales.");
  }

  const sourceLimitations = validateFindingAdapterLimitations(input.report.limitations);
  const sourceExcludedCount = input.report.excludedAmbiguousEvents ?? 0;
  const findings: EngineFinding<EditorialFindingValue>[] = [];
  let skippedInversionCount = 0;
  for (const [index, candidate] of input.report.orderInversions.entries()) {
    if (!isValidEvidencePair(candidate, input.snapshot)) {
      skippedInversionCount += 1;
      continue;
    }
    const inversion = candidate;
    const earlier = inversion.earlierInNarrative;
    const later = inversion.laterInNarrative;
    const evidence = [earlier.evidence, later.evidence];
    const explanation =
      "El orden de aparición de dos acontecimientos no coincide con el orden temporal anotado dentro de la misma línea temporal.";
    const impact = [
      explanation,
      "Línea temporal: " + inversion.timelineId + ".",
      "Afirmaciones: " + earlier.assertionId + " (orden " + earlier.chronologyOrder +
        ") aparece antes que " + later.assertionId + " (orden " + later.chronologyOrder + ")."
    ].join(" ");
    findings.push(createEditorialFinding(input.snapshot, {
      id: input.auditId + ":timeline-order:" + index,
      status: "candidate",
      domain: "continuity",
      category: "temporal-continuity",
      severity: "info",
      scope: "document",
      reviewState: "unreviewed",
      recurrenceKey: "narrative-timeline:" + inversion.timelineId + ":" +
        earlier.assertionId + ":" + later.assertionId,
      impact,
      recommendation: "Revisar si la secuencia corresponde a flashback, anticipación, recuerdo, montaje, revelación o a una anotación temporal que deba corregirse.",
      evidence,
      explanation,
      limitations: [
        "El orden temporal y la identidad de la línea temporal proceden de anotaciones previas; este adaptador no deduce fechas ni cronología.",
        "Una inversión puede ser una estructura narrativa no lineal deliberada y no constituye por sí misma una contradicción.",
        "Solo se comparan acontecimientos de la misma línea temporal; las líneas independientes no se mezclan.",
        "Los empates temporales no producen señales y no se ordenan artificialmente.",
        "La auditoría excluye acontecimientos ambiguos; una omisión upstream puede cambiar la lectura de la secuencia.",
        "El hallazgo permanece candidate/unreviewed y requiere revisión humana; el manuscrito no se modifica."
      ],
      extractor: {
        name: "narrative-timeline-finding-adapter",
        version: NARRATIVE_TIMELINE_FINDING_ADAPTER_VERSION + "+" + NARRATIVE_TIMELINE_VERSION
      }
    }));
  }

  return Object.freeze({
    status: getFindingAdapterCoverageStatus(skippedInversionCount, sourceExcludedCount),
    ...createFindingAdapterDiagnostics(skippedInversionCount, sourceExcludedCount, "inversiones temporales"), findings: Object.freeze(findings),
    convertedInversionCount: findings.length,
    skippedInversionCount,
    limitations: Object.freeze([...sourceLimitations,
      "Solo se convierten inversiones con dos afirmaciones distintas, orden temporal verificable y evidencias localizadas.",
      "La señal describe una diferencia entre orden textual y orden temporal anotado; no afirma que exista un error.",
      "Todos los resultados permanecen candidate/unreviewed y no modifican el manuscrito."
    ])
  });
}
