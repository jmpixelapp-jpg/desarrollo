import type { DocumentSnapshot, TextEvidence } from "./contracts.js";

export const NARRATIVE_TIMELINE_VERSION = "0.4.0" as const;
export const MAX_NARRATIVE_TIMELINE_EVENTS = 10_000;
export const MAX_NARRATIVE_TIMELINE_INVERSIONS = 10_000;

export interface NarrativeTimelineEventInput {
  readonly assertionId: string;
  readonly timelineId: string;
  readonly status: "supported" | "ambiguous";
  /** Orden temporal interno proporcionado por la fuente, no inferido aquí. */
  readonly chronologyOrder: number;
  readonly evidence: TextEvidence;
}

export interface NarrativeOrderInversion {
  readonly timelineId: string;
  readonly earlierInNarrative: {
    readonly assertionId: string;
    readonly chronologyOrder: number;
    readonly evidence: TextEvidence;
  };
  readonly laterInNarrative: {
    readonly assertionId: string;
    readonly chronologyOrder: number;
    readonly evidence: TextEvidence;
  };
  readonly interpretation: "nonlinear-order-or-source-review";
}

export interface NarrativeTimelineInput {
  readonly requestId: string;
  readonly snapshot: DocumentSnapshot;
  readonly events: readonly NarrativeTimelineEventInput[];
}

export interface NarrativeTimelineReport {
  readonly indexedEvents: number;
  readonly excludedAmbiguousEvents: number;
  readonly orderInversions: readonly NarrativeOrderInversion[];
  readonly limitations: readonly string[];
}

function requireIdentifier(value: unknown, label: string): asserts value is string {
  if (typeof value !== "string" || !value.trim() || value.length > 256) {
    throw new TypeError(label + " debe ser un identificador no vacío de hasta 256 unidades.");
  }
}

/**
 * Compara orden de presentación y orden temporal ya aportado por la fuente.
 * Una inversión se informa como posible narración no lineal o dato a revisar,
 * nunca como contradicción automática.
 */
export function auditNarrativeTimeline(
  input: NarrativeTimelineInput
): NarrativeTimelineReport {
  if (!input || typeof input !== "object") throw new TypeError("input es obligatorio.");
  requireIdentifier(input.requestId, "requestId");
  const snapshot = input.snapshot;
  if (!snapshot || typeof snapshot !== "object") throw new TypeError("snapshot es obligatorio.");
  requireIdentifier(snapshot.projectId, "snapshot.projectId");
  requireIdentifier(snapshot.documentId, "snapshot.documentId");
  if (!Number.isSafeInteger(snapshot.revision) || snapshot.revision < 0 ||
      typeof snapshot.text !== "string") throw new TypeError("snapshot inválido.");
  if (!Array.isArray(input.events) || input.events.length > MAX_NARRATIVE_TIMELINE_EVENTS) {
    throw new RangeError("events debe contener hasta 10.000 elementos.");
  }

  const seenIds = new Set<string>();
  const seenRanges = new Set<string>();
  const events: NarrativeTimelineEventInput[] = [];
  let excludedAmbiguousEvents = 0;

  for (let index = 0; index < input.events.length; index += 1) {
    const event = input.events[index];
    if (!event || typeof event !== "object") {
      throw new TypeError("events[" + index + "] debe ser un objeto.");
    }
    requireIdentifier(event.assertionId, "assertionId");
    requireIdentifier(event.timelineId, "timelineId");
    if (event.status !== "supported" && event.status !== "ambiguous") {
      throw new TypeError("status no admitido.");
    }
    if (!Number.isSafeInteger(event.chronologyOrder) || event.chronologyOrder < 0) {
      throw new TypeError("chronologyOrder debe ser un entero seguro no negativo.");
    }
    const evidence = event.evidence;
    if (!evidence || typeof evidence !== "object" ||
        evidence.projectId !== snapshot.projectId ||
        evidence.documentId !== snapshot.documentId ||
        evidence.revision !== snapshot.revision ||
        !Number.isSafeInteger(evidence.start) ||
        !Number.isSafeInteger(evidence.end) ||
        evidence.start < 0 || evidence.end <= evidence.start ||
        evidence.end > snapshot.text.length ||
        evidence.excerpt !== snapshot.text.slice(evidence.start, evidence.end)) {
      throw new RangeError("La evidencia de events[" + index + "] no coincide con el snapshot exacto.");
    }
    // La ambigüedad excluye la inferencia, no la validación de integridad.
    // Se reservan IDs y rangos para todo el lote antes de filtrar eventos ambiguos.
    if (seenIds.has(event.assertionId)) {
      throw new RangeError("assertionId duplicado en el lote temporal.");
    }
    const rangeKey = JSON.stringify([event.timelineId, evidence.start, evidence.end]);
    if (seenRanges.has(rangeKey)) {
      throw new RangeError("Evidencia temporal duplicada dentro de timelineId.");
    }
    seenIds.add(event.assertionId);
    seenRanges.add(rangeKey);
    if (event.status === "ambiguous") {
      excludedAmbiguousEvents += 1;
      continue;
    }
    events.push(Object.freeze({
      ...event,
      evidence: Object.freeze({ ...evidence })
    }));
  }

  const byTimeline = new Map<string, NarrativeTimelineEventInput[]>();
  for (const event of events) {
    const group = byTimeline.get(event.timelineId) ?? [];
    group.push(event);
    byTimeline.set(event.timelineId, group);
  }

  const orderInversions: NarrativeOrderInversion[] = [];
  for (const [timelineId, group] of byTimeline) {
    const ordered = [...group].sort((a, b) =>
      a.evidence.start - b.evidence.start || a.evidence.end - b.evidence.end
    );
    const chronologyAlreadyOrdered = ordered.every((event, index) =>
      index === 0 || event.chronologyOrder >= (ordered[index - 1]?.chronologyOrder ?? 0)
    );
    if (chronologyAlreadyOrdered) continue;
    for (let left = 0; left < ordered.length; left += 1) {
      const earlier = ordered[left];
      if (!earlier) continue;
      for (let right = left + 1; right < ordered.length; right += 1) {
        const later = ordered[right];
        if (!later || earlier.chronologyOrder <= later.chronologyOrder) continue;
        if (orderInversions.length >= MAX_NARRATIVE_TIMELINE_INVERSIONS) {
          throw new RangeError("La cronología supera el límite de 10.000 inversiones; divida el análisis en lotes.");
        }
        orderInversions.push(Object.freeze({
          timelineId,
          earlierInNarrative: Object.freeze({
            assertionId: earlier.assertionId,
            chronologyOrder: earlier.chronologyOrder,
            evidence: earlier.evidence
          }),
          laterInNarrative: Object.freeze({
            assertionId: later.assertionId,
            chronologyOrder: later.chronologyOrder,
            evidence: later.evidence
          }),
          interpretation: "nonlinear-order-or-source-review"
        }));
      }
    }
  }
  orderInversions.sort((a, b) =>
    a.earlierInNarrative.evidence.start - b.earlierInNarrative.evidence.start ||
    a.laterInNarrative.evidence.start - b.laterInNarrative.evidence.start ||
    a.timelineId.localeCompare(b.timelineId)
  );

  return Object.freeze({
    indexedEvents: events.length,
    excludedAmbiguousEvents,
    orderInversions: Object.freeze(orderInversions),
    limitations: Object.freeze([
      "chronologyOrder y timelineId deben proceder de la fuente narrativa; este módulo no deduce fechas, duraciones ni causalidad.",
      "Una inversión entre orden de presentación y orden temporal puede ser flashback, anticipación, montaje, recuerdo, revelación o dato de origen incorrecto.",
      "El informe no declara contradicciones, errores de continuidad ni saltos temporales defectuosos.",
      "Solo se comparan eventos del mismo timelineId; cronologías distintas o no vinculadas no se comparan.",
      "Los empates temporales no se ordenan artificialmente y no producen inversión por sí solos.",
      "Las referencias ambiguas se excluyen del análisis."
    ])
  });
}
