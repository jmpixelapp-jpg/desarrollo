import type { DocumentSnapshot } from "./contracts.js";
import {
  MAX_GLOBAL_COHERENCE_LINKS,
  MAX_GLOBAL_COHERENCE_OBSERVATIONS,
  type NarrativeGlobalCoherenceLinkInput,
  type NarrativeGlobalCoherenceObservationInput
} from "./narrative-global-coherence-audit.js";

export const NARRATIVE_GLOBAL_COHERENCE_TRANSPORT_VERSION = "1.0.0" as const;
export const NARRATIVE_GLOBAL_COHERENCE_TRANSPORT_PRODUCER = "literary-host" as const;

/**
 * Sobre serializable que el anfitrión entrega a una operación de coherencia
 * global. No representa una salida automática de Área 2: el anfitrión compone
 * observaciones revisadas y relaciones anotadas de forma explícita.
 */
export interface NarrativeGlobalCoherenceTransport {
  readonly contractVersion: typeof NARRATIVE_GLOBAL_COHERENCE_TRANSPORT_VERSION;
  readonly producerArea: typeof NARRATIVE_GLOBAL_COHERENCE_TRANSPORT_PRODUCER;
  readonly producerId: string;
  readonly projectId: string;
  readonly documentId: string;
  readonly revision: number;
  readonly observations: readonly NarrativeGlobalCoherenceObservationInput[];
  readonly links: readonly NarrativeGlobalCoherenceLinkInput[];
}

export interface AdaptedNarrativeGlobalCoherenceTransport {
  readonly contractVersion: typeof NARRATIVE_GLOBAL_COHERENCE_TRANSPORT_VERSION;
  readonly producerId: string;
  readonly observations: readonly NarrativeGlobalCoherenceObservationInput[];
  readonly links: readonly NarrativeGlobalCoherenceLinkInput[];
}

function requireNonEmptyId(value: unknown, field: string): asserts value is string {
  if (typeof value !== "string" || !value.trim() || value.length > 128) {
    throw new TypeError(field + " debe ser un identificador no vacío de hasta 128 caracteres.");
  }
}

/**
 * Comprueba el sobre de transporte antes de invocar el auditor.
 * La validación semántica y la evidencia exacta permanecen en el auditor global.
 */
export function adaptNarrativeGlobalCoherenceTransport(
  snapshot: DocumentSnapshot,
  input: unknown
): AdaptedNarrativeGlobalCoherenceTransport {
  if (!snapshot || typeof snapshot !== "object") {
    throw new TypeError("Se requiere el snapshot documental resuelto.");
  }
  if (!input || typeof input !== "object" || Array.isArray(input)) {
    throw new TypeError("globalCoherence debe ser un DTO de transporte.");
  }
  const dto = input as Record<string, unknown>;
  if (dto.contractVersion !== NARRATIVE_GLOBAL_COHERENCE_TRANSPORT_VERSION) {
    throw new RangeError("globalCoherence.contractVersion no es compatible; se requiere 1.0.0.");
  }
  if (dto.producerArea !== NARRATIVE_GLOBAL_COHERENCE_TRANSPORT_PRODUCER) {
    throw new TypeError("globalCoherence.producerArea debe ser literary-host.");
  }
  requireNonEmptyId(dto.producerId, "globalCoherence.producerId");
  if (dto.projectId !== snapshot.projectId ||
      dto.documentId !== snapshot.documentId ||
      dto.revision !== snapshot.revision) {
    throw new RangeError("globalCoherence no coincide con el proyecto, documento y revisión del snapshot.");
  }
  if (!Array.isArray(dto.observations) ||
      dto.observations.length > MAX_GLOBAL_COHERENCE_OBSERVATIONS) {
    throw new RangeError("globalCoherence.observations debe ser una lista de hasta " +
      MAX_GLOBAL_COHERENCE_OBSERVATIONS + " elementos.");
  }
  if (!Array.isArray(dto.links) || dto.links.length > MAX_GLOBAL_COHERENCE_LINKS) {
    throw new RangeError("globalCoherence.links debe ser una lista de hasta " +
      MAX_GLOBAL_COHERENCE_LINKS + " elementos.");
  }
  return Object.freeze({
    contractVersion: NARRATIVE_GLOBAL_COHERENCE_TRANSPORT_VERSION,
    producerId: dto.producerId,
    observations: dto.observations as readonly NarrativeGlobalCoherenceObservationInput[],
    links: dto.links as readonly NarrativeGlobalCoherenceLinkInput[]
  });
}
