import test from "node:test";
import assert from "node:assert/strict";
import { assessMultilingualCorpusAdmission } from "../dist/multilingual-corpus-admission.js";

const review = (role, reviewerReference, decision = "accept") => ({
  reviewId: "review:" + role, responseId: "response:es-mx:001", responseSha256: "a".repeat(64), language: "es", variantTag: "es-MX",
  reviewerReference, role, decision, reviewedAt: "2026-12-01T13:00:00Z",
  guidelineVersion: "guideline:es-mx:v1", evidenceReference: "vault:evidence/" + role,
  conflictOfInterest: false, independentReviewAttestation: true,
  qualityDimensions: {
    naturalness: "pass", orthography: "pass", grammar: "pass", lexicalFit: "pass",
    pragmatics: "pass", regionalFit: "pass", originality: "pass", privacy: "pass"
  }
});
const evidence = (overrides = {}) => ({
  responseId: "response:es-mx:001", responseSha256: "a".repeat(64), language: "es", variantTag: "es-MX",
  bytesVerified: true, consentStatus: "granted", sourceIsThirdPartyMaterial: false,
  translatedFromSharedSeed: false, privatePayloadIncluded: false,
  authorReference: "author:pseudo-001",
  reviews: [review("reviewer-1", "reviewer:pseudo-001"), review("reviewer-2", "reviewer:pseudo-002")],
  ...overrides
});
const authorization = (overrides = {}) => ({
  authorizationId: "authorization:001", responseId: "response:es-mx:001",
  authorizedByReference: "admission-officer:001", authorizedAt: "2026-12-01T14:00:00Z",
  decision: "admit", rationaleReference: "vault:rationale/001", policyVersion: "admission-policy:v1",
  ...overrides
});

test("solo habilita la evaluación tras bytes, consentimiento y dos aceptaciones", () => {
  const result = assessMultilingualCorpusAdmission(evidence());
  assert.equal(result.status, "eligible-for-admission");
  assert.equal(result.admittedToCorpus, false);
  assert.equal(result.countsAsHumanCorpus, false);
});
test("bloquea bytes no verificados, consentimiento retirado y material no original", () => {
  for (const change of [
    { bytesVerified: false }, { consentStatus: "withdrawn" },
    { sourceIsThirdPartyMaterial: true }, { translatedFromSharedSeed: true },
    { privatePayloadIncluded: true }
  ]) {
    assert.equal(assessMultilingualCorpusAdmission(evidence(change)).status, "blocked");
  }
});
test("bloquea desacuerdo o rechazo lingüístico", () => {
  const disagree = evidence({ reviews: [
    review("reviewer-1", "reviewer:pseudo-001", "accept"),
    review("reviewer-2", "reviewer:pseudo-002", "reject")
  ] });
  assert.equal(assessMultilingualCorpusAdmission(disagree).status, "blocked");
  const reject = evidence({ reviews: [
    review("reviewer-1", "reviewer:pseudo-001", "reject"),
    review("reviewer-2", "reviewer:pseudo-002", "reject")
  ] });
  assert.equal(assessMultilingualCorpusAdmission(reject).status, "blocked");
});
test("exige autorización separada, identificada y con política", () => {
  const result = assessMultilingualCorpusAdmission(evidence(), authorization());
  assert.equal(result.status, "eligible-for-admission");
  assert.equal(result.decision, "admit");
  assert.equal(result.admittedToCorpus, false);
  assert.equal(assessMultilingualCorpusAdmission(evidence(), authorization({ decision: "deny" })).status, "admission-denied");
  assert.equal(assessMultilingualCorpusAdmission(evidence(), authorization({ authorizedByReference: "author:pseudo-001" })).status, "blocked");
});
test("no permite que revisor actúe como autoridad de admisión", () => {
  const result = assessMultilingualCorpusAdmission(evidence(), authorization({ authorizedByReference: "reviewer:pseudo-001" }));
  assert.ok(result.reasons.includes("admission-authorizer-must-be-distinct"));
});
test("bloquea autorización para otra respuesta o sin trazabilidad", () => {
  assert.equal(assessMultilingualCorpusAdmission(evidence(), authorization({ responseId: "response:other" })).status, "blocked");
  assert.equal(assessMultilingualCorpusAdmission(evidence(), authorization({ rationaleReference: "" })).status, "blocked");
});
test("adjudicación positiva puede habilitar, sin admisión automática", () => {
  const reviews = [
    review("reviewer-1", "reviewer:pseudo-001", "accept"),
    review("reviewer-2", "reviewer:pseudo-002", "reject"),
    review("adjudicator", "reviewer:pseudo-003", "accept")
  ];
  const result = assessMultilingualCorpusAdmission(evidence({ reviews }), authorization());
  assert.equal(result.status, "eligible-for-admission");
  assert.equal(result.admittedToCorpus, false);
});

test("bloquea autorizaciones con fechas ISO imposibles",()=>{
 for(const authorizedAt of ["2026-02-31T14:00:00Z","2026-04-31T14:00:00Z","2026-13-01T14:00:00Z"]) {
  const result=assessMultilingualCorpusAdmission(evidence(),authorization({authorizedAt}));
  assert.equal(result.status,"blocked");
  assert.ok(result.reasons.includes("valid-authorization-timestamp-required"));
 }
});

test("acepta fechas UTC válidas en día bisiesto",()=>{
 const result=assessMultilingualCorpusAdmission(evidence(),authorization({authorizedAt:"2024-02-29T14:00:00Z"}));
 assert.equal(result.status,"eligible-for-admission");
 assert.equal(result.admittedToCorpus,false);
});

test("bloquea la admisión si el digest declarado no coincide con las revisiones", () => {
  const reviews = [
    review("reviewer-1", "reviewer:pseudo-001"),
    review("reviewer-2", "reviewer:pseudo-002", "accept")
  ];
  reviews[1].responseSha256 = "b".repeat(64);
  assert.equal(assessMultilingualCorpusAdmission(evidence({ reviews })).status, "blocked");
  assert.equal(assessMultilingualCorpusAdmission(evidence({ responseSha256: undefined })).status, "blocked");
});
