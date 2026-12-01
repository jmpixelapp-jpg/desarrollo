import type { DocumentSnapshot, TextEvidence } from "./contracts.js";

export const CHARACTER_GOAL_DECISION_AUDIT_VERSION = "0.4.0" as const;
export const MAX_CHARACTER_GOAL_DECISION_ITEMS = 10_000;
export const MAX_CHARACTER_GOAL_DECISION_TEXT_UNITS = 2_000_000;

export type CharacterGoalPhase =
  | "established" | "pursued" | "challenged" | "changed" | "fulfilled"
  | "abandoned" | "paused" | "resumed" | "unknown";
export type CharacterGoalExpectation = "expected-outcome" | "optional-outcome" | "unknown";
export type CharacterDecisionAlignment =
  | "supports-goal" | "conflicts-with-goal" | "abandons-goal" | "unrelated" | "unknown";
export type CharacterConsequenceEffect =
  | "advances-goal" | "blocks-goal" | "changes-goal" | "unrelated" | "unknown";

export interface CharacterGoalInput {
  readonly goalId: string;
  readonly characterId: string;
  readonly timelineId: string;
  readonly phase: CharacterGoalPhase;
  readonly expectation: CharacterGoalExpectation;
  readonly status: "supported" | "ambiguous";
  readonly chronologyOrder: number;
  readonly evidence: TextEvidence;
}
export interface CharacterDecisionInput {
  readonly decisionId: string;
  readonly characterId: string;
  readonly timelineId: string;
  readonly goalId?: string;
  readonly alignment: CharacterDecisionAlignment;
  readonly consequenceIds: readonly string[];
  readonly consequenceExpected: boolean;
  readonly status: "supported" | "ambiguous";
  readonly chronologyOrder: number;
  readonly evidence: TextEvidence;
}
export interface CharacterConsequenceInput {
  readonly consequenceId: string;
  readonly characterId: string;
  readonly timelineId: string;
  readonly decisionIds: readonly string[];
  readonly goalId?: string;
  readonly effect: CharacterConsequenceEffect;
  readonly status: "supported" | "ambiguous";
  readonly chronologyOrder: number;
  readonly evidence: TextEvidence;
}
export interface CharacterGoalDecisionAuditInput {
  readonly requestId: string;
  readonly snapshot: DocumentSnapshot;
  readonly coverage: "complete-document" | "partial";
  readonly goals: readonly CharacterGoalInput[];
  readonly decisions: readonly CharacterDecisionInput[];
  readonly consequences: readonly CharacterConsequenceInput[];
}
export interface CharacterGoalDecisionSignal {
  readonly reason:
    | "decision-conflicts-with-stated-goal"
    | "decision-abandons-stated-goal"
    | "decision-without-expected-consequence"
    | "consequence-without-linked-decision"
    | "consequence-linked-to-another-character"
    | "goal-fulfilled-without-linked-outcome"
    | "expected-goal-outcome-not-observed"
    | "decision-consequence-order-inconsistent"
    | "decision-consequence-chronology-unordered"
    | "goal-link-unresolved"
    | "goal-outcome-chronology-unordered";
  readonly characterId: string;
  readonly timelineId: string;
  readonly itemIds: readonly string[];
  readonly evidence: readonly TextEvidence[];
}
export interface CharacterGoalDecisionSummary {
  readonly characterId: string;
  readonly timelineId: string;
  readonly goalCount: number;
  readonly decisionCount: number;
  readonly consequenceCount: number;
  readonly decisionsAligned: number;
  readonly decisionsInConflict: number;
  readonly decisionsAbandoningGoals: number;
  readonly goalsFulfilled: number;
  readonly goalsAbandoned: number;
  readonly goalsPaused: number;
  readonly goalsResumed: number;
  readonly goalsEstablished: number;
  readonly goalsPursued: number;
  readonly goalsChallenged: number;
  readonly goalsChanged: number;
  readonly goalsUnknown: number;
  readonly linkedConsequences: number;
}
export interface CharacterGoalDecisionAuditReport {
  readonly indexedGoals: number;
  readonly indexedDecisions: number;
  readonly indexedConsequences: number;
  readonly indexedCharacters: number;
  readonly excludedAmbiguousItems: number;
  readonly summaries: readonly CharacterGoalDecisionSummary[];
  readonly signals: readonly CharacterGoalDecisionSignal[];
  readonly limitations: readonly string[];
}
const GOAL_PHASES: readonly CharacterGoalPhase[] = [
  "established", "pursued", "challenged", "changed", "fulfilled", "abandoned",
  "paused", "resumed", "unknown"
];
const EXPECTATIONS: readonly CharacterGoalExpectation[] = [
  "expected-outcome", "optional-outcome", "unknown"
];
const ALIGNMENTS: readonly CharacterDecisionAlignment[] = [
  "supports-goal", "conflicts-with-goal", "abandons-goal", "unrelated", "unknown"
];
const EFFECTS: readonly CharacterConsequenceEffect[] = [
  "advances-goal", "blocks-goal", "changes-goal", "unrelated", "unknown"
];
type Item = CharacterGoalInput | CharacterDecisionInput | CharacterConsequenceInput;
function requireId(value: unknown, label: string): asserts value is string {
  if (typeof value !== "string" || !value.trim() || value.length > 256) {
    throw new TypeError(label + " debe ser un identificador no vacío de hasta 256 caracteres.");
  }
}
function validateBase(item: Item, snapshot: DocumentSnapshot, label: string): void {
  requireId(item.characterId, label + ".characterId");
  requireId(item.timelineId, label + ".timelineId");
  if (!Number.isSafeInteger(item.chronologyOrder) || item.chronologyOrder < 0) {
    throw new RangeError(label + ".chronologyOrder debe ser entero seguro no negativo.");
  }
  if (item.status !== "supported" && item.status !== "ambiguous") {
    throw new TypeError(label + ".status no admitido.");
  }
  const evidence = item.evidence;
  if (!evidence || typeof evidence !== "object" ||
      evidence.projectId !== snapshot.projectId || evidence.documentId !== snapshot.documentId ||
      evidence.revision !== snapshot.revision ||
      !Number.isSafeInteger(evidence.start) || !Number.isSafeInteger(evidence.end) ||
      evidence.start < 0 || evidence.end <= evidence.start ||
      evidence.end > snapshot.text.length ||
      evidence.excerpt !== snapshot.text.slice(evidence.start, evidence.end)) {
    throw new RangeError(label + ".evidence no coincide exactamente con el snapshot.");
  }
}
function signal(
  reason: CharacterGoalDecisionSignal["reason"],
  item: Item,
  related: readonly Item[]
): CharacterGoalDecisionSignal {
  return Object.freeze({
    reason, characterId: item.characterId, timelineId: item.timelineId,
    itemIds: Object.freeze(related.map(value => {
      if ("decisionId" in value) return value.decisionId;
      if ("consequenceId" in value) return value.consequenceId;
      return value.goalId;
    })),
    evidence: Object.freeze(related.map(value => Object.freeze({ ...value.evidence })))
  });
}
/**
 * Cruza objetivos, decisiones y consecuencias previamente anotados.
 * No vuelve a extraer motivaciones, acciones o causalidad ni juzga la intención del autor.
 */
export function auditCharacterGoalsDecisionsAndConsequences(
  input: CharacterGoalDecisionAuditInput
): CharacterGoalDecisionAuditReport {
  if (!input || typeof input !== "object") throw new TypeError("input es obligatorio.");
  requireId(input.requestId, "requestId");
  const snapshot = input.snapshot;
  if (!snapshot || typeof snapshot !== "object") throw new TypeError("snapshot es obligatorio.");
  requireId(snapshot.projectId, "snapshot.projectId");
  requireId(snapshot.documentId, "snapshot.documentId");
  if (!Number.isSafeInteger(snapshot.revision) || snapshot.revision < 0 ||
      typeof snapshot.text !== "string") throw new TypeError("snapshot inválido.");
  if (snapshot.text.length > MAX_CHARACTER_GOAL_DECISION_TEXT_UNITS) {
    throw new RangeError("El texto supera el límite de 2.000.000 unidades UTF-16.");
  }
  if (input.coverage !== "complete-document" && input.coverage !== "partial") {
    throw new TypeError("coverage debe ser complete-document o partial.");
  }
  const collections = [
    ["goals", input.goals], ["decisions", input.decisions], ["consequences", input.consequences]
  ] as const;
  let total = 0;
  for (const [label, collection] of collections) {
    if (!Array.isArray(collection)) throw new TypeError(label + " debe ser un array.");
    total += collection.length;
  }
  if (total > MAX_CHARACTER_GOAL_DECISION_ITEMS) {
    throw new RangeError("La suma de objetivos, decisiones y consecuencias no puede superar 10.000.");
  }
  const goals = new Map<string, CharacterGoalInput>();
  const decisions = new Map<string, CharacterDecisionInput>();
  const consequences = new Map<string, CharacterConsequenceInput>();
  const ranges = new Set<string>();
  const characters = new Set<string>();
  let excludedAmbiguousItems = 0;
  const addRange = (item: Item): void => {
    const key = JSON.stringify([item.evidence.start, item.evidence.end]);
    if (ranges.has(key)) throw new RangeError("La evidencia está duplicada entre elementos.");
    ranges.add(key);
  };
  for (const [index, goal] of input.goals.entries()) {
    if (!goal || typeof goal !== "object") throw new TypeError("goal inválido.");
    requireId(goal.goalId, "goalId");
    validateBase(goal, snapshot, "goals[" + index + "]");
    if (!GOAL_PHASES.includes(goal.phase)) throw new TypeError("goal.phase no admitida.");
    if (!EXPECTATIONS.includes(goal.expectation)) throw new TypeError("goal.expectation no admitida.");
    if (goal.status === "ambiguous") { excludedAmbiguousItems += 1; continue; }
    if (goals.has(goal.goalId)) throw new RangeError("goalId duplicado.");
    addRange(goal); goals.set(goal.goalId, Object.freeze({ ...goal, evidence: Object.freeze({ ...goal.evidence }) }));
    characters.add(goal.characterId);
  }
  for (const [index, decision] of input.decisions.entries()) {
    if (!decision || typeof decision !== "object") throw new TypeError("decision inválida.");
    requireId(decision.decisionId, "decisionId");
    if (decision.goalId !== undefined) requireId(decision.goalId, "decision.goalId");
    validateBase(decision, snapshot, "decisions[" + index + "]");
    if (!ALIGNMENTS.includes(decision.alignment)) throw new TypeError("decision.alignment no admitido.");
    if (typeof decision.consequenceExpected !== "boolean") throw new TypeError("consequenceExpected debe ser booleano.");
    if (!Array.isArray(decision.consequenceIds) || decision.consequenceIds.length > 100) {
      throw new RangeError("decision.consequenceIds debe contener hasta 100 IDs.");
    }
    const linked = new Set<string>();
    for (const id of decision.consequenceIds) {
      requireId(id, "decision.consequenceId");
      if (linked.has(id)) throw new RangeError("consequenceId duplicado en una decisión.");
      linked.add(id);
    }
    if (decision.status === "ambiguous") { excludedAmbiguousItems += 1; continue; }
    if (decisions.has(decision.decisionId)) throw new RangeError("decisionId duplicado.");
    addRange(decision); decisions.set(decision.decisionId,
      Object.freeze({ ...decision, consequenceIds: Object.freeze([...decision.consequenceIds]),
        evidence: Object.freeze({ ...decision.evidence }) }));
    characters.add(decision.characterId);
  }
  for (const [index, consequence] of input.consequences.entries()) {
    if (!consequence || typeof consequence !== "object") throw new TypeError("consequence inválida.");
    requireId(consequence.consequenceId, "consequenceId");
    if (consequence.goalId !== undefined) requireId(consequence.goalId, "consequence.goalId");
    validateBase(consequence, snapshot, "consequences[" + index + "]");
    if (!EFFECTS.includes(consequence.effect)) throw new TypeError("consequence.effect no admitido.");
    if (!Array.isArray(consequence.decisionIds) || consequence.decisionIds.length > 100) {
      throw new RangeError("consequence.decisionIds debe contener hasta 100 IDs.");
    }
    const linked = new Set<string>();
    for (const id of consequence.decisionIds) {
      requireId(id, "consequence.decisionId");
      if (linked.has(id)) throw new RangeError("decisionId duplicado en una consecuencia.");
      linked.add(id);
    }
    if (consequence.status === "ambiguous") { excludedAmbiguousItems += 1; continue; }
    if (consequences.has(consequence.consequenceId)) throw new RangeError("consequenceId duplicado.");
    addRange(consequence); consequences.set(consequence.consequenceId,
      Object.freeze({ ...consequence, decisionIds: Object.freeze([...consequence.decisionIds]),
        evidence: Object.freeze({ ...consequence.evidence }) }));
    characters.add(consequence.characterId);
  }
  const signals: CharacterGoalDecisionSignal[] = [];
  for (const decision of decisions.values()) {
    const goal = decision.goalId ? goals.get(decision.goalId) : undefined;
    if (decision.goalId && !goal) {
      signals.push(signal("goal-link-unresolved", decision, [decision]));
    } else if (goal && (goal.characterId !== decision.characterId || goal.timelineId !== decision.timelineId)) {
      signals.push(signal("goal-link-unresolved", decision, [goal, decision]));
    } else if (goal && decision.alignment === "conflicts-with-goal") {
      signals.push(signal("decision-conflicts-with-stated-goal", decision, [goal, decision]));
    } else if (goal && decision.alignment === "abandons-goal") {
      signals.push(signal("decision-abandons-stated-goal", decision, [goal, decision]));
    }
    if (decision.consequenceExpected && input.coverage === "complete-document" &&
        decision.consequenceIds.length === 0) {
      signals.push(signal("decision-without-expected-consequence", decision, [decision]));
    }
    for (const id of decision.consequenceIds) {
      const consequence = consequences.get(id);
      if (!consequence) {
        signals.push(signal("goal-link-unresolved", decision, [decision]));
      } else if (consequence.characterId !== decision.characterId ||
          consequence.timelineId !== decision.timelineId ||
          !consequence.decisionIds.includes(decision.decisionId)) {
        signals.push(signal("goal-link-unresolved", decision, [decision, consequence]));
      } else if (consequence.chronologyOrder < decision.chronologyOrder) {
        signals.push(signal("decision-consequence-order-inconsistent", decision, [decision, consequence]));
      } else if (consequence.chronologyOrder === decision.chronologyOrder) {
        signals.push(signal("decision-consequence-chronology-unordered", decision, [decision, consequence]));
      }
    }
  }
  for (const consequence of consequences.values()) {
    if (consequence.decisionIds.length === 0) {
      signals.push(signal("consequence-without-linked-decision", consequence, [consequence]));
      continue;
    }
    let hasValidDecision = false;
    let hasUnorderedDecision = false;
    for (const id of consequence.decisionIds) {
      const decision = decisions.get(id);
      if (!decision) {
        signals.push(signal("goal-link-unresolved", consequence, [consequence]));
        continue;
      }
      if (decision.characterId !== consequence.characterId || decision.timelineId !== consequence.timelineId) {
        signals.push(signal("consequence-linked-to-another-character", consequence, [decision, consequence]));
        continue;
      }
      if (decision.chronologyOrder < consequence.chronologyOrder &&
          decision.consequenceIds.includes(consequence.consequenceId)) hasValidDecision = true;
      else if (decision.chronologyOrder === consequence.chronologyOrder &&
          decision.consequenceIds.includes(consequence.consequenceId)) hasUnorderedDecision = true;
    }
    if (!hasValidDecision && !hasUnorderedDecision &&
        consequence.decisionIds.some(id => decisions.has(id))) {
      signals.push(signal("goal-link-unresolved", consequence, [consequence]));
    }
    if (consequence.goalId) {
      const goal = goals.get(consequence.goalId);
      if (!goal || goal.characterId !== consequence.characterId || goal.timelineId !== consequence.timelineId) {
        signals.push(signal("goal-link-unresolved", consequence, [consequence]));
      }
    }
  }
  for (const goal of goals.values()) {
    const relatedConsequences = [...consequences.values()].filter(item =>
      item.goalId === goal.goalId && item.characterId === goal.characterId &&
      item.timelineId === goal.timelineId);
    const advancingOutcomes = relatedConsequences.filter(item => item.effect === "advances-goal");
    const laterOutcomes = advancingOutcomes.filter(item => item.chronologyOrder > goal.chronologyOrder);
    const unorderedOutcomes = advancingOutcomes.filter(item => item.chronologyOrder === goal.chronologyOrder);
    if (unorderedOutcomes.length > 0) {
      signals.push(signal("goal-outcome-chronology-unordered", goal, [goal, ...unorderedOutcomes]));
    }
    if (goal.phase === "fulfilled" && laterOutcomes.length === 0 && unorderedOutcomes.length === 0) {
      signals.push(signal("goal-fulfilled-without-linked-outcome", goal, [goal]));
    }
    if (input.coverage === "complete-document" && goal.expectation === "expected-outcome" &&
        !["fulfilled", "abandoned"].includes(goal.phase) && laterOutcomes.length === 0 &&
        unorderedOutcomes.length === 0) {
      signals.push(signal("expected-goal-outcome-not-observed", goal, [goal]));
    }
  }
  const groupKeys = new Set<string>();
  for (const item of [...goals.values(), ...decisions.values(), ...consequences.values()]) {
    groupKeys.add(JSON.stringify([item.characterId, item.timelineId]));
  }
  const summaries = [...groupKeys].map(key => {
    const [characterId, timelineId] = JSON.parse(key) as [string, string];
    const g = [...goals.values()].filter(x => x.characterId === characterId && x.timelineId === timelineId);
    const d = [...decisions.values()].filter(x => x.characterId === characterId && x.timelineId === timelineId);
    const c = [...consequences.values()].filter(x => x.characterId === characterId && x.timelineId === timelineId);
    return Object.freeze({
      characterId, timelineId, goalCount: g.length, decisionCount: d.length,
      consequenceCount: c.length, decisionsAligned: d.filter(x => x.alignment === "supports-goal").length,
      decisionsInConflict: d.filter(x => x.alignment === "conflicts-with-goal").length,
      decisionsAbandoningGoals: d.filter(x => x.alignment === "abandons-goal").length,
      goalsFulfilled: g.filter(x => x.phase === "fulfilled").length,
      goalsAbandoned: g.filter(x => x.phase === "abandoned").length,
      goalsPaused: g.filter(x => x.phase === "paused").length,
      goalsResumed: g.filter(x => x.phase === "resumed").length,
      goalsEstablished: g.filter(x => x.phase === "established").length,
      goalsPursued: g.filter(x => x.phase === "pursued").length,
      goalsChallenged: g.filter(x => x.phase === "challenged").length,
      goalsChanged: g.filter(x => x.phase === "changed").length,
      goalsUnknown: g.filter(x => x.phase === "unknown").length,
      linkedConsequences: c.filter(x => x.decisionIds.some(id => decisions.has(id))).length
    });
  }).sort((a, b) => a.characterId.localeCompare(b.characterId) || a.timelineId.localeCompare(b.timelineId));
  signals.sort((a, b) => a.reason.localeCompare(b.reason) ||
    a.characterId.localeCompare(b.characterId) || a.timelineId.localeCompare(b.timelineId));
  return Object.freeze({
    indexedGoals: goals.size, indexedDecisions: decisions.size,
    indexedConsequences: consequences.size, indexedCharacters: characters.size,
    excludedAmbiguousItems, summaries: Object.freeze(summaries),
    signals: Object.freeze(signals),
    limitations: Object.freeze([
      "Objetivos, fases, decisiones, alineación, consecuencias y enlaces proceden de anotaciones previas; no se infieren del texto.",
      "Una decisión contraria al objetivo puede ser deliberada, estratégica, irónica o revelar un cambio interno; requiere revisión contextual.",
      "La ausencia de consecuencia u outcome solo se señala bajo cobertura completa y expectativas explícitas cuando corresponde.",
      "Los enlaces no demuestran causalidad; describen asociaciones anotadas por la fuente.",
      "No se juzga la calidad de la motivación, la moralidad de una decisión ni la satisfacción artística de un desenlace.",
      "Los elementos ambiguos se excluyen; la evidencia debe coincidir exactamente con el snapshot y la revisión.",
      "No modifica el manuscrito y solo se ejecuta por petición explícita del usuario."
    ])
  });
}
