import type { DocumentSnapshot, TextEvidence } from "./contracts.js";

export const NARRATIVE_CAUSALITY_AUDIT_VERSION = "0.2.0" as const;
export const MAX_CAUSAL_EVENTS = 10_000;
export const MAX_CAUSAL_LINKS = 20_000;
export const MAX_CAUSAL_TEXT_UNITS = 2_000_000;

export type CausalEventAssessment =
  | "causal-link-identified" | "no-cause-identified" | "independent" | "unknown";
export type CausalRelationKind =
  | "causes" | "contributes-to" | "enables" | "prevents" | "correlates-with" | "unknown";
export type CausalCoverage = "complete-document" | "partial";

export interface NarrativeCausalEventInput {
  readonly eventId: string;
  readonly timelineId: string;
  readonly status: "supported" | "ambiguous";
  /** Orden temporal interno asignado por la fuente narrativa. */
  readonly chronologyOrder: number;
  /** Clasificación explícita de si la fuente identificó antecedentes causales. */
  readonly causeAssessment: CausalEventAssessment;
  readonly evidence: TextEvidence;
}

export interface NarrativeCausalLinkInput {
  readonly linkId: string;
  readonly causeEventId: string;
  readonly effectEventId: string;
  readonly relation: CausalRelationKind;
  readonly status: "supported" | "ambiguous";
  /** Evidencia textual que respalda la relación, no solo los dos eventos. */
  readonly evidence: TextEvidence;
}

export interface NarrativeCausalityAuditInput {
  readonly requestId: string;
  readonly snapshot: DocumentSnapshot;
  readonly coverage: CausalCoverage;
  readonly events: readonly NarrativeCausalEventInput[];
  readonly links: readonly NarrativeCausalLinkInput[];
}

export interface NarrativeCausalSignal {
  readonly reason:
    | "effect-marked-without-identified-cause"
    | "causal-link-points-forward-in-time"
    | "causal-link-temporally-unresolved"
    | "causal-link-unverified-or-unknown"
    | "causal-cycle-detected";
  readonly eventIds: readonly string[];
  readonly linkId?: string;
  readonly relation?: CausalRelationKind;
  readonly evidence: readonly TextEvidence[];
}

export interface NarrativeCausalityAuditReport {
  readonly indexedEvents: number;
  readonly indexedLinks: number;
  readonly excludedAmbiguousEvents: number;
  readonly excludedAmbiguousLinks: number;
  readonly causalLinkCount: number;
  readonly correlationLinkCount: number;
  readonly independentEventCount: number;
  readonly unknownAssessmentCount: number;
  readonly signals: readonly NarrativeCausalSignal[];
  readonly limitations: readonly string[];
}

const ASSESSMENTS: readonly CausalEventAssessment[] = [
  "causal-link-identified", "no-cause-identified", "independent", "unknown"
];
const RELATIONS: readonly CausalRelationKind[] = [
  "causes", "contributes-to", "enables", "prevents", "correlates-with", "unknown"
];
function requireId(value: unknown, label: string): asserts value is string {
  if (typeof value !== "string" || !value.trim() || value.length > 256) {
    throw new TypeError(label + " debe ser un identificador no vacío de hasta 256 caracteres.");
  }
}
function splitsSurrogatePair(text: string, offset: number): boolean {
  if (offset <= 0 || offset >= text.length) return false;
  const before = text.charCodeAt(offset - 1);
  const after = text.charCodeAt(offset);
  return before >= 0xd800 && before <= 0xdbff && after >= 0xdc00 && after <= 0xdfff;
}

function validateEvidence(evidence: TextEvidence, snapshot: DocumentSnapshot, label: string): void {
  if (!evidence || typeof evidence !== "object" ||
      evidence.projectId !== snapshot.projectId ||
      evidence.documentId !== snapshot.documentId ||
      evidence.revision !== snapshot.revision ||
      !Number.isSafeInteger(evidence.start) || !Number.isSafeInteger(evidence.end) ||
      evidence.start < 0 || evidence.end <= evidence.start ||
      evidence.end > snapshot.text.length ||
      splitsSurrogatePair(snapshot.text, evidence.start) ||
      splitsSurrogatePair(snapshot.text, evidence.end) ||
      evidence.excerpt !== snapshot.text.slice(evidence.start, evidence.end)) {
    throw new RangeError(label + " no coincide exactamente con el snapshot.");
  }
}
function frozenEvidence(evidence: TextEvidence): TextEvidence {
  return Object.freeze({ ...evidence });
}
function makeSignal(
  reason: NarrativeCausalSignal["reason"],
  eventIds: readonly string[],
  evidence: readonly TextEvidence[],
  link?: NarrativeCausalLinkInput
): NarrativeCausalSignal {
  return Object.freeze({
    reason,
    eventIds: Object.freeze([...eventIds]),
    ...(link ? { linkId: link.linkId, relation: link.relation } : {}),
    evidence: Object.freeze(evidence.map(frozenEvidence))
  });
}

/**
 * Audita relaciones causales explícitamente anotadas por la fuente.
 * Correlación, coincidencia y causalidad se mantienen separadas.
 */
export function auditNarrativeCausality(
  input: NarrativeCausalityAuditInput
): NarrativeCausalityAuditReport {
  if (!input || typeof input !== "object") throw new TypeError("input es obligatorio.");
  requireId(input.requestId, "requestId");
  const snapshot = input.snapshot;
  if (!snapshot || typeof snapshot !== "object") throw new TypeError("snapshot es obligatorio.");
  requireId(snapshot.projectId, "snapshot.projectId");
  requireId(snapshot.documentId, "snapshot.documentId");
  if (!Number.isSafeInteger(snapshot.revision) || snapshot.revision < 0 ||
      typeof snapshot.text !== "string") throw new TypeError("snapshot inválido.");
  if (snapshot.text.length > MAX_CAUSAL_TEXT_UNITS) {
    throw new RangeError("El texto supera el límite de 2.000.000 unidades UTF-16.");
  }
  if (input.coverage !== "complete-document" && input.coverage !== "partial") {
    throw new TypeError("coverage debe ser complete-document o partial.");
  }
  if (!Array.isArray(input.events) || input.events.length > MAX_CAUSAL_EVENTS) {
    throw new RangeError("events debe contener hasta 10.000 elementos.");
  }
  if (!Array.isArray(input.links) || input.links.length > MAX_CAUSAL_LINKS) {
    throw new RangeError("links debe contener hasta 20.000 elementos.");
  }

  const events = new Map<string, NarrativeCausalEventInput>();
  const seenEventIds = new Set<string>();
  const eventRanges = new Set<string>();
  let excludedAmbiguousEvents = 0;
  for (let index = 0; index < input.events.length; index += 1) {
    const event = input.events[index];
    if (!event || typeof event !== "object") throw new TypeError("events[" + index + "] debe ser un objeto.");
    requireId(event.eventId, "eventId");
    requireId(event.timelineId, "timelineId");
    if (event.status !== "supported" && event.status !== "ambiguous") {
      throw new TypeError("event.status no admitido.");
    }
    if (!Number.isSafeInteger(event.chronologyOrder) || event.chronologyOrder < 0) {
      throw new RangeError("chronologyOrder debe ser un entero seguro no negativo.");
    }
    if (!ASSESSMENTS.includes(event.causeAssessment)) {
      throw new TypeError("causeAssessment no admitido.");
    }
    if (seenEventIds.has(event.eventId)) throw new RangeError("eventId duplicado.");
    seenEventIds.add(event.eventId);
    validateEvidence(event.evidence, snapshot, "event.evidence");
    if (event.status === "ambiguous") {
      excludedAmbiguousEvents += 1;
      continue;
    }
    const range = JSON.stringify([event.evidence.start, event.evidence.end]);
    if (eventRanges.has(range)) throw new RangeError("Evidencia de evento duplicada.");
    eventRanges.add(range);
    events.set(event.eventId, event);
  }

  const linkIds = new Set<string>();
  const links: NarrativeCausalLinkInput[] = [];
  const signals: NarrativeCausalSignal[] = [];
  let excludedAmbiguousLinks = 0;
  let causalLinkCount = 0;
  let correlationLinkCount = 0;
  for (let index = 0; index < input.links.length; index += 1) {
    const link = input.links[index];
    if (!link || typeof link !== "object") throw new TypeError("links[" + index + "] debe ser un objeto.");
    requireId(link.linkId, "linkId");
    requireId(link.causeEventId, "causeEventId");
    requireId(link.effectEventId, "effectEventId");
    if (link.causeEventId === link.effectEventId) {
      throw new RangeError("Una relación causal no puede enlazar un evento consigo mismo.");
    }
    if (!RELATIONS.includes(link.relation)) throw new TypeError("relation no admitida.");
    if (link.status !== "supported" && link.status !== "ambiguous") {
      throw new TypeError("link.status no admitido.");
    }
    if (linkIds.has(link.linkId)) throw new RangeError("linkId duplicado.");
    linkIds.add(link.linkId);
    validateEvidence(link.evidence, snapshot, "link.evidence");
    if (link.status === "ambiguous") {
      excludedAmbiguousLinks += 1;
      continue;
    }
    const cause = events.get(link.causeEventId);
    const effect = events.get(link.effectEventId);
    if (!cause || !effect) throw new RangeError("Los extremos del vínculo deben ser eventos supported de esta entrada.");
    if (cause.timelineId !== effect.timelineId) {
      throw new RangeError("Los eventos enlazados deben pertenecer a la misma timelineId.");
    }
    const isDirectionalCausalRelation = link.relation === "causes" ||
      link.relation === "contributes-to" || link.relation === "enables" ||
      link.relation === "prevents";
    // A correlation has no cause/effect direction. Its endpoint order must not
    // be interpreted as a causal claim or reported as a temporal inversion.
    if (isDirectionalCausalRelation && cause.chronologyOrder > effect.chronologyOrder) {
      signals.push(makeSignal("causal-link-points-forward-in-time",
        [cause.eventId, effect.eventId], [cause.evidence, link.evidence, effect.evidence], link));
    } else if (isDirectionalCausalRelation && cause.chronologyOrder === effect.chronologyOrder) {
      // Equal local order cannot establish direction; keep the link but surface
      // the missing temporal resolution instead of silently treating it as valid.
      signals.push(makeSignal("causal-link-temporally-unresolved",
        [cause.eventId, effect.eventId], [cause.evidence, link.evidence, effect.evidence], link));
    }
    if (link.relation === "correlates-with") correlationLinkCount += 1;
    else if (isDirectionalCausalRelation) causalLinkCount += 1;
    else {
      signals.push(makeSignal("causal-link-unverified-or-unknown",
        [cause.eventId, effect.eventId], [cause.evidence, link.evidence, effect.evidence], link));
    }
    links.push(link);
  }

  const causalRelations = new Set<CausalRelationKind>([
    "causes", "contributes-to", "enables", "prevents"
  ]);
  const adjacency = new Map<string, Array<{ target: string; link: NarrativeCausalLinkInput }>>();
  for (const eventId of events.keys()) adjacency.set(eventId, []);
  for (const link of links) {
    if (!causalRelations.has(link.relation)) continue;
    adjacency.get(link.causeEventId)?.push({ target: link.effectEventId, link });
  }
  for (const edges of adjacency.values()) {
    edges.sort((a, b) => a.target.localeCompare(b.target) || a.link.linkId.localeCompare(b.link.linkId));
  }

  // DFS detects directed cycles in supported causal edges only. Each cycle is
  // emitted once by its sorted set of link IDs; correlations never enter the graph.
  const visitState = new Map<string, 0 | 1 | 2>();
  const nodeStack: string[] = [];
  const edgeStack: NarrativeCausalLinkInput[] = [];
  const reportedCycles = new Set<string>();
  // Iterative DFS avoids exhausting the JavaScript call stack on long documents.
  for (const rootId of [...events.keys()].sort()) {
    if ((visitState.get(rootId) ?? 0) !== 0) continue;
    const frames: Array<{ eventId: string; nextEdge: number }> = [{ eventId: rootId, nextEdge: 0 }];
    visitState.set(rootId, 1);
    nodeStack.push(rootId);
    while (frames.length > 0) {
      const frame = frames[frames.length - 1]!;
      const edges = adjacency.get(frame.eventId) ?? [];
      if (frame.nextEdge >= edges.length) {
        frames.pop();
        nodeStack.pop();
        visitState.set(frame.eventId, 2);
        if (frames.length > 0) edgeStack.pop();
        continue;
      }
      const edge = edges[frame.nextEdge++]!;
      const targetState = visitState.get(edge.target) ?? 0;
      if (targetState === 0) {
        edgeStack.push(edge.link);
        visitState.set(edge.target, 1);
        nodeStack.push(edge.target);
        frames.push({ eventId: edge.target, nextEdge: 0 });
      } else if (targetState === 1) {
        const cycleStart = nodeStack.lastIndexOf(edge.target);
        if (cycleStart < 0) continue;
        const cycleNodes = nodeStack.slice(cycleStart);
        const cycleEdges = [...edgeStack.slice(cycleStart), edge.link];
        const cycleKey = cycleEdges.map(item => item.linkId).sort().join("|");
        if (reportedCycles.has(cycleKey)) continue;
        reportedCycles.add(cycleKey);
        const cycleEvidence = [
          ...cycleNodes.map(id => events.get(id)?.evidence).filter((item): item is TextEvidence => item !== undefined),
          ...cycleEdges.map(item => item.evidence)
        ];
        signals.push(makeSignal("causal-cycle-detected", cycleNodes, cycleEvidence, {
          ...edge.link,
          linkId: cycleEdges.map(item => item.linkId).sort().join(",")
        }));
      }
    }
  }

  const incomingCausal = new Set<string>();
  for (const link of links) {
    if (causalRelations.has(link.relation)) incomingCausal.add(link.effectEventId);
  }
  let independentEventCount = 0;
  let unknownAssessmentCount = 0;
  for (const event of events.values()) {
    if (event.causeAssessment === "independent") independentEventCount += 1;
    if (event.causeAssessment === "unknown") unknownAssessmentCount += 1;
    if (input.coverage === "complete-document" &&
        event.causeAssessment === "no-cause-identified" && !incomingCausal.has(event.eventId)) {
      signals.push(makeSignal("effect-marked-without-identified-cause",
        [event.eventId], [event.evidence]));
    }
    if (event.causeAssessment === "causal-link-identified" &&
        !incomingCausal.has(event.eventId)) {
      signals.push(makeSignal("causal-link-unverified-or-unknown",
        [event.eventId], [event.evidence]));
    }
  }

  signals.sort((a, b) => a.reason.localeCompare(b.reason) ||
    (a.eventIds[0] ?? "").localeCompare(b.eventIds[0] ?? "") ||
    (a.linkId ?? "").localeCompare(b.linkId ?? ""));
  return Object.freeze({
    indexedEvents: events.size,
    indexedLinks: links.length,
    excludedAmbiguousEvents,
    excludedAmbiguousLinks,
    causalLinkCount,
    correlationLinkCount,
    independentEventCount,
    unknownAssessmentCount,
    signals: Object.freeze(signals),
    limitations: Object.freeze([
      "Los eventos, sus identidades, cronología y relaciones son anotaciones de la fuente; este módulo no extrae causalidad del lenguaje.",
      "causes, contributes-to, enables y prevents son etiquetas distintas; correlates-with nunca se cuenta como vínculo causal.",
      "no-cause-identified solo produce señal con cobertura declarada complete-document; no demuestra que una causa no exista en una lectura distinta.",
      "independent expresa una clasificación explícita de la fuente y no un juicio filosófico sobre causalidad.",
      "Un vínculo que apunta hacia un evento cronológicamente anterior se señala para revisión; puede haber error de anotación, cronología no lineal o efecto retrospectivo.",
      "unknown no equivale a ausencia de causa. Los vínculos ambiguos se excluyen del grafo evaluado.",
      "El módulo no juzga plausibilidad física, motivación psicológica, coincidencias literarias ni calidad artística, y no modifica el manuscrito."
    ])
  });
}
