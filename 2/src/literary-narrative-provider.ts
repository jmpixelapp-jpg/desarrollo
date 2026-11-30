import type { DocumentSnapshot, OperationRequest } from "./contracts.js";
import { validateDocumentSnapshot, validateOperationRequest } from "./evidence.js";
import { discoverVerbatimAssertionRecurrence } from "./entity-mentions.js";

export const NARRATIVE_KNOWLEDGE_BRIDGE_CONTRACT_VERSION = "1.0.0" as const;

export interface NarrativeKnowledgeEnvelope {
  readonly producerArea: "narrative-knowledge";
  readonly contractVersion: typeof NARRATIVE_KNOWLEDGE_BRIDGE_CONTRACT_VERSION;
  readonly projectId: string;
  readonly documentIds: readonly string[];
  readonly payload: Readonly<Record<string, unknown>>;
}

/**
 * Proveedor listo para conectarse a LiteraryOperationExecutor.narrativeProvider.
 * Solo responde a la operación explícita de recurrencia; no inicia análisis por
 * su cuenta para otras solicitudes y no altera los snapshots de origen.
 */
export function provideNarrativeAssertionRecurrence(
  request: OperationRequest,
  documents: readonly DocumentSnapshot[]
): NarrativeKnowledgeEnvelope | undefined {
  validateOperationRequest(request);
  if (request.operation !== "narrative-assertion-recurrence") return undefined;
  if (request.documentIds.length !== 1 || !Array.isArray(documents) || documents.length !== 1) {
    throw new RangeError("La recurrencia de afirmaciones requiere exactamente un documento.");
  }
  const snapshot = documents[0]!;
  validateDocumentSnapshot(snapshot);
  if (snapshot.projectId !== request.projectId ||
      snapshot.documentId !== request.documentIds[0]) {
    throw new RangeError("El snapshot no coincide con el proyecto y documento solicitados.");
  }
  const discovery = discoverVerbatimAssertionRecurrence({
    snapshot,
    ...(request.budgets?.maxItems === undefined
      ? {}
      : { maxReferences: request.budgets.maxItems })
  });
  return Object.freeze({
    producerArea: "narrative-knowledge",
    contractVersion: NARRATIVE_KNOWLEDGE_BRIDGE_CONTRACT_VERSION,
    projectId: snapshot.projectId,
    documentIds: Object.freeze([snapshot.documentId]),
    payload: Object.freeze({ assertionDiscovery: discovery })
  });
}
