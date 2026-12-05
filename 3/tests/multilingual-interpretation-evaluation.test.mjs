import test from "node:test";
import assert from "node:assert/strict";
import {
  evaluateMultilingualInterpretation
} from "../dist/multilingual-interpretation-evaluation.js";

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
    reviewerReferences: ["gold-reviewer-a", "gold-reviewer-b"],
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
    units: [{ recordId: "es-test-1", language: "es", phenomenon: "pronoun-reference", status: "analyzed", goldReviewerReferences: ["gold-reviewer-a", "gold-reviewer-b"], goldReviewStatus: "adjudicated", goldAdjudicated: true }]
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
    units: [{ recordId: "es-test-1", language: "es", phenomenon: "pronoun-reference", status: "analyzed", goldReviewerReferences: ["gold-reviewer-a", "gold-reviewer-b"], goldReviewStatus: "adjudicated", goldAdjudicated: true }]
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
      { recordId: "es-test-1", language: "es", phenomenon: "pronoun-reference", status: "analyzed", goldReviewerReferences: ["gold-reviewer-a", "gold-reviewer-b"], goldReviewStatus: "adjudicated", goldAdjudicated: true },
      { recordId: "es-test-2", language: "es", phenomenon: "pronoun-reference", status: "abstained", abstentionReason: "unsupported-variant", goldReviewerReferences: ["gold-reviewer-a", "gold-reviewer-b"], goldReviewStatus: "adjudicated", goldAdjudicated: true }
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
    units: [{ recordId: "es-test-1", language: "es", phenomenon: "pronoun-reference", status: "analyzed", goldReviewerReferences: ["gold-reviewer-a", "gold-reviewer-b"], goldReviewStatus: "adjudicated", goldAdjudicated: true }]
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
    units: [{ recordId: "es-test-1", language: "es", phenomenon: "pronoun-reference", status: "analyzed", goldReviewerReferences: ["gold-reviewer-a", "gold-reviewer-b"], goldReviewStatus: "adjudicated", goldAdjudicated: true }]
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
      { recordId: "es-1", language: "es", phenomenon: "pronoun-reference", status: "analyzed", goldReviewerReferences: ["gold-reviewer-a", "gold-reviewer-b"], goldReviewStatus: "adjudicated", goldAdjudicated: true },
      { recordId: "ar-1", language: "ar", phenomenon: "verbal-morphology", status: "analyzed", goldReviewerReferences: ["gold-reviewer-a", "gold-reviewer-b"], goldReviewStatus: "adjudicated", goldAdjudicated: true }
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
    units: [{ recordId: "es-1", language: "es", phenomenon: "syntax", status: "analyzed", goldReviewerReferences: ["gold-reviewer-a", "gold-reviewer-b"], goldReviewStatus: "adjudicated", goldAdjudicated: true }]
  }), /integridad, originalidad, derechos y privacidad/u);
});

test("rejects gold without two distinct reviewers or adjudication", () => {
  assert.throws(() => evaluateMultilingualInterpretation({
    records: [record("es-1")],
    goldAnnotations: [gold("gold-1", "es-1", { reviewerReferences: ["same", "same"] })],
    systemFindings: [],
    units: [{ recordId: "es-1", language: "es", phenomenon: "pronoun-reference", status: "analyzed", goldReviewerReferences: ["gold-reviewer-a", "gold-reviewer-b"], goldReviewStatus: "adjudicated", goldAdjudicated: true }]
  }), /doble revisión adjudicada/u);
});

test("rejects offsets outside source UTF-16 bounds and predictions on abstained units", () => {
  const unit = { recordId: "es-1", language: "es", phenomenon: "pronoun-reference", status: "analyzed", goldReviewerReferences: ["gold-reviewer-a", "gold-reviewer-b"], goldReviewStatus: "adjudicated", goldAdjudicated: true };
  assert.throws(() => evaluateMultilingualInterpretation({
    records: [record("es-1")],
    goldAnnotations: [gold("gold-1", "es-1", { end: 101 })],
    systemFindings: [], units: [unit]
  }), /offsets UTF-16 válidos/u);
  assert.throws(() => evaluateMultilingualInterpretation({
    records: [record("es-1")],
    goldAnnotations: [],
    systemFindings: [finding("finding-1", "es-1")],
    units: [{ ...unit, status: "abstained", abstentionReason: "unsupported", goldReviewerReferences: ["gold-reviewer-a", "gold-reviewer-b"], goldReviewStatus: "adjudicated", goldAdjudicated: true }]
  }), /unidad abstendida/u);
});

test("returns not-evaluated when gold review is pending", () => {
  const report = evaluateMultilingualInterpretation({
    records: [record("es-1")],
    goldAnnotations: [], systemFindings: [],
    units: [{ recordId: "es-1", language: "es", phenomenon: "semantic-role", status: "analyzed", goldReviewerReferences: ["gold-reviewer-a", "gold-reviewer-b"], goldReviewStatus: "pending", goldAdjudicated: false }]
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
      goldReviewerReferences: ["gold-reviewer-a", "gold-reviewer-b"], goldReviewStatus: "pending", goldAdjudicated: false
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
      goldReviewerReferences: ["gold-reviewer-a", "gold-reviewer-b"], goldReviewStatus: "adjudicated", goldAdjudicated: true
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
      goldReviewerReferences: ["gold-reviewer-a", "gold-reviewer-b"],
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
    goldReviewerReferences: ["gold-reviewer-a", "gold-reviewer-b"],
    goldReviewStatus: "adjudicated",
    goldAdjudicated: true
  }));
  const report = evaluateMultilingualInterpretation({
    records, goldAnnotations: [], systemFindings: [], units
  });
  assert.equal(report.status, "partial");
  assert.equal(report.languagesWithGoldCount, 30);
  assert.equal(report.languagesNotEvaluatedCount, 0);
  assert.equal(report.variantCount, 97);
  assert.ok(report.languageCoverage.every(item => item.status === "measured"));
  assert.ok(report.variantsNotEvaluatedCount > 0);
  assert.ok(report.variantCoverage.some(item => item.status === "not-evaluated"));
});


test("rejects adjudicated gold attached to a unit whose review is still pending",()=>{
 assert.throws(()=>evaluateMultilingualInterpretation({records:[record("es-pending")],goldAnnotations:[gold("gold-pending","es-pending")],systemFindings:[],units:[{recordId:"es-pending",language:"es",phenomenon:"pronoun-reference",status:"analyzed",goldReviewerReferences:["reviewer-a","reviewer-b"],goldReviewStatus:"pending",goldAdjudicated:false}]}),/Gold inválido/u);
});
test("rejects empty or repeated reviewer references in evaluation units",()=>{
 const base={recordId:"es-reviewers",language:"es",phenomenon:"pronoun-reference",status:"analyzed",goldReviewStatus:"adjudicated",goldAdjudicated:true};
 for(const refs of [["reviewer-a",""],["reviewer-a","reviewer-a"]])assert.throws(()=>evaluateMultilingualInterpretation({records:[record("es-reviewers")],goldAnnotations:[],systemFindings:[],units:[{...base,goldReviewerReferences:refs}]}),/Unidad de evaluación inválida/u);
});
test("rejects empty or repeated reviewer references in gold rows",()=>{
 for(const refs of [["reviewer-a",""],["reviewer-a","reviewer-a"]])assert.throws(()=>evaluateMultilingualInterpretation({records:[record("es-gold-reviewers")],goldAnnotations:[gold("gold-reviewers","es-gold-reviewers",{reviewerReferences:refs})],systemFindings:[],units:[{recordId:"es-gold-reviewers",language:"es",phenomenon:"pronoun-reference",status:"analyzed",goldReviewerReferences:["gold-reviewer-a","gold-reviewer-b"],goldReviewStatus:"adjudicated",goldAdjudicated:true}]}),/Gold inválido/u);
});
test("rejects gold reviewers not represented in the reviewed unit panel",()=>{
 assert.throws(()=>evaluateMultilingualInterpretation({records:[record("es-reviewer-mismatch")],goldAnnotations:[gold("gold-reviewer-mismatch","es-reviewer-mismatch")],systemFindings:[],units:[{recordId:"es-reviewer-mismatch",language:"es",phenomenon:"pronoun-reference",status:"analyzed",goldReviewerReferences:["other-reviewer-a","other-reviewer-b"],goldReviewStatus:"adjudicated",goldAdjudicated:true}]}),/Gold inválido/u);
});
test("accepts gold annotations reviewed by members of the declared unit panel",()=>{
 const report=evaluateMultilingualInterpretation({records:[record("es-reviewer-match")],goldAnnotations:[gold("gold-reviewer-match","es-reviewer-match")],systemFindings:[],units:[{recordId:"es-reviewer-match",language:"es",phenomenon:"pronoun-reference",status:"analyzed",goldReviewerReferences:["gold-reviewer-a","gold-reviewer-b"],goldReviewStatus:"adjudicated",goldAdjudicated:true}]});
 assert.equal(report.metrics[0].goldReviewedUnitCount,1);
});


test("rejects predictions on units whose human gold review is pending", () => {
  assert.throws(() => evaluateMultilingualInterpretation({
    records: [record("es-pending-prediction")],
    goldAnnotations: [],
    systemFindings: [finding("finding-pending", "es-pending-prediction")],
    units: [{
      recordId: "es-pending-prediction",
      language: "es",
      phenomenon: "pronoun-reference",
      status: "analyzed",
      goldReviewerReferences: ["gold-reviewer-a", "gold-reviewer-b"],
      goldReviewStatus: "pending",
      goldAdjudicated: false
    }]
  }), /gold sigue pendiente de adjudicación/u);
});

test("keeps locale variants separate instead of pooling their scores by language", () => {
 const records=[
  record("en-us","en",{variantTag:"en-US"}),
  record("en-gb","en",{variantTag:"en-GB"})
 ];
 const units=[
  {recordId:"en-us",language:"en",variantTag:"en-US",phenomenon:"pronoun-reference",status:"analyzed",goldReviewerReferences:["gold-reviewer-a","gold-reviewer-b"],goldReviewStatus:"adjudicated",goldAdjudicated:true},
  {recordId:"en-gb",language:"en",variantTag:"en-GB",phenomenon:"pronoun-reference",status:"analyzed",goldReviewerReferences:["gold-reviewer-a","gold-reviewer-b"],goldReviewStatus:"adjudicated",goldAdjudicated:true}
 ];
 const goldAnnotations=[
  gold("gold-en-us","en-us",{language:"en",variantTag:"en-US"}),
  gold("gold-en-gb","en-gb",{language:"en",variantTag:"en-GB"})
 ];
 const report=evaluateMultilingualInterpretation({records,goldAnnotations,systemFindings:[],units});
 assert.equal(report.metrics.length,2);
 assert.equal(report.variantCoverage.length,97);
 assert.equal(report.variantCount,97);
 assert.equal(report.variantCoverage.find(item=>item.variantTag==="en-US").status,"measured");
 assert.equal(report.variantCoverage.find(item=>item.variantTag==="en-GB").status,"measured");
 assert.equal(report.variantCoverage.find(item=>item.variantTag==="en").status,"not-evaluated");
 assert.equal(report.status,"partial");
 assert.deepEqual(report.metrics.map(metric=>metric.variantTag),["en-GB","en-US"]);
 assert.deepEqual(report.metrics.map(metric=>metric.testDocumentCount),[1,1]);
});

test("rejects evaluation unit lists beyond the configured safety limit",()=>{
 const oversized=Array.from({length:500_001},()=>null);
 assert.throws(()=>evaluateMultilingualInterpretation({
  records:[record("es-unit-limit")],goldAnnotations:[],systemFindings:[],units:oversized
 }),/listas dentro del límite/u);
});
