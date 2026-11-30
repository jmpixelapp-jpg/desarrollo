/**
 * Versioned catalog of the 30 project languages and explicitly accepted BCP 47 tags.
 *
 * Cataloguing a language or locale is not language detection, translation support,
 * or evidence that every ingestion operation has been validated for that locale.
 * Unknown variants are rejected instead of silently falling back to the base tag.
 */
import type { UnicodeScriptCode, ScriptDirection } from "./unicode-script-profile.js";

export const LANGUAGE_CATALOG_VERSION = "1.0.0" as const;
export const LANGUAGE_CATALOG_EXPECTED_COUNT = 30;
export const MAX_LANGUAGE_TAG_UNITS = 128;

export type CataloguedLanguageCode =
  | "en" | "zh" | "es" | "fr" | "de" | "ru" | "ja" | "pt" | "it" | "ar"
  | "ko" | "nl" | "hi" | "bn" | "ur" | "tr" | "pl" | "sv" | "fa" | "id"
  | "vi" | "el" | "he" | "uk" | "ro" | "cs" | "th" | "da" | "no" | "ta";

export interface LanguageCatalogEntry {
  /** Canonical ISO 639-1 base language tag from the project catalogue. */
  readonly tag: CataloguedLanguageCode;
  readonly nameEs: string;
  readonly nativeName: string;
  /** Scripts observed/expected for this language; this does not detect a block's script. */
  readonly scripts: readonly UnicodeScriptCode[];
  /** Default writing direction only; mixed blocks require a per-block profile. */
  readonly defaultDirection: ScriptDirection;
  /** Explicitly accepted BCP 47 tags in addition to the base tag. */
  readonly variants: readonly string[];
}

export type LanguageTagResolution =
  | {
      readonly status: "catalogued";
      readonly requestedTag: string;
      readonly canonicalTag: string;
      readonly baseLanguage: CataloguedLanguageCode;
      readonly isVariant: boolean;
      readonly profile: LanguageCatalogEntry;
    }
  | {
      readonly status: "undetermined";
      readonly requestedTag: "und";
      readonly canonicalTag: "und";
      readonly explanation: "language-not-yet-determined";
    }
  | {
      readonly status: "multiple-languages";
      readonly requestedTag: "mul";
      readonly canonicalTag: "mul";
      readonly explanation: "multiple-languages-present";
    }
  | {
      readonly status: "unsupported-language";
      readonly requestedTag: string;
      readonly baseLanguage: string;
      readonly error: {
        readonly code: "unsupported-language";
        readonly message: string;
      };
    }
  | {
      readonly status: "unsupported-variant";
      readonly requestedTag: string;
      readonly baseLanguage: CataloguedLanguageCode;
      readonly acceptedTags: readonly string[];
      readonly error: {
        readonly code: "unsupported-variant";
        readonly message: string;
      };
    }
  | {
      readonly status: "unsupported-tag-shape";
      readonly requestedTag: string;
      readonly error: {
        readonly code: "unsupported-tag-shape";
        readonly message: string;
      };
    }
  | {
      readonly status: "rejected";
      readonly error: {
        readonly code: "invalid-language-tag" | "invalid-language-tag-type" | "language-tag-too-long";
        readonly message: string;
      };
    };

function makeEntry(
  tag: CataloguedLanguageCode,
  nameEs: string,
  nativeName: string,
  scripts: readonly UnicodeScriptCode[],
  defaultDirection: ScriptDirection,
  variants: readonly string[] = []
): LanguageCatalogEntry {
  return Object.freeze({
    tag,
    nameEs,
    nativeName,
    scripts: Object.freeze([...scripts]),
    defaultDirection,
    variants: Object.freeze([...variants])
  });
}

/**
 * The list contains the 30 project base languages. The variants list is curated,
 * not an exhaustive mirror of the IANA Language Subtag Registry.
 */
export const LANGUAGE_CATALOG: readonly LanguageCatalogEntry[] = Object.freeze([
  makeEntry("en", "Inglés", "English", ["Latn"], "ltr", ["en-US", "en-GB", "en-CA", "en-AU"]),
  makeEntry("zh", "Chino mandarín", "中文", ["Hani"], "ltr", ["zh-Hans", "zh-Hant", "zh-Hans-CN", "zh-Hant-TW", "zh-Hant-HK", "zh-CN", "zh-TW", "zh-HK"]),
  makeEntry("es", "Español", "Español", ["Latn"], "ltr", ["es-ES", "es-MX", "es-AR", "es-419"]),
  makeEntry("fr", "Francés", "Français", ["Latn"], "ltr", ["fr-FR", "fr-CA", "fr-BE"]),
  makeEntry("de", "Alemán", "Deutsch", ["Latn"], "ltr", ["de-DE", "de-AT", "de-CH"]),
  makeEntry("ru", "Ruso", "Русский", ["Cyrl"], "ltr", ["ru-RU", "ru-UA"]),
  makeEntry("ja", "Japonés", "日本語", ["Hani", "Hira", "Kana"], "ltr", ["ja-JP"]),
  makeEntry("pt", "Portugués", "Português", ["Latn"], "ltr", ["pt-BR", "pt-PT"]),
  makeEntry("it", "Italiano", "Italiano", ["Latn"], "ltr", ["it-IT", "it-CH"]),
  makeEntry("ar", "Árabe", "العربية", ["Arab"], "rtl", ["ar-EG", "ar-SA", "ar-MA", "ar-AE"]),
  makeEntry("ko", "Coreano", "한국어", ["Hang", "Hani"], "ltr", ["ko-KR", "ko-KP"]),
  makeEntry("nl", "Neerlandés", "Nederlands", ["Latn"], "ltr", ["nl-NL", "nl-BE"]),
  makeEntry("hi", "Hindi", "हिन्दी", ["Deva"], "ltr", ["hi-IN"]),
  makeEntry("bn", "Bengalí", "বাংলা", ["Beng"], "ltr", ["bn-BD", "bn-IN"]),
  makeEntry("ur", "Urdu", "اردو", ["Arab"], "rtl", ["ur-PK", "ur-IN"]),
  makeEntry("tr", "Turco", "Türkçe", ["Latn"], "ltr", ["tr-TR"]),
  makeEntry("pl", "Polaco", "Polski", ["Latn"], "ltr", ["pl-PL"]),
  makeEntry("sv", "Sueco", "Svenska", ["Latn"], "ltr", ["sv-SE", "sv-FI"]),
  makeEntry("fa", "Persa (farsi)", "فارسی", ["Arab"], "rtl", ["fa-IR", "fa-AF"]),
  makeEntry("id", "Indonesio", "Bahasa Indonesia", ["Latn"], "ltr", ["id-ID"]),
  makeEntry("vi", "Vietnamita", "Tiếng Việt", ["Latn"], "ltr", ["vi-VN"]),
  makeEntry("el", "Griego", "Ελληνικά", ["Grek"], "ltr", ["el-GR", "el-CY"]),
  makeEntry("he", "Hebreo", "עברית", ["Hebr"], "rtl", ["he-IL"]),
  makeEntry("uk", "Ucraniano", "Українська", ["Cyrl"], "ltr", ["uk-UA"]),
  makeEntry("ro", "Rumano", "Română", ["Latn"], "ltr", ["ro-RO", "ro-MD"]),
  makeEntry("cs", "Checo", "Čeština", ["Latn"], "ltr", ["cs-CZ"]),
  makeEntry("th", "Tailandés", "ไทย", ["Thai"], "ltr", ["th-TH"]),
  makeEntry("da", "Danés", "Dansk", ["Latn"], "ltr", ["da-DK"]),
  makeEntry("no", "Noruego", "Norsk", ["Latn"], "ltr", ["no-NO"]),
  makeEntry("ta", "Tamil", "தமிழ்", ["Taml"], "ltr", ["ta-IN", "ta-LK", "ta-SG"])
]);

const CATALOG_BY_BASE = new Map<string, LanguageCatalogEntry>(
  LANGUAGE_CATALOG.map((entry) => [entry.tag, entry])
);
const CATALOG_BY_TAG = new Map<string, { readonly entry: LanguageCatalogEntry; readonly canonicalTag: string }>();
for (const entry of LANGUAGE_CATALOG) {
  CATALOG_BY_TAG.set(entry.tag.toLowerCase(), { entry, canonicalTag: entry.tag });
  for (const variant of entry.variants) {
    CATALOG_BY_TAG.set(variant.toLowerCase(), { entry, canonicalTag: variant });
  }
}

/**
 * Resolves only tags explicitly registered by this project.
 * Supported syntax is language[-Script][-REGION]; extensions/private-use
 * subtags require a future explicit catalogue decision.
 */
export function resolveLanguageTag(input: unknown): LanguageTagResolution {
  if (typeof input !== "string") {
    return {
      status: "rejected",
      error: {
        code: "invalid-language-tag-type",
        message: "La etiqueta de idioma debe ser una cadena."
      }
    };
  }
  if (input.length === 0 || input.trim() !== input) {
    return {
      status: "rejected",
      error: {
        code: "invalid-language-tag",
        message: "La etiqueta de idioma está vacía o contiene espacios externos."
      }
    };
  }
  if (input.length > MAX_LANGUAGE_TAG_UNITS) {
    return {
      status: "rejected",
      error: {
        code: "language-tag-too-long",
        message: "La etiqueta de idioma excede el límite de longitud."
      }
    };
  }

  const lowered = input.toLowerCase();
  if (lowered === "und") {
    return {
      status: "undetermined",
      requestedTag: "und",
      canonicalTag: "und",
      explanation: "language-not-yet-determined"
    };
  }
  if (lowered === "mul") {
    return {
      status: "multiple-languages",
      requestedTag: "mul",
      canonicalTag: "mul",
      explanation: "multiple-languages-present"
    };
  }

  const exact = CATALOG_BY_TAG.get(lowered);
  if (exact) {
    return {
      status: "catalogued",
      requestedTag: input,
      canonicalTag: exact.canonicalTag,
      baseLanguage: exact.entry.tag,
      isVariant: exact.canonicalTag !== exact.entry.tag,
      profile: exact.entry
    };
  }

  const match = /^([A-Za-z]{2,3})(?:-([A-Za-z]{4}))?(?:-([A-Za-z]{2}|[0-9]{3}))?$/.exec(input);
  if (!match) {
    return {
      status: "unsupported-tag-shape",
      requestedTag: input,
      error: {
        code: "unsupported-tag-shape",
        message: "La etiqueta no pertenece al subconjunto catalogado language[-Script][-REGION]; no se aplican extensiones ni subetiquetas privadas."
      }
    };
  }

  const baseLanguage = match[1]!.toLowerCase();
  const entry = CATALOG_BY_BASE.get(baseLanguage);
  if (!entry) {
    return {
      status: "unsupported-language",
      requestedTag: input,
      baseLanguage,
      error: {
        code: "unsupported-language",
        message: "El idioma base no forma parte del catálogo de 30 idiomas del proyecto."
      }
    };
  }

  const acceptedTags = Object.freeze([entry.tag, ...entry.variants]);
  return {
    status: "unsupported-variant",
    requestedTag: input,
    baseLanguage: entry.tag,
    acceptedTags,
    error: {
      code: "unsupported-variant",
      message: "La variante está bien formada para la sintaxis admitida, pero no está registrada; no se reduce silenciosamente al idioma base."
    }
  };
}

/** Returns the immutable 30-language catalogue; this does not imply operation coverage. */
export function listLanguageCatalog(): readonly LanguageCatalogEntry[] {
  return LANGUAGE_CATALOG;
}
