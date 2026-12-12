/**
 * Decide whether the paired neural-capacity experiment has any external
 * training source to compare. Keep every authorized source family in scope.
 */
export function shouldRunNeuralCapacityCandidate({
  tatoebaDocuments = [],
  externalDocuments = [],
  motDocuments = [],
  indicDocuments = []
} = {}) {
  const groups = { tatoebaDocuments, externalDocuments, motDocuments, indicDocuments };
  for (const [name, documents] of Object.entries(groups)) {
    if (!Array.isArray(documents)) {
      throw new TypeError(name + " must be an array.");
    }
  }
  return Object.values(groups).some(documents => documents.length > 0);
}
