/**
 * LNG-002: versioned declarative runtime profiles for catalogued languages.
 * Profile metadata makes current policies and gaps explicit; it is not a detector.
 */
import { LANGUAGE_CATALOG, resolveLanguageTag } from "./language-catalog.js";
import { LANGUAGE_PUNCTUATION_VARIANT_POLICIES } from "./language-punctuation-policy.js";
import type { CataloguedLanguageCode, LanguageCatalogEntry, LanguageTagResolution } from "./language-catalog.js";
import type { UnicodeScriptCode, ScriptDirection } from "./unicode-script-profile.js";

export const LANGUAGE_RUNTIME_PROFILE_VERSION = "1.3.1" as const;
export const LANGUAGE_RUNTIME_PROFILE_EXPECTED_COUNT = 30;

export type LanguageSegmentationNeed =
  | "whitespace-aware-word-boundaries"
  | "dictionary-or-statistical-word-segmentation"
  | "mixed-script-run-segmentation"
  | "bidi-aware-logical-order"
  | "locale-specific-sentence-boundaries"
  | "locale-specific-abbreviation-rules"
  | "script-specific-punctuation";

export interface LanguageRuntimeProfile {
  readonly schemaVersion: typeof LANGUAGE_RUNTIME_PROFILE_VERSION;
  readonly profileId: string;
  readonly baseLanguage: CataloguedLanguageCode;
  readonly nameEs: string;
  readonly nativeName: string;
  readonly knownLocaleTags: readonly string[];
  readonly scripts: readonly UnicodeScriptCode[];
  readonly defaultDirection: ScriptDirection;
  readonly normalization: {
    readonly state: "partial-generic";
    readonly sourceMutation: "never";
    readonly reversibleProjectionForms: readonly ("NFC" | "NFD")[];
    readonly offsetMapModule: "reversible-unicode-normalization";
    readonly graphemeAuditModule: "unicode-grapheme-audit";
    readonly localeSpecificRules: "not-implemented";
  };
  readonly segmentation: {
    readonly structuralBlocks: {
      readonly state: "implemented-generic";
      readonly module: "structural-segmenter";
      readonly formats: readonly ("txt" | "md")[];
    };
    readonly words: "project-orthographic-candidate-segmentation" | "project-owned-unclassified-until-approved-lexicon";
    readonly sentences: "project-punctuation-candidate-segmentation";
    readonly clauses: "not-implemented";
    readonly dialogue: "not-implemented";
    readonly requiredValidation: readonly LanguageSegmentationNeed[];
  };
  readonly punctuation: {
    readonly state: "candidate-rules-preserve-source";
    readonly localeRules: "base-language-candidate-rules" | "base-language-plus-selected-variant-candidate-rules";
    readonly variantSpecificCandidateTags: readonly string[];
    readonly sourceMutation: "never";
    readonly normalization: "no-substitution";
  };
  readonly transliteration: {
    readonly state: "not-implemented";
    readonly schemes: readonly string[];
    readonly reversible: "not-validated";
  };
  readonly typography: {
    readonly scripts: readonly UnicodeScriptCode[];
    readonly defaultDirection: ScriptDirection;
    readonly blockDirectionProfile: "partial-generic";
    readonly lineBreaking: "not-validated";
    readonly fontMetrics: "host-provided";
    readonly visualOrderReconstruction: "not-implemented";
  };
  readonly resources: {
    readonly state: "no-resources-registered";
    readonly resourceIds: readonly string[];
    readonly thirdPartyDependencies: "none";
    readonly licenceReview: "not-applicable-until-resource-added";
    readonly checksumPolicy: "required-before-resource-registration";
  };
  readonly readiness: "technical-candidate-runtime-unvalidated";
  readonly limitations: readonly string[];
}

export type LanguageRuntimeProfileResolution =
  | {
      readonly status: "resolved";
      readonly requestedTag: string;
      readonly canonicalTag: string;
      readonly baseLanguage: CataloguedLanguageCode;
      readonly isVariant: boolean;
      readonly profile: LanguageRuntimeProfile;
    }
  | {
      readonly status: "not-resolved";
      readonly resolution: Exclude<LanguageTagResolution, { readonly status: "catalogued" }>;
    };

function freezeArray<T>(values: readonly T[]): readonly T[] {
  return Object.freeze([...values]);
}

function requiredSegmentationValidation(entry: LanguageCatalogEntry): readonly LanguageSegmentationNeed[] {
  const needs: LanguageSegmentationNeed[] = [
    "locale-specific-sentence-boundaries",
    "locale-specific-abbreviation-rules",
    "script-specific-punctuation"
  ];
  if (entry.tag === "vi" || entry.scripts.some((script) => ["Hani", "Hira", "Kana", "Hang", "Thai"].includes(script))) {
    needs.push("dictionary-or-statistical-word-segmentation");
  } else {
    needs.push("whitespace-aware-word-boundaries");
  }
  if (entry.scripts.length > 1) needs.push("mixed-script-run-segmentation");
  if (entry.defaultDirection === "rtl") needs.push("bidi-aware-logical-order");
  return freezeArray(needs);
}

function buildProfile(entry: LanguageCatalogEntry): LanguageRuntimeProfile {
  const scripts = freezeArray(entry.scripts);
  const variantSpecificCandidateTags = freezeArray(
    LANGUAGE_PUNCTUATION_VARIANT_POLICIES
      .filter((policy) => policy.baseLanguage === entry.tag && policy.variantTag !== undefined)
      .map((policy) => policy.variantTag as string)
  );
  return Object.freeze({
    schemaVersion: LANGUAGE_RUNTIME_PROFILE_VERSION,
    profileId: `language-runtime:${entry.tag}:${LANGUAGE_RUNTIME_PROFILE_VERSION}`,
    baseLanguage: entry.tag,
    nameEs: entry.nameEs,
    nativeName: entry.nativeName,
    knownLocaleTags: freezeArray([entry.tag, ...entry.variants]),
    scripts,
    defaultDirection: entry.defaultDirection,
    normalization: Object.freeze({
      state: "partial-generic",
      sourceMutation: "never",
      reversibleProjectionForms: freezeArray(["NFC", "NFD"] as const),
      offsetMapModule: "reversible-unicode-normalization",
      graphemeAuditModule: "unicode-grapheme-audit",
      localeSpecificRules: "not-implemented"
    }),
    segmentation: Object.freeze({
      structuralBlocks: Object.freeze({
        state: "implemented-generic",
        module: "structural-segmenter",
        formats: freezeArray(["txt", "md"] as const)
      }),
      words: ["zh", "ja", "th", "vi"].includes(entry.tag)
        ? "project-owned-unclassified-until-approved-lexicon"
        : "project-orthographic-candidate-segmentation",
      sentences: "project-punctuation-candidate-segmentation",
      clauses: "not-implemented",
      dialogue: "not-implemented",
      requiredValidation: requiredSegmentationValidation(entry)
    }),
    punctuation: Object.freeze({
      state: "candidate-rules-preserve-source",
      localeRules: variantSpecificCandidateTags.length > 0
        ? "base-language-plus-selected-variant-candidate-rules"
        : "base-language-candidate-rules",
      variantSpecificCandidateTags,
      sourceMutation: "never",
      normalization: "no-substitution"
    }),
    transliteration: Object.freeze({
      state: "not-implemented",
      schemes: freezeArray([]),
      reversible: "not-validated"
    }),
    typography: Object.freeze({
      scripts,
      defaultDirection: entry.defaultDirection,
      blockDirectionProfile: "partial-generic",
      lineBreaking: "not-validated",
      fontMetrics: "host-provided",
      visualOrderReconstruction: "not-implemented"
    }),
    resources: Object.freeze({
      state: "no-resources-registered",
      resourceIds: freezeArray([]),
      thirdPartyDependencies: "none",
      licenceReview: "not-applicable-until-resource-added",
      checksumPolicy: "required-before-resource-registration"
    }),
    readiness: "technical-candidate-runtime-unvalidated",
    limitations: freezeArray([
      "El perfil registra políticas y brechas; no detecta idioma ni variante a partir del texto.",
      "Las palabras usan reglas ortográficas propias por espacios/signos en 26 idiomas; zh, ja, th y vi requieren léxico propio aprobado para la variante exacta y permanecen parcial/no clasificadas donde falte cobertura. No se delega en ICU/CLDR y no hay análisis morfológico, de clíticos ni de compuestos.",
      "Las oraciones se separan mediante límites candidatos propios derivados de puntuación; las reglas todavía requieren validación lingüística por idioma y variante.",
      "Las señales de puntuación usan reglas candidatas por idioma base; los tags de variantSpecificCandidateTags añaden un candidato numérico propio y el resto de las variantes hereda el perfil base.",
      "Las proyecciones NFC/NFD son derivadas y reversibles; nunca se sustituye el texto fuente.",
      "La puntuación se conserva literalmente: analizar señales no reescribe ni normaliza el texto.",
      "No hay recursos léxicos, morfológicos, de transliteración ni tipográficos registrados.",
      "La escritura/dirección son metadatos de referencia; cada bloque mixto debe analizarse por separado."
    ])
  });
}

export const LANGUAGE_RUNTIME_PROFILES: readonly LanguageRuntimeProfile[] = Object.freeze(
  LANGUAGE_CATALOG.map(buildProfile)
);

const PROFILE_BY_BASE = new Map<CataloguedLanguageCode, LanguageRuntimeProfile>(
  LANGUAGE_RUNTIME_PROFILES.map((profile) => [profile.baseLanguage, profile])
);

/** Returns the 30 immutable base profiles; none is marked operationally validated. */
export function listLanguageRuntimeProfiles(): readonly LanguageRuntimeProfile[] {
  return LANGUAGE_RUNTIME_PROFILES;
}

/** Resolves a BCP 47 tag through LNG-001; the base profile lists exact regional punctuation candidates. */
export function resolveLanguageRuntimeProfile(input: unknown): LanguageRuntimeProfileResolution {
  const resolution = resolveLanguageTag(input);
  if (resolution.status !== "catalogued") return { status: "not-resolved", resolution };
  const profile = PROFILE_BY_BASE.get(resolution.baseLanguage);
  if (!profile) throw new Error("No existe un perfil runtime para el idioma catalogado.");
  return {
    status: "resolved",
    requestedTag: resolution.requestedTag,
    canonicalTag: resolution.canonicalTag,
    baseLanguage: resolution.baseLanguage,
    isVariant: resolution.isVariant,
    profile
  };
}
