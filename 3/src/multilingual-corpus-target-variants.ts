import { TARGET_CORPUS_LANGUAGES, type CorpusLanguage } from "./multilingual-corpus-readiness.js";

/**
 * Snapshot de las 97 etiquetas targetVariantTags auditadas en los manifiestos
 * de Área 1 el 2026-11-30. No sustituye a esos manifiestos: debe reconciliarse
 * cuando Área 1 cambie el catálogo y nunca acredita cobertura de datos.
 */
export const TARGET_CORPUS_VARIANT_TAGS_BY_LANGUAGE: Readonly<Record<CorpusLanguage, readonly string[]>> = Object.freeze({
  en: Object.freeze(["en", "en-US", "en-GB", "en-CA", "en-AU"]),
  zh: Object.freeze(["zh", "zh-Hans", "zh-Hant", "zh-Hans-CN", "zh-Hant-TW", "zh-Hant-HK", "zh-CN", "zh-TW", "zh-HK"]),
  es: Object.freeze(["es", "es-ES", "es-MX", "es-AR", "es-419"]),
  fr: Object.freeze(["fr", "fr-FR", "fr-CA", "fr-BE"]),
  de: Object.freeze(["de", "de-DE", "de-AT", "de-CH"]),
  ru: Object.freeze(["ru", "ru-RU", "ru-UA"]),
  ja: Object.freeze(["ja", "ja-JP"]),
  pt: Object.freeze(["pt", "pt-BR", "pt-PT"]),
  it: Object.freeze(["it", "it-IT", "it-CH"]),
  ar: Object.freeze(["ar", "ar-EG", "ar-SA", "ar-MA", "ar-AE"]),
  ko: Object.freeze(["ko", "ko-KR", "ko-KP"]),
  nl: Object.freeze(["nl", "nl-NL", "nl-BE"]),
  hi: Object.freeze(["hi", "hi-IN"]),
  bn: Object.freeze(["bn", "bn-BD", "bn-IN"]),
  ur: Object.freeze(["ur", "ur-PK", "ur-IN"]),
  tr: Object.freeze(["tr", "tr-TR"]),
  pl: Object.freeze(["pl", "pl-PL"]),
  sv: Object.freeze(["sv", "sv-SE", "sv-FI"]),
  fa: Object.freeze(["fa", "fa-IR", "fa-AF"]),
  id: Object.freeze(["id", "id-ID"]),
  vi: Object.freeze(["vi", "vi-VN"]),
  el: Object.freeze(["el", "el-GR", "el-CY"]),
  he: Object.freeze(["he", "he-IL"]),
  uk: Object.freeze(["uk", "uk-UA"]),
  ro: Object.freeze(["ro", "ro-RO", "ro-MD"]),
  cs: Object.freeze(["cs", "cs-CZ"]),
  th: Object.freeze(["th", "th-TH"]),
  da: Object.freeze(["da", "da-DK"]),
  no: Object.freeze(["no", "no-NO", "nb", "nb-NO", "nn", "nn-NO"]),
  ta: Object.freeze(["ta", "ta-IN", "ta-LK", "ta-SG"])
});

export const TARGET_CORPUS_VARIANT_TAG_COUNT = Object.values(TARGET_CORPUS_VARIANT_TAGS_BY_LANGUAGE)
  .reduce((total, tags) => total + tags.length, 0);

/** Devuelve un objeto serializable nuevo para alimentar el evaluador de readiness. */
export function createTargetCorpusVariantScope(): Readonly<Record<CorpusLanguage, readonly string[]>> {
  return Object.freeze(Object.fromEntries(
    TARGET_CORPUS_LANGUAGES.map(language => [
      language,
      Object.freeze([...TARGET_CORPUS_VARIANT_TAGS_BY_LANGUAGE[language]])
    ])
  ) as Record<CorpusLanguage, readonly string[]>);
}
