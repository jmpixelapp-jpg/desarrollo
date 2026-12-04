/**
 * Legacy generic corpus commands remain blocked because they do not validate
 * per-dataset licenses, source-work rights, allowed operations or provenance.
 * This is not a project-wide ban: use a license-aware importer/evaluator whose
 * manifest explicitly authorizes the intended operation.
 */
const message = [
  "LEGACY PIPELINE BLOCKED: no license-aware source manifest was supplied.",
  "The owner authorizes lawful external datasets for training and evaluation when the source license/public-domain status permits the exact operation.",
  "Do not bypass this guard. Use a dataset-specific importer with attribution, per-file provenance, hashes, language/task scope and separate training/evaluation permissions.",
  "Current validated evaluation entry point: npm run eval:litbank (Area 3).",
  "See PROJECT_PERMISSIONS.md (OWNER-LICENSED-EXTERNAL-DATA-2026-12-04)."
].join("\n");
process.stderr.write(message + "\n");
process.exitCode = 9;
