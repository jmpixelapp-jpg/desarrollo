import type { DocumentSnapshot, TextEvidence } from "./contracts.js";

export const NARRATIVE_CLAIM_PERSPECTIVE_AUDIT_VERSION = "0.1.0" as const;
export type NarrativeClaimPolarity = "affirmed" | "negated" | "uncertain";
export type NarrativeClaimPerspectiveStatus =
  | "same-context-polarity-conflict"
  | "perspective-variation"
  | "timeline-variation"
  | "source-variation"
  | "ambiguous-claims"
  | "insufficient-context"
  | "event-binding-mismatch"
  | "no-conflict-observed";
export interface NarrativeClaimPerspectiveInput {
  readonly claimId: string;
  /** Identidad editorial explícita de la proposición; nunca se calcula por similitud textual. */
  readonly propositionId: string;
  readonly eventId: string;
  readonly perspectiveId?: string;
  readonly timelineId?: string;
  readonly sourceId?: string;
  readonly chronologyOrder?: number;
  readonly polarity: NarrativeClaimPolarity;
  readonly status: "supported" | "ambiguous";
  readonly evidence: TextEvidence;
}
export interface NarrativeClaimPerspectiveGroup {
  readonly propositionId: string;
  readonly eventIds: readonly string[];
  readonly claimIds: readonly string[];
  readonly status: NarrativeClaimPerspectiveStatus;
  readonly signals: readonly string[];
  readonly perspectives: readonly string[];
  readonly timelines: readonly string[];
  readonly sources: readonly string[];
  readonly evidence: readonly TextEvidence[];
  readonly explanation: string;
}
export interface NarrativeClaimPerspectiveAuditReport {
  readonly version: typeof NARRATIVE_CLAIM_PERSPECTIVE_AUDIT_VERSION;
  readonly projectId: string;
  readonly groups: readonly NarrativeClaimPerspectiveGroup[];
  readonly counts: Readonly<{
    propositions: number;
    claims: number;
    sameContextConflicts: number;
    perspectiveVariations: number;
    timelineVariations: number;
    sourceVariations: number;
    ambiguousGroups: number;
    unresolvedGroups: number;
  }>;
  readonly limitations: readonly string[];
}
function validId(value: unknown): value is string {
  return typeof value === "string" && !!value.trim() && value === value.trim() && value.length <= 256;
}
function validEvidence(e: TextEvidence, s: DocumentSnapshot): boolean {
  return !!e && e.projectId === s.projectId && e.documentId === s.documentId &&
    e.revision === s.revision && Number.isSafeInteger(e.start) && Number.isSafeInteger(e.end) &&
    e.start >= 0 && e.end > e.start && e.end <= s.text.length &&
    e.excerpt === s.text.slice(e.start, e.end);
}
/**
 * Compares explicitly co-referenced claims while preserving perspective, timeline and source.
 * A conflict is emitted only for opposite supported polarities in the same declared context.
 */
export function auditNarrativeClaimsByPerspective(input: {
  readonly projectId: string;
  readonly snapshots: readonly DocumentSnapshot[];
  readonly eventAnchors: readonly { readonly eventId: string; readonly evidence: TextEvidence }[];
  readonly claims: readonly NarrativeClaimPerspectiveInput[];
}): NarrativeClaimPerspectiveAuditReport {
  if (!input || !validId(input.projectId) || !Array.isArray(input.snapshots) || !Array.isArray(input.eventAnchors) ||
      !Array.isArray(input.claims) || input.claims.length > 20000) {
    throw new TypeError("Se requieren proyecto, snapshots y afirmaciones anotadas.");
  }
  const snapshots = new Map<string, DocumentSnapshot>();
  for (const snapshot of input.snapshots) {
    if (!snapshot || snapshot.projectId !== input.projectId || !validId(snapshot.documentId) ||
        snapshots.has(snapshot.documentId) || typeof snapshot.text !== "string" ||
        !Number.isSafeInteger(snapshot.revision) || snapshot.revision < 0) {
      throw new RangeError("Snapshot duplicado, inválido o ajeno al proyecto.");
    }
    snapshots.set(snapshot.documentId, snapshot);
  }
  const eventIds = new Set<string>();
  for (const anchor of input.eventAnchors) {
    if (!anchor || !validId(anchor.eventId) || eventIds.has(anchor.eventId)) {
      throw new TypeError("Anclaje de acontecimiento inválido o duplicado.");
    }
    const snapshot = snapshots.get(anchor.evidence?.documentId);
    if (!snapshot || !validEvidence(anchor.evidence, snapshot)) {
      throw new RangeError("La evidencia del acontecimiento no coincide con el snapshot exacto.");
    }
    eventIds.add(anchor.eventId);
  }
  const claimIds = new Set<string>();
  const groups = new Map<string, NarrativeClaimPerspectiveInput[]>();
  for (const claim of input.claims) {
    if (!claim || !validId(claim.claimId) || claimIds.has(claim.claimId) ||
        !validId(claim.propositionId) || !validId(claim.eventId) || !eventIds.has(claim.eventId) ||
        (claim.perspectiveId !== undefined && !validId(claim.perspectiveId)) ||
        (claim.timelineId !== undefined && !validId(claim.timelineId)) ||
        (claim.sourceId !== undefined && !validId(claim.sourceId)) ||
        (claim.chronologyOrder !== undefined && (!Number.isSafeInteger(claim.chronologyOrder) || claim.chronologyOrder < 0)) ||
        !["affirmed", "negated", "uncertain"].includes(claim.polarity) ||
        !["supported", "ambiguous"].includes(claim.status)) {
      throw new TypeError("Afirmación inválida, acontecimiento no anclado o claimId duplicado.");
    }
    const snapshot = snapshots.get(claim.evidence?.documentId);
    if (!snapshot || !validEvidence(claim.evidence, snapshot)) {
      throw new RangeError("La evidencia de la afirmación no coincide con el snapshot exacto.");
    }
    claimIds.add(claim.claimId);
    const bucket = groups.get(claim.propositionId) ?? [];
    bucket.push(claim);
    groups.set(claim.propositionId, bucket);
  }
  const findings: NarrativeClaimPerspectiveGroup[] = [];
  for (const [propositionId, items] of groups) {
    const eventIds = [...new Set(items.map(x=>x.eventId))].sort();
    const perspectives = [...new Set(items.flatMap(x=>x.perspectiveId ? [x.perspectiveId] : []))].sort();
    const timelines = [...new Set(items.flatMap(x=>x.timelineId ? [x.timelineId] : []))].sort();
    const sources = [...new Set(items.flatMap(x=>x.sourceId ? [x.sourceId] : []))].sort();
    const signals: string[] = [];
    let status: NarrativeClaimPerspectiveStatus = "no-conflict-observed";
    let explanation = "No se observa una oposición explícita de polaridad dentro del contexto declarado; esto no valida la verdad de las afirmaciones.";
    if (eventIds.length > 1) {
      status = "event-binding-mismatch";
      signals.push("proposition-linked-to-multiple-events");
      explanation = "La misma identidad de proposición apunta a varios acontecimientos; se requiere revisar el enlace editorial antes de comparar.";
    } else if (items.some(x=>x.status === "ambiguous")) {
      status = "ambiguous-claims";
      signals.push("ambiguous-source-annotations");
      explanation = "Al menos una afirmación está marcada como ambigua; no se confirma ni descarta una contradicción.";
    } else if (items.some(x=>x.polarity === "uncertain")) {
      status = "insufficient-context";
      signals.push("uncertain-polarity");
      explanation = "Una o más afirmaciones expresan incertidumbre; no se convierten en afirmaciones positivas o negativas.";
    } else if (items.length > 1 && items.some(x=>!x.perspectiveId || !x.timelineId)) {
      status = "insufficient-context";
      signals.push("missing-perspective-or-timeline");
      explanation = "Falta perspectiva o línea temporal declarada en alguna afirmación; no es seguro atribuir la diferencia a contradicción.";
    } else {
      const contexts = new Map<string, NarrativeClaimPerspectiveInput[]>();
      for (const item of items) {
        const key = JSON.stringify([item.perspectiveId, item.timelineId]);
        const bucket = contexts.get(key) ?? [];
        bucket.push(item);
        contexts.set(key, bucket);
      }
      const sameContextConflict = [...contexts.values()].some(bucket =>
        bucket.some(a=>a.polarity==="affirmed") && bucket.some(a=>a.polarity==="negated")
      );
      if (sameContextConflict) {
        status = "same-context-polarity-conflict";
        signals.push("opposite-polarities-in-same-perspective-and-timeline");
        explanation = "Hay afirmaciones positivas y negativas para la misma proposición, acontecimiento, perspectiva y línea temporal declaradas; es un conflicto de anotaciones que requiere revisión humana.";
      } else if (perspectives.length > 1) {
        status = "perspective-variation";
        signals.push("different-declared-perspectives");
        explanation = "Las afirmaciones proceden de perspectivas declaradas distintas; la diferencia no se considera contradicción factual por sí sola.";
      } else if (timelines.length > 1) {
        status = "timeline-variation";
        signals.push("different-declared-timelines");
        explanation = "Las afirmaciones pertenecen a líneas temporales declaradas distintas; pueden describir estados diferentes del acontecimiento.";
      } else if (sources.length > 1) {
        status = "source-variation";
        signals.push("different-declared-sources");
        explanation = "Las afirmaciones se atribuyen a fuentes distintas; la variación requiere evaluación de fiabilidad y contexto.";
      }
    }
    if (items.length === 1) signals.push("single-claim-no-comparison");
    findings.push(Object.freeze({
      propositionId, eventIds: Object.freeze(eventIds),
      claimIds: Object.freeze(items.map(x=>x.claimId).sort()),
      status, signals: Object.freeze(signals),
      perspectives: Object.freeze(perspectives), timelines: Object.freeze(timelines),
      sources: Object.freeze(sources),
      evidence: Object.freeze(items.map(x=>Object.freeze({...x.evidence}))),
      explanation
    }));
  }
  findings.sort((a,b)=>a.propositionId.localeCompare(b.propositionId));
  return Object.freeze({
    version: NARRATIVE_CLAIM_PERSPECTIVE_AUDIT_VERSION,
    projectId: input.projectId,
    groups: Object.freeze(findings),
    counts: Object.freeze({
      propositions: findings.length,
      claims: input.claims.length,
      sameContextConflicts: findings.filter(x=>x.status==="same-context-polarity-conflict").length,
      perspectiveVariations: findings.filter(x=>x.status==="perspective-variation").length,
      timelineVariations: findings.filter(x=>x.status==="timeline-variation").length,
      sourceVariations: findings.filter(x=>x.status==="source-variation").length,
      ambiguousGroups: findings.filter(x=>x.status==="ambiguous-claims").length,
      unresolvedGroups: findings.filter(x=>["insufficient-context","event-binding-mismatch"].includes(x.status)).length
    }),
    limitations: Object.freeze([
      "propositionId y eventId son enlaces explícitos de anotación; no se deducen por similitud lingüística.",
      "Solo se señala conflicto cuando polaridades opuestas aparecen en la misma perspectiva y línea temporal declaradas.",
      "Un conflicto de anotaciones no prueba que el texto contenga una contradicción factual ni identifica quién miente.",
      "Las diferencias de perspectiva, tiempo o fuente se conservan como contexto y requieren interpretación humana.",
      "La cronología no se infiere de la posición de los pasajes; chronologyOrder se conserva como metadato opcional.",
      "La auditoría no determina verdad, intención, fiabilidad de narrador ni conocimiento efectivo de personajes."
    ])
  });
}
