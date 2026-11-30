import type { DocumentSnapshot, TextEvidence } from "./contracts.js";

export const CONVERSATION_FLOW_AUDIT_VERSION = "0.1.0" as const;
export const MAX_CONVERSATION_FLOW_TURNS = 10_000;
export const MAX_CONVERSATION_FLOW_TEXT_UNITS = 2_000_000;

export type ConversationTurnFunction =
  | "answer" | "disclosure" | "exposition" | "reaction"
  | "characterization" | "decision" | "transition" | "repetition" | "other" | "unknown";
export type TopicTransition = "signaled" | "unmarked" | "unknown";
export type InformationKnowledge = "known" | "unknown" | "not-applicable";

export interface ConversationFlowTurnInput {
  readonly turnId: string;
  readonly speakerId: string;
  readonly recipientId?: string;
  readonly sceneId: string;
  readonly turnOrder: number;
  readonly status: "supported" | "ambiguous";
  readonly turnFunction: ConversationTurnFunction;
  /** Tema normalizado y estable, asignado por la fuente. */
  readonly topicId?: string;
  /** Solo se compara cuando la fuente identifica la misma pieza de información. */
  readonly informationIds?: readonly string[];
  /** Estado previo del destinatario para las piezas de información indicadas. */
  readonly recipientKnowledge?: Readonly<Record<string, InformationKnowledge>>;
  /** Clasificación explícita de la transición respecto del turno anterior. */
  readonly topicTransition?: TopicTransition;
  readonly evidence: TextEvidence;
}

export interface ConversationFlowAuditInput {
  readonly requestId: string;
  readonly snapshot: DocumentSnapshot;
  readonly turns: readonly ConversationFlowTurnInput[];
  readonly expositionRunThreshold?: number;
  readonly nonProgressRunThreshold?: number;
}

export interface ConversationFlowSignal {
  readonly reason:
    | "known-information-repeated"
    | "exposition-concentration"
    | "unmarked-topic-shift"
    | "consecutive-repetition-functions";
  readonly turnIds: readonly string[];
  readonly speakerIds: readonly string[];
  readonly sceneId: string;
  readonly informationIds?: readonly string[];
  readonly evidence: readonly TextEvidence[];
}

export interface ConversationFlowAuditReport {
  readonly indexedTurns: number;
  readonly indexedSpeakers: number;
  readonly indexedScenes: number;
  readonly excludedAmbiguousTurns: number;
  readonly signals: readonly ConversationFlowSignal[];
  readonly limitations: readonly string[];
}

const FUNCTIONS: readonly ConversationTurnFunction[] = [
  "answer", "disclosure", "exposition", "reaction", "characterization",
  "decision", "transition", "repetition", "other", "unknown"
];
const TRANSITIONS: readonly TopicTransition[] = ["signaled", "unmarked", "unknown"];
const KNOWLEDGE: readonly InformationKnowledge[] = ["known", "unknown", "not-applicable"];

function requireId(value: unknown, label: string): asserts value is string {
  if (typeof value !== "string" || !value.trim() || value.length > 256) {
    throw new TypeError(label + " debe ser un identificador no vacío de hasta 256 caracteres.");
  }
}
function copyEvidence(evidence: TextEvidence): TextEvidence {
  return Object.freeze({ ...evidence });
}
function makeSignal(
  reason: ConversationFlowSignal["reason"],
  turns: readonly ConversationFlowTurnInput[],
  informationIds?: readonly string[]
): ConversationFlowSignal {
  return Object.freeze({
    reason,
    turnIds: Object.freeze(turns.map(turn => turn.turnId)),
    speakerIds: Object.freeze([...new Set(turns.map(turn => turn.speakerId))].sort()),
    sceneId: turns[0]?.sceneId ?? "",
    ...(informationIds?.length ? { informationIds: Object.freeze([...informationIds].sort()) } : {}),
    evidence: Object.freeze(turns.map(turn => copyEvidence(turn.evidence)))
  });
}

/**
 * Revisa anotaciones conversacionales explícitas; no interpreta por sí mismo el contenido.
 * Las señales indican patrones que el escritor debe valorar en contexto.
 */
export function auditConversationFlow(input: ConversationFlowAuditInput): ConversationFlowAuditReport {
  if (!input || typeof input !== "object") throw new TypeError("input es obligatorio.");
  requireId(input.requestId, "requestId");
  const snapshot = input.snapshot;
  if (!snapshot || typeof snapshot !== "object") throw new TypeError("snapshot es obligatorio.");
  requireId(snapshot.projectId, "snapshot.projectId");
  requireId(snapshot.documentId, "snapshot.documentId");
  if (!Number.isSafeInteger(snapshot.revision) || snapshot.revision < 0 ||
      typeof snapshot.text !== "string") throw new TypeError("snapshot inválido.");
  if (snapshot.text.length > MAX_CONVERSATION_FLOW_TEXT_UNITS) {
    throw new RangeError("El texto supera el límite de 2.000.000 unidades UTF-16.");
  }
  if (!Array.isArray(input.turns) || input.turns.length > MAX_CONVERSATION_FLOW_TURNS) {
    throw new RangeError("turns debe contener hasta 10.000 intervenciones.");
  }
  const expositionThreshold = input.expositionRunThreshold ?? 3;
  const nonProgressThreshold = input.nonProgressRunThreshold ?? 3;
  for (const [name, value] of [["expositionRunThreshold", expositionThreshold],
    ["nonProgressRunThreshold", nonProgressThreshold]] as const) {
    if (!Number.isSafeInteger(value) || value < 2 || value > 100) {
      throw new RangeError(name + " debe ser un entero entre 2 y 100.");
    }
  }

  const indexed = new Map<string, ConversationFlowTurnInput>();
  const ranges = new Set<string>();
  let excludedAmbiguousTurns = 0;
  for (let index = 0; index < input.turns.length; index += 1) {
    const turn = input.turns[index];
    if (!turn || typeof turn !== "object") throw new TypeError("turns[" + index + "] debe ser un objeto.");
    requireId(turn.turnId, "turnId");
    requireId(turn.speakerId, "speakerId");
    requireId(turn.sceneId, "sceneId");
    if (turn.recipientId !== undefined) requireId(turn.recipientId, "recipientId");
    if (turn.recipientId === turn.speakerId) throw new RangeError("El hablante y destinatario no pueden coincidir.");
    if (!Number.isSafeInteger(turn.turnOrder)) throw new TypeError("turnOrder debe ser un entero seguro.");
    if (turn.status !== "supported" && turn.status !== "ambiguous") throw new TypeError("status no admitido.");
    if (!FUNCTIONS.includes(turn.turnFunction)) throw new TypeError("turnFunction no admitida.");
    if (turn.topicId !== undefined) requireId(turn.topicId, "topicId");
    if (turn.topicTransition !== undefined && !TRANSITIONS.includes(turn.topicTransition)) {
      throw new TypeError("topicTransition no admitida.");
    }
    if (turn.informationIds !== undefined) {
      if (!Array.isArray(turn.informationIds)) throw new TypeError("informationIds debe ser una lista.");
      const seen = new Set<string>();
      for (const id of turn.informationIds) {
        requireId(id, "informationId");
        if (seen.has(id)) throw new RangeError("informationIds contiene IDs duplicados.");
        seen.add(id);
      }
    }
    if (turn.recipientKnowledge !== undefined) {
      if (turn.recipientId === undefined) throw new TypeError("recipientId es obligatorio cuando se aporta recipientKnowledge.");
      if (!turn.recipientKnowledge || typeof turn.recipientKnowledge !== "object" ||
          Array.isArray(turn.recipientKnowledge)) throw new TypeError("recipientKnowledge debe ser un mapa.");
      for (const [id, state] of Object.entries(turn.recipientKnowledge)) {
        requireId(id, "recipientKnowledge key");
        if (typeof state !== "string" || !KNOWLEDGE.includes(state as InformationKnowledge)) throw new TypeError("Estado de conocimiento no admitido.");
      }
    }
    const ev = turn.evidence;
    if (!ev || typeof ev !== "object" || ev.projectId !== snapshot.projectId ||
        ev.documentId !== snapshot.documentId || ev.revision !== snapshot.revision ||
        !Number.isSafeInteger(ev.start) || !Number.isSafeInteger(ev.end) ||
        ev.start < 0 || ev.end <= ev.start || ev.end > snapshot.text.length ||
        ev.excerpt !== snapshot.text.slice(ev.start, ev.end)) {
      throw new RangeError("La evidencia de turns[" + index + "] no coincide con el snapshot.");
    }
    if (turn.status === "ambiguous") {
      excludedAmbiguousTurns += 1;
      continue;
    }
    if (indexed.has(turn.turnId)) throw new RangeError("turnId duplicado.");
    const rangeKey = JSON.stringify([turn.sceneId, turn.speakerId, ev.start, ev.end]);
    if (ranges.has(rangeKey)) throw new RangeError("Evidencia duplicada para el mismo hablante y escena.");
    ranges.add(rangeKey);
    indexed.set(turn.turnId, turn);
  }

  const scenes = new Map<string, ConversationFlowTurnInput[]>();
  const speakers = new Set<string>();
  for (const turn of indexed.values()) {
    const scene = scenes.get(turn.sceneId) ?? [];
    scene.push(turn);
    scenes.set(turn.sceneId, scene);
    speakers.add(turn.speakerId);
  }
  for (const scene of scenes.values()) {
    scene.sort((a, b) => a.turnOrder - b.turnOrder || a.evidence.start - b.evidence.start ||
      a.turnId.localeCompare(b.turnId));
  }

  const signals: ConversationFlowSignal[] = [];
  for (const [sceneId, scene] of scenes) {
    for (let i = 0; i < scene.length; i += 1) {
      const current = scene[i];
      if (!current) continue;
      if (current.recipientKnowledge && current.informationIds?.length) {
        const repeated = current.informationIds.filter(id =>
          current.recipientKnowledge?.[id] === "known");
        if (repeated.length) signals.push(makeSignal("known-information-repeated", [current], repeated));
      }
      if (i > 0) {
        const previous = scene[i - 1];
        if (previous && previous.topicId && current.topicId &&
            previous.topicId !== current.topicId && current.topicTransition === "unmarked") {
          signals.push(makeSignal("unmarked-topic-shift", [previous, current]));
        }
      }
    }

    for (let start = 0; start < scene.length;) {
      if (scene[start]?.turnFunction !== "exposition") { start += 1; continue; }
      let end = start + 1;
      while (end < scene.length && scene[end]?.turnFunction === "exposition") end += 1;
      if (end - start >= expositionThreshold) {
        signals.push(makeSignal("exposition-concentration", scene.slice(start, end)));
      }
      start = end;
    }
    for (let start = 0; start < scene.length;) {
      if (scene[start]?.turnFunction !== "repetition") { start += 1; continue; }
      let end = start + 1;
      while (end < scene.length && scene[end]?.turnFunction === "repetition") end += 1;
      if (end - start >= nonProgressThreshold) {
        signals.push(makeSignal("consecutive-repetition-functions", scene.slice(start, end)));
      }
      start = end;
    }
  }

  signals.sort((a, b) => a.reason.localeCompare(b.reason) ||
    a.sceneId.localeCompare(b.sceneId) ||
    (a.turnIds[0] ?? "").localeCompare(b.turnIds[0] ?? ""));
  return Object.freeze({
    indexedTurns: indexed.size,
    indexedSpeakers: speakers.size,
    indexedScenes: scenes.size,
    excludedAmbiguousTurns,
    signals: Object.freeze(signals),
    limitations: Object.freeze([
      "La función conversacional, los temas, las identidades de información y el conocimiento previo deben proceder de anotaciones explícitas; el módulo no los infiere del texto.",
      "Repetir información que el destinatario conoce puede ser énfasis, recordatorio, ironía, conflicto o estrategia deliberada; no demuestra exposición innecesaria.",
      "Una secuencia de exposición puede ser necesaria para orientar al lector; el umbral solo localiza concentración estructural.",
      "Un cambio de tema solo se señala si la fuente lo clasifica expresamente como no marcado; no se interpreta semánticamente la transición.",
      "Una secuencia etiquetada como repetición no demuestra que la conversación no avance; depende de la calidad de la anotación de origen.",
      "El lote puede abarcar solo una escena o fragmento. Ausencias y cambios no observados no prueban defectos en la obra completa.",
      "No determina naturalidad, intención, pertinencia, emoción ni calidad literaria y nunca modifica el manuscrito."
    ])
  });
}
