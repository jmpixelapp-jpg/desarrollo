import type { DocumentSnapshot, EngineFinding, TextEvidence } from "./contracts.js";
import { validateDocumentSnapshot, validateTextEvidence } from "./evidence.js";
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
  if (typeof value !== "string" || !value.trim() || value.length > maximum) {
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
  const pattern = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(?:\.\d{1,3})?(?:Z|[+-]\d{2}:\d{2})$/u;
  if (!pattern.test(timestamp) || !Number.isFinite(Date.parse(timestamp))) {
    throw new TypeError("reviewedAt debe ser ISO 8601 con zona horaria.");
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
      actionEvidence.excerpt.normalize("NFC").toLocaleLowerCase() !==
        actionPhrase.normalize("NFC").toLocaleLowerCase()) {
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
