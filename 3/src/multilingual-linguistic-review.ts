import { TARGET_CORPUS_VARIANT_TAGS_BY_LANGUAGE } from "./multilingual-corpus-target-variants.js";

export const MULTILINGUAL_LINGUISTIC_REVIEW_VERSION = "0.2.0";

export type MultilingualLinguisticDecision = "accept" | "revise" | "reject" | "abstain";
export type MultilingualLinguisticReviewerRole = "reviewer-1" | "reviewer-2" | "adjudicator";

export const MULTILINGUAL_REVIEW_QUALITY_DIMENSIONS = [
  "naturalness", "orthography", "grammar", "lexicalFit",
  "pragmatics", "regionalFit", "originality", "privacy"
] as const;
export type MultilingualReviewQualityDimension = typeof MULTILINGUAL_REVIEW_QUALITY_DIMENSIONS[number];
export type MultilingualReviewQualityResult = "pass" | "fail" | "uncertain";

export interface MultilingualLinguisticReviewRecord {
  readonly reviewId: string;
  readonly responseId: string;
  readonly responseSha256: string;
  readonly language: string;
  readonly variantTag: string;
  readonly reviewerReference: string;
  readonly role: MultilingualLinguisticReviewerRole;
  readonly decision: MultilingualLinguisticDecision;
  readonly reviewedAt: string;
  readonly guidelineVersion: string;
  readonly evidenceReference: string;
  readonly conflictOfInterest: false;
  readonly independentReviewAttestation: true;
  readonly qualityDimensions: Readonly<Record<MultilingualReviewQualityDimension, MultilingualReviewQualityResult>>;
}

export interface MultilingualLinguisticReviewAssessment {
  readonly version: string;
  readonly responseId: string | null;
  readonly status:
    | "blocked"
    | "awaiting-second-review"
    | "awaiting-adjudication"
    | "two-reviewer-agreement-awaiting-admission"
    | "rejected-by-review-consensus"
    | "adjudicated-awaiting-admission";
  readonly reasons: readonly string[];
  readonly decision: "accept" | "revise" | "reject" | null;
  readonly reviewerCount: number;
  readonly countsAsHumanCorpus: false;
  readonly admittedToCorpus: false;
}

const REF = /^[A-Za-z0-9][A-Za-z0-9._:/-]{1,199}$/u;
const SHA256 = /^[a-f0-9]{64}$/u;
const UTC = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(?:\.\d{1,3})?Z$/u;
const ROLES = new Set<MultilingualLinguisticReviewerRole>(["reviewer-1", "reviewer-2", "adjudicator"]);
const DECISIONS = new Set<MultilingualLinguisticDecision>(["accept", "revise", "reject", "abstain"]);
const QUALITY_RESULTS = new Set<MultilingualReviewQualityResult>(["pass", "fail", "uncertain"]);
const REVIEW_RECORD_KEYS = new Set([
  "reviewId", "responseId", "responseSha256", "language", "variantTag", "reviewerReference", "role",
  "decision", "reviewedAt", "guidelineVersion", "evidenceReference",
  "conflictOfInterest", "independentReviewAttestation", "qualityDimensions"
]);

function validRef(value: unknown): value is string {
  return typeof value === "string" && REF.test(value);
}
function validUtc(value: unknown): value is string {
  return typeof value === "string" && UTC.test(value) && Number.isFinite(Date.parse(value)) &&
    new Date(value).toISOString().startsWith(value.slice(0, 19));
}
function recordShape(value: unknown): value is MultilingualLinguisticReviewRecord {
  if (value === null || typeof value !== "object" || Array.isArray(value)) return false;
  const row = value as Partial<MultilingualLinguisticReviewRecord>;
  if (!Object.keys(row).every(key => REVIEW_RECORD_KEYS.has(key))) return false;
  return validRef(row.reviewId) && validRef(row.responseId) &&
    typeof row.responseSha256 === "string" && SHA256.test(row.responseSha256) &&
    typeof row.language === "string" && Object.hasOwn(TARGET_CORPUS_VARIANT_TAGS_BY_LANGUAGE, row.language) &&
    typeof row.variantTag === "string" &&
    TARGET_CORPUS_VARIANT_TAGS_BY_LANGUAGE[row.language as keyof typeof TARGET_CORPUS_VARIANT_TAGS_BY_LANGUAGE].includes(row.variantTag) &&
    validRef(row.reviewerReference) && ROLES.has(row.role as MultilingualLinguisticReviewerRole) &&
    DECISIONS.has(row.decision as MultilingualLinguisticDecision) && validUtc(row.reviewedAt) &&
    validRef(row.guidelineVersion) && validRef(row.evidenceReference) &&
    row.conflictOfInterest === false && row.independentReviewAttestation === true &&
    row.qualityDimensions !== null && typeof row.qualityDimensions === "object" &&
    !Array.isArray(row.qualityDimensions) &&
    MULTILINGUAL_REVIEW_QUALITY_DIMENSIONS.every(dimension =>
      QUALITY_RESULTS.has(row.qualityDimensions?.[dimension] as MultilingualReviewQualityResult)
    ) &&
    Object.keys(row.qualityDimensions).length === MULTILINGUAL_REVIEW_QUALITY_DIMENSIONS.length;
}

/**
 * Evaluates two independent linguistic reviews and, only on disagreement,
 * a third distinct adjudicator. It consumes references/decisions, never text.
 * Even unanimous acceptance is not corpus admission.
 */
export function assessMultilingualLinguisticReviews(
  input: unknown,
  authorReference?: string,
  expectedResponseSha256?: string
): MultilingualLinguisticReviewAssessment {
  const rows = Array.isArray(input) ? input : [];
  const reasons: string[] = [];
  if (!Array.isArray(input) || rows.length < 2 || rows.length > 3) {
    reasons.push("exactly-two-reviews-and-optional-adjudication-required");
  }
  const validRows = rows.filter(recordShape);
  if (validRows.length !== rows.length) reasons.push("invalid-review-record");
  if (validRows.some(row => row.decision === "accept" &&
      MULTILINGUAL_REVIEW_QUALITY_DIMENSIONS.some(dimension => row.qualityDimensions[dimension] !== "pass"))) {
    reasons.push("positive-decision-requires-all-quality-dimensions-pass");
  }
  const firstPair = validRows.filter(row => row.role === "reviewer-1" || row.role === "reviewer-2");
  const adjudicators = validRows.filter(row => row.role === "adjudicator");
  if (firstPair.length !== 2 ||
      firstPair.filter(row => row.role === "reviewer-1").length !== 1 ||
      firstPair.filter(row => row.role === "reviewer-2").length !== 1) {
    reasons.push("two-distinct-primary-reviewer-roles-required");
  }
  const allIds = validRows.map(row => row.reviewId);
  if (new Set(allIds).size !== allIds.length) reasons.push("duplicate-review-id");
  const reviewerRefs = validRows.map(row => row.reviewerReference);
  if (new Set(reviewerRefs).size !== reviewerRefs.length) reasons.push("reviewers-must-be-distinct");
  if (authorReference !== undefined && (!validRef(authorReference) ||
      reviewerRefs.includes(authorReference))) reasons.push("reviewers-must-be-distinct-from-author");
  const responseIds = new Set(validRows.map(row => row.responseId));
  const responseDigests = new Set(validRows.map(row => row.responseSha256));
  if (responseDigests.size > 1 || (expectedResponseSha256 !== undefined &&
      (!SHA256.test(expectedResponseSha256) || validRows.some(row => row.responseSha256 !== expectedResponseSha256)))) {
    reasons.push("reviews-must-reference-same-response-bytes");
  }
  const scopes = new Set(validRows.map(row => row.language + "|" + row.variantTag));
  const guidelineVersions = new Set(validRows.map(row => row.guidelineVersion));
  if (responseIds.size > 1) reasons.push("reviews-must-reference-same-response");
  if (scopes.size > 1) reasons.push("reviews-must-reference-same-language-and-variant");
  if (guidelineVersions.size > 1) reasons.push("reviews-must-use-same-guideline-version");
  if (adjudicators.length > 1) reasons.push("only-one-adjudicator-allowed");

  const responseId = validRows[0]?.responseId ?? null;
  const base = {
    version: MULTILINGUAL_LINGUISTIC_REVIEW_VERSION,
    responseId,
    reasons: Object.freeze([...new Set(reasons)]),
    reviewerCount: reviewerRefs.length,
    countsAsHumanCorpus: false as const,
    admittedToCorpus: false as const
  };
  if (reasons.length > 0 || firstPair.length !== 2) {
    return Object.freeze({ ...base, status: "blocked", decision: null });
  }
  const [first, second] = firstPair;
  if (!first || !second) return Object.freeze({ ...base, status: "blocked", decision: null });
  const adjudicator = adjudicators[0];
  if (first.decision === "abstain" || second.decision === "abstain") {
    if (adjudicator) return Object.freeze({
      ...base, status: "blocked", decision: null,
      reasons: Object.freeze(["adjudication-not-allowed-after-reviewer-abstention"])
    });
    return Object.freeze({ ...base, status: "awaiting-second-review", decision: null });
  }
  if (first.decision === second.decision) {
    if (adjudicator) return Object.freeze({
      ...base, status: "blocked", decision: null,
      reasons: Object.freeze(["adjudication-only-when-primary-reviewers-disagree"])
    });
    return Object.freeze({
      ...base,
      status: first.decision === "reject" ? "rejected-by-review-consensus" : "two-reviewer-agreement-awaiting-admission",
      decision: first.decision
    });
  }
  if (!adjudicator) return Object.freeze({ ...base, status: "awaiting-adjudication", decision: null });
  if (adjudicator.decision === "abstain") {
    return Object.freeze({ ...base, status: "awaiting-adjudication", decision: null });
  }
  return Object.freeze({
    ...base,
    status: "adjudicated-awaiting-admission",
    decision: adjudicator.decision
  });
}
