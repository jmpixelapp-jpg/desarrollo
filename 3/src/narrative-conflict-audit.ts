import type { DocumentSnapshot, TextEvidence } from "./contracts.js";

export const NARRATIVE_CONFLICT_AUDIT_VERSION = "0.1.0" as const;
export const MAX_CONFLICT_EVENTS = 10_000;
export const MAX_CONFLICT_TEXT_UNITS = 2_000_000;
export const DEFAULT_CONFLICT_STALL_THRESHOLD = 3;

export type NarrativeConflictRole = "central" | "secondary" | "other" | "unknown";
export type NarrativeConflictEventKind =
  | "introduced" | "developed" | "obstructed" | "escalated" | "setback"
  | "turning-point" | "confronted" | "transformed" | "resolved"
  | "intentionally-open" | "paused" | "resumed" | "abandoned" | "unknown";
export type NarrativeConflictDevelopmentEffect =
  | "advances" | "complicates" | "escalates" | "reframes" | "stalls" | "resolves" | "unknown";
export type NarrativeConflictExpectation = "expected-development" | "optional-development" | "unknown";
export type NarrativeConflictCoverage = "complete-document" | "partial";

export interface NarrativeConflictEventInput {
  readonly eventId: string;
  readonly conflictId: string;
  readonly timelineId: string;
  readonly conflictRole: NarrativeConflictRole;
  readonly eventKind: NarrativeConflictEventKind;
  readonly developmentEffect: NarrativeConflictDevelopmentEffect;
  readonly developmentExpectation: NarrativeConflictExpectation;
  readonly status: "supported" | "ambiguous";
  readonly chronologyOrder: number;
  /** Intensidad anotada por la fuente, escala 0..10; no es una medida universal. */
  readonly intensity: number;
  readonly participantIds: readonly string[];
  readonly evidence: TextEvidence;
}

export interface NarrativeConflictAuditInput {
  readonly requestId: string;
  readonly snapshot: DocumentSnapshot;
  readonly coverage: NarrativeConflictCoverage;
  readonly events: readonly NarrativeConflictEventInput[];
  readonly stallThreshold?: number;
}

export interface NarrativeConflictSignal {
  readonly reason:
    | "conflict-expected-development-not-observed"
    | "conflict-resolved-without-prior-development"
    | "conflict-explicitly-abandoned"
    | "conflict-resumed-after-resolution"
    | "conflict-stalled-across-events";
  readonly conflictId: string;
  readonly timelineId: string;
  readonly conflictRole: NarrativeConflictRole;
  readonly eventIds: readonly string[];
  readonly metric?: number;
  readonly evidence: readonly TextEvidence[];
}

export interface NarrativeConflictSummary {
  readonly conflictId: string;
  readonly timelineId: string;
  readonly conflictRole: NarrativeConflictRole;
  readonly eventCount: number;
  readonly participantIds: readonly string[];
  readonly firstEvent: NarrativeConflictEventKind;
  readonly lastEvent: NarrativeConflictEventKind;
  readonly developmentCount: number;
  readonly obstacleCount: number;
  readonly escalationCount: number;
  readonly turningPointCount: number;
  readonly resolutionCount: number;
  readonly pauseCount: number;
  readonly resumptionCount: number;
  readonly abandonmentCount: number;
  readonly averageIntensity: number;
  readonly maximumIntensity: number;
}

export interface NarrativeConflictAuditReport {
  readonly indexedEvents: number;
  readonly indexedConflicts: number;
  readonly excludedAmbiguousEvents: number;
  readonly summaries: readonly NarrativeConflictSummary[];
  readonly signals: readonly NarrativeConflictSignal[];
  readonly limitations: readonly string[];
}

const ROLES: readonly NarrativeConflictRole[] = ["central", "secondary", "other", "unknown"];
const EVENT_KINDS: readonly NarrativeConflictEventKind[] = [
  "introduced", "developed", "obstructed", "escalated", "setback", "turning-point",
  "confronted", "transformed", "resolved", "intentionally-open", "paused",
  "resumed", "abandoned", "unknown"
];
const EFFECTS: readonly NarrativeConflictDevelopmentEffect[] = [
  "advances", "complicates", "escalates", "reframes", "stalls", "resolves", "unknown"
];
const EXPECTATIONS: readonly NarrativeConflictExpectation[] = [
  "expected-development", "optional-development", "unknown"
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
function signal(
  reason: NarrativeConflictSignal["reason"],
  first: NarrativeConflictEventInput,
  events: readonly NarrativeConflictEventInput[],
  metric?: number
): NarrativeConflictSignal {
  return Object.freeze({
    reason, conflictId: first.conflictId, timelineId: first.timelineId,
    conflictRole: first.conflictRole,
    eventIds: Object.freeze(events.map(event => event.eventId)),
    ...(metric === undefined ? {} : { metric }),
    evidence: Object.freeze(events.map(event => freezeEvidence(event.evidence)))
  });
}

/**
 * Revisa trayectorias de conflictos ya identificados y anotados por la fuente.
 * No descubre conflictos ni decide por sí solo si una resolución es satisfactoria.
 */
export function auditNarrativeConflicts(
  input: NarrativeConflictAuditInput
): NarrativeConflictAuditReport {
  if (!input || typeof input !== "object") throw new TypeError("input es obligatorio.");
  requireId(input.requestId, "requestId");
  const snapshot = input.snapshot;
  if (!snapshot || typeof snapshot !== "object") throw new TypeError("snapshot es obligatorio.");
  requireId(snapshot.projectId, "snapshot.projectId");
  requireId(snapshot.documentId, "snapshot.documentId");
  if (!Number.isSafeInteger(snapshot.revision) || snapshot.revision < 0 ||
      typeof snapshot.text !== "string") throw new TypeError("snapshot inválido.");
  if (snapshot.text.length > MAX_CONFLICT_TEXT_UNITS) {
    throw new RangeError("El texto supera el límite de 2.000.000 unidades UTF-16.");
  }
  if (input.coverage !== "complete-document" && input.coverage !== "partial") {
    throw new TypeError("coverage debe ser complete-document o partial.");
  }
  const stallThreshold = input.stallThreshold ?? DEFAULT_CONFLICT_STALL_THRESHOLD;
  if (!Number.isSafeInteger(stallThreshold) || stallThreshold < 2 || stallThreshold > 100) {
    throw new RangeError("stallThreshold debe ser un entero entre 2 y 100.");
  }
  if (!Array.isArray(input.events) || input.events.length > MAX_CONFLICT_EVENTS) {
    throw new RangeError("events debe contener hasta 10.000 elementos.");
  }

  const eventIds = new Set<string>();
  const evidenceRanges = new Set<string>();
  const groups = new Map<string, NarrativeConflictEventInput[]>();
  let excludedAmbiguousEvents = 0;
  for (let index = 0; index < input.events.length; index += 1) {
    const event = input.events[index];
    if (!event || typeof event !== "object") {
      throw new TypeError("events[" + index + "] debe ser un objeto.");
    }
    requireId(event.eventId, "eventId");
    requireId(event.conflictId, "conflictId");
    requireId(event.timelineId, "timelineId");
    if (!ROLES.includes(event.conflictRole)) throw new TypeError("conflictRole no admitido.");
    if (!EVENT_KINDS.includes(event.eventKind)) throw new TypeError("eventKind no admitido.");
    if (!EFFECTS.includes(event.developmentEffect)) throw new TypeError("developmentEffect no admitido.");
    if (!EXPECTATIONS.includes(event.developmentExpectation)) {
      throw new TypeError("developmentExpectation no admitido.");
    }
    if (event.status !== "supported" && event.status !== "ambiguous") {
      throw new TypeError("status no admitido.");
    }
    if (!Number.isSafeInteger(event.chronologyOrder) || event.chronologyOrder < 0) {
      throw new RangeError("chronologyOrder debe ser un entero seguro no negativo.");
    }
    if (!Number.isFinite(event.intensity) || event.intensity < 0 || event.intensity > 10) {
      throw new RangeError("intensity debe estar entre 0 y 10.");
    }
    if (!Array.isArray(event.participantIds) || event.participantIds.length > 100) {
      throw new RangeError("participantIds debe ser un arreglo de hasta 100 identificadores.");
    }
    const participantSet = new Set<string>();
    for (const participantId of event.participantIds) {
      requireId(participantId, "participantId");
      if (participantSet.has(participantId)) throw new RangeError("participantId duplicado en un evento.");
      participantSet.add(participantId);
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
    const key = JSON.stringify([event.conflictId, event.timelineId]);
    const group = groups.get(key) ?? [];
    if (group.some(existing => existing.conflictRole !== event.conflictRole)) {
      throw new RangeError("Un conflicto no puede cambiar conflictRole dentro de la misma cronología.");
    }
    if (group.some(existing => existing.chronologyOrder === event.chronologyOrder)) {
      throw new RangeError("chronologyOrder duplicado dentro de un conflicto y cronología.");
    }
    group.push(event);
    groups.set(key, group);
  }

  const summaries: NarrativeConflictSummary[] = [];
  const signals: NarrativeConflictSignal[] = [];
  for (const events of groups.values()) {
    events.sort((a, b) => a.chronologyOrder - b.chronologyOrder ||
      a.evidence.start - b.evidence.start || a.eventId.localeCompare(b.eventId));
    const first = events[0];
    const last = events[events.length - 1];
    if (!first || !last) continue;
    const participants = [...new Set(events.flatMap(event => event.participantIds))].sort();
    const count = (kind: NarrativeConflictEventKind): number =>
      events.filter(event => event.eventKind === kind).length;
    const developmentCount = events.filter(event =>
      ["developed", "obstructed", "escalated", "setback", "turning-point",
        "confronted", "transformed"].includes(event.eventKind)).length;
    const intensitySum = events.reduce((sum, event) => sum + event.intensity, 0);
    summaries.push(Object.freeze({
      conflictId: first.conflictId,
      timelineId: first.timelineId,
      conflictRole: first.conflictRole,
      eventCount: events.length,
      participantIds: Object.freeze(participants),
      firstEvent: first.eventKind,
      lastEvent: last.eventKind,
      developmentCount,
      obstacleCount: count("obstructed") + count("setback"),
      escalationCount: count("escalated"),
      turningPointCount: count("turning-point"),
      resolutionCount: count("resolved"),
      pauseCount: count("paused"),
      resumptionCount: count("resumed"),
      abandonmentCount: count("abandoned"),
      averageIntensity: Number((intensitySum / events.length).toFixed(4)),
      maximumIntensity: Math.max(...events.map(event => event.intensity))
    }));

    const introduction = events.find(event => event.eventKind === "introduced");
    const hasDevelopmentAfterIntroduction = introduction !== undefined &&
      events.some(event => event.chronologyOrder > introduction.chronologyOrder &&
        ["developed", "obstructed", "escalated", "setback", "turning-point",
          "confronted", "transformed", "resolved"].includes(event.eventKind));
    if (input.coverage === "complete-document" && introduction &&
        introduction.developmentExpectation === "expected-development" &&
        !hasDevelopmentAfterIntroduction) {
      signals.push(signal("conflict-expected-development-not-observed", first, [introduction]));
    }

    const resolution = events.find(event => event.eventKind === "resolved");
    if (resolution) {
      const priorDevelopment = events.some(event => event.chronologyOrder < resolution.chronologyOrder &&
        ["developed", "obstructed", "escalated", "setback", "turning-point",
          "confronted", "transformed"].includes(event.eventKind));
      if (!priorDevelopment) {
        signals.push(signal("conflict-resolved-without-prior-development",
          first, [resolution]));
      }
      const later = events.find(event => event.chronologyOrder > resolution.chronologyOrder &&
        ["developed", "obstructed", "escalated", "setback", "turning-point",
          "confronted", "transformed", "resumed"].includes(event.eventKind));
      if (later) signals.push(signal("conflict-resumed-after-resolution",
        first, [resolution, later]));
    }

    const abandonment = events.find(event => event.eventKind === "abandoned");
    if (abandonment) {
      signals.push(signal("conflict-explicitly-abandoned", first, [abandonment]));
    }

    for (let start = 0; start <= events.length - stallThreshold;) {
      let end = start;
      while (end < events.length && events[end]?.developmentEffect === "stalls") end += 1;
      if (end - start >= stallThreshold) {
        signals.push(signal("conflict-stalled-across-events", first,
          events.slice(start, end), end - start));
        start = end;
      } else {
        start = Math.max(start + 1, end);
      }
    }
  }

  summaries.sort((a, b) => a.conflictId.localeCompare(b.conflictId) ||
    a.timelineId.localeCompare(b.timelineId));
  signals.sort((a, b) => a.reason.localeCompare(b.reason) ||
    a.conflictId.localeCompare(b.conflictId) || a.timelineId.localeCompare(b.timelineId));
  return Object.freeze({
    indexedEvents: eventIds.size,
    indexedConflicts: groups.size,
    excludedAmbiguousEvents,
    summaries: Object.freeze(summaries),
    signals: Object.freeze(signals),
    limitations: Object.freeze([
      "La identificación de conflictos, su papel central/secundario, participantes, intensidad y expectativas de desarrollo procede de la fuente; este módulo no descubre conflictos semánticamente.",
      "Un conflicto sin desarrollo solo se señala si la fuente declara expected-development y la cobertura es complete-document.",
      "La clasificación de resuelto, abandonado, pausado o intencionalmente abierto es una anotación de la fuente, no una conclusión autónoma sobre la intención del autor.",
      "La intensidad 0..10 es descriptiva y no comparable universalmente entre géneros, obras o fuentes sin calibración común.",
      "Una secuencia de estancamiento reproduce etiquetas explícitas; puede ser deliberada y solicita revisión, no reescritura.",
      "Una resolución sin desarrollo previo puede ser una decisión estilística, un conflicto breve o una limitación de extracción; no prueba un defecto.",
      "Los eventos ambiguos se excluyen; los resultados no infieren causalidad, satisfacción dramática ni calidad literaria.",
      "El módulo no modifica el manuscrito y solo debe ejecutarse tras petición explícita del usuario."
    ])
  });
}
