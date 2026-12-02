import type { DocumentSnapshot, TextEvidence } from "./contracts.js";

export const CHARACTER_CONSEQUENCE_PROPAGATION_AUDIT_VERSION = "0.2.0" as const;
export const MAX_CHARACTER_CONSEQUENCE_IMPACTS = 10_000;
export const MAX_CHARACTER_CONSEQUENCE_TEXT_UNITS = 2_000_000;

export type CharacterImpactKind =
  | "benefits" | "harms" | "changes-goal" | "changes-belief"
  | "changes-relationship" | "triggers-action" | "enables-action"
  | "blocks-action" | "changes-status" | "unknown";
export type CharacterImpactRelation = "direct" | "indirect" | "unknown";
export type CharacterImpactStatus = "supported" | "ambiguous";

export interface CharacterConsequenceImpactInput {
  readonly impactId: string;
  readonly consequenceId: string;
  readonly sourceEventId: string;
  readonly sourceCharacterId: string;
  readonly targetCharacterId: string;
  readonly timelineId: string;
  readonly impactKind: CharacterImpactKind;
  readonly relation: CharacterImpactRelation;
  readonly parentImpactIds: readonly string[];
  readonly chronologyOrder: number;
  readonly status: CharacterImpactStatus;
  readonly evidence: TextEvidence;
}
export interface CharacterConsequencePropagationAuditInput {
  readonly requestId: string;
  readonly snapshot: DocumentSnapshot;
  readonly impacts: readonly CharacterConsequenceImpactInput[];
}
export interface CharacterConsequenceImpactSummary {
  readonly characterId: string;
  readonly incomingImpactCount: number;
  readonly outgoingImpactCount: number;
  readonly directIncoming: number;
  readonly indirectIncoming: number;
  readonly benefits: number;
  readonly harms: number;
  readonly goalChanges: number;
  readonly beliefChanges: number;
  readonly relationshipChanges: number;
  readonly actionTriggers: number;
  readonly actionEnablers: number;
  readonly actionBlocks: number;
  readonly distinctSources: readonly string[];
  readonly distinctTargets: readonly string[];
  readonly maxPropagationDepth: number;
}
export interface CharacterConsequenceChain {
  readonly rootImpactId: string;
  readonly terminalImpactIds: readonly string[];
  readonly impactIds: readonly string[];
  readonly characterIds: readonly string[];
  readonly depth: number;
}
export interface CharacterConsequencePropagationSignal {
  readonly reason:
    | "impact-target-has-no-outgoing-propagation"
    | "impact-references-missing-parent"
    | "impact-parent-is-not-chronologically-earlier"
    | "impact-parent-chronology-unordered"
    | "impact-chain-crosses-timeline"
    | "impact-chain-crosses-character-identity"
    | "impact-graph-cycle"
    | "impact-effect-unclassified"
    | "impact-source-and-target-are-same-character";
  readonly characterIds: readonly string[];
  readonly itemIds: readonly string[];
  readonly evidence: readonly TextEvidence[];
}
export interface CharacterConsequencePropagationAuditReport {
  readonly indexedImpacts: number;
  readonly indexedCharacters: number;
  readonly indexedChains: number;
  readonly excludedAmbiguousImpacts: number;
  readonly summaries: readonly CharacterConsequenceImpactSummary[];
  readonly chains: readonly CharacterConsequenceChain[];
  readonly signals: readonly CharacterConsequencePropagationSignal[];
  readonly limitations: readonly string[];
}
const IMPACT_KINDS: readonly CharacterImpactKind[] = [
  "benefits","harms","changes-goal","changes-belief","changes-relationship",
  "triggers-action","enables-action","blocks-action","changes-status","unknown"
];
const RELATIONS: readonly CharacterImpactRelation[] = ["direct","indirect","unknown"];
function requireId(value: unknown, label: string): asserts value is string {
  if (typeof value !== "string" || !value.trim() || value.length > 256) {
    throw new TypeError(label + " debe ser un identificador no vacío de hasta 256 caracteres.");
  }
}
function validateEvidence(item: CharacterConsequenceImpactInput, snapshot: DocumentSnapshot): void {
  const e = item.evidence;
  if (!e || typeof e !== "object" || e.projectId !== snapshot.projectId ||
      e.documentId !== snapshot.documentId || e.revision !== snapshot.revision ||
      !Number.isSafeInteger(e.start) || !Number.isSafeInteger(e.end) ||
      e.start < 0 || e.end <= e.start || e.end > snapshot.text.length ||
      e.excerpt !== snapshot.text.slice(e.start, e.end)) {
    throw new RangeError("La evidencia no coincide exactamente con el snapshot.");
  }
}
function makeSignal(
  reason: CharacterConsequencePropagationSignal["reason"],
  items: readonly CharacterConsequenceImpactInput[]
): CharacterConsequencePropagationSignal {
  return Object.freeze({
    reason,
    characterIds: Object.freeze([...new Set(items.flatMap(x =>
      [x.sourceCharacterId, x.targetCharacterId]))].sort()),
    itemIds: Object.freeze(items.map(x => x.impactId)),
    evidence: Object.freeze(items.map(x => Object.freeze({ ...x.evidence })))
  });
}
/**
 * Construye cadenas de repercusiones entre personajes a partir de vínculos de impacto
 * previamente anotados. No infiere que un acontecimiento causó otro.
 */
export function auditCharacterConsequencePropagation(
  input: CharacterConsequencePropagationAuditInput
): CharacterConsequencePropagationAuditReport {
  if (!input || typeof input !== "object") throw new TypeError("input es obligatorio.");
  requireId(input.requestId, "requestId");
  const snapshot = input.snapshot;
  if (!snapshot || typeof snapshot !== "object") throw new TypeError("snapshot es obligatorio.");
  requireId(snapshot.projectId, "snapshot.projectId");
  requireId(snapshot.documentId, "snapshot.documentId");
  if (!Number.isSafeInteger(snapshot.revision) || snapshot.revision < 0 ||
      typeof snapshot.text !== "string") throw new TypeError("snapshot inválido.");
  if (snapshot.text.length > MAX_CHARACTER_CONSEQUENCE_TEXT_UNITS) {
    throw new RangeError("El texto supera el límite de 2.000.000 unidades UTF-16.");
  }
  if (!Array.isArray(input.impacts) || input.impacts.length > MAX_CHARACTER_CONSEQUENCE_IMPACTS) {
    throw new RangeError("impacts debe contener hasta 10.000 elementos.");
  }
  const impacts = new Map<string, CharacterConsequenceImpactInput>();
  const seenImpactIds = new Set<string>();
  const ambiguousIds = new Set<string>();
  const ranges = new Set<string>();
  const characters = new Set<string>();
  let excludedAmbiguousImpacts = 0;
  for (const [index, impact] of input.impacts.entries()) {
    if (!impact || typeof impact !== "object") throw new TypeError("impacts[" + index + "] inválido.");
    requireId(impact.impactId, "impactId");
    requireId(impact.consequenceId, "consequenceId");
    requireId(impact.sourceEventId, "sourceEventId");
    requireId(impact.sourceCharacterId, "sourceCharacterId");
    requireId(impact.targetCharacterId, "targetCharacterId");
    requireId(impact.timelineId, "timelineId");
    if (!IMPACT_KINDS.includes(impact.impactKind) || !RELATIONS.includes(impact.relation)) {
      throw new TypeError("impactKind o relation no admitido.");
    }
    if (!Array.isArray(impact.parentImpactIds) || impact.parentImpactIds.length > 100) {
      throw new RangeError("parentImpactIds debe contener hasta 100 IDs.");
    }
    const parents = new Set<string>();
    for (const parentId of impact.parentImpactIds) {
      requireId(parentId, "parentImpactId");
      if (parentId === impact.impactId || parents.has(parentId)) {
        throw new RangeError("parentImpactIds contiene autorreferencia o duplicado.");
      }
      parents.add(parentId);
    }
    if (!Number.isSafeInteger(impact.chronologyOrder) || impact.chronologyOrder < 0) {
      throw new RangeError("chronologyOrder inválido.");
    }
    if (impact.status !== "supported" && impact.status !== "ambiguous") {
      throw new TypeError("status no admitido.");
    }
    if (seenImpactIds.has(impact.impactId)) throw new RangeError("impactId duplicado, incluso entre registros ambiguos y supported.");
    seenImpactIds.add(impact.impactId);
    validateEvidence(impact, snapshot);
    if (impact.status === "ambiguous") { excludedAmbiguousImpacts += 1; ambiguousIds.add(impact.impactId); continue; }
    const rangeKey = JSON.stringify([impact.evidence.start, impact.evidence.end]);
    if (ranges.has(rangeKey)) throw new RangeError("La evidencia está duplicada.");
    ranges.add(rangeKey);
    impacts.set(impact.impactId, impact);
    characters.add(impact.sourceCharacterId);
    characters.add(impact.targetCharacterId);
  }

  const signals: CharacterConsequencePropagationSignal[] = [];
  const children = new Map<string, CharacterConsequenceImpactInput[]>();
  const indegree = new Map<string, number>();
  const cycleChildren = new Map<string, CharacterConsequenceImpactInput[]>();
  const cycleIndegree = new Map<string, number>();
  for (const impact of impacts.values()) {
    indegree.set(impact.impactId, 0);
    cycleIndegree.set(impact.impactId, 0);
    for (const parentId of impact.parentImpactIds) {
      const parent = impacts.get(parentId);
      if (!parent) {
        if (!ambiguousIds.has(parentId)) signals.push(makeSignal("impact-references-missing-parent", [impact]));
        continue;
      }
      if (parent.timelineId !== impact.timelineId) {
        signals.push(makeSignal("impact-chain-crosses-timeline", [parent, impact]));
        continue;
      }
      if (parent.targetCharacterId !== impact.sourceCharacterId) {
        signals.push(makeSignal("impact-chain-crosses-character-identity", [parent, impact]));
        continue;
      }
      const cycleList = cycleChildren.get(parentId) ?? [];
      cycleList.push(impact);
      cycleChildren.set(parentId, cycleList);
      cycleIndegree.set(impact.impactId, (cycleIndegree.get(impact.impactId) ?? 0) + 1);
      if (parent.chronologyOrder === impact.chronologyOrder) {
        signals.push(makeSignal("impact-parent-chronology-unordered", [parent, impact]));
        continue;
      }
      if (parent.chronologyOrder > impact.chronologyOrder) {
        signals.push(makeSignal("impact-parent-is-not-chronologically-earlier", [parent, impact]));
        continue;
      }
      const list = children.get(parentId) ?? [];
      list.push(impact);
      children.set(parentId, list);
      indegree.set(impact.impactId, (indegree.get(impact.impactId) ?? 0) + 1);
    }
    if (impact.impactKind === "unknown" || impact.relation === "unknown") {
      signals.push(makeSignal("impact-effect-unclassified", [impact]));
    }
    if (impact.sourceCharacterId === impact.targetCharacterId) {
      signals.push(makeSignal("impact-source-and-target-are-same-character", [impact]));
    }
  }

  // Kahn's algorithm detects cycles without recursive traversal.
  const queue = [...impacts.values()].filter(x => cycleIndegree.get(x.impactId) === 0);
  for (let cursor = 0; cursor < queue.length; cursor += 1) {
    const current = queue[cursor];
    if (!current) continue;
    for (const child of cycleChildren.get(current.impactId) ?? []) {
      const next = (cycleIndegree.get(child.impactId) ?? 0) - 1;
      cycleIndegree.set(child.impactId, next);
      if (next === 0) queue.push(child);
    }
  }
  const cyclic = [...impacts.values()].filter(x => (cycleIndegree.get(x.impactId) ?? 0) > 0);
  const validQueue = [...impacts.values()].filter(x => indegree.get(x.impactId) === 0);
  const topological: CharacterConsequenceImpactInput[] = [];
  for (let cursor = 0; cursor < validQueue.length; cursor += 1) {
    const current = validQueue[cursor];
    if (!current) continue;
    topological.push(current);
    for (const child of children.get(current.impactId) ?? []) {
      const next = (indegree.get(child.impactId) ?? 0) - 1;
      indegree.set(child.impactId, next);
      if (next === 0) validQueue.push(child);
    }
  }
  if (cyclic.length) signals.push(makeSignal("impact-graph-cycle", cyclic));

  const depth = new Map<string, number>();
  for (const impact of topological) {
    const parentDepths = impact.parentImpactIds.flatMap(id => {
      const parent = impacts.get(id);
      return parent && parent.timelineId === impact.timelineId &&
        parent.targetCharacterId === impact.sourceCharacterId &&
        parent.chronologyOrder < impact.chronologyOrder && depth.has(id) ? [depth.get(id)!] : [];
    });
    depth.set(impact.impactId, parentDepths.length ? Math.max(...parentDepths) + 1 : 0);
  }

  const roots = [...impacts.values()].filter(x =>
    !x.parentImpactIds.some(id => impacts.has(id)));
  const chains: CharacterConsequenceChain[] = [];
  for (const root of roots) {
    const visited = new Set<string>();
    const chainItems: CharacterConsequenceImpactInput[] = [];
    const stack = [root];
    while (stack.length) {
      const current = stack.pop()!;
      if (visited.has(current.impactId)) continue;
      visited.add(current.impactId);
      chainItems.push(current);
      for (const child of children.get(current.impactId) ?? []) stack.push(child);
    }
    if (chainItems.length < 2) continue;
    chainItems.sort((a, b) => a.chronologyOrder - b.chronologyOrder || a.impactId.localeCompare(b.impactId));
    const terminal = chainItems.filter(x => !(children.get(x.impactId) ?? []).some(y => visited.has(y.impactId)));
    chains.push(Object.freeze({
      rootImpactId: root.impactId,
      terminalImpactIds: Object.freeze(terminal.map(x => x.impactId)),
      impactIds: Object.freeze(chainItems.map(x => x.impactId)),
      characterIds: Object.freeze([...new Set(chainItems.flatMap(x =>
        [x.sourceCharacterId, x.targetCharacterId]))]),
      depth: Math.max(...chainItems.map(x => depth.get(x.impactId) ?? 0))
    }));
  }

  const incoming = new Map<string, CharacterConsequenceImpactInput[]>();
  const outgoing = new Map<string, CharacterConsequenceImpactInput[]>();
  for (const impact of impacts.values()) {
    const ins = incoming.get(impact.targetCharacterId) ?? []; ins.push(impact); incoming.set(impact.targetCharacterId, ins);
    const outs = outgoing.get(impact.sourceCharacterId) ?? []; outs.push(impact); outgoing.set(impact.sourceCharacterId, outs);
    if (!(children.get(impact.impactId) ?? []).length && impact.relation !== "unknown") {
      // A terminal impact is normal; no signal is emitted merely because propagation stops.
    }
  }
  const summaries = [...characters].sort().map(characterId => {
    const ins = incoming.get(characterId) ?? [], outs = outgoing.get(characterId) ?? [];
    return Object.freeze({
      characterId, incomingImpactCount: ins.length, outgoingImpactCount: outs.length,
      directIncoming: ins.filter(x => x.relation === "direct").length,
      indirectIncoming: ins.filter(x => x.relation === "indirect").length,
      benefits: ins.filter(x => x.impactKind === "benefits").length,
      harms: ins.filter(x => x.impactKind === "harms").length,
      goalChanges: ins.filter(x => x.impactKind === "changes-goal").length,
      beliefChanges: ins.filter(x => x.impactKind === "changes-belief").length,
      relationshipChanges: ins.filter(x => x.impactKind === "changes-relationship").length,
      actionTriggers: ins.filter(x => x.impactKind === "triggers-action").length,
      actionEnablers: ins.filter(x => x.impactKind === "enables-action").length,
      actionBlocks: ins.filter(x => x.impactKind === "blocks-action").length,
      distinctSources: Object.freeze([...new Set(ins.map(x => x.sourceCharacterId))].sort()),
      distinctTargets: Object.freeze([...new Set(outs.map(x => x.targetCharacterId))].sort()),
      maxPropagationDepth: Math.max(0, ...ins.map(x => depth.get(x.impactId) ?? 0))
    });
  });
  signals.sort((a, b) => a.reason.localeCompare(b.reason) ||
    a.itemIds.join("|").localeCompare(b.itemIds.join("|")));
  chains.sort((a, b) => a.rootImpactId.localeCompare(b.rootImpactId));
  return Object.freeze({
    indexedImpacts: impacts.size, indexedCharacters: characters.size,
    indexedChains: chains.length, excludedAmbiguousImpacts,
    summaries: Object.freeze(summaries), chains: Object.freeze(chains),
    signals: Object.freeze(signals),
    limitations: Object.freeze([
      "Los impactos, sus fuentes, los personajes afectados y las relaciones de propagación proceden de anotaciones previas.",
      "Una cadena enlazada no demuestra causalidad real; conserva únicamente relaciones explícitas aportadas por la fuente.",
      "La ausencia de un impacto registrado no demuestra que un personaje no haya sido afectado.",
      "Los vínculos entre líneas temporales distintas no se integran en una misma cadena.",
      "Un impacto progenitor y otro derivado con el mismo chronologyOrder no establecen precedencia: se excluyen de la cadena y se informan como orden indeterminado, no como inversión temporal.",
      "Las cadenas con ciclos o referencias incompletas requieren revisión y no deben interpretarse como secuencias causales confirmadas.",
      "Los elementos ambiguos se excluyen; toda evidencia debe coincidir exactamente con el snapshot.",
      "No modifica el manuscrito y solo debe ejecutarse por petición explícita del usuario."
    ])
  });
}
