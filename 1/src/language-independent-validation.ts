/**
 * RUNTIME-30 independent linguistic gold evaluation harness.
 *
 * Scores runtime outputs against exact-variant, adjudicated gold cases.
 * This module computes technical quality gates only. It never certifies human
 * competence, authenticates reviewer identities, or changes the project's
 * accredited 30-language / 97-variant acceptance counters.
 */
import {
  validateLanguageDataPackageManifest,
  verifyLanguageDataPackageAssets,
  MAX_LANGUAGE_DATA_PACKAGE_DIGEST_CHUNK_BYTES
} from "./language-data-package.js";
import { resolveLanguageTag } from "./language-catalog.js";

export const LANGUAGE_INDEPENDENT_VALIDATION_SCHEMA_VERSION = "1.0.0" as const;
export const LANGUAGE_INDEPENDENT_VALIDATION_ENGINE_VERSION = "0.1.0" as const;
export const MAX_LANGUAGE_GOLD_CASES = 100_000;
export const MAX_LANGUAGE_GOLD_CASE_TEXT_UNITS = 16_384;
export const MAX_LANGUAGE_GOLD_RESOURCE_BYTES = 32 * 1024 * 1024;
export const MAX_LANGUAGE_GOLD_PACKAGE_BYTES = 64 * 1024 * 1024;
export const DEFAULT_MINIMUM_GOLD_CASES_PER_DIMENSION = 50;
export const DEFAULT_MINIMUM_GOLD_ACCURACY = 0.95;

export type LanguageGoldDimension =
  | "morphology"
  | "syntax"
  | "contextual-sense"
  | "semantic-relations"
  | "idiom"
  | "pragmatics";

export type LanguageGoldJsonValue =
  | null
  | boolean
  | number
  | string
  | readonly LanguageGoldJsonValue[]
  | { readonly [key: string]: LanguageGoldJsonValue };

export interface LanguageGoldCase {
  readonly schemaVersion: typeof LANGUAGE_INDEPENDENT_VALIDATION_SCHEMA_VERSION;
  readonly caseId: string;
  readonly languageTag: string;
  readonly variantTag: string;
  readonly dimension: LanguageGoldDimension;
  readonly inputText: string;
  readonly expectedValue: LanguageGoldJsonValue;
  readonly goldClass: "independent-human-adjudicated";
  readonly reviewerReferences: readonly string[];
  readonly adjudicationReference: string;
  readonly reviewEvidenceReference: string;
  readonly reviewedAt: string;
  readonly resourceId: string;
  readonly resourceSha256: string;
}

export interface LanguageGoldPackageAssetInput {
  readonly resourceId: string;
  readonly bytes: Uint8Array;
}

export interface LanguageGoldPackageLoaded {
  readonly status: "loaded";
  readonly packageId: string;
  readonly languageTag: string;
  readonly caseCount: number;
  readonly resourceIntegrity: readonly {
    readonly resourceId: string;
    readonly sha256: string;
    readonly byteLength: number;
  }[];
  readonly cases: readonly LanguageGoldCase[];
}

export interface LanguageGoldPackageBlocked {
  readonly status: "pending" | "unavailable" | "rejected";
  readonly packageId?: string;
  readonly languageTag: string;
  readonly cases: readonly [];
  readonly error: { readonly code: string; readonly message: string };
}

export type LanguageGoldPackageLoadResult = LanguageGoldPackageLoaded | LanguageGoldPackageBlocked;

export interface LanguageGoldObservation {
  readonly caseId: string;
  readonly observedValue: LanguageGoldJsonValue;
}

export interface LanguageIndependentValidationSuccess {
  readonly schemaVersion: typeof LANGUAGE_INDEPENDENT_VALIDATION_SCHEMA_VERSION;
  readonly engineVersion: typeof LANGUAGE_INDEPENDENT_VALIDATION_ENGINE_VERSION;
  readonly operation: "evaluate-language-gold-cases";
  readonly status: "scored";
  readonly language: {
    readonly tag: string;
    readonly baseLanguage: string;
    readonly resolution: "exact-variant";
  };
  readonly dimension: LanguageGoldDimension;
  readonly counts: {
    readonly goldCases: number;
    readonly observedCases: number;
    readonly correctCases: number;
    readonly incorrectCases: number;
    readonly missingCases: number;
    readonly extraCases: number;
  };
  readonly metrics: {
    readonly accuracy: number;
    readonly coverage: number;
    readonly exactAgreement: number;
  };
  readonly qualityGate: {
    readonly status: "pass" | "fail";
    readonly minimumCases: number;
    readonly minimumAccuracy: number;
    readonly coverageComplete: boolean;
  };
  readonly humanValidation: {
    readonly status: "not-certified";
    readonly reason: "reviewer-competence-and-authenticity-require-independent-audit";
    readonly distinctReviewerReferenceCount: number;
    readonly casesWithAdjudicationReference: number;
  };
  readonly mismatches: readonly {
    readonly caseId: string;
    readonly expectedValue: LanguageGoldJsonValue;
    readonly observedValue: LanguageGoldJsonValue | null;
    readonly reason: "value-mismatch" | "observation-missing";
  }[];
  readonly warnings: readonly string[];
}

export interface LanguageIndependentValidationFailure {
  readonly schemaVersion: typeof LANGUAGE_INDEPENDENT_VALIDATION_SCHEMA_VERSION;
  readonly engineVersion: typeof LANGUAGE_INDEPENDENT_VALIDATION_ENGINE_VERSION;
  readonly operation: "evaluate-language-gold-cases";
  readonly status: "rejected";
  readonly language: null;
  readonly dimension: null;
  readonly error: { readonly code: string; readonly message: string };
}

export type LanguageIndependentValidationResult =
  | LanguageIndependentValidationSuccess
  | LanguageIndependentValidationFailure;

const UTC = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}\.\d{3}Z$/u;
const DIMENSIONS = new Set<LanguageGoldDimension>([
  "morphology", "syntax", "contextual-sense", "semantic-relations", "idiom", "pragmatics"
]);
const VERIFIED_GOLD_COLLECTIONS = new WeakSet<object>();

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function onlyKeys(value: Record<string, unknown>, allowed: readonly string[]): boolean {
  return Object.keys(value).every(key => allowed.includes(key));
}

function validLabel(value: unknown, maximum = 512): value is string {
  if (typeof value !== "string" || value.length === 0 || value.length > maximum ||
      value.trim() !== value) return false;
  for (let index = 0; index < value.length; index++) {
    const unit = value.charCodeAt(index);
    if (unit < 0x20 || unit === 0x7f) return false;
    if (unit >= 0xd800 && unit <= 0xdbff) {
      const next = value.charCodeAt(index + 1);
      if (!(next >= 0xdc00 && next <= 0xdfff)) return false;
      index++;
    } else if (unit >= 0xdc00 && unit <= 0xdfff) return false;
  }
  return true;
}

function validTimestamp(value: unknown): value is string {
  if (typeof value !== "string" || !UTC.test(value)) return false;
  const parsed = Date.parse(value);
  return Number.isFinite(parsed) && new Date(parsed).toISOString() === value;
}

function canonicalJson(value: unknown, depth = 0): string | null {
  if (depth > 32) return null;
  if (value === null) return "null";
  if (typeof value === "boolean") return value ? "true" : "false";
  if (typeof value === "string") return JSON.stringify(value);
  if (typeof value === "number") return Number.isFinite(value) ? JSON.stringify(value) : null;
  if (Array.isArray(value)) {
    const parts: string[] = [];
    for (const item of value) {
      const part = canonicalJson(item, depth + 1);
      if (part === null) return null;
      parts.push(part);
    }
    return "[" + parts.join(",") + "]";
  }
  if (isRecord(value)) {
    const keys = Object.keys(value).sort();
    const parts: string[] = [];
    for (const key of keys) {
      const part = canonicalJson(value[key], depth + 1);
      if (part === null) return null;
      parts.push(JSON.stringify(key) + ":" + part);
    }
    return "{" + parts.join(",") + "}";
  }
  return null;
}

function blocked(
  status: LanguageGoldPackageBlocked["status"],
  languageTag: string,
  code: string,
  message: string,
  packageId?: string
): LanguageGoldPackageBlocked {
  return Object.freeze({
    status,
    ...(packageId === undefined ? {} : { packageId }),
    languageTag,
    cases: Object.freeze([]) as readonly [],
    error: Object.freeze({ code, message })
  });
}

function failure(code: string, message: string): LanguageIndependentValidationFailure {
  return Object.freeze({
    schemaVersion: LANGUAGE_INDEPENDENT_VALIDATION_SCHEMA_VERSION,
    engineVersion: LANGUAGE_INDEPENDENT_VALIDATION_ENGINE_VERSION,
    operation: "evaluate-language-gold-cases",
    status: "rejected",
    language: null,
    dimension: null,
    error: Object.freeze({ code, message })
  });
}

function validateGoldRow(
  raw: unknown,
  resource: {
    readonly resourceId: string;
    readonly sha256: string;
    readonly sourceReference: string;
    readonly reviewEvidenceReference: string;
    readonly reviewerReferences: readonly string[];
    readonly reviewedAt: string;
    readonly languageTag: string;
  },
  exactTag: string
): LanguageGoldCase | null {
  if (!isRecord(raw) || !onlyKeys(raw, [
    "schemaVersion", "caseId", "variantTag", "dimension", "inputText",
    "expectedValue", "goldClass", "reviewerReferences", "adjudicationReference",
    "reviewEvidenceReference", "reviewedAt"
  ]) || raw.schemaVersion !== LANGUAGE_INDEPENDENT_VALIDATION_SCHEMA_VERSION ||
      !validLabel(raw.caseId, 256) || raw.variantTag !== exactTag ||
      typeof raw.dimension !== "string" || !DIMENSIONS.has(raw.dimension as LanguageGoldDimension) ||
      typeof raw.inputText !== "string" || raw.inputText.length === 0 ||
      raw.inputText.length > MAX_LANGUAGE_GOLD_CASE_TEXT_UNITS ||
      raw.goldClass !== "independent-human-adjudicated" ||
      !Array.isArray(raw.reviewerReferences) || raw.reviewerReferences.length < 2 ||
      raw.reviewerReferences.some(reference => !validLabel(reference, 256)) ||
      new Set(raw.reviewerReferences as string[]).size < 2 ||
      !validLabel(raw.adjudicationReference, 512) ||
      !validLabel(raw.reviewEvidenceReference, 512) ||
      !validTimestamp(raw.reviewedAt) ||
      canonicalJson(raw.expectedValue) === null) return null;

  return Object.freeze({
    schemaVersion: LANGUAGE_INDEPENDENT_VALIDATION_SCHEMA_VERSION,
    caseId: raw.caseId,
    languageTag: resource.languageTag,
    variantTag: exactTag,
    dimension: raw.dimension as LanguageGoldDimension,
    inputText: raw.inputText,
    expectedValue: raw.expectedValue as LanguageGoldJsonValue,
    goldClass: "independent-human-adjudicated",
    reviewerReferences: Object.freeze([...(raw.reviewerReferences as string[])]),
    adjudicationReference: raw.adjudicationReference,
    reviewEvidenceReference: raw.reviewEvidenceReference,
    reviewedAt: raw.reviewedAt,
    resourceId: resource.resourceId,
    resourceSha256: resource.sha256
  });
}

async function* byteChunks(bytes: Uint8Array): AsyncIterable<Uint8Array> {
  for (let offset = 0; offset < bytes.length; offset += MAX_LANGUAGE_DATA_PACKAGE_DIGEST_CHUNK_BYTES) {
    yield bytes.slice(offset, offset + MAX_LANGUAGE_DATA_PACKAGE_DIGEST_CHUNK_BYTES);
  }
}

/** Loads only gold-evaluation resources with explicit adjudication metadata and verified bytes. */
export async function loadApprovedLanguageGoldEvaluationPackage(
  input: unknown
): Promise<LanguageGoldPackageLoadResult> {
  try {
    if (!isRecord(input) || !onlyKeys(input, ["languageTag", "manifest", "assets"]) ||
        !validLabel(input.languageTag, 128) || !Array.isArray(input.assets)) {
      return blocked("rejected", "und", "invalid-language-gold-package-input",
        "Invalid language gold package input.");
    }
    const locale = resolveLanguageTag(input.languageTag);
    if (locale.status !== "catalogued") {
      return blocked("rejected", input.languageTag, "unsupported-language-gold-locale",
        "Unsupported exact locale.");
    }
    const checked = validateLanguageDataPackageManifest(input.manifest);
    if (checked.status !== "valid") {
      return blocked("rejected", locale.canonicalTag,
        "invalid-language-data-package-" + checked.error.code, checked.error.message);
    }
    const manifest = checked.manifest;
    if (manifest.baseLanguage !== locale.baseLanguage ||
        !manifest.targetVariantTags.includes(locale.canonicalTag)) {
      return blocked("rejected", locale.canonicalTag, "language-gold-package-locale-mismatch",
        "Gold package does not declare the requested exact locale.", manifest.packageId);
    }
    if (manifest.resources.length === 0 || manifest.resources.some(resource =>
      resource.family !== "gold-evaluation" || resource.format !== "jsonl" ||
      resource.origin !== "project-authored")) {
      return blocked("rejected", locale.canonicalTag, "language-gold-package-family-or-origin-invalid",
        "This loader accepts only project-authored gold-evaluation JSONL resources.", manifest.packageId);
    }
    const resources = manifest.resources.filter(resource => resource.variantTags.includes(locale.canonicalTag));
    if (resources.length === 0) {
      return blocked("unavailable", locale.canonicalTag, "language-gold-resource-not-declared-for-variant",
        "No gold resource is declared for the exact locale.", manifest.packageId);
    }
    if (resources.some(resource => resource.review.status === "rejected")) {
      return blocked("rejected", locale.canonicalTag, "language-gold-review-rejected",
        "A gold resource review was rejected.", manifest.packageId);
    }
    if (resources.some(resource => resource.review.status !== "approved")) {
      return blocked("pending", locale.canonicalTag, "language-gold-review-pending",
        "Gold resources still await independent review.", manifest.packageId);
    }

    const bytesById = new Map<string, Uint8Array>();
    let totalBytes = 0;
    for (const raw of input.assets as unknown[]) {
      if (!isRecord(raw) || !onlyKeys(raw, ["resourceId", "bytes"]) ||
          !validLabel(raw.resourceId, 128) || !(raw.bytes instanceof Uint8Array) ||
          bytesById.has(raw.resourceId)) {
        return blocked("rejected", locale.canonicalTag, "language-gold-asset-invalid",
          "Assets require unique resource IDs and Uint8Array bytes.", manifest.packageId);
      }
      const bytes = new Uint8Array(raw.bytes);
      if (bytes.byteLength === 0 || bytes.byteLength > MAX_LANGUAGE_GOLD_RESOURCE_BYTES) {
        return blocked("rejected", locale.canonicalTag, "language-gold-resource-byte-budget-exceeded",
          "A gold resource is empty or exceeds the byte budget.", manifest.packageId);
      }
      totalBytes += bytes.byteLength;
      if (totalBytes > MAX_LANGUAGE_GOLD_PACKAGE_BYTES) {
        return blocked("rejected", locale.canonicalTag, "language-gold-package-byte-budget-exceeded",
          "The gold package exceeds the total byte budget.", manifest.packageId);
      }
      bytesById.set(raw.resourceId, bytes);
    }

    const integrity = await verifyLanguageDataPackageAssets({
      manifest,
      assets: Object.freeze([...bytesById].map(([resourceId, bytes]) =>
        Object.freeze({ resourceId, chunks: byteChunks(bytes) }))),
      limits: {
        maxResourceBytes: MAX_LANGUAGE_GOLD_RESOURCE_BYTES,
        maxTotalBytes: MAX_LANGUAGE_GOLD_PACKAGE_BYTES,
        maxChunks: Math.ceil(MAX_LANGUAGE_GOLD_RESOURCE_BYTES / MAX_LANGUAGE_DATA_PACKAGE_DIGEST_CHUNK_BYTES),
        maxChunkBytes: MAX_LANGUAGE_DATA_PACKAGE_DIGEST_CHUNK_BYTES
      }
    });
    if (integrity.status !== "verified") {
      return blocked(integrity.status === "unavailable" ? "unavailable" : "rejected",
        locale.canonicalTag,
        integrity.status === "mismatch" ? "language-gold-resource-integrity-mismatch" : integrity.error.code,
        integrity.status === "mismatch"
          ? "Actual gold bytes do not match manifest size/SHA-256."
          : integrity.error.message,
        manifest.packageId);
    }

    const cases: LanguageGoldCase[] = [];
    const caseIds = new Set<string>();
    for (const resource of resources) {
      const bytes = bytesById.get(resource.resourceId);
      if (bytes === undefined) {
        return blocked("unavailable", locale.canonicalTag, "language-gold-resource-asset-missing",
          "A declared gold resource has no verified bytes.", manifest.packageId);
      }
      let jsonl: string;
      try { jsonl = new TextDecoder("utf-8", { fatal: true, ignoreBOM: true }).decode(bytes); }
      catch {
        return blocked("rejected", locale.canonicalTag, "language-gold-resource-invalid-utf8",
          "Gold JSONL is not valid UTF-8.", manifest.packageId);
      }
      if (jsonl.startsWith("\uFEFF") || !jsonl.endsWith("\n")) {
        return blocked("rejected", locale.canonicalTag, "language-gold-jsonl-encoding-invalid",
          "Gold JSONL must not have a BOM and must end in LF.", manifest.packageId);
      }
      const lines = jsonl.slice(0, -1).split("\n");
      if (lines.length > MAX_LANGUAGE_GOLD_CASES) {
        return blocked("rejected", locale.canonicalTag, "language-gold-case-limit-exceeded",
          "Gold JSONL has too many cases.", manifest.packageId);
      }
      for (const line of lines) {
        if (line.length === 0) {
          return blocked("rejected", locale.canonicalTag, "language-gold-jsonl-blank-line",
            "Blank gold JSONL lines are not allowed.", manifest.packageId);
        }
        let row: unknown;
        try { row = JSON.parse(line) as unknown; }
        catch {
          return blocked("rejected", locale.canonicalTag, "language-gold-jsonl-invalid-line",
            "A gold JSONL row is not valid JSON.", manifest.packageId);
        }
        const goldCase = validateGoldRow(row, {
          resourceId: resource.resourceId,
          sha256: resource.sha256,
          sourceReference: resource.sourceReference,
          reviewEvidenceReference: resource.review.evidenceReference,
          reviewerReferences: resource.review.reviewerReferences,
          reviewedAt: resource.review.reviewedAt!,
          languageTag: manifest.baseLanguage
        }, locale.canonicalTag);
        if (goldCase === null) {
          return blocked("rejected", locale.canonicalTag, "language-gold-case-invalid",
            "A gold case has invalid locale, dimension, expected value or adjudication metadata.", manifest.packageId);
        }
        if (caseIds.has(goldCase.caseId)) {
          return blocked("rejected", locale.canonicalTag, "language-gold-case-id-duplicate",
            "Duplicate gold case ID.", manifest.packageId);
        }
        caseIds.add(goldCase.caseId);
        cases.push(goldCase);
      }
    }
    if (cases.length === 0) {
      return blocked("unavailable", locale.canonicalTag, "language-gold-variant-has-no-cases",
        "No gold cases exist for the exact locale.", manifest.packageId);
    }
    const frozen = Object.freeze(cases);
    VERIFIED_GOLD_COLLECTIONS.add(frozen);
    return Object.freeze({
      status: "loaded",
      packageId: manifest.packageId,
      languageTag: locale.canonicalTag,
      caseCount: frozen.length,
      resourceIntegrity: Object.freeze(integrity.resources.filter(item =>
        resources.some(resource => resource.resourceId === item.resourceId)
      ).map(item => Object.freeze({
        resourceId: item.resourceId,
        sha256: item.actualSha256,
        byteLength: item.actualByteLength
      }))),
      cases: frozen
    });
  } catch {
    const tag = isRecord(input) && typeof input.languageTag === "string" ? input.languageTag : "und";
    return blocked("rejected", tag, "language-gold-package-processing-failed",
      "Gold package could not be validated safely.");
  }
}

export function evaluateLanguageGoldCases(input: unknown): LanguageIndependentValidationResult {
  if (!isRecord(input) || !onlyKeys(input, [
    "languageTag", "dimension", "cases", "observations", "minimumCases", "minimumAccuracy"
  ]) || typeof input.languageTag !== "string" ||
      typeof input.dimension !== "string" || !DIMENSIONS.has(input.dimension as LanguageGoldDimension) ||
      !Array.isArray(input.cases) || input.cases.length === 0 ||
      input.cases.length > MAX_LANGUAGE_GOLD_CASES ||
      !VERIFIED_GOLD_COLLECTIONS.has(input.cases as object) ||
      !Array.isArray(input.observations) || input.observations.length > MAX_LANGUAGE_GOLD_CASES ||
      (input.minimumCases !== undefined &&
        (!Number.isSafeInteger(input.minimumCases) || (input.minimumCases as number) < 1 ||
         (input.minimumCases as number) > MAX_LANGUAGE_GOLD_CASES)) ||
      (input.minimumAccuracy !== undefined &&
        (typeof input.minimumAccuracy !== "number" || !Number.isFinite(input.minimumAccuracy) ||
         input.minimumAccuracy < 0 || input.minimumAccuracy > 1))) {
    return failure("invalid-language-gold-evaluation-input",
      "Evaluation requires a verified gold collection, exact locale, dimension and observations.");
  }
  const locale = resolveLanguageTag(input.languageTag);
  if (locale.status !== "catalogued") {
    return failure("unsupported-language-gold-evaluation-locale", "The exact locale is not catalogued.");
  }
  const dimension = input.dimension as LanguageGoldDimension;
  const goldCases = (input.cases as readonly LanguageGoldCase[]).filter(item =>
    item.languageTag === locale.baseLanguage && item.variantTag === locale.canonicalTag &&
    item.dimension === dimension
  );
  if (goldCases.length === 0 || goldCases.length !== input.cases.length) {
    return failure("language-gold-collection-locale-or-dimension-mismatch",
      "The verified gold collection must contain only cases for the exact locale and requested dimension.");
  }

  const observations = new Map<string, LanguageGoldJsonValue>();
  const extraIds = new Set<string>();
  for (const raw of input.observations as unknown[]) {
    if (!isRecord(raw) || !onlyKeys(raw, ["caseId", "observedValue"]) ||
        !validLabel(raw.caseId, 256) || canonicalJson(raw.observedValue) === null ||
        observations.has(raw.caseId)) {
      return failure("invalid-language-gold-observation",
        "Each observation needs one unique case ID and a JSON-compatible value.");
    }
    observations.set(raw.caseId, raw.observedValue as LanguageGoldJsonValue);
    if (!goldCases.some(item => item.caseId === raw.caseId)) extraIds.add(raw.caseId);
  }

  const mismatches: Array<{
    caseId: string;
    expectedValue: LanguageGoldJsonValue;
    observedValue: LanguageGoldJsonValue | null;
    reason: "value-mismatch" | "observation-missing";
  }> = [];
  let correctCases = 0;
  let incorrectCases = 0;
  let missingCases = 0;
  const reviewerReferences = new Set<string>();
  let casesWithAdjudicationReference = 0;
  for (const goldCase of goldCases) {
    for (const reviewer of goldCase.reviewerReferences) reviewerReferences.add(reviewer);
    if (goldCase.adjudicationReference.length > 0) casesWithAdjudicationReference++;
    if (!observations.has(goldCase.caseId)) {
      missingCases++;
      incorrectCases++;
      mismatches.push(Object.freeze({
        caseId: goldCase.caseId,
        expectedValue: goldCase.expectedValue,
        observedValue: null,
        reason: "observation-missing"
      }));
      continue;
    }
    const observedValue = observations.get(goldCase.caseId)!;
    if (canonicalJson(goldCase.expectedValue) === canonicalJson(observedValue)) {
      correctCases++;
    } else {
      incorrectCases++;
      mismatches.push(Object.freeze({
        caseId: goldCase.caseId,
        expectedValue: goldCase.expectedValue,
        observedValue,
        reason: "value-mismatch"
      }));
    }
  }
  const observedCases = observations.size;
  const extraCases = extraIds.size;
  const coverage = (goldCases.length - missingCases) / goldCases.length;
  const accuracy = correctCases / goldCases.length;
  const exactAgreement = observedCases === 0 ? 0 : correctCases / observedCases;
  const minimumCases = (input.minimumCases as number | undefined) ?? DEFAULT_MINIMUM_GOLD_CASES_PER_DIMENSION;
  const minimumAccuracy = (input.minimumAccuracy as number | undefined) ?? DEFAULT_MINIMUM_GOLD_ACCURACY;
  const coverageComplete = missingCases === 0 && extraCases === 0 &&
    observedCases === goldCases.length;
  const gatePass = goldCases.length >= minimumCases &&
    accuracy >= minimumAccuracy && coverageComplete;
  return Object.freeze({
    schemaVersion: LANGUAGE_INDEPENDENT_VALIDATION_SCHEMA_VERSION,
    engineVersion: LANGUAGE_INDEPENDENT_VALIDATION_ENGINE_VERSION,
    operation: "evaluate-language-gold-cases",
    status: "scored",
    language: Object.freeze({
      tag: locale.canonicalTag,
      baseLanguage: locale.baseLanguage,
      resolution: "exact-variant"
    }),
    dimension,
    counts: Object.freeze({
      goldCases: goldCases.length,
      observedCases,
      correctCases,
      incorrectCases,
      missingCases,
      extraCases
    }),
    metrics: Object.freeze({ accuracy, coverage, exactAgreement }),
    qualityGate: Object.freeze({
      status: gatePass ? "pass" : "fail",
      minimumCases,
      minimumAccuracy,
      coverageComplete
    }),
    humanValidation: Object.freeze({
      status: "not-certified",
      reason: "reviewer-competence-and-authenticity-require-independent-audit",
      distinctReviewerReferenceCount: reviewerReferences.size,
      casesWithAdjudicationReference
    }),
    mismatches: Object.freeze(mismatches),
    warnings: Object.freeze([
      ...(goldCases.length < minimumCases ? ["gold-case-count-below-minimum"] : []),
      ...(accuracy < minimumAccuracy ? ["exact-agreement-below-minimum"] : []),
      ...(!coverageComplete ? ["gold-observation-coverage-incomplete-or-extra-cases-present"] : []),
      "metrics-do-not-certify-reviewer-competence-or-accredited-language-acceptance"
    ])
  });
}
