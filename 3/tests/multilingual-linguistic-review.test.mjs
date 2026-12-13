import test from "node:test";
import assert from "node:assert/strict";
import { assessMultilingualLinguisticReviews } from "../dist/multilingual-linguistic-review.js";

const makeReview = (role, reviewerReference, decision, overrides = {}) => ({
  reviewId: "review:" + role,
  responseId: "response:es-mx:001",
  responseSha256: "a".repeat(64),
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
    makeReview("adjudicator", "reviewer:003", "revise")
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

test("abstención no se interpreta como aprobación ni rechazo", () => {
  const result = assessMultilingualLinguisticReviews(pair("abstain", "accept"));
  assert.equal(result.status, "awaiting-second-review");
  assert.equal(result.decision, null);
});

test("rechaza adjudicación innecesaria cuando hay consenso", () => {
  const result = assessMultilingualLinguisticReviews([
    ...pair(),
    makeReview("adjudicator", "reviewer:003", "accept")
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

test("rechaza fechas ISO con días imposibles aunque Date.parse las normalice",()=>{
 for(const reviewedAt of ["2026-02-31T13:00:00Z","2026-04-31T13:00:00Z","2026-13-01T13:00:00Z"]) {
  const result=assessMultilingualLinguisticReviews(pair().map(row=>({...row,reviewedAt})));
  assert.equal(result.status,"blocked");
  assert.ok(result.reasons.includes("invalid-review-record"));
 }
});

test("acepta revisiones con fecha UTC válida en día bisiesto",()=>{
 const result=assessMultilingualLinguisticReviews(pair().map(row=>({...row,reviewedAt:"2024-02-29T13:00:00Z"})));
 assert.equal(result.status,"two-reviewer-agreement-awaiting-admission");
});


test("rechaza campos privados o no declarados en registros de revisión", () => {
  for (const extra of [
    { reviewerEmail: "private@example.invalid" },
    { responseText: "texto privado fuera del contrato" }
  ]) {
    const reviews = pair();
    reviews[0] = { ...reviews[0], ...extra };
    const result = assessMultilingualLinguisticReviews(reviews);
    assert.equal(result.status, "blocked");
    assert.ok(result.reasons.includes("invalid-review-record"));
    assert.equal(JSON.stringify(result).includes("private@example"), false);
    assert.equal(JSON.stringify(result).includes("texto privado"), false);
  }
});

test("bloquea revisiones que apuntan a bytes distintos o a un digest no coincidente", () => {
  const differentReviews = pair();
  differentReviews[1] = makeReview("reviewer-2", "reviewer:002", "accept", {
    responseSha256: "b".repeat(64)
  });
  assert.ok(assessMultilingualLinguisticReviews(differentReviews).reasons.includes("reviews-must-reference-same-response-bytes"));
  assert.ok(assessMultilingualLinguisticReviews(pair(), undefined, "b".repeat(64)).reasons.includes("reviews-must-reference-same-response-bytes"));
});
