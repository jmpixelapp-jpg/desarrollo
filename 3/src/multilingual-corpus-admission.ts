import { assessMultilingualLinguisticReviews } from "./multilingual-linguistic-review.js";

export const MULTILINGUAL_CORPUS_ADMISSION_VERSION = "0.1.0";

export interface MultilingualCorpusAdmissionEvidence {
  readonly responseId: string;
  readonly language: string;
  readonly variantTag: string;
  readonly bytesVerified: true;
  readonly consentStatus: "granted" | "pending" | "withdrawn" | "rejected";
  readonly sourceIsThirdPartyMaterial: false;
  readonly translatedFromSharedSeed: false;
  readonly privatePayloadIncluded: false;
  readonly authorReference: string;
  readonly reviews: unknown;
}

export interface MultilingualCorpusAdmissionAuthorization {
  readonly authorizationId: string;
  readonly responseId: string;
  readonly authorizedByReference: string;
  readonly authorizedAt: string;
  readonly decision: "admit" | "deny";
  readonly rationaleReference: string;
  readonly policyVersion: string;
}

export interface MultilingualCorpusAdmissionAssessment {
  readonly version: string;
  readonly responseId: string | null;
  readonly status: "blocked" | "awaiting-authorization" | "eligible-for-admission" | "admission-denied";
  readonly reasons: readonly string[];
  readonly decision: "admit" | "deny" | null;
  readonly countsAsHumanCorpus: false;
  readonly admittedToCorpus: false;
}

const REF = /^[A-Za-z0-9][A-Za-z0-9._:/-]{1,199}$/u;
const UTC = /^(\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2})(?:\.(\d{1,3}))?Z$/u;
function validRef(value: unknown): value is string {
  return typeof value === "string" && REF.test(value);
}
function validUtc(value: unknown): value is string {
  if (typeof value !== "string") return false;
  const match = UTC.exec(value);
  if (!match) return false;
  const parsed = new Date(value);
  if (!Number.isFinite(parsed.getTime())) return false;
  const expected = `${match[1]}.${(match[2] ?? "").padEnd(3, "0")}Z`;
  return parsed.toISOString() === expected;
}

/**
 * Evaluates admission prerequisites. This function never mutates a corpus:
 * an independently maintained append-only admission ledger must record the
 * authorized decision before any downstream consumer may treat it as admitted.
 */
export function assessMultilingualCorpusAdmission(
  evidence: unknown,
  authorization?: unknown
): MultilingualCorpusAdmissionAssessment {
  const row = evidence !== null && typeof evidence === "object"
    ? evidence as Partial<MultilingualCorpusAdmissionEvidence> : {};
  const reasons: string[] = [];
  if (!validRef(row.responseId)) reasons.push("valid-response-id-required");
  if (!validRef(row.authorReference)) reasons.push("valid-author-reference-required");
  if (row.bytesVerified !== true) reasons.push("private-response-bytes-must-be-verified");
  if (row.consentStatus !== "granted") reasons.push("current-explicit-consent-required");
  if (row.sourceIsThirdPartyMaterial !== false) reasons.push("third-party-material-prohibited");
  if (row.translatedFromSharedSeed !== false) reasons.push("shared-seed-translation-prohibited");
  if (row.privatePayloadIncluded !== false) reasons.push("private-payload-must-remain-outside-ledger");
  const reviewRows = Array.isArray(row.reviews) ? row.reviews : [];
  const review = assessMultilingualLinguisticReviews(row.reviews, row.authorReference);
  if (review.status !== "two-reviewer-agreement-awaiting-admission" &&
      review.status !== "adjudicated-awaiting-admission") {
    reasons.push("final-positive-linguistic-review-required");
  }
  if (review.decision !== "accept") reasons.push("linguistic-decision-must-be-accept");
  if (review.responseId !== row.responseId) reasons.push("review-response-id-mismatch");
  if (reviewRows.some((item: any) =>
    item?.language !== row.language || item?.variantTag !== row.variantTag
  )) reasons.push("review-language-or-variant-mismatch");
  const base = {
    version: MULTILINGUAL_CORPUS_ADMISSION_VERSION,
    responseId: validRef(row.responseId) ? row.responseId : null,
    reasons: Object.freeze([...new Set(reasons)]),
    countsAsHumanCorpus: false as const,
    admittedToCorpus: false as const
  };
  if (reasons.length) return Object.freeze({ ...base, status: "blocked", decision: null });
  if (authorization === undefined) {
    return Object.freeze({ ...base, status: "eligible-for-admission", decision: null });
  }
  if (authorization === null || typeof authorization !== "object" || Array.isArray(authorization)) {
    return Object.freeze({ ...base, status: "blocked", decision: null, reasons: Object.freeze(["invalid-admission-authorization"]) });
  }
  const auth = authorization as Partial<MultilingualCorpusAdmissionAuthorization>;
  const authReasons: string[] = [];
  if (!validRef(auth.authorizationId)) authReasons.push("valid-authorization-id-required");
  if (auth.responseId !== row.responseId) authReasons.push("authorization-response-id-mismatch");
  const reviewerReferences = reviewRows.map((item: any) => item?.reviewerReference);
  if (!validRef(auth.authorizedByReference) ||
      auth.authorizedByReference === row.authorReference ||
      reviewerReferences.includes(auth.authorizedByReference)) {
    authReasons.push("admission-authorizer-must-be-distinct");
  }
  if (!validUtc(auth.authorizedAt)) {
    authReasons.push("valid-authorization-timestamp-required");
  } else if (reviewRows.some((item: any) =>
    !validUtc(item?.reviewedAt) || Date.parse(auth.authorizedAt as string) <= Date.parse(item.reviewedAt)
  )) {
    authReasons.push("authorization-must-follow-linguistic-reviews");
  }
  if (auth.decision !== "admit" && auth.decision !== "deny") authReasons.push("valid-admission-decision-required");
  if (!validRef(auth.rationaleReference)) authReasons.push("rationale-reference-required");
  if (!validRef(auth.policyVersion)) authReasons.push("admission-policy-version-required");
  if (authReasons.length) return Object.freeze({
    ...base, status: "blocked", decision: null, reasons: Object.freeze(authReasons)
  });
  const finalDecision = auth.decision as "admit" | "deny";
  return Object.freeze({
    ...base,
    status: finalDecision === "admit" ? "eligible-for-admission" : "admission-denied",
    decision: finalDecision
  });
}
