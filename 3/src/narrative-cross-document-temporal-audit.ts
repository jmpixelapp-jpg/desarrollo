import type { DocumentSnapshot } from "./contracts.js";
import type { NarrativeWorkContextReport } from "./narrative-work-context.js";

export const NARRATIVE_CROSS_DOCUMENT_TEMPORAL_AUDIT_VERSION = "0.1.0" as const;
export type CrossDocumentTemporalRelation =
  | "before" | "after" | "during" | "contains" | "overlaps" | "starts" | "finishes" | "equals";

export interface CrossDocumentTemporalAnnotation {
  readonly relationId: string;
  readonly fromEventId: string;
  readonly toEventId: string;
  readonly relation: CrossDocumentTemporalRelation;
  readonly status: "candidate" | "ambiguous";
  readonly evidence: Readonly<{
    projectId: string;
    documentId: string;
    revision: number;
    start: number;
    end: number;
    excerpt: string;
  }>;
}
export interface CrossDocumentTemporalAuditReport {
  readonly version: typeof NARRATIVE_CROSS_DOCUMENT_TEMPORAL_AUDIT_VERSION;
  readonly projectId: string;
  readonly relations: readonly Readonly<CrossDocumentTemporalAnnotation & {
    readonly fromDocumentId: string;
    readonly toDocumentId: string;
    readonly normalizedBeforeEdge: boolean;
  }>[];
  readonly cycles: readonly Readonly<{ readonly eventIds: readonly string[]; readonly relationIds: readonly string[] }>[];
  readonly counts: Readonly<{ annotations: number; crossDocumentRelations: number; ambiguous: number; precedenceCycles: number }>;
  readonly limitations: readonly string[];
}

function id(value: unknown, label: string): asserts value is string {
  if (typeof value !== "string" || !value.trim() || value !== value.trim() || value.length > 256) {
    throw new TypeError(label + " debe ser un identificador canónico.");
  }
}
function validateEvidence(e: CrossDocumentTemporalAnnotation["evidence"], snapshot: DocumentSnapshot): void {
  if (!e || e.projectId !== snapshot.projectId || e.documentId !== snapshot.documentId ||
      e.revision !== snapshot.revision || !Number.isSafeInteger(e.start) || !Number.isSafeInteger(e.end) ||
      e.start < 0 || e.end <= e.start || e.end > snapshot.text.length ||
      snapshot.text.slice(e.start, e.end) !== e.excerpt) {
    throw new RangeError("La evidencia temporal no coincide exactamente con el snapshot de su documento y revisión.");
  }
}

/** Devuelve ciclos en el subgrafo de precedencia estricta; no convierte candidatos en hechos. */
function findCycles(edges: readonly { from: string; to: string; relationId: string }[]) {
  const outgoing = new Map<string, typeof edges[number][]>();
  for (const edge of edges) outgoing.set(edge.from, [...(outgoing.get(edge.from) ?? []), edge]);
  const state = new Map<string, 0 | 1 | 2>();
  const stack: string[] = [];
  const edgeStack: string[] = [];
  const found: { eventIds: readonly string[]; relationIds: readonly string[] }[] = [];
  const signatures = new Set<string>();
  const visit = (node: string) => {
    state.set(node, 1); stack.push(node);
    for (const edge of outgoing.get(node) ?? []) {
      const nextState = state.get(edge.to) ?? 0;
      if (nextState === 0) {
        edgeStack.push(edge.relationId); visit(edge.to); edgeStack.pop();
      } else if (nextState === 1) {
        const start = stack.lastIndexOf(edge.to);
        const eventIds = [...stack.slice(start), edge.to];
        const relationIds = [...edgeStack.slice(start), edge.relationId];
        const signature = [...relationIds].sort().join("|");
        if (!signatures.has(signature)) {
          signatures.add(signature);
          found.push(Object.freeze({ eventIds: Object.freeze(eventIds), relationIds: Object.freeze(relationIds) }));
        }
      }
    }
    stack.pop(); state.set(node, 2);
  };
  for (const node of new Set(edges.flatMap(e => [e.from, e.to]))) if (!state.has(node)) visit(node);
  return found;
}

/**
 * Admite enlaces temporales explícitos entre documentos de una misma obra.
 * La anotación permanece candidata/ambigua: ni el orden editorial ni el ID de
 * evento se usan para inventar cronología diegética.
 */
export function buildNarrativeCrossDocumentTemporalAudit(input: {
  readonly work: NarrativeWorkContextReport;
  readonly snapshots: readonly DocumentSnapshot[];
  readonly annotations: readonly CrossDocumentTemporalAnnotation[];
}): CrossDocumentTemporalAuditReport {
  if (!input?.work || input.work.version !== "0.1.0" ||
      !Array.isArray(input.work.documents) || !Array.isArray(input.work.events) ||
      !Array.isArray(input.snapshots) || !Array.isArray(input.annotations)) {
    throw new TypeError("Se requieren contexto de obra, snapshots y anotaciones temporales explícitas.");
  }
  const projectId = input.work.projectId;
  id(projectId, "projectId");
  const snapshots = new Map<string, DocumentSnapshot>();
  for (const snapshot of input.snapshots) {
    if (!snapshot || snapshot.projectId !== projectId) throw new RangeError("Snapshot de otro proyecto.");
    id(snapshot.documentId, "snapshot.documentId");
    if (!Number.isSafeInteger(snapshot.revision) || snapshot.revision < 0 || typeof snapshot.text !== "string") {
      throw new TypeError("Snapshot inválido.");
    }
    if (snapshots.has(snapshot.documentId)) throw new RangeError("Snapshot duplicado; se requiere una revisión única por documento.");
    snapshots.set(snapshot.documentId, snapshot);
  }
  const eventById = new Map(input.work.events.map(event => [event.eventId, event]));
  if (eventById.size !== input.work.events.length) throw new RangeError("El contexto de obra contiene eventId duplicados.");
  const relationIds = new Set<string>();
  const relations: (CrossDocumentTemporalAnnotation & { fromDocumentId: string; toDocumentId: string; normalizedBeforeEdge: boolean })[] = [];
  const precedence: { from: string; to: string; relationId: string }[] = [];
  for (const annotation of input.annotations) {
    if (!annotation || typeof annotation !== "object") throw new TypeError("Anotación temporal inválida.");
    id(annotation.relationId, "relationId"); id(annotation.fromEventId, "fromEventId"); id(annotation.toEventId, "toEventId");
    if (relationIds.has(annotation.relationId)) throw new RangeError("relationId duplicado.");
    relationIds.add(annotation.relationId);
    if (annotation.fromEventId === annotation.toEventId) throw new RangeError("Una relación temporal entre documentos necesita dos eventos distintos.");
    const from = eventById.get(annotation.fromEventId), to = eventById.get(annotation.toEventId);
    if (!from || !to) throw new RangeError("La relación apunta a un evento que no está en el contexto de obra.");
    const fromDocumentId = from.evidence.documentId, toDocumentId = to.evidence.documentId;
    if (fromDocumentId === toDocumentId) throw new RangeError("Este módulo solo admite relaciones entre documentos distintos.");
    const snapshot = snapshots.get(annotation.evidence?.documentId);
    if (!snapshot) throw new RangeError("La evidencia temporal no pertenece a un snapshot inventariado.");
    validateEvidence(annotation.evidence, snapshot);
    if (annotation.status !== "candidate" && annotation.status !== "ambiguous") throw new TypeError("La relación debe permanecer candidate o ambiguous.");
    if (!["before", "after", "during", "contains", "overlaps", "starts", "finishes", "equals"].includes(annotation.relation)) {
      throw new TypeError("Relación temporal no admitida.");
    }
    const normalizedBeforeEdge = annotation.relation === "before" || annotation.relation === "after";
    if (annotation.relation === "before") precedence.push({ from: annotation.fromEventId, to: annotation.toEventId, relationId: annotation.relationId });
    if (annotation.relation === "after") precedence.push({ from: annotation.toEventId, to: annotation.fromEventId, relationId: annotation.relationId });
    relations.push(Object.freeze({ ...annotation, evidence: Object.freeze({ ...annotation.evidence }), fromDocumentId, toDocumentId, normalizedBeforeEdge }));
  }
  relations.sort((a, b) => a.relationId.localeCompare(b.relationId));
  const cycles = findCycles(precedence);
  return Object.freeze({
    version: NARRATIVE_CROSS_DOCUMENT_TEMPORAL_AUDIT_VERSION,
    projectId,
    relations: Object.freeze(relations),
    cycles: Object.freeze(cycles),
    counts: Object.freeze({
      annotations: relations.length,
      crossDocumentRelations: relations.length,
      ambiguous: relations.filter(r => r.status === "ambiguous").length,
      precedenceCycles: cycles.length
    }),
    limitations: Object.freeze([
      "Las relaciones son anotaciones explícitas candidate/ambiguous; no se promueven a cronología confirmada.",
      "La posición editorial de los documentos no se utiliza para inferir el orden de los acontecimientos.",
      "Solo before/after generan aristas de precedencia estricta; relaciones de intervalo como overlaps o during no se reducen a precedencia.",
      "Los ciclos detectados señalan contradicciones entre anotaciones de precedencia y requieren revisión; no se resuelven automáticamente.",
      "La evidencia de cada anotación se valida contra el snapshot exacto, pero la interpretación semántica del pasaje requiere revisión humana.",
      "Este módulo no infiere causalidad, identidad de personajes ni cronología de líneas temporales alternativas."
    ])
  });
}
