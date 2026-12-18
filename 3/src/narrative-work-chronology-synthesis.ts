import type { NarrativeWorkContextReport } from "./narrative-work-context.js";
import type { CrossDocumentTemporalAuditReport } from "./narrative-cross-document-temporal-audit.js";

function compareOrdinal(left: string, right: string): number { return left < right ? -1 : left > right ? 1 : 0; }

export const NARRATIVE_WORK_CHRONOLOGY_SYNTHESIS_VERSION = "0.1.0" as const;
export interface NarrativeWorkChronologyEdge {
  readonly relationId: string;
  readonly fromEventId: string;
  readonly toEventId: string;
  readonly fromDocumentId: string;
  readonly toDocumentId: string;
  readonly relation: string;
  readonly status: "candidate" | "ambiguous";
  readonly scope: "within-document" | "cross-document";
  readonly evidence: Readonly<{ projectId: string; documentId: string; revision: number; start: number; end: number; excerpt: string }>;
}
export interface NarrativeWorkChronologySynthesisReport {
  readonly version: typeof NARRATIVE_WORK_CHRONOLOGY_SYNTHESIS_VERSION;
  readonly projectId: string;
  readonly edges: readonly NarrativeWorkChronologyEdge[];
  readonly precedenceCycles: readonly Readonly<{ eventIds: readonly string[]; relationIds: readonly string[] }>[];
  readonly eventIndex: readonly Readonly<{ eventId: string; documentId: string; incomingRelationIds: readonly string[]; outgoingRelationIds: readonly string[] }>[];
  readonly counts: Readonly<{ events: number; withinDocumentEdges: number; crossDocumentEdges: number; ambiguousEdges: number; precedenceCycles: number; eventsInCycles: number }>;
  readonly limitations: readonly string[];
}
function findCycles(edges: readonly { from: string; to: string; id: string }[]) {
  const outgoing = new Map<string, typeof edges[number][]>();
  for (const edge of edges) outgoing.set(edge.from, [...(outgoing.get(edge.from) ?? []), edge]);
  const state = new Map<string, 0 | 1 | 2>(); const nodes: string[] = []; const pathEdges: string[] = [];
  const cycles: { eventIds: readonly string[]; relationIds: readonly string[] }[] = []; const seen = new Set<string>();
  const visit = (node: string) => {
    state.set(node, 1); nodes.push(node);
    for (const edge of outgoing.get(node) ?? []) {
      const next = state.get(edge.to) ?? 0;
      if (next === 0) { pathEdges.push(edge.id); visit(edge.to); pathEdges.pop(); }
      else if (next === 1) {
        const start = nodes.lastIndexOf(edge.to); const ids = [...pathEdges.slice(start), edge.id]; const signature = [...ids].sort().join("|");
        if (!seen.has(signature)) { seen.add(signature); cycles.push(Object.freeze({ eventIds: Object.freeze([...nodes.slice(start), edge.to]), relationIds: Object.freeze(ids) })); }
      }
    }
    nodes.pop(); state.set(node, 2);
  };
  for (const node of new Set(edges.flatMap(edge => [edge.from, edge.to]))) if (!state.has(node)) visit(node);
  return cycles;
}
/** Consolida relaciones temporales internas y entre capítulos sin inferir una cronología total. */
export function buildNarrativeWorkChronologySynthesis(input: {
  readonly work: NarrativeWorkContextReport;
  readonly crossDocument: CrossDocumentTemporalAuditReport;
}): NarrativeWorkChronologySynthesisReport {
  const work = input?.work, cross = input?.crossDocument;
  if (!work || work.version !== "0.1.0" || !Array.isArray(work.documents) || !Array.isArray(work.events) || !Array.isArray(work.temporalEdges) ||
      !cross || cross.version !== "0.1.0" || !Array.isArray(cross.relations) || cross.projectId !== work.projectId) {
    throw new TypeError("Se requieren contexto de obra y auditoría temporal del mismo proyecto.");
  }
  const documents = new Map(work.documents.map(document => [document.documentId, document]));
  const events = new Map(work.events.map(event => [event.eventId, event]));
  if (documents.size !== work.documents.length || events.size !== work.events.length) throw new RangeError("El contexto de obra contiene IDs documentales o de evento duplicados.");
  const edges: NarrativeWorkChronologyEdge[] = []; const relationIds = new Set<string>();
  const add = (edge: NarrativeWorkChronologyEdge) => {
    if (typeof edge.relationId !== "string" || !edge.relationId.trim() || edge.relationId !== edge.relationId.trim()) throw new TypeError("relationId debe ser un identificador canónico no vacío.");
    if (relationIds.has(edge.relationId)) throw new RangeError("relationId duplicado al consolidar cronología.");
    if (typeof edge.fromEventId !== "string" || !edge.fromEventId.trim() || typeof edge.toEventId !== "string" || !edge.toEventId.trim()) throw new TypeError("Los extremos de una relación temporal requieren IDs de evento no vacíos.");
    if (!events.has(edge.fromEventId) || !events.has(edge.toEventId)) throw new RangeError("La cronología referencia un evento ausente del contexto de obra.");
    if (!documents.has(edge.fromDocumentId) || !documents.has(edge.toDocumentId)) throw new RangeError("La cronología referencia un documento ausente.");
    if (events.get(edge.fromEventId)!.evidence.documentId !== edge.fromDocumentId || events.get(edge.toEventId)!.evidence.documentId !== edge.toDocumentId) throw new RangeError("Los extremos de la relación no coinciden con sus documentos.");
    if (!(["before", "after", "during", "contains", "overlaps", "starts", "finishes", "equals"] as const).includes(edge.relation as never) ||
        (edge.status !== "candidate" && edge.status !== "ambiguous") ||
        (edge.scope !== "within-document" && edge.scope !== "cross-document")) throw new TypeError("La relación temporal, su estado o su ámbito no pertenece al contrato admitido.");
    const evidence = edge.evidence;
    const evidenceDocument = evidence && documents.get(evidence.documentId);
    if (!evidence || evidence.projectId !== work.projectId || !evidenceDocument || evidenceDocument.revision !== evidence.revision ||
        !Number.isSafeInteger(evidence.revision) || evidence.revision < 0 ||
        !Number.isSafeInteger(evidence.start) || !Number.isSafeInteger(evidence.end) || evidence.start < 0 ||
        evidence.end <= evidence.start || typeof evidence.excerpt !== "string" || evidence.excerpt.length !== evidence.end - evidence.start) {
      throw new RangeError("La evidencia no coincide con el inventario vigente ni conserva un intervalo documental válido.");
    }
    relationIds.add(edge.relationId);
    edges.push(Object.freeze(edge));
  };
  for (const edge of work.temporalEdges) {
    const from = events.get(edge.fromEventId), to = events.get(edge.toEventId);
    if (!from || !to) throw new RangeError("Relación temporal interna con evento ausente.");
    if (from.evidence.documentId !== to.evidence.documentId) throw new RangeError("El contexto de obra contiene una relación interna que cruza documentos.");
    add({ relationId: edge.relationId, fromEventId: edge.fromEventId, toEventId: edge.toEventId, fromDocumentId: from.evidence.documentId, toDocumentId: to.evidence.documentId, relation: edge.relation, status: edge.status, scope: "within-document", evidence: edge.evidence });
  }
  for (const edge of cross.relations) {
    if (edge.fromDocumentId === edge.toDocumentId) throw new RangeError("La auditoría interdocumental contiene una relación del mismo documento.");
    add({ relationId: edge.relationId, fromEventId: edge.fromEventId, toEventId: edge.toEventId, fromDocumentId: edge.fromDocumentId, toDocumentId: edge.toDocumentId, relation: edge.relation, status: edge.status, scope: "cross-document", evidence: edge.evidence });
  }
  edges.sort((a, b) => compareOrdinal(a.relationId, b.relationId));
  const precedence = edges.filter(edge => edge.relation === "before" || edge.relation === "after").map(edge => ({ from: edge.relation === "before" ? edge.fromEventId : edge.toEventId, to: edge.relation === "before" ? edge.toEventId : edge.fromEventId, id: edge.relationId }));
  const cycles = findCycles(precedence); const cycleEvents = new Set(cycles.flatMap(cycle => cycle.eventIds));
  const incoming = new Map<string, string[]>(), outgoing = new Map<string, string[]>();
  for (const edge of edges) { outgoing.set(edge.fromEventId, [...(outgoing.get(edge.fromEventId) ?? []), edge.relationId]); incoming.set(edge.toEventId, [...(incoming.get(edge.toEventId) ?? []), edge.relationId]); }
  const eventIndex = [...events.values()].map(event => Object.freeze({ eventId: event.eventId, documentId: event.evidence.documentId, incomingRelationIds: Object.freeze([...(incoming.get(event.eventId) ?? [])].sort()), outgoingRelationIds: Object.freeze([...(outgoing.get(event.eventId) ?? [])].sort()) })).sort((a, b) => compareOrdinal(a.documentId, b.documentId) || compareOrdinal(a.eventId, b.eventId));
  return Object.freeze({ version: NARRATIVE_WORK_CHRONOLOGY_SYNTHESIS_VERSION, projectId: work.projectId, edges: Object.freeze(edges), precedenceCycles: Object.freeze(cycles), eventIndex: Object.freeze(eventIndex),
    counts: Object.freeze({ events: events.size, withinDocumentEdges: edges.filter(edge => edge.scope === "within-document").length, crossDocumentEdges: edges.filter(edge => edge.scope === "cross-document").length, ambiguousEdges: edges.filter(edge => edge.status === "ambiguous").length, precedenceCycles: cycles.length, eventsInCycles: cycleEvents.size }),
    limitations: Object.freeze(["La síntesis consolida relaciones previamente anotadas; no interpreta el texto ni genera nuevas relaciones.", "Las relaciones before/after siguen siendo candidate o ambiguous y no constituyen cronología confirmada.", "Los ciclos identifican incompatibilidades de precedencia; no seleccionan automáticamente qué anotación corregir.", "during, contains, overlaps, starts, finishes y equals no se convierten en precedencia estricta.", "El orden editorial de capítulos no se utiliza para ordenar acontecimientos.", "La evidencia conserva procedencia documental y revisión; la interpretación requiere revisión humana."]) });
}