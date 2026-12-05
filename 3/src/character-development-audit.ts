import type { DocumentSnapshot, TextEvidence } from "./contracts.js";

export const CHARACTER_DEVELOPMENT_AUDIT_VERSION = "0.2.0" as const;
export const MAX_CHARACTER_DEVELOPMENT_EVENTS = 10_000;

export type CharacterDevelopmentAspect =
  | "personality-trait" | "value" | "principle" | "behavior"
  | "fear" | "internal-conflict" | "emotional-pattern" | "belief" | "other" | "unknown";
export type CharacterDevelopmentEventKind =
  | "introduced" | "reinforced" | "challenged" | "changed"
  | "reversed" | "abandoned" | "embraced" | "resolved" | "unknown";

export interface CharacterDevelopmentEventInput {
  readonly eventId: string;
  readonly characterId: string;
  /** Identidad estable del rasgo, valor, miedo, creencia o patrón a través de la obra. */
  readonly aspectId: string;
  readonly aspectKind: CharacterDevelopmentAspect;
  readonly timelineId: string;
  /** Orden temporal de la historia aportado por la fuente. */
  readonly chronologyOrder: number;
  readonly status: "supported" | "ambiguous";
  readonly eventKind: CharacterDevelopmentEventKind;
  readonly evidence: TextEvidence;
}

export interface CharacterDevelopmentTransition {
  readonly characterId: string;
  readonly aspectId: string;
  readonly aspectKind: CharacterDevelopmentAspect;
  readonly timelineId: string;
  readonly previousEventId: string;
  readonly currentEventId: string;
  readonly previousEventKind: CharacterDevelopmentEventKind;
  readonly currentEventKind: CharacterDevelopmentEventKind;
  readonly reason:
    | "character-aspect-kind-changed"
    | "character-aspect-challenged"
    | "character-aspect-changed"
    | "character-aspect-reversed"
    | "character-aspect-abandoned"
    | "character-aspect-embraced"
    | "character-aspect-resolved"
    | "character-development-unclassified";
  readonly previousEvidence: TextEvidence;
  readonly currentEvidence: TextEvidence;
}

export interface CharacterDevelopmentAuditInput {
  readonly requestId: string;
  readonly snapshot: DocumentSnapshot;
  readonly events: readonly CharacterDevelopmentEventInput[];
}

export interface CharacterDevelopmentAuditReport {
  readonly indexedEvents: number;
  readonly indexedCharacters: number;
  readonly indexedAspects: number;
  readonly excludedAmbiguousEvents: number;
  readonly excludedUnorderedEventPairs: number;
  readonly transitionsForReview: readonly CharacterDevelopmentTransition[];
  readonly limitations: readonly string[];
}

const ASPECT_KINDS: readonly CharacterDevelopmentAspect[] = [
  "personality-trait", "value", "principle", "behavior", "fear",
  "internal-conflict", "emotional-pattern", "belief", "other", "unknown"
];
const EVENT_KINDS: readonly CharacterDevelopmentEventKind[] = [
  "introduced", "reinforced", "challenged", "changed", "reversed",
  "abandoned", "embraced", "resolved", "unknown"
];

function compareOrdinal(left: string, right: string): number {
  return left < right ? -1 : left > right ? 1 : 0;
}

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
 * Revisa transformaciones personales ya identificadas por la fuente narrativa.
 * No diagnostica personalidad ni infiere estados psicológicos desde el texto.
 */
export function auditCharacterDevelopment(
  input: CharacterDevelopmentAuditInput
): CharacterDevelopmentAuditReport {
  if (!input || typeof input !== "object") throw new TypeError("input es obligatorio.");
  requireIdentifier(input.requestId, "requestId");
  const snapshot = input.snapshot;
  if (!snapshot || typeof snapshot !== "object") throw new TypeError("snapshot es obligatorio.");
  requireIdentifier(snapshot.projectId, "snapshot.projectId");
  requireIdentifier(snapshot.documentId, "snapshot.documentId");
  if (!Number.isSafeInteger(snapshot.revision) || snapshot.revision < 0 ||
      typeof snapshot.text !== "string") throw new TypeError("snapshot inválido.");
  if (!Array.isArray(input.events) || input.events.length > MAX_CHARACTER_DEVELOPMENT_EVENTS) {
    throw new RangeError("events debe contener hasta 10.000 eventos.");
  }

  const groups = new Map<string, CharacterDevelopmentEventInput[]>();
  const eventIds = new Set<string>();
  const evidenceRanges = new Set<string>();
  const characters = new Set<string>();
  let indexedEvents = 0;
  let excludedAmbiguousEvents = 0;

  for (let index = 0; index < input.events.length; index += 1) {
    const event = input.events[index];
    if (!event || typeof event !== "object") {
      throw new TypeError("events[" + index + "] debe ser un objeto.");
    }
    requireIdentifier(event.eventId, "eventId");
    requireIdentifier(event.characterId, "characterId");
    requireIdentifier(event.aspectId, "aspectId");
    requireIdentifier(event.timelineId, "timelineId");
    if (!Number.isSafeInteger(event.chronologyOrder) || event.chronologyOrder < 0) {
      throw new TypeError("chronologyOrder debe ser un entero seguro no negativo.");
    }
    if (event.status !== "supported" && event.status !== "ambiguous") {
      throw new TypeError("status no admitido.");
    }
    if (!ASPECT_KINDS.includes(event.aspectKind) || !EVENT_KINDS.includes(event.eventKind)) {
      throw new TypeError("aspectKind o eventKind no admitido.");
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
    if (eventIds.has(event.eventId)) throw new RangeError("eventId duplicado.");
    eventIds.add(event.eventId);
    if (event.status === "ambiguous") {
      excludedAmbiguousEvents += 1;
      continue;
    }
    const rangeKey = JSON.stringify([event.characterId, event.aspectId, event.timelineId, evidence.start, evidence.end]);
    if (evidenceRanges.has(rangeKey)) {
      throw new RangeError("Evidencia duplicada para el mismo personaje.");
    }
    evidenceRanges.add(rangeKey);
    characters.add(event.characterId);
    indexedEvents += 1;
    const groupKey = JSON.stringify([event.characterId, event.aspectId, event.timelineId]);
    const group = groups.get(groupKey) ?? [];
    group.push(event);
    groups.set(groupKey, group);
  }

  const transitionsForReview: CharacterDevelopmentTransition[] = [];
  let excludedUnorderedEventPairs = 0;
  for (const events of groups.values()) {
    events.sort((a, b) => a.chronologyOrder - b.chronologyOrder ||
      a.evidence.start - b.evidence.start || compareOrdinal(a.eventId, b.eventId));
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
      let reason: CharacterDevelopmentTransition["reason"] | undefined;
      if (previous.aspectKind !== current.aspectKind) reason = "character-aspect-kind-changed";
      else if (current.eventKind === "challenged") reason = "character-aspect-challenged";
      else if (current.eventKind === "changed") reason = "character-aspect-changed";
      else if (current.eventKind === "reversed") reason = "character-aspect-reversed";
      else if (current.eventKind === "abandoned") reason = "character-aspect-abandoned";
      else if (current.eventKind === "embraced") reason = "character-aspect-embraced";
      else if (current.eventKind === "resolved") reason = "character-aspect-resolved";
      else if (current.eventKind === "unknown" || current.aspectKind === "unknown") {
        reason = "character-development-unclassified";
      }
      if (reason) transitionsForReview.push(Object.freeze({
        characterId: current.characterId,
        aspectId: current.aspectId,
        aspectKind: current.aspectKind,
        timelineId: current.timelineId,
        previousEventId: previous.eventId,
        currentEventId: current.eventId,
        previousEventKind: previous.eventKind,
        currentEventKind: current.eventKind,
        reason,
        previousEvidence: Object.freeze({ ...previous.evidence }),
        currentEvidence: Object.freeze({ ...current.evidence })
      }));
    }
  }

  transitionsForReview.sort((a, b) =>
    a.currentEvidence.start - b.currentEvidence.start ||
    compareOrdinal(a.characterId, b.characterId) ||
    compareOrdinal(a.aspectId, b.aspectId) ||
    compareOrdinal(a.currentEventId, b.currentEventId)
  );
  return Object.freeze({
    indexedEvents,
    indexedCharacters: characters.size,
    indexedAspects: groups.size,
    excludedAmbiguousEvents,
    excludedUnorderedEventPairs,
    transitionsForReview: Object.freeze(transitionsForReview),
    limitations: Object.freeze([
      "Las identidades de personajes, aspectos, categorías, fases y cronología son aportadas por la fuente; este módulo no las extrae del manuscrito.",
      "Una transformación, contradicción aparente o cambio de valores puede ser deliberado, gradual, contextual o estar motivado fuera del fragmento examinado.",
      "No se diagnostica personalidad ni salud mental; miedo, emoción y conflicto son etiquetas narrativas, no evaluaciones clínicas.",
      "No se infieren intenciones, causas, rasgos estables ni estados internos a partir de una acción aislada.",
      "La ausencia de una mención no demuestra que un rasgo haya desaparecido o que el arco esté incompleto. Solo se comparan IDs y líneas temporales idénticos.",
      "Los eventos con el mismo chronologyOrder no establecen una secuencia entre sí; se excluyen los pares adyacentes que dependan de un grupo empatado.",
      "Los eventos ambiguos se excluyen; las señales son propuestas de revisión editorial, no errores confirmados. El manuscrito permanece intacto."
    ])
  });
}
