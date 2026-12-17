import test from "node:test";
import assert from "node:assert/strict";
import { validateMultilingualGoldAnnotation, validateMultilingualGoldAdjudication } from "../dist/multilingual-gold-annotation.js";

const corpusRecord = {
  recordId: "es-record-001",
  snapshotReference: "snapshot-es-record-001-v1",
  canonicalTextSha256: "ca8f60b2cc7f05837d98b208b57fb6481553fc5f1219d59618fd025002a66f5c",
  canonicalTextUtf8ByteLength: 10,
  canonicalTextLengthUtf16: 10,
  language: "es",
  variantTag: "es-MX"
};

function annotation(overrides = {}) {
  return {
    annotationId: "annotation-001",
    recordId: "es-record-001",
    snapshotReference: "snapshot-es-record-001-v1",
    canonicalTextSha256: "ca8f60b2cc7f05837d98b208b57fb6481553fc5f1219d59618fd025002a66f5c",
    reviewUnitId: "es-record-001:lexical-sense:unit-1",
    language: "es",
    variantTag: "es-MX",
    task: "lexical-sense",
    spanStartUtf16: 0,
    spanEndUtf16: 4,
    label: "saludo",
    rationale: "Uso convencional en este contexto.",
    annotatorReference: "annotator-001",
    guidelineVersion: "gold-es-v1",
    ...overrides
  };
}

test("accepts an annotation linked to the exact language variant and valid UTF-16 span", () => {
  const result = validateMultilingualGoldAnnotation(annotation(), corpusRecord, "Hola mundo");
  assert.equal(result.valid, true);
  assert.deepEqual(result.errors, []);
});

test("rejects annotation language and variant mismatches", () => {
  const result = validateMultilingualGoldAnnotation(annotation({ language: "fr", variantTag: "es-AR" }), corpusRecord, "Hola mundo");
  assert.equal(result.valid, false);
  assert.ok(result.errors.includes("annotation-language-mismatch"));
  assert.ok(result.errors.includes("annotation-variant-mismatch"));
});

test("rejects spans outside the canonical snapshot", () => {
  const result = validateMultilingualGoldAnnotation(annotation({ spanEndUtf16: 99 }), corpusRecord, "Hola mundo");
  assert.ok(result.errors.includes("annotation-span-out-of-range"));
});

test("rejects UTF-16 offsets that split a supplementary Unicode character", () => {
  const result = validateMultilingualGoldAnnotation(annotation({ spanStartUtf16: 2, spanEndUtf16: 3 }), corpusRecord, "A😀B");
  assert.ok(result.errors.includes("annotation-span-splits-surrogate-pair"));
});

test("rejects unsupported tasks and missing annotation provenance", () => {
  const result = validateMultilingualGoldAnnotation(annotation({
    task: "translation-equivalence",
    annotatorReference: "",
    guidelineVersion: ""
  }), corpusRecord, "Hola mundo");
  assert.ok(result.errors.includes("annotation-task-unsupported"));
  assert.ok(result.errors.includes("annotation-annotator-reference-missing"));
  assert.ok(result.errors.includes("annotation-guideline-version-missing"));
});

test("rejects non-object annotation payloads", () => {
  const result = validateMultilingualGoldAnnotation(null, corpusRecord, "Hola mundo");
  assert.deepEqual(result.errors, ["annotation-must-be-object"]);
});

test("rejects invalid corpus record and canonical snapshot runtime values without throwing", () => {
  const invalidRecord = validateMultilingualGoldAnnotation(annotation(), null, "Hola mundo");
  assert.deepEqual(invalidRecord.errors, ["corpus-record-must-be-object"]);
  const invalidText = validateMultilingualGoldAnnotation(annotation(), corpusRecord, null);
  assert.deepEqual(invalidText.errors, ["canonical-text-must-be-string"]);
});

function adjudication(overrides = {}) {
  return {
    adjudicationId: "adjudication-001",
    reviewUnitId: "es-record-001:lexical-sense:unit-1",
    recordId: "es-record-001",
    snapshotReference: "snapshot-es-record-001-v1",
    canonicalTextSha256: "ca8f60b2cc7f05837d98b208b57fb6481553fc5f1219d59618fd025002a66f5c",
    language: "es",
    variantTag: "es-MX",
    task: "lexical-sense",
    spanStartUtf16: 0,
    spanEndUtf16: 4,
    label: "saludo",
    rationale: "Decisión tras comparar dos juicios independientes.",
    sourceAnnotationIds: ["annotation-a", "annotation-b"],
    adjudicatorReference: "adjudicator-001",
    guidelineVersion: "gold-es-v1",
    ...overrides
  };
}

const corpusEvidence = { recordId: "es-record-001", snapshotReference: "snapshot-es-record-001-v1", canonicalTextSha256: "ca8f60b2cc7f05837d98b208b57fb6481553fc5f1219d59618fd025002a66f5c", canonicalTextUtf8ByteLength: 10, canonicalTextLengthUtf16: 10, language: "es", variantTag: "es-MX" };

const guidelineApproval = {
  approvalId: "approval-es-MX-lexical-sense-v1",
  language: "es",
  variantTag: "es-MX",
  task: "lexical-sense",
  guidelineVersion: "gold-es-v1",
  status: "approved",
  reviewerReferences: ["guideline-reviewer-a", "guideline-reviewer-b"],
  approverReference: "guideline-adjudicator"
};

function independentAnnotations() {
  return [
    { ...annotation({ annotationId: "annotation-a", annotatorReference: "reviewer-a" }) },
    { ...annotation({ annotationId: "annotation-b", annotatorReference: "reviewer-b" }) }
  ];
}

test("adjudicates two independent judgments and maps the result to interpretation evaluation gold", () => {
  const result = validateMultilingualGoldAdjudication(adjudication(), independentAnnotations(), corpusEvidence, "Hola mundo", guidelineApproval);
  assert.equal(result.valid, true);
  assert.deepEqual(result.errors, []);
  assert.equal(result.evaluationGold.adjudicated, true);
  assert.deepEqual(result.evaluationGold.reviewerReferences, ["reviewer-a", "reviewer-b"]);
  assert.equal(result.evaluationGold.phenomenon, "lexical-sense");
});

test("rejects adjudication when both source judgments use the same annotator reference", () => {
  const judgments = independentAnnotations().map(item => ({ ...item, annotatorReference: "same-reviewer" }));
  const result = validateMultilingualGoldAdjudication(adjudication(), judgments, corpusEvidence, "Hola mundo");
  assert.equal(result.valid, false);
  assert.ok(result.errors.includes("adjudication-requires-two-independent-annotators"));
  assert.equal(result.evaluationGold, null);
});

test("rejects adjudicator self-review and mismatched review units", () => {
  const judgments = independentAnnotations();
  const selfReview = validateMultilingualGoldAdjudication(
    adjudication({ adjudicatorReference: "reviewer-a" }), judgments, corpusEvidence, "Hola mundo", guidelineApproval
  );
  assert.ok(selfReview.errors.includes("adjudicator-is-source-annotator"));
  const wrongUnit = validateMultilingualGoldAdjudication(
    adjudication({ reviewUnitId: "other-unit" }), judgments, corpusEvidence, "Hola mundo", guidelineApproval
  );
  assert.ok(wrongUnit.errors.includes("adjudication-source-scope-mismatch"));
});


test("blocks adjudication without a variant-and-task-specific approved guideline", () => {
  const result = validateMultilingualGoldAdjudication(
    adjudication(), independentAnnotations(), corpusEvidence, "Hola mundo"
  );
  assert.ok(result.errors.includes("adjudication-guideline-approval-required"));
  assert.equal(result.evaluationGold, null);
});

test("blocks guideline approval from another locale or task", () => {
  const result = validateMultilingualGoldAdjudication(
    adjudication(),
    independentAnnotations(),
    corpusEvidence,
    "Hola mundo",
    { ...guidelineApproval, variantTag: "es-AR" }
  );
  assert.ok(result.errors.includes("guideline-approval-scope-mismatch"));
  assert.equal(result.evaluationGold, null);
});

test("requires two guideline reviewers and a distinct guideline approver", () => {
  const sameReviewer = validateMultilingualGoldAdjudication(
    adjudication(),
    independentAnnotations(),
    corpusEvidence,
    "Hola mundo",
    { ...guidelineApproval, reviewerReferences: ["same", "same"] }
  );
  assert.ok(sameReviewer.errors.includes("guideline-approval-requires-two-reviewers"));
  const selfApproval = validateMultilingualGoldAdjudication(
    adjudication(),
    independentAnnotations(),
    corpusEvidence,
    "Hola mundo",
    { ...guidelineApproval, approverReference: "guideline-reviewer-a" }
  );
  assert.ok(selfApproval.errors.includes("guideline-approver-must-be-distinct"));
});

test("rejects annotations whose locale tag is outside the declared review catalog", () => {
  const result = validateMultilingualGoldAnnotation(
    annotation({ variantTag: "es-CL" }),
    { ...corpusRecord, variantTag: "es-CL" },
    "Hola mundo"
  );
  assert.ok(result.errors.includes("annotation-variant-outside-review-catalog"));
});


test("rejects ambiguous source collections with duplicate annotation identifiers", () => {
  const judgments = independentAnnotations();
  const duplicateSource = { ...judgments[0], annotatorReference: "reviewer-c" };
  const result = validateMultilingualGoldAdjudication(
    adjudication(), [...judgments, duplicateSource], corpusEvidence, "Hola mundo", guidelineApproval
  );
  assert.equal(result.valid, false);
  assert.ok(result.errors.includes("source-annotation-ids-not-unique"));
  assert.equal(result.evaluationGold, null);
});

test("rejects adjudication when selected source judgments cover a different span",()=>{
 const judgments=independentAnnotations().map(item=>({...item,spanStartUtf16:1,spanEndUtf16:4}));
 const result=validateMultilingualGoldAdjudication(adjudication(),judgments,corpusEvidence,"Hola mundo",guidelineApproval);
 assert.equal(result.valid,false);
 assert.ok(result.errors.includes("adjudication-source-span-mismatch"));
 assert.equal(result.evaluationGold,null);
});


test("rejects adjudication when selected source judgments use a different guideline version", () => {
  const judgments = independentAnnotations().map(item => ({ ...item, guidelineVersion: "gold-es-v0" }));
  const result = validateMultilingualGoldAdjudication(
    adjudication(), judgments, corpusEvidence, "Hola mundo", guidelineApproval
  );
  assert.equal(result.valid, false);
  assert.ok(result.errors.includes("adjudication-source-guideline-version-mismatch"));
  assert.equal(result.evaluationGold, null);
});


test("rejects annotation provenance detached from the canonical snapshot", () => {
  const wrongSnapshot = validateMultilingualGoldAnnotation(annotation({ snapshotReference: "snapshot-other" }), corpusRecord, "Hola mundo");
  assert.ok(wrongSnapshot.errors.includes("annotation-snapshot-reference-mismatch"));
  const wrongDigest = validateMultilingualGoldAnnotation(annotation({ canonicalTextSha256: "b".repeat(64) }), corpusRecord, "Hola mundo");
  assert.ok(wrongDigest.errors.includes("annotation-canonical-sha256-mismatch"));
});

test("rejects adjudication detached from the corpus snapshot and its source judgments", () => {
  const wrongSnapshot = validateMultilingualGoldAdjudication(
    adjudication({ snapshotReference: "snapshot-other" }), independentAnnotations(), corpusEvidence, "Hola mundo", guidelineApproval
  );
  assert.ok(wrongSnapshot.errors.includes("adjudication-snapshot-reference-mismatch"));
  assert.equal(wrongSnapshot.evaluationGold, null);
  const wrongDigest = validateMultilingualGoldAdjudication(
    adjudication({ canonicalTextSha256: "b".repeat(64) }), independentAnnotations(), corpusEvidence, "Hola mundo", guidelineApproval
  );
  assert.ok(wrongDigest.errors.includes("adjudication-canonical-sha256-mismatch"));
  assert.equal(wrongDigest.evaluationGold, null);
});


test("recomputes the canonical text digest instead of trusting matching metadata", () => {
  const annotationResult = validateMultilingualGoldAnnotation(annotation(), corpusRecord, "Hola mundo alterado");
  assert.ok(annotationResult.errors.includes("annotation-canonical-text-digest-mismatch"));
  const adjudicationResult = validateMultilingualGoldAdjudication(
    adjudication(), independentAnnotations(), corpusEvidence, "Hola mundo alterado", guidelineApproval
  );
  assert.ok(adjudicationResult.errors.includes("adjudication-canonical-text-digest-mismatch"));
  assert.equal(adjudicationResult.evaluationGold, null);
});


test("rejects non-string canonical text for adjudication without throwing", () => {
  const result = validateMultilingualGoldAdjudication(
    adjudication(), independentAnnotations(), corpusEvidence, null, guidelineApproval
  );
  assert.equal(result.valid, false);
  assert.ok(result.errors.includes("canonical-text-must-be-string"));
  assert.equal(result.evaluationGold, null);
});


test("checks canonical snapshot byte and UTF-16 lengths against corpus evidence", () => {
  const annotationResult = validateMultilingualGoldAnnotation(annotation(), { ...corpusRecord, canonicalTextUtf8ByteLength: 11 }, "Hola mundo");
  assert.ok(annotationResult.errors.includes("annotation-canonical-text-byte-length-mismatch"));
  const utf16Result = validateMultilingualGoldAnnotation(annotation(), { ...corpusRecord, canonicalTextLengthUtf16: 11 }, "Hola mundo");
  assert.ok(utf16Result.errors.includes("annotation-canonical-text-utf16-length-mismatch"));
  const adjudicationResult = validateMultilingualGoldAdjudication(
    adjudication(), independentAnnotations(), { ...corpusEvidence, canonicalTextUtf8ByteLength: 11 }, "Hola mundo", guidelineApproval
  );
  assert.ok(adjudicationResult.errors.includes("adjudication-canonical-text-byte-length-mismatch"));
  assert.equal(adjudicationResult.evaluationGold, null);
});

test("does not throw when source annotation rows contain malformed values", () => {
  const result = validateMultilingualGoldAdjudication(
    adjudication(), [null, ...independentAnnotations()], corpusEvidence, "Hola mundo", guidelineApproval
  );
  assert.equal(result.valid, true);
  const missing = validateMultilingualGoldAdjudication(
    adjudication(), [null], corpusEvidence, "Hola mundo", guidelineApproval
  );
  assert.equal(missing.valid, false);
  assert.ok(missing.errors.includes("adjudication-source-annotation-not-found"));
  assert.equal(missing.evaluationGold, null);
});
