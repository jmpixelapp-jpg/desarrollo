import test from "node:test";
import assert from "node:assert/strict";
import {
  evaluateMultilingualInterpretation,
  MAX_MULTILINGUAL_EVALUATION_UNITS,
  MULTILINGUAL_INTERPRETATION_EVALUATION_VERSION
} from "../dist/multilingual-interpretation-evaluation.js";

assert.equal(MULTILINGUAL_INTERPRETATION_EVALUATION_VERSION, "0.3.3");

const HASH_A = "a".repeat(64);
const HASH_B = "b".repeat(64);

function record(recordId, language = "es", overrides = {}) {
  return {
    recordId,
    sourceDocumentId: "source-" + recordId,
    language,
    partition: "test",
    textLengthUtf16: 100,
    sourceSha256: HASH_A,
    canonicalTextSha256: HASH_B,
    sourceIntegrityVerified: true,
    canonicalIntegrityVerified: true,
    sourceOriginalLanguage: true,
    rightsApproved: true,
    privacyApproved: true,
    ...overrides
  };
}

function gold(annotationId, recordId, overrides = {}) {
  return {
    annotationId,
    recordId,
    language: "es",
    phenomenon: "pronoun-reference",
    label: "ambiguous-antecedent",
    start: 10,
    end: 20,
    reviewerReferences: ["reviewer-a", "reviewer-b"],
    adjudicated: true,
    ...overrides
  };
}

function finding(findingId, recordId, overrides = {}) {
  return {
    findingId,
    recordId,
    language: "es",
    phenomenon: "pronoun-reference",
    label: "ambiguous-antecedent",
    start: 10,
    end: 20,
    status: "supported",
    ...overrides
  };
}

test("computes exact-span precision, recall and F1 for a reviewed test record", () => {
  const report = evaluateMultilingualInterpretation({
    records: [record("es-test-1")],
    goldAnnotations: [gold("gold-1", "es-test-1")],
    systemFindings: [finding("finding-1", "es-test-1")],
    units: [{ recordId: "es-test-1", language: "es", phenomenon: "pronoun-reference", status: "analyzed", goldReviewerReferences: ["reviewer-a", "reviewer-b"], goldReviewStatus: "adjudicated", goldAdjudicated: true }]
  });
  assert.equal(report.status, "partial");
  assert.equal(report.metrics.length, 1);
  assert.equal(report.metrics[0].truePositiveCount, 1);
  assert.equal(report.metrics[0].falsePositiveCount, 0);
  assert.equal(report.metrics[0].falseNegativeCount, 0);
  assert.equal(report.metrics[0].precision, 1);
  assert.equal(report.metrics[0].recall, 1);
  assert.equal(report.metrics[0].f1, 1);
});

test("counts candidate outputs as positive but reports them separately", () => {
  const report = evaluateMultilingualInterpretation({
    records: [record("es-test-1")],
    goldAnnotations: [gold("gold-1", "es-test-1")],
    systemFindings: [
      finding("finding-1", "es-test-1"),
      finding("finding-2", "es-test-1", { label: "different-label", start: 30, end: 35, status: "candidate" })
    ],
    units: [{ recordId: "es-test-1", language: "es", phenomenon: "pronoun-reference", status: "analyzed", goldReviewerReferences: ["reviewer-a", "reviewer-b"], goldReviewStatus: "adjudicated", goldAdjudicated: true }]
  });
  const metric = report.metrics[0];
  assert.equal(metric.supportedPredictionCount, 1);
  assert.equal(metric.candidatePredictionCount, 1);
  assert.equal(metric.predictedPositiveCount, 2);
  assert.equal(metric.truePositiveCount, 1);
  assert.equal(metric.falsePositiveCount, 1);
  assert.equal(metric.precision, 0.5);
  assert.equal(metric.recall, 1);
});

test("reports abstentions and coverage separately from precision/recall", () => {
  const report = evaluateMultilingualInterpretation({
    records: [record("es-test-1"), record("es-test-2")],
    goldAnnotations: [gold("gold-1", "es-test-1")],
    systemFindings: [finding("finding-1", "es-test-1")],
    units: [
      { recordId: "es-test-1", language: "es", phenomenon: "pronoun-reference", status: "analyzed", goldReviewerReferences: ["reviewer-a", "reviewer-b"], goldReviewStatus: "adjudicated", goldAdjudicated: true },
      { recordId: "es-test-2", language: "es", phenomenon: "pronoun-reference", status: "abstained", abstentionReason: "unsupported-variant", goldReviewerReferences: ["reviewer-a", "reviewer-b"], goldReviewStatus: "adjudicated", goldAdjudicated: true }
    ]
  });
  const metric = report.metrics[0];
  assert.equal(report.status, "partial");
  assert.equal(metric.testDocumentCount, 2);
  assert.equal(metric.analyzedUnitCount, 1);
  assert.equal(metric.abstainedUnitCount, 1);
  assert.equal(metric.coverage, 0.5);
  assert.equal(metric.recall, 1);
});

test("does not count ambiguous or insufficient-evidence outputs as positive predictions", () => {
  const report = evaluateMultilingualInterpretation({
    records: [record("es-test-1")],
    goldAnnotations: [gold("gold-1", "es-test-1")],
    systemFindings: [
      finding("finding-ambiguous", "es-test-1", { status: "ambiguous" }),
      finding("finding-insufficient", "es-test-1", { status: "insufficient-evidence", start: 40, end: 45 })
    ],
    units: [{ recordId: "es-test-1", language: "es", phenomenon: "pronoun-reference", status: "analyzed", goldReviewerReferences: ["reviewer-a", "reviewer-b"], goldReviewStatus: "adjudicated", goldAdjudicated: true }]
  });
  const metric = report.metrics[0];
  assert.equal(metric.predictedPositiveCount, 0);
  assert.equal(metric.ambiguousFindingCount, 1);
  assert.equal(metric.insufficientEvidenceFindingCount, 1);
  assert.equal(metric.falseNegativeCount, 1);
  assert.equal(metric.precision, null);
  assert.equal(metric.recall, 0);
});

test("requires exact UTF-16 span and label matching", () => {
  const report = evaluateMultilingualInterpretation({
    records: [record("es-test-1")],
    goldAnnotations: [gold("gold-1", "es-test-1")],
    systemFindings: [finding("finding-1", "es-test-1", { start: 11, end: 20 })],
    units: [{ recordId: "es-test-1", language: "es", phenomenon: "pronoun-reference", status: "analyzed", goldReviewerReferences: ["reviewer-a", "reviewer-b"], goldReviewStatus: "adjudicated", goldAdjudicated: true }]
  });
  const metric = report.metrics[0];
  assert.equal(metric.truePositiveCount, 0);
  assert.equal(metric.falsePositiveCount, 1);
  assert.equal(metric.falseNegativeCount, 1);
});

test("keeps language and phenomenon metrics separate", () => {
  const report = evaluateMultilingualInterpretation({
    records: [record("es-1", "es"), record("ar-1", "ar")],
    goldAnnotations: [
      gold("gold-es", "es-1"),
      gold("gold-ar", "ar-1", { language: "ar", phenomenon: "verbal-morphology", label: "past-tense", start: 5, end: 9 })
    ],
    systemFindings: [
      finding("finding-es", "es-1"),
      finding("finding-ar", "ar-1", { language: "ar", phenomenon: "verbal-morphology", label: "past-tense", start: 5, end: 9 })
    ],
    units: [
      { recordId: "es-1", language: "es", phenomenon: "pronoun-reference", status: "analyzed", goldReviewerReferences: ["reviewer-a", "reviewer-b"], goldReviewStatus: "adjudicated", goldAdjudicated: true },
      { recordId: "ar-1", language: "ar", phenomenon: "verbal-morphology", status: "analyzed", goldReviewerReferences: ["reviewer-a", "reviewer-b"], goldReviewStatus: "adjudicated", goldAdjudicated: true }
    ]
  });
  assert.equal(report.metrics.length, 2);
  assert.deepEqual(report.metrics.map(item => item.language), ["ar", "es"]);
  assert.ok(report.metrics.every(item => item.f1 === 1));
});

test("rejects documents without verified source, canonical text, rights or privacy", () => {
  assert.throws(() => evaluateMultilingualInterpretation({
    records: [record("es-1", "es", { sourceIntegrityVerified: false })],
    goldAnnotations: [], systemFindings: [],
    units: [{ recordId: "es-1", language: "es", phenomenon: "syntax", status: "analyzed", goldReviewerReferences: ["reviewer-a", "reviewer-b"], goldReviewStatus: "adjudicated", goldAdjudicated: true }]
  }), /integridad, originalidad, derechos y privacidad/u);
});

test("rejects gold without two distinct reviewers or adjudication", () => {
  assert.throws(() => evaluateMultilingualInterpretation({
    records: [record("es-1")],
    goldAnnotations: [gold("gold-1", "es-1", { reviewerReferences: ["same", "same"] })],
    systemFindings: [],
    units: [{ recordId: "es-1", language: "es", phenomenon: "pronoun-reference", status: "analyzed", goldReviewerReferences: ["reviewer-a", "reviewer-b"], goldReviewStatus: "adjudicated", goldAdjudicated: true }]
  }), /doble revisión adjudicada/u);
});

test("rejects offsets outside source UTF-16 bounds and predictions on abstained units", () => {
  const unit = { recordId: "es-1", language: "es", phenomenon: "pronoun-reference", status: "analyzed", goldReviewerReferences: ["reviewer-a", "reviewer-b"], goldReviewStatus: "adjudicated", goldAdjudicated: true };
  assert.throws(() => evaluateMultilingualInterpretation({
    records: [record("es-1")],
    goldAnnotations: [gold("gold-1", "es-1", { end: 101 })],
    systemFindings: [], units: [unit]
  }), /offsets UTF-16 válidos/u);
  assert.throws(() => evaluateMultilingualInterpretation({
    records: [record("es-1")],
    goldAnnotations: [],
    systemFindings: [finding("finding-1", "es-1")],
    units: [{ ...unit, status: "abstained", abstentionReason: "unsupported", goldReviewerReferences: ["reviewer-a", "reviewer-b"], goldReviewStatus: "adjudicated", goldAdjudicated: true }]
  }), /unidad abstendida/u);
});


test("rejects adjudicated gold annotations attached to a pending review unit", () => {
  assert.throws(() => evaluateMultilingualInterpretation({
    records: [record("es-pending-gold")],
    goldAnnotations: [gold("gold-pending", "es-pending-gold")],
    systemFindings: [],
    units: [{
      recordId: "es-pending-gold",
      language: "es",
      phenomenon: "pronoun-reference",
      status: "analyzed",
      goldReviewerReferences: ["reviewer-a", "reviewer-b"],
      goldReviewStatus: "pending",
      goldAdjudicated: false
    }]
  }), /doble revisión adjudicada/u);
});

test("returns not-evaluated when gold review is pending", () => {
  const report = evaluateMultilingualInterpretation({
    records: [record("es-1")],
    goldAnnotations: [], systemFindings: [],
    units: [{ recordId: "es-1", language: "es", phenomenon: "semantic-role", status: "analyzed", goldReviewerReferences: ["reviewer-a", "reviewer-b"], goldReviewStatus: "pending", goldAdjudicated: false }]
  });
  assert.equal(report.status, "not-evaluated");
  assert.equal(report.metrics[0].goldPositiveCount, 0);
  assert.equal(report.metrics[0].precision, null);
  assert.equal(report.metrics[0].recall, null);
  assert.equal(report.metrics[0].f1, null);
});


test("always reports explicit coverage for all 30 target languages when review is pending", () => {
  const report = evaluateMultilingualInterpretation({
    records: [record("es-test-only")],
    goldAnnotations: [],
    systemFindings: [],
    units: [{
      recordId: "es-test-only",
      language: "es",
      phenomenon: "pronoun-reference",
      status: "analyzed",
      goldReviewerReferences: ["reviewer-a", "reviewer-b"], goldReviewStatus: "pending", goldAdjudicated: false
    }]
  });
  assert.equal(report.languageCount, 30);
  assert.equal(report.languageCoverage.length, 30);
  assert.equal(report.languagesWithGoldCount, 0);
  assert.equal(report.languagesNotEvaluatedCount, 30);
  assert.equal(report.status, "not-evaluated");
  assert.equal(report.languageCoverage.find(item => item.language === "es").status, "not-evaluated");
  assert.equal(report.languageCoverage.find(item => item.language === "zh").status, "not-evaluated");
});

test("marks only the language and phenomenon backed by adjudicated gold as measured", () => {
  const report = evaluateMultilingualInterpretation({
    records: [record("es-test-gold")],
    goldAnnotations: [gold("gold-es", "es-test-gold")],
    systemFindings: [finding("finding-es", "es-test-gold")],
    units: [{
      recordId: "es-test-gold",
      language: "es",
      phenomenon: "pronoun-reference",
      status: "analyzed",
      goldReviewerReferences: ["reviewer-a", "reviewer-b"], goldReviewStatus: "adjudicated", goldAdjudicated: true
    }]
  });
  const spanish = report.languageCoverage.find(item => item.language === "es");
  const chinese = report.languageCoverage.find(item => item.language === "zh");
  assert.equal(spanish.status, "measured");
  assert.equal(spanish.goldPositiveCount, 1);
  assert.equal(spanish.phenomenonCount, 1);
  assert.equal(chinese.status, "not-evaluated");
  assert.equal(report.languagesWithGoldCount, 1);
  assert.equal(report.languagesNotEvaluatedCount, 29);
  assert.equal(report.status, "partial");
});


test("counts an exhaustively adjudicated negative unit as reviewed gold, not missing data", () => {
  const report = evaluateMultilingualInterpretation({
    records: [record("es-negative")],
    goldAnnotations: [],
    systemFindings: [],
    units: [{
      recordId: "es-negative",
      language: "es",
      phenomenon: "pronoun-reference",
      status: "analyzed",
      goldReviewerReferences: ["reviewer-a", "reviewer-b"],
      goldReviewStatus: "adjudicated",
      goldAdjudicated: true
    }]
  });
  const spanish = report.languageCoverage.find(item => item.language === "es");
  assert.equal(spanish.status, "measured");
  assert.equal(spanish.goldReviewedUnitCount, 1);
  assert.equal(spanish.goldPendingUnitCount, 0);
  assert.equal(spanish.goldPositiveCount, 0);
  assert.equal(report.languagesWithGoldCount, 1);
});


test("reports complete only when every target language has adjudicated review coverage", () => {
  const languages = ["en", "zh", "es", "fr", "de", "ru", "ja", "pt", "it", "ar",
    "ko", "nl", "hi", "bn", "ur", "tr", "pl", "sv", "fa", "id",
    "vi", "el", "he", "uk", "ro", "cs", "th", "da", "no", "ta"];
  const records = languages.map(language => record(language + "-negative", language));
  const units = languages.map(language => ({
    recordId: language + "-negative",
    language,
    phenomenon: "syntax",
    status: "analyzed",
    goldReviewerReferences: ["reviewer-a", "reviewer-b"],
    goldReviewStatus: "adjudicated",
    goldAdjudicated: true
  }));
  const report = evaluateMultilingualInterpretation({
    records, goldAnnotations: [], systemFindings: [], units
  });
  assert.equal(report.status, "complete");
  assert.equal(report.languagesWithGoldCount, 30);
  assert.equal(report.languagesNotEvaluatedCount, 0);
  assert.ok(report.languageCoverage.every(item => item.status === "measured"));
});


test("keeps evaluation units distinct when identifiers contain separator characters", () => {
  const separator = String.fromCharCode(0);
  const firstId = "record";
  const secondId = "record" + separator + "en" + separator + "syntax";
  const report = evaluateMultilingualInterpretation({
    records: [record(firstId, "en"), record(secondId, "en")],
    goldAnnotations: [],
    systemFindings: [],
    units: [
      { recordId: firstId, language: "en", phenomenon: "syntax" + separator + "en" + separator + "tail", status: "analyzed", goldReviewerReferences: ["reviewer-a", "reviewer-b"], goldReviewStatus: "adjudicated", goldAdjudicated: true },
      { recordId: secondId, language: "en", phenomenon: "tail", status: "analyzed", goldReviewerReferences: ["reviewer-a", "reviewer-b"], goldReviewStatus: "adjudicated", goldAdjudicated: true }
    ]
  });
  assert.equal(report.metrics.length, 2);
  assert.equal(report.metrics.reduce((sum, metric) => sum + metric.analyzedUnitCount, 0), 2);
});

 
test("rejects malformed or repeated reviewer references instead of filtering them away", () => {
  const baseUnit = { recordId: "es-reviewers", language: "es", phenomenon: "syntax", status: "analyzed", goldReviewStatus: "adjudicated", goldAdjudicated: true };
  assert.throws(() => evaluateMultilingualInterpretation({
    records: [record("es-reviewers")], goldAnnotations: [], systemFindings: [],
    units: [{ ...baseUnit, goldReviewerReferences: ["reviewer-a", "reviewer-b", ""] }]
  }), /Unidad de evaluación inválida/u);
  assert.throws(() => evaluateMultilingualInterpretation({
    records: [record("es-reviewers")],
    goldAnnotations: [gold("gold-reviewers", "es-reviewers", { reviewerReferences: ["reviewer-a", "reviewer-b", ""] })],
    systemFindings: [],
    units: [{ ...baseUnit, goldReviewerReferences: ["reviewer-a", "reviewer-b"] }]
  }), /Gold inválido/u);
  assert.throws(() => evaluateMultilingualInterpretation({
    records: [record("es-reviewers")], goldAnnotations: [], systemFindings: [],
    units: [{ ...baseUnit, goldReviewerReferences: ["reviewer-a", "reviewer-a"] }]
  }), /Unidad de evaluación inválida/u);
});


test("does not score predictions against a unit whose gold review is pending", () => {
  assert.throws(() => evaluateMultilingualInterpretation({
    records: [record("es-pending-score")],
    goldAnnotations: [],
    systemFindings: [finding("finding-pending", "es-pending-score")],
    units: [{
      recordId: "es-pending-score", language: "es", phenomenon: "pronoun-reference",
      status: "analyzed", goldReviewerReferences: ["reviewer-a", "reviewer-b"],
      goldReviewStatus: "pending", goldAdjudicated: false
    }]
  }), /gold de la unidad siga pendiente/u);
});


test("keeps metric ordering identical when evaluation units arrive in a different order", () => {
  const records = [record("es-order", "es"), record("en-order", "en")];
  const units = [
    { recordId: "es-order", language: "es", phenomenon: "zeta", status: "analyzed", goldReviewerReferences: ["reviewer-a", "reviewer-b"], goldReviewStatus: "pending", goldAdjudicated: false },
    { recordId: "en-order", language: "en", phenomenon: "alpha", status: "analyzed", goldReviewerReferences: ["reviewer-a", "reviewer-b"], goldReviewStatus: "pending", goldAdjudicated: false },
    { recordId: "es-order", language: "es", phenomenon: "alpha", status: "abstained", abstentionReason: "not-supported", goldReviewerReferences: ["reviewer-a", "reviewer-b"], goldReviewStatus: "pending", goldAdjudicated: false }
  ];
  const forward = evaluateMultilingualInterpretation({ records, goldAnnotations: [], systemFindings: [], units });
  const reverse = evaluateMultilingualInterpretation({ records: [...records].reverse(), goldAnnotations: [], systemFindings: [], units: [...units].reverse() });
  assert.deepEqual(reverse, forward);
  assert.deepEqual(forward.metrics.map(metric => [metric.language, metric.phenomenon]), [
    ["en", "alpha"], ["es", "alpha"], ["es", "zeta"]
  ]);
});


test("rejects gold annotations attributed to reviewers different from the unit adjudicators", () => {
  assert.throws(() => evaluateMultilingualInterpretation({
    records: [record("es-reviewer-mismatch")],
    goldAnnotations: [gold("gold-mismatch", "es-reviewer-mismatch", {
      reviewerReferences: ["unrelated-reviewer-a", "unrelated-reviewer-b"]
    })],
    systemFindings: [],
    units: [{
      recordId: "es-reviewer-mismatch", language: "es", phenomenon: "pronoun-reference",
      status: "analyzed", goldReviewerReferences: ["reviewer-a", "reviewer-b"],
      goldReviewStatus: "adjudicated", goldAdjudicated: true
    }]
  }), /deben coincidir exactamente/u);
});

test("accepts the same adjudicating reviewers regardless of reference order", () => {
  const report = evaluateMultilingualInterpretation({
    records: [record("es-reviewer-order")],
    goldAnnotations: [gold("gold-reviewer-order", "es-reviewer-order", {
      reviewerReferences: ["reviewer-b", "reviewer-a"]
    })],
    systemFindings: [],
    units: [{
      recordId: "es-reviewer-order", language: "es", phenomenon: "pronoun-reference",
      status: "analyzed", goldReviewerReferences: ["reviewer-a", "reviewer-b"],
      goldReviewStatus: "adjudicated", goldAdjudicated: true
    }]
  });
  assert.equal(report.metrics[0].goldPositiveCount, 1);
});

test("rejects duplicate reviewer references inside an evaluation unit", () => {
  assert.throws(() => evaluateMultilingualInterpretation({
    records: [record("es-duplicate-unit-reviewer")],
    goldAnnotations: [],
    systemFindings: [],
    units: [{
      recordId: "es-duplicate-unit-reviewer", language: "es", phenomenon: "pronoun-reference",
      status: "analyzed", goldReviewerReferences: ["reviewer-a", "reviewer-a", "reviewer-b"],
      goldReviewStatus: "pending", goldAdjudicated: false
    }]
  }), /unidad de evaluación inválida/u);
});

test("rejects duplicate reviewer references inside a gold annotation", () => {
  assert.throws(() => evaluateMultilingualInterpretation({
    records: [record("es-duplicate-gold-reviewer")],
    goldAnnotations: [gold("gold-duplicate-reviewer", "es-duplicate-gold-reviewer", {
      reviewerReferences: ["reviewer-a", "reviewer-a", "reviewer-b"]
    })],
    systemFindings: [],
    units: [{
      recordId: "es-duplicate-gold-reviewer", language: "es", phenomenon: "pronoun-reference",
      status: "analyzed", goldReviewerReferences: ["reviewer-a", "reviewer-b"],
      goldReviewStatus: "adjudicated", goldAdjudicated: true
    }]
  }), /Gold inválido/u);
});

test("rejects unknown runtime prediction statuses instead of silently omitting them from metrics", () => {
  assert.throws(() => evaluateMultilingualInterpretation({
    records: [record("es-unknown-status")],
    goldAnnotations: [],
    systemFindings: [finding("finding-unknown-status", "es-unknown-status", {
      status: "not-a-real-status"
    })],
    units: [{
      recordId: "es-unknown-status", language: "es", phenomenon: "pronoun-reference",
      status: "analyzed", goldReviewerReferences: ["reviewer-a", "reviewer-b"],
      goldReviewStatus: "adjudicated", goldAdjudicated: true
    }]
  }), /Predicción inválida/u);
});

test("rejects null gold annotation entries with a validation error", () => {
  assert.throws(() => evaluateMultilingualInterpretation({
    records: [record("es-null-gold")],
    goldAnnotations: [null],
    systemFindings: [],
    units: [{
      recordId: "es-null-gold", language: "es", phenomenon: "pronoun-reference",
      status: "analyzed", goldReviewerReferences: ["reviewer-a", "reviewer-b"],
      goldReviewStatus: "adjudicated", goldAdjudicated: true
    }]
  }), /Gold inválido/u);
});

test("rejects null prediction entries with a validation error", () => {
  assert.throws(() => evaluateMultilingualInterpretation({
    records: [record("es-null-prediction")],
    goldAnnotations: [],
    systemFindings: [null],
    units: [{
      recordId: "es-null-prediction", language: "es", phenomenon: "pronoun-reference",
      status: "analyzed", goldReviewerReferences: ["reviewer-a", "reviewer-b"],
      goldReviewStatus: "adjudicated", goldAdjudicated: true
    }]
  }), /Predicción inválida/u);
});

test("rejects evaluation inputs exceeding the unit limit before iterating", () => {
  assert.throws(() => evaluateMultilingualInterpretation({
    records: [record("es-unit-limit")],
    goldAnnotations: [],
    systemFindings: [],
    units: new Array(MAX_MULTILINGUAL_EVALUATION_UNITS + 1)
  }), /listas dentro del límite/u);
});

