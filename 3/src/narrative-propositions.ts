import type { DocumentSnapshot, TextEvidence } from "./contracts.js";

export const NARRATIVE_ASSERTION_CONTEXT_VERSION = "0.1.0" as const;
export const MAX_NARRATIVE_ASSERTION_REFERENCES = 10_000;

export type NarrativeAssertionKind =
  | "fact" | "event" | "idea" | "question" | "promise" | "goal" | "other";
export type NarrativeAssertionRelation =
  | "initial" | "repetition" | "recap" | "development"
  | "contradiction" | "resolution" | "unknown";

export interface NarrativeAssertionReferenceInput {
  /** Identidad estable asignada por la fuente narrativa; no se infiere del texto. */
  readonly assertionId: string;
  readonly assertionKind: NarrativeAssertionKind;
  readonly status: "supported" | "ambiguous";
  /** Relación explícita emitida por la fuente; unknown si no hay clasificación. */
  readonly relation: NarrativeAssertionRelation;
  readonly relatedAssertionId?: string;
  readonly evidence: TextEvidence;
}

export interface NarrativeAssertionContextInput {
  readonly requestId: string;
  readonly snapshot: DocumentSnapshot;
  readonly references: readonly NarrativeAssertionReferenceInput[];
  readonly minOccurrences?: number;
}

export interface NarrativeAssertionOccurrence {
  readonly relation: NarrativeAssertionRelation;
  readonly relatedAssertionId?: string;
  readonly evidence: TextEvidence;
}

export interface NarrativeAssertionRecurrence {
  readonly assertionId: string;
  readonly assertionKind: NarrativeAssertionKind;
  readonly occurrenceCount: number;
  readonly relationCounts: Readonly<Record<NarrativeAssertionRelation, number>>;
  readonly occurrences: readonly NarrativeAssertionOccurrence[];
}

export interface NarrativeAssertionContextReport {
  readonly repeatedAssertions: readonly NarrativeAssertionRecurrence[];
  readonly processedReferences: number;
  readonly excludedAmbiguousReferences: number;
  readonly limitations: readonly string[];
}

const RELATIONS: readonly NarrativeAssertionRelation[] = [
  "initial", "repetition", "recap", "development",
  "contradiction", "resolution", "unknown"
];
const KINDS: readonly NarrativeAssertionKind[] = [
  "fact", "event", "idea", "question", "promise", "goal", "other"
];

function requireIdentifier(value: unknown, label: string): asserts value is string {
  if (typeof value !== "string" || !value.trim() || value.length > 256) {
    throw new TypeError(label + " debe ser un identificador no vacío de hasta 256 unidades.");
  }
}

function validateSnapshot(snapshot: DocumentSnapshot): void {
  if (!snapshot || typeof snapshot !== "object") throw new TypeError("snapshot es obligatorio.");
  requireIdentifier(snapshot.projectId, "snapshot.projectId");
  requireIdentifier(snapshot.documentId, "snapshot.documentId");
  if (!Number.isSafeInteger(snapshot.revision) || snapshot.revision < 0) {
    throw new TypeError("snapshot.revision debe ser un entero seguro no negativo.");
  }
  if (typeof snapshot.text !== "string") throw new TypeError("snapshot.text debe ser una cadena.");
}

function validateEvidence(evidence: TextEvidence, snapshot: DocumentSnapshot, index: number): void {
  if (!evidence || typeof evidence !== "object" ||
      evidence.projectId !== snapshot.projectId ||
      evidence.documentId !== snapshot.documentId ||
      evidence.revision !== snapshot.revision ||
      !Number.isSafeInteger(evidence.start) ||
      !Number.isSafeInteger(evidence.end) ||
      evidence.start < 0 || evidence.end <= evidence.start ||
      evidence.end > snapshot.text.length ||
      typeof evidence.excerpt !== "string" ||
      snapshot.text.slice(evidence.start, evidence.end) !== evidence.excerpt) {
    throw new RangeError("La evidencia de references[" + index + "] no coincide con el snapshot exacto.");
  }
}

/**
 * Agrupa referencias a afirmaciones que ya han sido identificadas por una fuente
 * narrativa. No compara semánticamente el texto ni inventa relaciones entre pasajes.
 */
export function analyzeNarrativeAssertionRecurrence(
  input: NarrativeAssertionContextInput
): NarrativeAssertionContextReport {
  if (!input || typeof input !== "object") throw new TypeError("input es obligatorio.");
  requireIdentifier(input.requestId, "requestId");
  validateSnapshot(input.snapshot);
  if (!Array.isArray(input.references) ||
      input.references.length > MAX_NARRATIVE_ASSERTION_REFERENCES) {
    throw new RangeError("references debe ser una lista de hasta 10.000 referencias.");
  }
  const minOccurrences = input.minOccurrences ?? 2;
  if (!Number.isSafeInteger(minOccurrences) || minOccurrences < 2 ||
      minOccurrences > MAX_NARRATIVE_ASSERTION_REFERENCES) {
    throw new RangeError("minOccurrences debe estar entre 2 y 10.000.");
  }

  const references: readonly NarrativeAssertionReferenceInput[] = input.references;
  const groups = new Map<string, {
    assertionKind: NarrativeAssertionKind;
    occurrences: NarrativeAssertionOccurrence[];
    seenRanges: Set<string>;
    relationCounts: Record<NarrativeAssertionRelation, number>;
  }>();
  let processedReferences = 0;
  let excludedAmbiguousReferences = 0;

  for (let index = 0; index < references.length; index += 1) {
    const reference: NarrativeAssertionReferenceInput | undefined = references[index];
    if (!reference || typeof reference !== "object") {
      throw new TypeError("references[" + index + "] debe ser un objeto.");
    }
    requireIdentifier(reference.assertionId, "assertionId");
    if (!KINDS.includes(reference.assertionKind)) {
      throw new TypeError("references[" + index + "].assertionKind no está admitido.");
    }
    if (reference.status !== "supported" && reference.status !== "ambiguous") {
      throw new TypeError("references[" + index + "].status no está admitido.");
    }
    if (!RELATIONS.includes(reference.relation)) {
      throw new TypeError("references[" + index + "].relation no está admitida.");
    }
    if (reference.relatedAssertionId !== undefined) {
      requireIdentifier(reference.relatedAssertionId, "relatedAssertionId");
    }
    validateEvidence(reference.evidence, input.snapshot, index);
    if (reference.status === "ambiguous") {
      excludedAmbiguousReferences += 1;
      continue;
    }

    const group: { assertionKind: NarrativeAssertionKind; occurrences: NarrativeAssertionOccurrence[]; seenRanges: Set<string>; relationCounts: Record<NarrativeAssertionRelation, number> } = groups.get(reference.assertionId) ?? {
      assertionKind: reference.assertionKind,
      occurrences: [],
      seenRanges: new Set<string>(),
      relationCounts: {
        initial: 0, repetition: 0, recap: 0, development: 0,
        contradiction: 0, resolution: 0, unknown: 0
      } as Record<NarrativeAssertionRelation, number>
    };
    if (group.assertionKind !== reference.assertionKind) {
      throw new RangeError("Una assertionId no puede cambiar de assertionKind.");
    }
    const evidence = reference.evidence;
    const rangeKey = JSON.stringify([evidence.start, evidence.end]);
    if (group.seenRanges.has(rangeKey)) {
      throw new RangeError("La misma afirmación contiene una evidencia duplicada.");
    }
    group.seenRanges.add(rangeKey);
    const occurrence: NarrativeAssertionOccurrence = {
      relation: reference.relation,
      ...(reference.relatedAssertionId === undefined
        ? {} : { relatedAssertionId: reference.relatedAssertionId }),
      evidence: Object.freeze({ ...evidence })
    };
    group.occurrences.push(Object.freeze(occurrence));
    group.relationCounts[reference.relation] =
      (group.relationCounts[reference.relation] ?? 0) + 1;
    groups.set(reference.assertionId, group);
    processedReferences += 1;
  }

  const repeatedAssertions = [...groups.entries()]
    .filter(([, group]) => group.occurrences.length >= minOccurrences)
    .map(([assertionId, group]): NarrativeAssertionRecurrence => ({
      assertionId,
      assertionKind: group.assertionKind,
      occurrenceCount: group.occurrences.length,
      relationCounts: Object.freeze({ ...group.relationCounts }),
      occurrences: Object.freeze(group.occurrences.sort((a, b) =>
        a.evidence.start - b.evidence.start || a.evidence.end - b.evidence.end
      ))
    }))
    .sort((a, b) =>
      (a.occurrences[0]?.evidence.start ?? 0) -
        (b.occurrences[0]?.evidence.start ?? 0) ||
      a.assertionId.localeCompare(b.assertionId)
    );

  return Object.freeze({
    repeatedAssertions: Object.freeze(repeatedAssertions.map(item => Object.freeze(item))),
    processedReferences,
    excludedAmbiguousReferences,
    limitations: Object.freeze([
      "La identidad de cada afirmación y sus relaciones proceden de la fuente narrativa; este módulo no las descubre ni las verifica semánticamente.",
      "Repetición, recapitulación, desarrollo, contradicción y resolución se conservan como etiquetas distintas; ninguna se considera automáticamente un defecto.",
      "Las referencias ambiguas se excluyen del agrupamiento para evitar atribuciones no confirmadas.",
      "Cada evidencia debe pertenecer al mismo proyecto, documento y revisión y coincidir literalmente con sus offsets UTF-16.",
      "La recurrencia de una afirmación puede ser necesaria para continuidad, énfasis, memoria del lector, progresión o cierre narrativo."
    ])
  });
}
