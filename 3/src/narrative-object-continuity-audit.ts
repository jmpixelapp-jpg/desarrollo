import type { DocumentSnapshot, TextEvidence } from "./contracts.js";

export const NARRATIVE_OBJECT_CONTINUITY_VERSION = "0.2.1" as const;
export const MAX_NARRATIVE_OBJECT_EVENTS = 10_000;

export type NarrativeObjectEventKind =
  | "introduced" | "used" | "moved" | "transferred" | "lost"
  | "found" | "damaged" | "repaired" | "destroyed" | "unknown";

export interface NarrativeObjectEventInput {
  readonly eventId: string;
  /** Identidad estable del objeto aportada por la fuente. */
  readonly objectId: string;
  readonly timelineId: string;
  readonly chronologyOrder: number;
  readonly status: "supported" | "ambiguous";
  readonly eventKind: NarrativeObjectEventKind;
  readonly locationId?: string;
  readonly holderCharacterId?: string;
  readonly evidence: TextEvidence;
}

export interface NarrativeObjectReviewItem {
  readonly objectId: string;
  readonly timelineId: string;
  readonly eventId: string;
  readonly relatedEventId: string;
  readonly reason:
    | "object-used-while-lost"
    | "object-used-after-destruction"
    | "object-found-after-destruction";
  readonly eventKind: NarrativeObjectEventKind;
  readonly priorEventKind: NarrativeObjectEventKind;
  readonly evidence: TextEvidence;
  readonly relatedEvidence: TextEvidence;
}

export interface NarrativeObjectAuditInput {
  readonly requestId: string;
  readonly snapshot: DocumentSnapshot;
  readonly events: readonly NarrativeObjectEventInput[];
}

export interface NarrativeObjectAuditReport {
  readonly indexedEvents: number;
  readonly indexedObjects: number;
  readonly excludedAmbiguousEvents: number;
  readonly excludedUnorderedEvents: number;
  readonly reviewItems: readonly NarrativeObjectReviewItem[];
  readonly limitations: readonly string[];
}

const EVENT_KINDS: readonly NarrativeObjectEventKind[] = [
  "introduced", "used", "moved", "transferred", "lost",
  "found", "damaged", "repaired", "destroyed", "unknown"
];

function requireIdentifier(value: unknown, label: string): asserts value is string {
  if (typeof value !== "string" || !value.trim() || value.length > 256) {
    throw new TypeError(label + " debe ser un identificador no vacío de hasta 256 unidades.");
  }
}

function splitsSurrogatePair(text: string, offset: number): boolean {
  if (offset <= 0 || offset >= text.length) return false;
  const before = text.charCodeAt(offset - 1);
  const after = text.charCodeAt(offset);
  return before >= 0xd800 && before <= 0xdbff &&
    after >= 0xdc00 && after <= 0xdfff;
}

/**
 * Revisa continuidad de objetos a partir de eventos e identidades ya aportados.
 * No extrae objetos ni infiere posesión, ubicación o causalidad desde el manuscrito.
 */
export function auditNarrativeObjectContinuity(
  input: NarrativeObjectAuditInput
): NarrativeObjectAuditReport {
  if (!input || typeof input !== "object") throw new TypeError("input es obligatorio.");
  requireIdentifier(input.requestId, "requestId");
  const snapshot = input.snapshot;
  if (!snapshot || typeof snapshot !== "object") throw new TypeError("snapshot es obligatorio.");
  requireIdentifier(snapshot.projectId, "snapshot.projectId");
  requireIdentifier(snapshot.documentId, "snapshot.documentId");
  if (!Number.isSafeInteger(snapshot.revision) || snapshot.revision < 0 ||
      typeof snapshot.text !== "string") throw new TypeError("snapshot inválido.");
  if (!Array.isArray(input.events) || input.events.length > MAX_NARRATIVE_OBJECT_EVENTS) {
    throw new RangeError("events debe contener hasta 10.000 eventos.");
  }

  const groups = new Map<string, NarrativeObjectEventInput[]>();
  const eventIds = new Set<string>();
  const evidenceRanges = new Set<string>();
  const objects = new Set<string>();
  let indexedEvents = 0;
  let excludedAmbiguousEvents = 0;

  for (let index = 0; index < input.events.length; index += 1) {
    const event = input.events[index];
    if (!event || typeof event !== "object") {
      throw new TypeError("events[" + index + "] debe ser un objeto.");
    }
    requireIdentifier(event.eventId, "eventId");
    requireIdentifier(event.objectId, "objectId");
    requireIdentifier(event.timelineId, "timelineId");
    if (event.locationId !== undefined) requireIdentifier(event.locationId, "locationId");
    if (event.holderCharacterId !== undefined) requireIdentifier(event.holderCharacterId, "holderCharacterId");
    if (!Number.isSafeInteger(event.chronologyOrder) || event.chronologyOrder < 0) {
      throw new TypeError("chronologyOrder debe ser un entero seguro no negativo.");
    }
    if (event.status !== "supported" && event.status !== "ambiguous") {
      throw new TypeError("status no admitido.");
    }
    if (!EVENT_KINDS.includes(event.eventKind)) throw new TypeError("eventKind no admitido.");
    const evidence = event.evidence;
    if (!evidence || typeof evidence !== "object" ||
        evidence.projectId !== snapshot.projectId ||
        evidence.documentId !== snapshot.documentId ||
        evidence.revision !== snapshot.revision ||
        !Number.isSafeInteger(evidence.start) ||
        !Number.isSafeInteger(evidence.end) ||
        evidence.start < 0 || evidence.end <= evidence.start ||
        evidence.end > snapshot.text.length ||
        splitsSurrogatePair(snapshot.text, evidence.start) ||
        splitsSurrogatePair(snapshot.text, evidence.end) ||
        evidence.excerpt !== snapshot.text.slice(evidence.start, evidence.end)) {
      throw new RangeError("La evidencia de events[" + index + "] no coincide con el snapshot exacto.");
    }
    if (eventIds.has(event.eventId)) throw new RangeError("eventId duplicado.");
    eventIds.add(event.eventId);
    if (event.status === "ambiguous") {
      excludedAmbiguousEvents += 1;
      continue;
    }
    const rangeKey = JSON.stringify([event.objectId, event.timelineId, evidence.start, evidence.end]);
    if (evidenceRanges.has(rangeKey)) throw new RangeError("Evidencia duplicada para el mismo objeto.");
    evidenceRanges.add(rangeKey);
    objects.add(event.objectId);
    indexedEvents += 1;
    const groupKey = JSON.stringify([event.objectId, event.timelineId]);
    const group = groups.get(groupKey) ?? [];
    group.push(Object.freeze({ ...event, evidence: Object.freeze({ ...evidence }) }));
    groups.set(groupKey, group);
  }

  const reviewItems: NarrativeObjectReviewItem[] = [];
  let excludedUnorderedEvents = 0;
  for (const events of groups.values()) {
    events.sort((a, b) => a.chronologyOrder - b.chronologyOrder ||
      a.evidence.start - b.evidence.start || a.eventId.localeCompare(b.eventId));
    const orderCounts = new Map<number, number>();
    for (const event of events) orderCounts.set(event.chronologyOrder,
      (orderCounts.get(event.chronologyOrder) ?? 0) + 1);
    const ordered = events.filter(event => (orderCounts.get(event.chronologyOrder) ?? 0) === 1);
    excludedUnorderedEvents += events.length - ordered.length;
    let unavailableBecause: NarrativeObjectEventInput | undefined;
    for (const event of ordered) {
      if (event.eventKind === "destroyed") {
        // La destrucción es terminal hasta una reparación explícita.
        // Una pérdida posterior no puede degradar ese estado.
        if (unavailableBecause?.eventKind !== "destroyed") unavailableBecause = event;
      } else if (event.eventKind === "lost") {
        if (unavailableBecause?.eventKind !== "destroyed") unavailableBecause = event;
      } else if (event.eventKind === "found") {
        if (unavailableBecause?.eventKind === "destroyed") {
          reviewItems.push(Object.freeze({
            objectId: event.objectId, timelineId: event.timelineId,
            eventId: event.eventId, relatedEventId: unavailableBecause.eventId,
            reason: "object-found-after-destruction",
            eventKind: event.eventKind, priorEventKind: unavailableBecause.eventKind,
            evidence: event.evidence, relatedEvidence: unavailableBecause.evidence
          }));
          // Encontrar no revierte una destrucción: hace falta reparación explícita.
        } else if (unavailableBecause?.eventKind === "lost") {
          unavailableBecause = undefined;
        }
      } else if (event.eventKind === "repaired" && unavailableBecause?.eventKind === "destroyed") {
        unavailableBecause = undefined;
      } else if (event.eventKind === "used" && unavailableBecause) {
        reviewItems.push(Object.freeze({
          objectId: event.objectId, timelineId: event.timelineId,
          eventId: event.eventId, relatedEventId: unavailableBecause.eventId,
          reason: unavailableBecause.eventKind === "lost"
            ? "object-used-while-lost" : "object-used-after-destruction",
          eventKind: event.eventKind, priorEventKind: unavailableBecause.eventKind,
          evidence: event.evidence, relatedEvidence: unavailableBecause.evidence
        }));
      }
    }
  }

  reviewItems.sort((a, b) =>
    a.evidence.start - b.evidence.start ||
    a.objectId.localeCompare(b.objectId) ||
    a.eventId.localeCompare(b.eventId)
  );
  return Object.freeze({
    indexedEvents,
    indexedObjects: objects.size,
    excludedAmbiguousEvents,
    excludedUnorderedEvents,
    reviewItems: Object.freeze(reviewItems),
    limitations: Object.freeze([
      "Las identidades de objetos, eventos, cronología, ubicación y poseedor proceden de la fuente; este módulo no extrae ni resuelve entidades.",
      "Una pérdida puede ser temporal, una destrucción puede ser aparente, y un objeto puede reaparecer por sustitución, copia, reparación, recuerdo o narración no lineal.",
      "La señal de uso durante pérdida o después de destrucción es una solicitud de revisión, no una contradicción confirmada.",
      "La ubicación y el poseedor se conservan como datos de entrada, pero esta versión no infiere transferencias ni verifica cambios de custodia.",
      "Solo se comparan eventos con el mismo objectId y timelineId; los eventos ambiguos y órdenes empatados se excluyen.",
      "El informe no modifica el manuscrito."
    ])
  });
}
