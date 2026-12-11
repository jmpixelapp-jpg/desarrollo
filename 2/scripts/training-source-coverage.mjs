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


/**
 * Reconciles selected training documents with the samples that actually
 * reached the optimizer, requiring every admitted source/base-language pair
 * in the selected batch to contribute at least one sample.
 */
export function summarizeTrainingSampleSourceCoverage(documents, training) {
  if (!Array.isArray(documents) || documents.length === 0) {
    throw new TypeError("Se requiere el lote de documentos subléxicos entrenados.");
  }
  documents.forEach(assertDocument);
  if (!training || typeof training !== "object" ||
      !Number.isSafeInteger(training.samples) || training.samples < 1 ||
      !training.samplesBySource || typeof training.samplesBySource !== "object" ||
      !training.samplesByLocaleAndSource || typeof training.samplesByLocaleAndSource !== "object") {
    throw new TypeError("El recibo de muestras del optimizador está incompleto.");
  }

  const expected = new Map();
  for (const item of documents) {
    if (item.sourceId.includes("|")) throw new TypeError("sourceId no puede contener el separador del recibo.");
    if (!expected.has(item.sourceId)) expected.set(item.sourceId, new Set());
    expected.get(item.sourceId).add(item.language);
  }

  const observed = new Map();
  const sampleTotals = new Map();
  let totalSamples = 0;
  for (const [key, count] of Object.entries(training.samplesByLocaleAndSource)) {
    const separator = key.lastIndexOf("|");
    const slash = key.indexOf("/");
    if (separator <= 0 || slash <= 0 || slash >= separator ||
        !Number.isSafeInteger(count) || count < 0) {
      throw new TypeError("Clave o recuento inválido en samplesByLocaleAndSource.");
    }
    const locale = key.slice(0, separator);
    const language = locale.slice(0, slash);
    const sourceId = key.slice(separator + 1);
    if (!/^[a-z]{2,3}$/u.test(language) || !sourceId) {
      throw new TypeError("Idioma o fuente inválidos en el recibo de muestras.");
    }
    if (count === 0) continue;
    if (!expected.get(sourceId)?.has(language)) {
      throw new Error("El recibo contiene muestras de una fuente/idioma no presente en el lote: " +
        sourceId + "/" + language + ".");
    }
    if (!observed.has(sourceId)) observed.set(sourceId, new Map());
    observed.get(sourceId).set(language, (observed.get(sourceId).get(language) ?? 0) + count);
    sampleTotals.set(sourceId, (sampleTotals.get(sourceId) ?? 0) + count);
    totalSamples += count;
  }

  if (totalSamples !== training.samples) {
    throw new Error("El total de muestras por fuente/locale no coincide con training.samples.");
  }
  const recordedSources = training.samplesBySource;
  for (const sourceId of new Set([...expected.keys(), ...Object.keys(recordedSources)])) {
    const actual = sampleTotals.get(sourceId) ?? 0;
    if (!Number.isSafeInteger(recordedSources[sourceId]) || recordedSources[sourceId] !== actual) {
      throw new Error("El total de muestras no concilia para la fuente " + sourceId + ".");
    }
  }

  const bySource = {};
  let sourceLanguagePairs = 0;
  for (const [sourceId, languages] of [...expected].sort(([a], [b]) => a.localeCompare(b))) {
    const byLanguage = observed.get(sourceId) ?? new Map();
    const inputLanguages = [...languages].sort();
    const sampledLanguages = [...byLanguage.keys()].sort();
    const missingLanguages = inputLanguages.filter(language => !byLanguage.has(language));
    if (missingLanguages.length) {
      throw new Error("La fuente " + sourceId + " no aportó muestras al optimizador para: " +
        missingLanguages.join(", ") + ".");
    }
    sourceLanguagePairs += inputLanguages.length;
    bySource[sourceId] = {
      inputLanguages,
      sampledLanguages,
      samples: sampleTotals.get(sourceId) ?? 0,
      samplesByLanguage: Object.fromEntries([...byLanguage].sort(([a], [b]) => a.localeCompare(b)))
    };
  }
  return {
    status: "all-selected-source-language-pairs-reached-optimizer",
    sourceCount: expected.size,
    sourceLanguagePairs,
    samples: totalSamples,
    bySource
  };
}
