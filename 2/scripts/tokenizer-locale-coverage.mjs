/**
 * Count exact language/variant pairs in the documents actually selected for BPE.
 * This deliberately distinguishes evaluation coverage from tokenizer train coverage.
 */
export function summarizeTokenizerLocaleCoverage(documents, targetVariantTagsByLanguage) {
  if (!Array.isArray(documents)) throw new TypeError("Se requiere una lista de documentos del tokenizador.");
  if (!targetVariantTagsByLanguage || typeof targetVariantTagsByLanguage !== "object" ||
      Array.isArray(targetVariantTagsByLanguage)) {
    throw new TypeError("Se requiere el mapa de idiomas y variantes objetivo.");
  }

  const counts = Object.create(null);
  for (const document of documents) {
    if (!document || typeof document.language !== "string" ||
        typeof document.variant !== "string" || !document.language || !document.variant) {
      throw new TypeError("Cada documento del tokenizador debe declarar idioma y variante exactos.");
    }
    const key = document.language + "|" + document.variant;
    counts[key] = (counts[key] ?? 0) + 1;
  }

  const missing = [];
  for (const [language, variants] of Object.entries(targetVariantTagsByLanguage)) {
    if (!Array.isArray(variants) || variants.length === 0 ||
        variants.some(variant => typeof variant !== "string" || !variant)) {
      throw new TypeError("Cada idioma objetivo debe declarar una lista no vacía de variantes.");
    }
    for (const variant of variants) {
      if (!(counts[language + "|" + variant] > 0)) missing.push(language + "|" + variant);
    }
  }
  missing.sort((a, b) => a.localeCompare(b));
  return {
    documentsByVariant: Object.fromEntries(Object.entries(counts).sort(([a], [b]) => a.localeCompare(b))),
    localePairs: Object.keys(counts).length,
    missingTargetLocales: missing
  };
}
