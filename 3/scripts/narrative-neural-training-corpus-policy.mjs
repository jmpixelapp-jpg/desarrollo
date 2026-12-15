/**
 * Enforces the current COMPRENSIÓN-30 policy for the DATA-77 training job.
 * External corpora are not admitted into this training/evaluation pipeline.
 */
export function createProjectOriginalOnlyAdmission(externalPackagePath) {
  if (externalPackagePath !== undefined && externalPackagePath !== null &&
      String(externalPackagePath).trim().length > 0) {
    throw new Error(
      "La política vigente de COMPRENSIÓN-30 prohíbe cargar corpus externos en este pipeline; solo se admite DATA-77 original."
    );
  }
  return Object.freeze({
    examples: Object.freeze([]),
    report: null
  });
}

