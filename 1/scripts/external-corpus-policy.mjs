export const EXTERNAL_CORPUS_POLICY_ID = "OWNER-COPYRIGHT-REFERENCE-ONLY-2026-12-04";

export function assertExternalCorpusOperationDisabled(operation = "external corpus operation") {
  const error = new Error(
    "BLOCKED BY PROJECT POLICY: " + operation + " is disabled. " +
    "External material may be consulted lawfully as reference for independent original development only. " +
    "See PROJECT_PERMISSIONS.md (" + EXTERNAL_CORPUS_POLICY_ID + ")."
  );
  error.code = "EXTERNAL_CORPUS_OPERATION_DISABLED";
  throw error;
}
