import { createHash } from "node:crypto";

const normalizedTextSha256 = value => createHash("sha256")
  .update(value.normalize("NFC"), "utf8").digest("hex");

/**
 * Keep Tatoeba CC0 records strictly train-only and prevent normalized exact
 * text overlap with project calibration/test or project train. Duplicate
 * external sentences are removed before the autoregressive optimizer.
 */
export function filterTatoebaTrainOnlyDocuments(documents, {
  projectTrainingDocuments = [], calibrationDocuments = [], heldOutDocuments = []
} = {}) {
  for (const [name, values] of [
    ["Tatoeba", documents],
    ["project training", projectTrainingDocuments],
    ["calibration", calibrationDocuments],
    ["held-out test", heldOutDocuments]
  ]) {
    if (!Array.isArray(values)) throw new TypeError(name + " documents must be an array.");
  }
  const addHashes = (target, values, label) => {
    values.forEach((item, index) => {
      if (!item || typeof item.text !== "string" || !item.text.trim() ||
          typeof item.language !== "string" || !/^[a-z]{2,3}$/u.test(item.language)) {
        throw new TypeError(label + " document text/language invalid at position " + index + ".");
      }
      target.add(item.language + ":" + normalizedTextSha256(item.text));
    });
  };
  const projectTrainHashes = new Set();
  addHashes(projectTrainHashes, projectTrainingDocuments, "Project training");
  const heldOutHashes = new Set();
  addHashes(heldOutHashes, calibrationDocuments, "Calibration");
  addHashes(heldOutHashes, heldOutDocuments, "Held-out test");
  const seenTatoebaHashes = new Set();
  const accepted = [];
  let duplicateTrainingTextsRejected = 0;
  let calibrationOrTestOverlapRejected = 0;
  for (const [index, item] of documents.entries()) {
    if (!item || typeof item !== "object" || typeof item.text !== "string" ||
        !item.text.trim() || item.split !== "train" || item.sourceId !== "tatoeba-cc0" ||
        typeof item.language !== "string" || !/^[a-z]{2,3}$/u.test(item.language) ||
        typeof item.variant !== "string" || !item.variant.trim()) {
      throw new TypeError("Tatoeba train-only document provenance invalid at position " + index + ".");
    }
    const languageTextKey = item.language + ":" + normalizedTextSha256(item.text);
    if (heldOutHashes.has(languageTextKey)) {
      calibrationOrTestOverlapRejected += 1;
      continue;
    }
    if (projectTrainHashes.has(languageTextKey) || seenTatoebaHashes.has(languageTextKey)) {
      duplicateTrainingTextsRejected += 1;
      continue;
    }
    seenTatoebaHashes.add(languageTextKey);
    projectTrainHashes.add(languageTextKey);
    accepted.push(item);
  }
  return {
    documents: accepted,
    duplicateTrainingTextsRejected,
    calibrationOrTestOverlapRejected
  };
}

/**
 * MOT is automatically attempted when a real external training corpus is
 * supplied. Operators may explicitly disable it; explicit opt-in makes a
 * MOT failure fatal, while automatic inclusion is fail-open for other sources.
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
