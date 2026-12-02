import type { DocumentSnapshot, TextEvidence } from "./contracts.js";

export const NARRATIVE_CHARACTER_ROLE_TIMELINE_VERSION = "0.1.0" as const;
export const MAX_CHARACTER_ROLE_CLAIMS = 20_000;

export interface NarrativeCharacterRoleClaim {
  readonly claimId: string;
  readonly entityId: string;
  readonly roleId: string;
  readonly roleLabel: string;
  readonly status: "supported" | "ambiguous";
  readonly evidence: TextEvidence;
}
export interface NarrativeCharacterRoleOccurrence {
  readonly claim: NarrativeCharacterRoleClaim;
  readonly documentOrder: number;
}
export interface NarrativeCharacterRoleTransition {
  readonly entityId: string;
  readonly fromRoleId: string;
  readonly fromRoleLabel: string;
  readonly toRoleId: string;
  readonly toRoleLabel: string;
  readonly fromClaimId: string;
  readonly toClaimId: string;
  readonly fromEvidence: TextEvidence;
  readonly toEvidence: TextEvidence;
  readonly status: "temporal-role-change-candidate";
  readonly reviewStatus: "requires-human-review";
}
export interface NarrativeCharacterRoleTimeline {
  readonly entityId: string;
  readonly occurrences: readonly NarrativeCharacterRoleOccurrence[];
  readonly transitions: readonly NarrativeCharacterRoleTransition[];
  readonly ambiguousOccurrenceCount: number;
  readonly status: "role-history-candidate" | "ambiguous-role-history";
}
export interface NarrativeCharacterRoleTimelineReport {
  readonly version: typeof NARRATIVE_CHARACTER_ROLE_TIMELINE_VERSION;
  readonly projectId: string;
  readonly snapshotCount: number;
  readonly receivedClaimCount: number;
  readonly timelines: readonly NarrativeCharacterRoleTimeline[];
  readonly transitionCount: number;
  readonly limitations: readonly string[];
}
function requireId(value: unknown, label: string, max = 256): asserts value is string {
  if (typeof value !== "string" || !value.trim() || value !== value.trim() || value.length > max) {
    throw new TypeError(label + " debe ser un identificador canónico.");
  }
}
function normalizeRole(value: string): string {
  return value.normalize("NFC").trim().replace(/\s+/gu, " ").toLocaleLowerCase("und");
}
function validateEvidence(e: TextEvidence, snapshot: DocumentSnapshot, label: string): void {
  if (!e || e.projectId !== snapshot.projectId || e.documentId !== snapshot.documentId ||
      e.revision !== snapshot.revision || !Number.isSafeInteger(e.start) ||
      !Number.isSafeInteger(e.end) || e.start < 0 || e.end <= e.start ||
      e.end > snapshot.text.length || typeof e.excerpt !== "string" ||
      e.excerpt.length !== e.end - e.start || snapshot.text.slice(e.start, e.end) !== e.excerpt) {
    throw new RangeError(label + " no coincide exactamente con el snapshot.");
  }
  const splits = (offset: number) => offset > 0 && offset < snapshot.text.length &&
    snapshot.text.charCodeAt(offset - 1) >= 0xd800 && snapshot.text.charCodeAt(offset - 1) <= 0xdbff &&
    snapshot.text.charCodeAt(offset) >= 0xdc00 && snapshot.text.charCodeAt(offset) <= 0xdfff;
  if (splits(e.start) || splits(e.end)) throw new RangeError(label + " divide un par sustituto Unicode.");
}

/**
 * Construye historiales de rol a partir de afirmaciones explícitas upstream.
 * Los cambios entre roles supported son candidatos temporales, nunca contradicciones
 * de identidad ni evidencia de que el productor haya atribuido correctamente el personaje.
 */
export function analyzeNarrativeCharacterRoleTimelines(input: {
  readonly projectId: string;
  readonly snapshots: readonly DocumentSnapshot[];
  readonly claims: readonly NarrativeCharacterRoleClaim[];
}): NarrativeCharacterRoleTimelineReport {
  if (!input || typeof input !== "object") throw new TypeError("input es obligatorio.");
  requireId(input.projectId, "projectId");
  if (!Array.isArray(input.snapshots) || input.snapshots.length < 1 || input.snapshots.length > 1_000 ||
      !Array.isArray(input.claims) || input.claims.length > MAX_CHARACTER_ROLE_CLAIMS) {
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
  const claimIds = new Set<string>();
  const grouped = new Map<string, NarrativeCharacterRoleOccurrence[]>();
  for (let index = 0; index < input.claims.length; index += 1) {
    const claim = input.claims[index];
    if (!claim || (claim.status !== "supported" && claim.status !== "ambiguous")) {
      throw new TypeError("claims[" + index + "] inválida.");
    }
    requireId(claim.claimId, "claim.claimId", 512);
    requireId(claim.entityId, "claim.entityId");
    requireId(claim.roleId, "claim.roleId");
    if (claimIds.has(claim.claimId)) throw new RangeError("claimId duplicado.");
    claimIds.add(claim.claimId);
    if (typeof claim.roleLabel !== "string" || !claim.roleLabel.trim() ||
        claim.roleLabel.length > 1_000 || !normalizeRole(claim.roleLabel)) {
      throw new TypeError("roleLabel debe ser una etiqueta no vacía.");
    }
    const located = snapshots.get(claim.evidence?.documentId);
    if (!located) throw new RangeError("La evidencia refiere un documento no incluido.");
    validateEvidence(claim.evidence, located.snapshot, "claims[" + index + "].evidence");
    const occurrence = Object.freeze({
      claim: Object.freeze({ ...claim, evidence: Object.freeze({ ...claim.evidence }) }),
      documentOrder: located.order
    });
    const list = grouped.get(claim.entityId) ?? [];
    list.push(occurrence);
    grouped.set(claim.entityId, list);
  }
  let transitionCount = 0;
  const timelines = [...grouped.entries()].map(([entityId, occurrences]) => {
    occurrences.sort((a, b) => a.documentOrder - b.documentOrder ||
      a.claim.evidence.start - b.claim.evidence.start || a.claim.evidence.end - b.claim.evidence.end);
    const transitions: NarrativeCharacterRoleTransition[] = [];
    let previousSupported: NarrativeCharacterRoleOccurrence | undefined;
    for (const occurrence of occurrences) {
      if (occurrence.claim.status === "ambiguous") continue;
      if (previousSupported && previousSupported.claim.roleId !== occurrence.claim.roleId) {
        transitions.push(Object.freeze({
          entityId,
          fromRoleId: previousSupported.claim.roleId,
          fromRoleLabel: previousSupported.claim.roleLabel,
          toRoleId: occurrence.claim.roleId,
          toRoleLabel: occurrence.claim.roleLabel,
          fromClaimId: previousSupported.claim.claimId,
          toClaimId: occurrence.claim.claimId,
          fromEvidence: previousSupported.claim.evidence,
          toEvidence: occurrence.claim.evidence,
          status: "temporal-role-change-candidate" as const,
          reviewStatus: "requires-human-review" as const
        }));
      }
      previousSupported = occurrence;
    }
    transitionCount += transitions.length;
    const ambiguousOccurrenceCount = occurrences.filter(item => item.claim.status === "ambiguous").length;
    return Object.freeze({
      entityId,
      occurrences: Object.freeze(occurrences),
      transitions: Object.freeze(transitions),
      ambiguousOccurrenceCount,
      status: ambiguousOccurrenceCount > 0 ? "ambiguous-role-history" as const : "role-history-candidate" as const
    });
  }).sort((a, b) => a.entityId.localeCompare(b.entityId));
  return Object.freeze({
    version: NARRATIVE_CHARACTER_ROLE_TIMELINE_VERSION,
    projectId: input.projectId,
    snapshotCount: input.snapshots.length,
    receivedClaimCount: input.claims.length,
    timelines: Object.freeze(timelines),
    transitionCount,
    limitations: Object.freeze([
      "Los roles y su orden proceden de afirmaciones explícitas upstream; no se extraen del texto.",
      "Un cambio de roleId se presenta como transición temporal candidata, no como contradicción ni como cambio confirmado.",
      "El orden de snapshots y los offsets determinan el orden observado; no se infiere cronología externa.",
      "Las afirmaciones ambiguas se conservan, pero no provocan transiciones ni sustituyen la última afirmación supported.",
      "La agrupación por entityId no verifica identidad, atribución de personaje ni continuidad entre documentos.",
      "No se deducen roles implícitos, causalidad, evolución psicológica ni equivalencias entre etiquetas de distintos idiomas."
    ])
  });
}
