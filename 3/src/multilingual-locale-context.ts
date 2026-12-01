import type { EngineLanguage } from "./contracts.js";
import { TARGET_CORPUS_VARIANT_TAGS_BY_LANGUAGE } from "./multilingual-corpus-target-variants.js";

export const MULTILINGUAL_LOCALE_CONTEXT_VERSION = "0.1.0";

export type LocaleContextStatus = "absent" | "valid" | "language-mismatch" | "malformed";

export interface MultilingualLocaleInput {
  readonly language: EngineLanguage;
  readonly localeTag?: string;
}

export interface ParsedLocaleTag {
  readonly canonicalTag: string;
  readonly language: string;
  readonly script: string | null;
  readonly region: string | null;
  readonly variants: readonly string[];
}

export interface MultilingualLocaleContext {
  readonly declaredLanguage: EngineLanguage;
  readonly status: LocaleContextStatus;
  readonly locale: ParsedLocaleTag | null;
  readonly limitations: readonly string[];
}

const LANGUAGE = /^[A-Za-z]{2,3}$/u;
const SCRIPT = /^[A-Za-z]{4}$/u;
const REGION = /^(?:[A-Za-z]{2}|[0-9]{3})$/u;
const VARIANT = /^(?:[A-Za-z0-9]{5,8}|[0-9][A-Za-z0-9]{3})$/u;
const BASE_LANGUAGES = new Set<EngineLanguage>([
  "en", "zh", "es", "fr", "de", "ru", "ja", "pt", "it", "ar", "ko", "nl",
  "hi", "bn", "ur", "tr", "pl", "sv", "fa", "id", "vi", "el", "he", "uk",
  "ro", "cs", "th", "da", "no", "ta"
]);

/**
 * Parser deliberadamente acotado de etiquetas BCP 47 comunes:
 * language[-script][-region][-variant...].
 * No interpreta extensiones, private-use, alias ni equivalencias lingüísticas.
 */
export function parseMultilingualLocaleTag(value: string): ParsedLocaleTag | null {
  if (typeof value !== "string" || value.length === 0 || value.trim() !== value) return null;
  const parts = value.split("-");
  if (parts.some(part => part.length === 0) || !LANGUAGE.test(parts[0] ?? "")) return null;

  let index = 1;
  let script: string | null = null;
  let region: string | null = null;

  if (index < parts.length && SCRIPT.test(parts[index] ?? "")) {
    script = (parts[index] ?? "").charAt(0).toUpperCase() + (parts[index] ?? "").slice(1).toLowerCase();
    index += 1;
  }
  if (index < parts.length && REGION.test(parts[index] ?? "")) {
    const rawRegion = parts[index] ?? "";
    region = /^[A-Za-z]{2}$/u.test(rawRegion) ? rawRegion.toUpperCase() : rawRegion;
    index += 1;
  }

  const variants: string[] = [];
  for (; index < parts.length; index += 1) {
    const part = parts[index] ?? "";
    if (!VARIANT.test(part)) return null;
    const normalizedVariant = part.toLowerCase();
    if (variants.includes(normalizedVariant)) return null;
    variants.push(normalizedVariant);
  }

  const language = (parts[0] ?? "").toLowerCase();
  const canonicalParts = [language];
  if (script) canonicalParts.push(script);
  if (region) canonicalParts.push(region);
  canonicalParts.push(...variants);

  return Object.freeze({
    canonicalTag: canonicalParts.join("-"),
    language,
    script,
    region,
    variants: Object.freeze(variants)
  });
}

/**
 * Valida coherencia entre idioma base declarado y locale opcional.
 * No selecciona reglas ortográficas, dialectales ni gramaticales.
 */
export function resolveMultilingualLocaleContext(
  input: MultilingualLocaleInput
): MultilingualLocaleContext {
  if (!input || typeof input !== "object") throw new TypeError("La entrada de contexto regional es obligatoria.");
  if (typeof input.language !== "string" || !input.language.trim()) {
    throw new TypeError("language debe ser un código declarado no vacío.");
  }
  if (input.language !== "und" && !BASE_LANGUAGES.has(input.language)) {
    throw new TypeError("language debe ser un código declarado dentro del contrato de 30 idiomas.");
  }
  if (input.language === "und") {
    if (input.localeTag !== undefined) {
      return Object.freeze({
        declaredLanguage: input.language,
        status: "language-mismatch",
        locale: null,
        limitations: Object.freeze(["No se acepta un locale regional cuando el idioma declarado es und."])
      });
    }
    return Object.freeze({
      declaredLanguage: input.language,
      status: "absent",
      locale: null,
      limitations: Object.freeze(["No hay idioma ni locale suficientemente definidos para aplicar reglas lingüísticas."])
    });
  }

  if (input.localeTag === undefined || input.localeTag === "") {
    return Object.freeze({
      declaredLanguage: input.language,
      status: "absent",
      locale: null,
      limitations: Object.freeze(["No se recibió locale; no se inferirá región ni sistema de escritura."])
    });
  }

  const locale = parseMultilingualLocaleTag(input.localeTag);
  if (!locale) {
    return Object.freeze({
      declaredLanguage: input.language,
      status: "malformed",
      locale: null,
      limitations: Object.freeze(["La etiqueta no pertenece al subconjunto BCP 47 admitido; no se intentó repararla."])
    });
  }

  const supportedTags = TARGET_CORPUS_VARIANT_TAGS_BY_LANGUAGE[input.language as keyof typeof TARGET_CORPUS_VARIANT_TAGS_BY_LANGUAGE];
  const status = supportedTags?.includes(locale.canonicalTag) ? "valid" : "language-mismatch";
  return Object.freeze({
    declaredLanguage: input.language,
    status,
    locale: status === "valid" ? locale : null,
    limitations: Object.freeze([
      "La etiqueta debe figurar en el alcance declarado para el idioma base; esto no demuestra procedencia, identidad dialectal ni adecuación lingüística.",
      "Este módulo no selecciona reglas regionales ni transforma el texto.",
      "Las extensiones BCP 47, private-use, alias y equivalencias entre códigos quedan fuera del parser actual."
    ])
  });
}
