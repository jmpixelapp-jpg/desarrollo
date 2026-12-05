/**
 * All external corpora remain prohibited under the owner reference-only policy.
 * Lawful reference consultation does not authorize acquisition or processing.
 */
export const EXTERNAL_CORPUS_POLICY_ID = "OWNER-COPYRIGHT-REFERENCE-ONLY-2026-12-03";
export const LEGACY_REFERENCE_ONLY_POLICY_ID = EXTERNAL_CORPUS_POLICY_ID;

export function assertExternalCorpusOperationDisabled(operation = "external corpus operation") {
  const error = new Error(
    "BLOCKED: " + operation + " is disabled under the reference-only external-resource policy " + EXTERNAL_CORPUS_POLICY_ID +
    ". External resources may be consulted lawfully as references only; do not download, import, copy, store, process, evaluate, train on, or derive artifacts from external corpora."
  );
  error.code = "EXTERNAL_CORPUS_OPERATION_DISABLED";
  throw error;
}

/** No external source can be authorized for acquisition, processing, testing, evaluation or training. */
export function assertLicensedTrainingSource(source) {
  const sourceId = source && typeof source === "object" && typeof source.sourceId === "string"
    ? source.sourceId : "unspecified";
  const error = new Error(
    "BLOCKED: external source " + sourceId + " is not eligible under the reference-only external-resource policy " + EXTERNAL_CORPUS_POLICY_ID +
    ". CC0/public-domain status does not grant project permission to acquire or process external corpora."
  );
  error.code = "EXTERNAL_CORPUS_OPERATION_DISABLED";
  throw error;
}
