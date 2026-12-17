/**
 * COMPRENSIÓN-30 — evidence-grounded character knowledge ledger.
 *
 * This is an explicit, auditable memory layer alongside the recurrent encoder.
 * It does not infer facts: it stores attributed knowledge claims with the
 * evidence and narrative time at which each character could have acquired them.
 */
export type NarrativeKnowledgeStance = "knows" | "believes" | "suspects" | "rejects";
export type NarrativeKnowledgeChannel = "witnessed" | "told" | "read" | "inferred";

export interface NarrativeKnowledgeRecord {
  readonly id: string;
  readonly workId: string;
  readonly characterId: string;
  readonly propositionId: string;
  readonly proposition: string;
  readonly stance: NarrativeKnowledgeStance;
  /** Narrative position where the character acquired this knowledge. */
  readonly acquiredAtSequenceIndex: number;
  /** Narrative position of the supporting evidence; it cannot be in the future. */
  readonly evidenceSequenceIndex: number;
  readonly evidenceId: string;
  readonly channel: NarrativeKnowledgeChannel;
  /** Required for information explicitly communicated by another character. */
  readonly sourceCharacterId?: string;
  /** Calibrated confidence supplied by an upstream evidence adjudicator. */
  readonly confidence: number;
}

export interface NarrativeKnowledgeConflict {
  readonly workId: string;
  readonly characterId: string;
  readonly propositionId: string;
  readonly proposition: string;
  readonly earlier: NarrativeKnowledgeRecord;
  readonly later: NarrativeKnowledgeRecord;
  readonly status: "unresolved-opposing-attributions";
}

const STANCES = new Set<NarrativeKnowledgeStance>(["knows", "believes", "suspects", "rejects"]);
const CHANNELS = new Set<NarrativeKnowledgeChannel>(["witnessed", "told", "read", "inferred"]);
const NEGATIVE_STANCES = new Set<NarrativeKnowledgeStance>(["rejects"]);

function requireCanonical(value: unknown, field: string): asserts value is string {
  if (typeof value !== "string" || value.length === 0 || value.trim() !== value) {
    throw new TypeError(field + " debe ser una cadena canónica no vacía.");
  }
}
function requireIndex(value: unknown, field: string): asserts value is number {
  if (!Number.isSafeInteger(value) || (value as number) < 0) {
    throw new TypeError(field + " debe ser un índice narrativo entero no negativo.");
  }
}
function freezeRecord(record: NarrativeKnowledgeRecord): NarrativeKnowledgeRecord {
  return Object.freeze({ ...record });
}

/**
 * Append-only immutable character knowledge ledger.
 *
 * A later correction never erases an earlier belief. Queries are time-bounded,
 * and opposing attributions are surfaced rather than silently reconciled.
 */
export class NarrativeCharacterKnowledgeLedger {
  readonly #records: readonly NarrativeKnowledgeRecord[];

  constructor(records: readonly NarrativeKnowledgeRecord[] = []) {
    if (!Array.isArray(records)) throw new TypeError("Los registros de conocimiento deben ser una lista.");
    const ids = new Set<string>();
    const propositionText = new Map<string, string>();
    const copied: NarrativeKnowledgeRecord[] = [];
    for (const record of records) {
      this.#validate(record);
      if (ids.has(record.id)) throw new TypeError("ID de conocimiento duplicado: " + record.id);
      ids.add(record.id);
      const key = record.workId + "\u0000" + record.propositionId;
      const knownText = propositionText.get(key);
      if (knownText !== undefined && knownText !== record.proposition) {
        throw new TypeError("Un propositionId no puede identificar proposiciones distintas.");
      }
      propositionText.set(key, record.proposition);
      copied.push(freezeRecord(record));
    }
    copied.sort((a, b) => a.acquiredAtSequenceIndex - b.acquiredAtSequenceIndex ||
      a.evidenceSequenceIndex - b.evidenceSequenceIndex || a.id.localeCompare(b.id));
    this.#records = Object.freeze(copied);
  }

  #validate(record: NarrativeKnowledgeRecord): void {
    if (!record || typeof record !== "object") throw new TypeError("Registro de conocimiento inválido.");
    for (const [value, field] of [
      [record.id, "id"], [record.workId, "workId"], [record.characterId, "characterId"],
      [record.propositionId, "propositionId"], [record.proposition, "proposition"],
      [record.evidenceId, "evidenceId"]
    ] as const) requireCanonical(value, field);
    if (!STANCES.has(record.stance)) throw new TypeError("Postura epistémica no admitida.");
    if (!CHANNELS.has(record.channel)) throw new TypeError("Canal de adquisición no admitido.");
    requireIndex(record.acquiredAtSequenceIndex, "acquiredAtSequenceIndex");
    requireIndex(record.evidenceSequenceIndex, "evidenceSequenceIndex");
    if (record.evidenceSequenceIndex > record.acquiredAtSequenceIndex) {
      throw new TypeError("Fuga temporal: un personaje no puede adquirir evidencia antes de que ocurra.");
    }
    if (!Number.isFinite(record.confidence) || record.confidence < 0 || record.confidence > 1) {
      throw new TypeError("La confianza debe estar entre 0 y 1.");
    }
    if (record.channel === "told") requireCanonical(record.sourceCharacterId, "sourceCharacterId");
    else if (record.sourceCharacterId !== undefined) requireCanonical(record.sourceCharacterId, "sourceCharacterId");
  }

  get size(): number { return this.#records.length; }
  all(): readonly NarrativeKnowledgeRecord[] { return this.#records; }

  append(record: NarrativeKnowledgeRecord): NarrativeCharacterKnowledgeLedger {
    return new NarrativeCharacterKnowledgeLedger([...this.#records, record]);
  }

  /** What this character could know at the requested narrative position. */
  knowledgeAt(workId: string, characterId: string, sequenceIndex: number): readonly NarrativeKnowledgeRecord[] {
    requireCanonical(workId, "workId");
    requireCanonical(characterId, "characterId");
    requireIndex(sequenceIndex, "sequenceIndex");
    return Object.freeze(this.#records.filter(record =>
      record.workId === workId && record.characterId === characterId &&
      record.acquiredAtSequenceIndex <= sequenceIndex));
  }

  /**
   * Conflicts are scoped to one character's attribution of one proposition.
   * Different characters may legitimately hold different beliefs.
   */
  conflictsAt(workId: string, sequenceIndex: number): readonly NarrativeKnowledgeConflict[] {
    requireCanonical(workId, "workId");
    requireIndex(sequenceIndex, "sequenceIndex");
    const visible = this.#records.filter(record =>
      record.workId === workId && record.acquiredAtSequenceIndex <= sequenceIndex);
    const groups = new Map<string, NarrativeKnowledgeRecord[]>();
    for (const record of visible) {
      const key = record.characterId + "\u0000" + record.propositionId;
      const group = groups.get(key) ?? [];
      group.push(record);
      groups.set(key, group);
    }
    const conflicts: NarrativeKnowledgeConflict[] = [];
    for (const group of groups.values()) {
      const ordered = [...group].sort((a, b) => a.acquiredAtSequenceIndex - b.acquiredAtSequenceIndex ||
        a.evidenceSequenceIndex - b.evidenceSequenceIndex || a.id.localeCompare(b.id));
      for (let left = 0; left < ordered.length; left++) {
        for (let right = left + 1; right < ordered.length; right++) {
          const earlier = ordered[left]!, later = ordered[right]!;
          if (NEGATIVE_STANCES.has(earlier.stance) !== NEGATIVE_STANCES.has(later.stance)) {
            conflicts.push(Object.freeze({
              workId, characterId: earlier.characterId, propositionId: earlier.propositionId,
              proposition: earlier.proposition, earlier, later,
              status: "unresolved-opposing-attributions"
            }));
          }
        }
      }
    }
    return Object.freeze(conflicts);
  }
}
