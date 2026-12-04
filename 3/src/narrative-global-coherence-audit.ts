import type { DocumentSnapshot, EngineFinding, TextEvidence } from "./contracts.js";
import type { EditorialFindingValue } from "./finding-taxonomy.js";

export const NARRATIVE_GLOBAL_COHERENCE_AUDIT_VERSION = "0.2.0" as const;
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
  readonly evidence: readonly TextEvidence[];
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
    | "explicit-observation-contradiction"
    | "dependency-points-forward-in-time"
    | "dependency-crosses-timelines"
    | "dependency-cycle"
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


export interface GlobalCoherenceFindingSource {
  readonly auditId: string;
  readonly finding: EngineFinding<EditorialFindingValue>;
  readonly subjectIds: readonly string[];
  readonly timelineId?: string;
  readonly chronologyOrder?: number;
}
export interface GlobalCoherenceFindingIngestion {
  readonly observations: readonly NarrativeGlobalCoherenceObservationInput[];
  readonly skippedFindings: readonly {
    readonly findingId: string;
    readonly status: string;
    readonly reason: "not-supported" | "dismissed-by-review" | "missing-evidence";
  }[];
}
function domainFromEditorialFinding(value: EditorialFindingValue): GlobalCoherenceDomain {
  switch (value.category) {
    case "character-continuity": return "character";
    case "relationship-continuity": return "relationship";
    case "temporal-continuity": return "timeline";
    case "causality": return "causality";
    case "open-thread": case "unresolved-arc": case "plot-coherence": return "subplot";
    case "missing-information": case "translation-omission": return "preparation";
    default:
      switch (value.domain) {
        case "continuity": return "timeline";
        case "plot": return "subplot";
        case "omission": return "preparation";
        default: return "other";
      }
  }
}

/**
 * Adapta hallazgos editoriales tipados al formato de observaciones globales.
 * Solo ingresa estados supported/ambiguous; candidatos y hallazgos rechazados
 * quedan fuera hasta que exista una decisión explícita de validación.
 */
export function adaptEditorialFindingsForGlobalCoherence(
  snapshot: DocumentSnapshot,
  sources: readonly GlobalCoherenceFindingSource[]
): GlobalCoherenceFindingIngestion {
  if (!snapshot || typeof snapshot !== "object" || !Array.isArray(sources)) {
    throw new TypeError("snapshot y sources válidos son obligatorios.");
  }
  const typedSources: readonly GlobalCoherenceFindingSource[] = sources;
  const observations: NarrativeGlobalCoherenceObservationInput[] = [];
  const skippedFindings: GlobalCoherenceFindingIngestion["skippedFindings"][number][] = [];
  const seenIds = new Set<string>();
  for (const [index, source] of typedSources.entries()) {
    if (!source || typeof source !== "object" || !source.finding) {
      throw new TypeError("sources[" + index + "] inválido.");
    }
    requireId(source.auditId, "auditId");
    requireId(source.finding.id, "finding.id");
    if (seenIds.has(source.auditId + "::" + source.finding.id)) {
      throw new RangeError("La misma auditoría contiene un finding.id duplicado.");
    }
    seenIds.add(source.auditId + "::" + source.finding.id);
    if (!Array.isArray(source.subjectIds) || source.subjectIds.length > 100) {
      throw new RangeError("subjectIds debe contener hasta 100 IDs.");
    }
    const subjectIds: string[] = [...new Set<string>(source.subjectIds as readonly string[])];
    if (subjectIds.length !== source.subjectIds.length) throw new RangeError("subjectIds duplicado.");
    for (const id of subjectIds) requireId(id, "subjectId");
    if (source.timelineId !== undefined) requireId(source.timelineId, "timelineId");
    if (source.chronologyOrder !== undefined &&
        (!Number.isSafeInteger(source.chronologyOrder) || source.chronologyOrder < 0)) {
      throw new RangeError("chronologyOrder inválido.");
    }
    const finding = source.finding;
    if (finding.status !== "supported" && finding.status !== "ambiguous") {
      skippedFindings.push(Object.freeze({
        findingId: finding.id, status: finding.status, reason: "not-supported"
      }));
      continue;
    }
    if (finding.value.reviewState === "dismissed") {
      skippedFindings.push(Object.freeze({
        findingId: finding.id, status: finding.status, reason: "dismissed-by-review"
      }));
      continue;
    }
    if (!Array.isArray(finding.evidence) || finding.evidence.length === 0) {
      skippedFindings.push(Object.freeze({
        findingId: finding.id, status: finding.status, reason: "missing-evidence"
      }));
      continue;
    }
    const observationId = source.auditId + "::" + finding.id;
    requireId(observationId, "observationId");
    observations.push(Object.freeze({
      observationId,
      auditId: source.auditId,
      domain: domainFromEditorialFinding(finding.value),
      subjectIds: Object.freeze(subjectIds),
      classification: finding.kind + ":" + finding.value.category,
      severity: finding.value.severity,
      status: finding.status,
      ...(source.timelineId === undefined ? {} : { timelineId: source.timelineId }),
      ...(source.chronologyOrder === undefined ? {} : { chronologyOrder: source.chronologyOrder }),
      evidence: Object.freeze(finding.evidence.map(frozenEvidence))
    }));
  }
  return Object.freeze({
    observations: Object.freeze(observations),
    skippedFindings: Object.freeze(skippedFindings)
  });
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
function splitsSurrogatePair(text: string, offset: number): boolean {
  if (offset <= 0 || offset >= text.length) return false;
  const before = text.charCodeAt(offset - 1);
  const after = text.charCodeAt(offset);
  return before >= 0xd800 && before <= 0xdbff &&
    after >= 0xdc00 && after <= 0xdfff;
}

function validateEvidence(evidence: TextEvidence, snapshot: DocumentSnapshot, label: string): void {
  if (!evidence || typeof evidence !== "object" ||
      evidence.projectId !== snapshot.projectId || evidence.documentId !== snapshot.documentId ||
      evidence.revision !== snapshot.revision ||
      !Number.isSafeInteger(evidence.start) || !Number.isSafeInteger(evidence.end) ||
      evidence.start < 0 || evidence.end <= evidence.start ||
      evidence.end > snapshot.text.length ||
      splitsSurrogatePair(snapshot.text, evidence.start) ||
      splitsSurrogatePair(snapshot.text, evidence.end) ||
      evidence.excerpt !== snapshot.text.slice(evidence.start, evidence.end)) {
    throw new RangeError(label + " no coincide exactamente con el snapshot o divide un carácter Unicode.");
  }
}
function frozenEvidence(evidence: TextEvidence): TextEvidence {
  return Object.freeze({ ...evidence });
}
function makeSignal(
  reason: NarrativeGlobalCoherenceSignal["reason"],
  observations: readonly NarrativeGlobalCoherenceObservationInput[],
  links: readonly NarrativeGlobalCoherenceLinkInput[],
  includeObservationEvidence = true
): NarrativeGlobalCoherenceSignal {
  return Object.freeze({
    reason,
    observationIds: Object.freeze([...new Set(observations.map(x => x.observationId))].sort()),
    auditIds: Object.freeze([...new Set(observations.map(x => x.auditId))].sort()),
    domains: Object.freeze([...new Set(observations.map(x => x.domain))].sort()),
    subjectIds: Object.freeze([...new Set(observations.flatMap(x => x.subjectIds))].sort()),
    linkIds: Object.freeze(links.map(x => x.linkId).sort()),
    evidence: Object.freeze([
      ...(includeObservationEvidence ? observations.flatMap(x => x.evidence) : []),
      ...links.map(x => x.evidence)
    ].map(frozenEvidence))
  });
}

/**
 * Detects strongly connected components in the explicitly supported dependency
 * graph. Iterative Kosaraju traversal avoids call-stack growth on long manuscripts.
 * One signal is emitted per cyclic component; only the dependency-link evidence
 * is included so the output remains bounded by the validated link budget.
 */
function findDependencyCycleSignals(
  outgoing: ReadonlyMap<string, ReadonlySet<string>>,
  incoming: ReadonlyMap<string, ReadonlySet<string>>,
  dependencyLinks: readonly NarrativeGlobalCoherenceLinkInput[],
  observations: ReadonlyMap<string, NarrativeGlobalCoherenceObservationInput>
): NarrativeGlobalCoherenceSignal[] {
  const vertices = [...new Set([...outgoing.keys(), ...incoming.keys()])];
  const visited = new Set<string>();
  const finishingOrder: string[] = [];

  for (const start of vertices) {
    if (visited.has(start)) continue;
    visited.add(start);
    const stack: { node: string; neighbours: string[]; nextIndex: number }[] = [
      { node: start, neighbours: [...(outgoing.get(start) ?? [])], nextIndex: 0 }
    ];
    while (stack.length > 0) {
      const frame = stack[stack.length - 1]!;
      if (frame.nextIndex < frame.neighbours.length) {
        const next = frame.neighbours[frame.nextIndex++]!;
        if (visited.has(next)) continue;
        visited.add(next);
        stack.push({
          node: next,
          neighbours: [...(outgoing.get(next) ?? [])],
          nextIndex: 0
        });
      } else {
        finishingOrder.push(frame.node);
        stack.pop();
      }
    }
  }

  const assigned = new Set<string>();
  const cyclicComponents: string[][] = [];
  const componentByObservation = new Map<string, number>();
  for (let index = finishingOrder.length - 1; index >= 0; index--) {
    const start = finishingOrder[index]!;
    if (assigned.has(start)) continue;
    assigned.add(start);
    const stack = [start];
    const component: string[] = [];
    while (stack.length > 0) {
      const current = stack.pop()!;
      component.push(current);
      const neighbours = [...(incoming.get(current) ?? [])].reverse();
      for (const next of neighbours) {
        if (assigned.has(next)) continue;
        assigned.add(next);
        stack.push(next);
      }
    }
    if (component.length < 2) continue;
    component.sort();
    const componentIndex = cyclicComponents.length;
    cyclicComponents.push(component);
    for (const observationId of component) {
      componentByObservation.set(observationId, componentIndex);
    }
  }

  // Bucket edges once: many small cycles must not rescan the entire link list.
  const linksByComponent = new Map<number, NarrativeGlobalCoherenceLinkInput[]>();
  for (const link of dependencyLinks) {
    const componentIndex = componentByObservation.get(link.sourceObservationId);
    if (componentIndex === undefined ||
        componentByObservation.get(link.targetObservationId) !== componentIndex) continue;
    const bucket = linksByComponent.get(componentIndex) ?? [];
    bucket.push(link);
    linksByComponent.set(componentIndex, bucket);
  }

  return cyclicComponents.flatMap((component, index) => {
    const componentLinks = linksByComponent.get(index) ?? [];
    if (componentLinks.length === 0) return [];
    return [makeSignal(
      "dependency-cycle",
      component.map(id => observations.get(id)!),
      componentLinks,
      false
    )];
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
  const seenObservationIds = new Set<string>();
  const ambiguousObservationIds = new Set<string>();
  let excludedAmbiguousItems = 0;
  for (const [index, item] of input.observations.entries()) {
    if (!item || typeof item !== "object") throw new TypeError("observations[" + index + "] inválido.");
    requireId(item.observationId, "observationId");
    if (seenObservationIds.has(item.observationId)) throw new RangeError("observationId duplicado.");
    seenObservationIds.add(item.observationId);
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
    if (!Array.isArray(item.evidence) || item.evidence.length === 0 || item.evidence.length > 100) {
      throw new RangeError("observation.evidence debe contener entre 1 y 100 evidencias.");
    }
    for (const evidence of item.evidence) validateEvidence(evidence, snapshot, "observation.evidence");
    if (item.status === "ambiguous") {
      excludedAmbiguousItems += 1;
      ambiguousObservationIds.add(item.observationId);
      continue;
    }
    observations.set(item.observationId, item);
  }

  const links = new Map<string, NarrativeGlobalCoherenceLinkInput>();
  const seenLinkIds = new Set<string>();
  for (const [index, link] of input.links.entries()) {
    if (!link || typeof link !== "object") throw new TypeError("links[" + index + "] inválido.");
    requireId(link.linkId, "linkId");
    if (seenLinkIds.has(link.linkId)) throw new RangeError("linkId duplicado.");
    seenLinkIds.add(link.linkId);
    requireId(link.sourceObservationId, "sourceObservationId");
    requireId(link.targetObservationId, "targetObservationId");
    if (link.sourceObservationId === link.targetObservationId) {
      throw new RangeError("Un vínculo no puede apuntar a la misma observación.");
    }
    if (!RELATIONS.includes(link.relation)) throw new TypeError("relation no admitida.");
    if (link.status !== "supported" && link.status !== "ambiguous") throw new TypeError("status no admitido.");
    validateEvidence(link.evidence, snapshot, "link.evidence");
    if (link.status === "ambiguous") { excludedAmbiguousItems += 1; continue; }
    links.set(link.linkId, link);
  }

  const signals: NarrativeGlobalCoherenceSignal[] = [];
  const validLinks: NarrativeGlobalCoherenceLinkInput[] = [];
  const crossAuditContextIds = new Set<string>();
  const adjacency = new Map<string, Set<string>>();
  const dependencyOutgoing = new Map<string, Set<string>>();
  const dependencyIncoming = new Map<string, Set<string>>();
  const dependencyLinks: NarrativeGlobalCoherenceLinkInput[] = [];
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
    if (source.auditId !== target.auditId) {
      crossAuditContextIds.add(source.observationId);
      crossAuditContextIds.add(target.observationId);
    }
    addEdge(source.observationId, target.observationId);
    if (link.relation === "contradicts") {
      signals.push(makeSignal("explicit-observation-contradiction", [source, target], [link]));
    } else if (link.relation === "depends-on") {
      dependencyLinks.push(link);
      const outgoing = dependencyOutgoing.get(source.observationId) ?? new Set<string>();
      outgoing.add(target.observationId);
      dependencyOutgoing.set(source.observationId, outgoing);
      const incoming = dependencyIncoming.get(target.observationId) ?? new Set<string>();
      incoming.add(source.observationId);
      dependencyIncoming.set(target.observationId, incoming);
      if (source.timelineId && target.timelineId && source.timelineId !== target.timelineId) {
        signals.push(makeSignal("dependency-crosses-timelines", [source, target], [link]));
      } else if (source.chronologyOrder !== undefined && target.chronologyOrder !== undefined &&
          source.chronologyOrder < target.chronologyOrder) {
        signals.push(makeSignal("dependency-points-forward-in-time", [source, target], [link]));
      }
    } else if (link.relation === "unknown") {
      signals.push(makeSignal("link-relation-unclassified", [source, target], [link]));
    }
  }

  signals.push(...findDependencyCycleSignals(
    dependencyOutgoing, dependencyIncoming, dependencyLinks, observations
  ));

  const components: string[][] = [];
  const componentByObservation = new Map<string, number>();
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
    component.sort();
    const componentIndex = components.length;
    components.push(component);
    for (const id of component) componentByObservation.set(id, componentIndex);
  }

  // Assign every validated edge to its connected component once. Filtering the
  // full edge list inside the component loop made many small clusters O(C * E).
  const linksByComponent = new Map<number, NarrativeGlobalCoherenceLinkInput[]>();
  for (const link of validLinks) {
    const componentIndex = componentByObservation.get(link.sourceObservationId);
    if (componentIndex === undefined ||
        componentByObservation.get(link.targetObservationId) !== componentIndex) continue;
    const bucket = linksByComponent.get(componentIndex) ?? [];
    bucket.push(link);
    linksByComponent.set(componentIndex, bucket);
  }

  const clusters: NarrativeGlobalCoherenceCluster[] = [];
  for (let componentIndex = 0; componentIndex < components.length; componentIndex++) {
    const component = components[componentIndex]!;
    const members = component.map(id => observations.get(id)!);
    const componentLinks = linksByComponent.get(componentIndex) ?? [];
    clusters.push(Object.freeze({
      observationIds: Object.freeze(component),
      auditIds: Object.freeze([...new Set(members.map(x => x.auditId))].sort()),
      domains: Object.freeze([...new Set(members.map(x => x.domain))].sort()),
      subjectIds: Object.freeze([...new Set(members.flatMap(x => x.subjectIds))].sort()),
      relationCount: componentLinks.length,
      contradictionCount: componentLinks.filter(x => x.relation === "contradicts").length,
      unresolvedDependencyCount: componentLinks.filter(x => x.relation === "depends-on").length
    }));
  }
  for (const item of observations.values()) {
    if (!crossAuditContextIds.has(item.observationId)) {
      signals.push(makeSignal("observation-has-no-cross-audit-context", [item], []));
    }
  }
  clusters.sort((a, b) => (a.observationIds[0] ?? "").localeCompare(b.observationIds[0] ?? ""));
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
      "Un ciclo en vínculos supported depends-on señala un ciclo en las anotaciones y requiere revisión; no demuestra por sí solo un error narrativo ni causalidad.",
      "La falta de enlaces entre auditorías no demuestra incoherencia ni ausencia de contexto narrativo.",
      "Los elementos ambiguos se excluyen; la evidencia se valida contra el snapshot exacto.",
      "No modifica el manuscrito y solo se ejecuta por petición explícita del usuario."
    ])
  });
}
