export const EXTERNAL_CORPUS_POLICY_ID = "OWNER-COPYRIGHT-REFERENCE-ONLY-2026-12-03";

/**
 * Legacy hard-stop for generic external-corpus adapters that have not been
 * migrated to a source-specific, license-reviewed DATA-159 intake.
 *
 * This guard intentionally does not govern DATA-185's closed, per-source
 * allowlist in Folder 2. Do not remove the legacy stop to make old adapters run.
 */
export function assertExternalCorpusOperationDisabled(operation = "legacy external corpus operation") {
  const error = new Error(
    "LEGACY ENTRYPOINT BLOCKED: " + operation + " has not been migrated to a source-specific, " +
    "license-reviewed DATA-159 adapter. Generic Tatoeba/Common Voice/training imports remain disabled. " +
    "Use only a dedicated allowlisted workflow whose rights, purpose, language, provenance and storage " +
    "are independently audited. DATA-185 is the current Folder 2 development adapter; it does not " +
    "authorize this legacy entrypoint. See PROJECT_PERMISSIONS.md and DATA-159."
  );
  error.code = "EXTERNAL_CORPUS_OPERATION_DISABLED";
  throw error;
}
