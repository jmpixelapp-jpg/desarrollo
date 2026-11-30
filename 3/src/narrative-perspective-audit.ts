import type { DocumentSnapshot, TextEvidence } from "./contracts.js";

export const NARRATIVE_PERSPECTIVE_AUDIT_VERSION = "0.1.0" as const;
export const MAX_NARRATIVE_PERSPECTIVE_EVENTS = 10_000;

export type NarrativePerspectiveKind = "reader" | "narrator" | "character";
export type NarrativePerspectiveEventKind =
  | "concealed" | "hinted" | "revealed" | "referenced";

export interface NarrativePerspectiveEventInput {
  readonly eventId: string;
  readonly perspectiveId: string;
  readonly perspectiveKind: NarrativePerspectiveKind;
  readonly informationId: string;
  readonly timelineId: string;
  readonly chronologyOrder: number;
  readonly status: "supported" | "ambiguous";
  readonly eventKind: NarrativePerspectiveEventKind;
  readonly evidence: TextEvidence;
}

export interface NarrativePerspectiveReviewItem {
  readonly reason: "referenced-while-explicitly-concealed";
  readonly eventId: string;
  readonly concealmentEventId: string;
  readonly perspectiveId: string;
  readonly perspectiveKind: NarrativePerspectiveKind;
  readonly informationId: string;
  readonly timelineId: string;
  readonly evidence: TextEvidence;
  readonly relatedEvidence: TextEvidence;
}

export interface NarrativePerspectiveFirstReveal {
  readonly perspectiveId: string;
  readonly perspectiveKind: NarrativePerspectiveKind;
  readonly informationId: string;
  readonly timelineId: string;
  readonly chronologyOrder: number;
  readonly eventId: string;
  readonly evidence: TextEvidence;
}

export interface NarrativePerspectiveAuditInput {
  readonly requestId: string;
  readonly snapshot: DocumentSnapshot;
  readonly events: readonly NarrativePerspectiveEventInput[];
}

export interface NarrativePerspectiveAuditReport {
  readonly indexedEvents: number;
  readonly indexedPerspectives: number;
  readonly indexedInformationItems: number;
  readonly excludedAmbiguousEvents: number;
  readonly excludedUnorderedEvents: number;
  readonly reviewItems: readonly NarrativePerspectiveReviewItem[];
  readonly firstReveals: readonly NarrativePerspectiveFirstReveal[];
  readonly limitations: readonly string[];
}

const PERSPECTIVE_KINDS: readonly NarrativePerspectiveKind[] = [
  "reader", "narrator", "character"
];
const EVENT_KINDS: readonly NarrativePerspectiveEventKind[] = [
  "concealed", "hinted", "revealed", "referenced"
];

function requireIdentifier(value: unknown, label: string): asserts value is string {
  if (typeof value !== "string" || !value.trim() || value.length > 256) {
    throw new TypeError(label + " debe ser un identificador no vacío de hasta 256 caracteres.");
  }
}
function copyEvidence(value: TextEvidence): TextEvidence {
  return Object.freeze({ ...value });
}

/**
 * Compara estados explícitos de ocultación y revelación por perspectiva.
 * No deduce conocimiento a partir del silencio ni equipara una pista con una revelación.
 */
export function auditNarrativePerspectives(
  input: NarrativePerspectiveAuditInput
): NarrativePerspectiveAuditReport {
  if (!input || typeof input !== "object") throw new TypeError("input es obligatorio.");
  requireIdentifier(input.requestId, "requestId");
  const snapshot = input.snapshot;
  if (!snapshot || typeof snapshot !== "object") throw new TypeError("snapshot es obligatorio.");
  requireIdentifier(snapshot.projectId, "snapshot.projectId");
  requireIdentifier(snapshot.documentId, "snapshot.documentId");
  if (!Number.isSafeInteger(snapshot.revision) || snapshot.revision < 0 ||
      typeof snapshot.text !== "string") throw new TypeError("snapshot inválido.");
  if (!Array.isArray(input.events) || input.events.length > MAX_NARRATIVE_PERSPECTIVE_EVENTS) {
    throw new RangeError("events debe contener hasta 10.000 eventos de perspectiva.");
  }

  const seenEventIds = new Set<string>();
  const seenRanges = new Set<string>();
  const groups = new Map<string, NarrativePerspectiveEventInput[]>();
  const perspectiveKinds = new Map<string, NarrativePerspectiveKind>();
  const informationItems = new Set<string>();
  let excludedAmbiguousEvents = 0;
  let indexedEvents = 0;

  for (let index = 0; index < input.events.length; index += 1) {
    const event = input.events[index];
    if (!event || typeof event !== "object") {
      throw new TypeError("events[" + index + "] debe ser un objeto.");
    }
    requireIdentifier(event.eventId, "eventId");
    requireIdentifier(event.perspectiveId, "perspectiveId");
    requireIdentifier(event.informationId, "informationId");
    requireIdentifier(event.timelineId, "timelineId");
    if (!PERSPECTIVE_KINDS.includes(event.perspectiveKind)) {
      throw new TypeError("perspectiveKind no admitido.");
    }
    if (!EVENT_KINDS.includes(event.eventKind)) throw new TypeError("eventKind no admitido.");
    if (!Number.isSafeInteger(event.chronologyOrder) || event.chronologyOrder < 0) {
      throw new TypeError("chronologyOrder debe ser un entero seguro no negativo.");
    }
    if (event.status !== "supported" && event.status !== "ambiguous") {
      throw new TypeError("status no admitido.");
    }
    const evidence = event.evidence;
    if (!evidence || typeof evidence !== "object" ||
        evidence.projectId !== snapshot.projectId ||
        evidence.documentId !== snapshot.documentId ||
        evidence.revision !== snapshot.revision ||
        !Number.isSafeInteger(evidence.start) || !Number.isSafeInteger(evidence.end) ||
        evidence.start < 0 || evidence.end <= evidence.start ||
        evidence.end > snapshot.text.length ||
        evidence.excerpt !== snapshot.text.slice(evidence.start, evidence.end)) {
      throw new RangeError("La evidencia de events[" + index + "] no coincide con el snapshot exacto.");
    }
    if (seenEventIds.has(event.eventId)) throw new RangeError("eventId duplicado.");
    seenEventIds.add(event.eventId);
    if (event.status === "ambiguous") {
      excludedAmbiguousEvents += 1;
      continue;
    }
    const perspectiveKey = event.perspectiveId;
    const priorKind = perspectiveKinds.get(perspectiveKey);
    if (priorKind !== undefined && priorKind !== event.perspectiveKind) {
      throw new RangeError("Una perspectiva no puede cambiar de perspectiveKind.");
    }
    perspectiveKinds.set(perspectiveKey, event.perspectiveKind);
    const rangeKey = JSON.stringify([
      event.perspectiveKind, event.perspectiveId, event.informationId,
      event.timelineId, evidence.start, evidence.end
    ]);
    if (seenRanges.has(rangeKey)) throw new RangeError("Evidencia duplicada para la misma perspectiva e información.");
    seenRanges.add(rangeKey);
    const groupKey = JSON.stringify([
      event.perspectiveKind, event.perspectiveId, event.informationId, event.timelineId
    ]);
    const group = groups.get(groupKey) ?? [];
    group.push(event);
    groups.set(groupKey, group);
    informationItems.add(JSON.stringify([event.informationId, event.timelineId]));
    indexedEvents += 1;
  }

  const reviewItems: NarrativePerspectiveReviewItem[] = [];
  const firstReveals: NarrativePerspectiveFirstReveal[] = [];
  const excludedUnorderedEventIds = new Set<string>();

  for (const events of groups.values()) {
    events.sort((a, b) => a.chronologyOrder - b.chronologyOrder ||
      a.evidence.start - b.evidence.start || a.eventId.localeCompare(b.eventId));
    let concealment: NarrativePerspectiveEventInput | undefined;
    let hasFirstReveal = false;
    let cursor = 0;
    while (cursor < events.length) {
      const order = events[cursor]!.chronologyOrder;
      let end = cursor + 1;
      while (end < events.length && events[end]!.chronologyOrder === order) end += 1;
      const batch = events.slice(cursor, end);
      const concealed = batch.filter(event => event.eventKind === "concealed");
      const revealed = batch.filter(event => event.eventKind === "revealed");
      const references = batch.filter(event => event.eventKind === "referenced");

      // Transitions tied with references are indeterminate; count each affected event once.
      if (!concealment && concealed.length > 0 && references.length > 0) {
        for (const event of [...concealed, ...references]) excludedUnorderedEventIds.add(event.eventId);
      }
      if (revealed.length > 0 && references.length > 0) {
        for (const event of [...revealed, ...references]) excludedUnorderedEventIds.add(event.eventId);
      }
      if (concealed.length > 0 && revealed.length > 0) {
        for (const event of [...concealed, ...revealed]) excludedUnorderedEventIds.add(event.eventId);
      }

      // A reveal tied with a reference makes their relative order indeterminate.
      if (concealment && revealed.length === 0) {
        for (const reference of references) {
          reviewItems.push(Object.freeze({
            reason: "referenced-while-explicitly-concealed",
            eventId: reference.eventId,
            concealmentEventId: concealment.eventId,
            perspectiveId: reference.perspectiveId,
            perspectiveKind: reference.perspectiveKind,
            informationId: reference.informationId,
            timelineId: reference.timelineId,
            evidence: copyEvidence(reference.evidence),
            relatedEvidence: copyEvidence(concealment.evidence)
          }));
        }
      }

      if (!hasFirstReveal && revealed.length > 0) {
        for (const first of revealed) {
          firstReveals.push(Object.freeze({
            perspectiveId: first.perspectiveId,
            perspectiveKind: first.perspectiveKind,
            informationId: first.informationId,
            timelineId: first.timelineId,
            chronologyOrder: first.chronologyOrder,
            eventId: first.eventId,
            evidence: copyEvidence(first.evidence)
          }));
        }
        hasFirstReveal = true;
      }

      // Conflicting transitions at one order cannot establish the resulting state.
      if (concealed.length > 0 && revealed.length > 0) {
        concealment = undefined;
      } else if (concealed.length > 0) {
        concealment = concealed[concealed.length - 1];
      } else if (revealed.length > 0) {
        concealment = undefined;
      }
      cursor = end;
    }
  }

  reviewItems.sort((a, b) => a.evidence.start - b.evidence.start ||
    a.perspectiveId.localeCompare(b.perspectiveId) ||
    a.informationId.localeCompare(b.informationId) ||
    a.eventId.localeCompare(b.eventId));
  firstReveals.sort((a, b) => a.chronologyOrder - b.chronologyOrder ||
    a.evidence.start - b.evidence.start ||
    a.perspectiveId.localeCompare(b.perspectiveId) ||
    a.informationId.localeCompare(b.informationId));

  return Object.freeze({
    indexedEvents,
    indexedPerspectives: perspectiveKinds.size,
    indexedInformationItems: informationItems.size,
    excludedAmbiguousEvents,
    excludedUnorderedEvents: excludedUnorderedEventIds.size,
    reviewItems: Object.freeze(reviewItems),
    firstReveals: Object.freeze(firstReveals),
    limitations: Object.freeze([
      "Las identidades de perspectiva, información, línea temporal y los actos de ocultar, insinuar, revelar o referir proceden de anotaciones explícitas; este módulo no los extrae del texto.",
      "Una pista (hinted) no equivale a una revelación y no cambia el estado de ocultación.",
      "Solo se marca una referencia posterior a una ocultación explícita y anterior a una revelación ordenada; el silencio o la ausencia de eventos nunca demuestran desconocimiento.",
      "Los órdenes empatados no permiten decidir si una referencia ocurrió antes o después de una revelación; esos casos se excluyen de la inferencia temporal.",
      "Las diferencias entre lo que sabe el lector, el narrador y los personajes pueden ser ironía dramática, suspense, misterio, narrador no fiable o revelación deliberada; no son defectos por sí mismas.",
      "La primera revelación se informa por perspectiva, identidad de información y línea temporal; no se recomienda adelantarla ni retrasarla.",
      "Los hallazgos son candidatos de revisión editorial, no errores confirmados. El módulo no modifica el manuscrito."
    ])
  });
}
