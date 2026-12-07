import type { DocumentSnapshot } from "./contracts.js";
import {
  auditCharacterKnowledgeProgression,
  type CharacterKnowledgeAuditReport,
  type CharacterKnowledgeEventInput,
  type CharacterKnowledgeReviewItem
} from "./character-knowledge-audit.js";

export const CHARACTER_KNOWLEDGE_WORK_AUDIT_VERSION = "0.1.0" as const;
export interface CharacterKnowledgeWorkAuditInput {
  readonly requestId: string;
  readonly snapshots: readonly DocumentSnapshot[];
  readonly events: readonly CharacterKnowledgeEventInput[];
}
export interface CharacterKnowledgeWorkAuditReport {
  readonly version: typeof CHARACTER_KNOWLEDGE_WORK_AUDIT_VERSION;
  readonly indexedDocuments: number;
  readonly indexedEvents: number;
  readonly indexedCharacters: number;
  readonly excludedAmbiguousEvents: number;
  readonly excludedUnorderedEvents: number;
  readonly documentReports: readonly CharacterKnowledgeAuditReport[];
  readonly crossDocumentReviewItems: readonly CharacterKnowledgeReviewItem[];
  readonly reviewItems: readonly CharacterKnowledgeReviewItem[];
  readonly limitations: readonly string[];
}
function requireId(value: unknown, label: string): asserts value is string {
  if (typeof value !== "string" || !value.trim() || value !== value.trim() || value.length > 256) {
    throw new TypeError(label + " debe ser un identificador canónico.");
  }
}
function groupKey(characterId: string, knowledgeId: string, timelineId: string): string {
  return JSON.stringify([characterId, knowledgeId, timelineId]);
}
function review(event: CharacterKnowledgeEventInput, reason: CharacterKnowledgeReviewItem["reason"],
  related?: CharacterKnowledgeEventInput): CharacterKnowledgeReviewItem {
  return Object.freeze({
    characterId: event.characterId, knowledgeId: event.knowledgeId, timelineId: event.timelineId,
    reason, eventId: event.eventId,
    ...(event.sourceId ? { sourceId: event.sourceId } : {}),
    ...(event.sourceRelation ? { sourceRelation: event.sourceRelation } : {}),
    ...(event.sourceChain ? { sourceChain: Object.freeze([...event.sourceChain]) } : {}),
    eventKind: event.eventKind, epistemicKind: event.epistemicKind,
    evidence: Object.freeze({ ...event.evidence }),
    ...(related ? { relatedEventId: related.eventId, relatedEvidence: Object.freeze({ ...related.evidence }) } : {})
  });
}

/**
 * Audits knowledge progression across an entire work. Chapter-level validators remain
 * authoritative for local checks; this layer adds only cross-document comparisons.
 * Chronology is supplied by upstream narrative interpretation, never inferred from
 * chapter order or text offsets.
 */
export function auditCharacterKnowledgeAcrossDocuments(
  input: CharacterKnowledgeWorkAuditInput
): CharacterKnowledgeWorkAuditReport {
  if (!input || typeof input !== "object") throw new TypeError("input es obligatorio.");
  requireId(input.requestId, "requestId");
  if (!Array.isArray(input.snapshots) || input.snapshots.length === 0 ||
      !Array.isArray(input.events)) throw new TypeError("Se requieren snapshots y eventos.");
  const snapshots = new Map<string, DocumentSnapshot>();
  let projectId: string | undefined;
  for (const snapshot of input.snapshots) {
    if (!snapshot || typeof snapshot !== "object") throw new TypeError("Snapshot inválido.");
    requireId(snapshot.projectId, "projectId");
    requireId(snapshot.documentId, "documentId");
    if (!Number.isSafeInteger(snapshot.revision) || snapshot.revision < 0 ||
        typeof snapshot.text !== "string") throw new TypeError("Snapshot inválido.");
    if (projectId !== undefined && projectId !== snapshot.projectId) {
      throw new RangeError("Todos los capítulos deben pertenecer al mismo proyecto.");
    }
    projectId = snapshot.projectId;
    if (snapshots.has(snapshot.documentId)) throw new RangeError("documentId duplicado en snapshots.");
    snapshots.set(snapshot.documentId, snapshot);
  }
  const eventsByDocument = new Map<string, CharacterKnowledgeEventInput[]>();
  const eventIds = new Set<string>();
  for (const event of input.events) {
    if (!event || typeof event !== "object" || !event.evidence) {
      throw new TypeError("Evento de conocimiento inválido.");
    }
    requireId(event.eventId, "eventId");
    if (eventIds.has(event.eventId)) throw new RangeError("eventId duplicado entre capítulos.");
    eventIds.add(event.eventId);
    const snapshot = snapshots.get(event.evidence.documentId);
    if (!snapshot) throw new RangeError("El evento apunta a un capítulo no incluido en snapshots.");
    if (event.evidence.projectId !== snapshot.projectId ||
        event.evidence.revision !== snapshot.revision ||
        !Number.isSafeInteger(event.evidence.start) || !Number.isSafeInteger(event.evidence.end) ||
        event.evidence.start < 0 || event.evidence.end <= event.evidence.start ||
        event.evidence.end > snapshot.text.length ||
        event.evidence.excerpt !== snapshot.text.slice(event.evidence.start, event.evidence.end)) {
      throw new RangeError("La evidencia del evento no coincide con su snapshot de capítulo.");
    }
    const bucket = eventsByDocument.get(snapshot.documentId) ?? [];
    bucket.push(event);
    eventsByDocument.set(snapshot.documentId, bucket);
  }
  const documentReports: CharacterKnowledgeAuditReport[] = [];
  for (const snapshot of snapshots.values()) {
    documentReports.push(auditCharacterKnowledgeProgression({
      requestId: input.requestId + ":" + snapshot.documentId, snapshot,
      events: eventsByDocument.get(snapshot.documentId) ?? []
    }));
  }

  const groups = new Map<string, CharacterKnowledgeEventInput[]>();
  const sourceGroups = new Map<string, CharacterKnowledgeEventInput[]>();
  const characters = new Set<string>();
  let excludedAmbiguousEvents = 0;
  for (const event of input.events) {
    if (event.status === "ambiguous") { excludedAmbiguousEvents += 1; continue; }
    characters.add(event.characterId);
    const key = groupKey(event.characterId, event.knowledgeId, event.timelineId);
    const group = groups.get(key) ?? [];
    group.push(event);
    groups.set(key, group);
    if (event.eventKind === "acquired") {
      const sourceKey = groupKey(event.characterId, event.knowledgeId, event.timelineId);
      const sourceGroup = sourceGroups.get(sourceKey) ?? [];
      sourceGroup.push(event);
      sourceGroups.set(sourceKey, sourceGroup);
    }
  }

  const crossDocumentReviewItems: CharacterKnowledgeReviewItem[] = [];
  let excludedUnorderedEvents = 0;
  for (const events of groups.values()) {
    const counts = new Map<number, number>();
    for (const event of events) counts.set(event.chronologyOrder, (counts.get(event.chronologyOrder) ?? 0) + 1);
    const ambiguousOrders = new Set(events.filter(event => counts.get(event.chronologyOrder) !== 1)
      .map(event => event.chronologyOrder));
    const ordered = events.filter(event => counts.get(event.chronologyOrder) === 1)
      .sort((a, b) => a.chronologyOrder - b.chronologyOrder || a.eventId.localeCompare(b.eventId));
    excludedUnorderedEvents += events.length - ordered.length;
    const acquisitions = ordered.filter(event => event.eventKind === "acquired");
    const firstAcquisition = acquisitions[0];
    if (firstAcquisition) {
      for (const event of ordered) {
        if (event.eventKind === "used" && event.chronologyOrder < firstAcquisition.chronologyOrder &&
            event.evidence.documentId !== firstAcquisition.evidence.documentId &&
            !events.some(candidate => candidate.eventKind === "acquired" &&
              candidate.chronologyOrder <= event.chronologyOrder &&
              counts.get(candidate.chronologyOrder) !== 1)) {
          crossDocumentReviewItems.push(review(event, "used-before-first-acquisition", firstAcquisition));
        }
      }
    }
    let forgotten: CharacterKnowledgeEventInput | undefined;
    let rejected: CharacterKnowledgeEventInput | undefined;
    for (const event of ordered) {
      if (event.eventKind === "acquired") { forgotten = undefined; rejected = undefined; }
      else if (event.eventKind === "forgotten") forgotten = event;
      if (event.eventKind === "rejected") rejected = event;
      else if (event.eventKind === "corrected") rejected = undefined;
      if (event.eventKind !== "used" || event.useMode !== "relied-on") continue;
      if (forgotten && forgotten.evidence.documentId !== event.evidence.documentId &&
          event.chronologyOrder > forgotten.chronologyOrder &&
          ![...ambiguousOrders].some(order => order > forgotten!.chronologyOrder && order <= event.chronologyOrder)) {
        crossDocumentReviewItems.push(review(event, "relied-on-after-forgetting", forgotten));
      }
      if (rejected && rejected.evidence.documentId !== event.evidence.documentId &&
          event.chronologyOrder > rejected.chronologyOrder &&
          ![...ambiguousOrders].some(order => order > rejected!.chronologyOrder && order <= event.chronologyOrder)) {
        crossDocumentReviewItems.push(review(event, "relied-on-after-rejection", rejected));
      }
    }
  }

  for (const events of groups.values()) {
    for (const recipient of events) {
      if (recipient.eventKind !== "acquired" || !recipient.sourceId) continue;
      const sourceEvents = sourceGroups.get(groupKey(recipient.sourceId, recipient.knowledgeId, recipient.timelineId)) ?? [];
      const sourceCounts = new Map<number, number>();
      for (const sourceEvent of sourceEvents) sourceCounts.set(sourceEvent.chronologyOrder,
        (sourceCounts.get(sourceEvent.chronologyOrder) ?? 0) + 1);
      const sourceAcquisitions = sourceEvents.filter(event =>
        event.status === "supported" && event.eventKind === "acquired" &&
        sourceCounts.get(event.chronologyOrder) === 1)
        .sort((a, b) => a.chronologyOrder - b.chronologyOrder);
      const sourceFirst = sourceAcquisitions[0];
      const sourceHasEarlierTie = sourceEvents.some(event => event.eventKind === "acquired" &&
        event.chronologyOrder <= recipient.chronologyOrder &&
        sourceCounts.get(event.chronologyOrder) !== 1);
      if (sourceFirst && !sourceHasEarlierTie && sourceFirst.chronologyOrder > recipient.chronologyOrder &&
          sourceFirst.evidence.documentId !== recipient.evidence.documentId) {
        crossDocumentReviewItems.push(review(recipient, "acquired-before-source-knew", sourceFirst));
      }
    }
  }

  const localReviewItems = documentReports.flatMap(report => report.reviewItems);
  const reviewItems = [...localReviewItems, ...crossDocumentReviewItems].sort((a, b) =>
    a.evidence.documentId.localeCompare(b.evidence.documentId) ||
    a.evidence.start - b.evidence.start || a.reason.localeCompare(b.reason) ||
    a.eventId.localeCompare(b.eventId));
  return Object.freeze({
    version: CHARACTER_KNOWLEDGE_WORK_AUDIT_VERSION,
    indexedDocuments: snapshots.size,
    indexedEvents: documentReports.reduce((sum, report) => sum + report.indexedEvents, 0),
    indexedCharacters: characters.size,
    excludedAmbiguousEvents,
    excludedUnorderedEvents,
    documentReports: Object.freeze(documentReports),
    crossDocumentReviewItems: Object.freeze(crossDocumentReviewItems),
    reviewItems: Object.freeze(reviewItems),
    limitations: Object.freeze([
      "La cronología debe estar fundamentada por el análisis narrativo; no se deduce del orden de capítulos ni de offsets.",
      "Las señales entre capítulos son candidatos de revisión, no contradicciones demostradas.",
      "Los empates cronológicos se excluyen para evitar imponer un orden artificial.",
      "La ausencia de un evento de adquisición no demuestra desconocimiento; solo se detectan adquisiciones y usos explícitamente anotados.",
      "La verdad objetiva, la fiabilidad de narradores y fuentes, y la identidad de personajes deben resolverse mediante evidencia independiente."
    ])
  });
}
