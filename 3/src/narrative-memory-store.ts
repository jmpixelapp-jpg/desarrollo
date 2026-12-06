/**
 * COMPRENSIÓN-30 — memoria narrativa versionada y basada en evidencia.
 *
 * Este módulo conserva hechos narrativos y sus evidencias entre unidades.
 * No infiere hechos: solo registra afirmaciones ya extraídas/anotadas por una
 * etapa anterior. Las contradicciones se exponen, nunca se resuelven por azar.
 */
export const NARRATIVE_MEMORY_FORMAT = "comprension30-narrative-memory" as const;
export const NARRATIVE_MEMORY_VERSION = 1 as const;

export interface NarrativeMemoryEvidence {
  readonly documentId: string;
  readonly workId: string;
  readonly unitId: string;
  readonly sourceId: string;
  readonly evidenceId: string;
}

export interface NarrativeMemoryFactInput {
  readonly id: string;
  readonly entityId: string;
  readonly predicate: string;
  readonly value: string;
  readonly confidence: number;
  readonly evidence: NarrativeMemoryEvidence;
  /** Inclusive narrative-order bounds; omit when the story does not specify them. */
  readonly validFrom?: number;
  readonly validTo?: number;
}

export interface NarrativeMemoryFact extends NarrativeMemoryFactInput {
  readonly status: "active" | "superseded";
  readonly supersededBy?: string;
}

export interface NarrativeMemorySnapshot {
  readonly format: typeof NARRATIVE_MEMORY_FORMAT;
  readonly version: typeof NARRATIVE_MEMORY_VERSION;
  readonly facts: readonly NarrativeMemoryFact[];
}

export interface NarrativeMemoryConflict {
  readonly left: NarrativeMemoryFact;
  readonly right: NarrativeMemoryFact;
  readonly reason: "overlapping-values";
}

function requireText(value: unknown, name: string): asserts value is string {
  if (typeof value !== "string" || value.length === 0 || value.trim() !== value) {
    throw new TypeError(name + " debe ser una cadena canónica no vacía.");
  }
}

function validateFact(input: NarrativeMemoryFactInput): void {
  for (const [value, name] of [
    [input.id, "id"], [input.entityId, "entityId"], [input.predicate, "predicate"],
    [input.value, "value"], [input.evidence?.documentId, "evidence.documentId"],
    [input.evidence?.workId, "evidence.workId"], [input.evidence?.unitId, "evidence.unitId"],
    [input.evidence?.sourceId, "evidence.sourceId"], [input.evidence?.evidenceId, "evidence.evidenceId"]
  ] as const) requireText(value, name);
  if (!Number.isFinite(input.confidence) || input.confidence < 0 || input.confidence > 1) {
    throw new TypeError("confidence debe estar entre 0 y 1.");
  }
  if (input.validFrom !== undefined && !Number.isFinite(input.validFrom)) {
    throw new TypeError("validFrom debe ser un índice narrativo finito.");
  }
  if (input.validTo !== undefined && !Number.isFinite(input.validTo)) {
    throw new TypeError("validTo debe ser un índice narrativo finito.");
  }
  if (input.validFrom !== undefined && input.validTo !== undefined && input.validFrom > input.validTo) {
    throw new TypeError("El intervalo narrativo está invertido.");
  }
}

function overlaps(a: NarrativeMemoryFact, b: NarrativeMemoryFact): boolean {
  const aStart = a.validFrom ?? Number.NEGATIVE_INFINITY;
  const aEnd = a.validTo ?? Number.POSITIVE_INFINITY;
  const bStart = b.validFrom ?? Number.NEGATIVE_INFINITY;
  const bEnd = b.validTo ?? Number.POSITIVE_INFINITY;
  return aStart <= bEnd && bStart <= aEnd;
}

export class NarrativeMemoryStore {
  readonly #facts: NarrativeMemoryFact[];

  constructor(snapshot?: NarrativeMemorySnapshot) {
    if (snapshot === undefined) {
      this.#facts = [];
      return;
    }
    if (snapshot.format !== NARRATIVE_MEMORY_FORMAT || snapshot.version !== NARRATIVE_MEMORY_VERSION ||
        !Array.isArray(snapshot.facts)) {
      throw new TypeError("Snapshot de memoria narrativa incompatible.");
    }
    const ids = new Set<string>();
    this.#facts = snapshot.facts.map(raw => {
      validateFact(raw);
      if (ids.has(raw.id)) throw new TypeError("ID de memoria duplicado: " + raw.id);
      ids.add(raw.id);
      if (raw.status !== "active" && raw.status !== "superseded") {
        throw new TypeError("Estado de memoria inválido.");
      }
      return Object.freeze({ ...raw, evidence: Object.freeze({ ...raw.evidence }) });
    });
    for (const fact of this.#facts) {
      if (fact.status === "superseded" &&
          (!fact.supersededBy || !ids.has(fact.supersededBy) || fact.supersededBy === fact.id)) {
        throw new TypeError("Referencia supersededBy inválida.");
      }
    }
  }

  /** Adds an evidence-backed fact and returns active contradictions for review. */
  add(input: NarrativeMemoryFactInput): Readonly<{
    fact: NarrativeMemoryFact;
    conflicts: readonly NarrativeMemoryConflict[];
  }> {
    validateFact(input);
    if (this.#facts.some(fact => fact.id === input.id)) {
      throw new TypeError("ID de memoria duplicado: " + input.id);
    }
    const fact: NarrativeMemoryFact = Object.freeze({ ...input, evidence: Object.freeze({ ...input.evidence }), status: "active" });
    const conflicts = this.#facts
      .filter(existing => existing.status === "active" && existing.entityId === fact.entityId &&
        existing.predicate === fact.predicate && existing.value !== fact.value && overlaps(existing, fact))
      .map(existing => Object.freeze({ left: existing, right: fact, reason: "overlapping-values" as const }));
    this.#facts.push(fact);
    return Object.freeze({ fact, conflicts: Object.freeze(conflicts) });
  }

  /** Explicitly replaces one active fact; the new evidence must address same entity/predicate. */
  supersede(previousId: string, replacement: NarrativeMemoryFactInput): NarrativeMemoryFact {
    requireText(previousId, "previousId");
    validateFact(replacement);
    const index = this.#facts.findIndex(fact => fact.id === previousId && fact.status === "active");
    if (index < 0) throw new TypeError("No existe un hecho activo con ID " + previousId + ".");
    const previous = this.#facts[index]!;
    if (previous.entityId !== replacement.entityId || previous.predicate !== replacement.predicate) {
      throw new TypeError("La sustitución debe conservar entityId y predicate.");
    }
    if (this.#facts.some(fact => fact.id === replacement.id)) {
      throw new TypeError("ID de memoria duplicado: " + replacement.id);
    }
    const next: NarrativeMemoryFact = Object.freeze({
      ...replacement, evidence: Object.freeze({ ...replacement.evidence }),
      status: "active"
    });
    this.#facts[index] = Object.freeze({ ...previous, status: "superseded", supersededBy: next.id });
    this.#facts.push(next);
    return next;
  }

  retrieve(entityId: string, predicate?: string): readonly NarrativeMemoryFact[] {
    requireText(entityId, "entityId");
    if (predicate !== undefined) requireText(predicate, "predicate");
    return Object.freeze(this.#facts.filter(fact => fact.status === "active" &&
      fact.entityId === entityId && (predicate === undefined || fact.predicate === predicate)));
  }

  contradictions(): readonly NarrativeMemoryConflict[] {
    const active = this.#facts.filter(fact => fact.status === "active");
    const conflicts: NarrativeMemoryConflict[] = [];
    for (let i = 0; i < active.length; i += 1) {
      for (let j = i + 1; j < active.length; j += 1) {
        const left = active[i]!;
        const right = active[j]!;
        if (left.entityId === right.entityId && left.predicate === right.predicate &&
            left.value !== right.value && overlaps(left, right)) {
          conflicts.push(Object.freeze({ left, right, reason: "overlapping-values" }));
        }
      }
    }
    return Object.freeze(conflicts);
  }

  exportSnapshot(): NarrativeMemorySnapshot {
    return Object.freeze({
      format: NARRATIVE_MEMORY_FORMAT,
      version: NARRATIVE_MEMORY_VERSION,
      facts: Object.freeze(this.#facts.map(fact => Object.freeze({ ...fact })))
    });
  }
}
