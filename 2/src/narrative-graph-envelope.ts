import type { NarrativeActionRelationGraph } from "./narrative-action-relation-graph.js";
import {
  MAX_NARRATIVE_ACTION_RELATION_GRAPH_DOCUMENTS,
  MAX_NARRATIVE_ACTION_RELATION_GRAPH_EDGES,
  MAX_NARRATIVE_ACTION_RELATION_GRAPH_NODES
} from "./narrative-action-relation-graph.js";
import type { NarrativeObjectEventGraph } from "./narrative-object-event-graph.js";
import {
  MAX_NARRATIVE_OBJECT_EVENT_GRAPH_DOCUMENTS,
  MAX_NARRATIVE_OBJECT_EVENT_GRAPH_EDGES,
  MAX_NARRATIVE_OBJECT_EVENT_GRAPH_EVENTS,
  MAX_NARRATIVE_OBJECT_EVENT_GRAPH_NODES
} from "./narrative-object-event-graph.js";
import { NARRATIVE_OBJECT_EVENT_KINDS } from "./narrative-object-events.js";

export const NARRATIVE_GRAPH_ENVELOPE_MODULE_VERSION = "0.1.0" as const;
export const NARRATIVE_GRAPH_ENVELOPE_CONTRACT_VERSION = "1.0.0" as const;
export const NARRATIVE_GRAPH_ENVELOPE_SCHEMA_ID = "narrative.graph-envelope" as const;
export const MAX_NARRATIVE_GRAPH_ENVELOPE_DOCUMENTS = 1_000;
export const MAX_NARRATIVE_GRAPH_ENVELOPE_FAMILIES = 2;
export const MAX_NARRATIVE_GRAPH_ENVELOPE_JSON_VALUES = 2_000_000;
export const MAX_NARRATIVE_GRAPH_ENVELOPE_STRING_UNITS = 1_000_000;
export const MAX_NARRATIVE_GRAPH_ENVELOPE_TOTAL_STRING_UNITS = 8_000_000;
export const MAX_NARRATIVE_GRAPH_ENVELOPE_DEPTH = 32;

export const NARRATIVE_GRAPH_FAMILY_IDS = Object.freeze([
  "action-relation",
  "object-event"
] as const);

export type NarrativeGraphFamilyId = (typeof NARRATIVE_GRAPH_FAMILY_IDS)[number];

const FAMILY_ARTIFACT_IDS = Object.freeze({
  "action-relation": "narrative.action-relation-graphs",
  "object-event": "narrative.object-event-graphs"
} as const);

const ENVELOPE_LIMITATIONS = Object.freeze([
  "El sobre conserva cada familia por separado; no aplana ni fusiona nodos, aristas, identidades o afirmaciones entre familias.",
  "La presencia de todas las familias actualmente admitidas no equivale a completar NAR-021 ni garantiza cobertura narrativa.",
  "La evidencia literal fue verificada por los agregadores de origen; el sobre solo vuelve a comprobar proyecto, documento, revisión y estructura UTF-16, porque no recibe el texto fuente.",
  "reviewerId y reviewedAt son metadatos declarados por el caller; este paquete no autentica al revisor ni sustituye la autorización del anfitrión.",
  "El sobre es un objeto serializable en memoria; no implementa persistencia, compare-and-swap, sincronización ni política de retención."
] as const);

type JsonPrimitive = string | number | boolean | null;
type JsonValue = JsonPrimitive | JsonValue[] | { [key: string]: JsonValue };

export interface NarrativeActionRelationGraphFamilyEntry {
  readonly familyId: "action-relation";
  readonly artifactId: "narrative.action-relation-graphs";
  readonly contractVersion: "1.0.0";
  readonly graph: NarrativeActionRelationGraph;
}

export interface NarrativeObjectEventGraphFamilyEntry {
  readonly familyId: "object-event";
  readonly artifactId: "narrative.object-event-graphs";
  readonly contractVersion: "1.0.0";
  readonly graph: NarrativeObjectEventGraph;
}

export type NarrativeGraphFamilyEntry =
  | NarrativeActionRelationGraphFamilyEntry
  | NarrativeObjectEventGraphFamilyEntry;

export interface NarrativeGraphEnvelope {
  readonly schemaId: typeof NARRATIVE_GRAPH_ENVELOPE_SCHEMA_ID;
  readonly contractVersion: typeof NARRATIVE_GRAPH_ENVELOPE_CONTRACT_VERSION;
  readonly scope: "known-reviewed-families";
  readonly status: "complete" | "partial";
  readonly projectId: string;
  readonly documentIds: readonly string[];
  readonly documentRevisions: Readonly<Record<string, number>>;
  readonly families: readonly NarrativeGraphFamilyEntry[];
  readonly availableFamilies: readonly NarrativeGraphFamilyId[];
  readonly missingFamilies: readonly NarrativeGraphFamilyId[];
  readonly omissions: readonly string[];
  readonly limitations: readonly string[];
}

export interface CreateNarrativeGraphEnvelopeInput {
  readonly projectId: string;
  readonly documentIds: readonly string[];
  readonly documentRevisions: Readonly<Record<string, number>>;
  readonly actionRelationGraph?: NarrativeActionRelationGraph;
  readonly objectEventGraph?: NarrativeObjectEventGraph;
}

interface CloneBudget {
  values: number;
  stringUnits: number;
  readonly ancestors: WeakSet<object>;
}

function fail(label: string, message: string): never {
  throw new TypeError(label + ": " + message);
}

function readRecord(value: unknown, label: string): Record<string, unknown> {
  if (typeof value !== "object" || value === null || Array.isArray(value)) {
    return fail(label, "debe ser un objeto plano.");
  }
  const prototype = Object.getPrototypeOf(value);
  if (prototype !== Object.prototype && prototype !== null) {
    return fail(label, "debe ser un objeto plano.");
  }
  for (const key of Reflect.ownKeys(value)) {
    if (typeof key !== "string") return fail(label, "no admite claves Symbol.");
    const descriptor = Object.getOwnPropertyDescriptor(value, key);
    if (!descriptor || descriptor.enumerable !== true || !("value" in descriptor)) {
      return fail(label, "no admite getters, setters ni propiedades no enumerables.");
    }
  }
  return value as Record<string, unknown>;
}

function exactRecord(
  value: unknown,
  label: string,
  expectedKeys: readonly string[]
): Record<string, unknown> {
  const record = readRecord(value, label);
  const keys = Reflect.ownKeys(record);
  if (keys.length !== expectedKeys.length ||
      keys.some(key => typeof key !== "string" || !expectedKeys.includes(key))) {
    return fail(label, "no cumple el conjunto exacto de propiedades.");
  }
  return record;
}

function allowedInputRecord(
  value: unknown,
  label: string,
  requiredKeys: readonly string[],
  optionalKeys: readonly string[]
): Record<string, unknown> {
  const record = readRecord(value, label);
  const keys = Reflect.ownKeys(record);
  if (requiredKeys.some(key => !Object.prototype.hasOwnProperty.call(record, key)) ||
      keys.some(key => typeof key !== "string" ||
        (!requiredKeys.includes(key) && !optionalKeys.includes(key)))) {
    return fail(label, "contiene propiedades ausentes o no admitidas.");
  }
  return record;
}

function readArray(
  value: unknown,
  label: string,
  maximum: number,
  minimum = 0
): readonly unknown[] {
  if (!Array.isArray(value) || value.length < minimum || value.length > maximum) {
    return fail(label, "debe ser un array dentro del presupuesto.");
  }
  const keys = Reflect.ownKeys(value);
  if (keys.length !== value.length + 1 || keys.some(key =>
    key !== "length" && (typeof key !== "string" ||
      !/^(0|[1-9][0-9]*)$/u.test(key) || Number(key) >= value.length))) {
    return fail(label, "no admite propiedades adicionales.");
  }
  const result: unknown[] = [];
  for (let index = 0; index < value.length; index += 1) {
    const descriptor = Object.getOwnPropertyDescriptor(value, String(index));
    if (!descriptor || descriptor.enumerable !== true || !("value" in descriptor)) {
      return fail(label, "no admite huecos, getters ni setters.");
    }
    result.push(descriptor.value);
  }
  return result;
}

function readString(value: unknown, label: string, maximum = 4_000): string {
  if (typeof value !== "string" || value.length === 0 ||
      value.length > maximum || value.trim() !== value) {
    return fail(label, "debe ser una cadena no vacía dentro del límite y sin espacios exteriores.");
  }
  return value;
}

function readCount(value: unknown, label: string): number {
  if (typeof value !== "number" || !Number.isSafeInteger(value) || value < 0) {
    return fail(label, "debe ser un entero seguro no negativo.");
  }
  return value;
}

function readTimestamp(value: unknown, label: string): string {
  const timestamp = readString(value, label, 64);
  const pattern = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(?:\.\d{1,3})?(?:Z|[+-]\d{2}:\d{2})$/u;
  if (!pattern.test(timestamp) || !Number.isFinite(Date.parse(timestamp))) {
    return fail(label, "debe ser una fecha ISO 8601 con zona horaria.");
  }
  return timestamp;
}

function readStringArray(
  value: unknown,
  label: string,
  maximum: number,
  itemMaximum = 4_000
): readonly string[] {
  return readArray(value, label, maximum).map((item, index) =>
    readString(item, label + "[" + index + "]", itemMaximum)
  );
}

function readDocumentIds(value: unknown): readonly string[] {
  const ids = readArray(value, "documentIds", MAX_NARRATIVE_GRAPH_ENVELOPE_DOCUMENTS, 1)
    .map((item, index) => readString(item, "documentIds[" + index + "]", 256));
  if (new Set(ids).size !== ids.length) {
    return fail("documentIds", "contiene identificadores duplicados.");
  }
  return ids;
}

function readRevisionMap(
  value: unknown,
  documentIds: readonly string[],
  label: string
): Readonly<Record<string, number>> {
  const record = readRecord(value, label);
  const keys = Reflect.ownKeys(record);
  if (keys.length !== documentIds.length ||
      keys.some(key => typeof key !== "string" || !documentIds.includes(key))) {
    return fail(label, "debe contener exactamente las revisiones de los documentos seleccionados.");
  }
  const revisions: Record<string, number> = {};
  for (const documentId of documentIds) {
    const descriptor = Object.getOwnPropertyDescriptor(record, documentId);
    if (!descriptor || descriptor.enumerable !== true || !("value" in descriptor)) {
      return fail(label + "." + documentId, "debe ser una propiedad de datos enumerable.");
    }
    Object.defineProperty(revisions, documentId, {
      value: readCount(descriptor.value, label + "." + documentId),
      enumerable: true,
      writable: true,
      configurable: true
    });
  }
  return Object.freeze(revisions);
}

function assertRevisionCoverage(
  graphRevisions: unknown,
  documentIds: readonly string[],
  expectedRevisions: Readonly<Record<string, number>>,
  label: string
): void {
  const actual = readRevisionMap(graphRevisions, documentIds, label);
  for (const documentId of documentIds) {
    if (actual[documentId] !== expectedRevisions[documentId]) {
      throw new Error(label + " no coincide con la revisión seleccionada de " + documentId + ".");
    }
  }
}

function assertDocumentSummaryOrder(
  value: unknown,
  documentIds: readonly string[],
  revisions: Readonly<Record<string, number>>,
  family: "action-relation" | "object-event"
): readonly Record<string, unknown>[] {
  const documents = readArray(value, family + ".documents", MAX_NARRATIVE_GRAPH_ENVELOPE_DOCUMENTS, 1);
  if (documents.length !== documentIds.length) {
    throw new Error(family + ".documents no cubre exactamente el conjunto seleccionado.");
  }
  const result: Record<string, unknown>[] = [];
  const actionKeys = [
    "documentId", "revision", "reviewId", "reviewerId", "reviewedAt",
    "acceptedCount", "rejectedCount", "pendingCount", "ambiguousPendingCount",
    "excludedCount", "omissions"
  ];
  const objectKeys = [
    "documentId", "revision", "reviewId", "reviewerId", "reviewedAt",
    "eventCount", "confirmedCount", "rejectedCount", "pendingCount",
    "ambiguousCount", "warnings", "omissions"
  ];
  for (let index = 0; index < documents.length; index += 1) {
    const item = exactRecord(
      documents[index],
      family + ".documents[" + index + "]",
      family === "action-relation" ? actionKeys : objectKeys
    );
    const documentId = readString(item.documentId, family + ".documentId", 256);
    if (documentId !== documentIds[index] ||
        readCount(item.revision, family + ".revision") !== revisions[documentId]) {
      throw new Error(family + ".documents no sigue el orden o las revisiones declaradas.");
    }
    readString(item.reviewId, family + ".reviewId", 256);
    readString(item.reviewerId, family + ".reviewerId", 256);
    readTimestamp(item.reviewedAt, family + ".reviewedAt");
    if (family === "action-relation") {
      const accepted = readCount(item.acceptedCount, "acceptedCount");
      const rejected = readCount(item.rejectedCount, "rejectedCount");
      const pending = readCount(item.pendingCount, "pendingCount");
      const ambiguous = readCount(item.ambiguousPendingCount, "ambiguousPendingCount");
      const excluded = readCount(item.excludedCount, "excludedCount");
      if (ambiguous > pending || excluded !== rejected + pending || accepted > MAX_NARRATIVE_ACTION_RELATION_GRAPH_EDGES) {
        throw new Error("Los contadores del resumen action-relation son inconsistentes.");
      }
      readStringArray(item.omissions, "action-relation.omissions", 1_000, 2_000);
    } else {
      const events = readCount(item.eventCount, "eventCount");
      const confirmed = readCount(item.confirmedCount, "confirmedCount");
      readCount(item.rejectedCount, "rejectedCount");
      readCount(item.pendingCount, "pendingCount");
      readCount(item.ambiguousCount, "ambiguousCount");
      if (events !== confirmed || events > MAX_NARRATIVE_OBJECT_EVENT_GRAPH_EVENTS) {
        throw new Error("Los contadores del resumen object-event son inconsistentes.");
      }
      readStringArray(item.warnings, "object-event.warnings", 5_000, 2_000);
      readStringArray(item.omissions, "object-event.omissions", 5_000, 2_000);
    }
    result.push(item);
  }
  return result;
}

function readEvidenceExcerpt(value: unknown, label: string): string {
  if (typeof value !== "string" || value.length === 0 || value.length > 8_192) {
    return fail(label, "debe ser un fragmento literal no vacío dentro del límite.");
  }
  return value;
}

function validateEvidence(
  value: unknown,
  label: string,
  documentId: string,
  revision: number,
  requireProjectId: boolean,
  projectId: string,
  allowProjectId = false
): string {
  const rawEvidence = readRecord(value, label);
  const hasProjectId = Object.prototype.hasOwnProperty.call(rawEvidence, "projectId");
  if ((requireProjectId && !hasProjectId) || (!requireProjectId && !allowProjectId && hasProjectId)) {
    throw new Error(label + " no conserva la presencia de projectId exigida por la familia.");
  }
  const keys = hasProjectId
    ? ["documentId", "revision", "start", "end", "excerpt", "projectId"]
    : ["documentId", "revision", "start", "end", "excerpt"];
  const evidence = exactRecord(rawEvidence, label, keys);
  if (readString(evidence.documentId, label + ".documentId", 256) !== documentId ||
      readCount(evidence.revision, label + ".revision") !== revision) {
    throw new Error(label + " pertenece a otro documento o revisión.");
  }
  const start = readCount(evidence.start, label + ".start");
  const end = readCount(evidence.end, label + ".end");
  const excerpt = readEvidenceExcerpt(evidence.excerpt, label + ".excerpt");
  if (end <= start || end - start !== excerpt.length) {
    throw new Error(label + " no conserva un span UTF-16 consistente.");
  }
  if (hasProjectId &&
      readString(evidence.projectId, label + ".projectId", 256) !== projectId) {
    throw new Error(label + " pertenece a otro proyecto.");
  }
  return excerpt;
}

function validateActionRelationGraph(
  value: unknown,
  projectId: string,
  documentIds: readonly string[],
  revisions: Readonly<Record<string, number>>
): void {
  const graph = exactRecord(value, "action-relation.graph", [
    "contractVersion", "sourceProjectionContractVersion", "projectId", "documentRevisions",
    "documents", "nodes", "edges", "acceptedCount", "rejectedCount", "pendingCount",
    "ambiguousPendingCount", "excludedCount", "omissions"
  ]);
  if (graph.contractVersion !== "1.0.0" ||
      graph.sourceProjectionContractVersion !== "1.0.0" ||
      readString(graph.projectId, "action-relation.projectId", 256) !== projectId) {
    throw new Error("El grafo action-relation usa proyecto o contrato incompatible.");
  }
  assertRevisionCoverage(graph.documentRevisions, documentIds, revisions, "action-relation.documentRevisions");
  const summaries = assertDocumentSummaryOrder(
    graph.documents, documentIds, revisions, "action-relation"
  );
  const nodeValues = readArray(graph.nodes, "action-relation.nodes", MAX_NARRATIVE_ACTION_RELATION_GRAPH_NODES);
  const edgeValues = readArray(graph.edges, "action-relation.edges", MAX_NARRATIVE_ACTION_RELATION_GRAPH_EDGES);
  const nodeKinds = new Map<string, "person-reference" | "object-reference">();
  const referenceKeys = new Set<string>();
  for (let index = 0; index < nodeValues.length; index += 1) {
    const node = exactRecord(nodeValues[index], "action-relation.nodes[" + index + "]", [
      "id", "projectId", "referenceId", "kind"
    ]);
    const id = readString(node.id, "action-relation.node.id", 16_384);
    if (nodeKinds.has(id) || readString(node.projectId, "node.projectId", 256) !== projectId ||
        (node.kind !== "person-reference" && node.kind !== "object-reference")) {
      throw new Error("El grafo action-relation contiene un nodo duplicado, ajeno o de tipo inválido.");
    }
    const referenceId = readString(node.referenceId, "node.referenceId", 256);
    const referenceKey = node.kind + "\u0000" + referenceId;
    if (referenceKeys.has(referenceKey)) {
      throw new Error("El grafo action-relation duplica una referencia del mismo tipo.");
    }
    referenceKeys.add(referenceKey);
    nodeKinds.set(id, node.kind);
  }

  const summaryByDocument = new Map<string, Record<string, unknown>>();
  for (const summary of summaries) summaryByDocument.set(summary.documentId as string, summary);
  const usedNodes = new Set<string>();
  const edgeIds = new Set<string>();
  const acceptedEdgesByDocument = new Map<string, number>();
  for (let index = 0; index < edgeValues.length; index += 1) {
    const edge = exactRecord(edgeValues[index], "action-relation.edges[" + index + "]", [
      "id", "kind", "documentId", "revision", "personReferenceNodeId",
      "objectReferenceNodeId", "actionPhrase", "eventKind", "sourceCandidateId",
      "sourceObjectEventCandidateId", "sourceSharedSubjectFindingId", "reviewId",
      "reviewerId", "reviewedAt", "evidence", "limitations"
    ]);
    const id = readString(edge.id, "action-relation.edge.id", 65_536);
    const documentId = readString(edge.documentId, "edge.documentId", 256);
    const summary = summaryByDocument.get(documentId);
    const revision = readCount(edge.revision, "edge.revision");
    if (edgeIds.has(id) || edge.kind !== "reviewed-action-object-association" ||
        !summary || revision !== revisions[documentId] ||
        edge.reviewId !== summary.reviewId || edge.reviewerId !== summary.reviewerId ||
        edge.reviewedAt !== summary.reviewedAt) {
      throw new Error("Una arista action-relation tiene identidad, revisión o procedencia inconsistente.");
    }
    const personId = readString(edge.personReferenceNodeId, "edge.personReferenceNodeId", 16_384);
    const objectId = readString(edge.objectReferenceNodeId, "edge.objectReferenceNodeId", 16_384);
    if (nodeKinds.get(personId) !== "person-reference" ||
        nodeKinds.get(objectId) !== "object-reference") {
      throw new Error("Una arista action-relation apunta a nodos inexistentes o de tipo incorrecto.");
    }
    usedNodes.add(personId);
    usedNodes.add(objectId);
    readString(edge.actionPhrase, "edge.actionPhrase", 1_024);
    if (typeof edge.eventKind !== "string" ||
        !(NARRATIVE_OBJECT_EVENT_KINDS as readonly string[]).includes(edge.eventKind)) {
      throw new Error("Una arista action-relation contiene un eventKind no admitido.");
    }
    readString(edge.sourceCandidateId, "edge.sourceCandidateId", 2_048);
    readString(edge.sourceObjectEventCandidateId, "edge.sourceObjectEventCandidateId", 2_048);
    readString(edge.sourceSharedSubjectFindingId, "edge.sourceSharedSubjectFindingId", 2_048);
    const evidence = exactRecord(edge.evidence, "edge.evidence", ["person", "action", "objectEvent"]);
    validateEvidence(evidence.person, "edge.evidence.person", documentId, revision, false, projectId, true);
    const actionExcerpt = validateEvidence(
      evidence.action, "edge.evidence.action", documentId, revision, false, projectId, true
    );
    if (actionExcerpt.normalize("NFC").toLocaleLowerCase() !==
        (edge.actionPhrase as string).normalize("NFC").toLocaleLowerCase()) {
      throw new Error("La evidencia de acción no coincide con actionPhrase.");
    }
    validateEvidence(evidence.objectEvent, "edge.evidence.objectEvent", documentId, revision, false, projectId, true);
    readStringArray(edge.limitations, "edge.limitations", 100, 2_000);
    edgeIds.add(id);
    acceptedEdgesByDocument.set(documentId, (acceptedEdgesByDocument.get(documentId) ?? 0) + 1);
  }
  for (const summary of summaries) {
    if ((acceptedEdgesByDocument.get(summary.documentId as string) ?? 0) !== summary.acceptedCount) {
      throw new Error("Las aristas action-relation no coinciden con acceptedCount por documento.");
    }
  }
  if (usedNodes.size !== nodeKinds.size) {
    throw new Error("El grafo action-relation contiene nodos sin aristas.");
  }

  const accepted = readCount(graph.acceptedCount, "action-relation.acceptedCount");
  const rejected = readCount(graph.rejectedCount, "action-relation.rejectedCount");
  const pending = readCount(graph.pendingCount, "action-relation.pendingCount");
  const ambiguous = readCount(graph.ambiguousPendingCount, "action-relation.ambiguousPendingCount");
  const excluded = readCount(graph.excludedCount, "action-relation.excludedCount");
  const expectedAccepted = summaries.reduce((sum, item) => sum + (item.acceptedCount as number), 0);
  const expectedRejected = summaries.reduce((sum, item) => sum + (item.rejectedCount as number), 0);
  const expectedPending = summaries.reduce((sum, item) => sum + (item.pendingCount as number), 0);
  const expectedAmbiguous = summaries.reduce((sum, item) => sum + (item.ambiguousPendingCount as number), 0);
  const expectedExcluded = summaries.reduce((sum, item) => sum + (item.excludedCount as number), 0);
  if (accepted !== edgeValues.length || accepted !== expectedAccepted ||
      rejected !== expectedRejected || pending !== expectedPending ||
      ambiguous !== expectedAmbiguous || excluded !== expectedExcluded) {
    throw new Error("Los totales del grafo action-relation no coinciden con sus documentos y aristas.");
  }
  readStringArray(graph.omissions, "action-relation.omissions", 5_000, 2_000);
}

function validateObjectEventGraph(
  value: unknown,
  projectId: string,
  documentIds: readonly string[],
  revisions: Readonly<Record<string, number>>
): void {
  const graph = exactRecord(value, "object-event.graph", [
    "contractVersion", "projectId", "documentIds", "documentRevisions", "documents",
    "nodes", "edges", "eventCount", "confirmedCount", "rejectedCount", "pendingCount",
    "ambiguousCount", "omissions"
  ]);
  if (graph.contractVersion !== "1.0.0" ||
      readString(graph.projectId, "object-event.projectId", 256) !== projectId) {
    throw new Error("El grafo object-event usa proyecto o contrato incompatible.");
  }
  const graphDocumentIds = readDocumentIds(graph.documentIds);
  if (graphDocumentIds.length !== documentIds.length ||
      graphDocumentIds.some((id, index) => id !== documentIds[index])) {
    throw new Error("object-event.documentIds no coincide con el orden documental del sobre.");
  }
  assertRevisionCoverage(graph.documentRevisions, documentIds, revisions, "object-event.documentRevisions");
  const summaries = assertDocumentSummaryOrder(
    graph.documents, documentIds, revisions, "object-event"
  );
  const nodeValues = readArray(graph.nodes, "object-event.nodes", MAX_NARRATIVE_OBJECT_EVENT_GRAPH_NODES);
  const edgeValues = readArray(graph.edges, "object-event.edges", MAX_NARRATIVE_OBJECT_EVENT_GRAPH_EDGES);
  const nodeById = new Map<string, Record<string, unknown>>();
  const eventNodes = new Map<string, Record<string, unknown>>();
  const referenceKeys = new Set<string>();
  const summaryByDocument = new Map<string, Record<string, unknown>>();
  const eventsByDocument = new Map<string, number>();
  for (const summary of summaries) summaryByDocument.set(summary.documentId as string, summary);

  for (let index = 0; index < nodeValues.length; index += 1) {
    const raw = readRecord(nodeValues[index], "object-event.nodes[" + index + "]");
    const id = readString(raw.id, "object-event.node.id", 65_536);
    if (nodeById.has(id) || readString(raw.projectId, "node.projectId", 256) !== projectId) {
      throw new Error("El grafo object-event contiene nodos duplicados o de otro proyecto.");
    }
    if (raw.kind === "object-event") {
      const event = exactRecord(raw, "object-event.event-node", [
        "id", "projectId", "kind", "referenceId", "eventId", "eventKind",
        "timelineId", "chronologyOrder", "documentId", "revision", "evidence",
        "reviewId", "reviewerId", "reviewedAt"
      ]);
      const eventId = readString(event.eventId, "event.eventId", 256);
      const documentId = readString(event.documentId, "event.documentId", 256);
      const revision = readCount(event.revision, "event.revision");
      const summary = summaryByDocument.get(documentId);
      if (event.referenceId !== eventId || !summary ||
          revision !== revisions[documentId] ||
          event.reviewId !== summary.reviewId ||
          event.reviewerId !== summary.reviewerId ||
          event.reviewedAt !== summary.reviewedAt ||
          typeof event.eventKind !== "string" ||
          !(NARRATIVE_OBJECT_EVENT_KINDS as readonly string[]).includes(event.eventKind)) {
        throw new Error("Un evento object-event no coincide con su documento, revisión o revisión humana.");
      }
      readString(event.timelineId, "event.timelineId", 256);
      readCount(event.chronologyOrder, "event.chronologyOrder");
      validateEvidence(event.evidence, "event.evidence", documentId, revision, true, projectId);
      eventNodes.set(id, event);
      eventsByDocument.set(documentId, (eventsByDocument.get(documentId) ?? 0) + 1);
    } else {
      const node = exactRecord(raw, "object-event.reference-node", [
        "id", "projectId", "kind", "referenceId"
      ]);
      if (node.kind !== "object-reference" && node.kind !== "character-reference" &&
          node.kind !== "location-reference") {
        throw new Error("El grafo object-event contiene un tipo de referencia no admitido.");
      }
      const referenceId = readString(node.referenceId, "reference.referenceId", 256);
      const referenceKey = node.kind + "\u0000" + referenceId;
      if (referenceKeys.has(referenceKey)) {
        throw new Error("El grafo object-event duplica una referencia del mismo tipo.");
      }
      referenceKeys.add(referenceKey);
    }
    nodeById.set(id, raw);
  }

  const allowedRoles: Readonly<Record<string, string>> = Object.freeze({
    object: "object-reference",
    holder: "character-reference",
    location: "location-reference",
    "from-holder": "character-reference",
    "to-holder": "character-reference",
    "from-location": "location-reference",
    "to-location": "location-reference"
  });
  const rolesByEvent = new Map<string, Set<string>>();
  const usedNodes = new Set<string>();
  const edgeIds = new Set<string>();
  for (let index = 0; index < edgeValues.length; index += 1) {
    const edge = exactRecord(edgeValues[index], "object-event.edges[" + index + "]", [
      "id", "projectId", "documentId", "revision", "kind", "role",
      "sourceEventNodeId", "targetNodeId"
    ]);
    const id = readString(edge.id, "object-event.edge.id", 65_536);
    const documentId = readString(edge.documentId, "edge.documentId", 256);
    const revision = readCount(edge.revision, "edge.revision");
    const sourceId = readString(edge.sourceEventNodeId, "edge.sourceEventNodeId", 65_536);
    const targetId = readString(edge.targetNodeId, "edge.targetNodeId", 65_536);
    const event = eventNodes.get(sourceId);
    const target = nodeById.get(targetId);
    if (edgeIds.has(id) || edge.projectId !== projectId ||
        edge.kind !== "object-event-participant" ||
        !event || !target || target.kind === "object-event" ||
        event.documentId !== documentId || event.revision !== revision ||
        revisions[documentId] !== revision ||
        typeof edge.role !== "string" || allowedRoles[edge.role] !== target.kind) {
      throw new Error("Una arista object-event tiene proyecto, origen, destino, rol o revisión inválidos.");
    }
    const roles = rolesByEvent.get(sourceId) ?? new Set<string>();
    if (roles.has(edge.role)) throw new Error("Un evento object-event repite un rol de participante.");
    roles.add(edge.role);
    rolesByEvent.set(sourceId, roles);
    usedNodes.add(sourceId);
    usedNodes.add(targetId);
    edgeIds.add(id);
  }
  for (const summary of summaries) {
    if ((eventsByDocument.get(summary.documentId as string) ?? 0) !== summary.eventCount) {
      throw new Error("Los nodos de evento no coinciden con eventCount por documento.");
    }
  }
  for (const eventId of eventNodes.keys()) {
    const roles = rolesByEvent.get(eventId);
    if (!roles || !roles.has("object")) {
      throw new Error("Cada evento object-event debe enlazar exactamente un objeto.");
    }
  }
  if (usedNodes.size !== nodeById.size) {
    throw new Error("El grafo object-event contiene nodos sin enlaces de evento.");
  }

  const events = readCount(graph.eventCount, "object-event.eventCount");
  const confirmed = readCount(graph.confirmedCount, "object-event.confirmedCount");
  const rejected = readCount(graph.rejectedCount, "object-event.rejectedCount");
  const pending = readCount(graph.pendingCount, "object-event.pendingCount");
  const ambiguous = readCount(graph.ambiguousCount, "object-event.ambiguousCount");
  const expectedEvents = summaries.reduce((sum, item) => sum + (item.eventCount as number), 0);
  const expectedConfirmed = summaries.reduce((sum, item) => sum + (item.confirmedCount as number), 0);
  const expectedRejected = summaries.reduce((sum, item) => sum + (item.rejectedCount as number), 0);
  const expectedPending = summaries.reduce((sum, item) => sum + (item.pendingCount as number), 0);
  const expectedAmbiguous = summaries.reduce((sum, item) => sum + (item.ambiguousCount as number), 0);
  if (events !== eventNodes.size || events !== expectedEvents ||
      confirmed !== events || confirmed !== expectedConfirmed ||
      rejected !== expectedRejected || pending !== expectedPending || ambiguous !== expectedAmbiguous ||
      events > MAX_NARRATIVE_OBJECT_EVENT_GRAPH_EVENTS) {
    throw new Error("Los contadores del grafo object-event no coinciden con eventos y resúmenes.");
  }
  const topOmissions = readStringArray(graph.omissions, "object-event.omissions", 5_000, 2_000);
  const expectedOmissions = summaries.flatMap(item =>
    readStringArray(item.omissions, "object-event.document.omissions", 5_000, 2_000)
  );
  if (topOmissions.length !== expectedOmissions.length ||
      topOmissions.some((omission, index) => omission !== expectedOmissions[index])) {
    throw new Error("object-event.omissions no coincide con las omisiones documentales.");
  }
}

function addStringToBudget(value: string, label: string, budget: CloneBudget): void {
  if (value.length > MAX_NARRATIVE_GRAPH_ENVELOPE_STRING_UNITS) {
    throw new RangeError(label + " supera el límite de longitud.");
  }
  budget.stringUnits += value.length;
  if (budget.stringUnits > MAX_NARRATIVE_GRAPH_ENVELOPE_TOTAL_STRING_UNITS) {
    throw new RangeError("El sobre supera el presupuesto total de texto serializable.");
  }
}

function cloneJsonValue(
  value: unknown,
  label: string,
  budget: CloneBudget,
  depth: number
): JsonValue {
  budget.values += 1;
  if (budget.values > MAX_NARRATIVE_GRAPH_ENVELOPE_JSON_VALUES) {
    throw new RangeError("El sobre supera el presupuesto de valores JSON.");
  }
  if (depth > MAX_NARRATIVE_GRAPH_ENVELOPE_DEPTH) {
    throw new RangeError(label + " supera la profundidad JSON permitida.");
  }
  if (value === null || typeof value === "boolean") return value;
  if (typeof value === "string") {
    addStringToBudget(value, label, budget);
    return value;
  }
  if (typeof value === "number") {
    if (!Number.isFinite(value)) return fail(label, "no admite números no finitos.");
    return value;
  }
  if (typeof value !== "object") {
    return fail(label, "no es un valor JSON serializable.");
  }
  if (budget.ancestors.has(value)) return fail(label, "contiene una referencia cíclica.");
  budget.ancestors.add(value);
  try {
    if (Array.isArray(value)) {
      const items = readArray(value, label, 100_000);
      const clonedItems: JsonValue[] = [];
      for (let index = 0; index < items.length; index += 1) {
        clonedItems.push(cloneJsonValue(
          items[index], label + "[" + index + "]", budget, depth + 1
        ));
      }
      return clonedItems;
    }
    const record = readRecord(value, label);
    const output: Record<string, JsonValue> = {};
    for (const key of Reflect.ownKeys(record)) {
      if (typeof key !== "string") return fail(label, "no admite claves Symbol.");
      addStringToBudget(key, label + ".<key>", budget);
      const descriptor = Object.getOwnPropertyDescriptor(record, key);
      if (!descriptor || !("value" in descriptor)) return fail(label, "contiene una propiedad no serializable.");
      Object.defineProperty(output, key, {
        value: cloneJsonValue(descriptor.value, label + "." + key, budget, depth + 1),
        enumerable: true,
        writable: true,
        configurable: true
      });
    }
    return output;
  } finally {
    budget.ancestors.delete(value);
  }
}

function deepFreezeJson(value: JsonValue): JsonValue {
  if (Array.isArray(value)) {
    for (const item of value) deepFreezeJson(item);
    return Object.freeze(value);
  }
  if (value !== null && typeof value === "object") {
    for (const item of Object.values(value)) deepFreezeJson(item);
    return Object.freeze(value);
  }
  return value;
}

function canonicalFamilyIds(
  families: readonly { readonly familyId: NarrativeGraphFamilyId }[]
): readonly NarrativeGraphFamilyId[] {
  return NARRATIVE_GRAPH_FAMILY_IDS.filter(id =>
    families.some(family => family.familyId === id)
  );
}

function expectedMissingFamilies(
  available: readonly NarrativeGraphFamilyId[]
): readonly NarrativeGraphFamilyId[] {
  return NARRATIVE_GRAPH_FAMILY_IDS.filter(id => !available.includes(id));
}

function validateEnvelopeRecord(value: unknown): NarrativeGraphEnvelope {
  const envelope = exactRecord(value, "envelope", [
    "schemaId", "contractVersion", "scope", "status", "projectId", "documentIds",
    "documentRevisions", "families", "availableFamilies", "missingFamilies",
    "omissions", "limitations"
  ]);
  if (envelope.schemaId !== NARRATIVE_GRAPH_ENVELOPE_SCHEMA_ID ||
      envelope.contractVersion !== NARRATIVE_GRAPH_ENVELOPE_CONTRACT_VERSION ||
      envelope.scope !== "known-reviewed-families") {
    throw new Error("El sobre narrativo usa un schema, versión o scope no compatible.");
  }
  const projectId = readString(envelope.projectId, "envelope.projectId", 256);
  const documentIds = readDocumentIds(envelope.documentIds);
  const revisions = readRevisionMap(envelope.documentRevisions, documentIds, "envelope.documentRevisions");
  const rawFamilies = readArray(envelope.families, "envelope.families", MAX_NARRATIVE_GRAPH_ENVELOPE_FAMILIES, 1);
  const familyIds = new Set<NarrativeGraphFamilyId>();
  const entries: NarrativeGraphFamilyEntry[] = [];
  for (let index = 0; index < rawFamilies.length; index += 1) {
    const raw = readRecord(rawFamilies[index], "envelope.families[" + index + "]");
    const familyId = raw.familyId;
    if (familyId !== "action-relation" && familyId !== "object-event") {
      throw new Error("El sobre contiene una familia desconocida.");
    }
    if (familyIds.has(familyId)) throw new Error("El sobre contiene una familia duplicada.");
    familyIds.add(familyId);
    const entry = exactRecord(raw, "envelope.family", [
      "familyId", "artifactId", "contractVersion", "graph"
    ]);
    if (entry.artifactId !== FAMILY_ARTIFACT_IDS[familyId] || entry.contractVersion !== "1.0.0") {
      throw new Error("La familia " + familyId + " no coincide con su artefacto o contrato.");
    }
    if (familyId === "action-relation") {
      validateActionRelationGraph(entry.graph, projectId, documentIds, revisions);
      entries.push({
        familyId,
        artifactId: FAMILY_ARTIFACT_IDS[familyId],
        contractVersion: "1.0.0",
        graph: entry.graph as NarrativeActionRelationGraph
      });
    } else {
      validateObjectEventGraph(entry.graph, projectId, documentIds, revisions);
      entries.push({
        familyId,
        artifactId: FAMILY_ARTIFACT_IDS[familyId],
        contractVersion: "1.0.0",
        graph: entry.graph as NarrativeObjectEventGraph
      });
    }
  }
  const available = canonicalFamilyIds(entries);
  if (entries.some((entry, index) => entry.familyId !== available[index])) {
    throw new Error("Las familias deben estar en el orden canónico del contrato.");
  }
  const missing = expectedMissingFamilies(available);
  const declaredAvailable = readArray(envelope.availableFamilies, "envelope.availableFamilies", 2)
    .map((item, index) => readString(item, "availableFamilies[" + index + "]", 64));
  const declaredMissing = readArray(envelope.missingFamilies, "envelope.missingFamilies", 2)
    .map((item, index) => readString(item, "missingFamilies[" + index + "]", 64));
  if (declaredAvailable.length !== available.length ||
      declaredAvailable.some((item, index) => item !== available[index]) ||
      declaredMissing.length !== missing.length ||
      declaredMissing.some((item, index) => item !== missing[index])) {
    throw new Error("availableFamilies/missingFamilies no representa el contenido real del sobre.");
  }
  const status = missing.length === 0 ? "complete" : "partial";
  if (envelope.status !== status) {
    throw new Error("El status del sobre no coincide con las familias incluidas.");
  }
  const omissions = readStringArray(envelope.omissions, "envelope.omissions", 2, 128);
  const expectedOmissions = missing.map(id => "FAMILY_NOT_INCLUDED:" + id);
  if (omissions.length !== expectedOmissions.length ||
      omissions.some((item, index) => item !== expectedOmissions[index])) {
    throw new Error("Las omisiones del sobre no identifican exactamente las familias ausentes.");
  }
  const limitations = readStringArray(envelope.limitations, "envelope.limitations", 20, 1_000);
  if (limitations.length !== ENVELOPE_LIMITATIONS.length ||
      limitations.some((item, index) => item !== ENVELOPE_LIMITATIONS[index])) {
    throw new Error("El sobre debe conservar las limitaciones explícitas de este contrato.");
  }

  const budget: CloneBudget = { values: 0, stringUnits: 0, ancestors: new WeakSet<object>() };
  const cloned = cloneJsonValue(envelope, "envelope", budget, 0);
  return deepFreezeJson(cloned) as unknown as NarrativeGraphEnvelope;
}

/**
 * Validates and defensively copies an envelope. Evidence excerpts are checked
 * structurally here; literal text equality is guaranteed by the source graph
 * aggregators, which receive the exact document snapshots.
 */
export function validateNarrativeGraphEnvelope(value: unknown): NarrativeGraphEnvelope {
  return validateEnvelopeRecord(value);
}

/**
 * Wraps the supported reviewed graph families without flattening or merging
 * their nodes, edges, identities, assertions, or review metadata.
 */
export function createNarrativeGraphEnvelope(
  input: CreateNarrativeGraphEnvelopeInput
): NarrativeGraphEnvelope {
  const raw = allowedInputRecord(
    input,
    "input",
    ["projectId", "documentIds", "documentRevisions"],
    ["actionRelationGraph", "objectEventGraph"]
  );
  const projectId = readString(raw.projectId, "input.projectId", 256);
  const documentIds = readDocumentIds(raw.documentIds);
  const revisions = readRevisionMap(raw.documentRevisions, documentIds, "input.documentRevisions");
  const families: Array<{
    familyId: NarrativeGraphFamilyId;
    artifactId: string;
    contractVersion: "1.0.0";
    graph: unknown;
  }> = [];

  if (Object.prototype.hasOwnProperty.call(raw, "actionRelationGraph")) {
    if (raw.actionRelationGraph === undefined) {
      throw new TypeError("input.actionRelationGraph no puede ser undefined; omítalo cuando no se use.");
    }
    validateActionRelationGraph(raw.actionRelationGraph, projectId, documentIds, revisions);
    families.push({
      familyId: "action-relation",
      artifactId: FAMILY_ARTIFACT_IDS["action-relation"],
      contractVersion: "1.0.0",
      graph: raw.actionRelationGraph
    });
  }
  if (Object.prototype.hasOwnProperty.call(raw, "objectEventGraph")) {
    if (raw.objectEventGraph === undefined) {
      throw new TypeError("input.objectEventGraph no puede ser undefined; omítalo cuando no se use.");
    }
    validateObjectEventGraph(raw.objectEventGraph, projectId, documentIds, revisions);
    families.push({
      familyId: "object-event",
      artifactId: FAMILY_ARTIFACT_IDS["object-event"],
      contractVersion: "1.0.0",
      graph: raw.objectEventGraph
    });
  }
  if (families.length === 0) {
    throw new Error("El sobre requiere al menos una familia de grafo validada.");
  }
  const availableFamilies = canonicalFamilyIds(families);
  const missingFamilies = expectedMissingFamilies(availableFamilies);
  const envelope: Record<string, unknown> = {
    schemaId: NARRATIVE_GRAPH_ENVELOPE_SCHEMA_ID,
    contractVersion: NARRATIVE_GRAPH_ENVELOPE_CONTRACT_VERSION,
    scope: "known-reviewed-families",
    status: missingFamilies.length === 0 ? "complete" : "partial",
    projectId,
    documentIds,
    documentRevisions: revisions,
    families: families.sort((left, right) =>
      NARRATIVE_GRAPH_FAMILY_IDS.indexOf(left.familyId) -
      NARRATIVE_GRAPH_FAMILY_IDS.indexOf(right.familyId)
    ),
    availableFamilies,
    missingFamilies,
    omissions: missingFamilies.map(id => "FAMILY_NOT_INCLUDED:" + id),
    limitations: ENVELOPE_LIMITATIONS
  };
  return validateNarrativeGraphEnvelope(envelope);
}
