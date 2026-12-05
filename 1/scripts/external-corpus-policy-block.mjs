/**
 * Generic third-party corpus entrypoints are blocked under the reference-only
 * external-resource policy. Reference consultation does not authorize corpus
 * acquisition, persistence, processing, evaluation or training.
 */
const message = [
  "EXTERNAL CORPUS OPERATION BLOCKED: the current policy permits lawful reference consultation only.",
  "Do not download, import, copy, store or process external corpora; do not use external content in fixtures, datasets, evaluation, validation, training, adaptation or product integration.",
  "Use project-authored original/synthetic test material and independently developed components.",
  "See PROJECT_PERMISSIONS.md (OWNER-COPYRIGHT-REFERENCE-ONLY-2026-12-03)."
].join("\n");
process.stderr.write(message + "\n");
process.exitCode = 9;
