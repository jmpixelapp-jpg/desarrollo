/**
 * MOT is automatically attempted only when a rights-reviewed narrative
 * package is already supplied; IndicCorp-only smokes do not trigger its
 * heavyweight nine-archive scan. Explicit opt-in makes MOT failure fatal,
 * while automatic inclusion is fail-open for the other admitted source.
 */
/**
 * Convert private MOT acquisition exceptions into aggregate, non-sensitive
 * diagnostics. Never copy raw errors, URLs, paths or source records to reports.
 */
export function classifyMotTrainingFailure(error) {
  const name = typeof error?.name === "string" ? error.name : "";
  const code = typeof error?.code === "string" ? error.code : "";
  const message = typeof error?.message === "string" ? error.message : String(error ?? "");
  const signal = (name + " " + code + " " + message).toLowerCase();

  if (/aborterror|timeouterror|timed?\s*out|timeout|etimedout/u.test(signal)) return "download-timeout";
  if (/http\s+[45]\d\d|mdc api http/u.test(signal)) return "release-api-unavailable";
  if (/fetch failed|econnreset|econnrefused|enotfound|eai_again|network|socket/u.test(signal)) return "network-download-failed";
  if (/sha-?256|digest|integrity|pin inmutable|hash.*no coincide|no coincide.*hash/u.test(signal)) return "archive-integrity-mismatch";
  if (/release|tag_name|fecha de publicaci[oó]n|metadatos p[uú]blicos/u.test(signal)) return "release-metadata-mismatch";
  if (/tar|archivo comprimido|miembro|traversal|symlink|descompres|archive/u.test(signal)) return "unsafe-archive-or-layout";
  if (/site_language|idioma de sitio|language mismatch|idioma.*no coincide/u.test(signal)) return "site-language-gate-failed";
  if (/https|source.url|url de origen|url.*inv[aá]lida|url.*faltante/u.test(signal)) return "source-url-gate-failed";
  if (/licen|attribution|atribuci[oó]n|cc by/u.test(signal)) return "license-attribution-gate-failed";
  if (/article|art[ií]culo|paragraph|p[aá]rrafo|utf-?8|json.*inv[aá]lido/u.test(signal)) return "article-content-gate-failed";
  if (/staging|workspace|directorio privado|ruta.*privad/u.test(signal)) return "private-staging-boundary-failed";
  if (/duplic|overlap|holdout|calibration|train.only|32 documentos|nueve idiomas|9 idiomas|muestras/u.test(signal)) return "train-only-dedup-or-volume-gate-failed";
  return "unclassified-source-error";
}

export function resolveMotTrainingPolicy({ requestedValue, externalCorpusPresent = false } = {}) {
  if (requestedValue !== undefined && requestedValue !== null &&
      requestedValue !== "" && requestedValue !== "true" && requestedValue !== "false") {
    throw new TypeError("DATA30_INCLUDE_MOT_TRAINING debe ser true o false.");
  }
  if (requestedValue === "false") {
    return { enabled: false, required: false, reason: "disabled-by-operator" };
  }
  if (requestedValue === "true") {
    return { enabled: true, required: true, reason: "explicit-opt-in" };
  }
  if (externalCorpusPresent) {
    return { enabled: true, required: false, reason: "automatic-external-training" };
  }
  return { enabled: false, required: false, reason: "no-external-corpus" };
}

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
 * Reconciles the exact source/locale documents selected for training with
 * optimizer counters. Every selected source/base-language/variant pair must
 * contribute at least one sample; all aggregate counters must reconcile.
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

  const expectedLocales = new Map();
  const expectedLanguages = new Map();
  for (const item of documents) {
    if (item.sourceId.includes("|")) throw new TypeError("sourceId no puede contener el separador del recibo.");
    const locale = item.language + "/" + item.variant;
    if (!expectedLocales.has(item.sourceId)) expectedLocales.set(item.sourceId, new Set());
    if (!expectedLanguages.has(item.sourceId)) expectedLanguages.set(item.sourceId, new Set());
    expectedLocales.get(item.sourceId).add(locale);
    expectedLanguages.get(item.sourceId).add(item.language);
  }

  const observedLocales = new Map();
  const sampleTotals = new Map();
  let totalSamples = 0;
  for (const [key, count] of Object.entries(training.samplesByLocaleAndSource)) {
    const separator = key.lastIndexOf("|");
    const slash = key.indexOf("/");
    if (separator <= 0 || slash <= 0 || slash >= separator ||
        slash === separator - 1 || !Number.isSafeInteger(count) || count < 0) {
      throw new TypeError("Clave o recuento inválido en samplesByLocaleAndSource.");
    }
    const locale = key.slice(0, separator);
    const language = locale.slice(0, slash);
    const variant = locale.slice(slash + 1);
    const sourceId = key.slice(separator + 1);
    if (!/^[a-z]{2,3}$/u.test(language) || !variant || !sourceId) {
      throw new TypeError("Idioma, variante o fuente inválidos en el recibo de muestras.");
    }
    if (count === 0) continue;
    if (!expectedLocales.get(sourceId)?.has(locale)) {
      throw new Error("El recibo contiene muestras de una fuente/locale no presente en el lote: " +
        sourceId + "/" + locale + ".");
    }
    if (!observedLocales.has(sourceId)) observedLocales.set(sourceId, new Map());
    observedLocales.get(sourceId).set(locale,
      (observedLocales.get(sourceId).get(locale) ?? 0) + count);
    sampleTotals.set(sourceId, (sampleTotals.get(sourceId) ?? 0) + count);
    totalSamples += count;
  }

  if (totalSamples !== training.samples) {
    throw new Error("El total de muestras por fuente/locale no coincide con training.samples.");
  }
  const recordedSources = training.samplesBySource;
  for (const sourceId of new Set([...expectedLocales.keys(), ...Object.keys(recordedSources)])) {
    const actual = sampleTotals.get(sourceId) ?? 0;
    if (!Number.isSafeInteger(recordedSources[sourceId]) || recordedSources[sourceId] !== actual) {
      throw new Error("El total de muestras no concilia para la fuente " + sourceId + ".");
    }
  }

  const bySource = {};
  let sourceLanguagePairs = 0;
  let sourceLocalePairs = 0;
  for (const [sourceId, locales] of [...expectedLocales].sort(([a], [b]) => a.localeCompare(b))) {
    const byLocale = observedLocales.get(sourceId) ?? new Map();
    const inputLocales = [...locales].sort();
    const sampledLocales = [...byLocale.keys()].sort();
    const missingLocales = inputLocales.filter(locale => !byLocale.has(locale));
    if (missingLocales.length) {
      throw new Error("La fuente " + sourceId + " no aportó muestras al optimizador para las etiquetas: " +
        missingLocales.join(", ") + ".");
    }

    const inputLanguages = [...expectedLanguages.get(sourceId)].sort();
    const samplesByLanguage = {};
    for (const [locale, count] of byLocale) {
      const language = locale.slice(0, locale.indexOf("/"));
      samplesByLanguage[language] = (samplesByLanguage[language] ?? 0) + count;
    }
    const sampledLanguages = Object.keys(samplesByLanguage).sort();
    sourceLanguagePairs += inputLanguages.length;
    sourceLocalePairs += inputLocales.length;
    bySource[sourceId] = {
      inputLanguages,
      sampledLanguages,
      inputLocales,
      sampledLocales,
      samples: sampleTotals.get(sourceId) ?? 0,
      samplesByLanguage: Object.fromEntries(Object.entries(samplesByLanguage).sort(([a], [b]) => a.localeCompare(b))),
      samplesByLocale: Object.fromEntries([...byLocale].sort(([a], [b]) => a.localeCompare(b)))
    };
  }
  return {
    status: "all-selected-source-locale-pairs-reached-optimizer",
    sourceCount: expectedLocales.size,
    sourceLanguagePairs,
    sourceLocalePairs,
    samples: totalSamples,
    bySource
  };
}


/**
 * Publish a per-optimizer, per-base-language receipt for a single training source.
 * Counts are reconciled against the optimizer's locale/source ledger so that
 * prepared documents cannot be mistaken for samples actually consumed.
 */
export function summarizeRequiredSourceOptimizerConsumption(sourceId, modelReceipts, expectedLanguages = []) {
  if (typeof sourceId !== "string" || !sourceId.trim() || sourceId.includes("|") ||
      !modelReceipts || typeof modelReceipts !== "object" || Array.isArray(modelReceipts) ||
      !Array.isArray(expectedLanguages) ||
      expectedLanguages.some(language => typeof language !== "string" || !/^[a-z]{2,3}$/u.test(language)) ||
      new Set(expectedLanguages).size !== expectedLanguages.length) {
    throw new TypeError("La conciliación de consumo por fuente requiere una identidad, modelos e idiomas válidos.");
  }
  const languages = [...expectedLanguages].sort();
  // A source can be optional. Do not report "not consumed" as a failure when
  // its admission gates produced no training documents for this run.
  if (languages.length === 0) {
    return {
      sourceId,
      status: "not-requested-no-admitted-documents",
      expectedLanguages: [],
      modelCount: 0,
      models: {},
      byLanguage: {},
      consumedByEveryModel: null
    };
  }
  const modelNames = Object.keys(modelReceipts).sort();
  if (modelNames.length === 0 || modelNames.some(name => !name.trim())) {
    throw new TypeError("Se requiere al menos un recibo de optimizador con nombre.");
  }
  const byModel = {};
  const byLanguage = Object.fromEntries(languages.map(language => [language, {}]));
  for (const modelName of modelNames) {
    const receipt = modelReceipts[modelName];
    const samplesBySource = receipt?.samplesBySource;
    const samplesByLocaleAndSource = receipt?.samplesByLocaleAndSource;
    if (!receipt || !Number.isSafeInteger(receipt.samples) || receipt.samples < 0 ||
        !samplesBySource || typeof samplesBySource !== "object" || Array.isArray(samplesBySource) ||
        !samplesByLocaleAndSource || typeof samplesByLocaleAndSource !== "object" || Array.isArray(samplesByLocaleAndSource)) {
      throw new TypeError("El recibo de optimizador está incompleto para " + modelName + ".");
    }
    const sourceIds = Object.keys(samplesBySource);
    if (sourceIds.some(key => !key.trim() || key.includes("|")) ||
        Object.values(samplesBySource).some(count => !Number.isSafeInteger(count) || count < 0) ||
        Object.values(samplesBySource).reduce((sum, count) => sum + count, 0) !== receipt.samples) {
      throw new Error("Los contadores globales por fuente no concilian con training.samples en " + modelName + ".");
    }
    const observedByLanguage = Object.fromEntries(languages.map(language => [language, 0]));
    const ledgerTotalsBySource = {};
    let localeSampleTotal = 0;
    for (const [key, count] of Object.entries(samplesByLocaleAndSource)) {
      const separator = key.lastIndexOf("|");
      if (separator <= 0 || separator === key.length - 1 ||
          !Number.isSafeInteger(count) || count < 0) {
        throw new TypeError("El ledger de muestras por locale/fuente no es válido para " + modelName + ".");
      }
      const locale = key.slice(0, separator);
      const slash = locale.indexOf("/");
      if (slash <= 0 || slash === locale.length - 1 ||
          !/^[a-z]{2,3}$/u.test(locale.slice(0, slash))) {
        throw new TypeError("El locale del recibo de fuente no es válido para " + modelName + ".");
      }
      const language = locale.slice(0, slash);
      const variant = locale.slice(slash + 1);
      if (!/^[A-Za-z0-9]+(?:-[A-Za-z0-9]+)*$/u.test(variant)) {
        throw new TypeError("La variante del recibo de fuente no es válida para " + modelName + ".");
      }
      const ledgerSourceId = key.slice(separator + 1);
      ledgerTotalsBySource[ledgerSourceId] = (ledgerTotalsBySource[ledgerSourceId] ?? 0) + count;
      if (ledgerSourceId !== sourceId || count === 0) continue;
      if (!Object.hasOwn(observedByLanguage, language)) {
        throw new Error("El optimizador registró muestras MOT para un idioma no admitido en " + modelName + ".");
      }
      observedByLanguage[language] += count;
      localeSampleTotal += count;
    }
    const allSourceIds = new Set([...sourceIds, ...Object.keys(ledgerTotalsBySource)]);
    for (const ledgerSourceId of allSourceIds) {
      const reported = samplesBySource[ledgerSourceId] ?? 0;
      const observed = ledgerTotalsBySource[ledgerSourceId] ?? 0;
      if (reported !== observed) {
        throw new Error("Las muestras por locale no concilian con el total de fuente en " + modelName + ".");
      }
    }
    if (localeSampleTotal !== (samplesBySource[sourceId] ?? 0)) {
      throw new Error("Las muestras MOT por locale no concilian con el total de fuente en " + modelName + ".");
    }
    const missingLanguages = languages.filter(language => observedByLanguage[language] <= 0);
    byModel[modelName] = {
      samples: localeSampleTotal,
      samplesByLanguage: observedByLanguage,
      missingLanguages,
      allExpectedLanguagesReached: missingLanguages.length === 0 && localeSampleTotal > 0
    };
    for (const language of languages) byLanguage[language][modelName] = observedByLanguage[language];
  }
  const consumedByEveryModel = modelNames.every(name => byModel[name].allExpectedLanguagesReached);
  return {
    sourceId,
    status: consumedByEveryModel ? "consumed-by-every-reported-optimizer" : "not-consumed-by-every-reported-optimizer",
    expectedLanguages: languages,
    modelCount: modelNames.length,
    models: byModel,
    byLanguage,
    consumedByEveryModel
  };
}


/**
 * Compare the same selected autoregressive configuration with and without one
 * admitted train-only source, always using the identical held-out documents.
 * Positive deltas mean the source improved held-out metrics.
 */
export function summarizeHeldOutSourceAblation({
  sourceId,
  targetLanguages,
  excludedTrainingDocuments,
  withSourceTrainingDocuments,
  withoutSourceTrainingDocuments,
  selectedHyperparameters,
  withSource,
  withoutSource
}) {
  if (typeof sourceId !== "string" || !sourceId.trim() || sourceId.includes("|") ||
      !Array.isArray(targetLanguages) || targetLanguages.length === 0 ||
      targetLanguages.some(language => typeof language !== "string" || !/^[a-z]{2,3}$/u.test(language)) ||
      new Set(targetLanguages).size !== targetLanguages.length ||
      !Number.isSafeInteger(excludedTrainingDocuments) || excludedTrainingDocuments <= 0 ||
      !Number.isSafeInteger(withSourceTrainingDocuments) || withSourceTrainingDocuments <= 0 ||
      !Number.isSafeInteger(withoutSourceTrainingDocuments) || withoutSourceTrainingDocuments <= 0 ||
      !selectedHyperparameters || typeof selectedHyperparameters !== "object" ||
      !withSource || !withoutSource) {
    throw new TypeError("La ablación de fuente requiere documentos, idiomas y configuración válidos.");
  }
  const validateMetrics = (metrics, label) => {
    if (!metrics || !metrics.overall || !Number.isSafeInteger(metrics.overall.samples) ||
        metrics.overall.samples <= 0 ||
        !Number.isFinite(metrics.overall.crossEntropy) ||
        !Number.isFinite(metrics.overall.bitsPerByte) ||
        !metrics.byLanguage || typeof metrics.byLanguage !== "object" ||
        !metrics.byVariant || typeof metrics.byVariant !== "object") {
      throw new TypeError("Las métricas held-out están incompletas para " + label + ".");
    }
    for (const [key, value] of Object.entries(metrics.byLanguage)) {
      if (!Number.isSafeInteger(value?.samples) || value.samples <= 0 ||
          !Number.isFinite(value.crossEntropy)) {
        throw new TypeError("Métrica held-out por idioma inválida para " + label + ": " + key + ".");
      }
    }
    for (const [key, value] of Object.entries(metrics.byVariant)) {
      if (!Number.isSafeInteger(value?.samples) || value.samples <= 0 ||
          !Number.isFinite(value.crossEntropy)) {
        throw new TypeError("Métrica held-out por variante inválida para " + label + ": " + key + ".");
      }
    }
  };
  validateMetrics(withSource, "con fuente");
  validateMetrics(withoutSource, "sin fuente");
  if (withSource.overall.samples !== withoutSource.overall.samples) {
    throw new Error("La ablación debe evaluar exactamente las mismas muestras held-out.");
  }
  const languageKeys = Object.keys(withSource.byLanguage).sort();
  const controlLanguageKeys = Object.keys(withoutSource.byLanguage).sort();
  const variantKeys = Object.keys(withSource.byVariant).sort();
  const controlVariantKeys = Object.keys(withoutSource.byVariant).sort();
  if (JSON.stringify(languageKeys) !== JSON.stringify(controlLanguageKeys) ||
      JSON.stringify(variantKeys) !== JSON.stringify(controlVariantKeys) ||
      targetLanguages.some(language => !Object.hasOwn(withSource.byLanguage, language))) {
    throw new Error("La ablación no conserva la misma cobertura held-out por idioma y variante.");
  }
  const targetLanguageDeltas = Object.fromEntries([...targetLanguages].sort().map(language => {
    const included = withSource.byLanguage[language];
    const control = withoutSource.byLanguage[language];
    return [language, {
      withSource: {
        samples: included.samples,
        crossEntropy: included.crossEntropy,
        bitsPerByte: included.bitsPerByte,
        nextCharacterAccuracy: included.nextCharacterAccuracy
      },
      withoutSource: {
        samples: control.samples,
        crossEntropy: control.crossEntropy,
        bitsPerByte: control.bitsPerByte,
        nextCharacterAccuracy: control.nextCharacterAccuracy
      },
      crossEntropyImprovement: control.crossEntropy - included.crossEntropy
    }];
  }));
  const targetLanguageMacroCrossEntropyImprovement =
    Object.values(targetLanguageDeltas).reduce((sum, item) =>
      sum + item.crossEntropyImprovement, 0) / targetLanguages.length;
  const variantImprovements = variantKeys.map(variant => ({
    variant,
    crossEntropyImprovement:
      withoutSource.byVariant[variant].crossEntropy - withSource.byVariant[variant].crossEntropy
  }));
  const macroLanguageCrossEntropyImprovement = languageKeys.reduce((sum, language) =>
    sum + withoutSource.byLanguage[language].crossEntropy -
      withSource.byLanguage[language].crossEntropy, 0) / Math.max(1, languageKeys.length);
  const macroVariantCrossEntropyImprovement = variantKeys.reduce((sum, variant) =>
    sum + withoutSource.byVariant[variant].crossEntropy -
      withSource.byVariant[variant].crossEntropy, 0) / Math.max(1, variantKeys.length);
  return {
    status: "same-selected-hyperparameters-same-held-out-test-source-ablation",
    sourceId,
    excludedTrainingDocuments,
    withSourceTrainingDocuments,
    withoutSourceTrainingDocuments,
    withSourceTrainingSamples: withSource.overall.samples,
    withoutSourceTrainingSamples: withoutSource.overall.samples,
    selectedHyperparameters,
    heldOutSamples: withSource.overall.samples,
    withSourceHeldOut: withSource.overall,
    withoutSourceHeldOut: withoutSource.overall,
    globalCrossEntropyImprovement: withoutSource.overall.crossEntropy - withSource.overall.crossEntropy,
    globalBitsPerByteImprovement: withoutSource.overall.bitsPerByte - withSource.overall.bitsPerByte,
    macroLanguageCrossEntropyImprovement,
    macroVariantCrossEntropyImprovement,
    targetLanguages: [...targetLanguages].sort(),
    targetLanguageDeltas,
    targetLanguageMacroCrossEntropyImprovement,
    targetLanguagesImproved: Object.keys(targetLanguageDeltas).filter(language =>
      targetLanguageDeltas[language].crossEntropyImprovement > 0).sort(),
    targetLanguagesRegressed: Object.keys(targetLanguageDeltas).filter(language =>
      targetLanguageDeltas[language].crossEntropyImprovement < 0).sort(),
    variantsEvaluated: variantImprovements.length,
    variantsImproved: variantImprovements.filter(item => item.crossEntropyImprovement > 0).length,
    variantsRegressed: variantImprovements.filter(item => item.crossEntropyImprovement < 0).length,
    perVariantCrossEntropyImprovement: Object.fromEntries(variantImprovements.map(item =>
      [item.variant, item.crossEntropyImprovement])),
    testUsedForHyperparameterSelection: false,
    selectedForProduction: false
  };
}
