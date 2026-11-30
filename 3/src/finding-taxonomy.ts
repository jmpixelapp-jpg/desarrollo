import type { DocumentSnapshot, EngineFinding, FindingStatus, TextEvidence } from "./contracts.js";

export const EDITORIAL_FINDING_TAXONOMY_VERSION = "1.1.0" as const;
export const FINDING_DOMAINS = ["linguistic", "style", "structure", "continuity", "plot", "omission", "writing", "translation"] as const;
export type FindingDomain = typeof FINDING_DOMAINS[number];
export const FINDING_CATEGORIES = [
  "spelling", "punctuation", "grammar", "syntax", "lexical-choice", "clarity", "ambiguity",
  "repetition", "redundancy", "register", "voice", "tone", "rhythm", "dialogue",
  "structure", "transition", "pacing", "character-continuity", "object-continuity",
  "location-continuity", "temporal-continuity", "relationship-continuity", "plot-coherence",
  "causality", "open-thread", "unresolved-arc", "missing-information", "translation-omission",
  "translation-addition", "translation-alignment", "terminology", "other"
] as const;
export type FindingCategory = typeof FINDING_CATEGORIES[number];
export const FINDING_SEVERITIES = ["info", "minor", "moderate", "major", "critical"] as const;
export type FindingSeverity = typeof FINDING_SEVERITIES[number];
export const FINDING_SCOPES = ["token", "sentence", "paragraph", "scene", "chapter", "document", "project"] as const;
export type FindingScope = typeof FINDING_SCOPES[number];
export const FINDING_REVIEW_STATES = ["unreviewed", "accepted", "dismissed", "deferred", "intentionally-open", "not-verifiable"] as const;
export type FindingReviewState = typeof FINDING_REVIEW_STATES[number];

export interface EditorialFindingValue {
  readonly taxonomyVersion: typeof EDITORIAL_FINDING_TAXONOMY_VERSION;
  readonly domain: FindingDomain;
  readonly category: FindingCategory;
  readonly severity: FindingSeverity;
  readonly scope: FindingScope;
  readonly reviewState: FindingReviewState;
  readonly recurrenceKey?: string;
  readonly impact: string;
  readonly recommendation?: string;
  readonly relatedEvidence?: readonly RelatedEditorialEvidence[];
}

export interface CreateEditorialFindingInput {
  readonly id: string;
  readonly status: FindingStatus;
  readonly domain: FindingDomain;
  readonly category: FindingCategory;
  readonly severity: FindingSeverity;
  readonly scope: FindingScope;
  readonly reviewState?: FindingReviewState;
  readonly recurrenceKey?: string;
  readonly impact: string;
  readonly recommendation?: string;
  readonly evidence: readonly TextEvidence[];
  readonly explanation: string;
  readonly limitations: readonly string[];
  readonly extractor: { readonly name: string; readonly version: string };
}

export type RelatedEvidenceKind =
  | "approved-profile-source"
  | "previous-revision"
  | "cross-document-reference"
  | "causal-source"
  | "other";

export interface RelatedEditorialEvidence extends TextEvidence {
  readonly relationKind: RelatedEvidenceKind;
  readonly sourceId: string;
  readonly sourceTimestamp?: number;
}

export interface CreateEditorialFindingAcrossSnapshotsInput extends CreateEditorialFindingInput {
  readonly relatedEvidence: readonly RelatedEditorialEvidence[];
}

const RELATED_EVIDENCE_KINDS: readonly RelatedEvidenceKind[] = [
  "approved-profile-source", "previous-revision", "cross-document-reference",
  "causal-source", "other"
];

const STATUSES: readonly FindingStatus[] = ["candidate", "supported", "ambiguous", "insufficient-evidence", "rejected"];
function oneOf<T extends string>(value: unknown, values: readonly T[]): value is T {
  return typeof value === "string" && values.includes(value as T);
}
function requireText(value: unknown, field: string): asserts value is string {
  if (typeof value !== "string" || !value.trim()) throw new TypeError(field + " debe ser un texto no vacío.");
}



/**
 * Creates an editorial finding whose primary evidence belongs to one snapshot
 * and whose related evidence is validated against explicitly supplied snapshots.
 */
export function createEditorialFindingAcrossSnapshots(
  primarySnapshot: DocumentSnapshot,
  relatedSnapshots: readonly DocumentSnapshot[],
  input: CreateEditorialFindingAcrossSnapshotsInput
): EngineFinding<EditorialFindingValue> {
  if (!Array.isArray(relatedSnapshots) ||
      relatedSnapshots.length > RELATED_SNAPSHOT_LIMIT) {
    throw new RangeError("relatedSnapshots debe contener hasta 500 instantáneas.");
  }
  if (!input || !Array.isArray(input.relatedEvidence) ||
      input.relatedEvidence.length < 1 ||
      input.relatedEvidence.length > RELATED_EVIDENCE_LIMIT) {
    throw new RangeError("relatedEvidence debe contener entre 1 y 100 evidencias relacionadas.");
  }
  const base = createEditorialFinding(primarySnapshot, input);
  const snapshots = new Map<string, DocumentSnapshot>();
  const primaryKey = JSON.stringify([primarySnapshot.documentId, primarySnapshot.revision]);
  snapshots.set(primaryKey, primarySnapshot);
  let totalTextUnits = 0;
  for (let index = 0; index < relatedSnapshots.length; index += 1) {
    const snapshot = relatedSnapshots[index];
    if (!snapshot || typeof snapshot !== "object" ||
        snapshot.projectId !== primarySnapshot.projectId ||
        typeof snapshot.documentId !== "string" || !snapshot.documentId.trim() ||
        !Number.isSafeInteger(snapshot.revision) || snapshot.revision < 0 ||
        typeof snapshot.text !== "string") {
      throw new TypeError("relatedSnapshots[" + index + "] no pertenece al proyecto o no es válida.");
    }
    const key = JSON.stringify([snapshot.documentId, snapshot.revision]);
    if (snapshots.has(key)) throw new RangeError("relatedSnapshots contiene una identidad documental duplicada o repite el snapshot primario.");
    totalTextUnits += snapshot.text.length;
    if (totalTextUnits > 64 * 1024 * 1024) {
      throw new RangeError("relatedSnapshots supera el presupuesto total de texto.");
    }
    snapshots.set(key, snapshot);
  }

  const seen = new Set<string>();
  const relatedEvidence = input.relatedEvidence.map((item, index): RelatedEditorialEvidence => {
    if (!item || typeof item !== "object" ||
        item.projectId !== primarySnapshot.projectId ||
        typeof item.documentId !== "string" || !item.documentId.trim() ||
        !Number.isSafeInteger(item.revision) || item.revision < 0 ||
        !RELATED_EVIDENCE_KINDS.includes(item.relationKind) ||
        typeof item.sourceId !== "string" || !item.sourceId.trim() ||
        (item.sourceTimestamp !== undefined &&
          (!Number.isSafeInteger(item.sourceTimestamp) || item.sourceTimestamp < 0)) ||
        !Number.isSafeInteger(item.start) || !Number.isSafeInteger(item.end) ||
        item.start < 0 || item.end <= item.start ||
        typeof item.excerpt !== "string") {
      throw new TypeError("relatedEvidence[" + index + "] tiene metadatos u offsets inválidos.");
    }
    const key = JSON.stringify([item.documentId, item.revision]);
    const snapshot = snapshots.get(key);
    if (!snapshot) {
      throw new RangeError("relatedEvidence[" + index + "] no tiene una instantánea exacta de respaldo.");
    }
    if (item.end > snapshot.text.length ||
        splitsSurrogatePair(snapshot.text, item.start) ||
        splitsSurrogatePair(snapshot.text, item.end)) {
      throw new RangeError("relatedEvidence[" + index + "] tiene offsets UTF-16 fuera de rango.");
    }
    if (snapshot.text.slice(item.start, item.end) !== item.excerpt) {
      throw new RangeError("relatedEvidence[" + index + "].excerpt no coincide con el texto de origen.");
    }
    const identity = JSON.stringify([
      item.projectId, item.documentId, item.revision, item.start,
      item.end, item.relationKind, item.sourceId
    ]);
    if (seen.has(identity)) throw new RangeError("relatedEvidence contiene una evidencia duplicada.");
    seen.add(identity);
    return Object.freeze({
      projectId: item.projectId, documentId: item.documentId,
      revision: item.revision, start: item.start, end: item.end,
      excerpt: item.excerpt, relationKind: item.relationKind,
      sourceId: item.sourceId,
      ...(item.sourceTimestamp === undefined ? {} : { sourceTimestamp: item.sourceTimestamp })
    });
  });
  const value: EditorialFindingValue = Object.freeze({
    ...base.value,
    relatedEvidence: Object.freeze(relatedEvidence)
  });
  return Object.freeze({ ...base, value });
}
