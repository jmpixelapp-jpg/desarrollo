const BOS = 0;
const UNK = 1;
const EOS = 2;

function assert(condition, message) {
  if (!condition) throw new TypeError(message);
}
function makeRandom(seed) {
  let state = (seed >>> 0) || 1;
  return () => {
    state ^= state << 13; state ^= state >>> 17; state ^= state << 5;
    return (state >>> 0) / 4294967296;
  };
}
function softmax(logits) {
  let max = -Infinity;
  for (const value of logits) if (value > max) max = value;
  const result = new Float64Array(logits.length);
  let total = 0;
  for (let i = 0; i < logits.length; i += 1) {
    result[i] = Math.exp(Math.max(-40, logits[i] - max));
    total += result[i];
  }
  for (let i = 0; i < result.length; i += 1) result[i] /= total;
  return result;
}
function validateDocuments(documents, split) {
  assert(Array.isArray(documents) && documents.length > 0, "Se requieren documentos para el modelo de caracteres.");
  for (const document of documents) {
    assert(document && typeof document.text === "string" && codepoints(document.text.trim()).length >= 4,
      "Documento de lenguaje vacío o demasiado corto (mínimo 4 puntos de código Unicode).");
    assert(typeof document.language === "string" && typeof document.variant === "string",
      "Falta idioma o variante exacta.");
    if (split) assert(document.split === split, "Partición de documento incorrecta: " + split + ".");
  }
}
function codepoints(text) { return Array.from(text.normalize("NFC")); }
function buildVocabulary(documents, maximum) {
  const counts = new Map();
  const countsByLanguage = new Map();
  for (const document of documents) {
    let languageCounts = countsByLanguage.get(document.language);
    if (!languageCounts) { languageCounts = new Map(); countsByLanguage.set(document.language, languageCounts); }
    for (const character of codepoints(document.text)) {
      counts.set(character, (counts.get(character) ?? 0) + 1);
      languageCounts.set(character, (languageCounts.get(character) ?? 0) + 1);
    }
  }
  // Allocate per-language vocabulary capacity in proportion to the observed
  // number of distinct code points. Equal quotas severely underrepresented
  // CJK and other large-script inventories in the shared 30-language model.
  const budget = maximum - 3;
  const entries = [...countsByLanguage.entries()].map(([language, languageCounts]) => ({
    language, languageCounts, weight: languageCounts.size
  })).sort((a, b) => a.language.localeCompare(b.language));
  const totalWeight = entries.reduce((sum, entry) => sum + entry.weight, 0);
  const quotas = entries.map(entry => {
    const exact = budget * entry.weight / Math.max(1, totalWeight);
    return { ...entry, quota: Math.floor(exact), remainder: exact - Math.floor(exact) };
  });
  let remaining = budget - quotas.reduce((sum, entry) => sum + entry.quota, 0);
  for (const entry of [...quotas].sort((a, b) =>
    b.remainder - a.remainder || a.language.localeCompare(b.language)).slice(0, remaining)) {
    entry.quota += 1;
  }
  const selected = new Set();
  for (const entry of quotas) {
    const rankedLanguage = [...entry.languageCounts]
      .sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]));
    for (const [character] of rankedLanguage.slice(0, entry.quota)) selected.add(character);
  }
  const ranked = [...counts].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]));
  for (const [character] of ranked) {
    if (selected.size >= budget) break;
    selected.add(character);
  }
  return ["<BOS>", "<UNK>", "<EOS>", ...[...selected].sort((a, b) =>
    (counts.get(b) ?? 0) - (counts.get(a) ?? 0) || a.localeCompare(b))];
}
const LICENSED_EXTERNAL_TRAINING_SOURCE_IDS = new Set([
  "ai4bharat-indiccorp-v2-5k",
  "mozilla-common-voice",
  "multilingual-open-text-mot",
  "tatoeba-cc0",
  "wikimedia-wikisource"
]);

export function getNeuralCharacterSourceFamily(sourceId) {
  assert(typeof sourceId === "string" && sourceId.length > 0,
    "sourceId requerido para clasificar la familia de datos.");
  if (sourceId.startsWith("AREA2-")) return "project-original";
  // Missing provenance stays explicitly unclassified. It must never be
  // silently promoted to project-original or licensed-external.
  if (sourceId === "unspecified") return "unclassified";
  assert(LICENSED_EXTERNAL_TRAINING_SOURCE_IDS.has(sourceId),
    "sourceId externo sin admisión explícita para entrenamiento: " + sourceId);
  // This allowlist mirrors full-text training permissions in the Area 2
  // source policy. Dataset registration alone is not enough: the intake path
  // must still pass its release, license, provenance and train-only gates.
  return "licensed-external";
}

function makeSamples(documents, vocabulary, limit, perDocumentLimit, contextLength, perLocaleSampleLimit, options = {}) {
  const strategy = options.samplingStrategy ?? "round-robin-by-exact-locale-and-source-v2";
  const perLanguageSampleLimit = options.perLanguageSampleLimit ?? limit;
  const licensedExternalSampleShare = options.licensedExternalSampleShare ?? 0.2;
  const licensedExternalSampleShareByLanguage = options.licensedExternalSampleShareByLanguage ?? null;
  const pairedLanguageSampleQuotas = options.perLanguageSampleQuotasByLanguage ?? null;
  const pairedLocaleSampleQuotas = options.perLocaleSampleQuotasByLocale ?? null;
  if (strategy === "round-robin-by-base-language-weighted-source-family-across-variants-v7" ||
      strategy === "round-robin-by-base-language-paired-budget-weighted-source-family-v8") {
    assert(Number.isFinite(licensedExternalSampleShare) &&
      licensedExternalSampleShare > 0 && licensedExternalSampleShare < 0.5,
      "licensedExternalSampleShare debe estar entre 0 y 0.5 para el muestreo v7.");
  }
  assert([
    "round-robin-by-exact-locale-and-source-v2",
    "round-robin-by-base-language-exact-locale-and-source-v3",
    "round-robin-by-exact-locale-and-source-family-v4",
    "round-robin-by-base-language-and-source-family-across-variants-v5",
    "round-robin-by-base-language-family-with-available-sample-cap-v6",
    "round-robin-by-base-language-weighted-source-family-across-variants-v7",
    "round-robin-by-base-language-paired-budget-weighted-source-family-v8"
  ].includes(strategy), "samplingStrategy no admitida.");
  assert(Number.isSafeInteger(perLanguageSampleLimit) && perLanguageSampleLimit >= 1 &&
    perLanguageSampleLimit <= 100000, "perLanguageSampleLimit fuera de rango.");

  const ids = new Map(vocabulary.map((character, index) => [character, index]));
  const buckets = new Map();
  for (const document of documents) {
    const chars = codepoints(document.text);
    if (chars.length < 1) continue;
    const locale = document.language + "/" + document.variant;
    let sourceBuckets = buckets.get(locale);
    if (!sourceBuckets) { sourceBuckets = new Map(); buckets.set(locale, sourceBuckets); }
    const sourceId = document.sourceId ?? "unspecified";
    let bucket = sourceBuckets.get(sourceId);
    if (!bucket) { bucket = []; sourceBuckets.set(sourceId, bucket); }
    const documentLimit = Number.isSafeInteger(document.sampleLimit) && document.sampleLimit > 0 ? document.sampleLimit : perDocumentLimit;
    const count = Math.min(documentLimit, chars.length + 1);
    for (let sample = 0; sample < count; sample += 1) {
      const position = (count === 1 ? chars.length : Math.round(sample * chars.length / (count - 1)));
      const context = Array.from({ length: contextLength }, (_, offset) => {
        const sourcePosition = position - contextLength + offset;
        return sourcePosition < 0 ? BOS : (ids.get(chars[sourcePosition]) ?? UNK);
      });
      const target = position === chars.length ? EOS : (ids.get(chars[position]) ?? UNK);
      bucket.push([context, target, locale, sourceId,
        position === chars.length ? 0 : new TextEncoder().encode(chars[position]).length]);
    }
  }

  // v4 balances source families first, then source IDs within each family.
  // This prevents numerous project shards collectively crowding out a smaller
  // number of independently licensed external feeds in the same exact locale.
  const localeSamples = new Map();
  for (const [locale, sourceBuckets] of buckets) {
    const interleaved = [];
    if (strategy === "round-robin-by-exact-locale-and-source-family-v4" ||
        strategy === "round-robin-by-base-language-and-source-family-across-variants-v5" ||
        strategy === "round-robin-by-base-language-family-with-available-sample-cap-v6" ||
        strategy === "round-robin-by-base-language-weighted-source-family-across-variants-v7" ||
        strategy === "round-robin-by-base-language-paired-budget-weighted-source-family-v8") {
      const families = new Map();
      for (const sourceId of [...sourceBuckets.keys()].sort()) {
        const family = getNeuralCharacterSourceFamily(sourceId);
        if (!families.has(family)) families.set(family, []);
        families.get(family).push(sourceId);
      }
      const familySamples = new Map();
      for (const [family, sourceIds] of [...families].sort(([a], [b]) => a.localeCompare(b))) {
        const samples = [];
        for (let cursor = 0; ; cursor += 1) {
          let added = false;
          for (const sourceId of sourceIds) {
            const sample = sourceBuckets.get(sourceId)[cursor];
            if (!sample) continue;
            samples.push(sample);
            added = true;
          }
          if (!added) break;
        }
        familySamples.set(family, samples);
      }
      const familyIds = [...familySamples.keys()].sort();
      for (let cursor = 0; ; cursor += 1) {
        let added = false;
        for (const family of familyIds) {
          const sample = familySamples.get(family)[cursor];
          if (!sample) continue;
          interleaved.push(sample);
          added = true;
        }
        if (!added) break;
      }
    } else {
      const sources = [...sourceBuckets.keys()].sort();
      for (let cursor = 0; ; cursor += 1) {
        let added = false;
        for (const sourceId of sources) {
          const sample = sourceBuckets.get(sourceId)[cursor];
          if (!sample) continue;
          interleaved.push(sample);
          added = true;
        }
        if (!added) break;
      }
    }
    localeSamples.set(locale, interleaved);
  }

  if (strategy === "round-robin-by-base-language-exact-locale-and-source-v3" ||
      strategy === "round-robin-by-exact-locale-and-source-family-v4" ||
      strategy === "round-robin-by-base-language-and-source-family-across-variants-v5" ||
      strategy === "round-robin-by-base-language-family-with-available-sample-cap-v6" ||
      strategy === "round-robin-by-base-language-weighted-source-family-across-variants-v7" ||
      strategy === "round-robin-by-base-language-paired-budget-weighted-source-family-v8") {
    // A locale-level ceiling alone gives languages with many registered variants
    // more optimizer updates. Split one shared base-language budget over that
    // language's exact variants, then interleave the variants before moving on.
    // v4 keeps its per-locale source-family interleaving from the stage above.
    const localesByLanguage = new Map();
    for (const locale of localeSamples.keys()) {
      const language = locale.slice(0, locale.indexOf("/"));
      if (!localesByLanguage.has(language)) localesByLanguage.set(language, []);
      localesByLanguage.get(language).push(locale);
    }
    const languages = [...localesByLanguage.keys()].sort();
    const globalLanguageBudget = Math.max(1, Math.floor(limit / Math.max(1, languages.length)));
    const desiredLanguageQuota = Math.min(globalLanguageBudget, perLanguageSampleLimit);
    if (strategy === "round-robin-by-base-language-paired-budget-weighted-source-family-v8") {
      assert(pairedLanguageSampleQuotas && typeof pairedLanguageSampleQuotas === "object" &&
        !Array.isArray(pairedLanguageSampleQuotas),
      "perLanguageSampleQuotasByLanguage es obligatorio para el muestreador v8.");
      assert(pairedLocaleSampleQuotas && typeof pairedLocaleSampleQuotas === "object" &&
        !Array.isArray(pairedLocaleSampleQuotas),
      "perLocaleSampleQuotasByLocale es obligatorio para el muestreador v8.");
      const quotaLanguages = Object.keys(pairedLanguageSampleQuotas).sort();
      assert(JSON.stringify(quotaLanguages) === JSON.stringify(languages),
        "v8 requiere una cuota explícita para cada uno de los idiomas presentes y ningún idioma adicional.");
      const exactLocales = [...localeSamples.keys()].sort();
      assert(JSON.stringify(Object.keys(pairedLocaleSampleQuotas).sort()) ===
        JSON.stringify(exactLocales),
      "v8 requiere una cuota explícita para cada variante exacta y ninguna variante adicional.");
      const localeQuotaTotals = Object.fromEntries(languages.map(language => [language, 0]));
      for (const [locale, quota] of Object.entries(pairedLocaleSampleQuotas)) {
        const language = locale.slice(0, locale.indexOf("/"));
        assert(Number.isSafeInteger(quota) && quota >= 1 && quota <= 100000,
          "Cada cuota exacta de variante debe ser un entero positivo.");
        localeQuotaTotals[language] += quota;
      }
      assert(JSON.stringify(Object.fromEntries(Object.entries(localeQuotaTotals).sort(([a], [b]) => a.localeCompare(b)))) ===
        JSON.stringify(Object.fromEntries(Object.entries(pairedLanguageSampleQuotas).sort(([a], [b]) => a.localeCompare(b)))),
      "Las cuotas exactas de variante deben sumar exactamente la cuota emparejada de cada idioma.");
      const quotaValues = Object.values(pairedLanguageSampleQuotas);
      assert(quotaValues.every(value => Number.isSafeInteger(value) && value >= 1 && value <= 100000) &&
        quotaValues.reduce((sum, value) => sum + value, 0) <= limit,
      "Las cuotas emparejadas por idioma deben ser enteras positivas y no superar maxSamples.");
      if (licensedExternalSampleShareByLanguage !== null) {
        assert(licensedExternalSampleShareByLanguage &&
          typeof licensedExternalSampleShareByLanguage === "object" &&
          !Array.isArray(licensedExternalSampleShareByLanguage),
        "licensedExternalSampleShareByLanguage debe ser un mapa por idioma base.");
        assert(JSON.stringify(Object.keys(licensedExternalSampleShareByLanguage).sort()) ===
          JSON.stringify(languages),
        "El mapa de proporciones externas debe incluir exactamente los 30 idiomas presentes.");
        assert(Object.values(licensedExternalSampleShareByLanguage).every(value =>
          Number.isFinite(value) && value >= 0 && value < 0.5
        ), "Cada proporción externa por idioma debe estar entre 0 y menos de 0.5.");
      }
    } else {
      assert(pairedLanguageSampleQuotas === null && pairedLocaleSampleQuotas === null &&
        licensedExternalSampleShareByLanguage === null,
        "Las cuotas y proporciones emparejadas solo se permiten con la estrategia v8.");
    }
    const perLocaleSampleQuotasByLanguage = {};
    const sourceFamilySampleQuotasByLanguage = {};
    const languageSamples = new Map();
    for (const language of languages) {
      const locales = localesByLanguage.get(language).sort();
      const languageQuota = strategy === "round-robin-by-base-language-paired-budget-weighted-source-family-v8"
        ? pairedLanguageSampleQuotas[language]
        : desiredLanguageQuota;
      const interleaved = [];
      if (strategy === "round-robin-by-base-language-paired-budget-weighted-source-family-v8") {
        const availableExternal = locales.reduce((sum, locale) =>
          sum + localeSamples.get(locale).filter(sample =>
            getNeuralCharacterSourceFamily(sample[3]) === "licensed-external"
          ).length, 0);
        // The share is a maximum, not a requirement: use the licensed quota
        // only when the external feed actually provides enough train samples.
        const languageExternalShare = licensedExternalSampleShareByLanguage?.[language] ??
          licensedExternalSampleShare;
        const externalTarget = Math.min(
          Math.round(languageQuota * languageExternalShare),
          availableExternal
        );
        let externalRemaining = externalTarget;
        let projectTotal = 0;
        let externalTotal = 0;
        const selectedByLocale = new Map();
        for (const locale of locales) {
          const localeBudget = pairedLocaleSampleQuotas[locale];
          const localeFamilySamples = new Map();
          for (const sample of localeSamples.get(locale)) {
            const family = getNeuralCharacterSourceFamily(sample[3]);
            if (!localeFamilySamples.has(family)) localeFamilySamples.set(family, []);
            localeFamilySamples.get(family).push(sample);
          }
          const projectSamples = localeFamilySamples.get("project-original") ?? [];
          const externalSamples = localeFamilySamples.get("licensed-external") ?? [];
          const unsupportedFamilies = [...localeFamilySamples.keys()].filter(family =>
            family !== "project-original" && family !== "licensed-external");
          assert(unsupportedFamilies.length === 0,
            "El muestreo emparejado no admite familias sin procedencia clasificada.");
          let externalQuota = 0;
          let projectQuota = 0;
          if (projectSamples.length > 0 && externalSamples.length > 0) {
            externalQuota = Math.min(externalSamples.length, localeBudget, externalRemaining);
            projectQuota = localeBudget - externalQuota;
          } else if (projectSamples.length > 0) {
            projectQuota = localeBudget;
          } else if (externalSamples.length > 0) {
            externalQuota = Math.min(externalSamples.length, localeBudget, externalRemaining);
          }
          assert(projectQuota + externalQuota === localeBudget &&
            projectSamples.length >= projectQuota && externalSamples.length >= externalQuota,
            "Una variante no dispone de suficientes muestras train-only para conservar su cuota emparejada: " + locale);
          const localeSelected = [];
          let projectIndex = 0;
          let externalIndex = 0;
          for (let position = 1; position <= projectQuota + externalQuota; position += 1) {
            const externalDue = Math.floor(position * externalQuota / (projectQuota + externalQuota));
            if (externalIndex < externalDue && externalIndex < externalQuota) {
              localeSelected.push(externalSamples[externalIndex++]);
            } else if (projectIndex < projectQuota) {
              localeSelected.push(projectSamples[projectIndex++]);
            } else if (externalIndex < externalQuota) {
              localeSelected.push(externalSamples[externalIndex++]);
            }
          }
          selectedByLocale.set(locale, localeSelected);
          externalRemaining -= externalQuota;
          projectTotal += projectQuota;
          externalTotal += externalQuota;
        }
        assert(externalRemaining === 0,
          "El presupuesto externo del idioma no pudo ubicarse dentro de las cuotas exactas de sus variantes.");
        sourceFamilySampleQuotasByLanguage[language] = {
          "project-original": projectTotal,
          "licensed-external": externalTotal
        };
        perLocaleSampleQuotasByLanguage[language] = locales.reduce((sum, locale) =>
          sum + pairedLocaleSampleQuotas[locale], 0);
        const maximumVariantQuota = Math.max(...locales.map(locale =>
          selectedByLocale.get(locale).length));
        for (let cursor = 0; cursor < maximumVariantQuota; cursor += 1) {
          for (const locale of locales) {
            const sample = selectedByLocale.get(locale)[cursor];
            if (sample) interleaved.push(sample);
          }
        }
      } else if (strategy === "round-robin-by-base-language-and-source-family-across-variants-v5" ||
          strategy === "round-robin-by-base-language-family-with-available-sample-cap-v6" ||
          strategy === "round-robin-by-base-language-weighted-source-family-across-variants-v7") {
        // Keep a useful ceiling per exact locale and family, but do not divide
        // the language budget by every regional tag before source families are
        // pooled. An external feed may exist only on the base-language tag.
        const localeQuota = Math.min(perLocaleSampleLimit, languageQuota);
        perLocaleSampleQuotasByLanguage[language] = localeQuota;
        const localeBucketsByFamily = new Map();
        for (const locale of locales) {
          const familiesAtLocale = new Map();
          for (const sample of localeSamples.get(locale)) {
            const family = getNeuralCharacterSourceFamily(sample[3]);
            if (!familiesAtLocale.has(family)) familiesAtLocale.set(family, []);
            familiesAtLocale.get(family).push(sample);
          }
          for (const [family, samples] of familiesAtLocale) {
            if (!localeBucketsByFamily.has(family)) localeBucketsByFamily.set(family, new Map());
            // The locale ceiling is per source family in v5. The final
            // base-language quota remains the hard total optimizer budget.
            localeBucketsByFamily.get(family).set(locale, samples.slice(0, localeQuota));
          }
        }

        // First interleave exact variants within each source family, then
        // interleave family streams. This prevents project-only regional
        // variants from diluting a licensed feed attached to the base locale.
        const familySamples = new Map();
        for (const [family, familyLocales] of [...localeBucketsByFamily].sort(([a], [b]) =>
          a.localeCompare(b))) {
          const familyLocaleIds = [...familyLocales.keys()].sort();
          const samples = [];
          for (let cursor = 0; ; cursor += 1) {
            let added = false;
            for (const locale of familyLocaleIds) {
              const sample = familyLocales.get(locale)[cursor];
              if (!sample) continue;
              samples.push(sample);
              added = true;
            }
            if (!added) break;
          }
          familySamples.set(family, samples);
        }

        if (strategy === "round-robin-by-base-language-weighted-source-family-across-variants-v7") {
          const unsupportedFamilies = [...familySamples.keys()].filter(family =>
            family !== "project-original" && family !== "licensed-external");
          assert(unsupportedFamilies.length === 0,
            "El muestreo ponderado no admite familias sin procedencia clasificada.");
          const projectSamples = familySamples.get("project-original") ?? [];
          const externalSamples = familySamples.get("licensed-external") ?? [];
          let externalQuota = 0;
          let projectQuota = 0;
          if (projectSamples.length > 0 && externalSamples.length > 0) {
            // The external share is a ceiling over samples actually selected,
            // not over an aspirational language budget. Scarce project originals
            // must not cause the sampler to overfill from the external family.
            const requestedExternal = Math.min(
              externalSamples.length,
              Math.round(languageQuota * licensedExternalSampleShare)
            );
            projectQuota = Math.min(projectSamples.length, languageQuota - requestedExternal);
            const maximumExternalAtShare = Math.floor(
              projectQuota * licensedExternalSampleShare / (1 - licensedExternalSampleShare)
            );
            externalQuota = Math.min(requestedExternal, maximumExternalAtShare);
          } else if (projectSamples.length > 0) {
            projectQuota = Math.min(projectSamples.length, languageQuota);
          } else if (externalSamples.length > 0) {
            // Preserve usable coverage when no project-original sample exists
            // for a language; the optimizer receipt still exposes the imbalance.
            externalQuota = Math.min(externalSamples.length, languageQuota);
          }
          const selectedQuota = projectQuota + externalQuota;
          sourceFamilySampleQuotasByLanguage[language] = {
            "project-original": projectQuota,
            "licensed-external": externalQuota
          };
          let projectIndex = 0;
          let externalIndex = 0;
          for (let position = 1; position <= selectedQuota; position += 1) {
            const externalDue = Math.floor(position * externalQuota / selectedQuota);
            if (externalIndex < externalDue && externalIndex < externalQuota) {
              interleaved.push(externalSamples[externalIndex]);
              externalIndex += 1;
            } else if (projectIndex < projectQuota) {
              interleaved.push(projectSamples[projectIndex]);
              projectIndex += 1;
            } else if (externalIndex < externalQuota) {
              interleaved.push(externalSamples[externalIndex]);
              externalIndex += 1;
            }
          }
        } else {
          const families = [...familySamples.keys()].sort();
          for (let cursor = 0; interleaved.length < languageQuota; cursor += 1) {
            let added = false;
            for (const family of families) {
              const sample = familySamples.get(family)[cursor];
              if (!sample) continue;
              interleaved.push(sample);
              added = true;
              if (interleaved.length >= languageQuota) break;
            }
            if (!added) break;
          }
        }
      } else {
        // v3/v4 retain their historical variant-first allocation for
        // comparability. v5 is the new family-after-variant-pooling strategy.
        const localeQuota = Math.min(perLocaleSampleLimit,
          Math.max(1, Math.ceil(languageQuota / locales.length)));
        perLocaleSampleQuotasByLanguage[language] = localeQuota;
        for (let cursor = 0; interleaved.length < languageQuota; cursor += 1) {
          let added = false;
          for (const locale of locales) {
            if (cursor >= localeQuota) continue;
            const sample = localeSamples.get(locale)[cursor];
            if (!sample) continue;
            interleaved.push(sample);
            added = true;
            if (interleaved.length >= languageQuota) break;
          }
          if (!added) break;
        }
      }
      languageSamples.set(language, interleaved);
    }
    const availableSamplesByLanguage = Object.fromEntries(languages.map(language => [
      language, languageSamples.get(language).length
    ]));
    const minimumAvailableByLanguage = Math.min(...Object.values(availableSamplesByLanguage));
    const commonLanguageSampleQuota = Math.min(desiredLanguageQuota, minimumAvailableByLanguage);
    const selected = [];
    const selectedSamplesByLanguage = Object.fromEntries(languages.map(language => [language, 0]));
    if (strategy === "round-robin-by-base-language-family-with-available-sample-cap-v6" ||
        strategy === "round-robin-by-base-language-weighted-source-family-across-variants-v7") {
      // v6 keeps the same hard per-language ceiling, but no longer truncates
      // every language to the smallest language's available sample count.
      // Languages with more admitted train data can use their own remaining
      // capacity; every language stays represented and total samples cannot
      // exceed the global budget (languages * floor(limit/languages)).
      for (let cursor = 0; cursor < desiredLanguageQuota && selected.length < limit; cursor += 1) {
        for (const language of languages) {
          if (selected.length >= limit) break;
          const sample = languageSamples.get(language)[cursor];
          if (!sample) continue;
          selected.push(sample);
          selectedSamplesByLanguage[language] += 1;
        }
      }
    } else if (strategy === "round-robin-by-base-language-paired-budget-weighted-source-family-v8") {
      // Preserve the paired model's exact base-language sample counts. Only
      // within-language source composition changes in this experiment.
      const maximumLanguageQuota = Math.max(...languages.map(language =>
        languageSamples.get(language).length));
      for (let cursor = 0; cursor < maximumLanguageQuota && selected.length < limit; cursor += 1) {
        for (const language of languages) {
          if (selected.length >= limit) break;
          const sample = languageSamples.get(language)[cursor];
          if (!sample) continue;
          selected.push(sample);
          selectedSamplesByLanguage[language] += 1;
        }
      }
    } else {
      // v3-v5 keep their historical common-minimum allocation for comparison.
      for (let cursor = 0; cursor < commonLanguageSampleQuota && selected.length < limit; cursor += 1) {
        for (const language of languages) {
          if (selected.length >= limit) break;
          const sample = languageSamples.get(language)[cursor];
          if (!sample) continue;
          selected.push(sample);
          selectedSamplesByLanguage[language] += 1;
        }
      }
    }
    return {
      samples: selected,
      diagnostics: {
        samplingStrategy: strategy,
        sourceFamilyBalancing: strategy === "round-robin-by-exact-locale-and-source-family-v4" ||
          strategy === "round-robin-by-base-language-and-source-family-across-variants-v5" ||
          strategy === "round-robin-by-base-language-family-with-available-sample-cap-v6",
        baseLanguages: languages.length,
        globalLanguageSampleBudget: globalLanguageBudget,
        configuredPerLanguageSampleLimit: perLanguageSampleLimit,
        commonLanguageSampleQuota,
        sourceFamilyBalancing: [
          "round-robin-by-exact-locale-and-source-family-v4",
          "round-robin-by-base-language-and-source-family-across-variants-v5",
          "round-robin-by-base-language-family-with-available-sample-cap-v6",
          "round-robin-by-base-language-weighted-source-family-across-variants-v7",
          "round-robin-by-base-language-paired-budget-weighted-source-family-v8"
        ].includes(strategy),
        selectedSamplesByLanguage,
        availableSamplesByLanguage,
        perLocaleSampleQuotasByLanguage,
        sourceFamilySampleQuotasByLanguage,
        configuredPerLanguageSampleQuotasByLanguage: pairedLanguageSampleQuotas,
        configuredPerLocaleSampleQuotasByLocale: pairedLocaleSampleQuotas,
        configuredLicensedExternalSampleShareByLanguage: licensedExternalSampleShareByLanguage,
        configuredPerLocaleSampleLimit: perLocaleSampleLimit
      }
    };
  }

  // Legacy comparator: same cap per exact locale, retained for controlled ablation.
  const locales = [...localeSamples.keys()].sort();
  const globalLocaleBudget = Math.max(1, Math.ceil(limit / Math.max(1, locales.length)));
  const localeQuota = Math.min(perLocaleSampleLimit, globalLocaleBudget);
  const selected = [];
  for (let cursor = 0; selected.length < limit; cursor += 1) {
    let added = false;
    for (const locale of locales) {
      if (cursor >= localeQuota) continue;
      const sample = localeSamples.get(locale)[cursor];
      if (!sample) continue;
      selected.push(sample);
      added = true;
      if (selected.length >= limit) break;
    }
    if (!added) break;
  }
  return {
    samples: selected,
    diagnostics: {
      samplingStrategy: strategy === "round-robin-by-exact-locale-and-source-family-v4" ||
        strategy === "round-robin-by-base-language-and-source-family-across-variants-v5" ||
        strategy === "round-robin-by-base-language-family-with-available-sample-cap-v6" ||
        strategy === "round-robin-by-base-language-weighted-source-family-across-variants-v7" ||
        strategy === "round-robin-by-base-language-paired-budget-weighted-source-family-v8"
        ? strategy
        : "deterministic-round-robin-by-locale-and-source-with-per-locale-ceiling-v2",
      sourceFamilyBalancing: strategy === "round-robin-by-exact-locale-and-source-family-v4" ||
        strategy === "round-robin-by-base-language-and-source-family-across-variants-v5" ||
        strategy === "round-robin-by-base-language-family-with-available-sample-cap-v6" ||
        strategy === "round-robin-by-base-language-weighted-source-family-across-variants-v7" ||
        strategy === "round-robin-by-base-language-paired-budget-weighted-source-family-v8",
      baseLanguages: new Set(locales.map(locale => locale.slice(0, locale.indexOf("/")))).size,
      globalLocaleBudget,
      localeQuota
    }
  };
}

/** Public shared vocabulary builder used by both the reference LM and the tiny Transformer. */
export function buildNeuralCharacterVocabulary(documents, maximum = 512) {
  validateDocuments(documents);
  assert(Number.isSafeInteger(maximum) && maximum >= 32 && maximum <= 4096, "maximum fuera de rango.");
  return buildVocabulary(documents, maximum);
}

/** Shared deterministic sample builder; each sample carries locale and source provenance. */
export function makeNeuralCharacterSamples(documents, vocabulary, options = {}) {
  validateDocuments(documents, "train");
  assert(Array.isArray(vocabulary) && vocabulary.length >= 3, "vocabulario neuronal inválido.");
  const maxSamples = options.maxSamples ?? 12000;
  const perDocumentLimit = options.perDocumentLimit ?? 96;
  const contextLength = options.contextLength ?? 8;
  const perLocaleSampleLimit = options.perLocaleSampleLimit ?? maxSamples;
  for (const [name, value, minimum, maximum] of [
    ["maxSamples", maxSamples, 1, 100000],
    ["perDocumentLimit", perDocumentLimit, 1, 100000],
    ["contextLength", contextLength, 2, 16],
    ["perLocaleSampleLimit", perLocaleSampleLimit, 1, 100000]
  ]) assert(Number.isSafeInteger(value) && value >= minimum && value <= maximum, name + " fuera de rango.");
  return makeSamples(documents, vocabulary, maxSamples, perDocumentLimit, contextLength, perLocaleSampleLimit, {
    samplingStrategy: options.samplingStrategy,
    perLanguageSampleLimit: options.perLanguageSampleLimit,
    licensedExternalSampleShare: options.licensedExternalSampleShare,
    perLanguageSampleQuotasByLanguage: options.perLanguageSampleQuotasByLanguage,
    perLocaleSampleQuotasByLocale: options.perLocaleSampleQuotasByLocale,
    licensedExternalSampleShareByLanguage: options.licensedExternalSampleShareByLanguage
  }).samples;
}

function initMatrix(rows, columns, random, scale) {
  const matrix = new Float64Array(rows * columns);
  for (let i = 0; i < matrix.length; i += 1) matrix[i] = (random() * 2 - 1) * scale;
  return matrix;
}
function forward(model, context) {
  const { vocabularySize, embeddingSize, hiddenSize, embeddings, inputWeights, inputBias, outputWeights, outputBias } = model;
  const hidden = new Float64Array(hiddenSize);
  const features = new Float64Array(embeddingSize * context.length);
  for (let position = 0; position < context.length; position += 1) {
    const token = context[position];
    const sourceOffset = token * embeddingSize;
    const targetOffset = position * embeddingSize;
    for (let i = 0; i < embeddingSize; i += 1) features[targetOffset + i] = embeddings[sourceOffset + i];
  }
  for (let h = 0; h < hiddenSize; h += 1) {
    let sum = inputBias[h];
    const offset = h * features.length;
    for (let j = 0; j < features.length; j += 1) sum += inputWeights[offset + j] * features[j];
    hidden[h] = Math.tanh(sum);
  }
  const logits = new Float64Array(vocabularySize);
  for (let token = 0; token < vocabularySize; token += 1) {
    let sum = outputBias[token];
    const offset = token * hiddenSize;
    for (let h = 0; h < hiddenSize; h += 1) sum += outputWeights[offset + h] * hidden[h];
    logits[token] = sum;
  }
  return { features, hidden, probabilities: softmax(logits) };
}
function update(model, sample, learningRate) {
  const [context, target] = sample;
  const { features, hidden, probabilities } = forward(model, context);
  const error = new Float64Array(model.vocabularySize);
  for (let token = 0; token < model.vocabularySize; token += 1) error[token] = probabilities[token];
  error[target] -= 1;
  const hiddenGradient = new Float64Array(model.hiddenSize);
  let loss = -Math.log(Math.max(1e-12, probabilities[target]));
  for (let token = 0; token < model.vocabularySize; token += 1) {
    const gradient = error[token];
    const offset = token * model.hiddenSize;
    for (let h = 0; h < model.hiddenSize; h += 1) {
      hiddenGradient[h] += model.outputWeights[offset + h] * gradient;
      model.outputWeights[offset + h] -= learningRate * gradient * hidden[h];
    }
    model.outputBias[token] -= learningRate * gradient;
  }
  const featureGradient = new Float64Array(features.length);
  for (let h = 0; h < model.hiddenSize; h += 1) {
    const gradient = Math.max(-5, Math.min(5, hiddenGradient[h] * (1 - hidden[h] * hidden[h])));
    const offset = h * features.length;
    for (let j = 0; j < features.length; j += 1) {
      featureGradient[j] += model.inputWeights[offset + j] * gradient;
      model.inputWeights[offset + j] -= learningRate * gradient * features[j];
    }
    model.inputBias[h] -= learningRate * gradient;
  }
  for (let position = 0; position < context.length; position += 1) {
    const token = context[position];
    const sourceOffset = token * model.embeddingSize;
    const gradientOffset = position * model.embeddingSize;
    for (let i = 0; i < model.embeddingSize; i += 1) {
      model.embeddings[sourceOffset + i] -= learningRate * featureGradient[gradientOffset + i];
    }
  }
  return loss;
}
function scoreSamples(model, samples) {
  let loss = 0, correct = 0, unknownTargets = 0, targetUtf8Bytes = 0;
  for (const sample of samples) {
    const [context, target] = sample;
    const probabilities = forward(model, context).probabilities;
    let best = 0;
    for (let i = 1; i < probabilities.length; i += 1) if (probabilities[i] > probabilities[best]) best = i;
    if (best === target) correct += 1;
    if (target === UNK) unknownTargets += 1;
    loss -= Math.log(Math.max(1e-12, probabilities[target]));
    targetUtf8Bytes += sample[4] ?? 0;
  }
  const meanLoss = samples.length ? loss / samples.length : 0;
  return {
    samples: samples.length,
    crossEntropy: meanLoss,
    perplexity: Math.exp(Math.min(20, meanLoss)),
    nextCharacterAccuracy: samples.length ? correct / samples.length : 0,
    unknownTargets,
    targetUtf8Bytes,
    bitsPerByte: targetUtf8Bytes > 0 ? loss / Math.LN2 / targetUtf8Bytes : null
  };
}

/** Small trainable Elman-style character predictor; autoregressive generation uses its learned next-codepoint distribution. */
export function trainNeuralCharacterLanguageModel(trainingDocuments, options = {}) {
  validateDocuments(trainingDocuments, "train");
  const config = {
    maxVocabulary: options.maxVocabulary ?? 512,
    embeddingSize: options.embeddingSize ?? 8,
    hiddenSize: options.hiddenSize ?? 16,
    epochs: options.epochs ?? 2,
    learningRate: options.learningRate ?? 0.035,
    maxSamples: options.maxSamples ?? 12000,
    perDocumentLimit: options.perDocumentLimit ?? 96,
    perLocaleSampleLimit: options.perLocaleSampleLimit ?? options.maxSamples ?? 12000,
    perLanguageSampleLimit: options.perLanguageSampleLimit ?? options.maxSamples ?? 12000,
    perLanguageSampleQuotasByLanguage: options.perLanguageSampleQuotasByLanguage,
    perLocaleSampleQuotasByLocale: options.perLocaleSampleQuotasByLocale,
    licensedExternalSampleShareByLanguage: options.licensedExternalSampleShareByLanguage,
    samplingStrategy: options.samplingStrategy ?? "round-robin-by-exact-locale-and-source-v2",
    licensedExternalSampleShare: options.licensedExternalSampleShare,
    seed: options.seed ?? 30120826,
    contextLength: options.contextLength ?? 8
  };
  assert(Number.isSafeInteger(config.maxVocabulary) && config.maxVocabulary >= 32 && config.maxVocabulary <= 4096, "maxVocabulary fuera de rango.");
  assert(Number.isSafeInteger(config.embeddingSize) && config.embeddingSize >= 4 && config.embeddingSize <= 64, "embeddingSize fuera de rango.");
  assert(Number.isSafeInteger(config.hiddenSize) && config.hiddenSize >= 8 && config.hiddenSize <= 128, "hiddenSize fuera de rango.");
  assert(Number.isSafeInteger(config.epochs) && config.epochs >= 1 && config.epochs <= 10, "epochs fuera de rango.");
  assert(Number.isFinite(config.learningRate) && config.learningRate > 0 && config.learningRate <= 0.2, "learningRate fuera de rango.");
  assert(Number.isSafeInteger(config.maxSamples) && config.maxSamples >= 100 && config.maxSamples <= 100000, "maxSamples fuera de rango.");
  assert(Number.isSafeInteger(config.perLocaleSampleLimit) && config.perLocaleSampleLimit >= 1 && config.perLocaleSampleLimit <= 100000, "perLocaleSampleLimit fuera de rango.");
  assert(Number.isSafeInteger(config.contextLength) && config.contextLength >= 2 && config.contextLength <= 16, "contextLength fuera de rango.");
  const vocabulary = buildVocabulary(trainingDocuments, config.maxVocabulary);
  const sampleSelection = makeSamples(trainingDocuments, vocabulary, config.maxSamples,
    config.perDocumentLimit, config.contextLength, config.perLocaleSampleLimit, {
      samplingStrategy: config.samplingStrategy,
      perLanguageSampleLimit: config.perLanguageSampleLimit,
      licensedExternalSampleShare: config.licensedExternalSampleShare,
      perLanguageSampleQuotasByLanguage: config.perLanguageSampleQuotasByLanguage,
      perLocaleSampleQuotasByLocale: config.perLocaleSampleQuotasByLocale,
      licensedExternalSampleShareByLanguage: config.licensedExternalSampleShareByLanguage
    });
  const samples = sampleSelection.samples;
  assert(samples.length >= 100, "No hay suficientes contextos de caracteres para entrenar.");
  const random = makeRandom(config.seed);
  const model = {
    format: "comprension30-neural-character-language-model",
    version: "0.3.0",
    architecture: "unicode-configurable-context-character-embedding-tanh-softmax-autoregressive-v3",
    contextLength: config.contextLength,
    vocabulary,
    vocabularySize: vocabulary.length,
    embeddingSize: config.embeddingSize,
    hiddenSize: config.hiddenSize,
    embeddings: initMatrix(vocabulary.length, config.embeddingSize, random, 0.08),
    inputWeights: initMatrix(config.hiddenSize, config.embeddingSize * config.contextLength, random, 0.08),
    inputBias: new Float64Array(config.hiddenSize),
    outputWeights: initMatrix(vocabulary.length, config.hiddenSize, random, 0.04),
    outputBias: new Float64Array(vocabulary.length),
    config,
    training: {
      documents: trainingDocuments.length, samples: samples.length, epochs: config.epochs,
      samplingStrategy: sampleSelection.diagnostics.samplingStrategy,
      sourceFamilyBalancing: sampleSelection.diagnostics.sourceFamilyBalancing === true,
      samplingDiagnostics: sampleSelection.diagnostics,
      lossByEpoch: []
    }
  };
  for (let epoch = 0; epoch < config.epochs; epoch += 1) {
    // Deterministic Fisher-Yates shuffle keeps runs reproducible.
    const order = samples.map((_, index) => index);
    for (let i = order.length - 1; i > 0; i -= 1) {
      const j = Math.floor(random() * (i + 1));
      [order[i], order[j]] = [order[j], order[i]];
    }
    let loss = 0;
    for (const index of order) loss += update(model, samples[index], config.learningRate);
    model.training.lossByEpoch.push(loss / samples.length);
  }
  model.training.languages = [...new Set(trainingDocuments.map(item => item.language))].sort();
  model.training.variants = [...new Set(trainingDocuments.map(item => item.variant))].sort();
  model.training.samplesByLanguage = Object.fromEntries([...samples.reduce((counts, sample) => {
    const language = sample[2].slice(0, sample[2].indexOf("/"));
    counts.set(language, (counts.get(language) ?? 0) + 1); return counts;
  }, new Map())].sort((a, b) => a[0].localeCompare(b[0])));
  model.training.samplesByLocale = Object.fromEntries([...samples.reduce((counts, sample) => {
    counts.set(sample[2], (counts.get(sample[2]) ?? 0) + 1);
    return counts;
  }, new Map())].sort((a, b) => a[0].localeCompare(b[0])));
  model.training.samplesBySource = Object.fromEntries([...samples.reduce((counts, sample) => {
    counts.set(sample[3], (counts.get(sample[3]) ?? 0) + 1);
    return counts;
  }, new Map())].sort((a, b) => a[0].localeCompare(b[0])));
  model.training.samplesBySourceFamily = Object.fromEntries([...samples.reduce((counts, sample) => {
    const family = getNeuralCharacterSourceFamily(sample[3]);
    counts.set(family, (counts.get(family) ?? 0) + 1);
    return counts;
  }, new Map())].sort((a, b) => a[0].localeCompare(b[0])));
  model.training.samplesByLocaleAndSource = Object.fromEntries([...samples.reduce((counts, sample) => {
    const key = sample[2] + "|" + sample[3];
    counts.set(key, (counts.get(key) ?? 0) + 1);
    return counts;
  }, new Map())].sort((a, b) => a[0].localeCompare(b[0])));
  model.training.samplingStrategy = sampleSelection.diagnostics.samplingStrategy;
  model.training.perLanguageSampleLimit = config.perLanguageSampleLimit;
  model.training.perLocaleSampleLimit = config.perLocaleSampleLimit;
  model.training.totalCharacters = trainingDocuments.reduce((sum, item) => sum + codepoints(item.text).length, 0);
  return model;
}

/**
 * Reports code-point vocabulary coverage without exposing source text.
 * Counts both occurrences and distinct Unicode code points per language/variant.
 */
export function summarizeNeuralCharacterVocabularyCoverage(model, documents) {
  assert(model?.format === "comprension30-neural-character-language-model", "Checkpoint generativo inválido.");
  validateDocuments(documents);
  const vocabulary = new Set(model.vocabulary);
  const groups = new Map();
  for (const document of documents) {
    const keys = [document.language, document.language + "/" + document.variant];
    const chars = codepoints(document.text);
    for (const key of keys) {
      let group = groups.get(key);
      if (!group) {
        group = { documents: 0, codePoints: 0, coveredCodePoints: 0, unique: new Set(), coveredUnique: new Set() };
        groups.set(key, group);
      }
      group.documents += 1;
      for (const character of chars) {
        group.codePoints += 1;
        group.unique.add(character);
        if (vocabulary.has(character)) {
          group.coveredCodePoints += 1;
          group.coveredUnique.add(character);
        }
      }
    }
  }
  return Object.fromEntries([...groups].sort((a, b) => a[0].localeCompare(b[0])).map(([key, group]) => [
    key,
    {
      documents: group.documents,
      codePoints: group.codePoints,
      coveredCodePoints: group.coveredCodePoints,
      unknownCodePoints: group.codePoints - group.coveredCodePoints,
      codePointCoverage: group.codePoints ? group.coveredCodePoints / group.codePoints : 0,
      uniqueCodePoints: group.unique.size,
      coveredUniqueCodePoints: group.coveredUnique.size,
      unknownUniqueCodePoints: group.unique.size - group.coveredUnique.size,
      uniqueCodePointCoverage: group.unique.size ? group.coveredUnique.size / group.unique.size : 0
    }
  ]));
}

export function evaluateNeuralCharacterLanguageModel(model, documents, options = {}) {
  assert(model?.format === "comprension30-neural-character-language-model", "Checkpoint generativo inválido.");
  validateDocuments(documents);
  const samples = makeSamples(documents, model.vocabulary, options.maxSamples ?? 5000, options.perDocumentLimit ?? 96, model.contextLength ?? 2, options.perLocaleSampleLimit ?? options.maxSamples ?? 5000).samples;
  return scoreSamples(model, samples);
}

export function generateNeuralCharacterText(model, prompt, options = {}) {
  assert(model?.format === "comprension30-neural-character-language-model", "Checkpoint generativo inválido.");
  assert(typeof prompt === "string", "El prompt debe ser texto.");
  const maxCharacters = options.maxCharacters ?? 240;
  const temperature = options.temperature ?? 0.85;
  assert(Number.isSafeInteger(maxCharacters) && maxCharacters >= 1 && maxCharacters <= 2000, "maxCharacters fuera de rango.");
  assert(Number.isFinite(temperature) && temperature >= 0.1 && temperature <= 2, "temperature fuera de rango.");
  const ids = new Map(model.vocabulary.map((character, index) => [character, index]));
  const reverse = model.vocabulary;
  const chars = codepoints(prompt);
  let context = Array.from({ length: model.contextLength ?? 2 }, (_, index) => {
    const sourceIndex = chars.length - (model.contextLength ?? 2) + index;
    return sourceIndex < 0 ? BOS : (ids.get(chars[sourceIndex]) ?? UNK);
  });
  const random = makeRandom(options.seed ?? 30120826);
  let generated = "";
  for (let step = 0; step < maxCharacters; step += 1) {
    const probabilities = forward(model, context).probabilities;
    const scaled = new Float64Array(probabilities.length);
    let total = 0;
    for (let i = 0; i < probabilities.length; i += 1) {
      scaled[i] = Math.pow(probabilities[i], 1 / temperature);
    }
    // BOS is a context-only token, never a legal generated token. Exclude it
    // before computing the sampling mass; otherwise its probability remains
    // in the random range and can select the default BOS index by fallthrough.
    scaled[BOS] = 0;
    for (let i = 0; i < scaled.length; i += 1) total += scaled[i];
    assert(Number.isFinite(total) && total > 0, "Distribución de generación sin masa probabilística válida.");
    let sample = random() * total, selected = EOS;
    for (let i = 0; i < scaled.length; i += 1) {
      sample -= scaled[i];
      if (sample <= 0) { selected = i; break; }
    }
    if (selected === EOS) break;
    const character = reverse[selected] ?? "";
    if (selected >= 3) generated += character;
    context = [...context.slice(1), selected];
  }
  return prompt + generated;
}

export function serializeNeuralCharacterLanguageModel(model) {
  assert(model?.format === "comprension30-neural-character-language-model", "Checkpoint generativo inválido.");
  return JSON.stringify({ ...model, embeddings: Array.from(model.embeddings), inputWeights: Array.from(model.inputWeights),
    inputBias: Array.from(model.inputBias), outputWeights: Array.from(model.outputWeights), outputBias: Array.from(model.outputBias) });
}
