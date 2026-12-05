import test from "node:test";
import assert from "node:assert/strict";
import { evaluateMultilingualInterpretationByVariant } from "../dist/index.js";

const hash = "a".repeat(64);
const record = {
  recordId: "record-en-us",
  sourceDocumentId: "source-en-us",
  language: "en",
  variantTag: "en-US",
  partition: "test",
  textLengthUtf16: 3,
  sourceSha256: hash,
  canonicalTextSha256: hash,
  sourceIntegrityVerified: true,
  canonicalIntegrityVerified: true,
  sourceOriginalLanguage: true,
  rightsApproved: true,
  privacyApproved: true
};
const reviewers = ["reviewer-a", "reviewer-b"];
const unit = {
  recordId: record.recordId,
  language: "en",
  phenomenon: "character-reference",
  status: "analyzed",
  goldReviewStatus: "adjudicated",
  goldReviewerReferences: reviewers,
  goldAdjudicated: true
};
const gold = {
  annotationId: "gold-1",
  recordId: record.recordId,
  language: "en",
  phenomenon: "character-reference",
  label: "person",
  start: 0,
  end: 3,
  reviewerReferences: reviewers,
  adjudicated: true
};
const finding = {
  findingId: "finding-1",
  recordId: record.recordId,
  language: "en",
  phenomenon: "character-reference",
  label: "person",
  start: 0,
  end: 3,
  status: "supported"
};

test("always reports all 30 languages and 97 variants without inventing coverage", () => {
  const report = evaluateMultilingualInterpretationByVariant({
    records: [],
    goldAnnotations: [],
    systemFindings: [],
    units: []
  });
  assert.equal(report.status, "not-evaluated");
  assert.equal(report.languageCount, 30);
  assert.equal(report.variantCount, 97);
  assert.equal(report.variants.length, 97);
  assert.equal(report.notEvaluatedVariantCount, 97);
  assert.equal(report.languages.length, 30);
});

test("evaluates one exact variant without transferring its result to sibling variants", () => {
  const report = evaluateMultilingualInterpretationByVariant({
    records: [record],
    goldAnnotations: [gold],
    systemFindings: [finding],
    units: [unit]
  });
  const enUs = report.variants.find(item => item.variantTag === "en-US");
  const enGb = report.variants.find(item => item.variantTag === "en-GB");
  assert.equal(enUs?.status, "measured");
  assert.equal(enUs?.evaluation?.metrics[0]?.truePositiveCount, 1);
  assert.equal(enGb?.status, "not-evaluated");
  assert.equal(enGb?.evaluation, null);
  assert.equal(report.status, "partial");
  assert.equal(report.measuredVariantCount, 1);
  assert.equal(report.notEvaluatedVariantCount, 96);
  assert.equal(report.languages.find(item => item.language === "en")?.status, "partial");
});

test("rejects a variant tag not declared for the document language", () => {
  assert.throws(() => evaluateMultilingualInterpretationByVariant({
    records: [{ ...record, variantTag: "es-MX" }],
    goldAnnotations: [],
    systemFindings: [],
    units: []
  }), /variante exacta/u);
});

test("rejects duplicate source documents across variant scopes", () => {
  assert.throws(() => evaluateMultilingualInterpretationByVariant({
    records: [record, { ...record, recordId: "record-en", variantTag: "en-GB" }],
    goldAnnotations: [],
    systemFindings: [],
    units: []
  }), /más de una variante/u);
});

test("evaluates a non-first target language in its own variant scope", () => {
  const spanishRecord = {
    ...record,
    recordId: "record-es-mx",
    sourceDocumentId: "source-es-mx",
    language: "es",
    variantTag: "es-MX"
  };
  const spanishUnit = {
    ...unit,
    recordId: spanishRecord.recordId,
    language: "es"
  };
  const spanishGold = {
    ...gold,
    annotationId: "gold-es-mx",
    recordId: spanishRecord.recordId,
    language: "es"
  };
  const spanishFinding = {
    ...finding,
    findingId: "finding-es-mx",
    recordId: spanishRecord.recordId,
    language: "es"
  };
  const report = evaluateMultilingualInterpretationByVariant({
    records: [spanishRecord],
    goldAnnotations: [spanishGold],
    systemFindings: [spanishFinding],
    units: [spanishUnit]
  });
  const esMx = report.variants.find(item => item.variantTag === "es-MX");
  assert.equal(esMx?.status, "measured");
  assert.equal(esMx?.evaluation?.languageCoverage.find(item => item.language === "es")?.goldReviewedUnitCount, 1);
  assert.equal(report.languages.find(item => item.language === "es")?.status, "partial");
});


test("rejects gold annotations that would otherwise be silently dropped outside all variant scopes", () => {
  assert.throws(() => evaluateMultilingualInterpretationByVariant({
    records: [],
    goldAnnotations: [{ annotationId: "orphan-gold", recordId: "missing-record", language: "en" }],
    systemFindings: [],
    units: []
  }), /registro declarado/u);
});

test("rejects predictions that would otherwise be silently dropped outside all variant scopes", () => {
  assert.throws(() => evaluateMultilingualInterpretationByVariant({
    records: [],
    goldAnnotations: [],
    systemFindings: [{ findingId: "orphan-finding", recordId: "missing-record", language: "en" }],
    units: []
  }), /registro declarado/u);
});

test("rejects evaluation units whose language disagrees with their source record", () => {
  assert.throws(() => evaluateMultilingualInterpretationByVariant({
    records: [record],
    goldAnnotations: [],
    systemFindings: [],
    units: [{ ...unit, language: "es" }]
  }), /conservar su idioma/u);
});

test("enforces globally unique gold annotation IDs across variant partitions", () => {
  const secondRecord = { ...record, recordId: "record-en-gb", sourceDocumentId: "source-en-gb", variantTag: "en-GB" };
  assert.throws(() => evaluateMultilingualInterpretationByVariant({
    records: [record, secondRecord],
    goldAnnotations: [
      gold,
      { ...gold, recordId: secondRecord.recordId, annotationId: gold.annotationId }
    ],
    systemFindings: [],
    units: []
  }), /annotationId global único/u);
});

test("does not mark a variant measured when a test document has no evaluation unit", () => {
  const secondRecord = {
    ...record,
    recordId: "record-en-us-uncovered",
    sourceDocumentId: "source-en-us-uncovered"
  };
  const report = evaluateMultilingualInterpretationByVariant({
    records: [record, secondRecord],
    goldAnnotations: [gold],
    systemFindings: [finding],
    units: [unit]
  });
  const enUs = report.variants.find(item => item.variantTag === "en-US");
  assert.equal(enUs?.testDocumentCount, 2);
  assert.equal(enUs?.evaluatedDocumentCount, 1);
  assert.equal(enUs?.status, "partial");
  assert.equal(report.status, "partial");
});

test("keeps a variant partial when review exists but gold adjudication is pending", () => {
  const pendingUnit = {
    ...unit,
    status: "abstained",
    goldReviewStatus: "pending",
    goldAdjudicated: false,
    abstentionReason: "Awaiting independent review"
  };
  const report = evaluateMultilingualInterpretationByVariant({
    records: [record],
    goldAnnotations: [],
    systemFindings: [],
    units: [pendingUnit]
  });
  const enUs = report.variants.find(item => item.variantTag === "en-US");
  assert.equal(enUs?.goldReviewedUnitCount, 0);
  assert.equal(enUs?.goldPendingUnitCount, 1);
  assert.equal(enUs?.status, "partial");
  assert.equal(report.notEvaluatedVariantCount, 96);
});


test("enforces global evaluation limits before splitting records into variant scopes", () => {
  const records = Array.from({ length: 5001 }, (_, index) => ({
    ...record,
    recordId: "record-limit-" + index,
    sourceDocumentId: "source-limit-" + index
  }));
  assert.throws(() => evaluateMultilingualInterpretationByVariant({
    records,
    goldAnnotations: [],
    systemFindings: [],
    units: []
  }), /límite de documentos de test/u);
});


test("partitions gold, predictions and units by exact variant without cross-variant leakage", () => {
  const secondRecord = {
    ...record,
    recordId: "record-en-gb",
    sourceDocumentId: "source-en-gb",
    variantTag: "en-GB"
  };
  const secondUnit = {
    ...unit,
    recordId: secondRecord.recordId,
    phenomenon: "dialogue-reference"
  };
  const secondGold = {
    ...gold,
    annotationId: "gold-en-gb",
    recordId: secondRecord.recordId,
    phenomenon: "dialogue-reference"
  };
  const secondFinding = {
    ...finding,
    findingId: "finding-en-gb",
    recordId: secondRecord.recordId,
    phenomenon: "dialogue-reference"
  };
  const report = evaluateMultilingualInterpretationByVariant({
    records: [record, secondRecord],
    goldAnnotations: [gold, secondGold],
    systemFindings: [finding, secondFinding],
    units: [unit, secondUnit]
  });
  const enUs = report.variants.find(item => item.variantTag === "en-US");
  const enGb = report.variants.find(item => item.variantTag === "en-GB");
  assert.equal(enUs?.status, "measured");
  assert.equal(enGb?.status, "measured");
  assert.equal(enUs?.evaluation?.metrics[0]?.truePositiveCount, 1);
  assert.equal(enGb?.evaluation?.metrics[0]?.truePositiveCount, 1);
});
