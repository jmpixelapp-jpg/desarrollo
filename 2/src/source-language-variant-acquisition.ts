import type { NarrativeLanguageCode } from "./source-surface-observations.js";
import { assessDeclaredSourceLanguageOrthographicEvidence } from "./source-language-orthographic-evidence.js";

export const SOURCE_LANGUAGE_VARIANT_ACQUISITION_VERSION = "0.2.0" as const;
export const SOURCE_LANGUAGE_VARIANT_MIN_DISTINCT_CONTRAST_PAIRS = 2 as const;

export type SourceLanguageVariantKind =
  | "base"
  | "script"
  | "region"
  | "script-and-region"
  | "language-alias"
  | "language-alias-and-region";

export type SourceLanguageVariantRuleCoverage =
  | "project-authored-script-specific-rules"
  | "base-language-rules-only";

export type SourceLanguageVariantAssessmentStatus =
  | "consistent"
  | "mismatch"
  | "mixed"
  | "unverifiable"
  | "not-applicable"
  | "not-profiled";

export type ChineseOrthographyExpectation = "simplified" | "traditional" | null;
export type ChineseOrthographyObserved = "simplified" | "traditional" | "mixed" | "none";

export interface SourceLanguageVariantProfile {
  readonly version: typeof SOURCE_LANGUAGE_VARIANT_ACQUISITION_VERSION;
  readonly baseLanguage: NarrativeLanguageCode;
  readonly languageTag: string;
  readonly primaryLanguageSubtag: string;
  readonly scriptSubtag: string | null;
  readonly regionSubtag: string | null;
  readonly variantKind: SourceLanguageVariantKind;
  readonly ruleCoverage: SourceLanguageVariantRuleCoverage;
  readonly ruleSetId: string | null;
  readonly expectedChineseOrthography: ChineseOrthographyExpectation;
  readonly regionalRulesStatus: "implemented-limited-signal-set" | "not-yet-profiled";
  readonly warning: string | null;
}

export interface SourceLanguageVariantAssessment {
  readonly profile: SourceLanguageVariantProfile;
  readonly baseLanguageOrthographicEvidence: ReturnType<typeof assessDeclaredSourceLanguageOrthographicEvidence>;
  readonly status: SourceLanguageVariantAssessmentStatus;
  readonly observedChineseOrthography: ChineseOrthographyObserved;
  readonly observedMarkerCount: number;
  /** Number of distinct simplified/traditional character pairs observed; repeated copies count once. */
  readonly distinctContrastPairCount: number;
  readonly matchingMarkerCount: number;
  readonly contraryMarkerCount: number;
  readonly mixedEvidence: boolean;
}

interface ChineseOrthographyPair {
  readonly simplified: string;
  readonly traditional: string;
}

/**
 * Small, project-authored diagnostic contrast set. It is deliberately not a
 * converter, dictionary, corpus, or complete Simplified/Traditional mapping.
 * Each character is counted only as an orthographic signal; source text is
 * never rewritten and no external lexicon/runtime is consulted.
 */
const CHINESE_ORTHOGRAPHY_PAIRS: readonly ChineseOrthographyPair[] = Object.freeze([
  { simplified: "汉", traditional: "漢" },
  { simplified: "语", traditional: "語" },
  { simplified: "车", traditional: "車" },
  { simplified: "门", traditional: "門" },
  { simplified: "学", traditional: "學" },
  { simplified: "习", traditional: "習" },
  { simplified: "体", traditional: "體" },
  { simplified: "国", traditional: "國" },
  { simplified: "爱", traditional: "愛" },
  { simplified: "时", traditional: "時" },
  { simplified: "间", traditional: "間" },
  { simplified: "东", traditional: "東" },
  { simplified: "风", traditional: "風" },
  { simplified: "云", traditional: "雲" },
  { simplified: "电", traditional: "電" },
  { simplified: "脑", traditional: "腦" },
  { simplified: "话", traditional: "話" },
  { simplified: "读", traditional: "讀" },
  { simplified: "写", traditional: "寫" },
  { simplified: "见", traditional: "見" },
  { simplified: "听", traditional: "聽" },
  { simplified: "开", traditional: "開" },
  { simplified: "关", traditional: "關" },
  { simplified: "长", traditional: "長" },
  { simplified: "万", traditional: "萬" },
  { simplified: "为", traditional: "為" },
  { simplified: "这", traditional: "這" },
  { simplified: "个", traditional: "個" },
  { simplified: "们", traditional: "們" },
  { simplified: "来", traditional: "來" },
  { simplified: "书", traditional: "書" },
  { simplified: "亲", traditional: "親" },
  { simplified: "头", traditional: "頭" },
  { simplified: "马", traditional: "馬" },
  { simplified: "鱼", traditional: "魚" },
  { simplified: "鸟", traditional: "鳥" },
  { simplified: "龙", traditional: "龍" },
  { simplified: "园", traditional: "園" },
  { simplified: "乐", traditional: "樂" },
  { simplified: "医", traditional: "醫" },
  { simplified: "药", traditional: "藥" },
  { simplified: "实", traditional: "實" },
  { simplified: "现", traditional: "現" },
  { simplified: "进", traditional: "進" },
  { simplified: "过", traditional: "過" },
  { simplified: "还", traditional: "還" },
  { simplified: "让", traditional: "讓" },
  { simplified: "对", traditional: "對" }
]);

const SIMPLIFIED_MARKER_PAIR_INDEX = new Map(CHINESE_ORTHOGRAPHY_PAIRS.map((pair, index) => [pair.simplified, index]));
const TRADITIONAL_MARKER_PAIR_INDEX = new Map(CHINESE_ORTHOGRAPHY_PAIRS.map((pair, index) => [pair.traditional, index]));

const LANGUAGE_ALIASES: Readonly<Record<string, NarrativeLanguageCode>> = Object.freeze({
  nb: "no",
  nn: "no"
});

function parseLanguageTag(languageTag: string): {
  readonly primary: string;
  readonly script: string | null;
  readonly region: string | null;
} {
  if (typeof languageTag !== "string" || languageTag.length === 0 ||
      languageTag.trim() !== languageTag || languageTag.length > 128 ||
      !/^[A-Za-z]{2,3}(?:-[A-Za-z0-9]{2,8})*$/u.test(languageTag)) {
    throw new TypeError("languageTag no es un tag BCP 47 sintácticamente válido.");
  }
  const parts = languageTag.split("-");
  const primary = parts[0]!.toLowerCase();
  const script = parts.slice(1).find(part => /^[A-Za-z]{4}$/u.test(part)) ?? null;
  const region = parts.slice(1).find(part => /^(?:[A-Za-z]{2}|[0-9]{3})$/u.test(part)) ?? null;
  return Object.freeze({
    primary,
    script: script === null ? null : script[0]!.toUpperCase() + script.slice(1).toLowerCase(),
    region: region === null ? null : region.toUpperCase()
  });
}

function isLanguageAlias(baseLanguage: NarrativeLanguageCode, primary: string): boolean {
  if (primary === baseLanguage) return false;
  return LANGUAGE_ALIASES[primary] === baseLanguage;
}

function expectedChineseOrthography(
  baseLanguage: NarrativeLanguageCode,
  scriptSubtag: string | null,
  regionSubtag: string | null
): ChineseOrthographyExpectation {
  if (baseLanguage !== "zh") return null;
  if (scriptSubtag === "Hans") return "simplified";
  if (scriptSubtag === "Hant") return "traditional";
  if (scriptSubtag !== null) return null;
  if (regionSubtag === "CN") return "simplified";
  if (regionSubtag === "TW" || regionSubtag === "HK") return "traditional";
  return null;
}

export function resolveSourceLanguageVariantProfile(
  baseLanguageValue: NarrativeLanguageCode,
  languageTag: string
): SourceLanguageVariantProfile {
  const { primary, script, region } = parseLanguageTag(languageTag);
  const isAlias = isLanguageAlias(baseLanguageValue, primary);
  if (primary !== baseLanguageValue && !isAlias) {
    throw new Error("languageTag no pertenece al idioma base declarado.");
  }

  const expected = expectedChineseOrthography(baseLanguageValue, script, region);
  const hasScript = script !== null;
  const hasRegion = region !== null;
  const variantKind: SourceLanguageVariantKind = isAlias
    ? hasRegion ? "language-alias-and-region" : "language-alias"
    : hasScript && hasRegion ? "script-and-region"
      : hasScript ? "script"
        : hasRegion ? "region" : "base";

  if (baseLanguageValue === "zh" && expected !== null) {
    return Object.freeze({
      version: SOURCE_LANGUAGE_VARIANT_ACQUISITION_VERSION,
      baseLanguage: baseLanguageValue,
      languageTag,
      primaryLanguageSubtag: primary,
      scriptSubtag: script,
      regionSubtag: region,
      variantKind,
      ruleCoverage: "project-authored-script-specific-rules",
      ruleSetId: "zh-hans-hant-contrast-set-v1",
      expectedChineseOrthography: expected,
      regionalRulesStatus: "implemented-limited-signal-set",
      warning: "El contraste simplificado/tradicional usa un conjunto interno limitado y exige dos pares distintos; no convierte texto ni valida por completo la norma regional."
    });
  }

  return Object.freeze({
    version: SOURCE_LANGUAGE_VARIANT_ACQUISITION_VERSION,
    baseLanguage: baseLanguageValue,
    languageTag,
    primaryLanguageSubtag: primary,
    scriptSubtag: script,
    regionSubtag: region,
    variantKind,
    ruleCoverage: "base-language-rules-only",
    ruleSetId: null,
    expectedChineseOrthography: null,
    regionalRulesStatus: "not-yet-profiled",
    warning: isAlias
      ? "El tag usa un alias de idioma relacionado; se mantiene el perfil del idioma base y no se afirman reglas propias de la variante."
      : languageTag === baseLanguageValue
        ? "El tag base no define una variante regional adicional."
        : "La variante está registrada, pero aún no tiene reglas regionales propias respaldadas por pruebas; se aplica el perfil del idioma base."
  });
}

export function assessSourceLanguageVariant(
  baseLanguage: NarrativeLanguageCode,
  languageTag: string,
  text: string
): SourceLanguageVariantAssessment {
  if (typeof text !== "string") throw new TypeError("text debe ser una cadena.");
  const profile = resolveSourceLanguageVariantProfile(baseLanguage, languageTag);
  const baseLanguageOrthographicEvidence = assessDeclaredSourceLanguageOrthographicEvidence(baseLanguage, text);
  const expected = profile.expectedChineseOrthography;
  if (expected === null) {
    return Object.freeze({
      profile,
      baseLanguageOrthographicEvidence,
      status: profile.variantKind === "base"
        ? "not-applicable"
        : "not-profiled",
      observedChineseOrthography: "none",
      observedMarkerCount: 0,
      distinctContrastPairCount: 0,
      matchingMarkerCount: 0,
      contraryMarkerCount: 0,
      mixedEvidence: false
    });
  }

  let simplifiedCount = 0;
  let traditionalCount = 0;
  const observedContrastPairs = new Set<number>();
  for (const character of text) {
    const simplifiedPairIndex = SIMPLIFIED_MARKER_PAIR_INDEX.get(character);
    if (simplifiedPairIndex !== undefined) {
      simplifiedCount += 1;
      observedContrastPairs.add(simplifiedPairIndex);
    }
    const traditionalPairIndex = TRADITIONAL_MARKER_PAIR_INDEX.get(character);
    if (traditionalPairIndex !== undefined) {
      traditionalCount += 1;
      observedContrastPairs.add(traditionalPairIndex);
    }
  }
  const observedMarkerCount = simplifiedCount + traditionalCount;
  const distinctContrastPairCount = observedContrastPairs.size;
  const observedChineseOrthography: ChineseOrthographyObserved =
    simplifiedCount > 0 && traditionalCount > 0 ? "mixed"
      : simplifiedCount > 0 ? "simplified"
        : traditionalCount > 0 ? "traditional" : "none";
  const matchingMarkerCount = expected === "simplified" ? simplifiedCount : traditionalCount;
  const contraryMarkerCount = expected === "simplified" ? traditionalCount : simplifiedCount;
  const mixedEvidence = simplifiedCount > 0 && traditionalCount > 0;
  // One glyph (even repeated many times) can come from a name, quotation or
  // short sample. Require two different contrast pairs before classifying.
  const status: SourceLanguageVariantAssessmentStatus =
    distinctContrastPairCount < SOURCE_LANGUAGE_VARIANT_MIN_DISTINCT_CONTRAST_PAIRS
      ? "unverifiable"
      : mixedEvidence ? "mixed"
        : contraryMarkerCount > 0 ? "mismatch"
          : matchingMarkerCount > 0 ? "consistent" : "unverifiable";

  return Object.freeze({
    profile,
    baseLanguageOrthographicEvidence,
    status,
    observedChineseOrthography,
    observedMarkerCount,
    distinctContrastPairCount,
    matchingMarkerCount,
    contraryMarkerCount,
    mixedEvidence
  });
}
