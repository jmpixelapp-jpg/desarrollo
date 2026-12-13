import { readFile } from "node:fs/promises";
import { resolve } from "node:path";
import { fileURLToPath } from "node:url";

export const EXTERNAL_V15_CANDIDATE_ID =
  "family-balanced-external-feed-external-ceiling-v1.5";
export const EXTERNAL_ROBUST_CANDIDATE_IDS = [
  EXTERNAL_V15_CANDIDATE_ID,
  "family-balanced-external-feed-capacity-ceiling-v1.6",
  "family-balanced-external-feed-capacity-ceiling-v1.7"
];

function requireCondition(condition, message) {
  if (!condition) throw new Error(`DATA-30 external training gate: ${message}`);
}

function hasFiniteMetric(metric) {
  return metric && Number.isFinite(metric.samples) && metric.samples > 0 &&
    Number.isFinite(metric.crossEntropy) &&
    Number.isFinite(metric.perplexity) && metric.perplexity >= 1 &&
    Number.isFinite(metric.nextCharacterAccuracy);
}

/**
 * Accept only a measured, robust candidate from the controlled v1.5-v1.7
 * experiment family. Calibration selects; held-out only independently verifies.
 */
export function verifyExternalV15TrainingReport(report) {
  const candidates = (report?.externalFeedCandidateModels ?? [])
    .filter(candidate => EXTERNAL_ROBUST_CANDIDATE_IDS.includes(candidate?.candidateId));
  requireCondition(candidates.length === EXTERNAL_ROBUST_CANDIDATE_IDS.length,
    "all v1.5-v1.7 controlled candidates must be present exactly once");
  requireCondition(new Set(candidates.map(candidate => candidate.candidateId)).size === candidates.length,
    "duplicate candidate IDs are not allowed");

  const eligible = candidates.filter(candidate => candidate.robustCalibration?.robustEligible === true);
  requireCondition(eligible.length > 0,
    "no v1.5-v1.7 candidate passed robust calibration");
  const candidate = eligible.sort((a, b) =>
    (a.calibrationMacroByVariant?.meanCrossEntropy ?? Infinity) -
    (b.calibrationMacroByVariant?.meanCrossEntropy ?? Infinity)
  )[0];

  requireCondition([64, 128, 256].includes(candidate.config?.maxLicensedExternalSamplesPerLanguage),
    "selected candidate must use a declared external per-language ceiling");
  requireCondition(Number.isInteger(report.externalUniqueTextDocuments) &&
    report.externalUniqueTextDocuments > 0,
    "rights-reviewed Wikisource documents must be admitted to the training corpus");
  for (const [sourceId, label] of [
    ["wikimedia-wikisource", "Wikisource"],
    ["tatoeba-cc0", "Tatoeba CC0"],
    ["ai4bharat-indiccorp-v2-5k", "IndicCorp"]
  ]) {
    requireCondition(Number.isFinite(candidate.trainingSamplesBySource?.[sourceId]) &&
      candidate.trainingSamplesBySource[sourceId] > 0,
      `the selected model must consume actual ${label} training samples`);
  }
  requireCondition(candidate.robustCalibration?.variantsCompared === 97,
    "robust calibration must compare all 97 variants");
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
  requireCondition(Object.keys(candidate.calibrationByVariant ?? {}).length === 97,
    "candidate calibration metrics must contain exactly 97 variants");

  const heldOut = (report.heldOutCandidateResults ?? [])
    .filter(result => result?.candidateId === candidate.candidateId);
  requireCondition(heldOut.length === 1, "expected exactly one independent held-out result for selected candidate");
  requireCondition(hasFiniteMetric(heldOut[0].overall),
    "held-out overall metrics are missing or invalid");
  const heldOutVariants = heldOut[0].byVariant ?? {};
  requireCondition(Object.keys(heldOutVariants).length === 97,
    "held-out evaluation must cover all 97 variants");
  requireCondition(Object.values(heldOutVariants).every(hasFiniteMetric),
    "one or more held-out variant metrics are missing or invalid");

  return {
    candidateId: candidate.candidateId,
    externalPerLanguageCeiling: candidate.config.maxLicensedExternalSamplesPerLanguage,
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
