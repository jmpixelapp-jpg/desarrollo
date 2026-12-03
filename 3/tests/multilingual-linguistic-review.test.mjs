import test from "node:test";
import assert from "node:assert/strict";
import { assessMultilingualLinguisticReviews } from "../dist/multilingual-linguistic-review.js";

const makeReview = (role, reviewerReference, decision, overrides = {}) => ({
  reviewId: "review:" + role,
  responseId: "response:es-mx:001",
  language: "es",
  variantTag: "es-MX",
  reviewerReference,
  role,
  decision,
  reviewedAt: "2026-12-01T13:00:00Z",
  guidelineVersion: "guideline:es-mx:v1",
  evidenceReference: "vault:review-evidence/" + role,
  conflictOfInterest: false,
  independentReviewAttestation: true,
  qualityDimensions: {
    naturalness: "pass", orthography: "pass", grammar: "pass", lexicalFit: "pass",
    pragmatics: "pass", regionalFit: "pass", originality: "pass", privacy: "pass"
  },
  ...overrides
});
const pair = (a = "accept", b = "accept") => [
  makeReview("reviewer-1", "reviewer:001", a),
  makeReview("reviewer-2", "reviewer:002", b)
];

test("dos aceptaciones independientes esperan admisión separada", () => {
  const result = assessMultilingualLinguisticReviews(pair());
  assert.equal(result.status, "two-reviewer-agreement-awaiting-admission");
  assert.equal(result.decision, "accept");
  assert.equal(result.admittedToCorpus, false);
  assert.equal(result.countsAsHumanCorpus, false);
});

test("dos rechazos generan consenso negativo", () => {
  const result = assessMultilingualLinguisticReviews(pair("reject", "reject"));
  assert.equal(result.status, "rejected-by-review-consensus");
  assert.equal(result.decision, "reject");
});

test("desacuerdo espera un tercer adjudicador distinto", () => {
  const result = assessMultilingualLinguisticReviews(pair("accept", "revise"));
  assert.equal(result.status, "awaiting-adjudication");
  assert.equal(result.decision, null);
});

test("adjudicador distinto resuelve desacuerdo sin admitir automáticamente", () => {
  const result = assessMultilingualLinguisticReviews([
    ...pair("accept", "reject"),
    makeReview("adjudicator", "reviewer:003", "revise", { reviewedAt: "2026-12-01T13:01:00Z" })
  ]);
  assert.equal(result.status, "adjudicated-awaiting-admission");
  assert.equal(result.decision, "revise");
  assert.equal(result.admittedToCorpus, false);
});

test("bloquea revisores duplicados y conflicto de interés", () => {
  const duplicate = pair();
  duplicate[1] = makeReview("reviewer-2", "reviewer:001", "accept");
  assert.ok(assessMultilingualLinguisticReviews(duplicate).reasons.includes("reviewers-must-be-distinct"));
  const conflicted = pair();
  conflicted[0] = makeReview("reviewer-1", "reviewer:001", "accept", { conflictOfInterest: true });
  assert.ok(assessMultilingualLinguisticReviews(conflicted).reasons.includes("invalid-review-record"));
});

test("bloquea revisor que coincide con la referencia de autoría", () => {
  const result = assessMultilingualLinguisticReviews(pair(), "reviewer:001");
  assert.ok(result.reasons.includes("reviewers-must-be-distinct-from-author"));
});

test("bloquea revisión cruzada entre variantes o versiones de guía", () => {
  const crossVariant = pair();
  crossVariant[1] = makeReview("reviewer-2", "reviewer:002", "accept", { variantTag: "es-AR" });
  assert.ok(assessMultilingualLinguisticReviews(crossVariant).reasons.includes("reviews-must-reference-same-language-and-variant"));
  const crossGuideline = pair();
  crossGuideline[1] = makeReview("reviewer-2", "reviewer:002", "accept", { guidelineVersion: "guideline:es-mx:v2" });
  assert.ok(assessMultilingualLinguisticReviews(crossGuideline).reasons.includes("reviews-must-use-same-guideline-version"));
});

test("bloquea la abstención primaria hasta recibir una revisión sustitutiva", () => {
  const result = assessMultilingualLinguisticReviews(pair("abstain", "accept"));
  assert.equal(result.status, "blocked");
  assert.equal(result.decision, null);
  assert.ok(result.reasons.includes("primary-review-abstention-requires-replacement-review"));
  assert.equal(result.admittedToCorpus, false);
});

test("no permite sustituir una abstención primaria mediante adjudicación", () => {
  const result = assessMultilingualLinguisticReviews([
    ...pair("abstain", "accept"),
    makeReview("adjudicator", "reviewer:003", "accept", { reviewedAt: "2026-12-01T13:01:00Z" })
  ]);
  assert.equal(result.status, "blocked");
  assert.ok(result.reasons.includes("adjudication-not-allowed-after-reviewer-abstention"));
});

test("rechaza adjudicación innecesaria cuando hay consenso", () => {
  const result = assessMultilingualLinguisticReviews([
    ...pair(),
    makeReview("adjudicator", "reviewer:003", "accept", { reviewedAt: "2026-12-01T13:01:00Z" })
  ]);
  assert.equal(result.status, "blocked");
  assert.ok(result.reasons.includes("adjudication-only-when-primary-reviewers-disagree"));
});


test("una decisión accept se bloquea si alguna dimensión no pasa", () => {
  const reviews = pair();
  reviews[1] = makeReview("reviewer-2", "reviewer:002", "accept", {
    qualityDimensions: { ...reviews[1].qualityDimensions, regionalFit: "uncertain" }
  });
  const result = assessMultilingualLinguisticReviews(reviews);
  assert.equal(result.status, "blocked");
  assert.ok(result.reasons.includes("positive-decision-requires-all-quality-dimensions-pass"));
});

test("exige las ocho dimensiones estructuradas en cada revisión", () => {
  const reviews = pair();
  reviews[0] = makeReview("reviewer-1", "reviewer:001", "accept", {
    qualityDimensions: { naturalness: "pass" }
  });
  const result = assessMultilingualLinguisticReviews(reviews);
  assert.equal(result.status, "blocked");
  assert.ok(result.reasons.includes("invalid-review-record"));
});


test("rechaza fechas de revisión imposibles sin normalizarlas", () => {
  const reviews = pair();
  reviews[0] = makeReview("reviewer-1", "reviewer:001", "accept", {
    reviewedAt: "2026-02-30T13:00:00Z"
  });
  const result = assessMultilingualLinguisticReviews(reviews);
  assert.equal(result.status, "blocked");
  assert.ok(result.reasons.includes("invalid-review-record"));
});


test("bloquea adjudicación anterior o simultánea a las revisiones primarias", () => {
  for (const reviewedAt of ["2026-12-01T12:59:59Z", "2026-12-01T13:00:00Z"]) {
    const result = assessMultilingualLinguisticReviews([
      ...pair("accept", "reject"),
      makeReview("adjudicator", "reviewer:003", "revise", { reviewedAt })
    ]);
    assert.equal(result.status, "blocked");
    assert.ok(result.reasons.includes("adjudication-must-follow-primary-reviews"));
    assert.equal(result.admittedToCorpus, false);
  }
});
