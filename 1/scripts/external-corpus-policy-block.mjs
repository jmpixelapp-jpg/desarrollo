/**
 * Generic third-party corpus entrypoints remain blocked. Dedicated RUNTIME-30
 * statistical and private-neural training pipelines may use only the exact
 * 30-source owner allowlist after per-work provenance/license verification.
 * This guard closes generic acquisition, persistence, processing, training and
 * product-integration entrypoints; it does not disable the dedicated trainers.
 */
const message = [
  "EXTERNAL CORPUS OPERATION BLOCKED: generic and legacy corpus operations are not authorized.",
  "Reference consultation only applies to all non-allowlisted external resources.",
  "Only the exact 30-source CC0/public-domain allowlist may enter the dedicated statistical trainer and private project-owned neural trainer.",
  "The 2026-12-06 neural authorization permits private project-owned checkpoints from those same 30 sources; it does not permit third-party models, weights, code, APIs, generic adapters, raw-text persistence, or product/library incorporation.",
  "Tatoeba, Common Voice, Universal Dependencies, LitBank and StorySparkQA adapters remain disabled.",
  "See PROJECT_PERMISSIONS.md (OWNER-CC0-PD-TRAINING-2026-12-05)."
].join("\n");
process.stderr.write(message + "\n");
process.exitCode = 9;
