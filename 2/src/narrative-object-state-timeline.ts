import type { DocumentSnapshot } from "./contracts.js";
import {
  validateNarrativeObjectEventBatch,
  type NarrativeObjectEventCandidate,
  type NarrativeObjectEventKind
} from "./narrative-object-events.js";

export const NARRATIVE_OBJECT_STATE_TIMELINE_CONTRACT_VERSION = "0.1.0";
export const MAX_NARRATIVE_OBJECT_STATE_BATCHES = 1_000;
export const MAX_NARRATIVE_OBJECT_STATE_EVENTS = 100_000;

export type NarrativeObjectExistenceState = "unknown" | "present" | "lost" | "destroyed";
export type NarrativeObjectConditionState = "unknown" | "damaged" | "repaired";
export type NarrativeObjectEventReplayStatus = "applied" | "ambiguous" | "conflict";
export type NarrativeObjectStateConflictCode =
  | "same-chronology-order"
  | "holder-origin-mismatch"
  | "location-origin-mismatch"
  | "event-after-destruction"
  | "duplicate-introduction";

export type NarrativeObjectStateField = "existence" | "condition" | "holder" | "location";

export interface NarrativeObjectStateSnapshot {
  readonly uncertainFields: readonly NarrativeObjectStateField[];
  readonly existence: NarrativeObjectExistenceState;
  readonly condition: NarrativeObjectConditionState;
  readonly holderKnown: boolean;
  readonly holderCharacterId: string | null;
  readonly locationKnown: boolean;
  readonly locationId: string | null;
}

export interface NarrativeObjectStateEventResult {
  readonly eventId: string;
  readonly eventKind: NarrativeObjectEventKind;
  readonly timelineId: string;
  readonly chronologyOrder: number;
  readonly documentId: string;
  readonly revision: number;
  readonly status: NarrativeObjectEventReplayStatus;
  readonly conflicts: readonly NarrativeObjectStateConflictCode[];
  readonly before: NarrativeObjectStateSnapshot;
  readonly after: NarrativeObjectStateSnapshot;
  readonly evidence: NarrativeObjectEventCandidate["evidence"];
}

export interface NarrativeObjectTimeline {
  readonly objectId: string;
  readonly timelineId: string;
  readonly events: readonly NarrativeObjectStateEventResult[];
  readonly finalState: NarrativeObjectStateSnapshot;
}

export interface NarrativeObjectStateTimelineResult {
  readonly contractVersion: typeof NARRATIVE_OBJECT_STATE_TIMELINE_CONTRACT_VERSION;
  readonly projectId: string;
  readonly documentCount: number;
  readonly eventCount: number;
  readonly appliedEventCount: number;
  readonly ambiguousEventCount: number;
  readonly conflictingEventCount: number;
  readonly timelines: readonly NarrativeObjectTimeline[];
  readonly limitation: "reviewed-explicit-object-events-only-no-character-or-causal-inference";
}

interface ValidatedEvent {
  readonly documentId: string;
  readonly revision: number;
  readonly event: NarrativeObjectEventCandidate;
}

function emptyState(): NarrativeObjectStateSnapshot {
  return Object.freeze({
    uncertainFields: Object.freeze([]),
    existence: "unknown",
    condition: "unknown",
    holderKnown: false,
    holderCharacterId: null,
    locationKnown: false,
    locationId: null
  });
}

function freezeState(state: {
  existence: NarrativeObjectExistenceState;
  condition: NarrativeObjectConditionState;
  holderKnown: boolean;
  holderCharacterId: string | null;
  locationKnown: boolean;
  locationId: string | null;
  uncertainFields: readonly NarrativeObjectStateField[];
}): NarrativeObjectStateSnapshot {
  return Object.freeze({ ...state, uncertainFields: Object.freeze([...state.uncertainFields]) });
}

function markUncertain(state: NarrativeObjectStateSnapshot, fields: readonly NarrativeObjectStateField[]): NarrativeObjectStateSnapshot {
  return freezeState({ ...state, uncertainFields: [...new Set([...state.uncertainFields, ...fields])] });
}

function resolveUncertain(state: NarrativeObjectStateSnapshot, fields: readonly NarrativeObjectStateField[]): NarrativeObjectStateSnapshot {
  const resolved = new Set(fields);
  return freezeState({ ...state, uncertainFields: state.uncertainFields.filter(field => !resolved.has(field)) });
}

function affectedFields(event: NarrativeObjectEventCandidate): NarrativeObjectStateField[] {
  switch (event.eventKind) {
    case "introduced":
    case "found":
      return ["existence", ...(event.holderCharacterId ? ["holder" as const] : []), ...(event.locationId ? ["location" as const] : [])];
    case "transferred": return ["holder"];
    case "moved": return ["location"];
    case "lost": return ["existence", "holder"];
    case "damaged":
    case "repaired": return ["condition"];
    case "destroyed": return ["existence"];
    case "unknown": return ["existence", "condition", "holder", "location"];
    case "used": return [];
  }
}

/**
 * Replays only explicitly reviewed object events. It does not infer missing
 * participants, chronology between tied events, character identity, or causes.
 * Conflicting transitions are surfaced and never silently applied.
 */
export function buildNarrativeObjectStateTimelines(input: {
  readonly projectId: string;
  readonly batches: readonly {
    readonly snapshot: DocumentSnapshot;
    readonly events: readonly NarrativeObjectEventCandidate[];
  }[];
}): NarrativeObjectStateTimelineResult {
  if (!input || typeof input !== "object" ||
      typeof input.projectId !== "string" || !input.projectId.trim() || input.projectId.length > 256) {
    throw new TypeError("projectId debe identificar el proyecto narrativo.");
  }
  if (!Array.isArray(input.batches) || input.batches.length < 1 ||
      input.batches.length > MAX_NARRATIVE_OBJECT_STATE_BATCHES) {
    throw new RangeError("batches debe contener entre 1 y 1000 documentos.");
  }

  const seenDocuments = new Set<string>();
  const events: ValidatedEvent[] = [];
  for (const batchInput of input.batches) {
    if (!batchInput || !batchInput.snapshot || batchInput.snapshot.projectId !== input.projectId) {
      throw new Error("Todos los snapshots deben pertenecer al proyecto narrativo esperado.");
    }
    const documentKey = JSON.stringify([batchInput.snapshot.documentId, batchInput.snapshot.revision]);
    if (seenDocuments.has(documentKey)) {
      throw new Error("No se permiten lotes duplicados para el mismo documento y revisión.");
    }
    seenDocuments.add(documentKey);
    const batch = validateNarrativeObjectEventBatch(batchInput);
    for (const event of batch.events) {
      events.push({ documentId: batch.documentId, revision: batch.revision, event });
      if (events.length > MAX_NARRATIVE_OBJECT_STATE_EVENTS) {
        throw new RangeError("La reconstrucción supera 100000 eventos.");
      }
    }
  }

  const grouped = new Map<string, ValidatedEvent[]>();
  for (const item of events) {
    const key = JSON.stringify([item.event.objectId, item.event.timelineId]);
    const group = grouped.get(key);
    if (group) group.push(item);
    else grouped.set(key, [item]);
  }

  const timelines: NarrativeObjectTimeline[] = [];
  let appliedEventCount = 0;
  let ambiguousEventCount = 0;
  let conflictingEventCount = 0;

  for (const [key, group] of grouped) {
    const [objectId, timelineId] = JSON.parse(key) as [string, string];
    group.sort((left, right) =>
      left.event.chronologyOrder - right.event.chronologyOrder ||
      left.documentId.localeCompare(right.documentId) ||
      left.event.eventId.localeCompare(right.event.eventId));

    const orderCounts = new Map<number, number>();
    for (const item of group) {
      orderCounts.set(item.event.chronologyOrder, (orderCounts.get(item.event.chronologyOrder) ?? 0) + 1);
    }

    let state = emptyState();
    const replayed: NarrativeObjectStateEventResult[] = [];
    for (const item of group) {
      const event = item.event;
      const before = state;
      const conflicts: NarrativeObjectStateConflictCode[] = [];
      let status: NarrativeObjectEventReplayStatus = "applied";

      if (event.status === "ambiguous") {
        status = "ambiguous";
      } else if ((orderCounts.get(event.chronologyOrder) ?? 0) > 1) {
        status = "conflict";
        conflicts.push("same-chronology-order");
      } else if (state.existence === "destroyed" &&
          event.eventKind !== "destroyed" && event.eventKind !== "unknown") {
        status = "conflict";
        conflicts.push("event-after-destruction");
      } else if (event.eventKind === "introduced" && state.existence === "present" && !state.uncertainFields.includes("existence")) {
        status = "conflict";
        conflicts.push("duplicate-introduction");
      } else if (event.eventKind === "transferred" && state.holderKnown && !state.uncertainFields.includes("holder") &&
          state.holderCharacterId !== event.fromHolderCharacterId) {
        status = "conflict";
        conflicts.push("holder-origin-mismatch");
      } else if (event.eventKind === "moved" && state.locationKnown && !state.uncertainFields.includes("location") &&
          state.locationId !== event.fromLocationId) {
        status = "conflict";
        conflicts.push("location-origin-mismatch");
      }

      if (status === "applied") {
        const next = {
          existence: state.existence,
          condition: state.condition,
          holderKnown: state.holderKnown,
          holderCharacterId: state.holderCharacterId,
          locationKnown: state.locationKnown,
          locationId: state.locationId,
          uncertainFields: state.uncertainFields
        };
        switch (event.eventKind) {
          case "introduced":
          case "found":
            next.existence = "present";
            if (event.holderCharacterId !== undefined) {
              next.holderKnown = true;
              next.holderCharacterId = event.holderCharacterId;
            }
            if (event.locationId !== undefined) {
              next.locationKnown = true;
              next.locationId = event.locationId;
            }
            break;
          case "transferred":
            next.holderKnown = true;
            next.holderCharacterId = event.toHolderCharacterId!;
            break;
          case "moved":
            next.locationKnown = true;
            next.locationId = event.toLocationId!;
            break;
          case "lost":
            next.existence = "lost";
            next.holderKnown = false;
            next.holderCharacterId = null;
            break;
          case "damaged":
            next.condition = "damaged";
            break;
          case "repaired":
            next.condition = "repaired";
            break;
          case "destroyed":
            next.existence = "destroyed";
            break;
          case "used":
          case "unknown":
            break;
        }
        state = freezeState(next);
        state = resolveUncertain(state, affectedFields(event));
        appliedEventCount += 1;
      } else if (status === "ambiguous") {
        state = markUncertain(state, affectedFields(event));
        ambiguousEventCount += 1;
      } else {
        state = markUncertain(state, conflicts.includes("holder-origin-mismatch") ? ["holder"]
          : conflicts.includes("location-origin-mismatch") ? ["location"]
            : conflicts.includes("same-chronology-order") ? affectedFields(event)
              : ["existence"]);
        conflictingEventCount += 1;
      }

      replayed.push(Object.freeze({
        eventId: event.eventId,
        eventKind: event.eventKind,
        timelineId: event.timelineId,
        chronologyOrder: event.chronologyOrder,
        documentId: item.documentId,
        revision: item.revision,
        status,
        conflicts: Object.freeze(conflicts),
        before,
        after: state,
        evidence: event.evidence
      }));
    }
    timelines.push(Object.freeze({
      objectId,
      timelineId,
      events: Object.freeze(replayed),
      finalState: state
    }));
  }

  timelines.sort((left, right) =>
    left.objectId.localeCompare(right.objectId) || left.timelineId.localeCompare(right.timelineId));

  return Object.freeze({
    contractVersion: NARRATIVE_OBJECT_STATE_TIMELINE_CONTRACT_VERSION,
    projectId: input.projectId,
    documentCount: seenDocuments.size,
    eventCount: events.length,
    appliedEventCount,
    ambiguousEventCount,
    conflictingEventCount,
    timelines: Object.freeze(timelines),
    limitation: "reviewed-explicit-object-events-only-no-character-or-causal-inference"
  });
}

export interface NarrativeObjectStateQuery {
  readonly objectId: string;
  readonly timelineId: string;
  readonly requireCertainFields?: readonly NarrativeObjectStateField[];
  readonly includeEvents?: boolean;
}

export interface NarrativeObjectStateQueryResult {
  readonly projectId: string;
  readonly objectId: string;
  readonly timelineId: string;
  readonly state: NarrativeObjectStateSnapshot;
  readonly certainty: "certain" | "uncertain";
  readonly uncertainRequiredFields: readonly NarrativeObjectStateField[];
  readonly satisfiesCertaintyRequirement: boolean;
  readonly events: readonly NarrativeObjectStateEventResult[];
  readonly limitation: "reviewed-explicit-object-events-only-no-character-or-causal-inference";
}

/**
 * Reads one explicitly reconstructed object timeline. Uncertainty is returned
 * as data and is never converted into a guessed state or silently filtered out.
 */
export function queryNarrativeObjectState(
  result: NarrativeObjectStateTimelineResult,
  query: NarrativeObjectStateQuery
): NarrativeObjectStateQueryResult | null {
  if (!result || typeof result !== "object" ||
      result.contractVersion !== NARRATIVE_OBJECT_STATE_TIMELINE_CONTRACT_VERSION ||
      !Array.isArray(result.timelines) ||
      result.timelines.length > MAX_NARRATIVE_OBJECT_STATE_EVENTS) {
    throw new TypeError("Se requiere un resultado válido de estado narrativo.");
  }
  if (typeof result.projectId !== "string" || !result.projectId.trim() ||
      result.projectId.length > 256) {
    throw new TypeError("El resultado no conserva un projectId válido.");
  }
  if (!query || typeof query !== "object") throw new TypeError("query es obligatorio.");
  const objectId = boundedObjectStateId(query.objectId, "objectId");
  const timelineId = boundedObjectStateId(query.timelineId, "timelineId");
  if (query.includeEvents !== undefined && typeof query.includeEvents !== "boolean") {
    throw new TypeError("includeEvents debe ser booleano.");
  }
  const required = query.requireCertainFields ?? [];
  const allowedFields: readonly NarrativeObjectStateField[] = ["existence", "condition", "holder", "location"];
  if (!Array.isArray(required) || required.length > allowedFields.length ||
      required.some(field => !allowedFields.includes(field)) ||
      new Set(required).size !== required.length) {
    throw new TypeError("requireCertainFields contiene campos duplicados o no admitidos.");
  }
  const timeline = result.timelines.find(item =>
    item.objectId === objectId && item.timelineId === timelineId);
  if (!timeline) return null;
  validateNarrativeObjectStateSnapshot(timeline.finalState, "estado final");
  if (!Array.isArray(timeline.events) || timeline.events.length > MAX_NARRATIVE_OBJECT_STATE_EVENTS) {
    throw new TypeError("La timeline contiene eventos inválidos.");
  }
  const seenEventIds = new Set<string>();
  for (const event of timeline.events) {
    if (!event || typeof event !== "object" ||
        event.timelineId !== timelineId ||
        !Number.isSafeInteger(event.chronologyOrder) || event.chronologyOrder < 0 ||
        !["applied", "ambiguous", "conflict"].includes(event.status) ||
        !["introduced", "found", "transferred", "moved", "lost", "damaged", "repaired", "destroyed", "used", "unknown"].includes(event.eventKind) ||
        !Array.isArray(event.conflicts)) {
      throw new TypeError("La timeline contiene un evento inconsistente.");
    }
    boundedObjectStateId(event.eventId, "event.eventId");
    boundedObjectStateId(event.documentId, "event.documentId");
    if (!Number.isSafeInteger(event.revision) || event.revision < 0 || seenEventIds.has(event.eventId)) {
      throw new TypeError("La timeline contiene una revisión o ID de evento inconsistente.");
    }
    seenEventIds.add(event.eventId);
    validateNarrativeObjectStateSnapshot(event.before, "estado anterior del evento");
    validateNarrativeObjectStateSnapshot(event.after, "estado posterior del evento");
  }
  const state = Object.freeze({
    ...timeline.finalState,
    uncertainFields: Object.freeze([...timeline.finalState.uncertainFields])
  });
  const unknownFields = allowedFields.filter(field =>
    state.uncertainFields.includes(field) ||
    (field === "existence" && state.existence === "unknown") ||
    (field === "condition" && state.condition === "unknown") ||
    (field === "holder" && !state.holderKnown) ||
    (field === "location" && !state.locationKnown)
  );
  const uncertainRequiredFields = Object.freeze(
    required.filter(field => unknownFields.includes(field))
  );
  const certainty = unknownFields.length === 0 ? "certain" : "uncertain";
  const events = query.includeEvents === false
    ? Object.freeze([])
    : Object.freeze(timeline.events.map(event => Object.freeze({ ...event })));
  return Object.freeze({
    projectId: result.projectId,
    objectId,
    timelineId,
    state,
    certainty,
    uncertainRequiredFields,
    satisfiesCertaintyRequirement: uncertainRequiredFields.length === 0,
    events,
    limitation: "reviewed-explicit-object-events-only-no-character-or-causal-inference"
  });
}

function boundedObjectStateId(value: unknown, label: string): string {
  if (typeof value !== "string" || !value.trim() || value !== value.trim() || value.length > 256) {
    throw new TypeError(label + " debe ser un identificador no vacío de hasta 256 unidades.");
  }
  return value;
}

function validateNarrativeObjectStateSnapshot(
  value: NarrativeObjectStateSnapshot,
  label: string
): void {
  const allowedFields: readonly NarrativeObjectStateField[] = ["existence", "condition", "holder", "location"];
  if (!value || typeof value !== "object" || !Array.isArray(value.uncertainFields) ||
      value.uncertainFields.length > allowedFields.length ||
      value.uncertainFields.some(field => !allowedFields.includes(field)) ||
      new Set(value.uncertainFields).size !== value.uncertainFields.length ||
      !["unknown", "present", "lost", "destroyed"].includes(value.existence) ||
      !["unknown", "damaged", "repaired"].includes(value.condition) ||
      typeof value.holderKnown !== "boolean" ||
      typeof value.locationKnown !== "boolean" ||
      (value.holderKnown
        ? typeof value.holderCharacterId !== "string" || !value.holderCharacterId
        : value.holderCharacterId !== null) ||
      (value.locationKnown
        ? typeof value.locationId !== "string" || !value.locationId
        : value.locationId !== null)) {
    throw new TypeError("La timeline contiene " + label + " inválido.");
  }
}
