/**
 * Legacy hard-stop for generic third-party corpus entrypoints that have not
 * been migrated to a source-specific, license-reviewed DATA-159 workflow.
 *
 * EXTERNAL_CORPUS_POLICY_ID remains the historical identifier used by the
 * generic legacy registry and quarantine records. It is not a project-wide
 * prohibition on the separate, closed DATA-185 allowlist in Folder 2.
 */
export const EXTERNAL_CORPUS_POLICY_ID = "OWNER-COPYRIGHT-REFERENCE-ONLY-2026-12-03";

export function assertExternalCorpusOperationDisabled(operation = "legacy external corpus operation") {
  const error = new Error(
    "BLOCKED: " + operation + " has not been migrated to a source-specific, " +
    "license-reviewed DATA-159 workflow. This generic legacy entrypoint remains disabled " +
    "under historical policy " + EXTERNAL_CORPUS_POLICY_ID + ". DATA-185 authorizes only its " +
    "five individually reviewed PD/CC0 sources for internal component development; it does not " +
    "authorize this legacy entrypoint, training, runtime, product, gold or redistribution. " +
    "See PROJECT_PERMISSIONS.md, AGENTS.md and DATA-159."
  );
  error.code = "EXTERNAL_CORPUS_OPERATION_DISABLED";
  throw error;
}
