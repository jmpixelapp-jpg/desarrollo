import { evaluateLitBankSample } from "./evaluate-litbank-sample.mjs";

/**
 * Legacy analysis entry point. The current safe baseline is the pinned
 * LitBank annotation-alignment evaluation; predictive model scoring remains
 * pending explicit adapters from LitBank labels to internal task contracts.
 */
export async function analyzePublicDomainHumanCorpus() {
  return await evaluateLitBankSample();
}

if (process.argv[1] && import.meta.url === new URL(process.argv[1], "file://").href) {
  try {
    process.stdout.write(JSON.stringify(await analyzePublicDomainHumanCorpus(), null, 2) + "\n");
  } catch (error) {
    process.stderr.write(String(error?.message ?? error) + "\n");
    process.exitCode = 1;
  }
}
