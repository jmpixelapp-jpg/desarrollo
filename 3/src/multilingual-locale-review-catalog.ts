import {
  TARGET_CORPUS_VARIANT_TAGS_BY_LANGUAGE
} from "./multilingual-corpus-target-variants.js";
import {
  MULTILINGUAL_LANGUAGE_PROFILES,
  type LanguageSurfaceProfile
} from "./multilingual-surface-analysis.js";
import type { CorpusLanguage } from "./multilingual-corpus-readiness.js";

export const MULTILINGUAL_LOCALE_REVIEW_CATALOG_VERSION = "0.1.0";

export type LocaleReviewScopeKind = "base" | "script" | "region" | "language-alias";
export type LocaleReviewStatus = "draft-unreviewed";

export interface MultilingualLocaleReviewProfile {
  /** Grupo de idioma usado por el contrato de corpus de Área 3. */
  readonly corpusLanguage: CorpusLanguage;
  /** Primer subtag BCP 47 literal; nb/nn se conservan aunque agrupen bajo no. */
  readonly languageSubtag: string;
  readonly variantTag: string;
  readonly scopeKind: LocaleReviewScopeKind;
  readonly scriptSubtag: string | null;
  readonly regionSubtag: string | null;
  readonly expectedScripts: LanguageSurfaceProfile["expectedScripts"];
  readonly direction: LanguageSurfaceProfile["direction"];
  readonly tokenizationModel: LanguageSurfaceProfile["tokenization"];
  readonly status: LocaleReviewStatus;
  readonly guidelineVersion: string;
  readonly requiredIndependentReviewers: 2;
  readonly requiresDistinctAdjudicator: true;
  readonly regionalNormsApproved: false;
  readonly notes: readonly string[];
}

const REVIEW_NOTES = Object.freeze([
  "No inferir normas regionales por el código BCP 47: documentar evidencia y consultar especialistas competentes.",
  "Registrar léxico, ortotipografía, morfosintaxis, tratamientos y convenciones editoriales solo cuando estén respaldados por una directriz aprobada para esta variante.",
  "Conservar alternancia de escrituras, nombres propios, préstamos, diacríticos y caracteres de formato; evaluar cada caso en contexto.",
  "Registrar desacuerdos y abstenciones; no convertir este perfil técnico en una etiqueta gold."
]);

function classifyTag(
  corpusLanguage: CorpusLanguage,
  tag: string
): Pick<MultilingualLocaleReviewProfile, "languageSubtag" | "scopeKind" | "scriptSubtag" | "regionSubtag"> {
  const parts = tag.split("-");
  const languageSubtag = parts[0] ?? corpusLanguage;
  const remainder = parts.slice(1);
  const scriptSubtag = remainder.find(part => /^[A-Za-z]{4}$/u.test(part)) ?? null;
  const regionSubtag = remainder.find(part => /^(?:[A-Za-z]{2}|[0-9]{3})$/u.test(part)) ?? null;
  const aliases = corpusLanguage === "no" && (languageSubtag === "nb" || languageSubtag === "nn");
  const scopeKind = aliases
    ? "language-alias"
    : scriptSubtag
      ? "script"
      : regionSubtag
        ? "region"
        : "base";
  return { languageSubtag, scopeKind, scriptSubtag, regionSubtag };
}

function buildCatalog(): Readonly<Record<string, MultilingualLocaleReviewProfile>> {
  const profiles: Record<string, MultilingualLocaleReviewProfile> = {};
  for (const [language, tags] of Object.entries(TARGET_CORPUS_VARIANT_TAGS_BY_LANGUAGE) as [CorpusLanguage, readonly string[]][]) {
    const base = MULTILINGUAL_LANGUAGE_PROFILES[language];
    for (const variantTag of tags) {
      const tagParts = classifyTag(language, variantTag);
      profiles[variantTag] = Object.freeze({
        corpusLanguage: language,
        ...tagParts,
        variantTag,
        expectedScripts: base.expectedScripts,
        direction: base.direction,
        tokenizationModel: base.tokenization,
        status: "draft-unreviewed",
        guidelineVersion: "0.1.0",
        requiredIndependentReviewers: 2,
        requiresDistinctAdjudicator: true,
        regionalNormsApproved: false,
        notes: REVIEW_NOTES
      });
    }
  }
  return Object.freeze(profiles);
}

/**
 * Catálogo técnico de revisión para cada etiqueta target. Hereda solo metadatos
 * de escritura/orientación/tokenización; no inventa ni aprueba normas locales.
 */
export const MULTILINGUAL_LOCALE_REVIEW_PROFILES = buildCatalog();
export const MULTILINGUAL_LOCALE_REVIEW_PROFILE_COUNT =
  Object.keys(MULTILINGUAL_LOCALE_REVIEW_PROFILES).length;

export function getMultilingualLocaleReviewProfile(
  variantTag: string
): MultilingualLocaleReviewProfile | null {
  if (typeof variantTag !== "string") return null;
  return MULTILINGUAL_LOCALE_REVIEW_PROFILES[variantTag] ?? null;
}

export function listMultilingualLocaleReviewProfiles(
  language?: CorpusLanguage
): readonly MultilingualLocaleReviewProfile[] {
  const profiles = Object.values(MULTILINGUAL_LOCALE_REVIEW_PROFILES);
  return Object.freeze(language
    ? profiles.filter(profile => profile.corpusLanguage === language)
    : [...profiles]);
}

export function assertMultilingualLocaleReviewCatalogIntegrity(): void {
  const expected = Object.values(TARGET_CORPUS_VARIANT_TAGS_BY_LANGUAGE).flat();
  const actual = Object.keys(MULTILINGUAL_LOCALE_REVIEW_PROFILES);
  if (actual.length !== 97 || new Set(actual).size !== 97 ||
      expected.length !== actual.length || expected.some(tag => !Object.hasOwn(MULTILINGUAL_LOCALE_REVIEW_PROFILES, tag))) {
    throw new Error("El catálogo de revisión debe corresponder exactamente a las 97 variantes target.");
  }
  for (const profile of Object.values(MULTILINGUAL_LOCALE_REVIEW_PROFILES)) {
    if (profile.status !== "draft-unreviewed" || profile.regionalNormsApproved ||
        profile.requiredIndependentReviewers !== 2 || !profile.requiresDistinctAdjudicator) {
      throw new Error("Un perfil regional no puede declararse aprobado sin revisión humana independiente.");
    }
  }
}
