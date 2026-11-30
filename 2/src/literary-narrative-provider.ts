import type { DocumentSnapshot, OperationRequest } from "./contracts.js";
import { validateDocumentSnapshot, validateOperationRequest } from "./evidence.js";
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
      request.operation !== ASSERTION_RECURRENCE_OPERATION) return undefined;

  const snapshot = requireSingleSnapshot(request, documents);
  let payload: Readonly<Record<string, unknown>>;
  if (request.operation === ASSERTION_RECURRENCE_OPERATION) {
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
