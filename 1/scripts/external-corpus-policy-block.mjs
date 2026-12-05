/**
 * Generic third-party corpus entrypoints remain blocked; only the dedicated exact-allowlist RUNTIME-30 trainer is exempt.
 * The only external-text use granted to RUNTIME-30 is transient functional testing
 * and runtime validation through the dedicated, exact 30-source allowlist.
 * This guard closes generic acquisition, persistence, processing, training and
 * product-integration entrypoints.
 */
const message = [
  "EXTERNAL CORPUS OPERATION BLOCKED: generic and legacy corpus operations are not authorized.",
  "Reference consultation only applies to all non-allowlisted external resources.",
  "Only the exact 30-source CC0/public-domain allowlist may enter the dedicated statistical-profile trainer and runtime verification.",
  "Do not use generic training adapters, create neural models or derived datasets from other sources, store source text, or incorporate external content into the product/library.",
  "Tatoeba, Common Voice, Universal Dependencies, LitBank and StorySparkQA adapters remain disabled.",
  "See PROJECT_PERMISSIONS.md (OWNER-CC0-PD-TRAINING-2026-12-05)."
].join("\n");
process.stderr.write(message + "\n");
process.exitCode = 9;
