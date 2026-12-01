import type { DocumentSnapshot, OperationRequest } from "./contracts.js";
import {
  discoverNarrativeObjectEventMentions,
  reviewNarrativeObjectEventMentions,
  MAX_OBJECT_EVENT_MENTION_CANDIDATES,
  MAX_OBJECT_CATALOG_ITEMS,
  MAX_OBJECT_ACTION_LEXICON_ITEMS,
  MAX_OBJECT_NAME_UNITS,
  MAX_OBJECT_ACTION_PHRASE_UNITS,
  MAX_OBJECT_EVENT_CONTEXT_MARKERS,
  type NarrativeObjectCatalogEntry,
  type NarrativeObjectActionLexiconEntry,
  type NarrativeObjectContextMarkerEntry,
  type NarrativeObjectEventReviewDecision
} from "./narrative-object-event-mentions.js";
import { discoverSharedSubjectCandidates } from "./shared-subject-candidates.js";
import { discoverNarrativeActionRelationCandidates } from "./narrative-action-relation-candidates.js";
import { validateDocumentSnapshot, validateOperationRequest } from "./evidence.js";
import { normalizeProjectLookupKey } from "./project-unicode-view.js";
import {
  discoverEntityMentions,
  discoverVerbatimAssertionRecurrence,
  MAX_ENTITY_CATALOG_ITEMS,
  MAX_ENTITY_ALIASES_PER_ENTITY,
  MAX_ENTITY_NAME_UNITS,
  MAX_ENTITY_MENTIONS,
  type NarrativeEntityCatalogEntry
} from "./entity-mentions.js";

export const NARRATIVE_KNOWLEDGE_BRIDGE_CONTRACT_VERSION = "1.0.0" as const;

export interface NarrativeKnowledgeEnvelope {
  readonly producerArea: "narrative-knowledge";
  readonly contractVersion: typeof NARRATIVE_KNOWLEDGE_BRIDGE_CONTRACT_VERSION;
  readonly projectId: string;
  readonly documentIds: readonly string[];
  readonly payload: Readonly<Record<string, unknown>>;
}

const ENTITY_RECURRENCE_OPERATION = "narrative-entity-recurrence";
const ASSERTION_RECURRENCE_OPERATION = "narrative-assertion-recurrence";
const OBJECT_EVENT_MENTION_OPERATION = "narrative-object-event-mentions";
const OBJECT_EVENT_REVIEW_OPERATION = "narrative-object-event-review";
const ACTION_RELATION_OPERATION = "narrative-action-relations";


function readObjectCatalog(value: unknown, projectId: string): readonly NarrativeObjectCatalogEntry[] {
  if (!Array.isArray(value) || value.length > MAX_OBJECT_CATALOG_ITEMS) {
    throw new TypeError("options.objectCatalog debe ser una lista acotada de objetos.");
  }
  const ids = new Set<string>();
  return Object.freeze(value.map((item, index) => {
    if (!item || typeof item !== "object" || Array.isArray(item)) {
      throw new TypeError("options.objectCatalog[" + index + "] debe ser un objeto.");
    }
    const object = item as Record<string, unknown>;
    if (object.projectId !== projectId ||
        typeof object.id !== "string" || !object.id.trim() ||
        typeof object.canonicalName !== "string" || !object.canonicalName.trim() ||
        object.canonicalName.length > MAX_OBJECT_NAME_UNITS) {
      throw new TypeError("options.objectCatalog[" + index + "] contiene datos inválidos o de otro proyecto.");
    }
    if (ids.has(object.id as string)) throw new TypeError("options.objectCatalog contiene IDs duplicados.");
    ids.add(object.id as string);
    const aliases = object.aliases;
    if (aliases !== undefined && (!Array.isArray(aliases) || aliases.length > 100 ||
        aliases.some(alias => typeof alias !== "string" || !alias.trim() ||
          alias.length > MAX_OBJECT_NAME_UNITS))) {
      throw new TypeError("options.objectCatalog[" + index + "].aliases es inválido.");
    }
    return Object.freeze({
      projectId,
      id: object.id as string,
      canonicalName: object.canonicalName as string,
      ...(aliases === undefined ? {} : { aliases: Object.freeze([...(aliases as string[])]) })
    });
  }));
}

function readObjectActionLexicon(value: unknown): readonly NarrativeObjectActionLexiconEntry[] {
  if (!Array.isArray(value) || value.length > MAX_OBJECT_ACTION_LEXICON_ITEMS) {
    throw new TypeError("options.objectActionLexicon debe ser una lista acotada.");
  }
  return Object.freeze(value.map((item, index) => {
    if (!item || typeof item !== "object" || Array.isArray(item)) {
      throw new TypeError("options.objectActionLexicon[" + index + "] debe ser un objeto.");
    }
    const entry = item as Record<string, unknown>;
    if (typeof entry.phrase !== "string" || !entry.phrase.trim() ||
        entry.phrase.length > MAX_OBJECT_ACTION_PHRASE_UNITS ||
        typeof entry.eventKind !== "string") {
      throw new TypeError("options.objectActionLexicon[" + index + "] es inválido.");
    }
    return Object.freeze({
      phrase: entry.phrase,
      eventKind: entry.eventKind
    }) as NarrativeObjectActionLexiconEntry;
  }));
}


function readObjectContextMarkers(value: unknown, language: string): readonly NarrativeObjectContextMarkerEntry[] {
  if (value === undefined) return Object.freeze([]);
  if (!Array.isArray(value) || value.length > MAX_OBJECT_EVENT_CONTEXT_MARKERS) {
    throw new TypeError("options.objectEventContextMarkers debe ser una lista acotada.");
  }
  const seen = new Set<string>();
  return Object.freeze(value.map((item, index) => {
    if (!item || typeof item !== "object" || Array.isArray(item)) {
      throw new TypeError("options.objectEventContextMarkers[" + index + "] debe ser un objeto.");
    }
    const marker = item as Record<string, unknown>;
    if (typeof marker.phrase !== "string" || !marker.phrase.trim() ||
        marker.phrase !== marker.phrase.trim() || marker.phrase.length > MAX_OBJECT_ACTION_PHRASE_UNITS ||
        !["negation", "modality", "conditional", "reported"].includes(String(marker.kind))) {
      throw new TypeError("options.objectEventContextMarkers[" + index + "] es inválido.");
    }
    const key = marker.kind + ":" + normalizeProjectLookupKey(marker.phrase, { language });
    if (seen.has(key)) throw new TypeError("options.objectEventContextMarkers contiene duplicados.");
    seen.add(key);
    return Object.freeze({
      phrase: marker.phrase,
      kind: marker.kind
    }) as NarrativeObjectContextMarkerEntry;
  }));
}

function readObjectEventReviewDecisions(value: unknown): readonly NarrativeObjectEventReviewDecision[] {
  if (!Array.isArray(value) || value.length > MAX_OBJECT_EVENT_MENTION_CANDIDATES) {
    throw new TypeError("options.objectEventReviewDecisions debe ser una lista densa y acotada.");
  }
  const allowedKeys = new Set([
    "candidateId", "outcome", "timelineId", "chronologyOrder",
    "holderCharacterId", "locationId", "fromHolderCharacterId",
    "toHolderCharacterId", "fromLocationId", "toLocationId"
  ]);
  return Object.freeze(value.map((raw, index) => {
    if (!raw || typeof raw !== "object" || Array.isArray(raw)) {
      throw new TypeError("options.objectEventReviewDecisions[" + index + "] debe ser un objeto.");
    }
    const decision = raw as Record<string, unknown>;
    if (Object.keys(decision).some(key => !allowedKeys.has(key)) ||
        typeof decision.candidateId !== "string" || !decision.candidateId.trim() ||
        decision.candidateId.length > 2_048 ||
        (decision.outcome !== "confirmed" && decision.outcome !== "rejected")) {
      throw new TypeError("options.objectEventReviewDecisions[" + index + "] contiene campos desconocidos o datos inválidos.");
    }
    for (const key of [
      "timelineId", "holderCharacterId", "locationId", "fromHolderCharacterId",
      "toHolderCharacterId", "fromLocationId", "toLocationId"
    ] as const) {
      const value = decision[key];
      if (value !== undefined &&
          (typeof value !== "string" || !value.trim() || value.length > 256)) {
        throw new TypeError("options.objectEventReviewDecisions[" + index + "]." + key + " es inválido.");
      }
    }
    if (decision.chronologyOrder !== undefined &&
        (!Number.isSafeInteger(decision.chronologyOrder) || (decision.chronologyOrder as number) < 0)) {
      throw new TypeError("options.objectEventReviewDecisions[" + index + "].chronologyOrder es inválido.");
    }
    return Object.freeze({ ...decision }) as unknown as NarrativeObjectEventReviewDecision;
  }));
}

function requireSingleSnapshot(
  request: OperationRequest,
  documents: readonly DocumentSnapshot[]
): DocumentSnapshot {
  if (request.documentIds.length !== 1 || !Array.isArray(documents) || documents.length !== 1) {
    throw new RangeError("La operación narrativa actual requiere exactamente un documento.");
  }
  const snapshot = documents[0]!;
  validateDocumentSnapshot(snapshot);
  if (snapshot.projectId !== request.projectId ||
      snapshot.documentId !== request.documentIds[0]) {
    throw new RangeError("El snapshot no coincide con el proyecto y documento solicitados.");
  }
  return snapshot;
}

function readEntityCatalog(value: unknown, projectId: string): readonly NarrativeEntityCatalogEntry[] {
  if (!Array.isArray(value) || value.length > MAX_ENTITY_CATALOG_ITEMS) {
    throw new TypeError("options.entityCatalog debe ser una lista acotada de entidades.");
  }
  const ids = new Set<string>();
  return Object.freeze(value.map((item, index) => {
    if (!item || typeof item !== "object" || Array.isArray(item)) {
      throw new TypeError("options.entityCatalog[" + index + "] debe ser un objeto.");
    }
    const entity = item as Record<string, unknown>;
    for (const key of ["id", "kind", "canonicalName"] as const) {
      if (typeof entity[key] !== "string" || !entity[key].trim() ||
          entity[key].length > MAX_ENTITY_NAME_UNITS) {
        throw new TypeError("options.entityCatalog[" + index + "]." + key + " es inválido.");
      }
    }
    if (entity.projectId !== projectId) {
      throw new RangeError("El catálogo contiene una entidad de otro proyecto.");
    }
    const id = entity.id as string;
    if (ids.has(id)) throw new TypeError("options.entityCatalog contiene IDs duplicados.");
    ids.add(id);
    const aliases = entity.aliases;
    if (aliases !== undefined && (!Array.isArray(aliases) ||
        aliases.length > MAX_ENTITY_ALIASES_PER_ENTITY ||
        aliases.some(alias => typeof alias !== "string" || !alias.trim() ||
          alias.length > MAX_ENTITY_NAME_UNITS))) {
      throw new TypeError("options.entityCatalog[" + index + "].aliases es inválido.");
    }
    return Object.freeze({
      projectId,
      id,
      kind: entity.kind as string,
      canonicalName: entity.canonicalName as string,
      ...(aliases === undefined ? {} : { aliases: Object.freeze([...(aliases as string[])]) })
    });
  }));
}

/**
 * Proveedor común compatible con LiteraryOperationExecutor.narrativeProvider.
 * Selecciona únicamente el productor correspondiente a la operación explícita.
 * Los datos de catálogo de entidades llegan por options.entityCatalog; nunca se
 * inventan identidades a partir del texto.
 */
export function provideNarrativeKnowledge(
  request: OperationRequest,
  documents: readonly DocumentSnapshot[]
): NarrativeKnowledgeEnvelope | undefined {
  validateOperationRequest(request);
  if (request.operation !== ENTITY_RECURRENCE_OPERATION &&
      request.operation !== ASSERTION_RECURRENCE_OPERATION &&
      request.operation !== OBJECT_EVENT_MENTION_OPERATION &&
      request.operation !== OBJECT_EVENT_REVIEW_OPERATION &&
      request.operation !== ACTION_RELATION_OPERATION) return undefined;

  const snapshot = requireSingleSnapshot(request, documents);
  let payload: Readonly<Record<string, unknown>>;
  if (request.operation === OBJECT_EVENT_MENTION_OPERATION ||
      request.operation === OBJECT_EVENT_REVIEW_OPERATION ||
      request.operation === ACTION_RELATION_OPERATION) {
    const objects = readObjectCatalog(request.options?.objectCatalog, request.projectId);
    const actionLexicon = readObjectActionLexicon(request.options?.objectActionLexicon);
    const contextMarkers = readObjectContextMarkers(request.options?.objectEventContextMarkers, snapshot.language);
    const maxCandidates = request.budgets?.maxItems;
    if (maxCandidates !== undefined &&
        (!Number.isSafeInteger(maxCandidates) || maxCandidates < 1 || maxCandidates > 5_000)) {
      throw new RangeError("budgets.maxItems está fuera del presupuesto de candidatos de eventos de objetos.");
    }
    const discovery = discoverNarrativeObjectEventMentions({
      snapshot, objects, actionLexicon, contextMarkers,
      ...(maxCandidates === undefined ? {} : { maxCandidates })
    });
    if (request.operation === OBJECT_EVENT_MENTION_OPERATION) {
      payload = Object.freeze({ objectEventMentionDiscovery: discovery });
    } else if (request.operation === OBJECT_EVENT_REVIEW_OPERATION) {
      const decisions = readObjectEventReviewDecisions(request.options?.objectEventReviewDecisions);
      const objectEventReview = reviewNarrativeObjectEventMentions({
        snapshot,
        discovery,
        decisions
      });
      payload = Object.freeze({
        objectEventMentionDiscovery: discovery,
        objectEventReview
      });
    } else {
      const entities = readEntityCatalog(request.options?.entityCatalog, request.projectId);
      const sharedSubjectDiscovery = discoverSharedSubjectCandidates({
        snapshot,
        entities,
        ...(maxCandidates === undefined
          ? {}
          : { maxCandidates: Math.min(maxCandidates, 3_000) })
      });
      const actionRelationDiscovery = discoverNarrativeActionRelationCandidates({
        snapshot,
        objectDiscovery: discovery,
        sharedSubjectDiscovery,
        ...(maxCandidates === undefined ? {} : { maxCandidates })
      });
      payload = Object.freeze({
        objectEventMentionDiscovery: discovery,
        sharedSubjectDiscovery,
        actionRelationDiscovery
      });
    }
  } else if (request.operation === ASSERTION_RECURRENCE_OPERATION) {
    const discovery = discoverVerbatimAssertionRecurrence({
      snapshot,
      ...(request.budgets?.maxItems === undefined
        ? {}
        : { maxReferences: request.budgets.maxItems })
    });
    payload = Object.freeze({ assertionDiscovery: discovery });
  } else {
    const entities = readEntityCatalog(request.options?.entityCatalog, request.projectId);
    const maxMentions = request.budgets?.maxItems;
    if (maxMentions !== undefined &&
        (!Number.isSafeInteger(maxMentions) || maxMentions < 1 || maxMentions > MAX_ENTITY_MENTIONS)) {
      throw new RangeError("budgets.maxItems está fuera del presupuesto de menciones.");
    }
    const discovery = discoverEntityMentions({
      snapshot,
      entities,
      ...(maxMentions === undefined ? {} : { maxMentions })
    });
    payload = Object.freeze({ entityMentionDiscovery: discovery });
  }

  return Object.freeze({
    producerArea: "narrative-knowledge",
    contractVersion: NARRATIVE_KNOWLEDGE_BRIDGE_CONTRACT_VERSION,
    projectId: snapshot.projectId,
    documentIds: Object.freeze([snapshot.documentId]),
    payload
  });
}

/** Compatibilidad explícita para consumidores que solo necesitan recurrencia de afirmaciones. */
export function provideNarrativeAssertionRecurrence(
  request: OperationRequest,
  documents: readonly DocumentSnapshot[]
): NarrativeKnowledgeEnvelope | undefined {
  validateOperationRequest(request);
  if (request.operation !== ASSERTION_RECURRENCE_OPERATION) return undefined;
  return provideNarrativeKnowledge(request, documents);
}
