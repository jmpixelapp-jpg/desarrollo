import type { DocumentSnapshot, TextEvidence } from "./contracts.js";
import type {
  NarrativeAssertionKind,
  NarrativeAssertionRelation,
  NarrativeAssertionReferenceInput
} from "./narrative-propositions.js";

export const NARRATIVE_RELATIONSHIP_AUDIT_VERSION = "0.2.0" as const;
export const MAX_NARRATIVE_RELATIONSHIP_REFERENCES = 10_000;

const ASSERTION_KINDS: readonly NarrativeAssertionKind[] = [
  "fact", "event", "idea", "question", "promise", "goal", "other"
];
const ASSERTION_RELATIONS: readonly NarrativeAssertionRelation[] = [
  "initial", "repetition", "recap", "development",
  "contradiction", "resolution", "unknown"
];

export interface NarrativeRelationshipAuditInput {
  readonly requestId: string;
  readonly snapshot: DocumentSnapshot;
  readonly references: readonly NarrativeAssertionReferenceInput[];
}

export interface NarrativeRelationshipEdge {
  readonly sourceAssertionId: string;
  readonly sourceAssertionKind: NarrativeAssertionKind;
  readonly targetAssertionId: string;
  readonly relation: NarrativeAssertionRelation;
  readonly evidence: TextEvidence;
}

export interface NarrativeRelationshipAuditReport {
  /** Relaciones cuyos dos extremos aparecen como identidades en esta entrada. */
  readonly resolvedInInput: readonly NarrativeRelationshipEdge[];
  /** No se encontró el destino en esta entrada; puede estar fuera del alcance consultado. */
  readonly targetsOutsideInput: readonly NarrativeRelationshipEdge[];
  readonly indexedAssertionIds: readonly string[];
  readonly excludedAmbiguousReferences: number;
  readonly limitations: readonly string[];
}

function requireIdentifier(value: unknown, label: string): asserts value is string {
  if (typeof value !== "string" || !value.trim() || value.length > 256) {
    throw new TypeError(label + " debe ser un identificador no vacío de hasta 256 unidades.");
  }
}

/**
 * Comprueba la integridad referencial de las relaciones que ya proporciona
 * la fuente narrativa. No determina si una contradicción o resolución es correcta.
 */
export function auditNarrativeRelationshipLinks(
  input: NarrativeRelationshipAuditInput
): NarrativeRelationshipAuditReport {
  if (!input || typeof input !== "object") throw new TypeError("input es obligatorio.");
  requireIdentifier(input.requestId, "requestId");
  const snapshot = input.snapshot;
  if (!snapshot || typeof snapshot !== "object") throw new TypeError("snapshot es obligatorio.");
  requireIdentifier(snapshot.projectId, "snapshot.projectId");
  requireIdentifier(snapshot.documentId, "snapshot.documentId");
  if (!Number.isSafeInteger(snapshot.revision) || snapshot.revision < 0 ||
      typeof snapshot.text !== "string") {
    throw new TypeError("snapshot inválido.");
  }
  if (!Array.isArray(input.references) ||
      input.references.length > MAX_NARRATIVE_RELATIONSHIP_REFERENCES) {
    throw new RangeError("references debe contener hasta 10.000 elementos.");
  }

  const ids = new Set<string>();
  const edges: NarrativeRelationshipEdge[] = [];
  const seenEdges = new Set<string>();
  let excludedAmbiguousReferences = 0;

  for (let index = 0; index < input.references.length; index += 1) {
    const reference = input.references[index];
    if (!reference || typeof reference !== "object") {
      throw new TypeError("references[" + index + "] debe ser un objeto.");
    }
    requireIdentifier(reference.assertionId, "assertionId");
    if (reference.status !== "supported" && reference.status !== "ambiguous") {
      throw new TypeError("status no admitido.");
    }
    if (!ASSERTION_KINDS.includes(reference.assertionKind) ||
        !ASSERTION_RELATIONS.includes(reference.relation)) {
      throw new TypeError("assertionKind o relation no admitido.");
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
      throw new RangeError("La evidencia no coincide con el snapshot exacto.");
    }
    if (reference.relatedAssertionId !== undefined) {
      requireIdentifier(reference.relatedAssertionId, "relatedAssertionId");
    }
    if (reference.status === "ambiguous") {
      excludedAmbiguousReferences += 1;
      continue;
    }
    ids.add(reference.assertionId);
    if (reference.relatedAssertionId === undefined) continue;
    if (reference.relatedAssertionId === reference.assertionId) {
      throw new RangeError("Una afirmación no puede relacionarse consigo misma.");
    }
    const key = JSON.stringify([
      reference.assertionId, reference.relatedAssertionId,
      reference.relation, evidence.start, evidence.end
    ]);
    if (seenEdges.has(key)) throw new RangeError("La misma relación y evidencia aparece duplicada.");
    seenEdges.add(key);
    edges.push(Object.freeze({
      sourceAssertionId: reference.assertionId,
      sourceAssertionKind: reference.assertionKind,
      targetAssertionId: reference.relatedAssertionId,
      relation: reference.relation,
      evidence: Object.freeze({ ...evidence })
    }));
  }

  const orderedEdges = edges.sort((a, b) =>
    a.evidence.start - b.evidence.start ||
    a.sourceAssertionId.localeCompare(b.sourceAssertionId) ||
    a.targetAssertionId.localeCompare(b.targetAssertionId) ||
    a.relation.localeCompare(b.relation)
  );
  const resolvedInInput = orderedEdges.filter(edge => ids.has(edge.targetAssertionId));
  const targetsOutsideInput = orderedEdges.filter(edge => !ids.has(edge.targetAssertionId));

  return Object.freeze({
    resolvedInInput: Object.freeze(resolvedInInput),
    targetsOutsideInput: Object.freeze(targetsOutsideInput),
    indexedAssertionIds: Object.freeze([...ids].sort()),
    excludedAmbiguousReferences,
    limitations: Object.freeze([
      "El módulo comprueba únicamente si los identificadores de destino aparecen en el conjunto recibido; no afirma que un destino ausente no exista en el manuscrito o proyecto.",
      "Las relaciones y sus etiquetas proceden de la fuente narrativa y no se verifican semánticamente.",
      "Una relación contradiction no demuestra una inconsistencia: puede describir un cambio temporal, una revelación, una perspectiva distinta o un error de continuidad.",
      "Una relación resolution no demuestra por sí sola que una promesa o arco quede satisfactoriamente cerrado.",
      "Las referencias ambiguas se excluyen tanto del índice como de las relaciones para evitar enlaces no confirmados."
    ])
  });
}
