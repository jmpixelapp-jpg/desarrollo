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


/**
 * Confirm a paired neural candidate used the identical sample count and
 * provenance/locale allocation. Architecture comparisons must not silently
 * become data-mixture comparisons.
 */
export function hasSameNeuralTrainingSampleDistribution(left, right) {
  if (!left || !right || !Number.isSafeInteger(left.samples) || left.samples < 1 ||
      left.samples !== right.samples) return false;
  const canonicalMap = value => {
    if (!value || typeof value !== "object" || Array.isArray(value)) return null;
    return JSON.stringify(Object.fromEntries(
      Object.entries(value).sort(([a], [b]) => a.localeCompare(b))
    ));
  };
  return ["samplesBySource", "samplesByLocale", "samplesByLocaleAndSource"]
    .every(key => {
      const leftMap = canonicalMap(left[key]);
      const rightMap = canonicalMap(right[key]);
      return leftMap !== null && rightMap !== null && leftMap === rightMap;
    });
}
