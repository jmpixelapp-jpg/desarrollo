/**
 * Privacy-safe accounting of training material by provenance and exact locale.
 * Counts metadata and Unicode code points only; never emits source text or IDs.
 */
function assertDocument(item, index) {
  const validTag = typeof item?.variant === "string" &&
    (item.variant.toLowerCase() === item.language ||
     item.variant.toLowerCase().startsWith(item.language.toLowerCase() + "-") ||
     (item.language === "no" && /^(nb|nn)(?:-|$)/iu.test(item.variant)));
  if (!item || typeof item !== "object" || typeof item.text !== "string" ||
      item.text.length === 0 || typeof item.language !== "string" ||
      !/^[a-z]{2,3}$/u.test(item.language) || !validTag ||
      item.split !== "train" || typeof item.sourceId !== "string" || !item.sourceId.trim()) {
    throw new TypeError("Documento de entrenamiento inválido en posición " + index + ".");
  }
}
function summarize(items) {
  return {
    documents: items.length,
    unicodeCodePoints: items.reduce((sum, item) => sum + Array.from(item.text).length, 0),
    baseLanguages: [...new Set(items.map(item => item.language))].sort(),
    exactVariantTags: [...new Set(items.map(item => item.variant))].sort()
  };
}
export function summarizeTrainingSourceCoverage(documents) {
  if (!Array.isArray(documents) || documents.length === 0) {
    throw new TypeError("Se requiere al menos un documento de entrenamiento.");
  }
  documents.forEach(assertDocument);
  const bySource = new Map();
  const byLanguage = new Map();
  const byVariant = new Map();
  for (const item of documents) {
    for (const [map, key] of [[bySource,item.sourceId],[byLanguage,item.language],[byVariant,item.variant]]) {
      if (!map.has(key)) map.set(key, []);
      map.get(key).push(item);
    }
  }
  const convert = map => Object.fromEntries([...map].sort(([a],[b]) => a.localeCompare(b))
    .map(([key, items]) => [key, summarize(items)]));
  return {
    total: summarize(documents),
    sourceCount: bySource.size,
    bySource: convert(bySource),
    byBaseLanguage: convert(byLanguage),
    byExactVariant: convert(byVariant),
    privacy: { sourceTextIncluded: false, documentIdsIncluded: false, hashesIncluded: false }
  };
}
