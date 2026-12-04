import { evaluateLitBankSample } from "./evaluate-litbank-sample.mjs";

/**
 * Legacy public-domain corpus audit entry point. It now delegates to the
 * pinned, license-attributed LitBank sample evaluator; it does not claim
 * multilingual coverage or COMPRENSIÓN-30 prediction accuracy.
 */
export async function auditPublicDomainHumanCorpus() {
  return await evaluateLitBankSample();
}

if (process.argv[1] && import.meta.url === new URL(process.argv[1], "file://").href) {
  try {
    process.stdout.write(JSON.stringify(await auditPublicDomainHumanCorpus(), null, 2) + "\n");
  } catch (error) {
    process.stderr.write(String(error?.message ?? error) + "\n");
    process.exitCode = 1;
  }
}
