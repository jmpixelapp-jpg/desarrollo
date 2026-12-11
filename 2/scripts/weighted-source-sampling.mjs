/**
 * Deterministic source-weighted round-robin sampling.
 *
 * Weights change only the relative number of examples selected from sources
 * within an already-fixed locale/language budget. They never clone examples,
 * alter locale quotas, or increase the global optimizer budget.
 */
export function normalizeSourceSampleWeights(value = {}) {
  if (value === undefined || value === null) return Object.freeze({});
  if (typeof value !== "object" || Array.isArray(value)) {
    throw new TypeError("sourceSampleWeights must be a plain source-to-weight object.");
  }
  const normalized = {};
  for (const [sourceId, weight] of Object.entries(value).sort(([a], [b]) => a.localeCompare(b))) {
    if (!sourceId.trim() || !Number.isSafeInteger(weight) || weight < 1 || weight > 8) {
      throw new RangeError("sourceSampleWeights values must be integers from 1 to 8 for non-empty source IDs.");
    }
    normalized[sourceId] = weight;
  }
  return Object.freeze(normalized);
}

export function interleaveWeightedSourceBuckets(sourceBuckets, sourceSampleWeights = {}) {
  if (!(sourceBuckets instanceof Map)) {
    throw new TypeError("sourceBuckets must be a Map of source IDs to sample arrays.");
  }
  const weights = normalizeSourceSampleWeights(sourceSampleWeights);
  const sourceIds = [...sourceBuckets.keys()].sort();
  for (const sourceId of sourceIds) {
    if (typeof sourceId !== "string" || !sourceId.trim() || !Array.isArray(sourceBuckets.get(sourceId))) {
      throw new TypeError("Each source bucket must have a non-empty string ID and an array of samples.");
    }
  }
  const cursors = new Map(sourceIds.map(sourceId => [sourceId, 0]));
  const output = [];
  while (true) {
    let added = false;
    for (const sourceId of sourceIds) {
      const bucket = sourceBuckets.get(sourceId);
      const weight = weights[sourceId] ?? 1;
      for (let take = 0; take < weight; take += 1) {
        const cursor = cursors.get(sourceId);
        if (cursor >= bucket.length) break;
        output.push(bucket[cursor]);
        cursors.set(sourceId, cursor + 1);
        added = true;
      }
    }
    if (!added) break;
  }
  return output;
}
