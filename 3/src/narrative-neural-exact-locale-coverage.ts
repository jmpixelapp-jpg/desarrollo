export interface NarrativeNeuralExactLocaleCoverage {
  readonly exactLanguageVariantPairs: number;
  readonly targetLanguageVariantPairs: number;
  readonly pairCoveragePercent: number;
  readonly missingLanguageVariantPairs: readonly string[];
}

/**
 * Counts only exact (base language, variant tag) pairs from the authoritative
 * target registry. A variant string observed under the wrong language must
 * never satisfy another locale's coverage.
 */
export function measureNarrativeNeuralExactLocaleCoverage(
  rows: readonly { readonly language: string; readonly variant: string }[],
  targets: Readonly<Record<string, readonly string[]>>
): NarrativeNeuralExactLocaleCoverage {
  if (!Array.isArray(rows) || !targets || typeof targets !== "object") {
    throw new TypeError("Se requieren ejemplos y catálogo de variantes válidos.");
  }
  const targetPairs = Object.entries(targets).flatMap(([language, variants]) => {
    if (!Array.isArray(variants) || variants.some(tag => typeof tag !== "string" || !tag)) {
      throw new TypeError("El catálogo contiene variantes inválidas para " + language + ".");
    }
    return variants.map(variant => language + "/" + variant);
  });
  if (new Set(targetPairs).size !== targetPairs.length) {
    throw new TypeError("El catálogo contiene parejas idioma-variante duplicadas.");
  }
  const targetSet = new Set(targetPairs);
  const observedPairs = new Set<string>();
  for (const row of rows) {
    if (!row || typeof row.language !== "string" || !row.language ||
        typeof row.variant !== "string" || !row.variant) {
      throw new TypeError("Cada ejemplo requiere idioma y variante exactos.");
    }
    const pair = row.language + "/" + row.variant;
    if (targetSet.has(pair)) observedPairs.add(pair);
  }
  const missingLanguageVariantPairs = targetPairs.filter(pair => !observedPairs.has(pair)).sort();
  return Object.freeze({
    exactLanguageVariantPairs: observedPairs.size,
    targetLanguageVariantPairs: targetPairs.length,
    pairCoveragePercent: targetPairs.length === 0 ? 0 : observedPairs.size / targetPairs.length * 100,
    missingLanguageVariantPairs: Object.freeze(missingLanguageVariantPairs)
  });
}
