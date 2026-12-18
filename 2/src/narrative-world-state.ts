import { validateNarrativeSupervisionRecord, type NarrativeSupervisionRecord } from "./narrative-supervision.js";
import type { NarrativeCharacterMemory } from "./narrative-character-memory.js";

export type NarrativeRelationStatus = "supported" | "candidate" | "uncertain";
export interface NarrativeRelationInput {
  readonly relationId: string;
  readonly subjectCharacterId: string;
  readonly predicate: string;
  readonly objectCharacterId: string;
  readonly polarity?: "positive" | "negative";
  readonly status: NarrativeRelationStatus;
  readonly documentId: string;
  readonly revision: number;
  readonly start: number;
  readonly end: number;
  readonly excerpt: string;
}
export interface NarrativeEventInput {
  readonly eventId: string;
  readonly sequenceIndex: number;
  readonly description: string;
  readonly participantCharacterIds: readonly string[];
  readonly documentId: string;
  readonly revision: number;
  readonly start: number;
  readonly end: number;
  readonly excerpt: string;
  readonly causedByEventIds: readonly string[];
}
export interface NarrativeRelationContradiction {
  readonly leftRelationId: string;
  readonly rightRelationId: string;
  readonly subjectCharacterId: string;
  readonly predicate: string;
  readonly objectCharacterId: string;
  readonly leftEvidence: { readonly documentId: string; readonly revision: number; readonly start: number; readonly end: number; readonly excerpt: string };
  readonly rightEvidence: { readonly documentId: string; readonly revision: number; readonly start: number; readonly end: number; readonly excerpt: string };
  readonly status: "candidate-contradiction-not-semantic-proof";
}
export interface NarrativeWorldState {
  readonly storyId: string;
  readonly relations: readonly NarrativeRelationInput[];
  readonly events: readonly NarrativeEventInput[];
  readonly chronology: readonly { readonly eventId: string; readonly sequenceIndex: number; readonly documentId: string }[];
  readonly causalEdges: readonly { readonly causeEventId: string; readonly effectEventId: string }[];
  readonly unresolvedRelationCount: number;
  readonly relationContradictions: readonly NarrativeRelationContradiction[];
  readonly limitation: "explicitly-annotated-world-state-not-automatic-semantic-understanding";
}

type EvidenceSpan = { readonly documentId: string; readonly revision: number; readonly start: number; readonly end: number; readonly excerpt: string };

function text(value: unknown, label: string, max = 2048): string {
  if (typeof value !== "string" || !value.trim() || value !== value.trim() || value.length > max) {
    throw new TypeError(label + " debe ser texto no vacío y acotado.");
  }
  return value;
}

function validateEvidence(record: NarrativeSupervisionRecord, item: EvidenceSpan, label: string): void {
  const doc = record.documents.find((document) => document.documentId === item.documentId);
  if (!doc || doc.revision !== item.revision || !Number.isSafeInteger(item.start) ||
      !Number.isSafeInteger(item.end) || item.start < 0 || item.end <= item.start ||
      item.end > doc.text.length || doc.text.slice(item.start, item.end) !== item.excerpt) {
    throw new TypeError(label + " no coincide con documento/revisión/offsets fuente.");
  }
}

function assertAcyclic(
  ids: ReadonlySet<string>,
  edges: readonly { readonly causeEventId: string; readonly effectEventId: string }[]
): void {
  const outgoing = new Map<string, string[]>();
  const degree = new Map<string, number>([...ids].map((id): [string, number] => [id, 0]));
  for (const edge of edges) {
    if (!ids.has(edge.causeEventId) || !ids.has(edge.effectEventId) ||
        edge.causeEventId === edge.effectEventId) {
      throw new TypeError("Arista causal con evento inexistente o autorreferencia.");
    }
    const list = outgoing.get(edge.causeEventId) ?? [];
    list.push(edge.effectEventId);
    outgoing.set(edge.causeEventId, list);
    degree.set(edge.effectEventId, degree.get(edge.effectEventId)! + 1);
  }
  const queue = [...degree].filter((entry) => entry[1] === 0).map((entry) => entry[0]);
  let visited = 0;
  for (let cursor = 0; cursor < queue.length; cursor += 1) {
    const id = queue[cursor];
    if (id === undefined) continue;
    visited += 1;
    for (const next of outgoing.get(id) ?? []) {
      const nextDegree = degree.get(next);
      if (nextDegree === undefined) throw new TypeError("Grado causal inconsistente.");
      const remaining = nextDegree - 1;
      degree.set(next, remaining);
      if (remaining === 0) queue.push(next);
    }
  }
  if (visited !== ids.size) throw new TypeError("El grafo causal contiene un ciclo.");
}

/** Finds only explicit opposite-polarity claims with identical normalized participants/predicate. */
export function findNarrativeRelationContradictions(
  relations: readonly NarrativeRelationInput[]
): readonly NarrativeRelationContradiction[] {
  if (!Array.isArray(relations) || relations.length > 100000) {
    throw new RangeError("relations debe contener como máximo 100000 elementos.");
  }
  const groups = new Map<string, { positive: NarrativeRelationInput[]; negative: NarrativeRelationInput[] }>();
  for (const relation of relations) {
    const polarity = relation.polarity;
    if (polarity !== "positive" && polarity !== "negative") continue;
    const predicate = relation.predicate.normalize("NFKC").toLowerCase().trim().replace(/\\s+/gu, " ");
    const key = JSON.stringify([relation.subjectCharacterId, predicate, relation.objectCharacterId]);
    const group = groups.get(key) ?? { positive: [], negative: [] };
    if (polarity === "positive") group.positive.push(relation);
    else group.negative.push(relation);
    groups.set(key, group);
  }

  const result: NarrativeRelationContradiction[] = [];
  let pairCount = 0;
  for (const group of groups.values()) {
    for (const positive of group.positive) {
      for (const negative of group.negative) {
        pairCount += 1;
        if (pairCount > 100000) {
          throw new RangeError("La auditoría de contradicciones supera 100000 pares; divida el lote.");
        }
        const ordered = [positive, negative].sort((a, b) => a.relationId.localeCompare(b.relationId));
        const left = ordered[0];
        const right = ordered[1];
        if (!left || !right) continue;
        result.push(Object.freeze({
          leftRelationId: left.relationId,
          rightRelationId: right.relationId,
          subjectCharacterId: left.subjectCharacterId,
          predicate: left.predicate,
          objectCharacterId: left.objectCharacterId,
          leftEvidence: Object.freeze({
            documentId: left.documentId, revision: left.revision, start: left.start, end: left.end, excerpt: left.excerpt
          }),
          rightEvidence: Object.freeze({
            documentId: right.documentId, revision: right.revision, start: right.start, end: right.end, excerpt: right.excerpt
          }),
          status: "candidate-contradiction-not-semantic-proof"
        }));
      }
    }
  }
  return Object.freeze(result.sort((a, b) =>
    a.leftRelationId.localeCompare(b.leftRelationId) || a.rightRelationId.localeCompare(b.rightRelationId)
  ));
}

/** Validates a provenance-bound graph of explicitly annotated narrative relations and events. */
export function buildNarrativeWorldState(
  recordValue: unknown,
  memory: NarrativeCharacterMemory,
  relationValues: readonly NarrativeRelationInput[],
  eventValues: readonly NarrativeEventInput[]
): NarrativeWorldState {
  const record = validateNarrativeSupervisionRecord(recordValue);
  if (memory.storyId !== record.storyId) throw new TypeError("La memoria de personajes pertenece a otra historia.");
  if (!Array.isArray(relationValues) || relationValues.length > 100000 ||
      !Array.isArray(eventValues) || eventValues.length > 100000) {
    throw new RangeError("Relaciones y eventos deben respetar el límite de 100000 elementos.");
  }
  const characters = new Set<string>(memory.characters.map((character) => character.characterId));
  const relationIds = new Set<string>();
  const relations = relationValues.map((raw: NarrativeRelationInput, index: number) => {
    const id = text(raw.relationId, "relationId");
    if (relationIds.has(id)) throw new TypeError("relationId duplicado: " + id);
    relationIds.add(id);
    if (typeof raw.predicate !== "string" || !raw.predicate.trim() || raw.predicate.length > 512) {
      throw new TypeError("predicate debe ser texto no vacío y acotado.");
    }
    if (!characters.has(raw.subjectCharacterId) || !characters.has(raw.objectCharacterId)) {
      throw new TypeError("La relación referencia un personaje desconocido: " + id);
    }
    if (!["supported", "candidate", "uncertain"].includes(raw.status)) {
      throw new TypeError("Estado de relación inválido: " + id);
    }
    if (raw.polarity !== undefined && raw.polarity !== "positive" && raw.polarity !== "negative") {
      throw new TypeError("Polaridad de relación inválida: " + id);
    }
    validateEvidence(record, raw, "relation[" + index + "]");
    return Object.freeze({ ...raw });
  });

  const eventIds = new Set<string>();
  for (const event of eventValues) {
    const id = text(event.eventId, "eventId");
    if (eventIds.has(id)) throw new TypeError("eventId duplicado: " + id);
    eventIds.add(id);
  }
  const events = eventValues.map((raw: NarrativeEventInput, index: number) => {
    text(raw.description, "event.description", 8192);
    if (!Number.isSafeInteger(raw.sequenceIndex) || raw.sequenceIndex < 0) {
      throw new TypeError("sequenceIndex debe ser entero no negativo.");
    }
    if (!Array.isArray(raw.participantCharacterIds) || raw.participantCharacterIds.length === 0 ||
        raw.participantCharacterIds.some((id: string) => !characters.has(id)) ||
        new Set(raw.participantCharacterIds).size !== raw.participantCharacterIds.length) {
      throw new TypeError("Participantes vacíos, duplicados o desconocidos: " + raw.eventId);
    }
    if (!Array.isArray(raw.causedByEventIds) ||
        new Set(raw.causedByEventIds).size !== raw.causedByEventIds.length) {
      throw new TypeError("causedByEventIds debe ser una lista sin duplicados.");
    }
    validateEvidence(record, raw, "event[" + index + "]");
    return Object.freeze({
      ...raw,
      participantCharacterIds: Object.freeze([...raw.participantCharacterIds]),
      causedByEventIds: Object.freeze([...raw.causedByEventIds])
    });
  });

  const byId = new Map<string, NarrativeEventInput>(events.map((event): [string, NarrativeEventInput] => [
    event.eventId, event
  ]));
  const edges: { causeEventId: string; effectEventId: string }[] = [];
  for (const event of events) {
    for (const causeEventId of event.causedByEventIds) {
      const cause = byId.get(causeEventId);
      if (!cause) throw new TypeError("Causa apunta a un evento inexistente: " + causeEventId);
      edges.push(Object.freeze({ causeEventId, effectEventId: event.eventId }));
    }
  }
  // Report graph cycles before checking chronology so cyclic graphs receive the
  // most specific diagnostic even when one of their edges is also out of order.
  assertAcyclic(eventIds, edges);
  for (const edge of edges) {
    const cause = byId.get(edge.causeEventId)!;
    const effect = byId.get(edge.effectEventId)!;
    if (cause.sequenceIndex >= effect.sequenceIndex) {
      throw new TypeError("La causa debe preceder al efecto en la secuencia narrativa: " + edge.causeEventId);
    }
  }
  const chronology = [...events]
    .sort((a, b) => a.sequenceIndex - b.sequenceIndex || a.eventId.localeCompare(b.eventId))
    .map((event) => Object.freeze({
      eventId: event.eventId, sequenceIndex: event.sequenceIndex, documentId: event.documentId
    }));
  return Object.freeze({
    storyId: record.storyId,
    relations: Object.freeze(relations),
    events: Object.freeze(events),
    chronology: Object.freeze(chronology),
    causalEdges: Object.freeze(edges),
    unresolvedRelationCount: relations.filter((relation) => relation.status !== "supported").length,
    relationContradictions: findNarrativeRelationContradictions(relations),
    limitation: "explicitly-annotated-world-state-not-automatic-semantic-understanding"
  });
}
