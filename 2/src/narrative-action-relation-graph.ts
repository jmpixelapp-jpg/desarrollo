import type { DocumentSnapshot, EngineFinding, TextEvidence } from "./contracts.js";
import { validateDocumentSnapshot, validateTextEvidence } from "./evidence.js";
import { normalizeProjectLookupKey } from "./project-unicode-view.js";
import {
  NARRATIVE_ACTION_RELATION_EXTRACTOR_VERSION,
  MAX_NARRATIVE_ACTION_RELATION_CANDIDATES,
  type NarrativeActionRelationCandidate
} from "./narrative-action-relation-candidates.js";
import {
  NARRATIVE_OBJECT_EVENT_KINDS,
  type NarrativeObjectEventKind
} from "./narrative-object-events.js";
import {
  NARRATIVE_ACTION_RELATION_REVIEW_RESULTS_CONTRACT_VERSION,
  MAX_NARRATIVE_ACTION_RELATION_REVIEW_CANDIDATE_ID_UNITS,
  type NarrativeActionRelationReviewDecision,
  type NarrativeActionRelationReviewDocumentResult,
  type NarrativeActionRelationReviewItem,
  type NarrativeActionRelationReviewStatus
} from "./narrative-action-relation-review.js";

export const NARRATIVE_ACTION_RELATION_GRAPH_MODULE_VERSION = "0.1.0" as const;
export const NARRATIVE_ACTION_RELATION_GRAPH_PROJECTION_CONTRACT_VERSION = "1.0.0" as const;
export const DEFAULT_NARRATIVE_ACTION_RELATION_GRAPH_EDGES = 1_000;
export const MAX_NARRATIVE_ACTION_RELATION_GRAPH_EDGES = 5_000;
export const MAX_NARRATIVE_ACTION_GRAPH_IDENTIFIER_UNITS = 16_384;
export const MAX_NARRATIVE_ACTION_GRAPH_METADATA_UNITS = 256;

export interface NarrativeActionRelationGraphNode {
  readonly id: string;
  readonly projectId: string;
  readonly referenceId: string;
  readonly kind: "person-reference" | "object-reference";
}

export interface NarrativeActionRelationGraphEdge {
  readonly id: string;
  readonly kind: "reviewed-action-object-association";
  readonly documentId: string;
  readonly revision: number;
  readonly personReferenceNodeId: string;
  readonly objectReferenceNodeId: string;
  readonly actionPhrase: string;
  readonly eventKind: NarrativeObjectEventKind;
  readonly sourceCandidateId: string;
  readonly sourceObjectEventCandidateId: string;
  readonly sourceSharedSubjectFindingId: string;
  readonly reviewId: string;
  readonly reviewerId: string;
  readonly reviewedAt: string;
  readonly evidence: {
    readonly person: TextEvidence;
    readonly action: TextEvidence;
    /** Coocurrencia textual completa de verbo y mención de objeto; no es un span nominal aislado. */
    readonly objectEvent: TextEvidence;
  };
  readonly limitations: readonly string[];
}

export interface NarrativeActionRelationGraphProjection {
  readonly contractVersion: typeof NARRATIVE_ACTION_RELATION_GRAPH_PROJECTION_CONTRACT_VERSION;
  readonly projectId: string;
  readonly documentId: string;
  readonly revision: number;
  readonly reviewId: string;
  readonly reviewerId: string;
  readonly reviewedAt: string;
  readonly nodes: readonly NarrativeActionRelationGraphNode[];
  readonly edges: readonly NarrativeActionRelationGraphEdge[];
  readonly acceptedCount: number;
  readonly rejectedCount: number;
  readonly pendingCount: number;
  readonly ambiguousPendingCount: number;
  readonly excludedCount: number;
  readonly omissions: readonly string[];
}

export interface NarrativeActionRelationGraphProjectionDocument {
  readonly documentId: string;
  readonly revision: number;
  readonly projection: NarrativeActionRelationGraphProjection;
}

export interface NarrativeActionRelationGraphProjectionArtifactPayload {
  readonly contractVersion: typeof NARRATIVE_ACTION_RELATION_GRAPH_PROJECTION_CONTRACT_VERSION;
  readonly reviewId: string;
  readonly reviewerId: string;
  readonly reviewedAt: string;
  readonly documents: readonly NarrativeActionRelationGraphProjectionDocument[];
}

function plainRecord(value: unknown): value is Record<string, unknown> {
  if (typeof value !== "object" || value === null || Array.isArray(value)) return false;
  const prototype = Object.getPrototypeOf(value);
  return prototype === Object.prototype || prototype === null;
}

function boundedString(value: unknown, label: string, maximum: number): string {
  if (typeof value !== "string" || !value.trim() || value !== value.trim() || value.length > maximum) {
    throw new TypeError(label + " debe ser una cadena no vacía dentro del límite.");
  }
  return value;
}

function denseArray<T>(
  value: unknown,
  label: string,
  maximum: number,
  allowEmpty = true
): readonly T[] {
  if (!Array.isArray(value) || value.length > maximum || (!allowEmpty && value.length === 0)) {
    throw new RangeError(label + " debe ser un array dentro del presupuesto.");
  }
  for (const key of Reflect.ownKeys(value)) {
    if (key === "length") continue;
    if (typeof key !== "string" || !/^(0|[1-9][0-9]*)$/u.test(key) || Number(key) >= value.length) {
      throw new TypeError(label + " contiene propiedades adicionales.");
    }
  }
  const result: T[] = [];
  for (let index = 0; index < value.length; index += 1) {
    const descriptor = Object.getOwnPropertyDescriptor(value, String(index));
    if (!descriptor || !descriptor.enumerable || !("value" in descriptor)) {
      throw new TypeError(label + " no admite huecos, getters ni setters.");
    }
    result.push(descriptor.value as T);
  }
  return Object.freeze(result);
}

function sameEvidence(a: TextEvidence, b: TextEvidence): boolean {
  return a.documentId === b.documentId &&
    a.revision === b.revision &&
    a.start === b.start &&
    a.end === b.end &&
    a.excerpt === b.excerpt &&
    a.status === b.status;
}

function cloneEvidence(evidence: TextEvidence): TextEvidence {
  return Object.freeze({ ...evidence });
}

function requireReviewTimestamp(value: unknown): string {
  const timestamp = boundedString(value, "reviewedAt", 64);
  const match = /^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2}):(\d{2})(?:\.(\d{1,3}))?(Z|([+-])(\d{2}):(\d{2}))$/u.exec(timestamp);
  if (!match) throw new TypeError("reviewedAt debe ser ISO 8601 con zona horaria.");
  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);
  const hour = Number(match[4]);
  const minute = Number(match[5]);
  const second = Number(match[6]);
  const offsetHour = match[10] === undefined ? 0 : Number(match[10]);
  const offsetMinute = match[11] === undefined ? 0 : Number(match[11]);
  const leapYear = year % 4 === 0 && (year % 100 !== 0 || year % 400 === 0);
  const daysInMonth = [31, leapYear ? 29 : 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31][month - 1];
  if (month < 1 || month > 12 || day < 1 || day > (daysInMonth ?? 0) ||
      hour > 23 || minute > 59 || second > 59 ||
      offsetHour > 23 || offsetMinute > 59 ||
      !Number.isFinite(Date.parse(timestamp))) {
    throw new TypeError("reviewedAt debe ser una fecha y hora ISO 8601 válida con zona horaria.");
  }
  return timestamp;
}

function cloneAndValidateReviewItem(
  snapshot: DocumentSnapshot,
  raw: unknown,
  index: number
): NarrativeActionRelationReviewItem {
  const label = "review.items[" + index + "]";
  if (!plainRecord(raw)) throw new TypeError(label + " debe ser un objeto plano.");
  const candidateId = boundedString(
    raw.candidateId,
    label + ".candidateId",
    MAX_NARRATIVE_ACTION_RELATION_REVIEW_CANDIDATE_ID_UNITS
  );
  if (candidateId !== candidateId.trim()) throw new TypeError(label + ".candidateId no puede tener espacios exteriores.");
  if (!["accepted", "rejected", "pending"].includes(String(raw.reviewStatus))) {
    throw new TypeError(label + ".reviewStatus no está admitido.");
  }
  const reviewStatus = raw.reviewStatus as NarrativeActionRelationReviewStatus;
  if (!plainRecord(raw.finding)) throw new TypeError(label + ".finding debe ser un objeto plano.");
  const finding = raw.finding as unknown as EngineFinding<NarrativeActionRelationCandidate>;
  if (finding.id !== candidateId ||
      finding.kind !== "narrative-action-relation" ||
      (finding.status !== "candidate" && finding.status !== "ambiguous")) {
    throw new Error(label + " no coincide con el finding candidato.");
  }
  if (finding.confidence !== undefined &&
      (typeof finding.confidence !== "number" || !Number.isFinite(finding.confidence) ||
       finding.confidence < 0 || finding.confidence > 1)) {
    throw new TypeError(label + ".finding.confidence está fuera de rango.");
  }
  boundedString(finding.explanation, label + ".finding.explanation", 4_000);
  const findingLimitations = denseArray<unknown>(
    finding.limitations,
    label + ".finding.limitations",
    100,
    false
  ).map((item, itemIndex) =>
    boundedString(item, label + ".finding.limitations[" + itemIndex + "]", 2_000)
  );
  if (!plainRecord(finding.extractor) ||
      finding.extractor.name !== "narrative-intelligence/action-relation-candidates" ||
      finding.extractor.version !== NARRATIVE_ACTION_RELATION_EXTRACTOR_VERSION) {
    throw new Error(label + ".finding.extractor no coincide con el productor admitido.");
  }
  if (!plainRecord(finding.value)) throw new TypeError(label + ".finding.value debe ser un objeto plano.");
  const value = finding.value;
  if (value.relation !== "explicit-subject-shared-predicate" ||
      (value.status !== "review-required" && value.status !== "ambiguous")) {
    throw new Error(label + ".finding.value no es una asociación agente–acción–objeto admitida.");
  }
  if ((finding.status === "candidate") !== (value.status === "review-required")) {
    throw new Error(label + " mezcla estado y valor de ambigüedad.");
  }
  boundedString(value.projectId, label + ".finding.value.projectId", 256);
  if (value.projectId !== snapshot.projectId) throw new Error(label + " pertenece a otro proyecto.");
  boundedString(value.objectEventCandidateId, label + ".finding.value.objectEventCandidateId", 2_048);
  boundedString(value.sharedSubjectFindingId, label + ".finding.value.sharedSubjectFindingId", 2_048);
  const agentSurface = boundedString(value.agentSurface, label + ".finding.value.agentSurface", 1_024);
  boundedString(value.objectId, label + ".finding.value.objectId", 256);
  const actionPhrase = boundedString(value.actionPhrase, label + ".finding.value.actionPhrase", 1_024);
  const eventKind = boundedString(value.eventKind, label + ".finding.value.eventKind", 128);
  if (!(NARRATIVE_OBJECT_EVENT_KINDS as readonly string[]).includes(eventKind)) {
    throw new Error(label + ".finding.value.eventKind no pertenece al catálogo de eventos admitido.");
  }

  const agentIds = denseArray<unknown>(
    value.agentEntityIds,
    label + ".finding.value.agentEntityIds",
    100,
    false
  ).map((item, itemIndex) => boundedString(item, label + ".finding.value.agentEntityIds[" + itemIndex + "]", 256));
  if (new Set(agentIds).size !== agentIds.length) {
    throw new Error(label + ".finding.value.agentEntityIds contiene IDs duplicados.");
  }

  const agentEvidence = value.agentEvidence as TextEvidence;
  const actionEvidence = value.actionEvidence as TextEvidence;
  const objectEvidence = value.objectEvidence as TextEvidence;
  validateTextEvidence(snapshot, agentEvidence);
  validateTextEvidence(snapshot, actionEvidence);
  validateTextEvidence(snapshot, objectEvidence);
  if (agentEvidence.excerpt !== agentSurface ||
      normalizeProjectLookupKey(actionEvidence.excerpt, { language: snapshot.language }) !==
        normalizeProjectLookupKey(actionPhrase, { language: snapshot.language })) {
    throw new Error(label + " contiene evidencias que no corresponden a sus superficies.");
  }
  const evidence = denseArray<TextEvidence>(finding.evidence, label + ".finding.evidence", 3, false);
  if (evidence.length !== 3) throw new Error(label + ".finding.evidence debe contener tres tramos.");
  for (const item of evidence) validateTextEvidence(snapshot, item);
  for (const required of [agentEvidence, actionEvidence, objectEvidence]) {
    if (!evidence.some(item => sameEvidence(item, required))) {
      throw new Error(label + ".finding.evidence no conserva los tramos de agente, acción y objeto.");
    }
  }
  const valueLimitations = denseArray<unknown>(
    value.limitations,
    label + ".finding.value.limitations",
    100,
    false
  ).map((item, itemIndex) =>
    boundedString(item, label + ".finding.value.limitations[" + itemIndex + "]", 2_000)
  );

  let decision: NarrativeActionRelationReviewDecision | undefined;
  if (raw.decision !== undefined) {
    if (!plainRecord(raw.decision)) throw new TypeError(label + ".decision debe ser un objeto plano.");
    const decisionCandidateId = boundedString(
      raw.decision.candidateId,
      label + ".decision.candidateId",
      MAX_NARRATIVE_ACTION_RELATION_REVIEW_CANDIDATE_ID_UNITS
    );
    if (decisionCandidateId !== candidateId ||
        (raw.decision.outcome !== "accept" && raw.decision.outcome !== "reject")) {
      throw new Error(label + ".decision no coincide con el candidato ni con el contrato.");
    }
    decision = Object.freeze({
      candidateId: decisionCandidateId,
      outcome: raw.decision.outcome
    });
  }
  const expectedStatus = decision === undefined
    ? "pending"
    : decision.outcome === "accept" ? "accepted" : "rejected";
  if (reviewStatus !== expectedStatus) throw new Error(label + " no coincide con su decisión humana.");
  if (reviewStatus === "accepted" &&
      (finding.status !== "candidate" || value.status !== "review-required" || agentIds.length !== 1)) {
    throw new Error(label + " intenta proyectar una relación ambigua o con varios agentes.");
  }

  const clonedValue: NarrativeActionRelationCandidate = Object.freeze({
    ...value,
    agentEntityIds: Object.freeze([...agentIds]),
    agentEvidence: cloneEvidence(agentEvidence),
    actionEvidence: cloneEvidence(actionEvidence),
    objectEvidence: cloneEvidence(objectEvidence),
    limitations: Object.freeze(valueLimitations)
  });
  const clonedFinding: EngineFinding<NarrativeActionRelationCandidate> = Object.freeze({
    ...finding,
    value: clonedValue,
    evidence: Object.freeze(evidence.map(cloneEvidence)),
    limitations: Object.freeze(findingLimitations),
    extractor: Object.freeze({ ...finding.extractor })
  });
  return Object.freeze({
    candidateId,
    reviewStatus,
    finding: clonedFinding,
    ...(decision === undefined ? {} : { decision })
  });
}

function nodeId(projectId: string, kind: NarrativeActionRelationGraphNode["kind"], referenceId: string): string {
  return "narrative-graph-node:" + JSON.stringify([projectId, kind, referenceId]);
}

function edgeId(
  projectId: string,
  documentId: string,
  revision: number,
  reviewId: string,
  candidateId: string
): string {
  return "narrative-graph-edge:" + JSON.stringify([
    projectId, documentId, revision, reviewId, candidateId
  ]);
}

/**
 * Projects only explicitly accepted human relation decisions into a document-scoped
 * graph view. The resulting edge is an author-reviewed association, not an SRL fact.
 */
export function projectReviewedNarrativeActionRelationsToGraph(input: {
  readonly snapshot: DocumentSnapshot;
  readonly reviewId: string;
  readonly reviewerId: string;
  readonly reviewedAt: string;
  readonly review: NarrativeActionRelationReviewDocumentResult;
  readonly maxEdges?: number;
}): NarrativeActionRelationGraphProjection {
  if (!input || typeof input !== "object") throw new TypeError("input es obligatorio.");
  validateDocumentSnapshot(input.snapshot);
  const reviewId = boundedString(input.reviewId, "reviewId", MAX_NARRATIVE_ACTION_GRAPH_METADATA_UNITS);
  const reviewerId = boundedString(input.reviewerId, "reviewerId", MAX_NARRATIVE_ACTION_GRAPH_METADATA_UNITS);
  const reviewedAt = requireReviewTimestamp(input.reviewedAt);
  if (reviewId !== reviewId.trim() || reviewerId !== reviewerId.trim()) {
    throw new TypeError("reviewId/reviewerId no pueden contener espacios exteriores.");
  }
  const maxEdges = input.maxEdges ?? MAX_NARRATIVE_ACTION_RELATION_GRAPH_EDGES;
  if (!Number.isSafeInteger(maxEdges) || maxEdges < 1 || maxEdges > MAX_NARRATIVE_ACTION_RELATION_GRAPH_EDGES) {
    throw new RangeError("maxEdges está fuera del presupuesto permitido.");
  }

  const review = input.review;
  if (!plainRecord(review) ||
      review.contractVersion !== NARRATIVE_ACTION_RELATION_REVIEW_RESULTS_CONTRACT_VERSION ||
      review.documentId !== input.snapshot.documentId ||
      review.revision !== input.snapshot.revision) {
    throw new Error("La revisión no corresponde al contrato, documento y revisión de la instantánea.");
  }
  const items = denseArray<unknown>(
    review.items,
    "review.items",
    MAX_NARRATIVE_ACTION_RELATION_CANDIDATES
  ).map((item, index) => cloneAndValidateReviewItem(input.snapshot, item, index));
  const ids = new Set<string>();
  let acceptedCount = 0;
  let rejectedCount = 0;
  let pendingCount = 0;
  let ambiguousPendingCount = 0;
  for (const item of items) {
    if (ids.has(item.candidateId)) throw new Error("La revisión contiene IDs de candidato duplicados.");
    ids.add(item.candidateId);
    if (item.reviewStatus === "accepted") acceptedCount += 1;
    else if (item.reviewStatus === "rejected") rejectedCount += 1;
    else {
      pendingCount += 1;
      if (item.finding.status === "ambiguous") ambiguousPendingCount += 1;
    }
  }
  for (const [value, label] of [
    [review.acceptedCount, "acceptedCount"],
    [review.rejectedCount, "rejectedCount"],
    [review.pendingCount, "pendingCount"],
    [review.ambiguousPendingCount, "ambiguousPendingCount"]
  ] as const) {
    if (!Number.isSafeInteger(value) || value < 0) throw new TypeError("review." + label + " inválido.");
  }
  if (review.acceptedCount !== acceptedCount ||
      review.rejectedCount !== rejectedCount ||
      review.pendingCount !== pendingCount ||
      review.ambiguousPendingCount !== ambiguousPendingCount) {
    throw new Error("Los contadores de revisión no coinciden con sus elementos.");
  }
  if (acceptedCount > maxEdges) {
    throw new RangeError("El número de relaciones aceptadas supera maxEdges.");
  }

  const nodes = new Map<string, NarrativeActionRelationGraphNode>();
  const edges: NarrativeActionRelationGraphEdge[] = [];
  for (const item of items) {
    if (item.reviewStatus !== "accepted") continue;
    const relation = item.finding.value;
    const personReferenceNodeId = nodeId(
      input.snapshot.projectId,
      "person-reference",
      relation.agentEntityIds[0]!
    );
    const objectReferenceNodeId = nodeId(
      input.snapshot.projectId,
      "object-reference",
      relation.objectId
    );
    nodes.set(personReferenceNodeId, Object.freeze({
      id: personReferenceNodeId,
      projectId: input.snapshot.projectId,
      referenceId: relation.agentEntityIds[0]!,
      kind: "person-reference"
    }));
    nodes.set(objectReferenceNodeId, Object.freeze({
      id: objectReferenceNodeId,
      projectId: input.snapshot.projectId,
      referenceId: relation.objectId,
      kind: "object-reference"
    }));
    edges.push(Object.freeze({
      id: edgeId(
        input.snapshot.projectId,
        input.snapshot.documentId,
        input.snapshot.revision,
        reviewId,
        item.candidateId
      ),
      kind: "reviewed-action-object-association",
      documentId: input.snapshot.documentId,
      revision: input.snapshot.revision,
      personReferenceNodeId,
      objectReferenceNodeId,
      actionPhrase: relation.actionPhrase,
      eventKind: relation.eventKind,
      sourceCandidateId: item.candidateId,
      sourceObjectEventCandidateId: relation.objectEventCandidateId,
      sourceSharedSubjectFindingId: relation.sharedSubjectFindingId,
      reviewId,
      reviewerId,
      reviewedAt,
      evidence: Object.freeze({
        person: cloneEvidence(relation.agentEvidence),
        action: cloneEvidence(relation.actionEvidence),
        objectEvent: cloneEvidence(relation.objectEvidence)
      }),
      limitations: Object.freeze([
        ...relation.limitations,
        "La arista representa una asociación narrativa aceptada por revisión humana; no confirma un rol sintáctico agente/paciente, causalidad ni canon."
      ])
    }));
  }
  edges.sort((a, b) => a.id < b.id ? -1 : a.id > b.id ? 1 : 0);
  const excludedCount = rejectedCount + pendingCount;
  const omissions = excludedCount === 0
    ? []
    : [excludedCount + " relaciones rechazadas o pendientes se excluyeron deliberadamente de la proyección del grafo."];
  return Object.freeze({
    contractVersion: NARRATIVE_ACTION_RELATION_GRAPH_PROJECTION_CONTRACT_VERSION,
    projectId: input.snapshot.projectId,
    documentId: input.snapshot.documentId,
    revision: input.snapshot.revision,
    reviewId,
    reviewerId,
    reviewedAt,
    nodes: Object.freeze([...nodes.values()].sort((a, b) => a.id < b.id ? -1 : a.id > b.id ? 1 : 0)),
    edges: Object.freeze(edges),
    acceptedCount,
    rejectedCount,
    pendingCount,
    ambiguousPendingCount,
    excludedCount,
    omissions: Object.freeze(omissions)
  });
}


export const NARRATIVE_ACTION_RELATION_GRAPH_AGGREGATION_MODULE_VERSION = "0.1.0" as const;
export const NARRATIVE_ACTION_RELATION_GRAPH_AGGREGATION_CONTRACT_VERSION = "1.0.0" as const;
export const DEFAULT_NARRATIVE_ACTION_RELATION_GRAPH_NODES = 2_000;
export const MAX_NARRATIVE_ACTION_RELATION_GRAPH_NODES = 10_000;
export const MAX_NARRATIVE_ACTION_RELATION_GRAPH_DOCUMENTS = 1_000;

export interface NarrativeActionRelationGraphDocumentSummary {
  readonly documentId: string;
  readonly revision: number;
  readonly reviewId: string;
  readonly reviewerId: string;
  readonly reviewedAt: string;
  readonly acceptedCount: number;
  readonly rejectedCount: number;
  readonly pendingCount: number;
  readonly ambiguousPendingCount: number;
  readonly excludedCount: number;
  readonly omissions: readonly string[];
}

/**
 * Project-isolated aggregate for the exact selected document revisions.
 * It is an in-memory run result, not a persistent cross-revision history.
 */
export interface NarrativeActionRelationGraph {
  readonly contractVersion: typeof NARRATIVE_ACTION_RELATION_GRAPH_AGGREGATION_CONTRACT_VERSION;
  readonly sourceProjectionContractVersion: typeof NARRATIVE_ACTION_RELATION_GRAPH_PROJECTION_CONTRACT_VERSION;
  readonly projectId: string;
  readonly documentRevisions: Readonly<Record<string, number>>;
  readonly documents: readonly NarrativeActionRelationGraphDocumentSummary[];
  readonly nodes: readonly NarrativeActionRelationGraphNode[];
  readonly edges: readonly NarrativeActionRelationGraphEdge[];
  readonly acceptedCount: number;
  readonly rejectedCount: number;
  readonly pendingCount: number;
  readonly ambiguousPendingCount: number;
  readonly excludedCount: number;
  readonly omissions: readonly string[];
}

export class NarrativeActionRelationGraphBudgetError extends RangeError {
  readonly resource: "edges" | "nodes" | "documents";
  readonly actual: number;
  readonly maximum: number;

  constructor(resource: "edges" | "nodes" | "documents", actual: number, maximum: number) {
    super("La agregación del grafo supera el presupuesto de " + resource + ": " +
      actual + " > " + maximum + ".");
    this.name = "NarrativeActionRelationGraphBudgetError";
    this.resource = resource;
    this.actual = actual;
    this.maximum = maximum;
  }
}

function graphCount(value: unknown, label: string): number {
  if (typeof value !== "number" || !Number.isSafeInteger(value) || value < 0) {
    throw new TypeError(label + " debe ser un entero no negativo.");
  }
  return value;
}

function graphEvidence(
  value: unknown,
  snapshot: DocumentSnapshot,
  label: string,
  requireProjectId = false
): TextEvidence {
  if (!plainRecord(value)) throw new TypeError(label + " debe ser un objeto plano.");
  const evidence = value as unknown as TextEvidence;
  const keys = Object.keys(value);
  if (keys.some(key => !["documentId", "revision", "start", "end", "excerpt", "status", "projectId"].includes(key))) {
    throw new Error(label + " contiene propiedades no admitidas.");
  }
  const hasProjectId = Object.prototype.hasOwnProperty.call(value, "projectId");
  if ((requireProjectId && !hasProjectId) ||
      (hasProjectId &&
        boundedString((value as Record<string, unknown>).projectId, label + ".projectId", 256) !== snapshot.projectId)) {
    throw new Error(label + " debe conservar el projectId exacto del snapshot.");
  }
  if (evidence.status !== undefined) {
    throw new Error(label + " no puede usar evidencia histórica en una proyección vigente.");
  }
  validateTextEvidence(snapshot, evidence);
  return cloneEvidence(evidence);
}

/**
 * Consolidates document graph projections without changing their assertions.
 *
 * Reference nodes are deduplicated only by (projectId, node kind, referenceId).
 * Edges remain document/revision scoped and retain their source evidence and
 * human-review provenance. Every selected document must have one exact snapshot
 * and one projection from the same run.
 */
export function aggregateNarrativeActionRelationGraphProjections(input: {
  readonly projectId: string;
  readonly documentIds: readonly string[];
  readonly documentRevisions: Readonly<Record<string, number>>;
  readonly snapshots: readonly DocumentSnapshot[];
  readonly projections: NarrativeActionRelationGraphProjectionArtifactPayload;
  readonly maxEdges?: number;
  readonly maxNodes?: number;
}): NarrativeActionRelationGraph {
  if (!input || typeof input !== "object") throw new TypeError("input es obligatorio.");
  const projectId = boundedString(input.projectId, "projectId", 256);
  const documentIds = denseArray<unknown>(
    input.documentIds,
    "documentIds",
    MAX_NARRATIVE_ACTION_RELATION_GRAPH_DOCUMENTS,
    false
  ).map((value, index) => boundedString(value, "documentIds[" + index + "]", 256));
  if (new Set(documentIds).size !== documentIds.length) {
    throw new Error("documentIds contiene documentos duplicados.");
  }

  const rawRevisions = input.documentRevisions;
  if (!plainRecord(rawRevisions)) throw new TypeError("documentRevisions debe ser un objeto plano.");
  const revisionKeys = Reflect.ownKeys(rawRevisions);
  if (revisionKeys.some(key => typeof key !== "string")) {
    throw new Error("documentRevisions no admite claves Symbol.");
  }
  if (revisionKeys.length !== documentIds.length) {
    throw new Error("documentRevisions debe cubrir exactamente los documentos seleccionados.");
  }
  const revisions: Record<string, number> = Object.create(null) as Record<string, number>;
  for (const documentId of documentIds) {
    const descriptor = Object.getOwnPropertyDescriptor(rawRevisions, documentId);
    if (!descriptor || !descriptor.enumerable || !("value" in descriptor)) {
      throw new Error("Falta una revisión documental propia y enumerable para " + documentId + ".");
    }
    const revision = graphCount(descriptor.value, "documentRevisions[" + documentId + "]");
    revisions[documentId] = revision;
  }
  if (Object.keys(rawRevisions).some(key => !documentIds.includes(key))) {
    throw new Error("documentRevisions contiene documentos no seleccionados.");
  }

  const maxEdges = input.maxEdges ?? DEFAULT_NARRATIVE_ACTION_RELATION_GRAPH_EDGES;
  const maxNodes = input.maxNodes ?? DEFAULT_NARRATIVE_ACTION_RELATION_GRAPH_NODES;
  if (!Number.isSafeInteger(maxEdges) || maxEdges < 1 ||
      maxEdges > MAX_NARRATIVE_ACTION_RELATION_GRAPH_EDGES) {
    throw new RangeError("maxEdges está fuera del presupuesto permitido.");
  }
  if (!Number.isSafeInteger(maxNodes) || maxNodes < 1 ||
      maxNodes > MAX_NARRATIVE_ACTION_RELATION_GRAPH_NODES) {
    throw new RangeError("maxNodes está fuera del presupuesto permitido.");
  }

  const snapshots = denseArray<unknown>(
    input.snapshots,
    "snapshots",
    MAX_NARRATIVE_ACTION_RELATION_GRAPH_DOCUMENTS,
    false
  );
  if (snapshots.length !== documentIds.length) {
    throw new Error("snapshots no cubre exactamente los documentos seleccionados.");
  }
  const snapshotsById = new Map<string, DocumentSnapshot>();
  for (const rawSnapshot of snapshots) {
    validateDocumentSnapshot(rawSnapshot);
    const snapshot = rawSnapshot as DocumentSnapshot;
    if (snapshot.projectId !== projectId ||
        !Object.prototype.hasOwnProperty.call(revisions, snapshot.documentId) ||
        revisions[snapshot.documentId] !== snapshot.revision ||
        snapshotsById.has(snapshot.documentId)) {
      throw new Error("snapshots contiene otro proyecto, revisión o documento duplicado.");
    }
    snapshotsById.set(snapshot.documentId, snapshot);
  }
  if (documentIds.some(documentId => !snapshotsById.has(documentId))) {
    throw new Error("snapshots omite uno o más documentos seleccionados.");
  }

  const payload = input.projections as unknown;
  if (!plainRecord(payload)) throw new TypeError("projections debe ser un objeto plano.");
  if (payload.contractVersion !== NARRATIVE_ACTION_RELATION_GRAPH_PROJECTION_CONTRACT_VERSION) {
    throw new Error("projections usa una versión de contrato no admitida.");
  }
  const reviewId = boundedString(payload.reviewId, "projections.reviewId", MAX_NARRATIVE_ACTION_GRAPH_METADATA_UNITS);
  const reviewerId = boundedString(payload.reviewerId, "projections.reviewerId", MAX_NARRATIVE_ACTION_GRAPH_METADATA_UNITS);
  const reviewedAt = requireReviewTimestamp(payload.reviewedAt);
  if (reviewId !== reviewId.trim() || reviewerId !== reviewerId.trim()) {
    throw new Error("Los metadatos de revisión contienen espacios exteriores.");
  }
  const projectionDocuments = denseArray<unknown>(
    payload.documents,
    "projections.documents",
    MAX_NARRATIVE_ACTION_RELATION_GRAPH_DOCUMENTS,
    false
  );
  if (projectionDocuments.length !== documentIds.length) {
    throw new Error("projections no cubre exactamente los documentos seleccionados.");
  }
  const rawByDocument = new Map<string, Record<string, unknown>>();
  let preflightEdges = 0;
  for (const rawDocument of projectionDocuments) {
    if (!plainRecord(rawDocument)) throw new TypeError("Cada documento de proyección debe ser un objeto plano.");
    const documentId = boundedString(rawDocument.documentId, "projection.documentId", 256);
    if (!documentIds.includes(documentId) || rawByDocument.has(documentId)) {
      throw new Error("projections contiene documentos no seleccionados o duplicados.");
    }
    if (!Number.isSafeInteger(rawDocument.revision) || rawDocument.revision !== revisions[documentId]) {
      throw new Error("projections contiene una revisión documental obsoleta.");
    }
    if (!plainRecord(rawDocument.projection)) {
      throw new TypeError("projection.projection debe ser un objeto plano.");
    }
    const rawProjection = rawDocument.projection;
    if (!Array.isArray(rawProjection.edges)) {
      throw new TypeError("projection.edges debe ser un array.");
    }
    if (rawProjection.edges.length > MAX_NARRATIVE_ACTION_RELATION_GRAPH_EDGES) {
      throw new RangeError("Una proyección documental supera el límite estructural de aristas.");
    }
    preflightEdges += rawProjection.edges.length;
    rawByDocument.set(documentId, rawDocument);
  }
  if (documentIds.some(documentId => !rawByDocument.has(documentId))) {
    throw new Error("projections omite uno o más documentos seleccionados.");
  }
  if (preflightEdges > maxEdges) {
    throw new NarrativeActionRelationGraphBudgetError("edges", preflightEdges, maxEdges);
  }

  const nodes = new Map<string, NarrativeActionRelationGraphNode>();
  const edges: NarrativeActionRelationGraphEdge[] = [];
  const edgeIds = new Set<string>();
  const summaries: NarrativeActionRelationGraphDocumentSummary[] = [];
  const omissions: string[] = [];
  let acceptedCount = 0;
  let rejectedCount = 0;
  let pendingCount = 0;
  let ambiguousPendingCount = 0;
  let excludedCount = 0;

  for (const documentId of documentIds) {
    const snapshot = snapshotsById.get(documentId)!;
    const rawDocument = rawByDocument.get(documentId)!;
    const rawProjection = rawDocument.projection as Record<string, unknown>;
    const expectedProjectionKeys = [
      "contractVersion", "projectId", "documentId", "revision", "reviewId", "reviewerId",
      "reviewedAt", "nodes", "edges", "acceptedCount", "rejectedCount", "pendingCount",
      "ambiguousPendingCount", "excludedCount", "omissions"
    ];
    if (Object.keys(rawProjection).some(key => !expectedProjectionKeys.includes(key)) ||
        expectedProjectionKeys.some(key => !Object.prototype.hasOwnProperty.call(rawProjection, key))) {
      throw new Error("La proyección de " + documentId + " no cumple el esquema cerrado.");
    }
    if (rawProjection.contractVersion !== NARRATIVE_ACTION_RELATION_GRAPH_PROJECTION_CONTRACT_VERSION ||
        rawProjection.projectId !== projectId ||
        rawProjection.documentId !== documentId ||
        rawProjection.revision !== snapshot.revision ||
        rawProjection.reviewId !== reviewId ||
        rawProjection.reviewerId !== reviewerId ||
        rawProjection.reviewedAt !== reviewedAt) {
      throw new Error("La proyección de " + documentId + " mezcla proyecto, revisión o metadatos.");
    }

    const rawEdges = denseArray<unknown>(
      rawProjection.edges,
      "projection.edges for " + documentId,
      MAX_NARRATIVE_ACTION_RELATION_GRAPH_EDGES
    );
    const rawNodes = denseArray<unknown>(
      rawProjection.nodes,
      "projection.nodes for " + documentId,
      Math.min(MAX_NARRATIVE_ACTION_RELATION_GRAPH_NODES, rawEdges.length * 2)
    );
    const localNodes = new Map<string, NarrativeActionRelationGraphNode>();
    for (const rawNode of rawNodes) {
      if (!plainRecord(rawNode)) throw new TypeError("Un nodo de proyección debe ser un objeto plano.");
      const node = rawNode as Record<string, unknown>;
      const allowedNodeKeys = ["id", "projectId", "referenceId", "kind"];
      if (Object.keys(node).some(key => !allowedNodeKeys.includes(key)) ||
          allowedNodeKeys.some(key => !Object.prototype.hasOwnProperty.call(node, key))) {
        throw new Error("Un nodo contiene propiedades ausentes o no admitidas.");
      }
      const nodeProjectId = boundedString(node.projectId, "node.projectId", 256);
      const referenceId = boundedString(node.referenceId, "node.referenceId", 256);
      if (nodeProjectId !== projectId ||
          (node.kind !== "person-reference" && node.kind !== "object-reference")) {
        throw new Error("Un nodo de proyección pertenece a otro proyecto o tiene un tipo no admitido.");
      }
      const kind = node.kind as NarrativeActionRelationGraphNode["kind"];
      const expectedId = nodeId(projectId, kind, referenceId);
      if (node.id !== expectedId || localNodes.has(expectedId)) {
        throw new Error("Un nodo tiene ID no determinista o duplicado.");
      }
      const clonedNode: NarrativeActionRelationGraphNode = Object.freeze({
        id: expectedId,
        projectId,
        referenceId,
        kind
      });
      localNodes.set(expectedId, clonedNode);
      const existing = nodes.get(expectedId);
      if (existing && (existing.referenceId !== referenceId || existing.kind !== kind ||
          existing.projectId !== projectId)) {
        throw new Error("Dos proyecciones asignan contenido incompatible al mismo nodo de referencia.");
      }
      if (!existing) nodes.set(expectedId, clonedNode);
    }

    const usedNodes = new Set<string>();
    for (const rawEdge of rawEdges) {
      if (!plainRecord(rawEdge)) throw new TypeError("Una arista de proyección debe ser un objeto plano.");
      const edge = rawEdge as Record<string, unknown>;
      const allowedEdgeKeys = [
        "id", "kind", "documentId", "revision", "personReferenceNodeId", "objectReferenceNodeId",
        "actionPhrase", "eventKind", "sourceCandidateId", "sourceObjectEventCandidateId",
        "sourceSharedSubjectFindingId", "reviewId", "reviewerId", "reviewedAt", "evidence",
        "limitations"
      ];
      if (Object.keys(edge).some(key => !allowedEdgeKeys.includes(key)) ||
          allowedEdgeKeys.some(key => !Object.prototype.hasOwnProperty.call(edge, key))) {
        throw new Error("Una arista contiene propiedades ausentes o no admitidas.");
      }
      if (edge.kind !== "reviewed-action-object-association" ||
          edge.documentId !== documentId || edge.revision !== snapshot.revision ||
          edge.reviewId !== reviewId || edge.reviewerId !== reviewerId || edge.reviewedAt !== reviewedAt) {
        throw new Error("Una arista mezcla documento, revisión o metadatos de revisión.");
      }
      const personNodeId = boundedString(edge.personReferenceNodeId, "edge.personReferenceNodeId", MAX_NARRATIVE_ACTION_GRAPH_IDENTIFIER_UNITS);
      const objectNodeId = boundedString(edge.objectReferenceNodeId, "edge.objectReferenceNodeId", MAX_NARRATIVE_ACTION_GRAPH_IDENTIFIER_UNITS);
      const personNode = localNodes.get(personNodeId);
      const objectNode = localNodes.get(objectNodeId);
      if (!personNode || personNode.kind !== "person-reference" ||
          !objectNode || objectNode.kind !== "object-reference") {
        throw new Error("Una arista apunta a nodos inexistentes o de tipo incompatible.");
      }
      usedNodes.add(personNodeId);
      usedNodes.add(objectNodeId);

      const actionPhrase = boundedString(edge.actionPhrase, "edge.actionPhrase", 1_024);
      const eventKind = boundedString(edge.eventKind, "edge.eventKind", 128);
      if (!(NARRATIVE_OBJECT_EVENT_KINDS as readonly string[]).includes(eventKind)) {
        throw new Error("Una arista contiene un tipo de evento no admitido.");
      }
      const sourceCandidateId = boundedString(edge.sourceCandidateId, "edge.sourceCandidateId", MAX_NARRATIVE_ACTION_RELATION_REVIEW_CANDIDATE_ID_UNITS);
      const sourceObjectEventCandidateId = boundedString(edge.sourceObjectEventCandidateId, "edge.sourceObjectEventCandidateId", 2_048);
      const sourceSharedSubjectFindingId = boundedString(edge.sourceSharedSubjectFindingId, "edge.sourceSharedSubjectFindingId", 2_048);
      const expectedEdgeId = edgeId(projectId, documentId, snapshot.revision, reviewId, sourceCandidateId);
      if (edge.id !== expectedEdgeId || edgeIds.has(expectedEdgeId)) {
        throw new Error("Una arista tiene ID no determinista o duplicado.");
      }
      edgeIds.add(expectedEdgeId);

      if (!plainRecord(edge.evidence)) throw new TypeError("edge.evidence debe ser un objeto plano.");
      const rawEvidence = edge.evidence as Record<string, unknown>;
      if (Object.keys(rawEvidence).length !== 3 ||
          !["person", "action", "objectEvent"].every(key => Object.prototype.hasOwnProperty.call(rawEvidence, key))) {
        throw new Error("edge.evidence debe conservar exactamente persona, acción y evento-objeto.");
      }
      const personEvidence = graphEvidence(rawEvidence.person, snapshot, "edge.evidence.person");
      const actionEvidence = graphEvidence(rawEvidence.action, snapshot, "edge.evidence.action");
      const objectEventEvidence = graphEvidence(rawEvidence.objectEvent, snapshot, "edge.evidence.objectEvent", true);
      if (normalizeProjectLookupKey(actionEvidence.excerpt, { language: snapshot.language }) !==
          normalizeProjectLookupKey(actionPhrase, { language: snapshot.language })) {
        throw new Error("La evidencia de acción no coincide con actionPhrase.");
      }
      const limitations = denseArray<unknown>(
        edge.limitations,
        "edge.limitations",
        100,
        false
      ).map((value, index) => boundedString(value, "edge.limitations[" + index + "]", 2_000));
      const clonedEdge: NarrativeActionRelationGraphEdge = Object.freeze({
        id: expectedEdgeId,
        kind: "reviewed-action-object-association",
        documentId,
        revision: snapshot.revision,
        personReferenceNodeId: personNodeId,
        objectReferenceNodeId: objectNodeId,
        actionPhrase,
        eventKind: eventKind as NarrativeObjectEventKind,
        sourceCandidateId,
        sourceObjectEventCandidateId,
        sourceSharedSubjectFindingId,
        reviewId,
        reviewerId,
        reviewedAt,
        evidence: Object.freeze({
          person: personEvidence,
          action: actionEvidence,
          objectEvent: objectEventEvidence
        }),
        limitations: Object.freeze(limitations)
      });
      edges.push(clonedEdge);
    }
    if (usedNodes.size !== localNodes.size) {
      throw new Error("La proyección contiene nodos aislados que no participan en ninguna arista.");
    }

    const documentAccepted = graphCount(rawProjection.acceptedCount, "projection.acceptedCount");
    const documentRejected = graphCount(rawProjection.rejectedCount, "projection.rejectedCount");
    const documentPending = graphCount(rawProjection.pendingCount, "projection.pendingCount");
    const documentAmbiguousPending = graphCount(rawProjection.ambiguousPendingCount, "projection.ambiguousPendingCount");
    const documentExcluded = graphCount(rawProjection.excludedCount, "projection.excludedCount");
    if (documentAccepted !== rawEdges.length ||
        documentAmbiguousPending > documentPending ||
        documentExcluded !== documentRejected + documentPending) {
      throw new Error("Los contadores de la proyección no coinciden con sus aristas y exclusiones.");
    }
    const documentOmissions = denseArray<unknown>(
      rawProjection.omissions,
      "projection.omissions",
      1_000
    ).map((value, index) => boundedString(value, "projection.omissions[" + index + "]", 2_000));
    summaries.push(Object.freeze({
      documentId,
      revision: snapshot.revision,
      reviewId,
      reviewerId,
      reviewedAt,
      acceptedCount: documentAccepted,
      rejectedCount: documentRejected,
      pendingCount: documentPending,
      ambiguousPendingCount: documentAmbiguousPending,
      excludedCount: documentExcluded,
      omissions: Object.freeze(documentOmissions)
    }));
    acceptedCount += documentAccepted;
    rejectedCount += documentRejected;
    pendingCount += documentPending;
    ambiguousPendingCount += documentAmbiguousPending;
    excludedCount += documentExcluded;
    for (const omission of documentOmissions) omissions.push(documentId + ": " + omission);
  }

  if (nodes.size > maxNodes) {
    throw new NarrativeActionRelationGraphBudgetError("nodes", nodes.size, maxNodes);
  }
  if (edges.length !== acceptedCount) {
    throw new Error("El total de aristas no coincide con las aceptaciones humanas de los documentos.");
  }
  const orderedRevisions: Record<string, number> = Object.create(null) as Record<string, number>;
  for (const documentId of documentIds) orderedRevisions[documentId] = revisions[documentId]!;
  return Object.freeze({
    contractVersion: NARRATIVE_ACTION_RELATION_GRAPH_AGGREGATION_CONTRACT_VERSION,
    sourceProjectionContractVersion: NARRATIVE_ACTION_RELATION_GRAPH_PROJECTION_CONTRACT_VERSION,
    projectId,
    documentRevisions: Object.freeze(orderedRevisions),
    documents: Object.freeze(summaries),
    nodes: Object.freeze([...nodes.values()].sort((left, right) =>
      left.id < right.id ? -1 : left.id > right.id ? 1 : 0
    )),
    edges: Object.freeze(edges.sort((left, right) =>
      left.id < right.id ? -1 : left.id > right.id ? 1 : 0
    )),
    acceptedCount,
    rejectedCount,
    pendingCount,
    ambiguousPendingCount,
    excludedCount,
    omissions: Object.freeze(omissions)
  });
}
