/**
 * Resolves the calibration reference candidate for the active training input pool.
 * The selected reference must exist in the candidate list built for that pool.
 */
export function resolveNeuralCharacterBaselineCandidateId(hasApprovedExternalTraining) {
  if (typeof hasApprovedExternalTraining !== "boolean") {
    throw new TypeError("hasApprovedExternalTraining debe ser booleano.");
  }
  return hasApprovedExternalTraining
    ? "expanded-external-feed-v0.5"
    : "expanded-sample-budget-v0.3";
}
