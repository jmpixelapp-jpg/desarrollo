import type { DocumentSnapshot, TextEvidence } from "./contracts.js";

export const NARRATIVE_RETROSPECTIVE_REFRAMING_AUDIT_VERSION = "0.1.0" as const;
export type NarrativeReframingKind = "reframes" | "corrects" | "clarifies" | "contradicts" | "confirms";
export type NarrativeReframingStatus =
  | "linked-revision"
  | "ambiguous-revision"
  | "target-event-not-found"
  | "prior-interpretation-not-found"
  | "target-event-mismatch"
  | "revision-order-invalid"
  | "contradiction-requires-review";
export interface NarrativeInterpretationRevisionInput {
  readonly interpretationId: string;
  readonly targetEventId: string;
  readonly priorInterpretationId: string;
  readonly relationKind: NarrativeReframingKind;
  readonly chronologyOrder: number;
  readonly status: "supported" | "ambiguous";
  readonly evidence: TextEvidence;
}
export interface NarrativeRetrospectiveReframingFinding {
  readonly interpretationId: string;
  readonly targetEventId: string;
  readonly priorInterpretationId: string;
  readonly relationKind: NarrativeReframingKind;
  readonly status: NarrativeReframingStatus;
  readonly chronologyOrder: number;
  readonly priorChronologyOrder?: number;
  readonly evidence: TextEvidence;
  readonly priorEvidence?: TextEvidence;
  readonly targetEventEvidence?: TextEvidence;
  readonly explanation: string;
}
export interface NarrativeRetrospectiveReframingReport {
  readonly version: typeof NARRATIVE_RETROSPECTIVE_REFRAMING_AUDIT_VERSION;
  readonly projectId: string;
  readonly findings: readonly NarrativeRetrospectiveReframingFinding[];
  readonly counts: Readonly<{
    revisions: number;
    linkedRevisions: number;
    reframings: number;
    corrections: number;
    clarifications: number;
    contradictionsForReview: number;
    unresolved: number;
    ambiguous: number;
  }>;
  readonly limitations: readonly string[];
}
function id(value: unknown): value is string {
  return typeof value === "string" && !!value.trim() && value === value.trim() && value.length <= 256;
}
function evidenceMatches(e: TextEvidence, s: DocumentSnapshot): boolean {
  return !!e && e.projectId === s.projectId && e.documentId === s.documentId &&
    e.revision === s.revision && Number.isSafeInteger(e.start) && Number.isSafeInteger(e.end) &&
    e.start >= 0 && e.end > e.start && e.end <= s.text.length &&
    e.excerpt === s.text.slice(e.start, e.end);
}
/**
 * Audits explicitly annotated later interpretations of earlier event anchors.
 * It checks links and declared order, but never infers semantic contradiction.
 */
export function auditNarrativeRetrospectiveReframing(input: {
  readonly projectId: string;
  readonly snapshots: readonly DocumentSnapshot[];
  readonly eventAnchors: readonly { readonly eventId: string; readonly evidence: TextEvidence }[];
  readonly revisions: readonly NarrativeInterpretationRevisionInput[];
}): NarrativeRetrospectiveReframingReport {
  if (!input || !id(input.projectId) || !Array.isArray(input.snapshots) ||
      !Array.isArray(input.eventAnchors) || !Array.isArray(input.revisions) ||
      input.revisions.length > 10000) {
    throw new TypeError("Se requieren proyecto, snapshots, anclajes de acontecimientos y revisiones explícitas.");
  }
  const snapshots = new Map<string, DocumentSnapshot>();
  for (const snapshot of input.snapshots) {
    if (!snapshot || snapshot.projectId !== input.projectId || !id(snapshot.documentId) ||
        snapshots.has(snapshot.documentId) || typeof snapshot.text !== "string" ||
        !Number.isSafeInteger(snapshot.revision) || snapshot.revision < 0) {
      throw new RangeError("Snapshot duplicado, inválido o ajeno al proyecto.");
    }
    snapshots.set(snapshot.documentId, snapshot);
  }
  const anchors = new Map<string, { eventId: string; evidence: TextEvidence }>();
  for (const anchor of input.eventAnchors) {
    if (!anchor || !id(anchor.eventId) || anchors.has(anchor.eventId)) {
      throw new TypeError("Anclaje de acontecimiento inválido o duplicado.");
    }
    const snapshot = snapshots.get(anchor.evidence?.documentId);
    if (!snapshot || !evidenceMatches(anchor.evidence, snapshot)) {
      throw new RangeError("La evidencia del acontecimiento no coincide con un snapshot exacto.");
    }
    anchors.set(anchor.eventId, anchor);
  }
  const revisions = new Map<string, NarrativeInterpretationRevisionInput>();
  for (const revision of input.revisions) {
    if (!revision || !id(revision.interpretationId) || revisions.has(revision.interpretationId) ||
        !id(revision.targetEventId) || !id(revision.priorInterpretationId) ||
        revision.interpretationId === revision.priorInterpretationId ||
        !["reframes", "corrects", "clarifies", "contradicts", "confirms"].includes(revision.relationKind) ||
        !Number.isSafeInteger(revision.chronologyOrder) || revision.chronologyOrder < 0 ||
        !["supported", "ambiguous"].includes(revision.status)) {
      throw new TypeError("Revisión interpretativa inválida o duplicada.");
    }
    const snapshot = snapshots.get(revision.evidence?.documentId);
    if (!snapshot || !evidenceMatches(revision.evidence, snapshot)) {
      throw new RangeError("La evidencia de revisión no coincide con un snapshot exacto.");
    }
    revisions.set(revision.interpretationId, revision);
  }
  const findings: NarrativeRetrospectiveReframingFinding[] = [];
  for (const revision of revisions.values()) {
    const anchor = anchors.get(revision.targetEventId);
    const prior = revisions.get(revision.priorInterpretationId);
    let status: NarrativeReframingStatus = "linked-revision";
    let explanation = "La revisión enlaza con una interpretación anterior del mismo acontecimiento; el vínculo es estructural, no una validación semántica.";
    if (!anchor) {
      status = "target-event-not-found";
      explanation = "El acontecimiento objetivo no está entre los anclajes suministrados; puede faltar en el lote.";
    } else if (!prior) {
      status = "prior-interpretation-not-found";
      explanation = "La interpretación anterior enlazada no está incluida en las revisiones suministradas.";
    } else if (prior.targetEventId !== revision.targetEventId) {
      status = "target-event-mismatch";
      explanation = "La interpretación anterior se refiere a otro acontecimiento.";
    } else if (revision.status === "ambiguous" || prior.status === "ambiguous") {
      status = "ambiguous-revision";
      explanation = "La revisión o su antecedente están anotados como ambiguos.";
    } else if (revision.chronologyOrder <= prior.chronologyOrder) {
      status = "revision-order-invalid";
      explanation = "El orden declarado no sitúa la revisión después de la interpretación anterior.";
    } else if (revision.relationKind === "contradicts") {
      status = "contradiction-requires-review";
      explanation = "La fuente anota una contradicción interpretativa; requiere revisión humana y no prueba por sí sola una contradicción factual.";
    }
    findings.push(Object.freeze({
      interpretationId: revision.interpretationId,
      targetEventId: revision.targetEventId,
      priorInterpretationId: revision.priorInterpretationId,
      relationKind: revision.relationKind,
      status,
      chronologyOrder: revision.chronologyOrder,
      ...(prior ? { priorChronologyOrder: prior.chronologyOrder, priorEvidence: Object.freeze({ ...prior.evidence }) } : {}),
      evidence: Object.freeze({ ...revision.evidence }),
      ...(anchor ? { targetEventEvidence: Object.freeze({ ...anchor.evidence }) } : {}),
      explanation
    }));
  }
  findings.sort((a,b)=>a.chronologyOrder-b.chronologyOrder ||
    a.evidence.documentId.localeCompare(b.evidence.documentId) ||
    a.evidence.start-b.evidence.start || a.interpretationId.localeCompare(b.interpretationId));
  return Object.freeze({
    version: NARRATIVE_RETROSPECTIVE_REFRAMING_AUDIT_VERSION,
    projectId: input.projectId,
    findings: Object.freeze(findings),
    counts: Object.freeze({
      revisions: findings.length,
      linkedRevisions: findings.filter(x=>x.status==="linked-revision").length,
      reframings: findings.filter(x=>x.status==="linked-revision" && x.relationKind==="reframes").length,
      corrections: findings.filter(x=>x.status==="linked-revision" && x.relationKind==="corrects").length,
      clarifications: findings.filter(x=>x.status==="linked-revision" && x.relationKind==="clarifies").length,
      contradictionsForReview: findings.filter(x=>x.status==="contradiction-requires-review").length,
      unresolved: findings.filter(x=>["target-event-not-found","prior-interpretation-not-found","target-event-mismatch","revision-order-invalid"].includes(x.status)).length,
      ambiguous: findings.filter(x=>x.status==="ambiguous-revision").length
    }),
    limitations: Object.freeze([
      "Solo se siguen targetEventId y priorInterpretationId explícitos; no se buscan relaciones por similitud semántica.",
      "La auditoría valida referencias y orden declarado, no decide si dos interpretaciones son realmente incompatibles.",
      "Una revisión posterior no demuestra que el acontecimiento original haya cambiado ni establece causalidad.",
      "La etiqueta contradicts procede de una anotación y siempre requiere revisión humana.",
      "Los órdenes cronológicos son metadatos declarados, no se deducen de la posición de los pasajes.",
      "Los anclajes y revisiones ausentes del lote se informan como no encontrados, no como inexistentes."
    ])
  });
}
