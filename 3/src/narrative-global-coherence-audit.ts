import type { DocumentSnapshot, TextEvidence } from "./contracts.js";

export const NARRATIVE_GLOBAL_COHERENCE_AUDIT_VERSION = "0.1.0" as const;
export const MAX_GLOBAL_COHERENCE_OBSERVATIONS = 10_000;
export const MAX_GLOBAL_COHERENCE_LINKS = 20_000;
export const MAX_GLOBAL_COHERENCE_TEXT_UNITS = 2_000_000;

export type GlobalCoherenceDomain =
  | "character" | "relationship" | "goal" | "decision" | "action"
  | "conflict" | "subplot" | "timeline" | "causality" | "preparation"
  | "consequence" | "other";
export type GlobalCoherenceSeverity = "info" | "minor" | "moderate" | "major" | "critical";
export type GlobalCoherenceStatus = "supported" | "ambiguous";
export type GlobalCoherenceRelation =
  | "contradicts" | "supports" | "depends-on" | "duplicates" | "amplifies" | "unknown";

export interface NarrativeGlobalCoherenceObservationInput {
  readonly observationId: string;
  readonly auditId: string;
  readonly domain: GlobalCoherenceDomain;
  readonly subjectIds: readonly string[];
  readonly classification: string;
  readonly severity: GlobalCoherenceSeverity;
  readonly status: GlobalCoherenceStatus;
  readonly timelineId?: string;
  readonly chronologyOrder?: number;
  readonly evidence: TextEvidence;
}
export interface NarrativeGlobalCoherenceLinkInput {
  readonly linkId: string;
  readonly sourceObservationId: string;
  readonly targetObservationId: string;
  readonly relation: GlobalCoherenceRelation;
  readonly status: GlobalCoherenceStatus;
  readonly evidence: TextEvidence;
}
export interface NarrativeGlobalCoherenceAuditInput {
  readonly requestId: string;
  readonly snapshot: DocumentSnapshot;
  readonly observations: readonly NarrativeGlobalCoherenceObservationInput[];
  readonly links: readonly NarrativeGlobalCoherenceLinkInput[];
}
export interface NarrativeGlobalCoherenceCluster {
  readonly observationIds: readonly string[];
  readonly auditIds: readonly string[];
  readonly domains: readonly GlobalCoherenceDomain[];
  readonly subjectIds: readonly string[];
  readonly relationCount: number;
  readonly contradictionCount: number;
  readonly unresolvedDependencyCount: number;
}
export interface NarrativeGlobalCoherenceSignal {
  readonly reason:
    | "explicit-cross-domain-contradiction"
    | "dependency-points-forward-in-time"
    | "dependency-crosses-timelines"
    | "link-references-unknown-observation"
    | "link-relation-unclassified"
    | "observation-has-no-cross-audit-context";
  readonly observationIds: readonly string[];
  readonly auditIds: readonly string[];
  readonly domains: readonly GlobalCoherenceDomain[];
  readonly subjectIds: readonly string[];
  readonly linkIds: readonly string[];
  readonly evidence: readonly TextEvidence[];
}
export interface NarrativeGlobalCoherenceAuditReport {
  readonly indexedObservations: number;
  readonly indexedAudits: number;
  readonly indexedLinks: number;
  readonly indexedClusters: number;
  readonly excludedAmbiguousItems: number;
  readonly clusters: readonly NarrativeGlobalCoherenceCluster[];
  readonly signals: readonly NarrativeGlobalCoherenceSignal[];
  readonly limitations: readonly string[];
}

const DOMAINS: readonly GlobalCoherenceDomain[] = [
  "character","relationship","goal","decision","action","conflict",
  "subplot","timeline","causality","preparation","consequence","other"
];
const SEVERITIES: readonly GlobalCoherenceSeverity[] = ["info","minor","moderate","major","critical"];
const RELATIONS: readonly GlobalCoherenceRelation[] = [
  "contradicts","supports","depends-on","duplicates","amplifies","unknown"
];
function requireId(value: unknown, label: string): asserts value is string {
  if (typeof value !== "string" || !value.trim() || value.length > 256) {
    throw new TypeError(label + " debe ser un identificador no vacío de hasta 256 caracteres.");
  }
}
function validateEvidence(evidence: TextEvidence, snapshot: DocumentSnapshot, label: string): void {
  if (!evidence || typeof evidence !== "object" ||
      evidence.projectId !== snapshot.projectId || evidence.documentId !== snapshot.documentId ||
      evidence.revision !== snapshot.revision ||
      !Number.isSafeInteger(evidence.start) || !Number.isSafeInteger(evidence.end) ||
      evidence.start < 0 || evidence.end <= evidence.start ||
      evidence.end > snapshot.text.length ||
      evidence.excerpt !== snapshot.text.slice(evidence.start, evidence.end)) {
    throw new RangeError(label + " no coincide exactamente con el snapshot.");
  }
}
function frozenEvidence(evidence: TextEvidence): TextEvidence {
  return Object.freeze({ ...evidence });
}
function makeSignal(
  reason: NarrativeGlobalCoherenceSignal["reason"],
  observations: readonly NarrativeGlobalCoherenceObservationInput[],
  links: readonly NarrativeGlobalCoherenceLinkInput[]
): NarrativeGlobalCoherenceSignal {
  return Object.freeze({
    reason,
    observationIds: Object.freeze([...new Set(observations.map(x => x.observationId))].sort()),
    auditIds: Object.freeze([...new Set(observations.map(x => x.auditId))].sort()),
    domains: Object.freeze([...new Set(observations.map(x => x.domain))].sort()),
    subjectIds: Object.freeze([...new Set(observations.flatMap(x => x.subjectIds))].sort()),
    linkIds: Object.freeze(links.map(x => x.linkId).sort()),
    evidence: Object.freeze([...observations.map(x => x.evidence), ...links.map(x => x.evidence)].map(frozenEvidence))
  });
}

/**
 * Consolida observaciones de auditorías existentes mediante relaciones explícitas.
 * No vuelve a analizar el manuscrito ni infiere contradicciones entre módulos.
 */
export function auditNarrativeGlobalCoherence(
  input: NarrativeGlobalCoherenceAuditInput
): NarrativeGlobalCoherenceAuditReport {
  if (!input || typeof input !== "object") throw new TypeError("input es obligatorio.");
  requireId(input.requestId, "requestId");
  const snapshot = input.snapshot;
  if (!snapshot || typeof snapshot !== "object") throw new TypeError("snapshot es obligatorio.");
  requireId(snapshot.projectId, "snapshot.projectId");
  requireId(snapshot.documentId, "snapshot.documentId");
  if (!Number.isSafeInteger(snapshot.revision) || snapshot.revision < 0 ||
      typeof snapshot.text !== "string") throw new TypeError("snapshot inválido.");
  if (snapshot.text.length > MAX_GLOBAL_COHERENCE_TEXT_UNITS) {
    throw new RangeError("El texto supera el límite de 2.000.000 unidades UTF-16.");
  }
  if (!Array.isArray(input.observations) ||
      input.observations.length > MAX_GLOBAL_COHERENCE_OBSERVATIONS) {
    throw new RangeError("observations debe contener hasta 10.000 elementos.");
  }
  if (!Array.isArray(input.links) || input.links.length > MAX_GLOBAL_COHERENCE_LINKS) {
    throw new RangeError("links debe contener hasta 20.000 elementos.");
  }

  const observations = new Map<string, NarrativeGlobalCoherenceObservationInput>();
  const ambiguousObservationIds = new Set<string>();
  let excludedAmbiguousItems = 0;
  for (const [index, item] of input.observations.entries()) {
    if (!item || typeof item !== "object") throw new TypeError("observations[" + index + "] inválido.");
    requireId(item.observationId, "observationId");
    requireId(item.auditId, "auditId");
    requireId(item.classification, "classification");
    if (!DOMAINS.includes(item.domain)) throw new TypeError("domain no admitido.");
    if (!SEVERITIES.includes(item.severity)) throw new TypeError("severity no admitida.");
    if (item.status !== "supported" && item.status !== "ambiguous") throw new TypeError("status no admitido.");
    if (!Array.isArray(item.subjectIds) || item.subjectIds.length > 100) {
      throw new RangeError("subjectIds debe contener hasta 100 IDs.");
    }
    const subjects = new Set<string>();
    for (const id of item.subjectIds) {
      requireId(id, "subjectId");
      if (subjects.has(id)) throw new RangeError("subjectIds duplicado.");
      subjects.add(id);
    }
    if (item.timelineId !== undefined) requireId(item.timelineId, "timelineId");
    if (item.chronologyOrder !== undefined &&
        (!Number.isSafeInteger(item.chronologyOrder) || item.chronologyOrder < 0)) {
      throw new RangeError("chronologyOrder inválido.");
    }
    validateEvidence(item.evidence, snapshot, "observation.evidence");
    if (item.status === "ambiguous") {
      excludedAmbiguousItems += 1;
      ambiguousObservationIds.add(item.observationId);
      continue;
    }
    if (observations.has(item.observationId)) throw new RangeError("observationId duplicado.");
    observations.set(item.observationId, item);
  }

  const links = new Map<string, NarrativeGlobalCoherenceLinkInput>();
  for (const [index, link] of input.links.entries()) {
    if (!link || typeof link !== "object") throw new TypeError("links[" + index + "] inválido.");
    requireId(link.linkId, "linkId");
    requireId(link.sourceObservationId, "sourceObservationId");
    requireId(link.targetObservationId, "targetObservationId");
    if (link.sourceObservationId === link.targetObservationId) {
      throw new RangeError("Un vínculo no puede apuntar a la misma observación.");
    }
    if (!RELATIONS.includes(link.relation)) throw new TypeError("relation no admitida.");
    if (link.status !== "supported" && link.status !== "ambiguous") throw new TypeError("status no admitido.");
    validateEvidence(link.evidence, snapshot, "link.evidence");
    if (link.status === "ambiguous") { excludedAmbiguousItems += 1; continue; }
    if (links.has(link.linkId)) throw new RangeError("linkId duplicado.");
    links.set(link.linkId, link);
  }

  const signals: NarrativeGlobalCoherenceSignal[] = [];
  const validLinks: NarrativeGlobalCoherenceLinkInput[] = [];
  const linkedIds = new Set<string>();
  const adjacency = new Map<string, Set<string>>();
  const contradictionCounts = new Map<string, number>();
  const unresolvedDependencies = new Map<string, number>();
  const addEdge = (a: string, b: string) => {
    const set = adjacency.get(a) ?? new Set<string>(); set.add(b); adjacency.set(a, set);
    const reverse = adjacency.get(b) ?? new Set<string>(); reverse.add(a); adjacency.set(b, reverse);
  };
  for (const link of links.values()) {
    const source = observations.get(link.sourceObservationId);
    const target = observations.get(link.targetObservationId);
    if (!source || !target) {
      const ambiguousEndpoint = (!source && ambiguousObservationIds.has(link.sourceObservationId)) ||
        (!target && ambiguousObservationIds.has(link.targetObservationId));
      if (!ambiguousEndpoint) signals.push(makeSignal(
        "link-references-unknown-observation",
        [source, target].filter((x): x is NarrativeGlobalCoherenceObservationInput => x !== undefined),
        [link]
      ));
      continue;
    }
    validLinks.push(link);
    linkedIds.add(source.observationId); linkedIds.add(target.observationId);
    addEdge(source.observationId, target.observationId);
    if (link.relation === "contradicts") {
      contradictionCounts.set(source.observationId, (contradictionCounts.get(source.observationId) ?? 0) + 1);
      contradictionCounts.set(target.observationId, (contradictionCounts.get(target.observationId) ?? 0) + 1);
      signals.push(makeSignal("explicit-cross-domain-contradiction", [source, target], [link]));
    } else if (link.relation === "depends-on") {
      if (source.timelineId && target.timelineId && source.timelineId !== target.timelineId) {
        signals.push(makeSignal("dependency-crosses-timelines", [source, target], [link]));
      } else if (source.chronologyOrder !== undefined && target.chronologyOrder !== undefined &&
          source.chronologyOrder < target.chronologyOrder) {
        signals.push(makeSignal("dependency-points-forward-in-time", [source, target], [link]));
      }
      unresolvedDependencies.set(source.observationId,
        (unresolvedDependencies.get(source.observationId) ?? 0) + 1);
    } else if (link.relation === "unknown") {
      signals.push(makeSignal("link-relation-unclassified", [source, target], [link]));
    }
  }

  const clusters: NarrativeGlobalCoherenceCluster[] = [];
  const visited = new Set<string>();
  for (const observationId of observations.keys()) {
    if (visited.has(observationId) || !adjacency.has(observationId)) continue;
    const stack = [observationId], component: string[] = [];
    visited.add(observationId);
    while (stack.length) {
      const current = stack.pop()!;
      component.push(current);
      for (const next of adjacency.get(current) ?? []) {
        if (!visited.has(next)) { visited.add(next); stack.push(next); }
      }
    }
    const members = component.map(id => observations.get(id)!);
    const memberSet = new Set(component);
    const componentLinks = validLinks.filter(link =>
      memberSet.has(link.sourceObservationId) && memberSet.has(link.targetObservationId));
    clusters.push(Object.freeze({
      observationIds: Object.freeze(component.sort()),
      auditIds: Object.freeze([...new Set(members.map(x => x.auditId))].sort()),
      domains: Object.freeze([...new Set(members.map(x => x.domain))].sort()),
      subjectIds: Object.freeze([...new Set(members.flatMap(x => x.subjectIds))].sort()),
      relationCount: componentLinks.length,
      contradictionCount: componentLinks.filter(x => x.relation === "contradicts").length,
      unresolvedDependencyCount: componentLinks.filter(x => x.relation === "depends-on").length
    }));
  }
  for (const item of observations.values()) {
    if (!linkedIds.has(item.observationId)) {
      signals.push(makeSignal("observation-has-no-cross-audit-context", [item], []));
    }
  }
  clusters.sort((a, b) => a.observationIds[0].localeCompare(b.observationIds[0]));
  signals.sort((a, b) => a.reason.localeCompare(b.reason) ||
    a.observationIds.join("|").localeCompare(b.observationIds.join("|")));
  return Object.freeze({
    indexedObservations: observations.size,
    indexedAudits: new Set([...observations.values()].map(x => x.auditId)).size,
    indexedLinks: validLinks.length,
    indexedClusters: clusters.length,
    excludedAmbiguousItems,
    clusters: Object.freeze(clusters),
    signals: Object.freeze(signals),
    limitations: Object.freeze([
      "Las observaciones y sus clasificaciones proceden de auditorías previas; este módulo no vuelve a analizar el manuscrito.",
      "Una contradicción solo se informa cuando existe un vínculo explícito de tipo contradicts entre observaciones supported.",
      "La relación depends-on expresa una dependencia anotada; no prueba causalidad.",
      "Las dependencias se validan temporalmente solo cuando ambas observaciones comparten una línea temporal identificada y órdenes comparables.",
      "La falta de enlaces entre auditorías no demuestra incoherencia ni ausencia de contexto narrativo.",
      "Los elementos ambiguos se excluyen; la evidencia se valida contra el snapshot exacto.",
      "No modifica el manuscrito y solo se ejecuta por petición explícita del usuario."
    ])
  });
}
