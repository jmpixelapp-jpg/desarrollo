import type { DocumentSnapshot, TextEvidence } from "./contracts.js";

export const CHARACTER_ACTION_AUDIT_VERSION = "0.2.0" as const;
export const MAX_CHARACTER_ACTION_REFERENCES = 10_000;

export type ActionMotivationRelation =
  | "supports" | "advances" | "conflicts" | "abandons" | "unrelated" | "unknown";
export type ActionConsequenceRelation =
  | "causes" | "contributes-to" | "enables" | "prevents" | "unknown";

export interface CharacterActionReferenceInput {
  readonly characterId: string;
  readonly actionId: string;
  readonly motivationId?: string;
  readonly status: "supported" | "ambiguous";
  /** Relación interpretada y aportada por la fuente narrativa. */
  readonly motivationRelation: ActionMotivationRelation;
  /** Identidad de consecuencia enlazada por la fuente, si existe. */
  readonly consequenceId?: string;
  readonly consequenceRelation?: ActionConsequenceRelation;
  readonly evidence: TextEvidence;
}

export interface CharacterActionReviewItem {
  readonly characterId: string;
  readonly actionId: string;
  readonly motivationId?: string;
  readonly motivationRelation: ActionMotivationRelation;
  readonly consequenceId?: string;
  readonly consequenceRelation?: ActionConsequenceRelation;
  readonly reason:
    | "action-conflicts-with-motivation"
    | "action-abandons-motivation"
    | "consequence-link-unclassified"
    | "motivation-link-unclassified";
  readonly evidence: TextEvidence;
}

export interface CharacterActionAuditInput {
  readonly requestId: string;
  readonly snapshot: DocumentSnapshot;
  readonly references: readonly CharacterActionReferenceInput[];
}

export interface CharacterActionAuditReport {
  readonly indexedActions: number;
  readonly indexedCharacters: number;
  readonly excludedAmbiguousActions: number;
  readonly reviewItems: readonly CharacterActionReviewItem[];
  readonly limitations: readonly string[];
}

const MOTIVATION_RELATIONS: readonly ActionMotivationRelation[] = [
  "supports", "advances", "conflicts", "abandons", "unrelated", "unknown"
];
const CONSEQUENCE_RELATIONS: readonly ActionConsequenceRelation[] = [
  "causes", "contributes-to", "enables", "prevents", "unknown"
];

function requireIdentifier(value: unknown, label: string): asserts value is string {
  if (typeof value !== "string" || !value.trim() || value.length > 256) {
    throw new TypeError(label + " debe ser un identificador no vacío de hasta 256 unidades.");
  }
}

/**
 * Revisa relaciones explícitas entre acciones y motivaciones/consecuencias.
 * No decide por sí mismo qué significa una acción ni deduce causalidad.
 */
export function auditCharacterActionsAgainstMotivations(
  input: CharacterActionAuditInput
): CharacterActionAuditReport {
  if (!input || typeof input !== "object") throw new TypeError("input es obligatorio.");
  requireIdentifier(input.requestId, "requestId");
  const snapshot = input.snapshot;
  if (!snapshot || typeof snapshot !== "object") throw new TypeError("snapshot es obligatorio.");
  requireIdentifier(snapshot.projectId, "snapshot.projectId");
  requireIdentifier(snapshot.documentId, "snapshot.documentId");
  if (!Number.isSafeInteger(snapshot.revision) || snapshot.revision < 0 ||
      typeof snapshot.text !== "string") throw new TypeError("snapshot inválido.");
  if (!Array.isArray(input.references) ||
      input.references.length > MAX_CHARACTER_ACTION_REFERENCES) {
    throw new RangeError("references debe contener hasta 10.000 acciones.");
  }

  const seenActions = new Set<string>();
  const seenEvidence = new Set<string>();
  const characters = new Set<string>();
  const reviewItems: CharacterActionReviewItem[] = [];
  let indexedActions = 0;
  let excludedAmbiguousActions = 0;

  for (let index = 0; index < input.references.length; index += 1) {
    const reference = input.references[index];
    if (!reference || typeof reference !== "object") {
      throw new TypeError("references[" + index + "] debe ser un objeto.");
    }
    requireIdentifier(reference.characterId, "characterId");
    requireIdentifier(reference.actionId, "actionId");
    if (reference.motivationId !== undefined) requireIdentifier(reference.motivationId, "motivationId");
    if (reference.consequenceId !== undefined) requireIdentifier(reference.consequenceId, "consequenceId");
    if (reference.status !== "supported" && reference.status !== "ambiguous") {
      throw new TypeError("status no admitido.");
    }
    if (!MOTIVATION_RELATIONS.includes(reference.motivationRelation)) {
      throw new TypeError("motivationRelation no admitida.");
    }
    if (reference.consequenceRelation !== undefined &&
        !CONSEQUENCE_RELATIONS.includes(reference.consequenceRelation)) {
      throw new TypeError("consequenceRelation no admitida.");
    }
    if (reference.consequenceId !== undefined && reference.consequenceRelation === undefined) {
      throw new TypeError("consequenceRelation es obligatoria cuando existe consequenceId.");
    }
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
    const actionIdentity = JSON.stringify([reference.characterId, reference.actionId]);
    if (seenActions.has(actionIdentity)) throw new RangeError("actionId duplicado para el mismo personaje.");
    seenActions.add(actionIdentity);
    if (reference.status === "ambiguous") {
      excludedAmbiguousActions += 1;
      continue;
    }
    const evidenceIdentity = JSON.stringify([evidence.start, evidence.end]);
    if (seenEvidence.has(evidenceIdentity)) throw new RangeError("Evidencia de acción duplicada.");
    seenEvidence.add(evidenceIdentity);
    characters.add(reference.characterId);
    indexedActions += 1;

    const reasons: CharacterActionReviewItem["reason"][] = [];
    if (reference.motivationRelation === "conflicts") reasons.push("action-conflicts-with-motivation");
    if (reference.motivationRelation === "abandons") reasons.push("action-abandons-motivation");
    if (reference.motivationRelation === "unknown" && reference.motivationId !== undefined) {
      reasons.push("motivation-link-unclassified");
    }
    if (reference.consequenceId !== undefined && reference.consequenceRelation === "unknown") {
      reasons.push("consequence-link-unclassified");
    }
    for (const reason of reasons) {
      reviewItems.push(Object.freeze({
        characterId: reference.characterId,
        actionId: reference.actionId,
        ...(reference.motivationId === undefined ? {} : { motivationId: reference.motivationId }),
        motivationRelation: reference.motivationRelation,
        ...(reference.consequenceId === undefined ? {} : { consequenceId: reference.consequenceId }),
        ...(reference.consequenceRelation === undefined ? {} : { consequenceRelation: reference.consequenceRelation }),
        reason,
        evidence: Object.freeze({ ...evidence })
      }));
    }
  }

  reviewItems.sort((a, b) =>
    a.evidence.start - b.evidence.start ||
    a.characterId.localeCompare(b.characterId) ||
    a.actionId.localeCompare(b.actionId) ||
    a.reason.localeCompare(b.reason)
  );
  return Object.freeze({
    indexedActions,
    indexedCharacters: characters.size,
    excludedAmbiguousActions,
    reviewItems: Object.freeze(reviewItems),
    limitations: Object.freeze([
      "Las identidades y relaciones entre acciones, motivaciones y consecuencias proceden de la fuente narrativa; no se extraen ni verifican semánticamente aquí.",
      "Una acción etiquetada como conflictiva o como abandono de una motivación puede ser una decisión deliberada, un sacrificio, una mentira, una coacción o una transformación del personaje.",
      "Las relaciones causales son etiquetas de origen; causes, contributes-to, enables y prevents no demuestran causalidad por sí solas.",
      "La ausencia de un enlace de consecuencia no demuestra que una acción carezca de consecuencias.",
      "Las referencias ambiguas se excluyen. El informe solo solicita revisión humana y nunca modifica el manuscrito."
    ])
  });
}
