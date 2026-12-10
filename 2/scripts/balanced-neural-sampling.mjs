/**
 * Deterministic, non-repeating sample selection for DATA-30.
 *
 * First gives every observed base language the same total training budget,
 * limited by the least represented base language. Within each language it
 * round-robins exact locale tags; each exact locale has already interleaved
 * its independent sources before reaching this function.
 */

function invariant(condition, message) {
  if (!condition) throw new TypeError("DATA-30 balanced sampler: " + message);
}

function baseLanguageFromLocale(locale) {
  const separator = locale.indexOf("/");
  invariant(separator > 0 && separator < locale.length - 1,
    "locale debe tener el formato idioma/tag.");
  return locale.slice(0, separator);
}

/**
 * Select equal samples per base language without duplicating any window.
 * localeSamples maps baseLanguage/exactTag to unique sample windows.
 * Queues must be deterministic and should already be interleaved by source.
 */
export function selectBalancedBaseLanguageSamples(localeSamples, {
  maxSamples,
  perLocaleSampleLimit
} = {}) {
  invariant(localeSamples instanceof Map && localeSamples.size > 0,
    "se requiere al menos un locale con muestras.");
  invariant(Number.isSafeInteger(maxSamples) && maxSamples > 0,
    "maxSamples debe ser un entero positivo.");
  invariant(Number.isSafeInteger(perLocaleSampleLimit) && perLocaleSampleLimit > 0,
    "perLocaleSampleLimit debe ser un entero positivo.");

  const byLanguage = new Map();
  for (const [locale, samples] of [...localeSamples.entries()].sort((a, b) => a[0].localeCompare(b[0]))) {
    invariant(typeof locale === "string", "locale inválido.");
    invariant(Array.isArray(samples), "cada locale debe contener una lista de muestras.");
    const language = baseLanguageFromLocale(locale);
    if (!byLanguage.has(language)) byLanguage.set(language, []);
    byLanguage.get(language).push({ locale, samples: samples.slice(0, perLocaleSampleLimit) });
  }

  const languages = [...byLanguage.keys()].sort();
  const availableByLanguage = new Map(languages.map(language => [
    language,
    byLanguage.get(language).reduce((total, locale) => total + locale.samples.length, 0)
  ]));
  const leastAvailable = Math.min(...availableByLanguage.values());
  const equalLanguageQuota = Math.min(Math.floor(maxSamples / languages.length), leastAvailable);
  invariant(equalLanguageQuota > 0,
    "al menos un idioma carece de ventanas únicas; no se permite fabricar muestras.");

  const selected = [];
  for (const language of languages) {
    const locales = byLanguage.get(language);
    const cursors = locales.map(() => 0);
    let languageSelected = 0;
    while (languageSelected < equalLanguageQuota) {
      let progressed = false;
      for (let index = 0; index < locales.length && languageSelected < equalLanguageQuota; index += 1) {
        const sample = locales[index].samples[cursors[index]];
        if (sample === undefined) continue;
        selected.push(sample);
        cursors[index] += 1;
        languageSelected += 1;
        progressed = true;
      }
      if (!progressed) {
        invariant(false, "se agotaron las ventanas antes de alcanzar la cuota común de idioma.");
      }
    }
  }
  invariant(selected.length <= maxSamples, "el selector excedió maxSamples.");
  return selected;
}

/** Aggregate selected samples by their base-language portion of the locale. */
export function summarizeBalancedSamplesByLanguage(samples, getLocale) {
  invariant(Array.isArray(samples) && typeof getLocale === "function",
    "se requieren muestras y un lector de locale.");
  const counts = new Map();
  for (const sample of samples) {
    const locale = getLocale(sample);
    invariant(typeof locale === "string", "muestra sin locale.");
    const language = baseLanguageFromLocale(locale);
    counts.set(language, (counts.get(language) ?? 0) + 1);
  }
  return Object.fromEntries([...counts].sort((a, b) => a[0].localeCompare(b[0])));
}
