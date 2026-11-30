import type { DocumentSnapshot, TextEvidence } from "./contracts.js";

export const NARRATIVE_THREAD_IMPACT_AUDIT_VERSION = "0.2.0" as const;
export const MAX_NARRATIVE_THREAD_IMPACTS = 10_000;
export const MAX_NARRATIVE_THREAD_IMPACT_TEXT_UNITS = 2_000_000;

export type ThreadImpactEventKind =
  | "introduced" | "advanced" | "obstructed" | "paused" | "resumed"
  | "resolved" | "intentionally-open" | "abandoned" | "unknown";
export type ThreadImpactKind =
  | "advances" | "complicates" | "blocks" | "reframes"
  | "resolves" | "echoes" | "enables" | "unknown";
export type ThreadImpactRelation = "direct" | "indirect" | "unknown";
export type ThreadImpactStatus = "supported" | "ambiguous";

export interface NarrativeThreadImpactEventInput {
  readonly eventId: string;
  readonly threadId: string;
  readonly timelineId: string;
  readonly eventKind: ThreadImpactEventKind;
  readonly chronologyOrder: number;
  readonly status: ThreadImpactStatus;
  readonly evidence: TextEvidence;
}
export interface NarrativeThreadImpactLinkInput {
  readonly impactId: string;
  readonly sourceEventId: string;
  readonly targetEventId: string;
  readonly sourceThreadId: string;
  readonly targetThreadId: string;
  readonly timelineId: string;
  readonly impactKind: ThreadImpactKind;
  readonly relation: ThreadImpactRelation;
  readonly affectedCharacterIds: readonly string[];
  readonly status: ThreadImpactStatus;
  readonly evidence: TextEvidence;
}
export interface NarrativeThreadImpactAuditInput {
  readonly requestId: string;
  readonly snapshot: DocumentSnapshot;
  readonly events: readonly NarrativeThreadImpactEventInput[];
  readonly links: readonly NarrativeThreadImpactLinkInput[];
}
export interface NarrativeThreadImpactSummary {
  readonly threadId: string;
  readonly timelineId: string;
  readonly eventCount: number;
  readonly incomingImpactCount: number;
  readonly outgoingImpactCount: number;
  readonly incomingThreadIds: readonly string[];
  readonly outgoingThreadIds: readonly string[];
  readonly advances: number;
  readonly complications: number;
  readonly blocks: number;
  readonly reframings: number;
  readonly resolutions: number;
  readonly echoes: number;
  readonly affectedCharacterIds: readonly string[];
}
export interface NarrativeThreadImpactSignal {
  readonly reason:
    | "impact-references-unknown-event"
    | "impact-event-thread-mismatch"
    | "impact-crosses-timelines"
    | "impact-source-not-chronologically-earlier"
    | "impact-events-chronology-unordered"
    | "impact-is-not-cross-thread"
    | "impact-kind-unclassified"
    | "impact-has-no-affected-character"
    | "thread-event-has-no-cross-thread-link";
  readonly threadIds: readonly string[];
  readonly eventIds: readonly string[];
  readonly impactIds: readonly string[];
  readonly characterIds: readonly string[];
  readonly evidence: readonly TextEvidence[];
}
export interface NarrativeThreadImpactAuditReport {
  readonly indexedEvents: number;
  readonly indexedThreads: number;
  readonly indexedLinks: number;
  readonly excludedAmbiguousItems: number;
  readonly summaries: readonly NarrativeThreadImpactSummary[];
  readonly signals: readonly NarrativeThreadImpactSignal[];
  readonly limitations: readonly string[];
}
const EVENT_KINDS: readonly ThreadImpactEventKind[] = [
  "introduced","advanced","obstructed","paused","resumed","resolved",
  "intentionally-open","abandoned","unknown"
];
const IMPACT_KINDS: readonly ThreadImpactKind[] = [
  "advances","complicates","blocks","reframes","resolves","echoes","enables","unknown"
];
const RELATIONS: readonly ThreadImpactRelation[] = ["direct","indirect","unknown"];
type EventOrLink = NarrativeThreadImpactEventInput | NarrativeThreadImpactLinkInput;
function requireId(value: unknown, label: string): asserts value is string {
  if (typeof value !== "string" || !value.trim() || value.length > 256) {
    throw new TypeError(label + " debe ser un identificador no vacío de hasta 256 caracteres.");
  }
}
function validateEvidence(item: EventOrLink, snapshot: DocumentSnapshot): void {
  const e = item.evidence;
  if (!e || typeof e !== "object" || e.projectId !== snapshot.projectId ||
      e.documentId !== snapshot.documentId || e.revision !== snapshot.revision ||
      !Number.isSafeInteger(e.start) || !Number.isSafeInteger(e.end) ||
      e.start < 0 || e.end <= e.start || e.end > snapshot.text.length ||
      e.excerpt !== snapshot.text.slice(e.start, e.end)) {
    throw new RangeError("La evidencia no coincide exactamente con el snapshot.");
  }
}
function signal(
  reason: NarrativeThreadImpactSignal["reason"],
  events: readonly NarrativeThreadImpactEventInput[],
  links: readonly NarrativeThreadImpactLinkInput[]
): NarrativeThreadImpactSignal {
  return Object.freeze({
    reason,
    threadIds: Object.freeze([...new Set([
      ...events.map(x => x.threadId),
      ...links.flatMap(x => [x.sourceThreadId, x.targetThreadId])
    ])].sort()),
    eventIds: Object.freeze(events.map(x => x.eventId)),
    impactIds: Object.freeze(links.map(x => x.impactId)),
    characterIds: Object.freeze([...new Set(links.flatMap(x => x.affectedCharacterIds))].sort()),
    evidence: Object.freeze([...events, ...links].map(x => Object.freeze({ ...x.evidence })))
  });
}
/**
 * Audita vínculos explícitos entre líneas narrativas distintas. Consume eventos
 * ya identificados y no descubre subtramas ni infiere repercusiones del manuscrito.
 */
export function auditNarrativeThreadImpacts(
  input: NarrativeThreadImpactAuditInput
): NarrativeThreadImpactAuditReport {
  if (!input || typeof input !== "object") throw new TypeError("input es obligatorio.");
  requireId(input.requestId, "requestId");
  const snapshot = input.snapshot;
  if (!snapshot || typeof snapshot !== "object") throw new TypeError("snapshot es obligatorio.");
  requireId(snapshot.projectId, "snapshot.projectId");
  requireId(snapshot.documentId, "snapshot.documentId");
  if (!Number.isSafeInteger(snapshot.revision) || snapshot.revision < 0 ||
      typeof snapshot.text !== "string") throw new TypeError("snapshot inválido.");
  if (snapshot.text.length > MAX_NARRATIVE_THREAD_IMPACT_TEXT_UNITS) {
    throw new RangeError("El texto supera el límite de 2.000.000 unidades UTF-16.");
  }
  if (!Array.isArray(input.events) || !Array.isArray(input.links) ||
      input.events.length + input.links.length > MAX_NARRATIVE_THREAD_IMPACTS) {
    throw new RangeError("events y links deben sumar hasta 10.000 elementos.");
  }

  const events = new Map<string, NarrativeThreadImpactEventInput>();
  const ambiguousEventIds = new Set<string>();
  const ranges = new Set<string>();
  let excludedAmbiguousItems = 0;
  const addRange = (item: EventOrLink) => {
    const key = JSON.stringify([item.evidence.start, item.evidence.end]);
    if (ranges.has(key)) throw new RangeError("La evidencia está duplicada.");
    ranges.add(key);
  };
  for (const [index, event] of input.events.entries()) {
    if (!event || typeof event !== "object") throw new TypeError("events[" + index + "] inválido.");
    requireId(event.eventId, "eventId");
    requireId(event.threadId, "threadId");
    requireId(event.timelineId, "timelineId");
    if (!EVENT_KINDS.includes(event.eventKind)) throw new TypeError("eventKind no admitido.");
    if (!Number.isSafeInteger(event.chronologyOrder) || event.chronologyOrder < 0) {
      throw new RangeError("chronologyOrder inválido.");
    }
    if (event.status !== "supported" && event.status !== "ambiguous") {
      throw new TypeError("status no admitido.");
    }
    validateEvidence(event, snapshot);
    if (event.status === "ambiguous") { excludedAmbiguousItems += 1; ambiguousEventIds.add(event.eventId); continue; }
    if (events.has(event.eventId)) throw new RangeError("eventId duplicado.");
    addRange(event);
    events.set(event.eventId, event);
  }

  const links = new Map<string, NarrativeThreadImpactLinkInput>();
  for (const [index, link] of input.links.entries()) {
    if (!link || typeof link !== "object") throw new TypeError("links[" + index + "] inválido.");
    requireId(link.impactId, "impactId");
    requireId(link.sourceEventId, "sourceEventId");
    requireId(link.targetEventId, "targetEventId");
    requireId(link.sourceThreadId, "sourceThreadId");
    requireId(link.targetThreadId, "targetThreadId");
    requireId(link.timelineId, "timelineId");
    if (!IMPACT_KINDS.includes(link.impactKind) || !RELATIONS.includes(link.relation)) {
      throw new TypeError("impactKind o relation no admitido.");
    }
    if (!Array.isArray(link.affectedCharacterIds) || link.affectedCharacterIds.length > 100) {
      throw new RangeError("affectedCharacterIds debe contener hasta 100 IDs.");
    }
    const characters = new Set<string>();
    for (const characterId of link.affectedCharacterIds) {
      requireId(characterId, "affectedCharacterId");
      if (characters.has(characterId)) throw new RangeError("affectedCharacterIds duplicado.");
      characters.add(characterId);
    }
    if (link.status !== "supported" && link.status !== "ambiguous") {
      throw new TypeError("status no admitido.");
    }
    validateEvidence(link, snapshot);
    if (link.status === "ambiguous") { excludedAmbiguousItems += 1; continue; }
    if (links.has(link.impactId)) throw new RangeError("impactId duplicado.");
    addRange(link);
    links.set(link.impactId, link);
  }

  const signals: NarrativeThreadImpactSignal[] = [];
  const incoming = new Map<string, NarrativeThreadImpactLinkInput[]>();
  const outgoing = new Map<string, NarrativeThreadImpactLinkInput[]>();
  const eventLinked = new Set<string>();
  const threadEvents = new Map<string, NarrativeThreadImpactEventInput[]>();
  for (const event of events.values()) {
    const key = JSON.stringify([event.threadId, event.timelineId]);
    const list = threadEvents.get(key) ?? [];
    list.push(event);
    threadEvents.set(key, list);
  }
  for (const link of links.values()) {
    const source = events.get(link.sourceEventId);
    const target = events.get(link.targetEventId);
    if (!source || !target) {
      const endpointIsAmbiguous = (!source && ambiguousEventIds.has(link.sourceEventId)) ||
        (!target && ambiguousEventIds.has(link.targetEventId));
      if (!endpointIsAmbiguous) {
        signals.push(signal("impact-references-unknown-event",
          [source, target].filter((x): x is NarrativeThreadImpactEventInput => x !== undefined), [link]));
      }
      continue;
    }
    if (source.threadId !== link.sourceThreadId || target.threadId !== link.targetThreadId) {
      signals.push(signal("impact-event-thread-mismatch", [source, target], [link]));
      continue;
    }
    if (source.timelineId !== target.timelineId || link.timelineId !== source.timelineId) {
      signals.push(signal("impact-crosses-timelines", [source, target], [link]));
      continue;
    }
    if (source.chronologyOrder === target.chronologyOrder) {
      signals.push(signal("impact-events-chronology-unordered", [source, target], [link]));
      continue;
    }
    if (source.chronologyOrder > target.chronologyOrder) {
      signals.push(signal("impact-source-not-chronologically-earlier", [source, target], [link]));
      continue;
    }
    if (source.threadId === target.threadId) {
      signals.push(signal("impact-is-not-cross-thread", [source, target], [link]));
      continue;
    }
    eventLinked.add(source.eventId);
    eventLinked.add(target.eventId);
    const sourceKey = JSON.stringify([source.threadId, source.timelineId]);
    const targetKey = JSON.stringify([target.threadId, target.timelineId]);
    const out = outgoing.get(sourceKey) ?? []; out.push(link); outgoing.set(sourceKey, out);
    const inc = incoming.get(targetKey) ?? []; inc.push(link); incoming.set(targetKey, inc);
    if (link.impactKind === "unknown" || link.relation === "unknown") {
      signals.push(signal("impact-kind-unclassified", [source, target], [link]));
    }
    if (link.affectedCharacterIds.length === 0) {
      signals.push(signal("impact-has-no-affected-character", [source, target], [link]));
    }
  }
  for (const [key, list] of threadEvents) {
    const unlinked = list.filter(event => !eventLinked.has(event.eventId));
    if (unlinked.length && (outgoing.has(key) || incoming.has(key))) {
      // A thread may contain many events; only report uncovered events when it participates in a cross-thread link.
      signals.push(signal("thread-event-has-no-cross-thread-link", unlinked, []));
    }
  }

  const summaries: NarrativeThreadImpactSummary[] = [];
  const keys = new Set([...threadEvents.keys(), ...incoming.keys(), ...outgoing.keys()]);
  for (const key of keys) {
    const sample = (threadEvents.get(key) ?? [])[0];
    if (!sample) continue;
    const ins = incoming.get(key) ?? [], outs = outgoing.get(key) ?? [];
    const all = [...ins, ...outs];
    summaries.push(Object.freeze({
      threadId: sample.threadId, timelineId: sample.timelineId,
      eventCount: (threadEvents.get(key) ?? []).length,
      incomingImpactCount: ins.length, outgoingImpactCount: outs.length,
      incomingThreadIds: Object.freeze([...new Set(ins.map(x => x.sourceThreadId))].sort()),
      outgoingThreadIds: Object.freeze([...new Set(outs.map(x => x.targetThreadId))].sort()),
      advances: all.filter(x => x.impactKind === "advances").length,
      complications: all.filter(x => x.impactKind === "complicates").length,
      blocks: all.filter(x => x.impactKind === "blocks").length,
      reframings: all.filter(x => x.impactKind === "reframes").length,
      resolutions: all.filter(x => x.impactKind === "resolves").length,
      echoes: all.filter(x => x.impactKind === "echoes").length,
      affectedCharacterIds: Object.freeze([...new Set(all.flatMap(x => x.affectedCharacterIds))].sort())
    }));
  }
  summaries.sort((a, b) => a.threadId.localeCompare(b.threadId) ||
    a.timelineId.localeCompare(b.timelineId));
  signals.sort((a, b) => a.reason.localeCompare(b.reason) ||
    a.impactIds.join("|").localeCompare(b.impactIds.join("|")));
  return Object.freeze({
    indexedEvents: events.size,
    indexedThreads: threadEvents.size,
    indexedLinks: links.size,
    excludedAmbiguousItems,
    summaries: Object.freeze(summaries),
    signals: Object.freeze(signals),
    limitations: Object.freeze([
      "Los eventos, las líneas narrativas, los personajes afectados y los vínculos entre líneas proceden de anotaciones previas.",
      "El vínculo describe una repercusión explícitamente anotada; no demuestra causalidad ni intención.",
      "Un evento sin enlace registrado no prueba que carezca de repercusiones fuera del foco narrativo.",
      "Las relaciones entre líneas temporales diferentes se excluyen de esta auditoría.",
      "Dos eventos con el mismo chronologyOrder no establecen precedencia: el vínculo se excluye como orden indeterminado y no se interpreta como inversión temporal.",
      "Las señales de cobertura indican falta de enlace dentro de los datos suministrados, no un defecto literario confirmado.",
      "Los elementos ambiguos se excluyen y la evidencia debe coincidir exactamente con el snapshot.",
      "No modifica el manuscrito y solo se ejecuta por petición explícita del usuario."
    ])
  });
}
