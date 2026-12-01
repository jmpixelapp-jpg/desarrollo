import type { DocumentSnapshot, TextEvidence } from "./contracts.js";

export const CHARACTER_RELATIONSHIP_AUDIT_VERSION = "0.4.0" as const;
export const MAX_CHARACTER_RELATIONSHIP_EVENTS = 10_000;

export type CharacterRelationshipKind =
  | "family" | "friendship" | "romantic" | "alliance" | "rivalry"
  | "enmity" | "professional" | "acquaintance" | "other" | "unknown";
export type CharacterRelationshipEventKind =
  | "established" | "strengthened" | "weakened" | "betrayed"
  | "reconciled" | "severed" | "redefined" | "unknown";

export interface CharacterRelationshipEventInput {
  readonly eventId: string;
  /** Identidad estable del vínculo según la fuente narrativa. */
  readonly relationshipId: string;
  /** Perspectiva: personaje cuya relación se está describiendo. */
  readonly observerCharacterId: string;
  /** El otro integrante del vínculo desde esa perspectiva. */
  readonly otherCharacterId: string;
  readonly timelineId: string;
  /** Orden temporal aportado por la fuente, no inferido de la posición textual. */
  readonly chronologyOrder: number;
  readonly status: "supported" | "ambiguous";
  readonly relationshipKind: CharacterRelationshipKind;
  readonly eventKind: CharacterRelationshipEventKind;
  /** Etiqueta interpretativa de la fuente; no equivale a una evaluación del motor. */
  readonly evidence: TextEvidence;
}

export interface CharacterRelationshipTransition {
  readonly relationshipId: string;
  readonly observerCharacterId: string;
  readonly otherCharacterId: string;
  readonly timelineId: string;
  readonly previousKind: CharacterRelationshipKind;
  readonly currentKind: CharacterRelationshipKind;
  readonly previousEventKind: CharacterRelationshipEventKind;
  readonly currentEventKind: CharacterRelationshipEventKind;
  readonly previousEventId: string;
  readonly currentEventId: string;
  readonly reason:
    | "relationship-kind-changed"
    | "relationship-betrayal"
    | "relationship-reconciliation"
    | "relationship-severed"
    | "relationship-redefined"
    | "relationship-unclassified"
    | "relationship-perspective-divergence";
  readonly previousEvidence: TextEvidence;
  readonly currentEvidence: TextEvidence;
}

export interface CharacterRelationshipAuditInput {
  readonly requestId: string;
  readonly snapshot: DocumentSnapshot;
  readonly events: readonly CharacterRelationshipEventInput[];
}

export interface CharacterRelationshipAuditReport {
  readonly indexedEvents: number;
  readonly indexedRelationships: number;
  readonly indexedCharacters: number;
  readonly excludedAmbiguousEvents: number;
  readonly excludedUnorderedEventPairs: number;
  readonly transitionsForReview: readonly CharacterRelationshipTransition[];
  readonly limitations: readonly string[];
}

const RELATIONSHIP_KINDS: readonly CharacterRelationshipKind[] = [
  "family", "friendship", "romantic", "alliance", "rivalry",
  "enmity", "professional", "acquaintance", "other", "unknown"
];
const EVENT_KINDS: readonly CharacterRelationshipEventKind[] = [
  "established", "strengthened", "weakened", "betrayed",
  "reconciled", "severed", "redefined", "unknown"
];

function splitsSurrogatePair(text: string, offset: number): boolean {
  if (offset <= 0 || offset >= text.length) return false;
  const before = text.charCodeAt(offset - 1);
  const after = text.charCodeAt(offset);
  return before >= 0xd800 && before <= 0xdbff &&
    after >= 0xdc00 && after <= 0xdfff;
}

function requireIdentifier(value: unknown, label: string): asserts value is string {
  if (typeof value !== "string" || !value.trim() || value.length > 256) {
    throw new TypeError(label + " debe ser un identificador no vacío de hasta 256 unidades.");
  }
}

/**
 * Audita cambios de relaciones explícitamente etiquetados por la fuente.
 * Mantiene separadas las perspectivas y no juzga si un cambio está justificado.
 */
export function auditCharacterRelationshipProgression(
  input: CharacterRelationshipAuditInput
): CharacterRelationshipAuditReport {
  if (!input || typeof input !== "object") throw new TypeError("input es obligatorio.");
  requireIdentifier(input.requestId, "requestId");
  const snapshot = input.snapshot;
  if (!snapshot || typeof snapshot !== "object") throw new TypeError("snapshot es obligatorio.");
  requireIdentifier(snapshot.projectId, "snapshot.projectId");
  requireIdentifier(snapshot.documentId, "snapshot.documentId");
  if (!Number.isSafeInteger(snapshot.revision) || snapshot.revision < 0 ||
      typeof snapshot.text !== "string") throw new TypeError("snapshot inválido.");
  if (!Array.isArray(input.events) || input.events.length > MAX_CHARACTER_RELATIONSHIP_EVENTS) {
    throw new RangeError("events debe contener hasta 10.000 eventos.");
  }

  const groups = new Map<string, CharacterRelationshipEventInput[]>();
  const seenEventIds = new Set<string>();
  const seenRanges = new Set<string>();
  const characters = new Set<string>();
  let indexedEvents = 0;
  let excludedAmbiguousEvents = 0;

  for (let index = 0; index < input.events.length; index += 1) {
    const event = input.events[index];
    if (!event || typeof event !== "object") {
      throw new TypeError("events[" + index + "] debe ser un objeto.");
    }
    requireIdentifier(event.eventId, "eventId");
    requireIdentifier(event.relationshipId, "relationshipId");
    requireIdentifier(event.observerCharacterId, "observerCharacterId");
    requireIdentifier(event.otherCharacterId, "otherCharacterId");
    requireIdentifier(event.timelineId, "timelineId");
    if (event.observerCharacterId === event.otherCharacterId) {
      throw new RangeError("Una relación no puede vincular un personaje consigo mismo.");
    }
    if (!Number.isSafeInteger(event.chronologyOrder) || event.chronologyOrder < 0) {
      throw new TypeError("chronologyOrder debe ser un entero seguro no negativo.");
    }
    if (event.status !== "supported" && event.status !== "ambiguous") {
      throw new TypeError("status no admitido.");
    }
    if (!RELATIONSHIP_KINDS.includes(event.relationshipKind) ||
        !EVENT_KINDS.includes(event.eventKind)) {
      throw new TypeError("relationshipKind o eventKind no admitido.");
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
        splitsSurrogatePair(snapshot.text, evidence.start) ||
        splitsSurrogatePair(snapshot.text, evidence.end) ||
        evidence.excerpt !== snapshot.text.slice(evidence.start, evidence.end)) {
      throw new RangeError("La evidencia de events[" + index + "] no coincide con el snapshot exacto.");
    }
    if (seenEventIds.has(event.eventId)) throw new RangeError("eventId duplicado.");
    seenEventIds.add(event.eventId);
    if (event.status === "ambiguous") {
      excludedAmbiguousEvents += 1;
      continue;
    }
    const rangeKey = JSON.stringify([
      event.observerCharacterId, event.otherCharacterId, evidence.start, evidence.end
    ]);
    if (seenRanges.has(rangeKey)) throw new RangeError("Evidencia duplicada para la misma perspectiva.");
    seenRanges.add(rangeKey);
    characters.add(event.observerCharacterId);
    characters.add(event.otherCharacterId);
    indexedEvents += 1;
    const groupKey = JSON.stringify([
      event.relationshipId, event.observerCharacterId,
      event.otherCharacterId, event.timelineId
    ]);
    const group = groups.get(groupKey) ?? [];
    group.push(event);
    groups.set(groupKey, group);
  }

  const transitionsForReview: CharacterRelationshipTransition[] = [];
  let excludedUnorderedEventPairs = 0;
  for (const events of groups.values()) {
    events.sort((a, b) => a.chronologyOrder - b.chronologyOrder ||
      a.evidence.start - b.evidence.start || a.eventId.localeCompare(b.eventId));
    const chronologyCounts = new Map<number, number>();
    for (const event of events) chronologyCounts.set(event.chronologyOrder,
      (chronologyCounts.get(event.chronologyOrder) ?? 0) + 1);
    for (let index = 1; index < events.length; index += 1) {
      const previous = events[index - 1];
      const current = events[index];
      if (!previous || !current) continue;
      if (previous.chronologyOrder === current.chronologyOrder ||
          (chronologyCounts.get(previous.chronologyOrder) ?? 0) > 1 ||
          (chronologyCounts.get(current.chronologyOrder) ?? 0) > 1) {
        excludedUnorderedEventPairs += 1;
        continue;
      }
      let reason: CharacterRelationshipTransition["reason"] | undefined;
      if (current.eventKind === "betrayed") reason = "relationship-betrayal";
      else if (current.eventKind === "reconciled") reason = "relationship-reconciliation";
      else if (current.eventKind === "severed") reason = "relationship-severed";
      else if (current.eventKind === "redefined") reason = "relationship-redefined";
      else if (current.eventKind === "unknown" || current.relationshipKind === "unknown") {
        reason = "relationship-unclassified";
      } else if (previous.relationshipKind !== current.relationshipKind) {
        reason = "relationship-kind-changed";
      }
      if (reason) transitionsForReview.push(Object.freeze({
        relationshipId: current.relationshipId,
        observerCharacterId: current.observerCharacterId,
        otherCharacterId: current.otherCharacterId,
        timelineId: current.timelineId,
        previousKind: previous.relationshipKind,
        currentKind: current.relationshipKind,
        previousEventKind: previous.eventKind,
        currentEventKind: current.eventKind,
        previousEventId: previous.eventId,
        currentEventId: current.eventId,
        reason,
        previousEvidence: Object.freeze({ ...previous.evidence }),
        currentEvidence: Object.freeze({ ...current.evidence })
      }));
    }
  }

  // Compara perspectivas recíprocas solo si comparten ID, línea temporal y orden explícito.
  // Una diferencia se presenta como divergencia de perspectiva, nunca como contradicción.
  const reciprocalGroups = new Map<string, CharacterRelationshipEventInput[]>();
  for (const event of input.events) {
    if (event.status !== "supported") continue;
    const key = JSON.stringify([
      event.relationshipId, event.timelineId, event.chronologyOrder
    ]);
    const bucket = reciprocalGroups.get(key) ?? [];
    bucket.push(event);
    reciprocalGroups.set(key, bucket);
  }
  for (const events of reciprocalGroups.values()) {
    for (let leftIndex = 0; leftIndex < events.length; leftIndex += 1) {
      const left = events[leftIndex];
      if (!left) continue;
      for (let rightIndex = leftIndex + 1; rightIndex < events.length; rightIndex += 1) {
        const right = events[rightIndex];
        if (!right || left.observerCharacterId !== right.otherCharacterId ||
            left.otherCharacterId !== right.observerCharacterId ||
            left.relationshipKind === right.relationshipKind) continue;
        const [first, second] = left.observerCharacterId.localeCompare(right.observerCharacterId) <= 0
          ? [left, right] : [right, left];
        transitionsForReview.push(Object.freeze({
          relationshipId: first.relationshipId,
          observerCharacterId: first.observerCharacterId,
          otherCharacterId: first.otherCharacterId,
          timelineId: first.timelineId,
          previousKind: first.relationshipKind,
          currentKind: second.relationshipKind,
          previousEventKind: first.eventKind,
          currentEventKind: second.eventKind,
          previousEventId: first.eventId,
          currentEventId: second.eventId,
          reason: "relationship-perspective-divergence",
          previousEvidence: Object.freeze({ ...first.evidence }),
          currentEvidence: Object.freeze({ ...second.evidence })
        }));
      }
    }
  }

  transitionsForReview.sort((a, b) =>
    a.currentEvidence.start - b.currentEvidence.start ||
    a.relationshipId.localeCompare(b.relationshipId) ||
    a.observerCharacterId.localeCompare(b.observerCharacterId) ||
    a.currentEventId.localeCompare(b.currentEventId)
  );
  return Object.freeze({
    indexedEvents,
    indexedRelationships: groups.size,
    indexedCharacters: characters.size,
    excludedAmbiguousEvents,
    excludedUnorderedEventPairs,
    transitionsForReview: Object.freeze(transitionsForReview),
    limitations: Object.freeze([
      "Las identidades, perspectivas, etiquetas relacionales y orden cronológico proceden de la fuente narrativa.",
      "Cada perspectiva se procesa por separado: lo que un personaje siente o cree sobre otro no demuestra reciprocidad.",
      "Una traición, reconciliación, ruptura o redefinición es una etiqueta de la fuente y no prueba por sí misma que el cambio carezca de preparación narrativa.",
      "Los cambios de tipo relacional pueden ser deliberados, simultáneos o dependientes del contexto; se señalan para revisión, no como errores.",
      "Los eventos con el mismo chronologyOrder no establecen una secuencia entre sí; se excluyen del cálculo de transiciones los pares adyacentes que dependan de un grupo empatado.",
      "La ausencia de eventos no demuestra que una relación no exista ni que haya sido abandonada. No se infieren parentescos, romances, enemistades, motivos ni causalidad.",
      "Las líneas temporales y relaciones con IDs diferentes no se fusionan. Los eventos ambiguos se excluyen y el manuscrito permanece intacto."
    ])
  });
}
