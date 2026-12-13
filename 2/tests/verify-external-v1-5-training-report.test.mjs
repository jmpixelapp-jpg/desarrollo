import test from "node:test";
import assert from "node:assert/strict";
import {
  EXTERNAL_V15_CANDIDATE_ID,
  verifyExternalV15TrainingReport
} from "../scripts/verify-external-v1-5-training-report.mjs";

function validReport() {
  const variants = Object.fromEntries(Array.from({ length: 97 }, (_, index) => [
    `locale-${index + 1}`,
    { samples: 20, crossEntropy: 3.2, perplexity: 24.5, nextCharacterAccuracy: 0.21 }
  ]));
  return {
    externalUniqueTextDocuments: 120,
    externalFeedCandidateModels: [{
      candidateId: EXTERNAL_V15_CANDIDATE_ID,
      config: { maxLicensedExternalSamplesPerLanguage: 64 },
      trainingSamplesBySource: {
        "wikimedia-wikisource": 120,
        "tatoeba-cc0": 80,
        "ai4bharat-indiccorp-v2-5k": 64
      },
      robustCalibration: {
        variantsCompared: 97,
        robustEligible: true,
        variantRegressionCountVsBaseline: 9,
        maxVariantRegressionVsBaseline: 0.12,
        worstDecileCrossEntropy: 6.1,
        baselineWorstDecileCrossEntropy: 6.2,
        macroNextCharacterAccuracyDelta: 0.005
      },
      calibrationByVariant: { ...variants }
    }],
    heldOutCandidateResults: [{
      candidateId: EXTERNAL_V15_CANDIDATE_ID,
      overall: { samples: 5000, crossEntropy: 3.4, perplexity: 30, nextCharacterAccuracy: 0.2 },
      byVariant: { ...variants }
    }]
  };
}

test("accepts v1.5 only with robust 97-variant calibration and independent held-out metrics", () => {
  const result = verifyExternalV15TrainingReport(validReport());
  assert.equal(result.variantsCompared, 97);
  assert.equal(result.heldOutVariants, 97);
  assert.equal(result.heldOutSamples, 5000);
});

test("rejects v1.5 when robust calibration explicitly fails", () => {
  const report = validReport();
  report.externalFeedCandidateModels[0].robustCalibration.robustEligible = false;
  assert.throws(() => verifyExternalV15TrainingReport(report), /no v1.5-v1.7 candidate passed/);
});

test("rejects a candidate that reports fewer than 97 calibrated variants", () => {
  const report = validReport();
  delete report.externalFeedCandidateModels[0].calibrationByVariant["locale-97"];
  assert.throws(() => verifyExternalV15TrainingReport(report), /exactly 97 variants/);
});

test("rejects missing held-out variant evidence", () => {
  const report = validReport();
  delete report.heldOutCandidateResults[0].byVariant["locale-97"];
  assert.throws(() => verifyExternalV15TrainingReport(report), /cover all 97 variants/);
});

test("rejects a v1.5 candidate with an excessive variant regression count", () => {
  const report = validReport();
  report.externalFeedCandidateModels[0].robustCalibration.variantRegressionCountVsBaseline = 20;
  assert.throws(() => verifyExternalV15TrainingReport(report), /regression count/);
});

test("rejects v1.5 when Wikisource documents were admitted but not consumed", () => {
  const report = validReport();
  delete report.externalFeedCandidateModels[0].trainingSamplesBySource["wikimedia-wikisource"];
  assert.throws(() => verifyExternalV15TrainingReport(report), /actual Wikisource training samples/);
});

test("rejects v1.5 when no rights-reviewed Wikisource documents were admitted", () => {
  const report = validReport();
  report.externalUniqueTextDocuments = 0;
  assert.throws(() => verifyExternalV15TrainingReport(report), /Wikisource documents must be admitted/);
});

test("rejects v1.5 when the per-variant maximum regression exceeds the cap", () => {
  const report = validReport();
  report.externalFeedCandidateModels[0].robustCalibration.maxVariantRegressionVsBaseline = 0.251;
  assert.throws(() => verifyExternalV15TrainingReport(report), /maximum single-variant regression/);
});

test("rejects v1.5 when worst-decile cross-entropy exceeds the cap", () => {
  const report = validReport();
  report.externalFeedCandidateModels[0].robustCalibration.worstDecileCrossEntropy = 6.31;
  assert.throws(() => verifyExternalV15TrainingReport(report), /worst-decile cross-entropy/);
});

test("rejects v1.5 when macro next-character accuracy regresses beyond the cap", () => {
  const report = validReport();
  report.externalFeedCandidateModels[0].robustCalibration.macroNextCharacterAccuracyDelta = -0.0101;
  assert.throws(() => verifyExternalV15TrainingReport(report), /macro next-character accuracy/);
});

test("rejects v1.5 when the candidate did not consume IndicCorp samples", () => {
  const report = validReport();
  delete report.externalFeedCandidateModels[0].trainingSamplesBySource["ai4bharat-indiccorp-v2-5k"];
  assert.throws(() => verifyExternalV15TrainingReport(report), /actual IndicCorp training samples/);
});

test("rejects v1.5 when the candidate did not consume Tatoeba samples", () => {
  const report = validReport();
  delete report.externalFeedCandidateModels[0].trainingSamplesBySource["tatoeba-cc0"];
  assert.throws(() => verifyExternalV15TrainingReport(report), /actual Tatoeba CC0 training samples/);
});

test("selects a robust v1.6 capacity candidate when v1.5 is not the accepted candidate", () => {
  const report = validReport();
  const candidateId = "family-balanced-external-feed-capacity-ceiling-v1.6";
  report.externalFeedCandidateModels[0].candidateId = candidateId;
  report.externalFeedCandidateModels[0].config.maxLicensedExternalSamplesPerLanguage = 256;
  report.heldOutCandidateResults[0].candidateId = candidateId;
  const result = verifyExternalV15TrainingReport(report);
  assert.equal(result.candidateId, candidateId);
  assert.equal(result.externalPerLanguageCeiling, 256);
});

test("rejects a report when every controlled candidate fails robust calibration", () => {
  const report = validReport();
  report.externalFeedCandidateModels[0].robustCalibration.robustEligible = false;
  assert.throws(() => verifyExternalV15TrainingReport(report), /no v1.5-v1.7 candidate passed/);
});
