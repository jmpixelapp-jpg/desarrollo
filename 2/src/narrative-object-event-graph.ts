import type { DocumentSnapshot, TextEvidence } from "./contracts.js";
import { validateDocumentSnapshot, validateTextEvidence } from "./evidence.js";
import type { NarrativeObjectEventReviewResult } from "./narrative-object-event-mentions.js";
import {
  NARRATIVE_OBJECT_EVENT_CONTRACT_VERSION,
  NARRATIVE_OBJECT_EVENT_KINDS,
  validateNarrativeObjectEventBatch,
  type NarrativeObjectEventKind
} from "./narrative-object-events.js";

export const NARRATIVE_OBJECT_EVENT_GRAPH_MODULE_VERSION = "0.1.0" as const;
export const NARRATIVE_OBJECT_EVENT_GRAPH_PROJECTION_CONTRACT_VERSION = "1.0.0" as const;
export const NARRATIVE_OBJECT_EVENT_GRAPH_AGGREGATION_CONTRACT_VERSION = "1.0.0" as const;

export const DEFAULT_NARRATIVE_OBJECT_EVENT_GRAPH_EVENTS = 1_000;
export const MAX_NARRATIVE_OBJECT_EVENT_GRAPH_EVENTS = 5_000;
export const MAX_NARRATIVE_OBJECT_EVENT_GRAPH_DOCUMENTS = 1_000;
export const MAX_NARRATIVE_OBJECT_EVENT_GRAPH_NODES = 50_000;
export const MAX_NARRATIVE_OBJECT_EVENT_GRAPH_EDGES = 50_000;

export type NarrativeObjectEventGraphReferenceKind =
  | "object-reference"
  | "character-reference"
  | "location-reference";

export type NarrativeObjectEventGraphParticipantRole =
  | "object"
  | "holder"
  | "location"
  | "from-holder"
  | "to-holder"
  | "from-location"
  | "to-location";

export interface NarrativeObjectEventGraphReferenceNode {
  readonly id: string;
  readonly projectId: string;
  readonly kind: NarrativeObjectEventGraphReferenceKind;
  readonly referenceId: string;
}

export interface NarrativeObjectEventGraphEventNode {
  readonly id: string;
  readonly projectId: string;
  readonly kind: "object-event";
  readonly referenceId: string;
  readonly eventId: string;
  readonly eventKind: NarrativeObjectEventKind;
  readonly timelineId: string;
  readonly chronologyOrder: number;
  readonly documentId: string;
  readonly revision: number;
  readonly evidence: TextEvidence & { readonly projectId: string };
  readonly reviewId: string;
  readonly reviewerId: string;
  readonly reviewedAt: string;
}

export type NarrativeObjectEventGraphNode =
  | NarrativeObjectEventGraphReferenceNode
  | NarrativeObjectEventGraphEventNode;

export interface NarrativeObjectEventGraphEdge {
  readonly id: string;
  readonly projectId: string;
  readonly documentId: string;
  readonly revision: number;
  readonly kind: "object-event-participant";
  readonly role: NarrativeObjectEventGraphParticipantRole;
  readonly sourceEventNodeId: string;
  readonly targetNodeId: string;
}

export interface NarrativeObjectEventGraphProjection {
  readonly contractVersion: typeof NARRATIVE_OBJECT_EVENT_GRAPH_PROJECTION_CONTRACT_VERSION;
  readonly projectId: string;
  readonly documentId: string;
  readonly revision: number;
  readonly reviewId: string;
  readonly reviewerId: string;
  readonly reviewedAt: string;
  readonly nodes: readonly NarrativeObjectEventGraphNode[];
  readonly edges: readonly NarrativeObjectEventGraphEdge[];
  readonly eventCount: number;
  readonly confirmedCount: number;
  readonly rejectedCount: number;
  readonly pendingCount: number;
  readonly ambiguousCount: number;
  readonly warnings: readonly string[];
  readonly omissions: readonly string[];
}

export interface NarrativeObjectEventGraphProjectionDocument {
  readonly documentId: string;
  readonly revision: number;
  readonly projection: NarrativeObjectEventGraphProjection;
}

export interface NarrativeObjectEventGraphProjectionArtifactPayload {
  readonly contractVersion: typeof NARRATIVE_OBJECT_EVENT_GRAPH_PROJECTION_CONTRACT_VERSION;
  readonly reviewId: string;
  readonly reviewerId: string;
  readonly reviewedAt: string;
  readonly documents: readonly NarrativeObjectEventGraphProjectionDocument[];
}

export interface NarrativeObjectEventGraphDocumentSummary {
  readonly documentId: string;
  readonly revision: number;
  readonly reviewId: string;
  readonly reviewerId: string;
  readonly reviewedAt: string;
  readonly eventCount: number;
  readonly confirmedCount: number;
  readonly rejectedCount: number;
  readonly pendingCount: number;
  readonly ambiguousCount: number;
  readonly warnings: readonly string[];
  readonly omissions: readonly string[];
}

export interface NarrativeObjectEventGraph {
  readonly contractVersion: typeof NARRATIVE_OBJECT_EVENT_GRAPH_AGGREGATION_CONTRACT_VERSION;
  readonly projectId: string;
  readonly documentIds: readonly string[];
  readonly documentRevisions: Readonly<Record<string, number>>;
  readonly documents: readonly NarrativeObjectEventGraphDocumentSummary[];
  readonly nodes: readonly NarrativeObjectEventGraphNode[];
  readonly edges: readonly NarrativeObjectEventGraphEdge[];
  readonly eventCount: number;
  readonly confirmedCount: number;
  readonly rejectedCount: number;
  readonly pendingCount: number;
  readonly ambiguousCount: number;
  readonly omissions: readonly string[];
}

export class NarrativeObjectEventGraphBudgetError extends RangeError {
  readonly resource: "documents" | "events" | "nodes" | "edges";
  readonly actual: number;
  readonly maximum: number;

  constructor(resource: "documents" | "events" | "nodes" | "edges", actual: number, maximum: number) {
    super("El grafo de eventos de objetos supera el presupuesto de " +
      resource + ": " + actual + " > " + maximum + ".");
    this.name = "NarrativeObjectEventGraphBudgetError";
    this.resource = resource;
    this.actual = actual;
    this.maximum = maximum;
  }
}

function plainRecord(value: unknown, label: string): Record<string, unknown> {
  if (typeof value !== "object" || value === null || Array.isArray(value)) {
    throw new TypeError(label + " debe ser un objeto plano.");
  }
  const prototype = Object.getPrototypeOf(value);
  if (prototype !== Object.prototype && prototype !== null) {
    throw new TypeError(label + " debe ser un objeto plano.");
  }
  for (const key of Reflect.ownKeys(value)) {
    if (typeof key !== "string") throw new TypeError(label + " no admite claves Symbol.");
    const descriptor = Object.getOwnPropertyDescriptor(value, key);
    if (!descriptor || descriptor.enumerable !== true || !("value" in descriptor)) {
      throw new TypeError(label + " no admite getters, setters ni propiedades no enumerables.");
    }
  }
  return value as Record<string, unknown>;
}

function boundedString(value: unknown, label: string, maximum = 2_048): string {
  if (typeof value !== "string" || value.length === 0 || value.length > maximum ||
      value.trim() !== value) {
    throw new TypeError(label + " debe ser una cadena válida dentro del límite.");
  }
  return value;
}

function safeInteger(value: unknown, label: string): number {
  if (typeof value !== "number" || !Number.isSafeInteger(value) || value < 0) {
    throw new TypeError(label + " debe ser un entero seguro no negativo.");
  }
  return value;
}

function denseArray<T>(value: unknown, label: string, maximum: number): readonly T[] {
  if (!Array.isArray(value) || value.length > maximum ||
      Reflect.ownKeys(value).length !== value.length + 1) {
    throw new TypeError(label + " debe ser un array denso dentro del límite.");
  }
  const result: T[] = [];
  for (let index = 0; index < value.length; index += 1) {
    const descriptor = Object.getOwnPropertyDescriptor(value, String(index));
    if (!descriptor || !descriptor.enumerable || !("value" in descriptor)) {
      throw new TypeError(label + " no admite huecos ni accesores.");
    }
    result.push(descriptor.value as T);
  }
  return Object.freeze(result);
}

function boundedStrings(value: unknown, label: string, maximum: number): readonly string[] {
  return Object.freeze(denseArray<unknown>(value, label, maximum).map((item, index) =>
    boundedString(item, label + "[" + index + "]", 4_000)
  ));
}

function requireReviewTimestamp(value: unknown): string {
  const timestamp = boundedString(value, "reviewedAt", 64);
  const pattern = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(?:\.\d{1,3})?(?:Z|[+-]\d{2}:\d{2})$/u;
  if (!pattern.test(timestamp) || !Number.isFinite(Date.parse(timestamp))) {
    throw new TypeError("reviewedAt debe ser ISO 8601 con zona horaria.");
  }
  return timestamp;
}

function makeReferenceNodeId(
  projectId: string,
  kind: NarrativeObjectEventGraphReferenceKind,
  referenceId: string
): string {
  return "object-event-ref:" + JSON.stringify([projectId, kind, referenceId]);
}

function makeEventNodeId(
  projectId: string,
  documentId: string,
  revision: number,
  eventId: string
): string {
  return "object-event-node:" + JSON.stringify([projectId, documentId, revision, eventId]);
}

function makeEdgeId(
  projectId: string,
  documentId: string,
  revision: number,
  eventId: string,
  role: NarrativeObjectEventGraphParticipantRole,
  targetNodeId: string
): string {
  return "object-event-edge:" + JSON.stringify([
    projectId, documentId, revision, eventId, role, targetNodeId
  ]);
}

function createReferenceNode(
  projectId: string,
  kind: NarrativeObjectEventGraphReferenceKind,
  referenceId: string
): NarrativeObjectEventGraphReferenceNode {
  return Object.freeze({
    id: makeReferenceNodeId(projectId, kind, referenceId),
    projectId,
    kind,
    referenceId
  });
}

function validateReviewResult(input: {
  readonly snapshot: DocumentSnapshot;
  readonly review: NarrativeObjectEventReviewResult;
}): NarrativeObjectEventReviewResult {
  const { snapshot } = input;
  const review = plainRecord(input.review, "review");
  const batch = plainRecord(review.batch, "review.batch");
  if (batch.contractVersion !== NARRATIVE_OBJECT_EVENT_CONTRACT_VERSION ||
      batch.projectId !== snapshot.projectId ||
      batch.documentId !== snapshot.documentId ||
      batch.revision !== snapshot.revision) {
    throw new Error("El lote revisado no corresponde al proyecto, documento, revisión o contrato.");
  }

  const rawEvents = denseArray<unknown>(batch.events, "review.batch.events", 10_000);
  const validatedBatch = validateNarrativeObjectEventBatch({
    snapshot,
    events: rawEvents as NarrativeObjectEventReviewResult["batch"]["events"]
  });
  const events: Array<Record<string, unknown>> = [];
  const eventIds = new Set<string>();
  for (let index = 0; index < rawEvents.length; index += 1) {
    const event = plainRecord(rawEvents[index], "review.batch.events[" + index + "]");
    const eventId = boundedString(event.eventId, "event.eventId", 256);
    if (eventIds.has(eventId)) throw new Error("El lote revisado contiene eventId duplicados.");
    eventIds.add(eventId);
    if (event.status !== "supported") {
      throw new Error("Solo los eventos confirmados explícitamente pueden proyectarse al grafo.");
    }
    boundedString(event.objectId, "event.objectId", 256);
    boundedString(event.timelineId, "event.timelineId", 256);
    boundedString(event.eventKind, "event.eventKind", 64);
    if (!(NARRATIVE_OBJECT_EVENT_KINDS as readonly string[]).includes(String(event.eventKind))) {
      throw new Error("El lote revisado contiene un tipo de evento desconocido.");
    }
    safeInteger(event.chronologyOrder, "event.chronologyOrder");
    const evidence = plainRecord(event.evidence, "event.evidence");
    if (evidence.projectId !== snapshot.projectId) {
      throw new Error("La evidencia del evento no conserva el proyecto.");
    }
    validateTextEvidence(snapshot, evidence as unknown as TextEvidence);
    for (const key of [
      "holderCharacterId", "locationId", "fromHolderCharacterId",
      "toHolderCharacterId", "fromLocationId", "toLocationId"
    ]) {
      if (event[key] !== undefined) boundedString(event[key], "event." + key, 256);
    }
    events.push(event);
  }

  const confirmedCount = safeInteger(review.confirmedCount, "review.confirmedCount");
  const rejectedCount = safeInteger(review.rejectedCount, "review.rejectedCount");
  const pendingCount = safeInteger(review.pendingCount, "review.pendingCount");
  const rejectedCandidateIds = boundedStrings(
    review.rejectedCandidateIds, "review.rejectedCandidateIds", 5_000
  );
  const pendingCandidateIds = boundedStrings(
    review.pendingCandidateIds, "review.pendingCandidateIds", 5_000
  );
  const rejectedIds = new Set(rejectedCandidateIds);
  const pendingIds = new Set(pendingCandidateIds);
  if (rejectedIds.size !== rejectedCandidateIds.length ||
      pendingIds.size !== pendingCandidateIds.length ||
      rejectedCandidateIds.some(id => pendingIds.has(id)) ||
      rejectedCount !== rejectedCandidateIds.length ||
      pendingCount !== pendingCandidateIds.length) {
    throw new Error("Los contadores y las listas de decisiones rechazadas/pendientes no coinciden.");
  }
  if (confirmedCount !== events.length ||
      validatedBatch.supportedCount !== confirmedCount ||
      validatedBatch.ambiguousCount !== 0 ||
      safeInteger(batch.supportedCount, "review.batch.supportedCount") !== confirmedCount ||
      safeInteger(batch.ambiguousCount, "review.batch.ambiguousCount") !== 0) {
    throw new Error("Los contadores de eventos confirmados no coinciden con el lote validado.");
  }
  if (review.discoveryStatus !== "complete") {
    throw new Error("No se proyecta un lote cuyo descubrimiento de eventos fue parcial.");
  }
  const warnings = boundedStrings(review.discoveryWarnings, "review.discoveryWarnings", 5_000);
  const omissions = boundedStrings(review.discoveryOmissions, "review.discoveryOmissions", 5_000);
  if (warnings.length > 0 || omissions.length > 0) {
    throw new Error("No se publica un grafo completo con advertencias u omisiones del descubrimiento.");
  }
  return Object.freeze({ ...input.review, batch: validatedBatch }) as NarrativeObjectEventReviewResult;
}

function validBudget(value: number | undefined, fallback: number, maximum: number, label: string): number {
  const resolved = value ?? fallback;
  if (!Number.isSafeInteger(resolved) || resolved < 1 || resolved > maximum) {
    throw new RangeError(label + " está fuera del límite permitido.");
  }
  return resolved;
}

function projectEvents(input: {
  readonly snapshot: DocumentSnapshot;
  readonly reviewId: string;
  readonly reviewerId: string;
  readonly reviewedAt: string;
  readonly review: NarrativeObjectEventReviewResult;
  readonly maxEvents: number;
}): NarrativeObjectEventGraphProjection {
  const projectId = input.snapshot.projectId;
  const documentId = input.snapshot.documentId;
  const revision = input.snapshot.revision;
  const review = input.review;
  const events = review.batch.events;
  if (events.length > input.maxEvents) {
    throw new NarrativeObjectEventGraphBudgetError("events", events.length, input.maxEvents);
  }
  const nodeMap = new Map<string, NarrativeObjectEventGraphNode>();
  const edges: NarrativeObjectEventGraphEdge[] = [];
  const eventNodes: NarrativeObjectEventGraphEventNode[] = [];

  const addParticipant = (
    eventNode: NarrativeObjectEventGraphEventNode,
    role: NarrativeObjectEventGraphParticipantRole,
    kind: NarrativeObjectEventGraphReferenceKind,
    referenceId: string
  ) => {
    const target = createReferenceNode(projectId, kind, referenceId);
    nodeMap.set(target.id, target);
    edges.push(Object.freeze({
      id: makeEdgeId(projectId, documentId, revision, eventNode.eventId, role, target.id),
      projectId,
      documentId,
      revision,
      kind: "object-event-participant",
      role,
      sourceEventNodeId: eventNode.id,
      targetNodeId: target.id
    }));
  };

  for (const event of events) {
    const eventNode: NarrativeObjectEventGraphEventNode = Object.freeze({
      id: makeEventNodeId(projectId, documentId, revision, event.eventId),
      projectId,
      kind: "object-event",
      referenceId: event.eventId,
      eventId: event.eventId,
      eventKind: event.eventKind,
      timelineId: event.timelineId,
      chronologyOrder: event.chronologyOrder,
      documentId,
      revision,
      evidence: Object.freeze({ ...event.evidence }),
      reviewId: boundedString(input.reviewId, "reviewId", 256),
      reviewerId: boundedString(input.reviewerId, "reviewerId", 256),
      reviewedAt: requireReviewTimestamp(input.reviewedAt)
    });
    eventNodes.push(eventNode);
    nodeMap.set(eventNode.id, eventNode);
    addParticipant(eventNode, "object", "object-reference", event.objectId);
    if (event.holderCharacterId) addParticipant(eventNode, "holder", "character-reference", event.holderCharacterId);
    if (event.locationId) addParticipant(eventNode, "location", "location-reference", event.locationId);
    if (event.fromHolderCharacterId) {
      addParticipant(eventNode, "from-holder", "character-reference", event.fromHolderCharacterId);
    }
    if (event.toHolderCharacterId) {
      addParticipant(eventNode, "to-holder", "character-reference", event.toHolderCharacterId);
    }
    if (event.fromLocationId) {
      addParticipant(eventNode, "from-location", "location-reference", event.fromLocationId);
    }
    if (event.toLocationId) {
      addParticipant(eventNode, "to-location", "location-reference", event.toLocationId);
    }
  }
  const nodeValues = Object.freeze([...nodeMap.values()].sort((a, b) => a.id.localeCompare(b.id)));
  const edgeValues = Object.freeze(edges.sort((a, b) => a.id.localeCompare(b.id)));
  return Object.freeze({
    contractVersion: NARRATIVE_OBJECT_EVENT_GRAPH_PROJECTION_CONTRACT_VERSION,
    projectId,
    documentId,
    revision,
    reviewId: input.reviewId,
    reviewerId: input.reviewerId,
    reviewedAt: input.reviewedAt,
    nodes: nodeValues,
    edges: edgeValues,
    eventCount: eventNodes.length,
    confirmedCount: review.confirmedCount,
    rejectedCount: review.rejectedCount,
    pendingCount: review.pendingCount,
    ambiguousCount: review.batch.ambiguousCount,
    warnings: Object.freeze([]),
    omissions: Object.freeze([])
  });
}

export function projectReviewedNarrativeObjectEventsToGraph(input: {
  readonly snapshot: DocumentSnapshot;
  readonly reviewId: string;
  readonly reviewerId: string;
  readonly reviewedAt: string;
  readonly review: NarrativeObjectEventReviewResult;
  readonly maxEvents?: number;
}): NarrativeObjectEventGraphProjection {
  if (!input || typeof input !== "object") throw new TypeError("input es obligatorio.");
  validateDocumentSnapshot(input.snapshot);
  const reviewId = boundedString(input.reviewId, "reviewId", 256);
  const reviewerId = boundedString(input.reviewerId, "reviewerId", 256);
  const reviewedAt = requireReviewTimestamp(input.reviewedAt);
  const review = validateReviewResult({ snapshot: input.snapshot, review: input.review });
  const maxEvents = validBudget(
    input.maxEvents,
    DEFAULT_NARRATIVE_OBJECT_EVENT_GRAPH_EVENTS,
    MAX_NARRATIVE_OBJECT_EVENT_GRAPH_EVENTS,
    "maxEvents"
  );
  const projection = projectEvents({
    snapshot: input.snapshot,
    reviewId,
    reviewerId,
    reviewedAt,
    review,
    maxEvents
  });
  validateNarrativeObjectEventGraphProjection({
    snapshot: input.snapshot,
    projection,
    reviewId,
    reviewerId,
    reviewedAt
  });
  return projection;
}

export function validateNarrativeObjectEventGraphProjection(input: {
  readonly snapshot: DocumentSnapshot;
  readonly projection: unknown;
  readonly reviewId: string;
  readonly reviewerId: string;
  readonly reviewedAt: string;
}): NarrativeObjectEventGraphProjection {
  validateDocumentSnapshot(input.snapshot);
  const projectId = input.snapshot.projectId;
  const documentId = input.snapshot.documentId;
  const revision = input.snapshot.revision;
  const projection = plainRecord(input.projection, "projection");
  const reviewId = boundedString(input.reviewId, "reviewId", 256);
  const reviewerId = boundedString(input.reviewerId, "reviewerId", 256);
  const reviewedAt = requireReviewTimestamp(input.reviewedAt);

  if (projection.contractVersion !== NARRATIVE_OBJECT_EVENT_GRAPH_PROJECTION_CONTRACT_VERSION ||
      projection.projectId !== projectId || projection.documentId !== documentId ||
      projection.revision !== revision || projection.reviewId !== reviewId ||
      projection.reviewerId !== reviewerId || projection.reviewedAt !== reviewedAt) {
    throw new Error("La proyección no coincide con su proyecto, documento, revisión o metadatos humanos.");
  }
  const nodes = denseArray<unknown>(projection.nodes, "projection.nodes", MAX_NARRATIVE_OBJECT_EVENT_GRAPH_NODES);
  const edges = denseArray<unknown>(projection.edges, "projection.edges", MAX_NARRATIVE_OBJECT_EVENT_GRAPH_EDGES);
  const nodeMap = new Map<string, NarrativeObjectEventGraphNode>();
  const eventMap = new Map<string, NarrativeObjectEventGraphEventNode>();
  for (let index = 0; index < nodes.length; index += 1) {
    const raw = plainRecord(nodes[index], "projection.nodes[" + index + "]");
    const id = boundedString(raw.id, "node.id", 32_768);
    if (nodeMap.has(id) || raw.projectId !== projectId) {
      throw new Error("La proyección contiene nodos duplicados o de otro proyecto.");
    }
    if (raw.kind === "object-event") {
      const eventId = boundedString(raw.eventId, "node.eventId", 256);
      const ref = boundedString(raw.referenceId, "node.referenceId", 256);
      const nodeDocument = boundedString(raw.documentId, "node.documentId", 256);
      const nodeRevision = safeInteger(raw.revision, "node.revision");
      if (ref !== eventId || nodeDocument !== documentId || nodeRevision !== revision ||
          boundedString(raw.reviewId, "node.reviewId", 256) !== reviewId ||
          boundedString(raw.reviewerId, "node.reviewerId", 256) !== reviewerId ||
          requireReviewTimestamp(raw.reviewedAt) !== reviewedAt) {
        throw new Error("El nodo de evento no conserva identidad, revisión o procedencia.");
      }
      boundedString(raw.eventKind, "node.eventKind", 64);
      if (!(NARRATIVE_OBJECT_EVENT_KINDS as readonly string[]).includes(String(raw.eventKind))) {
        throw new Error("El nodo de evento contiene un tipo de evento desconocido.");
      }
      boundedString(raw.timelineId, "node.timelineId", 256);
      safeInteger(raw.chronologyOrder, "node.chronologyOrder");
      const evidence = plainRecord(raw.evidence, "node.evidence");
      if (evidence.projectId !== projectId) {
        throw new Error("El nodo de evento carece de evidencia del proyecto.");
      }
      validateTextEvidence(input.snapshot, evidence as unknown as TextEvidence);
      if (id !== makeEventNodeId(projectId, documentId, revision, eventId)) {
        throw new Error("El ID del nodo de evento no es determinista.");
      }
      eventMap.set(id, raw as unknown as NarrativeObjectEventGraphEventNode);
    } else {
      const kind = raw.kind;
      if (kind !== "object-reference" && kind !== "character-reference" && kind !== "location-reference") {
        throw new Error("Tipo de nodo de referencia desconocido.");
      }
      const referenceId = boundedString(raw.referenceId, "node.referenceId", 256);
      if (id !== makeReferenceNodeId(projectId, kind, referenceId)) {
        throw new Error("El ID del nodo de referencia no es determinista.");
      }
    }
    nodeMap.set(id, raw as unknown as NarrativeObjectEventGraphNode);
  }

  const rolesByEvent = new Map<string, Set<string>>();
  const usedNodeIds = new Set<string>();
  const edgeIds = new Set<string>();
  for (let index = 0; index < edges.length; index += 1) {
    const edge = plainRecord(edges[index], "projection.edges[" + index + "]");
    const id = boundedString(edge.id, "edge.id", 65_536);
    const eventNodeId = boundedString(edge.sourceEventNodeId, "edge.sourceEventNodeId", 32_768);
    const targetNodeId = boundedString(edge.targetNodeId, "edge.targetNodeId", 32_768);
    const role = edge.role;
    const eventNode = eventMap.get(eventNodeId);
    const target = nodeMap.get(targetNodeId);
    if (edgeIds.has(id) || edge.projectId !== projectId ||
        edge.documentId !== documentId || edge.revision !== revision ||
        edge.kind !== "object-event-participant" || !eventNode || !target) {
      throw new Error("La arista no pertenece a la proyección o referencia nodos inválidos.");
    }
    const allowed: Readonly<Record<string, NarrativeObjectEventGraphReferenceKind>> = {
      object: "object-reference",
      holder: "character-reference",
      location: "location-reference",
      "from-holder": "character-reference",
      "to-holder": "character-reference",
      "from-location": "location-reference",
      "to-location": "location-reference"
    };
    if (typeof role !== "string" || allowed[role] !== target.kind ||
        id !== makeEdgeId(projectId, documentId, revision, eventNode.eventId, role as NarrativeObjectEventGraphParticipantRole, targetNodeId)) {
      throw new Error("La arista usa un rol/participante inválido o un ID no determinista.");
    }
    const roles = rolesByEvent.get(eventNodeId) ?? new Set<string>();
    if (roles.has(role)) throw new Error("Un evento no puede repetir un rol de participante.");
    roles.add(role);
    rolesByEvent.set(eventNodeId, roles);
    usedNodeIds.add(eventNodeId);
    usedNodeIds.add(targetNodeId);
    edgeIds.add(id);
  }
  for (const eventId of eventMap.keys()) {
    const roles = rolesByEvent.get(eventId);
    if (!roles || !roles.has("object")) throw new Error("Cada evento debe enlazar exactamente un objeto.");
  }
  if (usedNodeIds.size !== nodeMap.size) {
    throw new Error("La proyección contiene nodos sin enlaces de evento.");
  }

  const eventCount = safeInteger(projection.eventCount, "projection.eventCount");
  const confirmedCount = safeInteger(projection.confirmedCount, "projection.confirmedCount");
  const rejectedCount = safeInteger(projection.rejectedCount, "projection.rejectedCount");
  const pendingCount = safeInteger(projection.pendingCount, "projection.pendingCount");
  const ambiguousCount = safeInteger(projection.ambiguousCount, "projection.ambiguousCount");
  if (eventCount !== eventMap.size || confirmedCount !== eventCount || ambiguousCount !== 0 ||
      rejectedCount > 5_000 || pendingCount > 5_000 ||
      boundedStrings(projection.warnings, "projection.warnings", 5_000).length > 0 ||
      boundedStrings(projection.omissions, "projection.omissions", 5_000).length > 0) {
    throw new Error("Los contadores, advertencias u omisiones de la proyección son inconsistentes.");
  }
  return projection as unknown as NarrativeObjectEventGraphProjection;
}

export function aggregateNarrativeObjectEventGraphProjections(input: {
  readonly projectId: string;
  readonly documentIds: readonly string[];
  readonly documentRevisions: Readonly<Record<string, number>>;
  readonly snapshots: readonly DocumentSnapshot[];
  readonly projections: NarrativeObjectEventGraphProjectionArtifactPayload;
  readonly maxDocuments?: number;
  readonly maxEvents?: number;
  readonly maxNodes?: number;
  readonly maxEdges?: number;
}): NarrativeObjectEventGraph {
  if (!input || typeof input !== "object") throw new TypeError("input es obligatorio.");
  const projectId = boundedString(input.projectId, "projectId", 256);
  const documentIds = denseArray<unknown>(input.documentIds, "documentIds", MAX_NARRATIVE_OBJECT_EVENT_GRAPH_DOCUMENTS)
    .map((id, index) => boundedString(id, "documentIds[" + index + "]", 256));
  if (documentIds.length === 0 || new Set(documentIds).size !== documentIds.length) {
    throw new Error("documentIds debe contener documentos únicos.");
  }
  const maxDocuments = validBudget(input.maxDocuments, MAX_NARRATIVE_OBJECT_EVENT_GRAPH_DOCUMENTS,
    MAX_NARRATIVE_OBJECT_EVENT_GRAPH_DOCUMENTS, "maxDocuments");
  const maxEvents = validBudget(input.maxEvents, MAX_NARRATIVE_OBJECT_EVENT_GRAPH_EVENTS,
    MAX_NARRATIVE_OBJECT_EVENT_GRAPH_EVENTS, "maxEvents");
  const maxNodes = validBudget(input.maxNodes, MAX_NARRATIVE_OBJECT_EVENT_GRAPH_NODES,
    MAX_NARRATIVE_OBJECT_EVENT_GRAPH_NODES, "maxNodes");
  const maxEdges = validBudget(input.maxEdges, MAX_NARRATIVE_OBJECT_EVENT_GRAPH_EDGES,
    MAX_NARRATIVE_OBJECT_EVENT_GRAPH_EDGES, "maxEdges");
  if (documentIds.length > maxDocuments) {
    throw new NarrativeObjectEventGraphBudgetError("documents", documentIds.length, maxDocuments);
  }
  if (!Array.isArray(input.snapshots) || input.snapshots.length !== documentIds.length) {
    throw new Error("snapshots debe cubrir exactamente los documentos seleccionados.");
  }
  const rawRevisions = plainRecord(input.documentRevisions, "documentRevisions");
  const revisionKeys = Object.keys(rawRevisions);
  if (revisionKeys.length !== documentIds.length ||
      documentIds.some(documentId => !Object.prototype.hasOwnProperty.call(rawRevisions, documentId))) {
    throw new Error("documentRevisions debe cubrir exactamente los documentos seleccionados.");
  }
  const documentRevisions: Record<string, number> = Object.create(null) as Record<string, number>;
  for (const documentId of documentIds) {
    documentRevisions[documentId] = safeInteger(rawRevisions[documentId], "documentRevisions." + documentId);
  }
  const snapshots = new Map<string, DocumentSnapshot>();
  for (const snapshot of input.snapshots) {
    validateDocumentSnapshot(snapshot);
    if (snapshot.projectId !== projectId || !documentIds.includes(snapshot.documentId) ||
        snapshots.has(snapshot.documentId) ||
        documentRevisions[snapshot.documentId]! !== snapshot.revision) {
      throw new Error("snapshots contiene documentos, proyectos o revisiones inconsistentes.");
    }
    snapshots.set(snapshot.documentId, snapshot);
  }
  if (input.projections.contractVersion !== NARRATIVE_OBJECT_EVENT_GRAPH_PROJECTION_CONTRACT_VERSION) {
    throw new Error("La versión del artefacto de proyecciones de eventos no es compatible.");
  }
  const reviewId = boundedString(input.projections.reviewId, "projections.reviewId", 256);
  const reviewerId = boundedString(input.projections.reviewerId, "projections.reviewerId", 256);
  const reviewedAt = requireReviewTimestamp(input.projections.reviewedAt);
  if (!Array.isArray(input.projections.documents) || input.projections.documents.length !== documentIds.length) {
    throw new Error("Las proyecciones no cubren exactamente los documentos seleccionados.");
  }
  const byDocument = new Map<string, NarrativeObjectEventGraphProjection>();
  for (const item of input.projections.documents) {
    if (!item || !documentIds.includes(item.documentId) || byDocument.has(item.documentId) ||
        documentRevisions[item.documentId]! !== item.revision) {
      throw new Error("La proyección contiene documento/revisión desconocidos o duplicados.");
    }
    const snapshot = snapshots.get(item.documentId);
    if (!snapshot) throw new Error("Falta el snapshot exacto de " + item.documentId + ".");
    const projection = validateNarrativeObjectEventGraphProjection({
      snapshot,
      projection: item.projection,
      reviewId,
      reviewerId,
      reviewedAt
    });
    byDocument.set(item.documentId, projection);
  }
  if (documentIds.some(documentId => !byDocument.has(documentId))) {
    throw new Error("La proyección omite documentos del plan.");
  }

  const nodesById = new Map<string, NarrativeObjectEventGraphNode>();
  const edgesById = new Map<string, NarrativeObjectEventGraphEdge>();
  const documents: NarrativeObjectEventGraphDocumentSummary[] = [];
  const omissions: string[] = [];
  let eventCount = 0, confirmedCount = 0, rejectedCount = 0, pendingCount = 0, ambiguousCount = 0;
  for (const documentId of documentIds) {
    const projection = byDocument.get(documentId)!;
    documents.push(Object.freeze({
      documentId,
      revision: projection.revision,
      reviewId,
      reviewerId,
      reviewedAt,
      eventCount: projection.eventCount,
      confirmedCount: projection.confirmedCount,
      rejectedCount: projection.rejectedCount,
      pendingCount: projection.pendingCount,
      ambiguousCount: projection.ambiguousCount,
      warnings: Object.freeze([...projection.warnings]),
      omissions: Object.freeze([...projection.omissions])
    }));
    for (const node of projection.nodes) {
      const existing = nodesById.get(node.id);
      if (existing && JSON.stringify(existing) !== JSON.stringify(node)) {
        throw new Error("La deduplicación de nodos encontró referencias opacas inconsistentes.");
      }
      nodesById.set(node.id, node);
    }
    for (const edge of projection.edges) {
      if (edgesById.has(edge.id)) throw new Error("La agregación contiene una arista duplicada.");
      edgesById.set(edge.id, edge);
    }
    eventCount += projection.eventCount;
    confirmedCount += projection.confirmedCount;
    rejectedCount += projection.rejectedCount;
    pendingCount += projection.pendingCount;
    ambiguousCount += projection.ambiguousCount;
    omissions.push(...projection.omissions);
  }
  const nodes = Object.freeze([...nodesById.values()].sort((a, b) => a.id.localeCompare(b.id)));
  const edges = Object.freeze([...edgesById.values()].sort((a, b) => a.id.localeCompare(b.id)));
  if (eventCount > maxEvents) throw new NarrativeObjectEventGraphBudgetError("events", eventCount, maxEvents);
  if (nodes.length > maxNodes) throw new NarrativeObjectEventGraphBudgetError("nodes", nodes.length, maxNodes);
  if (edges.length > maxEdges) throw new NarrativeObjectEventGraphBudgetError("edges", edges.length, maxEdges);

  return Object.freeze({
    contractVersion: NARRATIVE_OBJECT_EVENT_GRAPH_AGGREGATION_CONTRACT_VERSION,
    projectId,
    documentIds: Object.freeze([...documentIds]),
    documentRevisions: Object.freeze(documentRevisions),
    documents: Object.freeze(documents),
    nodes,
    edges,
    eventCount,
    confirmedCount,
    rejectedCount,
    pendingCount,
    ambiguousCount,
    omissions: Object.freeze(omissions)
  });
}
