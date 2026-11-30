import type { DocumentSnapshot, TextEvidence } from "./contracts.js";

export const NARRATIVE_SUBPLOT_AUDIT_VERSION = "0.1.0" as const;
export const MAX_SUBPLOT_EVENTS = 10_000;
export const MAX_SUBPLOT_TEXT_UNITS = 2_000_000;

export type NarrativeThreadKind =
  | "subplot" | "mystery" | "goal" | "conflict" | "relationship" | "other" | "unknown";
export type NarrativeThreadEventKind =
  | "introduced" | "advanced" | "obstructed" | "paused" | "resumed"
  | "resolved" | "intentionally-open" | "abandoned" | "unknown";
export type NarrativeThreadCoverage = "complete-document" | "partial";

export interface NarrativeThreadEventInput {
  readonly eventId: string;
  /** Identidad estable de la línea narrativa, suministrada por la fuente. */
  readonly threadId: string;
  readonly timelineId: string;
  readonly threadKind: NarrativeThreadKind;
  readonly eventKind: NarrativeThreadEventKind;
  readonly status: "supported" | "ambiguous";
  /** Orden cronológico interno suministrado por la fuente, no inferido del offset. */
  readonly chronologyOrder: number;
  readonly evidence: TextEvidence;
}

export interface NarrativeSubplotAuditInput {
  readonly requestId: string;
  readonly snapshot: DocumentSnapshot;
  readonly coverage: NarrativeThreadCoverage;
  readonly events: readonly NarrativeThreadEventInput[];
}

export interface NarrativeThreadSignal {
  readonly reason:
    | "thread-paused-at-document-end"
    | "thread-explicitly-abandoned"
    | "thread-resumed-after-resolution"
    | "thread-reopened-after-abandonment";
  readonly threadId: string;
  readonly timelineId: string;
  readonly threadKind: NarrativeThreadKind;
  readonly eventIds: readonly string[];
  readonly evidence: readonly TextEvidence[];
}

export interface NarrativeThreadSummary {
  readonly threadId: string;
  readonly timelineId: string;
  readonly threadKind: NarrativeThreadKind;
  readonly eventCount: number;
  readonly firstEvent: NarrativeThreadEventKind;
  readonly lastEvent: NarrativeThreadEventKind;
  readonly hasResolution: boolean;
  readonly hasPause: boolean;
  readonly hasResumption: boolean;
  readonly hasExplicitAbandonment: boolean;
}

export interface NarrativeSubplotAuditReport {
  readonly indexedEvents: number;
  readonly indexedThreads: number;
  readonly excludedAmbiguousEvents: number;
  readonly summaries: readonly NarrativeThreadSummary[];
  readonly signals: readonly NarrativeThreadSignal[];
  readonly limitations: readonly string[];
}

const THREAD_KINDS: readonly NarrativeThreadKind[] = [
  "subplot", "mystery", "goal", "conflict", "relationship", "other", "unknown"
];
const EVENT_KINDS: readonly NarrativeThreadEventKind[] = [
  "introduced", "advanced", "obstructed", "paused", "resumed",
  "resolved", "intentionally-open", "abandoned", "unknown"
];

function requireId(value: unknown, label: string): asserts value is string {
  if (typeof value !== "string" || !value.trim() || value.length > 256) {
    throw new TypeError(label + " debe ser un identificador no vacío de hasta 256 caracteres.");
  }
}
function validateEvidence(evidence: TextEvidence, snapshot: DocumentSnapshot): void {
  if (!evidence || typeof evidence !== "object" ||
      evidence.projectId !== snapshot.projectId ||
      evidence.documentId !== snapshot.documentId ||
      evidence.revision !== snapshot.revision ||
      !Number.isSafeInteger(evidence.start) || !Number.isSafeInteger(evidence.end) ||
      evidence.start < 0 || evidence.end <= evidence.start ||
      evidence.end > snapshot.text.length ||
      evidence.excerpt !== snapshot.text.slice(evidence.start, evidence.end)) {
    throw new RangeError("La evidencia no coincide exactamente con el snapshot.");
  }
}
function freezeEvidence(evidence: TextEvidence): TextEvidence {
  return Object.freeze({ ...evidence });
}
function makeSignal(
  reason: NarrativeThreadSignal["reason"],
  threadId: string,
  timelineId: string,
  threadKind: NarrativeThreadKind,
  events: readonly NarrativeThreadEventInput[]
): NarrativeThreadSignal {
  return Object.freeze({
    reason, threadId, timelineId, threadKind,
    eventIds: Object.freeze(events.map(event => event.eventId)),
    evidence: Object.freeze(events.map(event => freezeEvidence(event.evidence)))
  });
}

/**
 * Audita la trayectoria de subtramas y líneas narrativas ya identificadas.
 * No descubre hilos ni interpreta semánticamente el manuscrito.
 */
export function auditNarrativeSubplots(
  input: NarrativeSubplotAuditInput
): NarrativeSubplotAuditReport {
  if (!input || typeof input !== "object") throw new TypeError("input es obligatorio.");
  requireId(input.requestId, "requestId");
  const snapshot = input.snapshot;
  if (!snapshot || typeof snapshot !== "object") throw new TypeError("snapshot es obligatorio.");
  requireId(snapshot.projectId, "snapshot.projectId");
  requireId(snapshot.documentId, "snapshot.documentId");
  if (!Number.isSafeInteger(snapshot.revision) || snapshot.revision < 0 ||
      typeof snapshot.text !== "string") throw new TypeError("snapshot inválido.");
  if (snapshot.text.length > MAX_SUBPLOT_TEXT_UNITS) {
    throw new RangeError("El texto supera el límite de 2.000.000 unidades UTF-16.");
  }
  if (input.coverage !== "complete-document" && input.coverage !== "partial") {
    throw new TypeError("coverage debe ser complete-document o partial.");
  }
  if (!Array.isArray(input.events) || input.events.length > MAX_SUBPLOT_EVENTS) {
    throw new RangeError("events debe contener hasta 10.000 elementos.");
  }

  const eventIds = new Set<string>();
  const evidenceRanges = new Set<string>();
  const groups = new Map<string, NarrativeThreadEventInput[]>();
  let excludedAmbiguousEvents = 0;
  for (let index = 0; index < input.events.length; index += 1) {
    const event = input.events[index];
    if (!event || typeof event !== "object") {
      throw new TypeError("events[" + index + "] debe ser un objeto.");
    }
    requireId(event.eventId, "eventId");
    requireId(event.threadId, "threadId");
    requireId(event.timelineId, "timelineId");
    if (!THREAD_KINDS.includes(event.threadKind)) throw new TypeError("threadKind no admitido.");
    if (!EVENT_KINDS.includes(event.eventKind)) throw new TypeError("eventKind no admitido.");
    if (event.status !== "supported" && event.status !== "ambiguous") {
      throw new TypeError("status no admitido.");
    }
    if (!Number.isSafeInteger(event.chronologyOrder) || event.chronologyOrder < 0) {
      throw new RangeError("chronologyOrder debe ser un entero seguro no negativo.");
    }
    validateEvidence(event.evidence, snapshot);
    if (event.status === "ambiguous") {
      excludedAmbiguousEvents += 1;
      continue;
    }
    if (eventIds.has(event.eventId)) throw new RangeError("eventId duplicado.");
    eventIds.add(event.eventId);
    const rangeKey = JSON.stringify([event.evidence.start, event.evidence.end]);
    if (evidenceRanges.has(rangeKey)) throw new RangeError("Evidencia duplicada.");
    evidenceRanges.add(rangeKey);
    const key = JSON.stringify([event.threadId, event.timelineId]);
    const group = groups.get(key) ?? [];
    if (group.some(existing => existing.threadKind !== event.threadKind)) {
      throw new RangeError("Una línea narrativa no puede cambiar threadKind dentro de la misma cronología.");
    }
    if (group.some(existing => existing.chronologyOrder === event.chronologyOrder)) {
      throw new RangeError("chronologyOrder duplicado dentro de una línea y cronología.");
    }
    group.push(event);
    groups.set(key, group);
  }

  const summaries: NarrativeThreadSummary[] = [];
  const signals: NarrativeThreadSignal[] = [];
  for (const events of groups.values()) {
    events.sort((a, b) => a.chronologyOrder - b.chronologyOrder ||
      a.evidence.start - b.evidence.start || a.eventId.localeCompare(b.eventId));
    const first = events[0];
    const last = events[events.length - 1];
    if (!first || !last) continue;
    const hasResolution = events.some(event => event.eventKind === "resolved");
    const hasPause = events.some(event => event.eventKind === "paused");
    const hasResumption = events.some(event => event.eventKind === "resumed");
    const hasExplicitAbandonment = events.some(event => event.eventKind === "abandoned");
    summaries.push(Object.freeze({
      threadId: first.threadId,
      timelineId: first.timelineId,
      threadKind: first.threadKind,
      eventCount: events.length,
      firstEvent: first.eventKind,
      lastEvent: last.eventKind,
      hasResolution, hasPause, hasResumption, hasExplicitAbandonment
    }));

    if (input.coverage === "complete-document" && last.eventKind === "paused") {
      signals.push(makeSignal("thread-paused-at-document-end",
        first.threadId, first.timelineId, first.threadKind, [last]));
    }
    const abandonment = events.find(event => event.eventKind === "abandoned");
    if (abandonment) {
      signals.push(makeSignal("thread-explicitly-abandoned",
        first.threadId, first.timelineId, first.threadKind, [abandonment]));
      const later = events.find(event => event.chronologyOrder > abandonment.chronologyOrder &&
        (event.eventKind === "resumed" || event.eventKind === "advanced" ||
         event.eventKind === "obstructed" || event.eventKind === "resolved"));
      if (later) {
        signals.push(makeSignal("thread-reopened-after-abandonment",
          first.threadId, first.timelineId, first.threadKind, [abandonment, later]));
      }
    }
    const resolution = events.find(event => event.eventKind === "resolved");
    if (resolution) {
      const later = events.find(event => event.chronologyOrder > resolution.chronologyOrder &&
        event.eventKind !== "unknown" && event.eventKind !== "intentionally-open");
      if (later && (later.eventKind === "resumed" || later.eventKind === "advanced" ||
          later.eventKind === "obstructed")) {
        signals.push(makeSignal("thread-resumed-after-resolution",
          first.threadId, first.timelineId, first.threadKind, [resolution, later]));
      }
    }
  }

  summaries.sort((a, b) => a.threadId.localeCompare(b.threadId) ||
    a.timelineId.localeCompare(b.timelineId));
  signals.sort((a, b) => a.reason.localeCompare(b.reason) ||
    a.threadId.localeCompare(b.threadId) || a.timelineId.localeCompare(b.timelineId));
  return Object.freeze({
    indexedEvents: eventIds.size,
    indexedThreads: groups.size,
    excludedAmbiguousEvents,
    summaries: Object.freeze(summaries),
    signals: Object.freeze(signals),
    limitations: Object.freeze([
      "La identificación y clasificación de subtramas, misterios, objetivos y conflictos procede de la fuente narrativa; este módulo no descubre hilos semánticamente.",
      "chronologyOrder es una anotación de la fuente y no se deduce del orden de aparición ni de fechas.",
      "thread-paused-at-document-end solo se informa con cobertura declarada complete-document; una pausa no equivale a abandono.",
      "thread-explicitly-abandoned reproduce una clasificación explícita de la fuente, no una conclusión autónoma sobre intención autoral.",
      "La reanudación después de una resolución o abandono se señala para revisión; puede ser una secuela, una reinterpretación o un nuevo ciclo legítimo.",
      "La ausencia de eventos en una entrada parcial no demuestra que una subtrama haya desaparecido.",
      "intentionally-open y unknown se conservan sin convertirlos en defectos.",
      "El módulo no infiere causalidad, relevancia artística, cierre satisfactorio ni modifica el manuscrito."
    ])
  });
}
