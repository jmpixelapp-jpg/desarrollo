import type { DocumentSnapshot, TextEvidence } from "./contracts.js";
import type { SourceRelation } from "./character-knowledge-audit.js";

export const CHARACTER_MEMORY_AUDIT_VERSION = "0.3.0" as const;
export const MAX_CHARACTER_MEMORY_EVENTS = 10_000;
export const MAX_CHARACTER_MEMORY_TEXT_UNITS = 2_000_000;
export const MAX_CHARACTER_MEMORY_SOURCE_CHAIN_LENGTH = 32;

export type CharacterMemoryEventKind =
  | "formed" | "recalled" | "used" | "forgotten"
  | "corrected" | "disputed" | "unknown";
export type MemoryOriginKind =
  | "personal-experience" | "told-by-other" | "document"
  | "inference" | "unknown";
export type MemoryUseMode = "relied-on" | "mentioned" | "investigated" | "unknown";

export interface CharacterMemoryEventInput {
  readonly eventId: string;
  readonly characterId: string;
  /** Identidad estable del recuerdo o contenido recordado. */
  readonly memoryId: string;
  /** Acontecimiento original al que se refiere el recuerdo, si está identificado. */
  readonly sourceEventId?: string;
  /** Identificador explícito de quien comunica o del documento fuente, si se conoce. */
  readonly sourceId?: string;
  /** Relación declarada de sourceId con el contenido de knowledgeId/memoryId; no certifica verdad. */
  readonly sourceRelation?: SourceRelation;
  /** Fuentes declaradas desde quien transmite hasta la fuente original conocida. */
  readonly sourceChain?: readonly string[];
  readonly timelineId: string;
  /** Orden temporal narrativo aportado por la fuente. */
  readonly chronologyOrder: number;
  readonly status: "supported" | "ambiguous";
  readonly eventKind: CharacterMemoryEventKind;
  readonly originKind: MemoryOriginKind;
  readonly useMode?: MemoryUseMode;
  readonly evidence: TextEvidence;
}

export interface CharacterMemoryReviewItem {
  readonly characterId: string;
  readonly memoryId: string;
  readonly timelineId: string;
  readonly reason:
    | "memory-used-before-formation"
    | "memory-used-after-forgetting"
    | "memory-origin-unclassified"
    | "memory-correction"
    | "memory-disputed";
  readonly eventId: string;
  readonly sourceId?: string;
  readonly sourceRelation?: SourceRelation;
  readonly sourceChain?: readonly string[];
  readonly relatedEventId?: string;
  readonly eventKind: CharacterMemoryEventKind;
  readonly originKind: MemoryOriginKind;
  readonly evidence: TextEvidence;
  readonly relatedEvidence?: TextEvidence;
}

export interface CharacterMemoryAuditInput {
  readonly requestId: string;
  readonly snapshot: DocumentSnapshot;
  readonly events: readonly CharacterMemoryEventInput[];
}

export interface CharacterMemoryAuditReport {
  readonly indexedEvents: number;
  readonly indexedCharacters: number;
  readonly indexedMemories: number;
  readonly excludedAmbiguousEvents: number;
  readonly excludedUnorderedEvents: number;
  readonly reviewItems: readonly CharacterMemoryReviewItem[];
  readonly limitations: readonly string[];
}

const EVENT_KINDS: readonly CharacterMemoryEventKind[] = [
  "formed", "recalled", "used", "forgotten", "corrected", "disputed", "unknown"
];
const ORIGIN_KINDS: readonly MemoryOriginKind[] = [
  "personal-experience", "told-by-other", "document", "inference", "unknown"
];
const SOURCE_RELATIONS: readonly SourceRelation[] = ["transmitted", "corroborated", "contradicted", "unknown"];
const USE_MODES: readonly MemoryUseMode[] = [
  "relied-on", "mentioned", "investigated", "unknown"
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
 * Revisa la progresión de recuerdos explícitamente identificados por la fuente.
 * No determina la verdad de un recuerdo ni diagnostica la psicología del personaje.
 */
export function auditCharacterMemoryContinuity(
  input: CharacterMemoryAuditInput
): CharacterMemoryAuditReport {
  if (!input || typeof input !== "object") throw new TypeError("input es obligatorio.");
  requireIdentifier(input.requestId, "requestId");
  const snapshot = input.snapshot;
  if (!snapshot || typeof snapshot !== "object") throw new TypeError("snapshot es obligatorio.");
  requireIdentifier(snapshot.projectId, "snapshot.projectId");
  requireIdentifier(snapshot.documentId, "snapshot.documentId");
  if (snapshot.text.length > MAX_CHARACTER_MEMORY_TEXT_UNITS) throw new RangeError("El texto supera el límite de 2.000.000 unidades UTF-16.");
  if (!Number.isSafeInteger(snapshot.revision) || snapshot.revision < 0 ||
      typeof snapshot.text !== "string") throw new TypeError("snapshot inválido.");
  if (!Array.isArray(input.events) || input.events.length > MAX_CHARACTER_MEMORY_EVENTS) {
    throw new RangeError("events debe contener hasta 10.000 eventos.");
  }

  const groups = new Map<string, CharacterMemoryEventInput[]>();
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
    requireIdentifier(event.characterId, "characterId");
    requireIdentifier(event.memoryId, "memoryId");
    requireIdentifier(event.timelineId, "timelineId");
    if (event.sourceEventId !== undefined) requireIdentifier(event.sourceEventId, "sourceEventId");
    if (event.sourceId !== undefined) requireIdentifier(event.sourceId, "sourceId");
    if (event.sourceRelation !== undefined && !SOURCE_RELATIONS.includes(event.sourceRelation)) throw new TypeError("sourceRelation no admitida.");
    if (event.sourceRelation !== undefined && event.sourceId === undefined) throw new TypeError("sourceId es obligatorio cuando se declara sourceRelation.");
    if (event.sourceChain !== undefined && (event.sourceRelation !== "transmitted" || event.sourceId === undefined)) throw new RangeError("sourceChain requiere sourceId y sourceRelation transmitted explícitos.");
    if (event.sourceChain !== undefined) {
      if (!Array.isArray(event.sourceChain) || event.sourceChain.length < 2) throw new TypeError("sourceChain debe contener al menos dos fuentes para una transmisión indirecta.");
      if (event.sourceChain.length > MAX_CHARACTER_MEMORY_SOURCE_CHAIN_LENGTH) throw new RangeError("sourceChain supera el máximo de 32 fuentes.");
      const chainIds = new Set<string>();
      for (const source of event.sourceChain) { requireIdentifier(source, "sourceChain[]"); if (chainIds.has(source)) throw new RangeError("sourceChain no puede contener ciclos ni fuentes duplicadas."); chainIds.add(source); }
      if (event.sourceId !== event.sourceChain[0]) throw new RangeError("sourceId debe coincidir con la primera fuente de sourceChain.");
    }
    if (!Number.isSafeInteger(event.chronologyOrder) || event.chronologyOrder < 0) {
      throw new TypeError("chronologyOrder debe ser un entero seguro no negativo.");
    }
    if (event.status !== "supported" && event.status !== "ambiguous") {
      throw new TypeError("status no admitido.");
    }
    if (!EVENT_KINDS.includes(event.eventKind) || !ORIGIN_KINDS.includes(event.originKind)) {
      throw new TypeError("eventKind u originKind no admitido.");
    }
    if (event.sourceChain !== undefined && event.eventKind !== "formed" && event.eventKind !== "corrected") {
      throw new RangeError("sourceChain solo corresponde a la formación o corrección de un recuerdo.");
    }
    if (event.useMode !== undefined && !USE_MODES.includes(event.useMode)) {
      throw new TypeError("useMode no admitido.");
    }
    if ((event.eventKind === "used" || event.eventKind === "recalled") &&
        event.useMode === undefined) {
      throw new TypeError("useMode es obligatorio para eventos used y recalled.");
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
    const rangeKey = JSON.stringify([event.characterId, evidence.start, evidence.end]);
    if (seenRanges.has(rangeKey)) throw new RangeError("Evidencia duplicada para el mismo personaje.");
    seenRanges.add(rangeKey);
    characters.add(event.characterId);
    indexedEvents += 1;
    const groupKey = JSON.stringify([event.characterId, event.memoryId, event.timelineId]);
    const group = groups.get(groupKey) ?? [];
    group.push(event);
    groups.set(groupKey, group);
  }

  const reviewItems: CharacterMemoryReviewItem[] = [];
  let excludedUnorderedEvents = 0;
  for (const events of groups.values()) {
    events.sort((a, b) => a.chronologyOrder - b.chronologyOrder ||
      a.evidence.start - b.evidence.start || a.eventId.localeCompare(b.eventId));
    const orderCounts = new Map<number, number>();
    for (const event of events) orderCounts.set(event.chronologyOrder,
      (orderCounts.get(event.chronologyOrder) ?? 0) + 1);
    const orderedEvents = events.filter(event => (orderCounts.get(event.chronologyOrder) ?? 0) === 1);
    excludedUnorderedEvents += events.length - orderedEvents.length;
    const firstFormation = orderedEvents.find(event => event.eventKind === "formed");
    const unorderedFormationOrders = events.filter(event =>
      event.eventKind === "formed" &&
      (orderCounts.get(event.chronologyOrder) ?? 0) > 1
    ).map(event => event.chronologyOrder);
    let forgottenAt: CharacterMemoryEventInput | undefined;
    let available = Boolean(firstFormation);
    for (const event of orderedEvents) {
      if (event.eventKind === "formed") {
        available = true;
        forgottenAt = undefined;
      } else if (event.eventKind === "forgotten") {
        available = false;
        forgottenAt = event;
      } else if ((event.eventKind === "used" || event.eventKind === "recalled") &&
          event.useMode === "relied-on") {
        if (firstFormation &&
            event.chronologyOrder < firstFormation.chronologyOrder &&
            !unorderedFormationOrders.some(order => order <= event.chronologyOrder)) {
          reviewItems.push(Object.freeze({
            characterId: event.characterId, memoryId: event.memoryId,
            timelineId: event.timelineId, reason: "memory-used-before-formation",
            eventId: event.eventId, ...(event.sourceRelation ? { sourceRelation: event.sourceRelation } : {}), ...(event.sourceId ? { sourceId: event.sourceId } : {}), ...(event.sourceChain ? { sourceChain: Object.freeze([...event.sourceChain]) } : {}),
            ...(firstFormation ? { relatedEventId: firstFormation.eventId,
              relatedEvidence: Object.freeze({ ...firstFormation.evidence }) } : {}),
            eventKind: event.eventKind, originKind: event.originKind,
            evidence: Object.freeze({ ...event.evidence })
          }));
        } else if (!available && forgottenAt &&
            event.chronologyOrder > forgottenAt.chronologyOrder) {
          reviewItems.push(Object.freeze({
            characterId: event.characterId, memoryId: event.memoryId,
            timelineId: event.timelineId, reason: "memory-used-after-forgetting",
            eventId: event.eventId, ...(event.sourceRelation ? { sourceRelation: event.sourceRelation } : {}), ...(event.sourceId ? { sourceId: event.sourceId } : {}), ...(event.sourceChain ? { sourceChain: Object.freeze([...event.sourceChain]) } : {}), relatedEventId: forgottenAt.eventId,
            eventKind: event.eventKind, originKind: event.originKind,
            evidence: Object.freeze({ ...event.evidence }),
            relatedEvidence: Object.freeze({ ...forgottenAt.evidence })
          }));
        }
        if (event.useMode === "relied-on" && event.originKind === "unknown") {
          reviewItems.push(Object.freeze({
            characterId: event.characterId, memoryId: event.memoryId,
            timelineId: event.timelineId, reason: "memory-origin-unclassified",
            eventId: event.eventId, ...(event.sourceRelation ? { sourceRelation: event.sourceRelation } : {}), ...(event.sourceId ? { sourceId: event.sourceId } : {}), ...(event.sourceChain ? { sourceChain: Object.freeze([...event.sourceChain]) } : {}), eventKind: event.eventKind,
            originKind: event.originKind, evidence: Object.freeze({ ...event.evidence })
          }));
        }
      } else if (event.eventKind === "corrected" || event.eventKind === "disputed") {
        const previous = orderedEvents.slice(0, orderedEvents.indexOf(event)).reverse()
          .find(candidate => candidate.eventKind !== "unknown");
        if (previous) reviewItems.push(Object.freeze({
          characterId: event.characterId, memoryId: event.memoryId,
          timelineId: event.timelineId,
          reason: event.eventKind === "corrected" ? "memory-correction" : "memory-disputed",
          eventId: event.eventId, ...(event.sourceRelation ? { sourceRelation: event.sourceRelation } : {}), ...(event.sourceId ? { sourceId: event.sourceId } : {}), ...(event.sourceChain ? { sourceChain: Object.freeze([...event.sourceChain]) } : {}), relatedEventId: previous.eventId,
          eventKind: event.eventKind, originKind: event.originKind,
          evidence: Object.freeze({ ...event.evidence }),
          relatedEvidence: Object.freeze({ ...previous.evidence })
        }));
      }
    }
  }

  reviewItems.sort((a, b) =>
    a.evidence.start - b.evidence.start ||
    a.characterId.localeCompare(b.characterId) ||
    a.memoryId.localeCompare(b.memoryId) ||
    a.reason.localeCompare(b.reason)
  );
  return Object.freeze({
    indexedEvents,
    indexedCharacters: characters.size,
    indexedMemories: groups.size,
    excludedAmbiguousEvents,
    excludedUnorderedEvents,
    reviewItems: Object.freeze(reviewItems),
    limitations: Object.freeze([
      "La identidad del recuerdo, su origen, cronología y eventos de formación/olvido proceden de la fuente narrativa.",
      "Usar o recordar algo antes de la primera formación registrada es una señal de revisión, no prueba de error: puede existir memoria previa fuera del fragmento analizado.",
      "Un evento de olvido solo afecta a la secuencia explícita del mismo personaje, recuerdo y línea temporal; una formación posterior restablece la disponibilidad registrada.",
      "Las etiquetas personal-experience, told-by-other, document e inference describen el origen declarado; no prueban la exactitud del recuerdo. sourceId, si se proporciona, identifica una fuente externa declarada y no autentica su identidad ni fiabilidad.",
      "sourceChain, cuando existe, se ordena desde la fuente inmediata (sourceId) hasta la fuente original conocida. Cada eslabón posterior es una atribución declarada, no una verificación independiente.",
      "Los eventos empatados en chronologyOrder se excluyen de la secuencia de formación, olvido, uso, corrección y disputa; su cantidad se informa en excludedUnorderedEvents.",
      "Corregir o disputar un recuerdo no determina quién tiene razón, quién miente ni por qué.",
      "sourceRelation distingue transmisión, corroboración y contradicción declaradas respecto al mismo memoryId; no demuestra verdad, falsedad, independencia ni fiabilidad de la fuente.",
      "No se infieren recuerdos por ausencia, no se diagnostican estados psicológicos, no se comparan recuerdos entre personajes sin una identidad de acontecimiento compartida explícita y no se modifica el manuscrito."
    ])
  });
}
