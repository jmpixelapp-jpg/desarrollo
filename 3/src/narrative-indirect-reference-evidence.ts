import type { DocumentSnapshot, TextEvidence } from "./contracts.js";

export const NARRATIVE_INDIRECT_REFERENCE_EVIDENCE_VERSION = "0.1.0" as const;
export const MAX_INDIRECT_REFERENCE_CLAIMS = 20_000;

export type NarrativeIndirectRelationKind =
  | "part-whole"
  | "member-group"
  | "role-association"
  | "event-participant"
  | "possessive-association"
  | "other-explicit";

export interface NarrativeIndirectReferenceClaimInput {
  readonly claimId: string;
  readonly sourceEntityId: string;
  readonly targetEntityId: string;
  readonly relationKind: NarrativeIndirectRelationKind;
  readonly status: "supported" | "ambiguous";
  readonly sourceEvidence: TextEvidence;
  readonly targetEvidence: TextEvidence;
  readonly annotationId: string;
}
export interface NarrativeIndirectReferenceClaim {
  readonly claimId: string;
  readonly sourceEntityId: string;
  readonly targetEntityId: string;
  readonly relationKind: NarrativeIndirectRelationKind;
  readonly status: "supported" | "ambiguous";
  readonly sourceEvidence: TextEvidence;
  readonly targetEvidence: TextEvidence;
  readonly annotationId: string;
  readonly resolutionStatus: "not-confirmed";
}
export interface NarrativeIndirectReferenceEvidenceReport {
  readonly version: typeof NARRATIVE_INDIRECT_REFERENCE_EVIDENCE_VERSION;
  readonly claims: readonly NarrativeIndirectReferenceClaim[];
  readonly supportedCount: number;
  readonly ambiguousCount: number;
  readonly limitations: readonly string[];
}

function canonicalId(value: unknown, label: string): asserts value is string {
  if (typeof value !== "string" || !value.trim() || value !== value.trim() || value.length > 256) {
    throw new TypeError(label + " debe ser un identificador canónico de hasta 256 unidades.");
  }
}
function sameEvidence(a: TextEvidence, b: TextEvidence): boolean {
  return a.projectId === b.projectId && a.documentId === b.documentId &&
    a.revision === b.revision && a.start === b.start && a.end === b.end &&
    a.excerpt === b.excerpt;
}
function validateEvidence(evidence: TextEvidence, snapshots: Map<string, DocumentSnapshot>, label: string): void {
  if (!evidence || typeof evidence !== "object") throw new TypeError(label + " no es evidencia válida.");
  canonicalId(evidence.projectId, label + ".projectId");
  canonicalId(evidence.documentId, label + ".documentId");
  if (!Number.isSafeInteger(evidence.revision) || evidence.revision < 0 ||
      !Number.isSafeInteger(evidence.start) || !Number.isSafeInteger(evidence.end) ||
      evidence.start < 0 || evidence.end <= evidence.start ||
      typeof evidence.excerpt !== "string" || evidence.excerpt.length !== evidence.end - evidence.start) {
    throw new RangeError(label + " contiene offsets o fragmento inválidos.");
  }
  const snapshot = snapshots.get(JSON.stringify([evidence.projectId, evidence.documentId, evidence.revision]));
  if (!snapshot || evidence.projectId !== snapshot.projectId ||
      evidence.documentId !== snapshot.documentId || evidence.revision !== snapshot.revision ||
      evidence.end > snapshot.text.length ||
      snapshot.text.slice(evidence.start, evidence.end) !== evidence.excerpt) {
    throw new RangeError(label + " no coincide exactamente con un snapshot suministrado.");
  }
  const splitsPair = (offset: number) => offset > 0 && offset < snapshot.text.length &&
    snapshot.text.charCodeAt(offset - 1) >= 0xd800 &&
    snapshot.text.charCodeAt(offset - 1) <= 0xdbff &&
    snapshot.text.charCodeAt(offset) >= 0xdc00 &&
    snapshot.text.charCodeAt(offset) <= 0xdfff;
  if (splitsPair(evidence.start) || splitsPair(evidence.end)) {
    throw new RangeError(label + " divide un par sustituto Unicode.");
  }
}

/**
 * Valida relaciones indirectas explícitamente anotadas por una fuente upstream.
 * No descubre relaciones asociativas, no interpreta el texto ni resuelve correferencia.
 */
export function validateNarrativeIndirectReferenceEvidence(input: {
  readonly snapshots: readonly DocumentSnapshot[];
  readonly claims: readonly NarrativeIndirectReferenceClaimInput[];
}): NarrativeIndirectReferenceEvidenceReport {
  if (!input || !Array.isArray(input.snapshots) || input.snapshots.length < 1 ||
      input.snapshots.length > 5_000 || !Array.isArray(input.claims) ||
      input.claims.length > MAX_INDIRECT_REFERENCE_CLAIMS) {
    throw new TypeError("Se requieren snapshots y afirmaciones indirectas dentro de los límites.");
  }
  const snapshots = new Map<string, DocumentSnapshot>();
  let projectId: string | undefined;
  for (const snapshot of input.snapshots) {
    if (!snapshot || typeof snapshot.text !== "string") throw new TypeError("Snapshot inválido.");
    canonicalId(snapshot.projectId, "snapshot.projectId");
    canonicalId(snapshot.documentId, "snapshot.documentId");
    if (!Number.isSafeInteger(snapshot.revision) || snapshot.revision < 0) {
      throw new TypeError("snapshot.revision debe ser entero seguro no negativo.");
    }
    if (projectId !== undefined && projectId !== snapshot.projectId) {
      throw new RangeError("No se pueden mezclar proyectos en una misma evaluación.");
    }
    projectId = snapshot.projectId;
    const key = JSON.stringify([snapshot.projectId, snapshot.documentId, snapshot.revision]);
    if (snapshots.has(key)) throw new RangeError("Snapshot duplicado.");
    snapshots.set(key, snapshot);
  }
  const seen = new Set<string>();
  let supportedCount = 0, ambiguousCount = 0;
  const claims = input.claims.map((claim, index) => {
    if (!claim || !["supported", "ambiguous"].includes(claim.status) ||
        !["part-whole", "member-group", "role-association", "event-participant",
          "possessive-association", "other-explicit"].includes(claim.relationKind)) {
      throw new TypeError("claims[" + index + "] tiene estado o tipo de relación no admitido.");
    }
    canonicalId(claim.claimId, "claim.claimId");
    canonicalId(claim.sourceEntityId, "claim.sourceEntityId");
    canonicalId(claim.targetEntityId, "claim.targetEntityId");
    canonicalId(claim.annotationId, "claim.annotationId");
    if (claim.sourceEntityId === claim.targetEntityId) {
      throw new RangeError("Una relación indirecta debe distinguir entidad fuente y entidad objetivo.");
    }
    if (seen.has(claim.claimId)) throw new RangeError("claimId duplicado.");
    seen.add(claim.claimId);
    validateEvidence(claim.sourceEvidence, snapshots, "sourceEvidence");
    validateEvidence(claim.targetEvidence, snapshots, "targetEvidence");
    if (claim.sourceEvidence.projectId !== claim.targetEvidence.projectId) {
      throw new RangeError("La evidencia fuente y objetivo deben pertenecer al mismo proyecto.");
    }
    if (claim.status === "supported") supportedCount += 1;
    else ambiguousCount += 1;
    return Object.freeze({
      claimId: claim.claimId, sourceEntityId: claim.sourceEntityId,
      targetEntityId: claim.targetEntityId, relationKind: claim.relationKind,
      status: claim.status, sourceEvidence: Object.freeze({ ...claim.sourceEvidence }),
      targetEvidence: Object.freeze({ ...claim.targetEvidence }),
      annotationId: claim.annotationId, resolutionStatus: "not-confirmed" as const
    });
  });
  return Object.freeze({
    version: NARRATIVE_INDIRECT_REFERENCE_EVIDENCE_VERSION,
    claims: Object.freeze(claims), supportedCount, ambiguousCount,
    limitations: Object.freeze([
      "Las relaciones proceden exclusivamente de anotaciones upstream explícitas; este módulo no las descubre ni las interpreta.",
      "supported significa que la anotación fue suministrada como supported, no que el sistema haya demostrado semánticamente la relación.",
      "Los dos fragmentos se verifican contra snapshots exactos; su presencia no prueba por sí sola la relación declarada.",
      "Las relaciones indirectas no son correferencia y no se convierten automáticamente en antecedentes pronominales.",
      "No se infieren relaciones por posesión, proximidad, conocimiento del mundo ni continuidad narrativa.",
      "Todas las afirmaciones mantienen resolutionStatus not-confirmed y requieren evaluación lingüística."
    ])
  });
}
