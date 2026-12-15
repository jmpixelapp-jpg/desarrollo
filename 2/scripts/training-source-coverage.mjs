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
  if (/ruta de miembro tar excede el límite de longitud|ruta.*miembro tar.*longitud/u.test(signal)) return "archive-member-path-too-long";
  if (/no se pudo verificar el tipo, tamaño y ruta del miembro tar|listado tar vacío|lista tar vacía|archivo tar no contiene miembros|listado verbose|listados simple(?: y verbose|[/]verbose)|tamaño del miembro tar no es un entero|listados simple y verbose no concilian|no coinciden en la ruta de un miembro/u.test(signal)) return "archive-listing-format-invalid";
  if (/tipo de miembro no permitido|symlink, hardlink, device/u.test(signal)) return "unsafe-archive-member-type";
  if (/ruta absoluta o traversal|path traversal|traversal/u.test(signal)) return "unsafe-archive-member-path";
  if (/symlink|symbolic link/u.test(signal)) return "unsafe-archive-symlink";
  if (/contenido descomprimido supera|límite de descompresión|asset superó el tamaño fijado/u.test(signal)) return "archive-expansion-limit";
  if (/tar falló|falló al listar|falló.*tar/u.test(signal)) return "archive-command-failed";
  if (/no se encontró directorio article/u.test(signal)) return "article-directory-missing";
  if (/se detectó un miembro que no es un archivo regular/u.test(signal)) return "unsafe-extracted-member-type";
  if (/json de artículo vacío|superior a 32 mib/u.test(signal)) return "article-json-size-limit";
  if (/tar|archivo comprimido|miembro|descompres|archive/u.test(signal)) return "unsafe-archive-or-layout";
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
 * Validate optimizer coverage against the languages a particular external
 * source batch actually contains. A partial source (for example, a four-
 * language Indic batch) must not be required to supply all 30 project languages.
 * Missing samples are still fatal for every language present in that batch.
 */
export function findMissingSampledExternalLanguages(availableLanguages, samplesByLanguage) {
  if (!Array.isArray(availableLanguages) || availableLanguages.length === 0 ||
      !samplesByLanguage || typeof samplesByLanguage !== "object" || Array.isArray(samplesByLanguage)) {
    throw new TypeError("Se requieren idiomas externos disponibles y un recibo de muestras por idioma.");
  }
  const languages = new Set();
  for (const language of availableLanguages) {
    if (typeof language !== "string" || !/^[a-z]{2,3}$/u.test(language) || languages.has(language)) {
      throw new TypeError("La cobertura disponible contiene idiomas inválidos o duplicados.");
    }
    languages.add(language);
  }
  for (const [language, count] of Object.entries(samplesByLanguage)) {
    if (!/^[a-z]{2,3}$/u.test(language) || !Number.isSafeInteger(count) || count < 0) {
      throw new TypeError("El recibo de muestras externas contiene un idioma o recuento inválido.");
    }
  }
  return [...languages].filter(language => !(samplesByLanguage[language] > 0)).sort();
}

/**
 * Reconciles optimizer samples actually consumed from admitted external sources.
 * The input is an array of source IDs present in the admitted training batch;
 * absent optimizer keys count as zero, so an admitted-but-unused source stays
 * visible in the receipt instead of disappearing from the accounting.
 */
export function summarizeTrainingExternalSampleShare(training, externalSourceIds) {
  if (!training || typeof training !== "object" ||
      !Number.isSafeInteger(training.samples) || training.samples < 1 ||
      !training.samplesBySource || typeof training.samplesBySource !== "object" ||
      Array.isArray(training.samplesBySource) ||
      !Array.isArray(externalSourceIds)) {
    throw new TypeError("Se requieren contadores válidos del optimizador y fuentes externas admitidas.");
  }
  const sourceIds = new Set();
  for (const sourceId of externalSourceIds) {
    if (typeof sourceId !== "string" || !sourceId.trim() || sourceIds.has(sourceId)) {
      throw new TypeError("La lista de fuentes externas contiene identificadores vacíos o duplicados.");
    }
    sourceIds.add(sourceId);
  }
  let reconciledSamples = 0;
  for (const [sourceId, count] of Object.entries(training.samplesBySource)) {
    if (!sourceId.trim() || !Number.isSafeInteger(count) || count < 0) {
      throw new TypeError("El recibo de muestras por fuente contiene identificadores o contadores inválidos.");
    }
    reconciledSamples += count;
  }
  if (reconciledSamples !== training.samples) {
    throw new Error("La suma de muestras por fuente no coincide con training.samples.");
  }
  const externalSamplesBySource = Object.fromEntries([...sourceIds].sort().map(sourceId => [
    sourceId, training.samplesBySource[sourceId] ?? 0
  ]));
  const externalSamples = Object.values(externalSamplesBySource)
    .reduce((sum, count) => sum + count, 0);
  if (externalSamples > training.samples) {
    throw new Error("Las muestras externas superan el total consumido por el optimizador.");
  }
  return {
    totalSamples: training.samples,
    externalSamples,
    externalSampleShare: externalSamples / training.samples,
    externalSourceCount: sourceIds.size,
    externalSamplesBySource
  };
}
