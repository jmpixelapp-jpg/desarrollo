/**
 * Puente estricto entre revisiones independientes de eventos de Área 2
 * y la memoria recurrente de Área 3. No descubre hechos ni elige la respuesta:
 * exige dos revisiones concordantes y una adjudicación humana explícita.
 */
import type { NarrativeNeuralSequenceEngine } from "./narrative-neural-sequence-engine.js";
import {
  encodeNarrativeMemoryQuery,
  type NarrativeMemoryQueryRequest,
  type NarrativeMemorySourceFragment
} from "./narrative-neural-memory-encoder-adapter.js";
import type { NarrativeMemoryRetrievalGroup } from "./narrative-neural-memory-retrieval.js";

interface ReviewedEvidence {
  readonly projectId: string;
  readonly documentId: string;
  readonly revision: number;
  readonly start: number;
  readonly end: number;
  readonly excerpt: string;
}
interface ReviewedObjectEvent {
  readonly eventId: string;
  readonly objectId: string;
  readonly timelineId: string;
  readonly chronologyOrder: number;
  readonly status: "supported" | "ambiguous";
  readonly eventKind: string;
  readonly evidence: ReviewedEvidence;
}
interface ReviewResult {
  readonly batch: {
    readonly contractVersion: "0.1.0";
    readonly projectId: string;
    readonly documentId: string;
    readonly revision: number;
    readonly events: readonly ReviewedObjectEvent[];
    readonly supportedCount: number;
    readonly ambiguousCount: number;
  };
  readonly confirmedCount: number;
  readonly rejectedCount: number;
  readonly pendingCount: number;
  readonly discoveryStatus: "complete" | "partial";
  readonly discoveryWarnings: readonly string[];
  readonly discoveryOmissions: readonly string[];
}
export interface NarrativeMemoryIndependentEventReview {
  readonly reviewId: string;
  readonly reviewerId: string;
  readonly reviewedAt: string;
  readonly review: ReviewResult;
}
export interface NarrativeMemoryEventQueryAdjudication {
  readonly adjudicationId: string;
  readonly reviewerReferences: readonly string[];
  readonly objectId: string;
  readonly timelineId: string;
  readonly goldEventId: string;
  readonly queryText: string;
  readonly queryEvidenceId: string;
  readonly queryEvidence: ReviewedEvidence;
  readonly querySequenceIndex: number;
}
export interface NarrativeMemoryReviewedEventBridgeRequest {
  readonly engine: NarrativeNeuralSequenceEngine;
  readonly snapshot: {
    readonly projectId: string;
    readonly documentId: string;
    readonly revision: number;
    readonly language: string;
    readonly text: string;
  };
  readonly firstReview: NarrativeMemoryIndependentEventReview;
  readonly secondReview: NarrativeMemoryIndependentEventReview;
  readonly adjudication: NarrativeMemoryEventQueryAdjudication;
  readonly queryId: string;
  readonly workId: string;
  readonly sourceId: string;
  /** Reviewed cross-source identity shared by translations/editions, when available. */
  readonly canonicalWorkId?: string;
  readonly variant: string;
  readonly continuityId: string;
  readonly split: "train" | "calibration" | "test";
  readonly candidateRepresentation?: "prefix-state" | "transition-delta";
}
function requireValue(condition: unknown, message: string): asserts condition {
  if (!condition) throw new TypeError(message);
}
function canonical(value: unknown, label: string): asserts value is string {
  requireValue(typeof value === "string" && value.length > 0 && value.trim() === value,
    label + " inválido.");
}
function validateEvidence(snapshot: NarrativeMemoryReviewedEventBridgeRequest["snapshot"],
  evidence: ReviewedEvidence, expectedText?: string): void {
  requireValue(evidence && evidence.projectId === snapshot.projectId &&
    evidence.documentId === snapshot.documentId && evidence.revision === snapshot.revision &&
    Number.isSafeInteger(evidence.start) && Number.isSafeInteger(evidence.end) &&
    evidence.start >= 0 && evidence.end > evidence.start &&
    evidence.end <= snapshot.text.length &&
    snapshot.text.slice(evidence.start, evidence.end) === evidence.excerpt &&
    (expectedText === undefined || expectedText === evidence.excerpt),
    "La evidencia revisada no coincide exactamente con el snapshot.");
}
function validateReview(snapshot: NarrativeMemoryReviewedEventBridgeRequest["snapshot"],
  item: NarrativeMemoryIndependentEventReview): Map<string, ReviewedObjectEvent> {
  canonical(item.reviewId, "reviewId");
  canonical(item.reviewerId, "reviewerId");
  requireValue(Number.isFinite(Date.parse(item.reviewedAt)), "reviewedAt inválido.");
  const review = item.review;
  const batch = review?.batch;
  requireValue(batch?.contractVersion === "0.1.0" &&
    batch.projectId === snapshot.projectId && batch.documentId === snapshot.documentId &&
    batch.revision === snapshot.revision, "La revisión no corresponde al snapshot.");
  requireValue(review.discoveryStatus === "complete" &&
    review.discoveryWarnings.length === 0 && review.discoveryOmissions.length === 0 &&
    review.pendingCount === 0 && review.rejectedCount >= 0 &&
    review.confirmedCount === batch.events.length &&
    batch.supportedCount === batch.events.length && batch.ambiguousCount === 0,
    "Solo se admiten revisiones completas, sin pendientes ni ambigüedad.");
  const events = new Map<string, ReviewedObjectEvent>();
  for (const event of batch.events) {
    requireValue(event.status === "supported", "Un evento ambiguo no puede entrar en memoria.");
    canonical(event.eventId, "eventId");
    canonical(event.objectId, "objectId");
    canonical(event.timelineId, "timelineId");
    requireValue(Number.isSafeInteger(event.chronologyOrder) && event.chronologyOrder >= 0,
      "chronologyOrder inválido.");
    validateEvidence(snapshot, event.evidence);
    requireValue(!events.has(event.eventId), "eventId duplicado en la revisión.");
    events.set(event.eventId, event);
  }
  return events;
}
function sameEvent(a: ReviewedObjectEvent, b: ReviewedObjectEvent): boolean {
  return a.eventId === b.eventId && a.objectId === b.objectId &&
    a.timelineId === b.timelineId && a.chronologyOrder === b.chronologyOrder &&
    a.eventKind === b.eventKind &&
    a.evidence.projectId === b.evidence.projectId &&
    a.evidence.documentId === b.evidence.documentId &&
    a.evidence.revision === b.evidence.revision &&
    a.evidence.start === b.evidence.start && a.evidence.end === b.evidence.end &&
    a.evidence.excerpt === b.evidence.excerpt;
}
/** Construye el grupo de memoria únicamente desde dos revisiones concordantes y gold adjudicado. */
export function encodeReviewedObjectEventMemoryQuery(
  request: NarrativeMemoryReviewedEventBridgeRequest
): NarrativeMemoryRetrievalGroup {
  const { snapshot, firstReview, secondReview, adjudication } = request;
  requireValue(snapshot && typeof snapshot.text === "string" &&
    snapshot.text.length > 0, "Snapshot vacío o inválido.");
  canonical(snapshot.projectId, "projectId");
  canonical(snapshot.documentId, "documentId");
  requireValue(Number.isSafeInteger(snapshot.revision) && snapshot.revision >= 0,
    "revision inválida.");
  requireValue(firstReview.reviewerId !== secondReview.reviewerId &&
    firstReview.reviewId !== secondReview.reviewId, "Las dos revisiones deben ser independientes.");
  const first = validateReview(snapshot, firstReview);
  const second = validateReview(snapshot, secondReview);
  requireValue(first.size === second.size, "Las revisiones no contienen el mismo conjunto de eventos.");
  for (const [id, event] of first) {
    const other = second.get(id);
    requireValue(other !== undefined && sameEvent(event, other),
      "Las revisiones discrepan en identidad, evidencia, tipo u orden del evento.");
  }
  canonical(adjudication.adjudicationId, "adjudicationId");
  canonical(adjudication.objectId, "objectId");
  canonical(adjudication.timelineId, "timelineId");
  canonical(adjudication.goldEventId, "goldEventId");
  canonical(adjudication.queryText, "queryText");
  canonical(adjudication.queryEvidenceId, "queryEvidenceId");
  requireValue(Array.isArray(adjudication.reviewerReferences) &&
    adjudication.reviewerReferences.length >= 2 &&
    new Set(adjudication.reviewerReferences).size === adjudication.reviewerReferences.length &&
    adjudication.reviewerReferences.includes(firstReview.reviewerId) &&
    adjudication.reviewerReferences.includes(secondReview.reviewerId),
    "La adjudicación debe referenciar a ambos revisores independientes.");
  validateEvidence(snapshot, adjudication.queryEvidence, adjudication.queryText);
  const selected = [...first.values()]
    .filter(event => event.objectId === adjudication.objectId &&
      event.timelineId === adjudication.timelineId)
    .sort((a, b) => a.evidence.start - b.evidence.start);
  requireValue(selected.length >= 2, "Se requieren al menos dos eventos confirmados del mismo objeto y línea temporal.");
  const chronologyOrders = new Set<number>();
  for (let i = 0; i < selected.length; i += 1) {
    const event = selected[i]!;
    requireValue(!chronologyOrders.has(event.chronologyOrder),
      "La cronología contiene empates; no se inventa un orden.");
    chronologyOrders.add(event.chronologyOrder);
    if (i > 0) {
      requireValue(event.evidence.start >= selected[i - 1]!.evidence.end,
        "La evidencia de eventos se solapa en el documento fuente.");
    }
  }
  requireValue(selected.some(event => event.eventId === adjudication.goldEventId),
    "El evento gold no pertenece a la secuencia revisada.");
  requireValue(adjudication.queryEvidence.start >= selected[selected.length - 1]!.evidence.end,
    "La pregunta debe aparecer en el documento después de todos los eventos candidatos.");
  const fragments: NarrativeMemorySourceFragment[] = [];
  let cursor = 0;
  let sequenceIndex = 0;
  for (const event of selected) {
    const context = snapshot.text.slice(cursor, event.evidence.start);
    if (context.trim().length > 0) {
      fragments.push({
        fragmentId: "context:" + sequenceIndex,
        text: context,
        sequenceIndex: sequenceIndex++
      });
    }
    fragments.push({
      fragmentId: event.eventId,
      text: event.evidence.excerpt,
      sequenceIndex: sequenceIndex++,
      evidenceId: "event-evidence:" + event.eventId,
      candidate: true,
      answer: event.eventId === adjudication.goldEventId
    });
    cursor = event.evidence.end;
  }
  const trailingContext = snapshot.text.slice(cursor, adjudication.queryEvidence.start);
  if (trailingContext.trim().length > 0) {
    fragments.push({
      fragmentId: "context:" + sequenceIndex,
      text: trailingContext,
      sequenceIndex: sequenceIndex++
    });
  }
  requireValue(Number.isSafeInteger(adjudication.querySequenceIndex) &&
    adjudication.querySequenceIndex > sequenceIndex - 1,
    "querySequenceIndex debe ser posterior a todos los fragmentos contextuales y candidatos.");
  const annotation: NarrativeMemoryRetrievalGroup["annotation"] = Object.freeze({
    status: "human-adjudicated",
    queryEvidenceId: adjudication.queryEvidenceId,
    reviewerReferences: Object.freeze([...adjudication.reviewerReferences]),
    adjudicationId: adjudication.adjudicationId
  });
  return encodeNarrativeMemoryQuery(request.engine, {
    queryId: request.queryId,
    workId: request.workId,
    sourceId: request.sourceId,
    ...(request.canonicalWorkId === undefined ? {} : { canonicalWorkId: request.canonicalWorkId }),
    language: snapshot.language,
    variant: request.variant,
    continuityId: request.continuityId,
    querySequenceIndex: adjudication.querySequenceIndex,
    queryText: adjudication.queryText,
    queryEvidenceId: adjudication.queryEvidenceId,
    split: request.split,
    origin: "project-original",
    annotation,
    precedingFragments: fragments,
    ...(request.candidateRepresentation === undefined ? {} : { candidateRepresentation: request.candidateRepresentation })
  } satisfies NarrativeMemoryQueryRequest);
}
