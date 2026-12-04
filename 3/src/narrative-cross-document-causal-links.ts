import type { DocumentSnapshot, TextEvidence } from "./contracts.js";
import type { NarrativeWorkContextReport } from "./narrative-work-context.js";

export const NARRATIVE_CROSS_DOCUMENT_CAUSAL_LINKS_VERSION = "0.1.0" as const;

export interface NarrativeCrossDocumentCausalLinkInput {
  readonly linkId: string;
  readonly causeEventId: string;
  readonly effectEventId: string;
  readonly relation: string;
  readonly status: "supported" | "ambiguous";
  readonly annotationOrigin: "human-authored" | "synthetic-test";
  readonly causeEventEvidence: TextEvidence;
  readonly effectEventEvidence: TextEvidence;
  readonly relationEvidence: TextEvidence;
}

export interface NarrativeCrossDocumentCausalLinksReport {
  readonly version: typeof NARRATIVE_CROSS_DOCUMENT_CAUSAL_LINKS_VERSION;
  readonly projectId: string;
  readonly links: readonly NarrativeCrossDocumentCausalLinkInput[];
  readonly counts: Readonly<{
    links: number;
    supported: number;
    ambiguous: number;
    correlations: number;
    distinctDocumentTransitions: number;
  }>;
  readonly limitations: readonly string[];
}

function validId(value: unknown, label: string): asserts value is string {
  if (typeof value !== "string" || !value.trim() || value !== value.trim() || value.length > 256) {
    throw new TypeError(label + " debe ser un identificador canónico.");
  }
}

function sameEvidence(a: TextEvidence, b: TextEvidence): boolean {
  return a.projectId === b.projectId && a.documentId === b.documentId &&
    a.revision === b.revision && a.start === b.start && a.end === b.end &&
    a.excerpt === b.excerpt;
}

function validateEvidence(evidence: TextEvidence, snapshot: DocumentSnapshot, label: string): void {
  if (!evidence || evidence.projectId !== snapshot.projectId ||
      evidence.documentId !== snapshot.documentId || evidence.revision !== snapshot.revision ||
      !Number.isSafeInteger(evidence.start) || !Number.isSafeInteger(evidence.end) ||
      evidence.start < 0 || evidence.end <= evidence.start ||
      evidence.end > snapshot.text.length ||
      snapshot.text.slice(evidence.start, evidence.end) !== evidence.excerpt) {
    throw new RangeError(label + " no coincide exactamente con el snapshot inventariado.");
  }
}

/**
 * Validates explicitly supplied cross-document causal annotations.
 * It never infers links from chapter order, shared characters, or co-occurrence.
 */
export function buildNarrativeCrossDocumentCausalLinks(input: {
  readonly projectId: string;
  readonly snapshots: readonly DocumentSnapshot[];
  readonly events: NarrativeWorkContextReport["events"];
  readonly links?: readonly NarrativeCrossDocumentCausalLinkInput[];
}): NarrativeCrossDocumentCausalLinksReport {
  if (!input || !Array.isArray(input.snapshots) || !Array.isArray(input.events) ||
      !Array.isArray(input.links ?? [])) {
    throw new TypeError("Se requieren snapshots, eventos y una lista de vínculos causales.");
  }
  validId(input.projectId, "projectId");
  const snapshots = new Map<string, DocumentSnapshot>();
  for (const snapshot of input.snapshots) {
    if (!snapshot || snapshot.projectId !== input.projectId) {
      throw new RangeError("Los snapshots deben pertenecer al proyecto solicitado.");
    }
    validId(snapshot.documentId, "documentId");
    if (snapshots.has(snapshot.documentId)) throw new RangeError("documentId duplicado.");
    snapshots.set(snapshot.documentId, snapshot);
  }
  const events = new Map(input.events.map(event => [event.eventId, event]));
  if (events.size !== input.events.length) throw new RangeError("eventId duplicado en el contexto de obra.");
  const ids = new Set<string>();
  const links = (input.links ?? []).map((link, index) => {
    if (!link || (link.status !== "supported" && link.status !== "ambiguous") ||
        (link.annotationOrigin !== "human-authored" && link.annotationOrigin !== "synthetic-test") ||
        typeof link.relation !== "string" || !link.relation.trim() || link.relation !== link.relation.trim()) {
      throw new TypeError("Vínculo causal entre documentos inválido en índice " + index + ".");
    }
    validId(link.linkId, "linkId");
    validId(link.causeEventId, "causeEventId");
    validId(link.effectEventId, "effectEventId");
    if (ids.has(link.linkId)) throw new RangeError("linkId causal entre documentos duplicado.");
    ids.add(link.linkId);
    const cause = events.get(link.causeEventId);
    const effect = events.get(link.effectEventId);
    if (!cause || !effect) throw new RangeError("Los extremos causales deben existir en el contexto de obra.");
    if (cause.evidence.documentId === effect.evidence.documentId) {
      throw new RangeError("Este contrato solo admite vínculos entre documentos diferentes.");
    }
    const causeSnapshot = snapshots.get(cause.evidence.documentId);
    const effectSnapshot = snapshots.get(effect.evidence.documentId);
    if (!causeSnapshot || !effectSnapshot) throw new RangeError("El evento causal referencia un documento no inventariado.");
    validateEvidence(link.causeEventEvidence, causeSnapshot, "Evidencia del evento causa");
    validateEvidence(link.effectEventEvidence, effectSnapshot, "Evidencia del evento efecto");
    if (!sameEvidence(link.causeEventEvidence, cause.evidence) ||
        !sameEvidence(link.effectEventEvidence, effect.evidence)) {
      throw new RangeError("Las evidencias de los extremos deben coincidir exactamente con sus eventos.");
    }
    const relationSnapshot = snapshots.get(link.relationEvidence.documentId);
    if (!relationSnapshot || (relationSnapshot.documentId !== causeSnapshot.documentId &&
        relationSnapshot.documentId !== effectSnapshot.documentId)) {
      throw new RangeError("La evidencia de relación debe proceder de uno de los dos documentos extremos.");
    }
    validateEvidence(link.relationEvidence, relationSnapshot, "Evidencia de la relación");
    return Object.freeze({
      ...link,
      causeEventEvidence: Object.freeze({ ...link.causeEventEvidence }),
      effectEventEvidence: Object.freeze({ ...link.effectEventEvidence }),
      relationEvidence: Object.freeze({ ...link.relationEvidence })
    });
  }).sort((a, b) => a.linkId.localeCompare(b.linkId));
  const transitions = new Set(links.map(link =>
    link.causeEventEvidence.documentId + "\u0000" + link.effectEventEvidence.documentId
  ));
  return Object.freeze({
    version: NARRATIVE_CROSS_DOCUMENT_CAUSAL_LINKS_VERSION,
    projectId: input.projectId,
    links: Object.freeze(links),
    counts: Object.freeze({
      links: links.length,
      supported: links.filter(link => link.status === "supported").length,
      ambiguous: links.filter(link => link.status === "ambiguous").length,
      correlations: links.filter(link => link.relation === "correlates-with").length,
      distinctDocumentTransitions: transitions.size
    }),
    limitations: Object.freeze([
      "Los vínculos entre documentos proceden exclusivamente de anotaciones explícitas; no se deducen del orden de capítulos, la recurrencia de personajes ni la coaparición.",
      "Cada vínculo conserva evidencia exacta del acontecimiento causa, del acontecimiento efecto y del pasaje que justifica la relación.",
      "El estado supported describe el estado de la anotación de entrada y no sustituye la revisión independiente.",
      "correlates-with se conserva como correlación y no se contabiliza como causalidad.",
      "Las relaciones ambiguas permanecen visibles y no se promueven a causalidad confirmada.",
      "Los vínculos de este informe no alteran ni reescriben los informes causales locales de cada documento."
    ])
  });
}
