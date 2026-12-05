/**
 * Legacy policy guard for source adapters that have not completed their
 * source-specific rights, privacy, terms and manifest review.
 *
 * The owner authorizes lawful human-text/corpus acquisition for DATA-30 tests
 * and COMPRENSIÓN-30 validation. This guard is not a repository-wide ban.
 */
export const EXTERNAL_CORPUS_POLICY_ID = "OWNER-AUTHORIZED-HUMAN-CORPUS-DATA30-2026-12-05";
export const LEGACY_REFERENCE_ONLY_POLICY_ID = "OWNER-COPYRIGHT-REFERENCE-ONLY-2026-12-03";

export function assertExternalCorpusOperationDisabled(operation = "external corpus operation") {
  const error = new Error(
    "SOURCE PIPELINE HELD: " + operation +
    " has not yet passed its source-specific rights, license, jurisdiction, access-terms, privacy and manifest checks. " +
    "This is not a blanket ban on external human texts or licensed corpora. Use an approved DATA-163 acquisition route " +
    "or complete the review and safeguards for this source. See PROJECT_PERMISSIONS.md (" + EXTERNAL_CORPUS_POLICY_ID + ")."
  );
  error.code = "EXTERNAL_CORPUS_SOURCE_REVIEW_REQUIRED";
  throw error;
}

/**
 * Training remains distinct: do not infer training rights from PD/CC0 metadata
 * alone or from permission to run DATA-30 tests.
 */
export function assertLicensedTrainingSource(source) {
  const sourceId = source && typeof source === "object" && typeof source.sourceId === "string"
    ? source.sourceId : "unspecified";
  const error = new Error(
    "SOURCE TRAINING REVIEW REQUIRED: " + sourceId +
    " must have an explicit source/license review for training, including jurisdiction, attribution, privacy and provider terms. " +
    "DATA-30 test permission does not automatically authorize model training."
  );
  error.code = "EXTERNAL_CORPUS_TRAINING_REVIEW_REQUIRED";
  throw error;
}
