import type { DocumentSnapshot, TextEvidence } from "./contracts.js";
import type { CharacterGoalInput } from "./character-goal-decision-audit.js";
import type { CharacterMotivationReferenceInput } from "./character-motivation-audit.js";

export const CHARACTER_MOTIVATION_GOAL_ALIGNMENT_AUDIT_VERSION = "0.1.0" as const;
export const MAX_CHARACTER_MOTIVATION_GOAL_LINKS = 10_000;
const MOTIVATION_PHASES = ["initial","reaffirmed","challenged","changed","abandoned","fulfilled","unknown"] as const;
const GOAL_PHASES = ["established","pursued","challenged","changed","fulfilled","abandoned","paused","resumed","unknown"] as const;

export interface CharacterMotivationGoalLinkInput {
  readonly characterId: string;
  readonly goalId: string;
  readonly motivationId: string;
  readonly status: "supported" | "ambiguous";
}
export interface CharacterMotivationGoalAlignmentAuditInput {
  readonly requestId: string;
  readonly snapshot: DocumentSnapshot;
  readonly goals: readonly CharacterGoalInput[];
  readonly motivations: readonly CharacterMotivationReferenceInput[];
  /** Enlaces explícitos aportados por la fuente; nunca se deducen por similitud. */
  readonly links: readonly CharacterMotivationGoalLinkInput[];
}
export interface CharacterMotivationGoalAlignmentSignal {
  readonly reason: "motivation-abandoned-goal-still-active" | "motivation-fulfilled-goal-still-active" |
    "motivation-goal-link-unresolved" | "motivation-goal-character-mismatch";
  readonly characterId: string;
  readonly goalId: string;
  readonly motivationId: string;
  readonly evidence: readonly TextEvidence[];
}
export interface CharacterMotivationGoalAlignmentReport {
  readonly checkedLinks: number;
  readonly excludedAmbiguousLinks: number;
  readonly signals: readonly CharacterMotivationGoalAlignmentSignal[];
  readonly limitations: readonly string[];
}
function requireId(value: unknown, label: string): asserts value is string {
  if (typeof value !== "string" || !value.trim() || value.length > 256) {
    throw new TypeError(label + " debe ser un identificador no vacío de hasta 256 caracteres.");
  }
}
function validEvidence(e: TextEvidence, snapshot: DocumentSnapshot): boolean {
  return Boolean(e && e.projectId === snapshot.projectId && e.documentId === snapshot.documentId &&
    e.revision === snapshot.revision && Number.isSafeInteger(e.start) &&
    Number.isSafeInteger(e.end) && e.start >= 0 && e.end > e.start &&
    e.end <= snapshot.text.length && e.excerpt === snapshot.text.slice(e.start, e.end));
}
/**
 * Contrasta estados de objetivo y motivación solo cuando la fuente proporciona un enlace explícito.
 * La salida solicita revisión; no declara incoherencia narrativa.
 */
export function auditCharacterMotivationGoalAlignment(
  input: CharacterMotivationGoalAlignmentAuditInput
): CharacterMotivationGoalAlignmentReport {
  if (!input || typeof input !== "object") throw new TypeError("input es obligatorio.");
  requireId(input.requestId, "requestId");
  const s = input.snapshot;
  if (!s || typeof s !== "object" || typeof s.text !== "string" ||
      !Number.isSafeInteger(s.revision) || s.revision < 0) throw new TypeError("snapshot inválido.");
  requireId(s.projectId, "snapshot.projectId");
  requireId(s.documentId, "snapshot.documentId");
  if (!Array.isArray(input.goals) || !Array.isArray(input.motivations) ||
      !Array.isArray(input.links) || input.links.length > MAX_CHARACTER_MOTIVATION_GOAL_LINKS) {
    throw new RangeError("goals, motivations y links deben ser arrays; links admite hasta 10.000.");
  }
  const goals = new Map<string, CharacterGoalInput>();
  for (const [i, g] of input.goals.entries()) {
    requireId(g.goalId, "goals[" + i + "].goalId");
    requireId(g.characterId, "goals[" + i + "].characterId");
    if (!GOAL_PHASES.includes(g.phase)) throw new TypeError("goals[" + i + "].phase no admitida.");
    if (g.status !== "supported" && g.status !== "ambiguous") throw new TypeError("goals[" + i + "].status no admitido.");
    if (!validEvidence(g.evidence, s)) throw new RangeError("Evidencia de objetivo no coincide con snapshot.");
    if (g.status === "supported") {
      if (goals.has(g.goalId)) throw new RangeError("goalId duplicado.");
      goals.set(g.goalId, g);
    }
  }
  const motivations = new Map<string, CharacterMotivationReferenceInput[]>();
  for (const [i, m] of input.motivations.entries()) {
    requireId(m.characterId, "motivations[" + i + "].characterId");
    requireId(m.motivationId, "motivations[" + i + "].motivationId");
    if (!MOTIVATION_PHASES.includes(m.phase)) throw new TypeError("motivations[" + i + "].phase no admitida.");
    if (m.status !== "supported" && m.status !== "ambiguous") throw new TypeError("motivations[" + i + "].status no admitido.");
    if (!validEvidence(m.evidence, s)) throw new RangeError("Evidencia de motivación no coincide con snapshot.");
    if (m.status !== "supported") continue;
    const key = JSON.stringify([m.characterId, m.motivationId]);
    const list = motivations.get(key) ?? [];
    list.push(m);
    motivations.set(key, list);
  }
  for (const list of motivations.values()) list.sort((a,b) =>
    a.evidence.start - b.evidence.start || a.evidence.end - b.evidence.end);
  const signals: CharacterMotivationGoalAlignmentSignal[] = [];
  const seen = new Set<string>();
  let excludedAmbiguousLinks = 0;
  let checkedLinks = 0;
  for (const [i, link] of input.links.entries()) {
    requireId(link.characterId, "links[" + i + "].characterId");
    requireId(link.goalId, "links[" + i + "].goalId");
    requireId(link.motivationId, "links[" + i + "].motivationId");
    if (link.status !== "supported" && link.status !== "ambiguous") throw new TypeError("link.status no admitido.");
    const identity = JSON.stringify([link.characterId, link.goalId, link.motivationId]);
    if (seen.has(identity)) throw new RangeError("Enlace personaje/objetivo/motivación duplicado.");
    seen.add(identity);
    if (link.status === "ambiguous") { excludedAmbiguousLinks += 1; continue; }
    const goal = goals.get(link.goalId);
    const refs = motivations.get(JSON.stringify([link.characterId, link.motivationId]));
    if (!goal || !refs || refs.length === 0) {
      signals.push(Object.freeze({ reason:"motivation-goal-link-unresolved", characterId:link.characterId,
        goalId:link.goalId, motivationId:link.motivationId,
        evidence:Object.freeze(goal ? [goal.evidence] : refs?.length ? [refs[refs.length-1]!.evidence] : []) }));
      continue;
    }
    if (goal.characterId !== link.characterId) {
      signals.push(Object.freeze({ reason:"motivation-goal-character-mismatch", characterId:link.characterId,
        goalId:link.goalId, motivationId:link.motivationId,
        evidence:Object.freeze([goal.evidence, refs[refs.length-1]!.evidence]) }));
      continue;
    }
    // Solo compara la referencia de motivación más reciente situada estrictamente antes del pasaje del objetivo.
    const applicable = refs.filter(ref => ref.evidence.start < goal.evidence.start);
    const current = applicable[applicable.length - 1];
    if (!current) continue;
    checkedLinks += 1;
    let reason: CharacterMotivationGoalAlignmentSignal["reason"] | undefined;
    if (current.phase === "abandoned" && ["established","pursued","challenged","resumed"].includes(goal.phase)) {
      reason = "motivation-abandoned-goal-still-active";
    } else if (current.phase === "fulfilled" && ["established","pursued","challenged","resumed"].includes(goal.phase)) {
      reason = "motivation-fulfilled-goal-still-active";
    }
    if (reason) signals.push(Object.freeze({ reason, characterId:link.characterId, goalId:link.goalId,
      motivationId:link.motivationId, evidence:Object.freeze([current.evidence, goal.evidence]) }));
  }
  signals.sort((a,b) => a.reason.localeCompare(b.reason) ||
    a.characterId.localeCompare(b.characterId) || a.goalId.localeCompare(b.goalId));
  return Object.freeze({ checkedLinks, excludedAmbiguousLinks, signals:Object.freeze(signals),
    limitations:Object.freeze([
      "Los enlaces entre motivación y objetivo deben ser explícitos y proceden de la fuente; no se infieren por nombres ni similitud textual.",
      "Solo se compara la última referencia de motivación situada estrictamente antes del pasaje del objetivo, según offsets del snapshot; esto no equivale necesariamente a cronología diegética.",
      "Un objetivo aparentemente activo tras una motivación abandonada o cumplida puede reflejar subobjetivos, ironía, cambio de alcance o anotaciones desfasadas; la señal exige revisión.",
      "No se comparan estados cuando no existe una referencia de motivación anterior al pasaje del objetivo.",
      "Los enlaces ambiguos se excluyen y los elementos ambiguos de origen no se usan como evidencia.",
      "Este módulo no extrae entidades, motivaciones u objetivos y no modifica el manuscrito."
    ]) });
}
