#!/usr/bin/env node
/** Verify one allowlisted Gutenberg work in memory; print hashes/metadata only, never source text. */
import { verifyAndAcquireGutenbergWork } from "./acquire-train-approved-literature-runtime30.mjs";

async function main() {
  const sourceId = process.argv[2];
  if (!sourceId || process.argv.length !== 3) {
    throw new Error("Usage: node scripts/verify-one-approved-gutenberg-source.mjs <exact-source-id>");
  }
  const report = await verifyAndAcquireGutenbergWork(sourceId);
  process.stdout.write(JSON.stringify({
    reportId: "RUNTIME30-GUTENBERG-SINGLE-WORK-VERIFY",
    ...report,
    trainingExecuted: false,
    modelCheckpointCreated: false,
    reportContainsSourceText: false
  }, null, 2) + "\n");
}

main().catch(error => {
  process.stderr.write((error instanceof Error ? error.message : "Gutenberg source verification failed.") + "\n");
  process.exitCode = 1;
});
