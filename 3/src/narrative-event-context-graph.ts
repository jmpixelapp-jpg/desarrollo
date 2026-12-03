import type { NarrativeEventEntityLinkReport } from "./narrative-event-entity-linking.js";
import type { NarrativeTemporalRelationCandidateReport, NarrativeTemporalRelationCandidate } from "./narrative-temporal-relation-candidates.js";
import type { TextEvidence } from "./contracts.js";

export const NARRATIVE_EVENT_CONTEXT_GRAPH_VERSION = "0.2.0" as const;
export interface NarrativeEventContextParticipant {
  readonly entityId: string;
  readonly entityKind: string;
  readonly cooccurrenceStatus: "candidate" | "ambiguous";
  readonly mentionEvidence: TextEvidence;
  readonly annotationOrigin: "human-authored" | "synthetic-test" | "unspecified";
  readonly semanticRole: "not-assessed";
}
export interface NarrativeEventContextNode {
  readonly eventId: string;
  readonly evidence: TextEvidence;
  readonly participants: readonly NarrativeEventContextParticipant[];
  readonly incomingTemporalRelations: readonly NarrativeTemporalRelationCandidate[];
  readonly outgoingTemporalRelations: readonly NarrativeTemporalRelationCandidate[];
  readonly temporalStatus: "has-candidate-relations" | "ambiguous-only" | "no-temporal-link";
}
export interface NarrativeEventContextGraphReport {
  readonly version: typeof NARRATIVE_EVENT_CONTEXT_GRAPH_VERSION;
  readonly projectId: string;
  readonly eventCount: number;
  readonly temporalRelationCount: number;
  readonly ambiguousTemporalRelationCount: number;
  readonly unresolvedTemporalRelationCount: number;
  readonly entityCooccurrenceCount: number;
  readonly ambiguousEntityCooccurrenceCount: number;
  readonly syntheticEntityCooccurrenceCount: number;
  readonly humanAuthoredEntityCooccurrenceCount: number;
  readonly unspecifiedEntityCooccurrenceCount: number;
  readonly events: readonly NarrativeEventContextNode[];
  readonly limitations: readonly string[];
}
function canonicalId(value: unknown, label: string): asserts value is string {
  if (typeof value !== "string" || !value.trim() || value !== value.trim() || value.length > 256) {
    throw new TypeError(label + " debe ser un identificador canónico.");
  }
}
function validateEvidence(e: TextEvidence, projectId: string, label: string): void {
  if (!e || e.projectId !== projectId || typeof e.documentId !== "string" || !e.documentId.trim() ||
      e.documentId !== e.documentId.trim() || !Number.isSafeInteger(e.revision) || e.revision < 0 ||
      !Number.isSafeInteger(e.start) || !Number.isSafeInteger(e.end) || e.start < 0 || e.end <= e.start ||
      typeof e.excerpt !== "string" || e.excerpt.length !== e.end - e.start) {
    throw new RangeError(label + " no contiene evidencia válida del proyecto.");
  }
}
function sameSnapshot(a: TextEvidence, b: TextEvidence, label: string): void {
  if (a.projectId !== b.projectId || a.documentId !== b.documentId || a.revision !== b.revision) {
    throw new RangeError(label + " debe pertenecer al mismo snapshot.");
  }
}
function sameExactEvidence(a: TextEvidence, b: TextEvidence): boolean {
  return a.projectId === b.projectId && a.documentId === b.documentId && a.revision === b.revision &&
    a.start === b.start && a.end === b.end && a.excerpt === b.excerpt;
}
/**
 * Integra relaciones temporales candidatas y coapariciones de entidades por acontecimiento.
 * Mantiene los IDs y estados upstream; no interpreta causalidad ni roles semánticos.
 */
export function buildNarrativeEventContextGraph(input: {
  readonly projectId: string;
  readonly temporal: NarrativeTemporalRelationCandidateReport;
  readonly entityLinks: NarrativeEventEntityLinkReport;
}): NarrativeEventContextGraphReport {
  if (!input || typeof input !== "object") throw new TypeError("input es obligatorio.");
  canonicalId(input.projectId, "projectId");
  if (!input.temporal || !Array.isArray(input.temporal.relations) ||
      !input.entityLinks || input.entityLinks.version !== "0.3.0" || !Array.isArray(input.entityLinks.links)) {
    throw new TypeError("Se requieren informes temporal y de entidades válidos.");
  }
  type MutableEvent = { evidence: TextEvidence; participants: NarrativeEventContextParticipant[];
    incoming: NarrativeTemporalRelationCandidate[]; outgoing: NarrativeTemporalRelationCandidate[] };
  const events = new Map<string, MutableEvent>();
  const ensureEvent = (eventId: string, evidence: TextEvidence, label: string): MutableEvent => {
    canonicalId(eventId, label + ".eventId");
    validateEvidence(evidence, input.projectId, label + ".evidence");
    const previous = events.get(eventId);
    if (previous && !sameExactEvidence(previous.evidence, evidence)) {
      throw new RangeError("Un eventId apunta a evidencias incompatibles.");
    }
    if (previous) return previous;
    const created = { evidence: Object.freeze({ ...evidence }), participants: [], incoming: [], outgoing: [] };
    events.set(eventId, created);
    return created;
  };
  const relationIds = new Set<string>();
  let ambiguousTemporalRelationCount = 0;
  let unresolvedTemporalRelationCount = 0;
  for (const relation of input.temporal.relations) {
    if (!relation || (relation.status !== "candidate" && relation.status !== "ambiguous") ||
        !["after", "before", "sequence-unspecified", "simultaneous", "unresolved"].includes(relation.relation) ||
        (relation.referenceSelectionStatus !== "unique" && relation.referenceSelectionStatus !== "ambiguous") ||
        !Array.isArray(relation.referenceEventCandidateIds) || relation.referenceEventCandidateIds.length < 1) {
      throw new TypeError("Relación temporal candidata mal formada.");
    }
    canonicalId(relation.id, "temporal.relation.id");
    if (relationIds.has(relation.id)) throw new RangeError("ID de relación temporal duplicado.");
    relationIds.add(relation.id);
    canonicalId(relation.referenceEventId, "temporal.referenceEventId");
    canonicalId(relation.currentEventId, "temporal.currentEventId");
    if (new Set(relation.referenceEventCandidateIds).size !== relation.referenceEventCandidateIds.length) {
      throw new RangeError("La lista de eventos de referencia contiene IDs duplicados.");
    }
    if (!relation.referenceEventCandidateIds.includes(relation.referenceEventId)) {
      throw new RangeError("La referencia seleccionada debe estar entre los candidatos declarados.");
    }
    for (const candidateId of relation.referenceEventCandidateIds) canonicalId(candidateId, "referenceEventCandidateId");
    if (relation.referenceEventCandidateIds.includes(relation.currentEventId)) {
      throw new RangeError("Un acontecimiento no puede referenciarse a sí mismo.");
    }
    validateEvidence(relation.referenceEventEvidence, input.projectId, "referenceEventEvidence");
    validateEvidence(relation.currentEventEvidence, input.projectId, "currentEventEvidence");
    if (!relation.cue || typeof relation.cue.id !== "string" || !relation.cue.id.trim() ||
        typeof relation.cue.value !== "string" || relation.cue.value !== relation.cue.evidence?.excerpt) {
      throw new TypeError("La relación temporal debe conservar la señal literal que la originó.");
    }
    validateEvidence(relation.cue.evidence, input.projectId, "temporal cue");
    sameSnapshot(relation.currentEventEvidence, relation.cue.evidence, "Temporal cue/current event");
    if (relation.cue.evidence.start < relation.currentEventEvidence.start ||
        relation.cue.evidence.end > relation.currentEventEvidence.end ||
        relation.currentEventEvidence.excerpt.slice(relation.cue.evidence.start - relation.currentEventEvidence.start,
          relation.cue.evidence.end - relation.currentEventEvidence.start) !== relation.cue.evidence.excerpt) {
      throw new RangeError("La señal temporal debe estar contenida exactamente en el acontecimiento actual.");
    }
    sameSnapshot(relation.referenceEventEvidence, relation.currentEventEvidence, "Temporal relation");
    const reference = ensureEvent(relation.referenceEventId, relation.referenceEventEvidence, "reference");
    const current = ensureEvent(relation.currentEventId, relation.currentEventEvidence, "current");
    reference.outgoing.push(relation);
    current.incoming.push(relation);
    if (relation.status === "ambiguous" || relation.referenceSelectionStatus === "ambiguous") ambiguousTemporalRelationCount += 1;
    if (relation.relation === "unresolved") unresolvedTemporalRelationCount += 1;
  }
  const cooccurrenceKeys = new Set<string>();
  let ambiguousEntityCooccurrenceCount = 0;
  let syntheticEntityCooccurrenceCount = 0;
  let humanAuthoredEntityCooccurrenceCount = 0;
  let unspecifiedEntityCooccurrenceCount = 0;
  for (const link of input.entityLinks.links) {
    if (!link || (link.status !== "candidate" && link.status !== "ambiguous") ||
        (link.annotationOrigin !== "human-authored" && link.annotationOrigin !== "synthetic-test" && link.annotationOrigin !== "unspecified") ||
        link.linkBasis !== "same-sentence-cooccurrence" || link.semanticRole !== "not-assessed") {
      throw new TypeError("El enlace de entidad debe conservar procedencia, coaparición y rol semántico no evaluado.");
    }
    canonicalId(link.eventId, "entityLink.eventId");
    canonicalId(link.entityId, "entityLink.entityId");
    canonicalId(link.entityKind, "entityLink.entityKind");
    validateEvidence(link.eventEvidence, input.projectId, "entityLink.eventEvidence");
    validateEvidence(link.mentionEvidence, input.projectId, "entityLink.mentionEvidence");
    sameSnapshot(link.eventEvidence, link.mentionEvidence, "Event/mention evidence");
    if (link.mentionEvidence.start < link.eventEvidence.start || link.mentionEvidence.end > link.eventEvidence.end ||
        link.eventEvidence.excerpt.slice(link.mentionEvidence.start - link.eventEvidence.start,
          link.mentionEvidence.end - link.eventEvidence.start) !== link.mentionEvidence.excerpt) {
      throw new RangeError("La mención no está contenida exactamente en la evidencia del acontecimiento.");
    }
    const event = ensureEvent(link.eventId, link.eventEvidence, "entityLink");
    const key = JSON.stringify([link.eventId, link.entityId, link.mentionEvidence.start, link.mentionEvidence.end]);
    if (cooccurrenceKeys.has(key)) throw new RangeError("Coaparición de entidad duplicada para el mismo evento y rango.");
    cooccurrenceKeys.add(key);
    if (link.status === "ambiguous") ambiguousEntityCooccurrenceCount += 1;
    if (link.annotationOrigin === "synthetic-test") syntheticEntityCooccurrenceCount += 1;
    else if (link.annotationOrigin === "human-authored") humanAuthoredEntityCooccurrenceCount += 1;
    else unspecifiedEntityCooccurrenceCount += 1;
    event.participants.push(Object.freeze({ entityId: link.entityId, entityKind: link.entityKind,
      cooccurrenceStatus: link.status, mentionEvidence: Object.freeze({ ...link.mentionEvidence }),
      annotationOrigin: link.annotationOrigin,
      semanticRole: "not-assessed" as const }));
  }
  const nodes = [...events.entries()].map(([eventId, event]) => {
    const incomingTemporalRelations = [...event.incoming].sort((a, b) => a.id.localeCompare(b.id));
    const outgoingTemporalRelations = [...event.outgoing].sort((a, b) => a.id.localeCompare(b.id));
    const hasCandidate = [...incomingTemporalRelations, ...outgoingTemporalRelations].some(r =>
      r.status === "candidate" && r.relation !== "unresolved" && r.referenceSelectionStatus === "unique");
    const hasAmbiguous = [...incomingTemporalRelations, ...outgoingTemporalRelations].length > 0;
    return Object.freeze({ eventId, evidence: event.evidence,
      participants: Object.freeze(event.participants.sort((a, b) => a.entityId.localeCompare(b.entityId) || a.mentionEvidence.start - b.mentionEvidence.start)),
      incomingTemporalRelations: Object.freeze(incomingTemporalRelations),
      outgoingTemporalRelations: Object.freeze(outgoingTemporalRelations),
      temporalStatus: hasCandidate ? "has-candidate-relations" as const : hasAmbiguous ? "ambiguous-only" as const : "no-temporal-link" as const });
  }).sort((a, b) => a.evidence.documentId.localeCompare(b.evidence.documentId) || a.evidence.start - b.evidence.start || a.eventId.localeCompare(b.eventId));
  return Object.freeze({ version: NARRATIVE_EVENT_CONTEXT_GRAPH_VERSION, projectId: input.projectId,
    eventCount: nodes.length, temporalRelationCount: input.temporal.relations.length,
    ambiguousTemporalRelationCount, unresolvedTemporalRelationCount,
    entityCooccurrenceCount: input.entityLinks.links.length, ambiguousEntityCooccurrenceCount,
    syntheticEntityCooccurrenceCount, humanAuthoredEntityCooccurrenceCount, unspecifiedEntityCooccurrenceCount,
    events: Object.freeze(nodes), limitations: Object.freeze([
      "Las relaciones temporales son candidatas locales del productor upstream; no forman una cronología absoluta garantizada.",
      "Los candidatos alternativos de referencia se conservan como IDs y no se expanden si no tienen evidencia individual en los informes recibidos.",
      "Los enlaces de entidades indican solo coaparición en la misma oración; semanticRole permanece not-assessed.",
      "No se infieren agente, paciente, hablante, destinatario, causalidad, intención ni propagación de consecuencias.",
      "Un enlace temporal ambiguo o no resuelto no se transforma en secuencia confirmada.",
      "La ausencia de un nodo, enlace o entidad no demuestra ausencia narrativa.",
      "La integración conserva los IDs y la procedencia declarada upstream; las anotaciones unspecified se contabilizan aparte y no se atribuyen a autoría humana ni sintética.",
      "No verifica identidad, correferencia ni quién creó realmente las anotaciones.",
      "La salida requiere revisión humana y no constituye comprensión semántica validada en los 30 idiomas."
    ]) });
}