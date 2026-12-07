import { buildLitBankExternalExamples } from "./build-comprension30-external-examples.mjs";

/**
 * Validates the Area 2 pinned LitBank sample and its mapping to COMPRENSIÓN-30
 * training contracts. This is source/import validation, not external model accuracy.
 */
export async function evaluateLitBankSample() {
  const built = await buildLitBankExternalExamples();
  return Object.freeze({
    dataset: "LitBank",
    revision: built.report.release,
    language: "en",
    textLicense: built.report.sourceLicense,
    annotationLicense: built.report.annotationLicense,
    sourceCounts: built.report.sourceCounts,
    trainingExamples: built.examples.length,
    taskCounts: built.report.taskCounts,
    privacyScreen: built.report.privacyScreen,
    split: built.report.split,
    sourceAnnotationAlignment: "all BRAT spans verified against pinned text",
    modelAccuracyEvaluated: false,
    limitations: built.report.limitations
  });
}

if (process.argv[1] && import.meta.url === new URL(process.argv[1], "file://").href) {
  try {
    process.stdout.write(JSON.stringify(await evaluateLitBankSample(), null, 2) + "\n");
  } catch (error) {
    process.stderr.write(String(error?.message ?? error) + "\n");
    process.exitCode = 9;
  }
}
