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

/** Impide que un rango UTF-16 corte un par sustituto (carácter suplementario). */

/** Valida identidad, revisión, offsets UTF-16 y extractos contra el snapshot exacto. */
export function createEditorialFinding(
  snapshot: DocumentSnapshot,
  input: CreateEditorialFindingInput
): EngineFinding<EditorialFindingValue> {
  if (!snapshot || typeof snapshot !== "object") throw new TypeError("snapshot es obligatorio.");
  if (!input || typeof input !== "object") throw new TypeError("input es obligatorio.");
  requireText(snapshot.projectId, "snapshot.projectId");
  requireText(snapshot.documentId, "snapshot.documentId");
  if (!Number.isSafeInteger(snapshot.revision) || snapshot.revision < 0) throw new TypeError("snapshot.revision debe ser un entero no negativo.");
  if (typeof snapshot.text !== "string") throw new TypeError("snapshot.text debe ser una cadena.");
  requireText(input.id, "id");
  requireText(input.impact, "impact");
  requireText(input.explanation, "explanation");
  requireText(input.extractor?.name, "extractor.name");
  requireText(input.extractor?.version, "extractor.version");
  if (!oneOf(input.status, STATUSES)) throw new TypeError("status no está admitido.");
  if (!oneOf(input.domain, FINDING_DOMAINS)) throw new TypeError("domain no está admitido.");
  if (!oneOf(input.category, FINDING_CATEGORIES)) throw new TypeError("category no está admitida.");
  if (!oneOf(input.severity, FINDING_SEVERITIES)) throw new TypeError("severity no está admitida.");
  if (!oneOf(input.scope, FINDING_SCOPES)) throw new TypeError("scope no está admitido.");
  const reviewState = input.reviewState ?? "unreviewed";
  if (!oneOf(reviewState, FINDING_REVIEW_STATES)) throw new TypeError("reviewState no está admitido.");
  if (input.recurrenceKey !== undefined) requireText(input.recurrenceKey, "recurrenceKey");
  if (input.recommendation !== undefined) requireText(input.recommendation, "recommendation");
  if ("confidence" in input) {
    throw new TypeError("confidence requiere una calibración documentada y no se admite en esta versión.");
  }
  if (!Array.isArray(input.evidence) || input.evidence.length === 0) throw new TypeError("evidence debe contener al menos una evidencia.");
  if (!Array.isArray(input.limitations) || input.limitations.some(item => typeof item !== "string")) {
    throw new TypeError("limitations debe ser una lista de textos.");
  }
  const evidence = input.evidence.map((item, index): TextEvidence => {
    if (!item || typeof item !== "object") throw new TypeError("evidence[" + index + "] debe ser un objeto.");
    if (item.projectId !== snapshot.projectId || item.documentId !== snapshot.documentId || item.revision !== snapshot.revision) {
      throw new RangeError("evidence[" + index + "] no coincide con el snapshot: pertenece a otro proyecto, documento o revisión distinta; corresponde a otra revisión.");
    }
    if (!Number.isSafeInteger(item.start) || !Number.isSafeInteger(item.end) ||
        item.start < 0 || item.end <= item.start || item.end > snapshot.text.length ||
        splitsSurrogatePair(snapshot.text, item.start) || splitsSurrogatePair(snapshot.text, item.end)) {
      throw new RangeError("evidence[" + index + "] tiene offsets UTF-16 fuera de la instantánea.");
    }
    if (typeof item.excerpt !== "string" || snapshot.text.slice(item.start, item.end) !== item.excerpt) {
      throw new RangeError("evidence[" + index + "].excerpt no coincide con los offsets del texto original.");
    }
    return Object.freeze({ ...item });
  });
  const value: EditorialFindingValue = Object.freeze({
    taxonomyVersion: EDITORIAL_FINDING_TAXONOMY_VERSION,
    domain: input.domain,
    category: input.category,
    severity: input.severity,
    scope: input.scope,
    reviewState,
    ...(input.recurrenceKey === undefined ? {} : { recurrenceKey: input.recurrenceKey }),
    impact: input.impact,
    ...(input.recommendation === undefined ? {} : { recommendation: input.recommendation })
  });
  return Object.freeze({
    id: input.id,
    kind: "literary-quality.editorial-finding",
    status: input.status,
    value,
    evidence: Object.freeze(evidence),
    explanation: input.explanation,
    limitations: Object.freeze([...input.limitations]),
    extractor: Object.freeze({ name: input.extractor.name, version: input.extractor.version })
  });
}

 
const RELATED_SNAPSHOT_LIMIT = 500;
const RELATED_EVIDENCE_LIMIT = 100;
function splitsSurrogatePair(text: string, offset: number): boolean {
  if (offset <= 0 || offset >= text.length) return false;
  const before = text.charCodeAt(offset - 1), after = text.charCodeAt(offset);
  return before >= 0xd800 && before <= 0xdbff && after >= 0xdc00 && after <= 0xdfff;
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
