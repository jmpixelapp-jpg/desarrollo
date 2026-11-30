import type { DocumentSnapshot, TextEvidence } from "./contracts.js";

export const CHARACTER_NARRATIVE_AGENCY_AUDIT_VERSION = "0.2.0" as const;
export const MAX_CHARACTER_AGENCY_EVENTS = 10_000;
export const MAX_CHARACTER_AGENCY_TEXT_UNITS = 2_000_000;

export type CharacterAgencyRole =
  | "protagonist" | "antagonist" | "supporting" | "ensemble" | "other" | "unknown";
export type CharacterAgencyEventKind =
  | "decision" | "action" | "refusal" | "sacrifice" | "initiative"
  | "reaction" | "consequence" | "turning-point" | "goal-achieved"
  | "goal-blocked" | "goal-abandoned" | "transformation" | "unknown";
export type CharacterAgencyLinkKind =
  | "advances-plot" | "changes-conflict" | "affects-other-character"
  | "changes-relationship" | "reveals-character" | "creates-consequence"
  | "no-explicit-impact" | "unknown";
export type CharacterAgencyExpectation = "expected-agency" | "optional-agency" | "unknown";

export interface CharacterAgencyEventInput {
  readonly eventId: string;
  readonly characterId: string;
  readonly characterRole: CharacterAgencyRole;
  readonly timelineId: string;
  readonly chronologyOrder: number;
  readonly eventKind: CharacterAgencyEventKind;
  readonly agencyLink: CharacterAgencyLinkKind;
  readonly agencyExpectation: CharacterAgencyExpectation;
  readonly status: "supported" | "ambiguous";
  readonly relatedEntityIds: readonly string[];
  readonly evidence: TextEvidence;
}
export interface CharacterNarrativeAgencyAuditInput {
  readonly requestId: string;
  readonly snapshot: DocumentSnapshot;
  readonly coverage: "complete-document" | "partial";
  readonly events: readonly CharacterAgencyEventInput[];
}
export interface CharacterNarrativeAgencySummary {
  readonly characterId: string;
  readonly characterRole: CharacterAgencyRole;
  readonly timelineId: string;
  readonly eventCount: number;
  readonly decisionCount: number;
  readonly actionCount: number;
  readonly initiativeCount: number;
  readonly reactionCount: number;
  readonly sacrificeCount: number;
  readonly turningPointCount: number;
  readonly consequenceCount: number;
  readonly transformationCount: number;
  readonly goalOutcomeCount: number;
  readonly explicitImpactCount: number;
  readonly noImpactCount: number;
  readonly relatedEntityIds: readonly string[];
  readonly firstEvent: CharacterAgencyEventKind;
  readonly lastEvent: CharacterAgencyEventKind;
}
export interface CharacterNarrativeAgencySignal {
  readonly reason:
    | "expected-character-agency-not-observed"
    | "character-actions-without-explicit-narrative-impact"
    | "character-consequence-without-prior-action"
    | "character-role-has-no-decision-or-initiative";
  readonly characterId: string;
  readonly characterRole: CharacterAgencyRole;
  readonly timelineId: string;
  readonly eventIds: readonly string[];
  readonly evidence: readonly TextEvidence[];
}
export interface CharacterNarrativeAgencyAuditReport {
  readonly indexedEvents: number;
  readonly indexedCharacters: number;
  readonly excludedAmbiguousEvents: number;
  readonly summaries: readonly CharacterNarrativeAgencySummary[];
  readonly signals: readonly CharacterNarrativeAgencySignal[];
  readonly limitations: readonly string[];
}
const ROLES: readonly CharacterAgencyRole[] = [
  "protagonist", "antagonist", "supporting", "ensemble", "other", "unknown"
];
const KINDS: readonly CharacterAgencyEventKind[] = [
  "decision", "action", "refusal", "sacrifice", "initiative", "reaction",
  "consequence", "turning-point", "goal-achieved", "goal-blocked",
  "goal-abandoned", "transformation", "unknown"
];
const LINKS: readonly CharacterAgencyLinkKind[] = [
  "advances-plot", "changes-conflict", "affects-other-character",
  "changes-relationship", "reveals-character", "creates-consequence",
  "no-explicit-impact", "unknown"
];
const EXPECTATIONS: readonly CharacterAgencyExpectation[] = [
  "expected-agency", "optional-agency", "unknown"
];
function requireId(value: unknown, label: string): asserts value is string {
  if (typeof value !== "string" || !value.trim() || value.length > 256) {
    throw new TypeError(label + " debe ser un identificador no vacío de hasta 256 caracteres.");
  }
}
function validateEvidence(evidence: TextEvidence, snapshot: DocumentSnapshot): void {
  if (!evidence || typeof evidence !== "object" ||
      evidence.projectId !== snapshot.projectId || evidence.documentId !== snapshot.documentId ||
      evidence.revision !== snapshot.revision ||
      !Number.isSafeInteger(evidence.start) || !Number.isSafeInteger(evidence.end) ||
      evidence.start < 0 || evidence.end <= evidence.start ||
      evidence.end > snapshot.text.length ||
      evidence.excerpt !== snapshot.text.slice(evidence.start, evidence.end)) {
    throw new RangeError("La evidencia no coincide exactamente con el snapshot.");
  }
}
function makeSignal(
  reason: CharacterNarrativeAgencySignal["reason"],
  first: CharacterAgencyEventInput,
  events: readonly CharacterAgencyEventInput[]
): CharacterNarrativeAgencySignal {
  return Object.freeze({
    reason, characterId: first.characterId, characterRole: first.characterRole,
    timelineId: first.timelineId,
    eventIds: Object.freeze(events.map(event => event.eventId)),
    evidence: Object.freeze(events.map(event => Object.freeze({ ...event.evidence })))
  });
}
/**
 * Evalúa la participación y agencia narrativa a partir de eventos ya anotados.
 * No infiere decisiones, causalidad, impacto ni centralidad desde el texto.
 */
export function auditCharacterNarrativeAgency(
  input: CharacterNarrativeAgencyAuditInput
): CharacterNarrativeAgencyAuditReport {
  if (!input || typeof input !== "object") throw new TypeError("input es obligatorio.");
  requireId(input.requestId, "requestId");
  const snapshot = input.snapshot;
  if (!snapshot || typeof snapshot !== "object") throw new TypeError("snapshot es obligatorio.");
  requireId(snapshot.projectId, "snapshot.projectId");
  requireId(snapshot.documentId, "snapshot.documentId");
  if (!Number.isSafeInteger(snapshot.revision) || snapshot.revision < 0 ||
      typeof snapshot.text !== "string") throw new TypeError("snapshot inválido.");
  if (snapshot.text.length > MAX_CHARACTER_AGENCY_TEXT_UNITS) {
    throw new RangeError("El texto supera el límite de 2.000.000 unidades UTF-16.");
  }
  if (input.coverage !== "complete-document" && input.coverage !== "partial") {
    throw new TypeError("coverage debe ser complete-document o partial.");
  }
  if (!Array.isArray(input.events) || input.events.length > MAX_CHARACTER_AGENCY_EVENTS) {
    throw new RangeError("events debe contener hasta 10.000 elementos.");
  }
  const ids = new Set<string>();
  const ranges = new Set<string>();
  const groups = new Map<string, CharacterAgencyEventInput[]>();
  let excludedAmbiguousEvents = 0;
  let indexedEvents = 0;
  for (let index = 0; index < input.events.length; index += 1) {
    const event = input.events[index];
    if (!event || typeof event !== "object") throw new TypeError("Cada evento debe ser un objeto.");
    requireId(event.eventId, "eventId");
    requireId(event.characterId, "characterId");
    requireId(event.timelineId, "timelineId");
    if (!ROLES.includes(event.characterRole)) throw new TypeError("characterRole no admitido.");
    if (!KINDS.includes(event.eventKind)) throw new TypeError("eventKind no admitido.");
    if (!LINKS.includes(event.agencyLink)) throw new TypeError("agencyLink no admitido.");
    if (!EXPECTATIONS.includes(event.agencyExpectation)) {
      throw new TypeError("agencyExpectation no admitido.");
    }
    if (event.status !== "supported" && event.status !== "ambiguous") {
      throw new TypeError("status no admitido.");
    }
    if (!Number.isSafeInteger(event.chronologyOrder) || event.chronologyOrder < 0) {
      throw new RangeError("chronologyOrder debe ser entero seguro no negativo.");
    }
    if (!Array.isArray(event.relatedEntityIds) || event.relatedEntityIds.length > 100) {
      throw new RangeError("relatedEntityIds debe contener hasta 100 identificadores.");
    }
    const related = new Set<string>();
    for (const relatedId of event.relatedEntityIds) {
      requireId(relatedId, "relatedEntityId");
      if (related.has(relatedId)) throw new RangeError("relatedEntityId duplicado.");
      related.add(relatedId);
    }
    validateEvidence(event.evidence, snapshot);
    if (ids.has(event.eventId)) throw new RangeError("eventId duplicado.");
    ids.add(event.eventId);
    const rangeKey = JSON.stringify([event.evidence.start, event.evidence.end]);
    if (ranges.has(rangeKey)) throw new RangeError("Evidencia duplicada.");
    ranges.add(rangeKey);
    if (event.status === "ambiguous") {
      excludedAmbiguousEvents += 1;
      continue;
    }
    indexedEvents += 1;
    const key = JSON.stringify([event.characterId, event.timelineId]);
    const group = groups.get(key) ?? [];
    if (group.some(item => item.chronologyOrder === event.chronologyOrder)) {
      throw new RangeError("chronologyOrder duplicado para el personaje y cronología.");
    }
    if (group.some(item => item.characterRole !== event.characterRole)) {
      throw new RangeError("characterRole inconsistente para el personaje y cronología.");
    }
    group.push(event);
    groups.set(key, group);
  }

  const summaries: CharacterNarrativeAgencySummary[] = [];
  const signals: CharacterNarrativeAgencySignal[] = [];
  for (const events of groups.values()) {
    events.sort((a, b) => a.chronologyOrder - b.chronologyOrder);
    const first = events[0];
    const last = events[events.length - 1];
    if (!first || !last) continue;
    const count = (kind: CharacterAgencyEventKind): number =>
      events.filter(event => event.eventKind === kind).length;
    const impact = events.filter(event => [
      "advances-plot", "changes-conflict", "affects-other-character",
      "changes-relationship", "reveals-character", "creates-consequence"
    ].includes(event.agencyLink)).length;
    const noImpact = events.filter(event => event.agencyLink === "no-explicit-impact").length;
    const explicitActions = events.filter(event =>
      ["decision", "action", "refusal", "sacrifice", "initiative"].includes(event.eventKind));
    const decisionsOrInitiatives = events.filter(event =>
      ["decision", "initiative"].includes(event.eventKind));
    const summary = Object.freeze({
      characterId: first.characterId, characterRole: first.characterRole,
      timelineId: first.timelineId, eventCount: events.length,
      decisionCount: count("decision"), actionCount: count("action"),
      initiativeCount: count("initiative"), reactionCount: count("reaction"),
      sacrificeCount: count("sacrifice"), turningPointCount: count("turning-point"),
      consequenceCount: count("consequence"), transformationCount: count("transformation"),
      goalOutcomeCount: count("goal-achieved") + count("goal-blocked") + count("goal-abandoned"),
      explicitImpactCount: impact, noImpactCount: noImpact,
      relatedEntityIds: Object.freeze([...new Set(events.flatMap(event => event.relatedEntityIds))].sort()),
      firstEvent: first.eventKind, lastEvent: last.eventKind
    });
    summaries.push(summary);

    const introduction = events.find(event => event.agencyExpectation === "expected-agency");
    if (input.coverage === "complete-document" && introduction &&
        !events.some(event => event.chronologyOrder >= introduction.chronologyOrder &&
          ["decision", "action", "refusal", "sacrifice", "initiative"].includes(event.eventKind))) {
      signals.push(makeSignal("expected-character-agency-not-observed", introduction, [introduction]));
    }
    if (explicitActions.length >= 3 &&
        explicitActions.every(event => event.agencyLink === "no-explicit-impact")) {
      signals.push(makeSignal("character-actions-without-explicit-narrative-impact",
        first, explicitActions));
    }
    const firstAction = events.find(event =>
      ["decision", "action", "refusal", "sacrifice", "initiative"].includes(event.eventKind));
    const orphanConsequence = events.find(event => event.eventKind === "consequence" &&
      (!firstAction || event.chronologyOrder < firstAction.chronologyOrder));
    if (orphanConsequence) {
      signals.push(makeSignal("character-consequence-without-prior-action",
        first, [orphanConsequence]));
    }
    if (["protagonist", "antagonist"].includes(first.characterRole) &&
        events.length >= 3 && decisionsOrInitiatives.length === 0) {
      signals.push(makeSignal("character-role-has-no-decision-or-initiative", first, events));
    }
  }
  summaries.sort((a, b) => a.characterId.localeCompare(b.characterId) ||
    a.timelineId.localeCompare(b.timelineId));
  signals.sort((a, b) => a.reason.localeCompare(b.reason) ||
    a.characterId.localeCompare(b.characterId) || a.timelineId.localeCompare(b.timelineId));
  return Object.freeze({
    indexedEvents, indexedCharacters: new Set([...groups.values()].map(g => g[0]?.characterId).filter((id): id is string => id !== undefined)).size,
    excludedAmbiguousEvents,
    summaries: Object.freeze(summaries), signals: Object.freeze(signals),
    limitations: Object.freeze([
      "La identidad, papel, cronología, eventos, expectativa de agencia e impacto proceden de la fuente narrativa.",
      "La ausencia de agencia solo se señala con cobertura completa y expectativa explícita; la agencia puede ser colectiva, indirecta o deliberadamente restringida.",
      "Las etiquetas de impacto no demuestran causalidad; describen relaciones anotadas por la fuente.",
      "Un protagonista o antagonista sin decisiones explícitas puede responder a una estrategia narrativa válida, a un punto de vista limitado o a extracción incompleta.",
      "Las señales solicitan revisión humana y no califican la calidad ni la importancia de un personaje.",
      "Los eventos ambiguos se excluyen y la evidencia debe pertenecer exactamente al snapshot y revisión.",
      "No se modifica el manuscrito; el análisis solo se ejecuta por petición explícita del usuario."
    ])
  });
}
