import type { NarrativeActionRelationGraph } from "./narrative-action-relation-graph.js";

export const NARRATIVE_ACTION_RELATION_GRAPH_HISTORY_MODULE_VERSION = "0.1.0" as const;
export const NARRATIVE_ACTION_RELATION_GRAPH_HISTORY_CONTRACT_VERSION = "1.0.0" as const;

export const DEFAULT_NARRATIVE_ACTION_RELATION_GRAPH_HISTORY_SNAPSHOTS = 100;
export const MAX_NARRATIVE_ACTION_RELATION_GRAPH_HISTORY_SNAPSHOTS = 500;
export const DEFAULT_NARRATIVE_ACTION_RELATION_GRAPH_HISTORY_TOTAL_EDGES = 25_000;
export const MAX_NARRATIVE_ACTION_RELATION_GRAPH_HISTORY_TOTAL_EDGES = 100_000;
export const DEFAULT_NARRATIVE_ACTION_RELATION_GRAPH_HISTORY_TOTAL_NODES = 25_000;
export const MAX_NARRATIVE_ACTION_RELATION_GRAPH_HISTORY_TOTAL_NODES = 50_000;
export const DEFAULT_NARRATIVE_ACTION_RELATION_GRAPH_HISTORY_TOTAL_DOCUMENTS = 5_000;
export const MAX_NARRATIVE_ACTION_RELATION_GRAPH_HISTORY_TOTAL_DOCUMENTS = 10_000;

type JsonPrimitive = null | boolean | number | string;
interface JsonArray extends ReadonlyArray<JsonValue> {}
interface JsonObject { readonly [key: string]: JsonValue; }
type JsonValue = JsonPrimitive | JsonArray | JsonObject;
interface JsonBudget { nodes: number; utf16Units: number; }

export type NarrativeActionRelationGraphDocumentChangeKind =
  | "initial" | "revision-advanced" | "review-updated" | "unchanged";

export interface NarrativeActionRelationGraphDocumentChange {
  readonly documentId: string;
  readonly previousRevision: number | null;
  readonly revision: number;
  readonly changeKind: NarrativeActionRelationGraphDocumentChangeKind;
  readonly addedEdgeIds: readonly string[];
  readonly removedEdgeIds: readonly string[];
  readonly retainedEdgeIds: readonly string[];
  readonly addedNodeIds: readonly string[];
  readonly removedNodeIds: readonly string[];
  readonly retainedNodeIds: readonly string[];
}

export interface NarrativeActionRelationGraphHistoryEntry {
  readonly sequence: number;
  readonly snapshotId: string;
  readonly previousSnapshotId: string | null;
  readonly documentRevisions: Readonly<Record<string, number>>;
  readonly graph: NarrativeActionRelationGraph;
  readonly documentChanges: readonly NarrativeActionRelationGraphDocumentChange[];
}

export interface NarrativeActionRelationGraphHistoryState {
  readonly contractVersion: typeof NARRATIVE_ACTION_RELATION_GRAPH_HISTORY_CONTRACT_VERSION;
  readonly projectId: string;
  readonly lastSequence: number;
  readonly entries: readonly NarrativeActionRelationGraphHistoryEntry[];
}

export class NarrativeActionRelationGraphHistoryBudgetError extends RangeError {
  readonly resource: "snapshots" | "edges" | "nodes" | "documents";
  readonly actual: number;
  readonly maximum: number;

  constructor(resource: "snapshots" | "edges" | "nodes" | "documents", actual: number, maximum: number) {
    super("El historial del grafo supera el presupuesto de " + resource + ": " + actual + " > " + maximum + ".");
    this.name = "NarrativeActionRelationGraphHistoryBudgetError";
    this.resource = resource;
    this.actual = actual;
    this.maximum = maximum;
  }
}

function plainRecord(value: unknown): value is Record<string, unknown> {
  if (typeof value !== "object" || value === null || Array.isArray(value)) return false;
  const prototype = Object.getPrototypeOf(value);
  return prototype === Object.prototype || prototype === null;
}

function cloneJson(value: unknown, label: string, budget: JsonBudget, depth = 0): JsonValue {
  budget.nodes += 1;
  if (budget.nodes > 2_000_000 || depth > 48) throw new RangeError(label + " supera el límite estructural del historial.");
  if (value === null || typeof value === "boolean") return value;
  if (typeof value === "string") {
    budget.utf16Units += value.length;
    if (budget.utf16Units > 25_000_000) throw new RangeError("El historial supera el límite de contenido UTF-16.");
    return value;
  }
  if (typeof value === "number") {
    if (!Number.isFinite(value)) throw new TypeError(label + " contiene un número no finito.");
    return value;
  }
  if (Array.isArray(value)) {
    if (Object.getPrototypeOf(value) !== Array.prototype || Reflect.ownKeys(value).length !== value.length + 1) {
      throw new TypeError(label + " debe ser un array ordinario sin propiedades adicionales.");
    }
    const output: JsonValue[] = [];
    for (let index = 0; index < value.length; index += 1) {
      const descriptor = Object.getOwnPropertyDescriptor(value, String(index));
      if (!descriptor || !descriptor.enumerable || !("value" in descriptor)) {
        throw new TypeError(label + " no admite huecos ni accesores en arrays.");
      }
      output.push(cloneJson(descriptor.value, label + "[" + index + "]", budget, depth + 1));
    }
    return Object.freeze(output);
  }
  if (!plainRecord(value)) throw new TypeError(label + " debe contener exclusivamente objetos JSON planos.");
  const output: Record<string, JsonValue> = Object.create(null) as Record<string, JsonValue>;
  for (const key of Reflect.ownKeys(value)) {
    if (typeof key !== "string") throw new TypeError(label + " no admite claves Symbol.");
    const descriptor = Object.getOwnPropertyDescriptor(value, key);
    if (!descriptor || !descriptor.enumerable || !("value" in descriptor)) {
      throw new TypeError(label + " no admite getters, setters ni propiedades no enumerables.");
    }
    budget.utf16Units += key.length;
    if (budget.utf16Units > 25_000_000) throw new RangeError("Las claves del historial superan el límite UTF-16.");
    output[key] = cloneJson(descriptor.value, label + "." + key, budget, depth + 1);
  }
  return Object.freeze(output);
}

function cloneSerializable(value: unknown, label: string): JsonValue {
  return cloneJson(value, label, { nodes: 0, utf16Units: 0 });
}

function asRecord(value: unknown, label: string): Record<string, unknown> {
  if (!plainRecord(value)) throw new TypeError(label + " debe ser un objeto plano.");
  return value;
}

function text(value: unknown, label: string, maximum = 16_384): string {
  if (typeof value !== "string" || value.length === 0 || value.length > maximum || value.trim() !== value) {
    throw new TypeError(label + " debe ser una cadena no vacía, acotada y sin espacios exteriores.");
  }
  return value;
}

function integer(value: unknown, label: string): number {
  if (typeof value !== "number" || !Number.isSafeInteger(value) || value < 0) {
    throw new TypeError(label + " debe ser un entero seguro no negativo.");
  }
  return value;
}

function strings(value: unknown, label: string, maximum = 100_000): readonly string[] {
  if (!Array.isArray(value) || value.length > maximum ||
      Reflect.ownKeys(value).length !== value.length + 1) {
    throw new TypeError(label + " debe ser un array denso dentro del límite.");
  }
  return Object.freeze(value.map((item, index) => text(item, label + "[" + index + "]")));
}

function canonicalJson(value: JsonValue): string {
  if (value === null || typeof value !== "object") return JSON.stringify(value);
  if (Array.isArray(value)) return "[" + value.map(item => canonicalJson(item)).join(",") + "]";
  const object = value as Readonly<Record<string, JsonValue>>;
  return "{" + Object.keys(object).sort().map(key =>
    JSON.stringify(key) + ":" + canonicalJson(object[key]!)
  ).join(",") + "}";
}

function validateGraph(value: unknown, projectId: string): NarrativeActionRelationGraph {
  const cloned = cloneSerializable(value, "graph");
  const graph = asRecord(cloned, "graph");
  if (graph.contractVersion !== "1.0.0" || graph.sourceProjectionContractVersion !== "1.0.0") {
    throw new Error("El grafo usa un contrato o una proyección fuente no compatibles.");
  }
  if (text(graph.projectId, "graph.projectId", 256) !== projectId) {
    throw new Error("El grafo pertenece a otro proyecto.");
  }
  if (!Array.isArray(graph.documents) || graph.documents.length < 1 || graph.documents.length > 1_000) {
    throw new TypeError("graph.documents debe contener entre 1 y 1.000 documentos.");
  }
  const revisions = asRecord(graph.documentRevisions, "graph.documentRevisions");
  if (Object.keys(revisions).length !== graph.documents.length) {
    throw new Error("graph.documentRevisions debe cubrir exactamente los documentos del grafo.");
  }

  const documents = new Map<string, Record<string, unknown>>();
  let accepted = 0;
  let rejected = 0;
  let pending = 0;
  let ambiguousPending = 0;
  let excluded = 0;
  for (let index = 0; index < graph.documents.length; index += 1) {
    const item = asRecord(graph.documents[index], "graph.documents[" + index + "]");
    const documentId = text(item.documentId, "document.documentId", 256);
    const revision = integer(item.revision, "document.revision");
    if (documents.has(documentId) || !Object.prototype.hasOwnProperty.call(revisions, documentId) ||
        integer(revisions[documentId], "documentRevisions." + documentId) !== revision) {
      throw new Error("El grafo contiene documentos o revisiones duplicados/inconsistentes.");
    }
    text(item.reviewId, "document.reviewId", 256);
    text(item.reviewerId, "document.reviewerId", 256);
    text(item.reviewedAt, "document.reviewedAt", 256);
    const a = integer(item.acceptedCount, "document.acceptedCount");
    const r = integer(item.rejectedCount, "document.rejectedCount");
    const p = integer(item.pendingCount, "document.pendingCount");
    const ap = integer(item.ambiguousPendingCount, "document.ambiguousPendingCount");
    const ex = integer(item.excludedCount, "document.excludedCount");
    if (ap > p || ex !== r + p) throw new Error("Los contadores de revisión del documento son inconsistentes.");
    strings(item.omissions, "document.omissions", 1_000);
    documents.set(documentId, item);
    accepted += a; rejected += r; pending += p; ambiguousPending += ap; excluded += ex;
  }
  if (Object.keys(revisions).some(key => !documents.has(key))) {
    throw new Error("graph.documentRevisions contiene documentos ajenos al grafo.");
  }

  if (!Array.isArray(graph.nodes) || graph.nodes.length > MAX_NARRATIVE_ACTION_RELATION_GRAPH_HISTORY_TOTAL_NODES) {
    throw new TypeError("graph.nodes no es un array válido.");
  }
  const nodes = new Map<string, "person-reference" | "object-reference">();
  for (let index = 0; index < graph.nodes.length; index += 1) {
    const node = asRecord(graph.nodes[index], "graph.nodes[" + index + "]");
    const id = text(node.id, "node.id");
    text(node.referenceId, "node.referenceId", 256);
    if (text(node.projectId, "node.projectId", 256) !== projectId ||
        (node.kind !== "person-reference" && node.kind !== "object-reference") || nodes.has(id)) {
      throw new Error("El grafo contiene un nodo de otro proyecto, tipo inválido o ID duplicado.");
    }
    nodes.set(id, node.kind);
  }

  if (!Array.isArray(graph.edges) || graph.edges.length > MAX_NARRATIVE_ACTION_RELATION_GRAPH_HISTORY_TOTAL_EDGES) {
    throw new TypeError("graph.edges no es un array válido.");
  }
  const edgeIds = new Set<string>();
  const usedNodes = new Set<string>();
  const acceptedByDocument = new Map<string, number>();
  for (let index = 0; index < graph.edges.length; index += 1) {
    const edge = asRecord(graph.edges[index], "graph.edges[" + index + "]");
    const id = text(edge.id, "edge.id");
    const documentId = text(edge.documentId, "edge.documentId", 256);
    const summary = documents.get(documentId);
    if (!summary || integer(edge.revision, "edge.revision") !== summary.revision ||
        edge.kind !== "reviewed-action-object-association" || edgeIds.has(id)) {
      throw new Error("El grafo contiene una arista duplicada o desvinculada de su documento/revisión.");
    }
    if (edge.reviewId !== summary.reviewId || edge.reviewerId !== summary.reviewerId ||
        edge.reviewedAt !== summary.reviewedAt) {
      throw new Error("La arista no conserva la procedencia de revisión del documento.");
    }
    text(edge.actionPhrase, "edge.actionPhrase", 1_024);
    text(edge.eventKind, "edge.eventKind", 128);
    text(edge.sourceCandidateId, "edge.sourceCandidateId");
    text(edge.sourceObjectEventCandidateId, "edge.sourceObjectEventCandidateId");
    text(edge.sourceSharedSubjectFindingId, "edge.sourceSharedSubjectFindingId");
    const person = text(edge.personReferenceNodeId, "edge.personReferenceNodeId");
    const object = text(edge.objectReferenceNodeId, "edge.objectReferenceNodeId");
    if (nodes.get(person) !== "person-reference" || nodes.get(object) !== "object-reference") {
      throw new Error("La arista referencia nodos inexistentes o de tipo incorrecto.");
    }
    usedNodes.add(person); usedNodes.add(object);
    const evidence = asRecord(edge.evidence, "edge.evidence");
    for (const key of ["person", "action", "objectEvent"]) {
      const item = asRecord(evidence[key], "edge.evidence." + key);
      if (item.documentId !== documentId || integer(item.revision, "evidence.revision") !== summary.revision) {
        throw new Error("La evidencia de la arista pertenece a otra revisión/documento.");
      }
      const start = integer(item.start, "evidence.start");
      const end = integer(item.end, "evidence.end");
      if (end < start || typeof item.excerpt !== "string" || item.excerpt.length !== end - start) {
        throw new Error("La evidencia de la arista no conserva offsets UTF-16 y extracto compatibles.");
      }
    }
    strings(edge.limitations, "edge.limitations", 100);
    edgeIds.add(id);
    acceptedByDocument.set(documentId, (acceptedByDocument.get(documentId) ?? 0) + 1);
  }
  if (usedNodes.size !== nodes.size) throw new Error("El grafo contiene nodos sin aristas asociadas.");
  for (const [documentId, summary] of documents) {
    if (integer(summary.acceptedCount, "acceptedCount") !== (acceptedByDocument.get(documentId) ?? 0)) {
      throw new Error("acceptedCount no coincide con las aristas del documento " + documentId + ".");
    }
  }
  if (integer(graph.acceptedCount, "graph.acceptedCount") !== graph.edges.length ||
      integer(graph.rejectedCount, "graph.rejectedCount") !== rejected ||
      integer(graph.pendingCount, "graph.pendingCount") !== pending ||
      integer(graph.ambiguousPendingCount, "graph.ambiguousPendingCount") !== ambiguousPending ||
      integer(graph.excludedCount, "graph.excludedCount") !== excluded ||
      accepted !== graph.edges.length || ambiguousPending > pending || excluded !== rejected + pending) {
    throw new Error("Los contadores globales del grafo no coinciden con sus documentos y aristas.");
  }
  strings(graph.omissions, "graph.omissions", 10_000);
  return cloned as unknown as NarrativeActionRelationGraph;
}

function graphPart(graph: NarrativeActionRelationGraph, documentId: string): JsonValue {
  const summary = graph.documents.find(item => item.documentId === documentId);
  if (!summary) return null;
  const edges = graph.edges.filter(item => item.documentId === documentId);
  const nodeIds = new Set(edges.flatMap(item => [item.personReferenceNodeId, item.objectReferenceNodeId]));
  const nodes = graph.nodes.filter(item => nodeIds.has(item.id));
  return cloneSerializable({ summary, edges, nodes }, "document graph part");
}

function difference(previous: readonly string[], current: readonly string[]) {
  const before = new Set(previous);
  const after = new Set(current);
  return {
    added: Object.freeze([...after].filter(id => !before.has(id)).sort()),
    removed: Object.freeze([...before].filter(id => !after.has(id)).sort()),
    retained: Object.freeze([...after].filter(id => before.has(id)).sort())
  };
}

function buildDocumentChange(
  graph: NarrativeActionRelationGraph,
  documentId: string,
  previousGraph: NarrativeActionRelationGraph | null
): NarrativeActionRelationGraphDocumentChange {
  const current = graph.documents.find(item => item.documentId === documentId);
  if (!current) throw new Error("No existe resumen para " + documentId + ".");
  const previous = previousGraph?.documents.find(item => item.documentId === documentId) ?? null;
  if (previous && current.revision < previous.revision) {
    throw new RangeError("La revisión de " + documentId + " retrocede de " +
      previous.revision + " a " + current.revision + ".");
  }
  const currentEdges = graph.edges.filter(item => item.documentId === documentId);
  const previousEdges = previousGraph?.edges.filter(item => item.documentId === documentId) ?? [];
  const currentNodeIds = [...new Set(currentEdges.flatMap(item => [
    item.personReferenceNodeId, item.objectReferenceNodeId
  ]))].sort();
  const previousNodeIds = [...new Set(previousEdges.flatMap(item => [
    item.personReferenceNodeId, item.objectReferenceNodeId
  ]))].sort();
  const edgeDiff = difference(previousEdges.map(item => item.id), currentEdges.map(item => item.id));
  const nodeDiff = difference(previousNodeIds, currentNodeIds);
  let changeKind: NarrativeActionRelationGraphDocumentChangeKind = "initial";
  if (previous) {
    if (current.revision > previous.revision) changeKind = "revision-advanced";
    else changeKind = canonicalJson(graphPart(previousGraph!, documentId)) ===
      canonicalJson(graphPart(graph, documentId)) ? "unchanged" : "review-updated";
  }
  return Object.freeze({
    documentId,
    previousRevision: previous?.revision ?? null,
    revision: current.revision,
    changeKind,
    addedEdgeIds: edgeDiff.added,
    removedEdgeIds: edgeDiff.removed,
    retainedEdgeIds: edgeDiff.retained,
    addedNodeIds: nodeDiff.added,
    removedNodeIds: nodeDiff.removed,
    retainedNodeIds: nodeDiff.retained
  });
}

function latestGraph(
  entries: readonly NarrativeActionRelationGraphHistoryEntry[],
  documentId: string
): NarrativeActionRelationGraph | null {
  for (let index = entries.length - 1; index >= 0; index -= 1) {
    const candidate = entries[index]!.graph;
    if (candidate.documents.some(item => item.documentId === documentId)) return candidate;
  }
  return null;
}

function expectedChanges(
  graph: NarrativeActionRelationGraph,
  previousEntries: readonly NarrativeActionRelationGraphHistoryEntry[]
): readonly NarrativeActionRelationGraphDocumentChange[] {
  return Object.freeze(graph.documents.map(item => buildDocumentChange(
    graph, item.documentId, latestGraph(previousEntries, item.documentId)
  )));
}

function validateHistory(value: unknown, projectId: string): NarrativeActionRelationGraphHistoryState {
  const cloned = cloneSerializable(value, "history");
  const history = asRecord(cloned, "history");
  if (history.contractVersion !== NARRATIVE_ACTION_RELATION_GRAPH_HISTORY_CONTRACT_VERSION ||
      text(history.projectId, "history.projectId", 256) !== projectId) {
    throw new Error("El historial usa otro proyecto o una versión de contrato no compatible.");
  }
  const lastSequence = integer(history.lastSequence, "history.lastSequence");
  if (!Array.isArray(history.entries) ||
      history.entries.length > MAX_NARRATIVE_ACTION_RELATION_GRAPH_HISTORY_SNAPSHOTS ||
      lastSequence !== history.entries.length) {
    throw new Error("La secuencia del historial no coincide con sus entradas.");
  }
  const entries: NarrativeActionRelationGraphHistoryEntry[] = [];
  let totalEdges = 0, totalNodes = 0, totalDocuments = 0;
  for (let index = 0; index < history.entries.length; index += 1) {
    const raw = asRecord(history.entries[index], "history.entries[" + index + "]");
    const sequence = integer(raw.sequence, "entry.sequence");
    const expectedId = "graph-history-" + (index + 1);
    if (sequence !== index + 1 || raw.snapshotId !== expectedId ||
        raw.previousSnapshotId !== (sequence === 1 ? null : "graph-history-" + (sequence - 1))) {
      throw new Error("La cadena de secuencias del historial está rota o fue reordenada.");
    }
    const graph = validateGraph(raw.graph, projectId);
    if (canonicalJson(cloneSerializable(raw.documentRevisions, "entry.documentRevisions")) !==
        canonicalJson(cloneSerializable(graph.documentRevisions, "graph.documentRevisions"))) {
      throw new Error("La entrada no conserva el mapa de revisiones del grafo.");
    }
    const changes = expectedChanges(graph, entries);
    if (canonicalJson(cloneSerializable(raw.documentChanges, "entry.documentChanges")) !==
        canonicalJson(cloneSerializable(changes, "expected document changes"))) {
      throw new Error("El delta documental del historial no corresponde a los grafos previos.");
    }
    entries.push(Object.freeze({
      sequence,
      snapshotId: expectedId,
      previousSnapshotId: sequence === 1 ? null : "graph-history-" + (sequence - 1),
      documentRevisions: Object.freeze({ ...graph.documentRevisions }),
      graph,
      documentChanges: changes
    }));
    totalEdges += graph.edges.length;
    totalNodes += graph.nodes.length;
    totalDocuments += graph.documents.length;
  }
  if (totalEdges > MAX_NARRATIVE_ACTION_RELATION_GRAPH_HISTORY_TOTAL_EDGES ||
      totalNodes > MAX_NARRATIVE_ACTION_RELATION_GRAPH_HISTORY_TOTAL_NODES ||
      totalDocuments > MAX_NARRATIVE_ACTION_RELATION_GRAPH_HISTORY_TOTAL_DOCUMENTS) {
    throw new RangeError("El historial recibido supera los límites absolutos de almacenamiento.");
  }
  return Object.freeze({
    contractVersion: NARRATIVE_ACTION_RELATION_GRAPH_HISTORY_CONTRACT_VERSION,
    projectId,
    lastSequence,
    entries: Object.freeze(entries)
  });
}

export function createEmptyNarrativeActionRelationGraphHistory(input: {
  readonly projectId: string;
}): NarrativeActionRelationGraphHistoryState {
  if (!input || typeof input !== "object") throw new TypeError("input es obligatorio.");
  const projectId = text(input.projectId, "projectId", 256);
  return Object.freeze({
    contractVersion: NARRATIVE_ACTION_RELATION_GRAPH_HISTORY_CONTRACT_VERSION,
    projectId,
    lastSequence: 0,
    entries: Object.freeze([])
  });
}

export interface AppendNarrativeActionRelationGraphHistoryInput {
  readonly history: NarrativeActionRelationGraphHistoryState;
  readonly graph: NarrativeActionRelationGraph;
  readonly maxSnapshots?: number;
  readonly maxTotalEdges?: number;
  readonly maxTotalNodes?: number;
  readonly maxTotalDocuments?: number;
}

export interface AppendNarrativeActionRelationGraphHistoryResult {
  readonly history: NarrativeActionRelationGraphHistoryState;
  readonly appended: boolean;
  readonly snapshotId: string;
  readonly duplicateOfSnapshotId: string | null;
}

function effectiveBudget(value: number | undefined, fallback: number, maximum: number, label: string): number {
  const resolved = value ?? fallback;
  if (!Number.isSafeInteger(resolved) || resolved < 1 || resolved > maximum) {
    throw new RangeError(label + " está fuera del límite permitido.");
  }
  return resolved;
}

/**
 * Creates a new immutable history state. The caller must persist it atomically
 * (compare-and-swap using lastSequence) outside this package. No storage or
 * hidden mutable state is used here.
 */
export function appendNarrativeActionRelationGraphHistory(
  input: AppendNarrativeActionRelationGraphHistoryInput
): AppendNarrativeActionRelationGraphHistoryResult {
  if (!input || typeof input !== "object") throw new TypeError("input es obligatorio.");
  const raw = asRecord(input.history, "history");
  const projectId = text(raw.projectId, "history.projectId", 256);
  const history = validateHistory(input.history, projectId);
  const graph = validateGraph(input.graph, projectId);

  for (const entry of history.entries) {
    if (canonicalJson(cloneSerializable(entry.graph, "entry.graph")) ===
        canonicalJson(cloneSerializable(graph, "graph"))) {
      return Object.freeze({
        history,
        appended: false,
        snapshotId: entry.snapshotId,
        duplicateOfSnapshotId: entry.snapshotId
      });
    }
  }

  const maxSnapshots = effectiveBudget(input.maxSnapshots,
    DEFAULT_NARRATIVE_ACTION_RELATION_GRAPH_HISTORY_SNAPSHOTS,
    MAX_NARRATIVE_ACTION_RELATION_GRAPH_HISTORY_SNAPSHOTS, "maxSnapshots");
  const maxTotalEdges = effectiveBudget(input.maxTotalEdges,
    DEFAULT_NARRATIVE_ACTION_RELATION_GRAPH_HISTORY_TOTAL_EDGES,
    MAX_NARRATIVE_ACTION_RELATION_GRAPH_HISTORY_TOTAL_EDGES, "maxTotalEdges");
  const maxTotalNodes = effectiveBudget(input.maxTotalNodes,
    DEFAULT_NARRATIVE_ACTION_RELATION_GRAPH_HISTORY_TOTAL_NODES,
    MAX_NARRATIVE_ACTION_RELATION_GRAPH_HISTORY_TOTAL_NODES, "maxTotalNodes");
  const maxTotalDocuments = effectiveBudget(input.maxTotalDocuments,
    DEFAULT_NARRATIVE_ACTION_RELATION_GRAPH_HISTORY_TOTAL_DOCUMENTS,
    MAX_NARRATIVE_ACTION_RELATION_GRAPH_HISTORY_TOTAL_DOCUMENTS, "maxTotalDocuments");

  const totalEdges = history.entries.reduce((sum, entry) => sum + entry.graph.edges.length, graph.edges.length);
  const totalNodes = history.entries.reduce((sum, entry) => sum + entry.graph.nodes.length, graph.nodes.length);
  const totalDocuments = history.entries.reduce((sum, entry) => sum + entry.graph.documents.length, graph.documents.length);
  if (history.entries.length + 1 > maxSnapshots) {
    throw new NarrativeActionRelationGraphHistoryBudgetError("snapshots", history.entries.length + 1, maxSnapshots);
  }
  if (totalEdges > maxTotalEdges) throw new NarrativeActionRelationGraphHistoryBudgetError("edges", totalEdges, maxTotalEdges);
  if (totalNodes > maxTotalNodes) throw new NarrativeActionRelationGraphHistoryBudgetError("nodes", totalNodes, maxTotalNodes);
  if (totalDocuments > maxTotalDocuments) {
    throw new NarrativeActionRelationGraphHistoryBudgetError("documents", totalDocuments, maxTotalDocuments);
  }

  const sequence = history.lastSequence + 1;
  const snapshotId = "graph-history-" + sequence;
  const entry: NarrativeActionRelationGraphHistoryEntry = Object.freeze({
    sequence,
    snapshotId,
    previousSnapshotId: history.entries.length === 0
      ? null
      : history.entries[history.entries.length - 1]!.snapshotId,
    documentRevisions: Object.freeze({ ...graph.documentRevisions }),
    graph,
    documentChanges: expectedChanges(graph, history.entries)
  });
  const nextHistory: NarrativeActionRelationGraphHistoryState = Object.freeze({
    contractVersion: NARRATIVE_ACTION_RELATION_GRAPH_HISTORY_CONTRACT_VERSION,
    projectId,
    lastSequence: sequence,
    entries: Object.freeze([...history.entries, entry])
  });
  return Object.freeze({
    history: nextHistory,
    appended: true,
    snapshotId,
    duplicateOfSnapshotId: null
  });
}


/**
 * Validates and restores a caller- or store-supplied history envelope.
 * The returned value is a detached, deeply frozen JSON-safe snapshot.
 */
export function validateNarrativeActionRelationGraphHistoryState(input: {
  readonly history: unknown;
  readonly projectId: string;
}): NarrativeActionRelationGraphHistoryState {
  if (!input || typeof input !== "object") throw new TypeError("input es obligatorio.");
  const projectId = text(input.projectId, "projectId", 256);
  return validateHistory(input.history, projectId);
}
