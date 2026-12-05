export const EXTERNAL_CORPUS_POLICY_ID = "OWNER-COPYRIGHT-REFERENCE-ONLY-2026-12-03";

/**
 * External resources are reference-only. No external corpus operation is
 * authorized, including sources that previously had a license-aware adapter.
 */
export function assertExternalCorpusOperationDisabled(operation = "external corpus operation") {
  const error = new Error(
    "BLOCKED: " + operation + " is not authorized under the reference-only external-resource policy. " +
    "External sources may be consulted as technical references for independent original development, " +
    "but may not be downloaded, imported, copied, stored, processed as corpora, used in fixtures, " +
    "datasets, evaluation, validation, training, fine-tuning, adaptation or product integration. " +
    "See PROJECT_PERMISSIONS.md (" + EXTERNAL_CORPUS_POLICY_ID + ")."
  );
  error.code = "EXTERNAL_CORPUS_OPERATION_DISABLED";
  throw error;
}
