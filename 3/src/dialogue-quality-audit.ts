import type { DocumentSnapshot, TextEvidence } from "./contracts.js";

export const DIALOGUE_QUALITY_AUDIT_VERSION = "0.1.0" as const;
export const MAX_DIALOGUE_QUALITY_UTTERANCES = 10_000;
export const MAX_DIALOGUE_QUALITY_TEXT_UNITS = 2_000_000;
export const DEFAULT_DIALOGUE_MONOLOGUE_WORDS = 80;
export const MIN_VOICE_PROFILE_WORDS = 40;

export type DialogueQualityKind = "question" | "answer" | "statement" | "other";

export interface DialogueQualityUtteranceInput {
  readonly utteranceId: string;
  readonly speakerId: string;
  readonly sceneId: string;
  readonly turnOrder: number;
  readonly status: "supported" | "ambiguous";
  readonly kind: DialogueQualityKind;
  /** Enlace explícito a la pregunta a la que responde. */
  readonly replyToUtteranceId?: string;
  readonly evidence: TextEvidence;
}

export interface DialogueQualityAuditInput {
  readonly requestId: string;
  readonly snapshot: DocumentSnapshot;
  readonly utterances: readonly DialogueQualityUtteranceInput[];
  readonly monologueWordThreshold?: number;
  readonly voiceSimilarityThreshold?: number;
}

export interface DialogueQualitySignal {
  readonly reason:
    | "repeated-identical-utterance"
    | "long-monologue"
    | "question-without-linked-answer-in-scene"
    | "possible-voice-similarity";
  readonly utteranceIds: readonly string[];
  readonly speakerIds: readonly string[];
  readonly sceneId: string;
  readonly metric?: number;
  readonly evidence: readonly TextEvidence[];
}

export interface DialogueQualityAuditReport {
  readonly indexedUtterances: number;
  readonly indexedSpeakers: number;
  readonly indexedScenes: number;
  readonly excludedAmbiguousUtterances: number;
  readonly speakerProfiles: readonly {
    readonly speakerId: string;
    readonly wordCount: number;
    readonly distinctContentWords: number;
  }[];
  readonly signals: readonly DialogueQualitySignal[];
  readonly limitations: readonly string[];
}

const KINDS: readonly DialogueQualityKind[] = ["question", "answer", "statement", "other"];
const WORD_PATTERN = /[\p{L}\p{M}\p{N}]+(?:['’][\p{L}\p{M}]+)*/gu;

function requireId(value: unknown, label: string): asserts value is string {
  if (typeof value !== "string" || !value.trim() || value.length > 256) {
    throw new TypeError(label + " debe ser un identificador no vacío de hasta 256 caracteres.");
  }
}
function tokenize(text: string): string[] {
  return (text.toLocaleLowerCase().match(WORD_PATTERN) ?? []);
}
function evidenceCopy(value: TextEvidence): TextEvidence {
  return Object.freeze({ ...value });
}
function signal(
  reason: DialogueQualitySignal["reason"],
  utterances: readonly DialogueQualityUtteranceInput[],
  metric?: number
): DialogueQualitySignal {
  return Object.freeze({
    reason,
    utteranceIds: Object.freeze(utterances.map(item => item.utteranceId)),
    speakerIds: Object.freeze([...new Set(utterances.map(item => item.speakerId))].sort()),
    sceneId: utterances[0]?.sceneId ?? "",
    ...(metric === undefined ? {} : { metric }),
    evidence: Object.freeze(utterances.map(item => evidenceCopy(item.evidence)))
  });
}

/**
 * Mide señales estructurales y léxicas de diálogo ya segmentado.
 * No juzga calidad literaria ni atribuye intención a los personajes.
 */
export function auditDialogueQuality(input: DialogueQualityAuditInput): DialogueQualityAuditReport {
  if (!input || typeof input !== "object") throw new TypeError("input es obligatorio.");
  requireId(input.requestId, "requestId");
  const snapshot = input.snapshot;
  if (!snapshot || typeof snapshot !== "object") throw new TypeError("snapshot es obligatorio.");
  requireId(snapshot.projectId, "snapshot.projectId");
  requireId(snapshot.documentId, "snapshot.documentId");
  if (!Number.isSafeInteger(snapshot.revision) || snapshot.revision < 0 ||
      typeof snapshot.text !== "string") throw new TypeError("snapshot inválido.");
  if (snapshot.text.length > MAX_DIALOGUE_QUALITY_TEXT_UNITS) {
    throw new RangeError("El texto supera el límite de 2.000.000 unidades UTF-16.");
  }
  if (!Array.isArray(input.utterances) || input.utterances.length > MAX_DIALOGUE_QUALITY_UTTERANCES) {
    throw new RangeError("utterances debe contener hasta 10.000 intervenciones.");
  }
  const monologueThreshold = input.monologueWordThreshold ?? DEFAULT_DIALOGUE_MONOLOGUE_WORDS;
  const voiceThreshold = input.voiceSimilarityThreshold ?? 0.8;
  if (!Number.isSafeInteger(monologueThreshold) || monologueThreshold < 1 || monologueThreshold > 10_000) {
    throw new RangeError("monologueWordThreshold debe ser un entero entre 1 y 10.000.");
  }
  if (typeof voiceThreshold !== "number" || !Number.isFinite(voiceThreshold) ||
      voiceThreshold <= 0 || voiceThreshold > 1) {
    throw new RangeError("voiceSimilarityThreshold debe estar entre 0 y 1.");
  }

  const indexed = new Map<string, DialogueQualityUtteranceInput>();
  const ranges = new Set<string>();
  let excludedAmbiguousUtterances = 0;
  for (let index = 0; index < input.utterances.length; index += 1) {
    const item = input.utterances[index];
    if (!item || typeof item !== "object") throw new TypeError("utterances[" + index + "] debe ser un objeto.");
    requireId(item.utteranceId, "utteranceId");
    requireId(item.speakerId, "speakerId");
    requireId(item.sceneId, "sceneId");
    if (!Number.isSafeInteger(item.turnOrder)) throw new TypeError("turnOrder debe ser un entero seguro.");
    if (item.status !== "supported" && item.status !== "ambiguous") throw new TypeError("status no admitido.");
    if (!KINDS.includes(item.kind)) throw new TypeError("kind no admitido.");
    if (item.replyToUtteranceId !== undefined) requireId(item.replyToUtteranceId, "replyToUtteranceId");
    const ev = item.evidence;
    if (!ev || typeof ev !== "object" || ev.projectId !== snapshot.projectId ||
        ev.documentId !== snapshot.documentId || ev.revision !== snapshot.revision ||
        !Number.isSafeInteger(ev.start) || !Number.isSafeInteger(ev.end) ||
        ev.start < 0 || ev.end <= ev.start || ev.end > snapshot.text.length ||
        ev.excerpt !== snapshot.text.slice(ev.start, ev.end)) {
      throw new RangeError("La evidencia de utterances[" + index + "] no coincide con el snapshot.");
    }
    if (item.status === "ambiguous") {
      excludedAmbiguousUtterances += 1;
      continue;
    }
    if (indexed.has(item.utteranceId)) throw new RangeError("utteranceId duplicado.");
    const rangeKey = JSON.stringify([item.speakerId, item.sceneId, ev.start, ev.end]);
    if (ranges.has(rangeKey)) throw new RangeError("Evidencia duplicada para el mismo hablante y escena.");
    ranges.add(rangeKey);
    indexed.set(item.utteranceId, item);
  }

  const scenes = new Map<string, DialogueQualityUtteranceInput[]>();
  const speakerWords = new Map<string, string[]>();
  for (const item of indexed.values()) {
    const scene = scenes.get(item.sceneId) ?? [];
    scene.push(item);
    scenes.set(item.sceneId, scene);
    const words = speakerWords.get(item.speakerId) ?? [];
    words.push(...tokenize(item.evidence.excerpt));
    speakerWords.set(item.speakerId, words);
  }
  for (const scene of scenes.values()) {
    scene.sort((a, b) => a.turnOrder - b.turnOrder || a.evidence.start - b.evidence.start);
  }

  const signals: DialogueQualitySignal[] = [];
  for (const [sceneId, scene] of scenes) {
    const normalized = new Map<string, DialogueQualityUtteranceInput[]>();
    for (const item of scene) {
      const key = tokenize(item.evidence.excerpt).join(" ");
      if (key.length < 2) continue;
      const matches = normalized.get(key) ?? [];
      matches.push(item);
      normalized.set(key, matches);
      if (tokenize(item.evidence.excerpt).length >= monologueThreshold) {
        signals.push(signal("long-monologue", [item], tokenize(item.evidence.excerpt).length));
      }
    }
    for (const matches of normalized.values()) {
      if (matches.length > 1) signals.push(signal("repeated-identical-utterance", matches));
    }
    for (const item of scene) {
      if (item.kind !== "question") continue;
      const hasLinkedAnswer = [...indexed.values()].some(candidate =>
        candidate.kind === "answer" && candidate.replyToUtteranceId === item.utteranceId &&
        candidate.sceneId === sceneId && candidate.turnOrder > item.turnOrder
      );
      if (!hasLinkedAnswer) signals.push(signal("question-without-linked-answer-in-scene", [item]));
    }
  }

  const speakerIds = [...speakerWords.keys()].sort();
  const profiles = speakerIds.map(speakerId => {
    const words = speakerWords.get(speakerId) ?? [];
    return Object.freeze({
      speakerId,
      wordCount: words.length,
      distinctContentWords: new Set(words.filter(word => word.length > 2)).size
    });
  });
  for (let left = 0; left < speakerIds.length; left += 1) {
    for (let right = left + 1; right < speakerIds.length; right += 1) {
      const aId = speakerIds[left] ?? "";
      const bId = speakerIds[right] ?? "";
      const aWords = speakerWords.get(aId) ?? [];
      const bWords = speakerWords.get(bId) ?? [];
      if (aWords.length < MIN_VOICE_PROFILE_WORDS || bWords.length < MIN_VOICE_PROFILE_WORDS) continue;
      const aSet = new Set(aWords.filter(word => word.length > 2));
      const bSet = new Set(bWords.filter(word => word.length > 2));
      if (aSet.size < 8 || bSet.size < 8) continue;
      const union = new Set([...aSet, ...bSet]);
      const intersection = [...aSet].filter(word => bSet.has(word)).length;
      const similarity = union.size ? intersection / union.size : 0;
      if (similarity >= voiceThreshold) {
        signals.push(Object.freeze({
          reason: "possible-voice-similarity",
          utteranceIds: Object.freeze([]),
          speakerIds: Object.freeze([aId, bId]),
          sceneId: "*",
          metric: Number(similarity.toFixed(4)),
          evidence: Object.freeze([])
        }));
      }
    }
  }

  signals.sort((a, b) => a.reason.localeCompare(b.reason) ||
    a.sceneId.localeCompare(b.sceneId) ||
    (a.utteranceIds[0] ?? "").localeCompare(b.utteranceIds[0] ?? ""));
  return Object.freeze({
    indexedUtterances: indexed.size,
    indexedSpeakers: speakerIds.length,
    indexedScenes: scenes.size,
    excludedAmbiguousUtterances,
    speakerProfiles: Object.freeze(profiles),
    signals: Object.freeze(signals),
    limitations: Object.freeze([
      "La segmentación de turnos, hablantes, escenas, tipo de intervención y enlaces de respuesta debe proceder de una fuente fiable.",
      "Una pregunta sin respuesta enlazada solo está sin respuesta en este conjunto de intervenciones; puede responderse en otro pasaje o quedar abierta deliberadamente.",
      "La repetición exacta no equivale a redundancia: puede ser énfasis, estribillo, ritual, cita o recurso estilístico.",
      "Un monólogo largo no es por sí mismo un defecto; el umbral es configurable y solo genera una señal de revisión.",
      "La similitud de voz compara conjuntos léxicos globales, no sintaxis, pragmática, idiolecto, contexto ni personalidad. La muestra y el solapamiento pueden reflejar tema compartido.",
      "No se deduce intención, naturalidad, emoción, pertinencia semántica ni calidad literaria; no se modifica el manuscrito."
    ])
  });
}
