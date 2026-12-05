import type { DocumentSnapshot, TextEvidence } from "./contracts.js";

export const CHARACTER_KNOWLEDGE_AUDIT_VERSION = "0.3.0" as const;
export const MAX_CHARACTER_KNOWLEDGE_EVENTS = 10_000;
export const MAX_CHARACTER_KNOWLEDGE_TEXT_UNITS = 2_000_000;
export const MAX_CHARACTER_KNOWLEDGE_SOURCE_CHAIN_LENGTH = 32;

export type SourceRelation = "transmitted" | "corroborated" | "contradicted" | "unknown";
export type KnowledgeEpistemicKind =
  | "fact" | "rumor" | "suspicion" | "deception" | "unknown";
export type CharacterKnowledgeEventKind =
  | "acquired" | "used" | "questioned" | "rejected"
  | "corrected" | "forgotten" | "unknown";
export type KnowledgeUseMode = "relied-on" | "mentioned" | "investigated" | "unknown";

export interface CharacterKnowledgeEventInput {
  readonly eventId: string;
  readonly characterId: string;
  readonly knowledgeId: string;
  readonly timelineId: string;
  /** Orden temporal aportado por la fuente; no se calcula desde la posición textual. */
  readonly chronologyOrder: number;
  readonly status: "supported" | "ambiguous";
  readonly eventKind: CharacterKnowledgeEventKind;
  /** Clasificación epistemológica aportada por la fuente para este momento. */
  readonly epistemicKind: KnowledgeEpistemicKind;
  readonly useMode?: KnowledgeUseMode;
  /** Persona o fuente que comunica la información, si la fuente la identifica. */
  readonly sourceId?: string;
  /** Relación declarada de sourceId con el contenido de knowledgeId/memoryId; no certifica verdad. */
  readonly sourceRelation?: SourceRelation;
  /** Cadena declarada desde la fuente inmediata hasta la fuente original conocida. */
  readonly sourceChain?: readonly string[];
  readonly evidence: TextEvidence;
}

export interface CharacterKnowledgeReviewItem {
  readonly characterId: string;
  readonly knowledgeId: string;
  readonly timelineId: string;
  readonly reason:
    | "used-before-first-acquisition"
    | "relied-on-rumor"
    | "relied-on-suspicion"
    | "relied-on-deception"
    | "epistemic-status-unclassified"
    | "relied-on-after-forgetting"
    | "relied-on-after-rejection"
    | "acquired-before-source-knew"
    | "knowledge-correction";
  readonly eventId: string;
  readonly relatedEventId?: string;
  readonly sourceId?: string;
  readonly sourceRelation?: SourceRelation;
  readonly sourceChain?: readonly string[];
  readonly eventKind: CharacterKnowledgeEventKind;
  readonly epistemicKind: KnowledgeEpistemicKind;
  readonly evidence: TextEvidence;
  readonly relatedEvidence?: TextEvidence;
}

export interface CharacterKnowledgeAuditInput {
  readonly requestId: string;
  readonly snapshot: DocumentSnapshot;
  readonly events: readonly CharacterKnowledgeEventInput[];
}

export interface CharacterKnowledgeAuditReport {
  readonly indexedEvents: number;
  readonly indexedCharacters: number;
  readonly indexedKnowledgeItems: number;
  readonly excludedAmbiguousEvents: number;
  readonly excludedUnorderedEvents: number;
  readonly reviewItems: readonly CharacterKnowledgeReviewItem[];
  readonly limitations: readonly string[];
}

const EVENT_KINDS: readonly CharacterKnowledgeEventKind[] = [
  "acquired", "used", "questioned", "rejected", "corrected", "forgotten", "unknown"
];
const EPISTEMIC_KINDS: readonly KnowledgeEpistemicKind[] = [
  "fact", "rumor", "suspicion", "deception", "unknown"
];
const SOURCE_RELATIONS: readonly SourceRelation[] = ["transmitted", "corroborated", "contradicted", "unknown"];
const USE_MODES: readonly KnowledgeUseMode[] = [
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
  if (typeof value !== "string" || !value.trim() || value !== value.trim() || value.length > 256) {
    throw new TypeError(label + " debe ser un identificador no vacío de hasta 256 unidades.");
  }
}

/**
 * Revisa secuencias de conocimiento ya etiquetadas por la fuente narrativa.
 * No determina qué sabe realmente un personaje ni verifica la verdad de una afirmación.
 */
export function auditCharacterKnowledgeProgression(
  input: CharacterKnowledgeAuditInput
): CharacterKnowledgeAuditReport {
  if (!input || typeof input !== "object") throw new TypeError("input es obligatorio.");
  requireIdentifier(input.requestId, "requestId");
  const snapshot = input.snapshot;
  if (!snapshot || typeof snapshot !== "object") throw new TypeError("snapshot es obligatorio.");
  requireIdentifier(snapshot.projectId, "snapshot.projectId");
  requireIdentifier(snapshot.documentId, "snapshot.documentId");
  if (snapshot.text.length > MAX_CHARACTER_KNOWLEDGE_TEXT_UNITS) throw new RangeError("El texto supera el límite de 2.000.000 unidades UTF-16.");
  if (!Number.isSafeInteger(snapshot.revision) || snapshot.revision < 0 ||
      typeof snapshot.text !== "string") throw new TypeError("snapshot inválido.");
  if (!Array.isArray(input.events) || input.events.length > MAX_CHARACTER_KNOWLEDGE_EVENTS) {
    throw new RangeError("events debe contener hasta 10.000 eventos.");
  }

  const groups = new Map<string, CharacterKnowledgeEventInput[]>();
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
    requireIdentifier(event.knowledgeId, "knowledgeId");
    requireIdentifier(event.timelineId, "timelineId");
    if (!Number.isSafeInteger(event.chronologyOrder) || event.chronologyOrder < 0) {
      throw new TypeError("chronologyOrder debe ser un entero seguro no negativo.");
    }
    if (event.status !== "supported" && event.status !== "ambiguous") {
      throw new TypeError("status no admitido.");
    }
    if (!EVENT_KINDS.includes(event.eventKind) ||
        !EPISTEMIC_KINDS.includes(event.epistemicKind)) {
      throw new TypeError("eventKind o epistemicKind no admitido.");
    }
    if (event.sourceChain !== undefined && event.eventKind !== "acquired" && event.eventKind !== "corrected") {
      throw new RangeError("sourceChain solo corresponde a la adquisición o corrección de conocimiento.");
    }
    if (event.useMode !== undefined && !USE_MODES.includes(event.useMode)) {
      throw new TypeError("useMode no admitido.");
    }
    if (event.sourceId !== undefined) requireIdentifier(event.sourceId, "sourceId");
    if (event.sourceRelation !== undefined && !SOURCE_RELATIONS.includes(event.sourceRelation)) throw new TypeError("sourceRelation no admitida.");
    if (event.sourceRelation !== undefined && event.sourceId === undefined) throw new TypeError("sourceId es obligatorio cuando se declara sourceRelation.");
    if (event.sourceChain !== undefined && (event.sourceRelation !== "transmitted" || event.sourceId === undefined)) throw new RangeError("sourceChain requiere sourceId y sourceRelation transmitted explícitos.");
    if (event.sourceChain !== undefined) {
      if (!Array.isArray(event.sourceChain) || event.sourceChain.length < 2) throw new TypeError("sourceChain debe contener al menos dos fuentes para una transmisión indirecta.");
      if (event.sourceChain.length > MAX_CHARACTER_KNOWLEDGE_SOURCE_CHAIN_LENGTH) throw new RangeError("sourceChain supera el máximo de 32 fuentes.");
      const chainIds = new Set<string>();
      for (const source of event.sourceChain) { requireIdentifier(source, "sourceChain[]"); if (chainIds.has(source)) throw new RangeError("sourceChain no puede contener ciclos ni fuentes duplicadas."); chainIds.add(source); }
      if (event.sourceId !== event.sourceChain[0]) throw new RangeError("sourceId debe coincidir con la primera fuente de sourceChain.");
    }
    if (event.eventKind === "used" && event.useMode === undefined) {
      throw new TypeError("useMode es obligatorio para eventos used.");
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
    const groupKey = JSON.stringify([event.characterId, event.knowledgeId, event.timelineId]);
    const group = groups.get(groupKey) ?? [];
    group.push(event);
    groups.set(groupKey, group);
  }

  const reviewItems: CharacterKnowledgeReviewItem[] = [];
  let excludedUnorderedEvents = 0;
  for (const events of groups.values()) {
    events.sort((a, b) => a.chronologyOrder - b.chronologyOrder ||
      a.evidence.start - b.evidence.start || a.eventId.localeCompare(b.eventId));
    const orderCounts = new Map<number, number>();
    for (const event of events) orderCounts.set(event.chronologyOrder,
      (orderCounts.get(event.chronologyOrder) ?? 0) + 1);
    const orderedEvents = events.filter(event => (orderCounts.get(event.chronologyOrder) ?? 0) === 1);
    excludedUnorderedEvents += events.length - orderedEvents.length;
    const acquisitions = orderedEvents.filter(event => event.eventKind === "acquired");
    const firstAcquisition = acquisitions[0];
    const unorderedAcquisitionOrders = events.filter(event =>
      event.eventKind === "acquired" &&
      (orderCounts.get(event.chronologyOrder) ?? 0) > 1
    ).map(event => event.chronologyOrder);
    const unorderedOrders = events.filter(event =>
      (orderCounts.get(event.chronologyOrder) ?? 0) > 1
    ).map(event => event.chronologyOrder);
    if (firstAcquisition) {
      for (const event of orderedEvents) {
        if (event.eventKind === "used" &&
            event.chronologyOrder < firstAcquisition.chronologyOrder &&
            !unorderedAcquisitionOrders.some(order => order <= event.chronologyOrder)) {
          reviewItems.push(Object.freeze({
            characterId: event.characterId,
            knowledgeId: event.knowledgeId,
            timelineId: event.timelineId,
            reason: "used-before-first-acquisition",
            eventId: event.eventId,
            ...(event.sourceRelation ? { sourceRelation: event.sourceRelation } : {}),
            relatedEventId: firstAcquisition.eventId,
            eventKind: event.eventKind,
            epistemicKind: event.epistemicKind,
            evidence: Object.freeze({ ...event.evidence }),
            relatedEvidence: Object.freeze({ ...firstAcquisition.evidence })
          }));
        }
      }
    }
    let forgottenAt: CharacterKnowledgeEventInput | undefined;
    let rejectedAt: CharacterKnowledgeEventInput | undefined;
    for (let index = 0; index < orderedEvents.length; index += 1) {
      const event = orderedEvents[index];
      if (!event) continue;
      if (event.eventKind === "acquired") {
        forgottenAt = undefined;
        rejectedAt = undefined;
      } else if (event.eventKind === "forgotten") {
        forgottenAt = event;
      }
      if (event.eventKind === "rejected") {
        rejectedAt = event;
      } else if (event.eventKind === "corrected") {
        rejectedAt = undefined;
      }
      if (event.eventKind === "used" && event.useMode === "relied-on") {
        if (forgottenAt &&
            event.chronologyOrder > forgottenAt.chronologyOrder &&
            !unorderedOrders.some(order =>
              order > forgottenAt!.chronologyOrder && order <= event.chronologyOrder
            )) {
          reviewItems.push(Object.freeze({
            characterId: event.characterId,
            knowledgeId: event.knowledgeId,
            timelineId: event.timelineId,
            reason: "relied-on-after-forgetting",
            eventId: event.eventId,
            ...(event.sourceRelation ? { sourceRelation: event.sourceRelation } : {}),
            relatedEventId: forgottenAt.eventId,
            eventKind: event.eventKind,
            epistemicKind: event.epistemicKind,
            evidence: Object.freeze({ ...event.evidence }),
            relatedEvidence: Object.freeze({ ...forgottenAt.evidence })
          }));
        }
        if (rejectedAt &&
            event.chronologyOrder > rejectedAt.chronologyOrder &&
            !unorderedOrders.some(order =>
              order > rejectedAt!.chronologyOrder && order <= event.chronologyOrder
            )) {
          reviewItems.push(Object.freeze({
            characterId: event.characterId,
            knowledgeId: event.knowledgeId,
            timelineId: event.timelineId,
            reason: "relied-on-after-rejection",
            eventId: event.eventId,
            ...(event.sourceRelation ? { sourceRelation: event.sourceRelation } : {}),
            relatedEventId: rejectedAt.eventId,
            eventKind: event.eventKind,
            epistemicKind: event.epistemicKind,
            evidence: Object.freeze({ ...event.evidence }),
            relatedEvidence: Object.freeze({ ...rejectedAt.evidence })
          }));
        }
        const reason = event.epistemicKind === "rumor" ? "relied-on-rumor"
          : event.epistemicKind === "suspicion" ? "relied-on-suspicion"
          : event.epistemicKind === "deception" ? "relied-on-deception"
          : event.epistemicKind === "unknown" ? "epistemic-status-unclassified"
          : undefined;
        if (reason) reviewItems.push(Object.freeze({
          characterId: event.characterId,
          knowledgeId: event.knowledgeId,
          timelineId: event.timelineId,
          reason,
          eventId: event.eventId,
            ...(event.sourceRelation ? { sourceRelation: event.sourceRelation } : {}),
          eventKind: event.eventKind,
          epistemicKind: event.epistemicKind,
          evidence: Object.freeze({ ...event.evidence })
        }));
      }
      if (event.eventKind === "corrected") {
        const previous = orderedEvents.slice(0, index).reverse().find(candidate =>
          candidate.epistemicKind !== event.epistemicKind &&
          candidate.eventKind !== "unknown");
        if (previous) reviewItems.push(Object.freeze({
          characterId: event.characterId,
          knowledgeId: event.knowledgeId,
          timelineId: event.timelineId,
          reason: "knowledge-correction",
          eventId: event.eventId,
            ...(event.sourceRelation ? { sourceRelation: event.sourceRelation } : {}),
          relatedEventId: previous.eventId,
          eventKind: event.eventKind,
          epistemicKind: event.epistemicKind,
          evidence: Object.freeze({ ...event.evidence }),
          relatedEvidence: Object.freeze({ ...previous.evidence })
        }));
      }
    }
  }

  // Precalcula la primera adquisición y los órdenes empatados de cada fuente.
  // Evita volver a filtrar el historial completo por cada receptor.
  const sourceAcquisitionSummaries = new Map<string, {
    readonly earliestOrder: number;
    readonly earliestEvent: CharacterKnowledgeEventInput;
  }>();
  for (const [groupKey, sourceEvents] of groups) {
    let earliestOrder = Number.POSITIVE_INFINITY;
    let earliestEvent: CharacterKnowledgeEventInput | undefined;
    for (const sourceEvent of sourceEvents) {
      if (sourceEvent.eventKind !== "acquired") continue;
      if (sourceEvent.chronologyOrder < earliestOrder) {
        earliestOrder = sourceEvent.chronologyOrder;
        earliestEvent = sourceEvent;
      }
    }
    if (earliestEvent) sourceAcquisitionSummaries.set(groupKey, {
      earliestOrder,
      earliestEvent
    });
  }

  // Comprueba transmisiones explícitas solo cuando ambos personajes tienen adquisiciones anotadas.
  // La falta de eventos del emisor nunca se interpreta como desconocimiento.
  for (const recipientEvents of groups.values()) {
    for (const recipientEvent of recipientEvents) {
      if (recipientEvent.eventKind !== "acquired" || !recipientEvent.sourceId) continue;
      const sourceKey = JSON.stringify([
        recipientEvent.sourceId, recipientEvent.knowledgeId, recipientEvent.timelineId
      ]);
      const sourceSummary = sourceAcquisitionSummaries.get(sourceKey);
      if (!sourceSummary) continue;
      if (sourceSummary.earliestOrder <= recipientEvent.chronologyOrder) continue;
      const sourceEvent = sourceSummary.earliestEvent;
      reviewItems.push(Object.freeze({
        characterId: recipientEvent.characterId,
        knowledgeId: recipientEvent.knowledgeId,
        timelineId: recipientEvent.timelineId,
        reason: "acquired-before-source-knew",
        eventId: recipientEvent.eventId,
        relatedEventId: sourceEvent.eventId,
        sourceId: recipientEvent.sourceId, ...(recipientEvent.sourceRelation ? { sourceRelation: recipientEvent.sourceRelation } : {}), ...(recipientEvent.sourceChain ? { sourceChain: Object.freeze([...recipientEvent.sourceChain]) } : {}),
        eventKind: recipientEvent.eventKind,
        epistemicKind: recipientEvent.epistemicKind,
        evidence: Object.freeze({ ...recipientEvent.evidence }),
        relatedEvidence: Object.freeze({ ...sourceEvent.evidence })
      }));
    }
  }

  reviewItems.sort((a, b) =>
    a.evidence.start - b.evidence.start ||
    a.characterId.localeCompare(b.characterId) ||
    a.knowledgeId.localeCompare(b.knowledgeId) ||
    a.reason.localeCompare(b.reason)
  );
  const indexedKnowledgeItems = new Set(
    [...groups.keys()].map(key => key)
  ).size;
  return Object.freeze({
    indexedEvents,
    indexedCharacters: characters.size,
    indexedKnowledgeItems,
    excludedAmbiguousEvents,
    excludedUnorderedEvents,
    reviewItems: Object.freeze(reviewItems),
    limitations: Object.freeze([
      "El conocimiento, su cronología, la identidad de la información y su clasificación epistemológica proceden de la fuente narrativa.",
      "Una utilización anterior a la primera adquisición registrada es una señal de revisión, no una contradicción demostrada: puede faltar contexto previo o existir un error en la fuente.",
      "Rumor, sospecha o engaño no significan que el personaje crea necesariamente que la información es verdadera; solo se señalan usos etiquetados explícitamente como relied-on.",
      "La etiqueta fact no verifica la verdad objetiva de la información ni la fiabilidad del narrador.",
      "Las correcciones se comparan con la referencia previa de clasificación distinta; no se infiere quién mintió ni por qué.",
      "Los eventos de un grupo con chronologyOrder empatado se excluyen de comparaciones de precedencia y corrección; su cantidad se informa en excludedUnorderedEvents.",
      "No se deducen secretos, recuerdos, omisiones ni conocimiento por ausencia de referencias. Los eventos ambiguos se excluyen y el manuscrito permanece intacto.",
      "sourceRelation distingue transmisión, corroboración y contradicción declaradas respecto al mismo knowledgeId; no demuestra verdad, falsedad, independencia ni fiabilidad de la fuente.",
      "sourceChain se ordena desde la fuente inmediata (sourceId) hasta la fuente original conocida. Solo se coteja temporalmente el primer vínculo inmediato cuando hay eventos de adquisición compatibles; los eslabones restantes son atribuciones declaradas, no verificaciones independientes."
    ])
  });
}
