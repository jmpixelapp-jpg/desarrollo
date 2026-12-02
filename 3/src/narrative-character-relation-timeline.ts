import type { DocumentSnapshot, TextEvidence } from "./contracts.js";

export const NARRATIVE_CHARACTER_RELATION_TIMELINE_VERSION = "0.1.0" as const;
export const MAX_CHARACTER_RELATION_CLAIMS = 20_000;

export interface NarrativeCharacterRelationClaim {
  readonly claimId: string;
  readonly sourceEntityId: string;
  readonly targetEntityId: string;
  readonly relationId: string;
  readonly relationLabel: string;
  readonly status: "supported" | "ambiguous";
  readonly sourceEvidence: TextEvidence;
  readonly targetEvidence: TextEvidence;
  readonly relationEvidence: TextEvidence;
}
export interface NarrativeCharacterRelationOccurrence {
  readonly claim: NarrativeCharacterRelationClaim;
  readonly documentOrder: number;
}
export interface NarrativeCharacterRelationTransition {
  readonly sourceEntityId: string;
  readonly targetEntityId: string;
  readonly fromRelationId: string;
  readonly fromRelationLabel: string;
  readonly toRelationId: string;
  readonly toRelationLabel: string;
  readonly fromClaimId: string;
  readonly toClaimId: string;
  readonly fromEvidence: readonly [TextEvidence, TextEvidence, TextEvidence];
  readonly toEvidence: readonly [TextEvidence, TextEvidence, TextEvidence];
  readonly status: "relationship-change-candidate";
  readonly reviewStatus: "requires-human-review";
}
export interface NarrativeCharacterRelationTimeline {
  readonly sourceEntityId: string;
  readonly targetEntityId: string;
  readonly occurrences: readonly NarrativeCharacterRelationOccurrence[];
  readonly transitions: readonly NarrativeCharacterRelationTransition[];
  readonly ambiguousOccurrenceCount: number;
  readonly status: "relationship-history-candidate" | "ambiguous-relationship-history";
}
export interface NarrativeCharacterRelationTimelineReport {
  readonly version: typeof NARRATIVE_CHARACTER_RELATION_TIMELINE_VERSION;
  readonly projectId: string;
  readonly snapshotCount: number;
  readonly receivedClaimCount: number;
  readonly timelines: readonly NarrativeCharacterRelationTimeline[];
  readonly transitionCount: number;
  readonly limitations: readonly string[];
}
function requireId(value: unknown, label: string, max = 256): asserts value is string {
  if (typeof value !== "string" || !value.trim() || value !== value.trim() || value.length > max) {
    throw new TypeError(label + " debe ser un identificador canónico.");
  }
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
 * Traza relaciones explícitamente anotadas entre pares dirigidos de personajes.
 * Un cambio de relationId produce un candidato de transición; la ausencia de una
 * relación en un documento nunca se interpreta como ruptura o desaparición.
 */
export function analyzeNarrativeCharacterRelationTimelines(input: {
  readonly projectId: string;
  readonly snapshots: readonly DocumentSnapshot[];
  readonly claims: readonly NarrativeCharacterRelationClaim[];
}): NarrativeCharacterRelationTimelineReport {
  if (!input || typeof input !== "object") throw new TypeError("input es obligatorio.");
  requireId(input.projectId, "projectId");
  if (!Array.isArray(input.snapshots) || input.snapshots.length < 1 || input.snapshots.length > 1_000 ||
      !Array.isArray(input.claims) || input.claims.length > MAX_CHARACTER_RELATION_CLAIMS) {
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
  const grouped = new Map<string, NarrativeCharacterRelationOccurrence[]>();
  for (let index = 0; index < input.claims.length; index += 1) {
    const claim = input.claims[index];
    if (!claim || (claim.status !== "supported" && claim.status !== "ambiguous")) {
      throw new TypeError("claims[" + index + "] inválida.");
    }
    requireId(claim.claimId, "claim.claimId", 512);
    requireId(claim.sourceEntityId, "claim.sourceEntityId");
    requireId(claim.targetEntityId, "claim.targetEntityId");
    requireId(claim.relationId, "claim.relationId");
    if (claim.sourceEntityId === claim.targetEntityId) throw new RangeError("Una relación entre personajes requiere dos entidades distintas.");
    if (ids.has(claim.claimId)) throw new RangeError("claimId duplicado.");
    ids.add(claim.claimId);
    if (typeof claim.relationLabel !== "string" || !claim.relationLabel.trim() || claim.relationLabel.length > 1_000) {
      throw new TypeError("relationLabel debe ser una etiqueta no vacía.");
    }
    const sourceSnapshot = snapshots.get(claim.sourceEvidence?.documentId);
    const targetSnapshot = snapshots.get(claim.targetEvidence?.documentId);
    const relationSnapshot = snapshots.get(claim.relationEvidence?.documentId);
    if (!sourceSnapshot || !targetSnapshot || !relationSnapshot || sourceSnapshot.snapshot.documentId !== targetSnapshot.snapshot.documentId ||
        sourceSnapshot.snapshot.revision !== targetSnapshot.snapshot.revision || sourceSnapshot.snapshot.documentId !== relationSnapshot.snapshot.documentId ||
        sourceSnapshot.snapshot.revision !== relationSnapshot.snapshot.revision) {
      throw new RangeError("Las evidencias de ambos personajes deben pertenecer al mismo snapshot incluido.");
    }
    validateEvidence(claim.sourceEvidence, sourceSnapshot.snapshot, "sourceEvidence");
    validateEvidence(claim.targetEvidence, targetSnapshot.snapshot, "targetEvidence");
    validateEvidence(claim.relationEvidence, relationSnapshot.snapshot, "relationEvidence");
    if (claim.relationLabel !== claim.relationEvidence.excerpt) throw new RangeError("relationLabel debe coincidir con la evidencia exacta de la relación.");
    const occurrence = Object.freeze({
      claim: Object.freeze({ ...claim,
        sourceEvidence: Object.freeze({ ...claim.sourceEvidence }),
        targetEvidence: Object.freeze({ ...claim.targetEvidence }),
        relationEvidence: Object.freeze({ ...claim.relationEvidence }) }),
      documentOrder: sourceSnapshot.order
    });
    const key = JSON.stringify([claim.sourceEntityId, claim.targetEntityId]);
    const list = grouped.get(key) ?? [];
    list.push(occurrence);
    grouped.set(key, list);
  }
  let transitionCount = 0;
  const timelines = [...grouped.entries()].map(([key, occurrences]) => {
    const [sourceEntityId, targetEntityId] = JSON.parse(key) as [string, string];
    occurrences.sort((a, b) => a.documentOrder - b.documentOrder ||
      Math.min(a.claim.sourceEvidence.start, a.claim.targetEvidence.start) -
      Math.min(b.claim.sourceEvidence.start, b.claim.targetEvidence.start));
    const transitions: NarrativeCharacterRelationTransition[] = [];
    let previousSupported: NarrativeCharacterRelationOccurrence | undefined;
    for (const occurrence of occurrences) {
      if (occurrence.claim.status === "ambiguous") continue;
      if (previousSupported && previousSupported.claim.relationId !== occurrence.claim.relationId) {
        transitions.push(Object.freeze({
          sourceEntityId, targetEntityId,
          fromRelationId: previousSupported.claim.relationId,
          fromRelationLabel: previousSupported.claim.relationLabel,
          toRelationId: occurrence.claim.relationId,
          toRelationLabel: occurrence.claim.relationLabel,
          fromClaimId: previousSupported.claim.claimId,
          toClaimId: occurrence.claim.claimId,
          fromEvidence: Object.freeze([previousSupported.claim.sourceEvidence, previousSupported.claim.targetEvidence, previousSupported.claim.relationEvidence]) as readonly [TextEvidence, TextEvidence, TextEvidence],
          toEvidence: Object.freeze([occurrence.claim.sourceEvidence, occurrence.claim.targetEvidence, occurrence.claim.relationEvidence]) as readonly [TextEvidence, TextEvidence, TextEvidence],
          status: "relationship-change-candidate" as const,
          reviewStatus: "requires-human-review" as const
        }));
      }
      previousSupported = occurrence;
    }
    transitionCount += transitions.length;
    const ambiguousOccurrenceCount = occurrences.filter(item => item.claim.status === "ambiguous").length;
    return Object.freeze({
      sourceEntityId, targetEntityId,
      occurrences: Object.freeze(occurrences),
      transitions: Object.freeze(transitions),
      ambiguousOccurrenceCount,
      status: ambiguousOccurrenceCount ? "ambiguous-relationship-history" as const : "relationship-history-candidate" as const
    });
  }).sort((a, b) => a.sourceEntityId.localeCompare(b.sourceEntityId) || a.targetEntityId.localeCompare(b.targetEntityId));
  return Object.freeze({
    version: NARRATIVE_CHARACTER_RELATION_TIMELINE_VERSION,
    projectId: input.projectId,
    snapshotCount: input.snapshots.length,
    receivedClaimCount: input.claims.length,
    timelines: Object.freeze(timelines),
    transitionCount,
    limitations: Object.freeze([
      "Las relaciones y su orientación proceden de afirmaciones explícitas upstream; no se extraen ni interpretan aquí.",
      "La comparación se limita al mismo par dirigido de entityId; invertir source y target crea otra trayectoria.",
      "Un cambio de relationId es candidato para revisión, no una relación modificada confirmada.",
      "La ausencia de una afirmación en un documento no significa ruptura, negación ni desaparición de la relación.",
      "Las afirmaciones ambiguas se conservan, pero no generan transiciones ni reemplazan la última afirmación supported.",
      "La agrupación por entityId no verifica identidad, atribución, reciprocidad ni continuidad real entre documentos.",
      "No se deducen emociones, parentesco, causalidad, intención ni equivalencias entre etiquetas de distintos idiomas."
    ])
  });
}
