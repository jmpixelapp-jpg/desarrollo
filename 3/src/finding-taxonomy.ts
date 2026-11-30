import type { DocumentSnapshot, EngineFinding, FindingStatus, TextEvidence } from "./contracts.js";

export const EDITORIAL_FINDING_TAXONOMY_VERSION = "1.0.0" as const;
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
  readonly confidence?: number;
  readonly explanation: string;
  readonly limitations: readonly string[];
  readonly extractor: { readonly name: string; readonly version: string };
}

const STATUSES: readonly FindingStatus[] = ["candidate", "supported", "ambiguous", "insufficient-evidence", "rejected"];
function oneOf<T extends string>(value: unknown, values: readonly T[]): value is T {
  return typeof value === "string" && values.includes(value as T);
}
function requireText(value: unknown, field: string): asserts value is string {
  if (typeof value !== "string" || !value.trim()) throw new TypeError(field + " debe ser un texto no vacío.");
}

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
  if (input.confidence !== undefined && (typeof input.confidence !== "number" ||
      !Number.isFinite(input.confidence) || input.confidence < 0 || input.confidence > 1)) {
    throw new RangeError("confidence debe estar entre 0 y 1.");
  }
  if (!Array.isArray(input.evidence) || input.evidence.length === 0) throw new TypeError("evidence debe contener al menos una evidencia.");
  if (!Array.isArray(input.limitations) || input.limitations.some(item => typeof item !== "string")) {
    throw new TypeError("limitations debe ser una lista de textos.");
  }
  const evidence = input.evidence.map((item, index): TextEvidence => {
    if (!item || typeof item !== "object") throw new TypeError("evidence[" + index + "] debe ser un objeto.");
    if (item.projectId !== snapshot.projectId || item.documentId !== snapshot.documentId || item.revision !== snapshot.revision) {
      throw new RangeError("evidence[" + index + "] pertenece a otro proyecto, documento o revisión.");
    }
    if (!Number.isSafeInteger(item.start) || !Number.isSafeInteger(item.end) ||
        item.start < 0 || item.end <= item.start || item.end > snapshot.text.length) {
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
    ...(input.confidence === undefined ? {} : { confidence: input.confidence }),
    explanation: input.explanation,
    limitations: Object.freeze([...input.limitations]),
    extractor: Object.freeze({ name: input.extractor.name, version: input.extractor.version })
  });
}
