import type { DocumentSnapshot, TextEvidence } from "./contracts.js";

export const NARRATIVE_CHARACTER_DENOMINATION_AUDIT_VERSION = "0.1.0" as const;
export const MAX_CHARACTER_DENOMINATION_CLAIMS = 20_000;

export interface NarrativeCharacterDenominationClaim {
  readonly claimId: string;
  readonly entityId: string;
  readonly denomination: string;
  readonly kind: "alias" | "title" | "role" | "epithet" | "other-explicit";
  readonly status: "supported" | "ambiguous";
  readonly evidence: TextEvidence;
}
export interface NarrativeCharacterDenominationOccurrence {
  readonly claim: NarrativeCharacterDenominationClaim;
  readonly documentOrder: number;
}
export interface NarrativeCharacterDenominationTrail {
  readonly entityId: string;
  readonly normalizedDenomination: string;
  readonly kinds: readonly NarrativeCharacterDenominationClaim["kind"][];
  readonly occurrenceCount: number;
  readonly distinctDocumentCount: number;
  readonly supportedOccurrenceCount: number;
  readonly ambiguousOccurrenceCount: number;
  readonly occurrences: readonly NarrativeCharacterDenominationOccurrence[];
  readonly status: "continuity-candidate" | "ambiguous-continuity";
  readonly reviewStatus: "requires-human-review";
}
export interface NarrativeCharacterDenominationCollision {
  readonly normalizedDenomination: string;
  readonly entityIds: readonly string[];
  readonly claimIds: readonly string[];
  readonly status: "cross-entity-collision-candidate";
  readonly reviewStatus: "requires-human-review";
}
export interface NarrativeCharacterDenominationAuditReport {
  readonly version: typeof NARRATIVE_CHARACTER_DENOMINATION_AUDIT_VERSION;
  readonly projectId: string;
  readonly snapshotCount: number;
  readonly receivedClaimCount: number;
  readonly trails: readonly NarrativeCharacterDenominationTrail[];
  readonly crossEntityCollisions: readonly NarrativeCharacterDenominationCollision[];
  readonly limitations: readonly string[];
}
function requireId(value: unknown, label: string, max = 256): asserts value is string {
  if (typeof value !== "string" || !value.trim() || value !== value.trim() || value.length > max) {
    throw new TypeError(label + " debe ser un identificador canónico.");
  }
}
function normalizeDenomination(value: string): string {
  return value.normalize("NFC").trim().replace(/\s+/gu, " ").toLocaleLowerCase("und");
}
function validateEvidence(evidence: TextEvidence, snapshot: DocumentSnapshot, label: string): void {
  if (!evidence || evidence.projectId !== snapshot.projectId ||
      evidence.documentId !== snapshot.documentId || evidence.revision !== snapshot.revision ||
      !Number.isSafeInteger(evidence.start) || !Number.isSafeInteger(evidence.end) ||
      evidence.start < 0 || evidence.end <= evidence.start || evidence.end > snapshot.text.length ||
      typeof evidence.excerpt !== "string" || snapshot.text.slice(evidence.start, evidence.end) !== evidence.excerpt ||
      evidence.excerpt.length !== evidence.end - evidence.start) {
    throw new RangeError(label + " no coincide exactamente con el snapshot.");
  }
  const splits = (offset: number) => offset > 0 && offset < snapshot.text.length &&
    snapshot.text.charCodeAt(offset - 1) >= 0xd800 && snapshot.text.charCodeAt(offset - 1) <= 0xdbff &&
    snapshot.text.charCodeAt(offset) >= 0xdc00 && snapshot.text.charCodeAt(offset) <= 0xdfff;
  if (splits(evidence.start) || splits(evidence.end)) throw new RangeError(label + " divide un par sustituto Unicode.");
}

/**
 * Audita denominaciones explícitamente anotadas por un productor upstream.
 * Agrupa formas por entityId sin deducir alias; señala colisiones entre entidades
 * para revisión y nunca fusiona identidades.
 */
export function auditNarrativeCharacterDenominations(input: {
  readonly projectId: string;
  readonly snapshots: readonly DocumentSnapshot[];
  readonly claims: readonly NarrativeCharacterDenominationClaim[];
}): NarrativeCharacterDenominationAuditReport {
  if (!input || typeof input !== "object") throw new TypeError("input es obligatorio.");
  requireId(input.projectId, "projectId");
  if (!Array.isArray(input.snapshots) || input.snapshots.length < 1 || input.snapshots.length > 1_000 ||
      !Array.isArray(input.claims) || input.claims.length > MAX_CHARACTER_DENOMINATION_CLAIMS) {
    throw new RangeError("Snapshots o afirmaciones fuera de los límites admitidos.");
  }
  const snapshots = new Map<string, { snapshot: DocumentSnapshot; order: number }>();
  for (let order = 0; order < input.snapshots.length; order += 1) {
    const snapshot = input.snapshots[order];
    if (!snapshot || snapshot.projectId !== input.projectId || typeof snapshot.text !== "string") {
      throw new RangeError("Todos los snapshots deben pertenecer al proyecto.");
    }
    requireId(snapshot.documentId, "snapshot.documentId");
    if (!Number.isSafeInteger(snapshot.revision) || snapshot.revision < 0 || snapshots.has(snapshot.documentId)) {
      throw new RangeError("Revisión inválida o documento duplicado.");
    }
    snapshots.set(snapshot.documentId, { snapshot, order });
  }
  const ids = new Set<string>();
  const grouped = new Map<string, NarrativeCharacterDenominationOccurrence[]>();
  const byDenomination = new Map<string, Map<string, string[]>>();
  for (let index = 0; index < input.claims.length; index += 1) {
    const claim = input.claims[index];
    if (!claim || !["alias", "title", "role", "epithet", "other-explicit"].includes(claim.kind) ||
        !["supported", "ambiguous"].includes(claim.status)) throw new TypeError("claims[" + index + "] inválida.");
    requireId(claim.claimId, "claim.claimId", 512);
    requireId(claim.entityId, "claim.entityId");
    if (ids.has(claim.claimId)) throw new RangeError("claimId duplicado.");
    ids.add(claim.claimId);
    if (typeof claim.denomination !== "string" || !claim.denomination.trim() ||
        claim.denomination.length > 2_000 || claim.denomination !== claim.evidence?.excerpt) {
      throw new TypeError("La denominación debe coincidir con la evidencia textual.");
    }
    const located = snapshots.get(claim.evidence.documentId);
    if (!located) throw new RangeError("La evidencia refiere un documento no incluido.");
    validateEvidence(claim.evidence, located.snapshot, "claims[" + index + "].evidence");
    const normalized = normalizeDenomination(claim.denomination);
    if (!normalized) throw new TypeError("La denominación normalizada no puede quedar vacía.");
    const occurrence = Object.freeze({ claim: Object.freeze({ ...claim, evidence: Object.freeze({ ...claim.evidence }) }), documentOrder: located.order });
    const key = JSON.stringify([claim.entityId, normalized]);
    const list = grouped.get(key) ?? [];
    list.push(occurrence);
    grouped.set(key, list);
    const owners = byDenomination.get(normalized) ?? new Map<string, string[]>();
    const ownerClaims = owners.get(claim.entityId) ?? [];
    ownerClaims.push(claim.claimId);
    owners.set(claim.entityId, ownerClaims);
    byDenomination.set(normalized, owners);
  }
  const trails = [...grouped.entries()].map(([key, occurrences]) => {
    const [entityId, normalizedDenomination] = JSON.parse(key) as [string, string];
    occurrences.sort((a, b) => a.documentOrder - b.documentOrder || a.claim.evidence.start - b.claim.evidence.start);
    const supported = occurrences.filter(item => item.claim.status === "supported").length;
    const kinds = [...new Set(occurrences.map(item => item.claim.kind))];
    return Object.freeze({ entityId, normalizedDenomination, kinds: Object.freeze(kinds),
      occurrenceCount: occurrences.length,
      distinctDocumentCount: new Set(occurrences.map(item => item.claim.evidence.documentId)).size,
      supportedOccurrenceCount: supported,
      ambiguousOccurrenceCount: occurrences.length - supported,
      occurrences: Object.freeze(occurrences),
      status: supported > 0 ? "continuity-candidate" as const : "ambiguous-continuity" as const,
      reviewStatus: "requires-human-review" as const });
  }).sort((a, b) => a.entityId.localeCompare(b.entityId) || a.normalizedDenomination.localeCompare(b.normalizedDenomination));
  const crossEntityCollisions = [...byDenomination.entries()]
    .filter(([, owners]) => owners.size > 1)
    .map(([normalizedDenomination, owners]) => Object.freeze({
      normalizedDenomination, entityIds: Object.freeze([...owners.keys()].sort()),
      claimIds: Object.freeze([...owners.values()].flat().sort()),
      status: "cross-entity-collision-candidate" as const,
      reviewStatus: "requires-human-review" as const
    })).sort((a, b) => a.normalizedDenomination.localeCompare(b.normalizedDenomination));
  return Object.freeze({ version: NARRATIVE_CHARACTER_DENOMINATION_AUDIT_VERSION,
    projectId: input.projectId, snapshotCount: input.snapshots.length,
    receivedClaimCount: input.claims.length, trails: Object.freeze(trails),
    crossEntityCollisions: Object.freeze(crossEntityCollisions),
    limitations: Object.freeze([
      "Cada denominación y su tipo proceden de afirmaciones explícitas upstream; este módulo no descubre alias ni roles.",
      "Una trayectoria agrupa texto por entityId aportado upstream y no confirma que las formas designen al mismo personaje.",
      "Una colisión de denominación entre entityId distintos solo es una alerta para revisión; no implica que sean la misma persona.",
      "Las afirmaciones ambiguas se conservan y nunca se elevan a supported.",
      "No se infieren cambios de nombre, títulos equivalentes, relaciones de rol, alias, ni fusiones de entidades.",
      "Las pruebas sintéticas estructurales no acreditan comprensión lingüística ni validación humana."
    ]) });
}
