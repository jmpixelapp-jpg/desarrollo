import { readFile } from "node:fs/promises";
import { resolve } from "node:path";
import { fileURLToPath } from "node:url";

export const EXTERNAL_V15_CANDIDATE_ID =
  "family-balanced-external-feed-external-ceiling-v1.5";

function requireCondition(condition, message) {
  if (!condition) throw new Error(`v1.5 external training gate: ${message}`);
}

function hasFiniteMetric(metric) {
  return metric && Number.isFinite(metric.samples) && metric.samples > 0 &&
    Number.isFinite(metric.crossEntropy) &&
    Number.isFinite(metric.perplexity) && metric.perplexity >= 1 &&
    Number.isFinite(metric.nextCharacterAccuracy);
}

/**
 * Enforce the v1.5 calibration robustness gate and independent held-out evidence.
 * The held-out split is evaluated after candidate selection and is never used here
 * to choose or tune a candidate.
 */
export function verifyExternalV15TrainingReport(report) {
  const candidates = (report?.externalFeedCandidateModels ?? [])
    .filter(candidate => candidate?.candidateId === EXTERNAL_V15_CANDIDATE_ID);
  requireCondition(candidates.length === 1, "expected exactly one v1.5 candidate");
  const candidate = candidates[0];

  requireCondition(candidate.config?.maxLicensedExternalSamplesPerLanguage === 64,
    "external per-language ceiling must be 64");
  requireCondition(Number.isInteger(report.externalUniqueTextDocuments) &&
    report.externalUniqueTextDocuments > 0,
    "rights-reviewed Wikisource documents must be admitted to the training corpus");
  requireCondition(Number.isFinite(candidate.trainingSamplesBySource?.["wikimedia-wikisource"]) &&
    candidate.trainingSamplesBySource["wikimedia-wikisource"] > 0,
    "the v1.5 model must consume actual Wikisource training samples");
  requireCondition(Number.isFinite(candidate.trainingSamplesBySource?.["tatoeba-cc0"]) &&
    candidate.trainingSamplesBySource["tatoeba-cc0"] > 0,
    "the v1.5 model must consume actual Tatoeba CC0 training samples");
  requireCondition(Number.isFinite(candidate.trainingSamplesBySource?.["ai4bharat-indiccorp-v2-5k"]) &&
    candidate.trainingSamplesBySource["ai4bharat-indiccorp-v2-5k"] > 0,
    "the v1.5 model must consume actual IndicCorp training samples");
  requireCondition(candidate.robustCalibration?.variantsCompared === 97,
    "robust calibration must compare all 97 variants");
  requireCondition(candidate.robustCalibration?.robustEligible === true,
    "candidate did not pass the robust-calibration thresholds");
  requireCondition(Number.isInteger(candidate.robustCalibration.variantRegressionCountVsBaseline) &&
    candidate.robustCalibration.variantRegressionCountVsBaseline >= 0 &&
    candidate.robustCalibration.variantRegressionCountVsBaseline <= 19,
    "variant regression count must be an integer within the 20% ceiling");
  requireCondition(Number.isFinite(candidate.robustCalibration.maxVariantRegressionVsBaseline) &&
    candidate.robustCalibration.maxVariantRegressionVsBaseline <= 0.25,
    "maximum single-variant regression exceeds 0.25");
  requireCondition(Number.isFinite(candidate.robustCalibration.worstDecileCrossEntropy) &&
    Number.isFinite(candidate.robustCalibration.baselineWorstDecileCrossEntropy) &&
    candidate.robustCalibration.worstDecileCrossEntropy <=
      candidate.robustCalibration.baselineWorstDecileCrossEntropy + 0.1,
    "worst-decile cross-entropy regressed by more than 0.1");
  requireCondition(Number.isFinite(candidate.robustCalibration.macroNextCharacterAccuracyDelta) &&
    candidate.robustCalibration.macroNextCharacterAccuracyDelta >= -0.01,
    "macro next-character accuracy regressed by more than 0.01");
  requireCondition(Object.keys(candidate.calibrationMacroByVariant ?? {}).length === 97,
    "candidate calibration metrics must contain exactly 97 variants");

  const heldOut = (report.heldOutCandidateResults ?? [])
    .filter(result => result?.candidateId === EXTERNAL_V15_CANDIDATE_ID);
  requireCondition(heldOut.length === 1, "expected exactly one independent held-out result for v1.5");
  requireCondition(hasFiniteMetric(heldOut[0].overall),
    "held-out overall metrics are missing or invalid");
  const heldOutVariants = heldOut[0].byVariant ?? {};
  requireCondition(Object.keys(heldOutVariants).length === 97,
    "held-out evaluation must cover all 97 variants");
  requireCondition(Object.values(heldOutVariants).every(hasFiniteMetric),
    "one or more held-out variant metrics are missing or invalid");

  return {
    candidateId: candidate.candidateId,
    variantsCompared: candidate.robustCalibration.variantsCompared,
    variantRegressionCount: candidate.robustCalibration.variantRegressionCountVsBaseline,
    heldOutSamples: heldOut[0].overall.samples,
    heldOutVariants: Object.keys(heldOutVariants).length
  };
}

async function main() {
  const reportPath = process.argv[2];
  requireCondition(typeof reportPath === "string" && reportPath.length > 0,
    "pass the aggregate training report path");
  const report = JSON.parse(await readFile(reportPath, "utf8"));
  console.log(JSON.stringify(verifyExternalV15TrainingReport(report)));
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  await main();
}
