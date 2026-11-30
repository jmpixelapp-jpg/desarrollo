import type { DocumentSnapshot, TextEvidence } from "./contracts.js";

export const CHARACTER_MOTIVATION_AUDIT_VERSION = "0.1.0" as const;
export const MAX_CHARACTER_MOTIVATION_REFERENCES = 10_000;

export type CharacterMotivationPhase =
  | "initial" | "reaffirmed" | "challenged" | "changed"
  | "abandoned" | "fulfilled" | "unknown";

export interface CharacterMotivationReferenceInput {
  /** Identidad de personaje resuelta por la fuente narrativa. */
  readonly characterId: string;
  /** Identidad estable del objetivo/motivación a lo largo de sus menciones. */
  readonly motivationId: string;
  readonly status: "supported" | "ambiguous";
  /** Etiqueta de fase aportada por la fuente; no se infiere del pasaje. */
  readonly phase: CharacterMotivationPhase;
  readonly evidence: TextEvidence;
}

export interface CharacterMotivationTransition {
  readonly characterId: string;
  readonly motivationId: string;
  readonly previousPhase: CharacterMotivationPhase;
  readonly currentPhase: CharacterMotivationPhase;
  readonly previousEvidence: TextEvidence;
  readonly currentEvidence: TextEvidence;
  readonly reviewReason:
    | "motivation-challenged"
    | "motivation-changed"
    | "motivation-abandoned"
    | "motivation-fulfilled"
    | "phase-unclassified";
}

export interface CharacterMotivationAuditInput {
  readonly requestId: string;
  readonly snapshot: DocumentSnapshot;
  readonly references: readonly CharacterMotivationReferenceInput[];
}

export interface CharacterMotivationAuditReport {
  readonly indexedReferences: number;
  readonly indexedCharacters: number;
  readonly indexedMotivations: number;
  readonly excludedAmbiguousReferences: number;
  readonly transitionsForReview: readonly CharacterMotivationTransition[];
  readonly limitations: readonly string[];
}

const PHASES: readonly CharacterMotivationPhase[] = [
  "initial", "reaffirmed", "challenged", "changed",
  "abandoned", "fulfilled", "unknown"
];

function requireIdentifier(value: unknown, label: string): asserts value is string {
  if (typeof value !== "string" || !value.trim() || value.length > 256) {
    throw new TypeError(label + " debe ser un identificador no vacío de hasta 256 unidades.");
  }
}

/**
 * Ordena y compara referencias de motivación ya identificadas por la fuente.
 * Solo crea señales de revisión ante cambios etiquetados por dicha fuente;
 * no juzga si el arco del personaje es coherente o está bien desarrollado.
 */
export function auditCharacterMotivationProgression(
  input: CharacterMotivationAuditInput
): CharacterMotivationAuditReport {
  if (!input || typeof input !== "object") throw new TypeError("input es obligatorio.");
  requireIdentifier(input.requestId, "requestId");
  const snapshot = input.snapshot;
  if (!snapshot || typeof snapshot !== "object") throw new TypeError("snapshot es obligatorio.");
  requireIdentifier(snapshot.projectId, "snapshot.projectId");
  requireIdentifier(snapshot.documentId, "snapshot.documentId");
  if (!Number.isSafeInteger(snapshot.revision) || snapshot.revision < 0 ||
      typeof snapshot.text !== "string") throw new TypeError("snapshot inválido.");
  if (!Array.isArray(input.references) ||
      input.references.length > MAX_CHARACTER_MOTIVATION_REFERENCES) {
    throw new RangeError("references debe contener hasta 10.000 referencias.");
  }

  const groups = new Map<string, CharacterMotivationReferenceInput[]>();
  const seenIds = new Set<string>();
  const seenRanges = new Set<string>();
  const characters = new Set<string>();
  let indexedReferences = 0;
  let excludedAmbiguousReferences = 0;

  for (let index = 0; index < input.references.length; index += 1) {
    const reference = input.references[index];
    if (!reference || typeof reference !== "object") {
      throw new TypeError("references[" + index + "] debe ser un objeto.");
    }
    requireIdentifier(reference.characterId, "characterId");
    requireIdentifier(reference.motivationId, "motivationId");
    if (reference.status !== "supported" && reference.status !== "ambiguous") {
      throw new TypeError("status no admitido.");
    }
    if (!PHASES.includes(reference.phase)) throw new TypeError("phase no admitida.");
    const evidence = reference.evidence;
    if (!evidence || typeof evidence !== "object" ||
        evidence.projectId !== snapshot.projectId ||
        evidence.documentId !== snapshot.documentId ||
        evidence.revision !== snapshot.revision ||
        !Number.isSafeInteger(evidence.start) ||
        !Number.isSafeInteger(evidence.end) ||
        evidence.start < 0 || evidence.end <= evidence.start ||
        evidence.end > snapshot.text.length ||
        evidence.excerpt !== snapshot.text.slice(evidence.start, evidence.end)) {
      throw new RangeError("La evidencia de references[" + index + "] no coincide con el snapshot exacto.");
    }
    if (reference.status === "ambiguous") {
      excludedAmbiguousReferences += 1;
      continue;
    }
    const identity = JSON.stringify([reference.characterId, reference.motivationId]);
    const range = JSON.stringify([identity, evidence.start, evidence.end]);
    if (seenRanges.has(range)) throw new RangeError("La misma referencia de motivación y evidencia está duplicada.");
    const id = JSON.stringify([identity, evidence.start, evidence.end, reference.phase]);
    if (seenIds.has(id)) throw new RangeError("La referencia de motivación está duplicada.");
    seenRanges.add(range);
    seenIds.add(id);
    characters.add(reference.characterId);
    const group = groups.get(identity) ?? [];
    group.push(Object.freeze({ ...reference, evidence: Object.freeze({ ...evidence }) }));
    groups.set(identity, group);
    indexedReferences += 1;
  }

  const transitionsForReview: CharacterMotivationTransition[] = [];
  for (const group of groups.values()) {
    group.sort((a, b) =>
      a.evidence.start - b.evidence.start || a.evidence.end - b.evidence.end
    );
    for (let index = 1; index < group.length; index += 1) {
      const previous = group[index - 1];
      const current = group[index];
      if (!previous || !current) continue;
      let reviewReason: CharacterMotivationTransition["reviewReason"] | undefined;
      switch (current.phase) {
        case "challenged": reviewReason = "motivation-challenged"; break;
        case "changed": reviewReason = "motivation-changed"; break;
        case "abandoned": reviewReason = "motivation-abandoned"; break;
        case "fulfilled": reviewReason = "motivation-fulfilled"; break;
        case "unknown": reviewReason = "phase-unclassified"; break;
        case "initial":
        case "reaffirmed": break;
      }
      if (!reviewReason) continue;
      transitionsForReview.push(Object.freeze({
        characterId: current.characterId,
        motivationId: current.motivationId,
        previousPhase: previous.phase,
        currentPhase: current.phase,
        previousEvidence: previous.evidence,
        currentEvidence: current.evidence,
        reviewReason
      }));
    }
  }
  transitionsForReview.sort((a, b) =>
    a.currentEvidence.start - b.currentEvidence.start ||
    a.characterId.localeCompare(b.characterId) ||
    a.motivationId.localeCompare(b.motivationId)
  );

  return Object.freeze({
    indexedReferences,
    indexedCharacters: characters.size,
    indexedMotivations: groups.size,
    excludedAmbiguousReferences,
    transitionsForReview: Object.freeze(transitionsForReview),
    limitations: Object.freeze([
      "Las identidades de personaje, motivación y fases proceden de la fuente narrativa; este módulo no las extrae ni las verifica semánticamente.",
      "Una motivación desafiada, cambiada, abandonada o cumplida no constituye por sí misma una inconsistencia: puede ser evolución deliberada del personaje.",
      "Solo se comparan referencias de la misma pareja characterId/motivationId y se usa el orden de aparición del snapshot, no una cronología inferida.",
      "La ausencia de referencias posteriores no demuestra que una motivación haya sido olvidada o quede sin resolver.",
      "Las referencias ambiguas se excluyen; el informe no modifica el manuscrito ni aplica recomendaciones automáticamente."
    ])
  });
}
