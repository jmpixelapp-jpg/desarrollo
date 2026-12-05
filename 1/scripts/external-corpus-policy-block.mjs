/**
 * Generic third-party corpus entrypoints remain blocked.
 * The only external-text use granted to RUNTIME-30 is transient functional testing
 * and runtime validation through the dedicated, exact 30-source allowlist.
 * This guard closes generic acquisition, persistence, processing, training and
 * product-integration entrypoints.
 */
const message = [
  "EXTERNAL CORPUS OPERATION BLOCKED: generic and legacy corpus operations are not authorized.",
  "Reference consultation only applies to all non-allowlisted external resources.",
  "Only the exact 30-source CC0/public-domain allowlist may be acquired temporarily for RUNTIME-30 functional tests and runtime validation.",
  "Do not train models/profiles, create derived datasets, store source text, or incorporate external content into the product/library.",
  "Tatoeba, Common Voice, Universal Dependencies, LitBank and StorySparkQA adapters remain disabled.",
  "See PROJECT_PERMISSIONS.md (OWNER-CC0-PD-TEST-VALIDATION-2026-12-05)."
].join("\n");
process.stderr.write(message + "\n");
process.exitCode = 9;
