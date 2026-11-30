import type { DocumentSnapshot, TextEvidence } from "./contracts.js";

export const NARRATIVE_PREPARATION_AUDIT_VERSION = "0.2.0" as const;
export const MAX_PREPARATION_BEATS = 10_000;
export const MAX_PREPARATION_TEXT_UNITS = 2_000_000;

export type PreparationBeatKind = "setup" | "payoff";
export type PreparationBeatStatus = "supported" | "ambiguous";
export type PayoffPreparationAssessment =
  | "prepared" | "unprepared" | "intentional-surprise" | "unknown";
export type SetupResolutionState =
  | "awaiting-payoff" | "resolved" | "ongoing" | "intentionally-open" | "unknown";
export type PayoffResolutionQuality = "complete" | "partial" | "reframes-setup" | "unknown";

export interface NarrativePreparationBeatInput {
  readonly beatId: string;
  /** Identidad estable de la promesa, misterio, conflicto, objeto o línea narrativa. */
  readonly threadId: string;
  readonly beatKind: PreparationBeatKind;
  readonly status: PreparationBeatStatus;
  readonly evidence: TextEvidence;
  /** Obligatorio en setup: clasificación explícita del estado de resolución esperado. */
  readonly setupResolutionState?: SetupResolutionState;
  /** Obligatorio en payoff: evaluación explícita de su preparación. */
  readonly preparationAssessment?: PayoffPreparationAssessment;
  /** Obligatorio en payoff cuando la fuente identifica un setup concreto. */
  readonly linkedSetupId?: string;
  /** Opcional en payoff: clasificación explícita de la resolución. */
  readonly resolutionQuality?: PayoffResolutionQuality;
}

export interface NarrativePreparationAuditInput {
  readonly requestId: string;
  readonly snapshot: DocumentSnapshot;
  readonly beats: readonly NarrativePreparationBeatInput[];
}

export interface NarrativePreparationSignal {
  readonly reason:
    | "payoff-marked-without-preparation"
    | "payoff-precedes-linked-setup"
    | "setup-awaiting-payoff"
    | "payoff-only-partially-resolves-setup"
    | "payoff-linked-setup-outside-thread";
  readonly threadId: string;
  readonly beatIds: readonly string[];
  readonly evidence: readonly TextEvidence[];
}

export interface NarrativePreparationAuditReport {
  readonly indexedBeats: number;
  readonly indexedThreads: number;
  readonly setupCount: number;
  readonly payoffCount: number;
  readonly excludedAmbiguousBeats: number;
  readonly preparedPayoffCount: number;
  readonly intentionalSurpriseCount: number;
  readonly unknownPreparationCount: number;
  readonly resolvedSetupCount: number;
  readonly ongoingSetupCount: number;
  readonly intentionallyOpenSetupCount: number;
  readonly unknownSetupCount: number;
  readonly signals: readonly NarrativePreparationSignal[];
  readonly limitations: readonly string[];
}

const BEAT_KINDS: readonly PreparationBeatKind[] = ["setup", "payoff"];
const PREPARATION_ASSESSMENTS: readonly PayoffPreparationAssessment[] = [
  "prepared", "unprepared", "intentional-surprise", "unknown"
];
const SETUP_STATES: readonly SetupResolutionState[] = [
  "awaiting-payoff", "resolved", "ongoing", "intentionally-open", "unknown"
];
const RESOLUTION_QUALITIES: readonly PayoffResolutionQuality[] = [
  "complete", "partial", "reframes-setup", "unknown"
];

function requireId(value: unknown, label: string): asserts value is string {
  if (typeof value !== "string" || !value.trim() || value.length > 256) {
    throw new TypeError(label + " debe ser un identificador no vacío de hasta 256 caracteres.");
  }
}
function validateEvidence(evidence: TextEvidence, snapshot: DocumentSnapshot, label: string): void {
  if (!evidence || typeof evidence !== "object" ||
      evidence.projectId !== snapshot.projectId ||
      evidence.documentId !== snapshot.documentId ||
      evidence.revision !== snapshot.revision ||
      !Number.isSafeInteger(evidence.start) || !Number.isSafeInteger(evidence.end) ||
      evidence.start < 0 || evidence.end <= evidence.start ||
      evidence.end > snapshot.text.length ||
      evidence.excerpt !== snapshot.text.slice(evidence.start, evidence.end)) {
    throw new RangeError(label + " no coincide exactamente con el snapshot.");
  }
}
function freezeEvidence(evidence: TextEvidence): TextEvidence {
  return Object.freeze({ ...evidence });
}
function signal(
  reason: NarrativePreparationSignal["reason"],
  threadId: string,
  beats: readonly NarrativePreparationBeatInput[]
): NarrativePreparationSignal {
  return Object.freeze({
    reason,
    threadId,
    beatIds: Object.freeze(beats.map(beat => beat.beatId)),
    evidence: Object.freeze(beats.map(beat => freezeEvidence(beat.evidence)))
  });
}

/**
 * Audita preparación y resolución usando anotaciones narrativas explícitas.
 * No infiere setups, sorpresas, promesas ni cierres a partir del texto.
 */
export function auditNarrativePreparation(
  input: NarrativePreparationAuditInput
): NarrativePreparationAuditReport {
  if (!input || typeof input !== "object") throw new TypeError("input es obligatorio.");
  requireId(input.requestId, "requestId");
  const snapshot = input.snapshot;
  if (!snapshot || typeof snapshot !== "object") throw new TypeError("snapshot es obligatorio.");
  requireId(snapshot.projectId, "snapshot.projectId");
  requireId(snapshot.documentId, "snapshot.documentId");
  if (!Number.isSafeInteger(snapshot.revision) || snapshot.revision < 0 ||
      typeof snapshot.text !== "string") throw new TypeError("snapshot inválido.");
  if (snapshot.text.length > MAX_PREPARATION_TEXT_UNITS) {
    throw new RangeError("El texto supera el límite de 2.000.000 unidades UTF-16.");
  }
  if (!Array.isArray(input.beats) || input.beats.length > MAX_PREPARATION_BEATS) {
    throw new RangeError("beats debe contener hasta 10.000 elementos.");
  }

  const beatIds = new Set<string>();
  const evidenceRanges = new Set<string>();
  const beatsByThread = new Map<string, NarrativePreparationBeatInput[]>();
  let excludedAmbiguousBeats = 0;
  for (let index = 0; index < input.beats.length; index += 1) {
    const beat = input.beats[index];
    if (!beat || typeof beat !== "object") throw new TypeError("beats[" + index + "] debe ser un objeto.");
    requireId(beat.beatId, "beatId");
    requireId(beat.threadId, "threadId");
    if (!BEAT_KINDS.includes(beat.beatKind)) throw new TypeError("beatKind no admitido.");
    if (beat.status !== "supported" && beat.status !== "ambiguous") {
      throw new TypeError("status no admitido.");
    }
    validateEvidence(beat.evidence, snapshot, "evidence");
    if (beat.beatKind === "setup") {
      if (!beat.setupResolutionState || !SETUP_STATES.includes(beat.setupResolutionState)) {
        throw new TypeError("setup requiere setupResolutionState válido.");
      }
      if (beat.preparationAssessment !== undefined || beat.linkedSetupId !== undefined ||
          beat.resolutionQuality !== undefined) {
        throw new TypeError("Un setup no puede incluir campos exclusivos de payoff.");
      }
    } else {
      if (!beat.preparationAssessment ||
          !PREPARATION_ASSESSMENTS.includes(beat.preparationAssessment)) {
        throw new TypeError("payoff requiere preparationAssessment válido.");
      }
      if (beat.setupResolutionState !== undefined) {
        throw new TypeError("Un payoff no puede incluir setupResolutionState.");
      }
      if (beat.linkedSetupId !== undefined) requireId(beat.linkedSetupId, "linkedSetupId");
      if (beat.resolutionQuality !== undefined &&
          !RESOLUTION_QUALITIES.includes(beat.resolutionQuality)) {
        throw new TypeError("resolutionQuality no admitido.");
      }
    }
    if (beat.status === "ambiguous") {
      excludedAmbiguousBeats += 1;
      continue;
    }
    if (beatIds.has(beat.beatId)) throw new RangeError("beatId duplicado.");
    beatIds.add(beat.beatId);
    const rangeKey = JSON.stringify([beat.evidence.start, beat.evidence.end]);
    if (evidenceRanges.has(rangeKey)) throw new RangeError("Evidencia duplicada.");
    evidenceRanges.add(rangeKey);
    const group = beatsByThread.get(beat.threadId) ?? [];
    group.push(beat);
    beatsByThread.set(beat.threadId, group);
  }

  const signals: NarrativePreparationSignal[] = [];
  const setupsById = new Map<string, NarrativePreparationBeatInput>();
  for (const threadBeats of beatsByThread.values()) {
    for (const beat of threadBeats) {
      if (beat.beatKind === "setup") setupsById.set(beat.beatId, beat);
    }
  }
  let setupCount = 0;
  let payoffCount = 0;
  let preparedPayoffCount = 0;
  let intentionalSurpriseCount = 0;
  let unknownPreparationCount = 0;
  let resolvedSetupCount = 0;
  let ongoingSetupCount = 0;
  let intentionallyOpenSetupCount = 0;
  let unknownSetupCount = 0;

  for (const [threadId, threadBeats] of beatsByThread) {
    threadBeats.sort((a, b) => a.evidence.start - b.evidence.start || a.beatId.localeCompare(b.beatId));
    const setups = threadBeats.filter(beat => beat.beatKind === "setup");
    const payoffs = threadBeats.filter(beat => beat.beatKind === "payoff");
    setupCount += setups.length;
    payoffCount += payoffs.length;

    for (const setup of setups) {
      switch (setup.setupResolutionState) {
        case "resolved": resolvedSetupCount += 1; break;
        case "ongoing": ongoingSetupCount += 1; break;
        case "intentionally-open": intentionallyOpenSetupCount += 1; break;
        case "unknown": unknownSetupCount += 1; break;
        case "awaiting-payoff": {
          const linkedPayoffs = payoffs.filter(payoff => payoff.linkedSetupId === setup.beatId);
          if (linkedPayoffs.length === 0) signals.push(signal("setup-awaiting-payoff", threadId, [setup]));
          break;
        }
      }
    }
    for (const payoff of payoffs) {
      switch (payoff.preparationAssessment) {
        case "prepared": preparedPayoffCount += 1; break;
        case "intentional-surprise": intentionalSurpriseCount += 1; break;
        case "unknown": unknownPreparationCount += 1; break;
        case "unprepared":
          signals.push(signal("payoff-marked-without-preparation", threadId, [payoff]));
          break;
      }
      if (payoff.linkedSetupId) {
        const setup = setupsById.get(payoff.linkedSetupId);
        if (setup && setup.threadId !== threadId) {
          signals.push(signal("payoff-linked-setup-outside-thread", threadId, [setup, payoff]));
        } else if (setup && setup.evidence.start > payoff.evidence.start) {
          signals.push(signal("payoff-precedes-linked-setup", threadId, [payoff, setup]));
        }
      }
      if (payoff.resolutionQuality === "partial" && payoff.linkedSetupId) {
        const setup = setupsById.get(payoff.linkedSetupId);
        if (setup && setup.threadId === threadId) signals.push(signal("payoff-only-partially-resolves-setup", threadId, [setup, payoff]));
      }
    }
  }

  signals.sort((a, b) => a.reason.localeCompare(b.reason) ||
    a.threadId.localeCompare(b.threadId) || (a.beatIds[0] ?? "").localeCompare(b.beatIds[0] ?? ""));
  return Object.freeze({
    indexedBeats: beatIds.size,
    indexedThreads: beatsByThread.size,
    setupCount,
    payoffCount,
    excludedAmbiguousBeats,
    preparedPayoffCount,
    intentionalSurpriseCount,
    unknownPreparationCount,
    resolvedSetupCount,
    ongoingSetupCount,
    intentionallyOpenSetupCount,
    unknownSetupCount,
    signals: Object.freeze(signals),
    limitations: Object.freeze([
      "La identificación de setups, payoffs, hilos y vínculos es proporcionada por la fuente narrativa; este módulo no los descubre semánticamente.",
      "unprepared solo refleja una clasificación explícita de la fuente y no demuestra que no existan indicios sutiles, simbólicos o distribuidos.",
      "intentional-surprise se informa sin advertencia de falta de preparación; la sorpresa puede ser un recurso legítimo.",
      "awaiting-payoff solo genera señal cuando la fuente lo declara y no aparece un payoff enlazado en la entrada recibida; el alcance parcial puede omitirlo.",
      "La aparición posterior del setup se señala como orden textual no habitual, no como error: puede existir narración no lineal o flashback.",
      "partial expresa la valoración explícita de la fuente y no determina que el cierre sea insatisfactorio.",
      "La ausencia de una resolución marcada no prueba que una promesa esté abandonada; ongoing, intentionally-open y unknown se conservan por separado.",
      "El módulo no infiere causalidad, mérito artístico, intención autoral ni calidad de la sorpresa y no modifica el manuscrito."
    ])
  });
}
