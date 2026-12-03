import type { DocumentSnapshot, TextEvidence } from "./contracts.js";

export const NARRATIVE_IDENTITY_CLAIM_AUDIT_VERSION = "0.1.0" as const;
export const MAX_IDENTITY_CLAIMS = 50_000;
export const MAX_IDENTITY_SNAPSHOTS = 1_000;
/** Límite de pares interdocumentales para mantener acotado el coste cuadrático. */
export const MAX_IDENTITY_CLAIM_PAIRS = 250_000;

export interface NarrativeIdentityClaim {
  readonly claimId: string;
  readonly entityId: string;
  /** Identificador atómico y controlado por el productor, no una etiqueta libre. */
  readonly attributeId: string;
  /** Valor explícito aportado por el productor; nunca se extrae de forma implícita aquí. */
  readonly assertedValue: string;
  readonly status: "supported" | "ambiguous";
  readonly evidence: TextEvidence;
}
export interface NarrativeIdentityClaimAuditInput {
  readonly projectId: string;
  readonly snapshots: readonly DocumentSnapshot[];
  readonly claims: readonly NarrativeIdentityClaim[];
}
export interface NarrativeIdentityConflictCandidate {
  readonly entityId: string;
  readonly attributeId: string;
  readonly left: NarrativeIdentityClaim;
  readonly right: NarrativeIdentityClaim;
  readonly status: "conflict-candidate";
  readonly reviewStatus: "requires-human-review";
  readonly reason: "different-explicit-values-for-same-attribute";
}
export interface NarrativeIdentityClaimAuditReport {
  readonly version: typeof NARRATIVE_IDENTITY_CLAIM_AUDIT_VERSION;
  readonly projectId: string;
  readonly snapshotCount: number;
  readonly receivedClaimCount: number;
  readonly comparedPairCount: number;
  readonly equalValuePairCount: number;
  readonly excludedAmbiguousPairCount: number;
  readonly conflictCandidates: readonly NarrativeIdentityConflictCandidate[];
  readonly limitations: readonly string[];
}

function requireCanonicalId(value: unknown, label: string, max = 256): asserts value is string {
  if (typeof value !== "string" || !value.trim() || value !== value.trim() || value.length > max) {
    throw new TypeError(label + " debe ser un identificador canónico no vacío de hasta " + max + " unidades.");
  }
}
function splitsSurrogatePair(text: string, offset: number): boolean {
  if (offset <= 0 || offset >= text.length) return false;
  const before = text.charCodeAt(offset - 1);
  const after = text.charCodeAt(offset);
  return before >= 0xd800 && before <= 0xdbff && after >= 0xdc00 && after <= 0xdfff;
}
function normalizedValue(value: string): string {
  return value.normalize("NFC").trim().toLowerCase();
}
function validateEvidence(
  evidence: TextEvidence,
  projectId: string,
  snapshots: ReadonlyMap<string, DocumentSnapshot>,
  label: string
): void {
  if (!evidence || typeof evidence !== "object") throw new TypeError(label + " debe contener evidencia.");
  const snapshot = snapshots.get(evidence.documentId);
  if (!snapshot || evidence.projectId !== projectId ||
      evidence.projectId !== snapshot.projectId ||
      evidence.revision !== snapshot.revision ||
      !Number.isSafeInteger(evidence.start) || !Number.isSafeInteger(evidence.end) ||
      evidence.start < 0 || evidence.end <= evidence.start ||
      evidence.end > snapshot.text.length ||
      splitsSurrogatePair(snapshot.text, evidence.start) ||
      splitsSurrogatePair(snapshot.text, evidence.end) ||
      typeof evidence.excerpt !== "string" ||
      snapshot.text.slice(evidence.start, evidence.end) !== evidence.excerpt) {
    throw new RangeError(label + " no coincide exactamente con el snapshot del proyecto, documento y revisión.");
  }
}

/**
 * Compara afirmaciones explícitas ya atribuidas por un productor upstream.
 * Solo compara el mismo entityId y attributeId entre documentos distintos.
 * Un valor diferente produce un candidato para revisión, nunca una contradicción confirmada.
 */
export function auditNarrativeIdentityClaims(
  input: NarrativeIdentityClaimAuditInput
): NarrativeIdentityClaimAuditReport {
  if (!input || typeof input !== "object") throw new TypeError("input es obligatorio.");
  requireCanonicalId(input.projectId, "projectId");
  if (!Array.isArray(input.snapshots) || input.snapshots.length < 1 ||
      input.snapshots.length > MAX_IDENTITY_SNAPSHOTS) {
    throw new RangeError("snapshots debe contener entre 1 y 1.000 documentos.");
  }
  if (!Array.isArray(input.claims) || input.claims.length > MAX_IDENTITY_CLAIMS) {
    throw new RangeError("claims debe contener como máximo 50.000 afirmaciones.");
  }
  const snapshots = new Map<string, DocumentSnapshot>();
  for (const [index, snapshot] of input.snapshots.entries()) {
    if (!snapshot || typeof snapshot !== "object" || snapshot.projectId !== input.projectId) {
      throw new RangeError("Todos los snapshots deben pertenecer al proyecto indicado.");
    }
    requireCanonicalId(snapshot.documentId, "snapshots[" + index + "].documentId");
    if (!Number.isSafeInteger(snapshot.revision) || snapshot.revision < 0 ||
        typeof snapshot.text !== "string") {
      throw new TypeError("Cada snapshot debe contener revisión y texto válidos.");
    }
    if (snapshots.has(snapshot.documentId)) {
      throw new RangeError("No se permite repetir un documentId en snapshots.");
    }
    snapshots.set(snapshot.documentId, snapshot);
  }
  const claimIds = new Set<string>();
  const groups = new Map<string, NarrativeIdentityClaim[]>();
  for (const [index, claim] of input.claims.entries()) {
    if (!claim || typeof claim !== "object") throw new TypeError("claims[" + index + "] no es válido.");
    requireCanonicalId(claim.claimId, "claimId", 512);
    requireCanonicalId(claim.entityId, "entityId");
    requireCanonicalId(claim.attributeId, "attributeId", 128);
    if (claimIds.has(claim.claimId)) throw new RangeError("Se repite claimId.");
    claimIds.add(claim.claimId);
    if (typeof claim.assertedValue !== "string" || !claim.assertedValue.trim() ||
        claim.assertedValue.length > 2_000) {
      throw new TypeError("assertedValue debe ser un valor explícito no vacío de hasta 2.000 unidades.");
    }
    if (claim.status !== "supported" && claim.status !== "ambiguous") {
      throw new TypeError("El estado de la afirmación debe ser supported o ambiguous.");
    }
    validateEvidence(claim.evidence, input.projectId, snapshots, "claims[" + index + "].evidence");
    const key = JSON.stringify([claim.entityId, claim.attributeId]);
    const group = groups.get(key) ?? [];
    group.push(claim);
    groups.set(key, group);
  }

  // Preflight antes del bucle cuadrático: cuenta solo pares entre documentos distintos.
  // El límite incluye pares ambiguos, ya que también consumen trabajo al clasificarse.
  let potentialCrossDocumentPairs = 0;
  for (const claims of groups.values()) {
    const documentCounts = new Map<string, number>();
    for (const claim of claims) {
      documentCounts.set(claim.evidence.documentId, (documentCounts.get(claim.evidence.documentId) ?? 0) + 1);
    }
    const total = claims.length;
    let sameDocumentPairs = 0;
    for (const count of documentCounts.values()) sameDocumentPairs += count * (count - 1) / 2;
    potentialCrossDocumentPairs += total * (total - 1) / 2 - sameDocumentPairs;
    if (potentialCrossDocumentPairs > MAX_IDENTITY_CLAIM_PAIRS) {
      throw new RangeError("La auditoría supera el límite de " + MAX_IDENTITY_CLAIM_PAIRS + " pares interdocumentales; divide la entrada en lotes más pequeños.");
    }
  }

  const conflicts: NarrativeIdentityConflictCandidate[] = [];
  let comparedPairCount = 0;
  let equalValuePairCount = 0;
  let excludedAmbiguousPairCount = 0;
  for (const claims of groups.values()) {
    // No compares pares del mismo documento: agrupa primero por documento para
    // que el coste del bucle coincida con el presupuesto interdocumental.
    const byDocument = new Map<string, NarrativeIdentityClaim[]>();
    for (const claim of claims) {
      const documentClaims = byDocument.get(claim.evidence.documentId) ?? [];
      documentClaims.push(claim);
      byDocument.set(claim.evidence.documentId, documentClaims);
    }
    const documents = [...byDocument.values()];
    for (let leftDocument = 0; leftDocument < documents.length; leftDocument += 1) {
      for (let rightDocument = leftDocument + 1; rightDocument < documents.length; rightDocument += 1) {
        for (const left of documents[leftDocument]!) {
          for (const right of documents[rightDocument]!) {
            if (left.status !== "supported" || right.status !== "supported") {
              excludedAmbiguousPairCount += 1;
              continue;
            }
            comparedPairCount += 1;
            if (normalizedValue(left.assertedValue) === normalizedValue(right.assertedValue)) {
              equalValuePairCount += 1;
              continue;
            }
            conflicts.push(Object.freeze({
              entityId: left.entityId,
              attributeId: left.attributeId,
              left,
              right,
              status: "conflict-candidate" as const,
              reviewStatus: "requires-human-review" as const,
              reason: "different-explicit-values-for-same-attribute" as const
            }));
          }
        }
      }
    }
  }
  return Object.freeze({
    version: NARRATIVE_IDENTITY_CLAIM_AUDIT_VERSION,
    projectId: input.projectId,
    snapshotCount: snapshots.size,
    receivedClaimCount: input.claims.length,
    comparedPairCount,
    equalValuePairCount,
    excludedAmbiguousPairCount,
    conflictCandidates: Object.freeze(conflicts),
    limitations: Object.freeze([
      "El módulo no extrae afirmaciones: compara exclusivamente valores explícitos aportados por el productor upstream.",
      "entityId es una atribución upstream y no demuestra por sí mismo identidad real entre menciones.",
      "attributeId debe representar un atributo atómico y comparable; el módulo no valida la ontología ni la equivalencia semántica de atributos.",
      "Los valores se comparan por igualdad literal normalizada en Unicode NFC, espacios exteriores y minúsculas; no se convierten unidades, fechas, números, sinónimos ni paráfrasis.",
      "Dos valores diferentes generan conflict-candidate y requieren revisión humana; no son una contradicción confirmada.",
      "Las afirmaciones ambiguas no se comparan y no se usan para confirmar ni descartar conflictos.",
      "La ausencia de una afirmación no significa negación, cambio ni contradicción.",
      "Solo se comparan pares de documentos distintos; el orden de snapshots no implica cronología.",
      "Las afirmaciones se agrupan por documento antes de comparar; el trabajo de comparación evita recorrer pares internos del mismo documento y queda acotado por el presupuesto interdocumental.",
      "La evidencia se valida contra el texto exacto, el proyecto, el documento y la revisión recibidos.",
      "El módulo no resuelve alias, no fusiona entidades y no infiere atributos a partir de nombres, pronombres o contexto."
    ])
  });
}
