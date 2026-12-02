import type { NarrativeCharacterRoleTimelineReport } from "./narrative-character-role-timeline.js";
import type { NarrativeCharacterRelationTimelineReport } from "./narrative-character-relation-timeline.js";
import type { NarrativeEventEntityLinkReport } from "./narrative-event-entity-linking.js";
import type { TextEvidence } from "./contracts.js";

export const NARRATIVE_CHARACTER_CONTEXT_DOSSIER_VERSION = "0.1.0" as const;

export interface NarrativeCharacterContextEvent {
  readonly eventId: string;
  readonly eventEvidence: TextEvidence;
  readonly cooccurrenceStatus: "candidate" | "ambiguous";
  readonly linkBasis: "same-sentence-cooccurrence";
  readonly semanticRole: "not-assessed";
}
export interface NarrativeCharacterContextRelation {
  readonly otherEntityId: string;
  readonly direction: "outgoing" | "incoming";
  readonly relationIds: readonly string[];
  readonly occurrenceCount: number;
  readonly ambiguousOccurrenceCount: number;
  readonly transitionCount: number;
  readonly status: "candidate" | "ambiguous";
}
export interface NarrativeCharacterContextDossier {
  readonly entityId: string;
  readonly roleTimeline: NarrativeCharacterRoleTimelineReport["timelines"][number] | null;
  readonly roleEvidenceStatus: "available" | "not-provided";
  readonly relations: readonly NarrativeCharacterContextRelation[];
  readonly events: readonly NarrativeCharacterContextEvent[];
  readonly evidenceFamilyCount: number;
  readonly reviewStatus: "requires-human-review";
}
export interface NarrativeCharacterContextDossierReport {
  readonly version: typeof NARRATIVE_CHARACTER_CONTEXT_DOSSIER_VERSION;
  readonly projectId: string;
  readonly characterCount: number;
  readonly dossiers: readonly NarrativeCharacterContextDossier[];
  readonly eventLinkCount: number;
  readonly ambiguousEventLinkCount: number;
  readonly limitations: readonly string[];
}
function canonicalId(value: unknown, label: string): asserts value is string {
  if (typeof value !== "string" || !value.trim() || value !== value.trim() || value.length > 256) {
    throw new TypeError(label + " debe ser un identificador canónico.");
  }
}
function sameEvidenceProject(evidence: TextEvidence, projectId: string, label: string): void {
  if (!evidence || evidence.projectId !== projectId || !Number.isSafeInteger(evidence.revision) ||
      evidence.revision < 0 || !Number.isSafeInteger(evidence.start) || !Number.isSafeInteger(evidence.end) ||
      evidence.start < 0 || evidence.end <= evidence.start || typeof evidence.excerpt !== "string" ||
      evidence.excerpt.length !== evidence.end - evidence.start) {
    throw new RangeError(label + " no tiene evidencia válida del proyecto indicado.");
  }
}
function requireSameSnapshot(a: TextEvidence, b: TextEvidence, label: string): void {
  if (a.projectId !== b.projectId || a.documentId !== b.documentId || a.revision !== b.revision) {
    throw new RangeError(label + " debe pertenecer al mismo snapshot.");
  }
}

/**
 * Integra historiales explícitos de roles y relaciones con enlaces de coaparición de eventos.
 * No recalcula semántica: mantiene las bases de evidencia y los límites de cada productor.
 */
export function buildNarrativeCharacterContextDossiers(input: {
  readonly projectId: string;
  readonly roles: NarrativeCharacterRoleTimelineReport;
  readonly relations: NarrativeCharacterRelationTimelineReport;
  readonly eventLinks: NarrativeEventEntityLinkReport;
}): NarrativeCharacterContextDossierReport {
  if (!input || typeof input !== "object") throw new TypeError("input es obligatorio.");
  canonicalId(input.projectId, "projectId");
  if (!input.roles || input.roles.version !== "0.1.0" || input.roles.projectId !== input.projectId ||
      !Array.isArray(input.roles.timelines) || !input.relations || input.relations.version !== "0.1.0" ||
      input.relations.projectId !== input.projectId || !Array.isArray(input.relations.timelines) ||
      !input.eventLinks || !["0.2.0","0.3.0"].includes(input.eventLinks.version as string) || !Array.isArray(input.eventLinks.links)) {
    throw new TypeError("Se requieren informes compatibles del mismo proyecto.");
  }
  const roleByEntity = new Map<string, NarrativeCharacterRoleTimelineReport["timelines"][number]>();
  for (const timeline of input.roles.timelines) {
    canonicalId(timeline.entityId, "role.entityId");
    if (roleByEntity.has(timeline.entityId)) throw new RangeError("El informe de roles repite entityId.");
    roleByEntity.set(timeline.entityId, timeline);
    for (const occurrence of timeline.occurrences) {
      if (occurrence.claim.entityId !== timeline.entityId) throw new RangeError("La ocurrencia de rol no corresponde a su entityId de trayectoria.");
      sameEvidenceProject(occurrence.claim.evidence, input.projectId, "role.evidence");
    }
    for (const transition of timeline.transitions) {
      sameEvidenceProject(transition.fromEvidence, input.projectId, "role.transition.fromEvidence");
      sameEvidenceProject(transition.toEvidence, input.projectId, "role.transition.toEvidence");
    }
  }
  const relationsByEntity = new Map<string, Map<string, { otherEntityId: string; direction: "outgoing" | "incoming"; ids: Set<string>; count: number; ambiguous: number; transitions: number }>>();
  for (const timeline of input.relations.timelines) {
    canonicalId(timeline.sourceEntityId, "relation.sourceEntityId");
    canonicalId(timeline.targetEntityId, "relation.targetEntityId");
    if (timeline.sourceEntityId === timeline.targetEntityId) throw new RangeError("Relación reflexiva no admitida.");
    for (const occurrence of timeline.occurrences) {
      const c = occurrence.claim;
      if (c.sourceEntityId !== timeline.sourceEntityId || c.targetEntityId !== timeline.targetEntityId) {
        throw new RangeError("La ocurrencia de relación no corresponde al par de la trayectoria.");
      }
      for (const e of [c.sourceEvidence, c.targetEvidence, c.relationEvidence]) sameEvidenceProject(e, input.projectId, "relation.evidence");
      requireSameSnapshot(c.sourceEvidence, c.targetEvidence, "sourceEvidence/targetEvidence");
      requireSameSnapshot(c.sourceEvidence, c.relationEvidence, "sourceEvidence/relationEvidence");
    }
    for (const transition of timeline.transitions) {
      for (const e of [...transition.fromEvidence, ...transition.toEvidence]) sameEvidenceProject(e, input.projectId, "relation.transition.evidence");
    }
    for (const [entityId, otherEntityId, direction] of [
      [timeline.sourceEntityId, timeline.targetEntityId, "outgoing"],
      [timeline.targetEntityId, timeline.sourceEntityId, "incoming"]
    ] as const) {
      const peers = relationsByEntity.get(entityId) ?? new Map();
      const key = JSON.stringify([otherEntityId, direction]);
      const previous = peers.get(key) ?? { otherEntityId, direction, ids: new Set<string>(), count: 0, ambiguous: 0, transitions: 0 };
      for (const occurrence of timeline.occurrences) {
        previous.ids.add(occurrence.claim.relationId);
        previous.count += 1;
        if (occurrence.claim.status === "ambiguous") previous.ambiguous += 1;
      }
      previous.transitions += timeline.transitions.length;
      peers.set(key, previous);
      relationsByEntity.set(entityId, peers);
    }
  }
  const eventsByEntity = new Map<string, NarrativeCharacterContextEvent[]>();
  const eventIds = new Set<string>();
  let ambiguousEventLinkCount = 0;
  for (const link of input.eventLinks.links) {
    canonicalId(link.eventId, "event.eventId");
    canonicalId(link.entityId, "event.entityId");
    if (link.status !== "candidate" && link.status !== "ambiguous") throw new TypeError("Estado de enlace de evento no admitido.");
    if (link.linkBasis !== "same-sentence-cooccurrence" || link.semanticRole !== "not-assessed") {
      throw new RangeError("El enlace de evento debe conservar su base y rol semántico no evaluado.");
    }
    sameEvidenceProject(link.eventEvidence, input.projectId, "event.eventEvidence");
    sameEvidenceProject(link.mentionEvidence, input.projectId, "event.mentionEvidence");
    requireSameSnapshot(link.eventEvidence, link.mentionEvidence, "event/mention evidence");
    eventIds.add(link.eventId);
    if (link.status === "ambiguous") ambiguousEventLinkCount += 1;
    const list = eventsByEntity.get(link.entityId) ?? [];
    list.push(Object.freeze({ eventId: link.eventId, eventEvidence: link.eventEvidence,
      cooccurrenceStatus: link.status, linkBasis: link.linkBasis, semanticRole: "not-assessed" as const }));
    eventsByEntity.set(link.entityId, list);
  }
  const entityIds = new Set<string>(roleByEntity.keys());
  for (const [entityId, peers] of relationsByEntity) { entityIds.add(entityId); for (const peer of peers.values()) entityIds.add(peer.otherEntityId); }
  for (const entityId of eventsByEntity.keys()) entityIds.add(entityId);
  const dossiers = [...entityIds].sort().map(entityId => {
    const peers = relationsByEntity.get(entityId) ?? new Map();
    const relationRows = [...peers.values()].sort((a, b) => a.otherEntityId.localeCompare(b.otherEntityId) || a.direction.localeCompare(b.direction)).map(data =>
      Object.freeze({ otherEntityId: data.otherEntityId, direction: data.direction, relationIds: Object.freeze([...data.ids].sort()),
        occurrenceCount: data.count, ambiguousOccurrenceCount: data.ambiguous, transitionCount: data.transitions,
        status: data.ambiguous > 0 ? "ambiguous" as const : "candidate" as const }));
    const incoming = [...relationsByEntity.entries()].flatMap(([owner, map]) => {
      const data = map.get(entityId);
      return data ? [Object.freeze({ otherEntityId: owner, direction: "incoming" as const,
        relationIds: Object.freeze([...data.ids].sort()), occurrenceCount: data.count,
        ambiguousOccurrenceCount: data.ambiguous, transitionCount: data.transitions,
        status: data.ambiguous > 0 ? "ambiguous" as const : "candidate" as const })] : [];
    });
    const relations = [...relationRows, ...incoming].sort((a, b) => a.otherEntityId.localeCompare(b.otherEntityId) || a.direction.localeCompare(b.direction));
    const events = (eventsByEntity.get(entityId) ?? []).sort((a, b) => a.eventEvidence.documentId.localeCompare(b.eventEvidence.documentId) ||
      a.eventEvidence.start - b.eventEvidence.start || a.eventId.localeCompare(b.eventId));
    return Object.freeze({ entityId, roleTimeline: roleByEntity.get(entityId) ?? null,
      roleEvidenceStatus: roleByEntity.has(entityId) ? "available" as const : "not-provided" as const,
      relations: Object.freeze(relations), events: Object.freeze(events),
      evidenceFamilyCount: Number(roleByEntity.has(entityId)) + Number(relations.length > 0) + Number(events.length > 0),
      reviewStatus: "requires-human-review" as const });
  });
  return Object.freeze({ version: NARRATIVE_CHARACTER_CONTEXT_DOSSIER_VERSION, projectId: input.projectId,
    characterCount: dossiers.length, dossiers: Object.freeze(dossiers), eventLinkCount: input.eventLinks.links.length,
    ambiguousEventLinkCount, limitations: Object.freeze([
      "Los roles y relaciones se reciben de anotaciones explícitas; el dossier no interpreta ni extrae el texto.",
      "Los enlaces de acontecimientos solo indican coaparición en la misma oración; no identifican agente, paciente ni participante semántico.",
      "Las trayectorias y relaciones conservan los IDs upstream sin verificar identidad ni correferencia.",
      "Las relaciones entrantes y salientes se muestran desde la perspectiva de cada entidad; no se infiere reciprocidad.",
      "La convergencia de familias de evidencia no constituye confirmación semántica ni sustituye revisión humana.",
      "La ausencia de roles, relaciones o enlaces no constituye evidencia de ausencia en la historia.",
      "Los resultados dependen de la calidad de las anotaciones y segmentaciones upstream y no equivalen a comprensión humana validada."
    ]) });
}