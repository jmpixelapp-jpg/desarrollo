import { foldUnicodeCase } from "./unicode-case-fold.js";
import { isUnicodeDecimalDigitCodePoint } from "./unicode-decimal-digit.js";
import { containsUnicodeMark, isUnicodeLetterMarkNumberCodePoint, isUnicodePunctuationCodePoint, isUnicodeWhiteSpaceCodePoint } from "./unicode-text-properties.js";
/**
 * First-party, locale-scoped punctuation signals for the 30 project languages.
 *
 * This is a conservative candidate annotator, not a formatter or a complete
 * sentence parser. It never rewrites source text and emits absolute UTF-16 spans.
 */
import { resolveLanguageTag } from "./language-catalog.js";

export const LANGUAGE_PUNCTUATION_ANALYSIS_SCHEMA_VERSION = "1.1.0" as const;
export const LANGUAGE_PUNCTUATION_POLICY_VERSION = "0.2.8" as const;
export const MAX_LANGUAGE_PUNCTUATION_TEXT_UNITS = 1024 * 1024;
export const MAX_LANGUAGE_PUNCTUATION_SIGNALS = 50_000;

export type LanguagePunctuationSignalKind =
  | "sentence-terminal"
  | "question-mark"
  | "exclamation-mark"
  | "opening-delimiter"
  | "closing-delimiter"
  | "clause-separator"
  | "pause-or-abbreviation"
  | "other-punctuation"
  | "decimal-separator"
  | "numeric-group-separator";

export interface LanguagePunctuationSignal {
  readonly index: number;
  readonly text: string;
  readonly startUtf16: number;
  readonly endUtf16: number;
  readonly kind: LanguagePunctuationSignalKind;
  readonly sentenceBoundaryCandidate: boolean;
  readonly suppressionReason?: "known-abbreviation" | "decimal-number" | "numeric-number-format" | "missing-boundary-spacing";
}
export interface LanguagePunctuationAnalysisInput {
  readonly projectId: string;
  readonly documentId: string;
  readonly revision: number;
  readonly blockId: string;
  readonly startUtf16: number;
  readonly text: string;
  readonly languageTag: string;
  readonly limits?: { readonly maxTextUnits?: number; readonly maxSignals?: number };
}
export interface LanguagePunctuationDelimiterSpan {
  readonly text: string;
  readonly startUtf16: number;
  readonly endUtf16: number;
}
export interface LanguagePunctuationDelimiterAudit {
  readonly supportedPairTypes: number;
  readonly matchedPairCount: number;
  readonly unmatchedOpeningDelimiters: readonly LanguagePunctuationDelimiterSpan[];
  readonly unmatchedClosingDelimiters: readonly LanguagePunctuationDelimiterSpan[];
  readonly balanced: boolean;
}

export interface LanguagePunctuationAnalysisComplete {
  readonly schemaVersion: typeof LANGUAGE_PUNCTUATION_ANALYSIS_SCHEMA_VERSION;
  readonly policyVersion: typeof LANGUAGE_PUNCTUATION_POLICY_VERSION;
  readonly operation: "analyze-language-punctuation";
  readonly status: "complete";
  readonly source: {
    readonly projectId: string;
    readonly documentId: string;
    readonly revision: number;
    readonly blockId: string;
    readonly startUtf16: number;
    readonly endUtf16: number;
    readonly textLengthUtf16: number;
  };
  readonly language: {
    readonly requestedTag: string;
    readonly canonicalTag: string;
    readonly baseLanguage: string;
    readonly isVariant: boolean;
  };
  readonly policyStatus: "candidate-project-rules";
  readonly localePolicyScope: "base-language-native" | "base-language-inherited" | "variant-specific-candidate";
  readonly regionalVariantRulesApplied: boolean;
  readonly signals: readonly LanguagePunctuationSignal[];
  readonly counts: Readonly<Record<LanguagePunctuationSignalKind, number>>;
  readonly delimiterAudit: LanguagePunctuationDelimiterAudit;
  readonly limitations: readonly string[];
}
export interface LanguagePunctuationAnalysisFailure {
  readonly schemaVersion: typeof LANGUAGE_PUNCTUATION_ANALYSIS_SCHEMA_VERSION;
  readonly policyVersion: typeof LANGUAGE_PUNCTUATION_POLICY_VERSION;
  readonly operation: "analyze-language-punctuation";
  readonly status: "rejected";
  readonly source: null;
  readonly error: { readonly code: string; readonly message: string; readonly offsetUtf16?: number };
}
export type LanguagePunctuationAnalysisResult =
  | LanguagePunctuationAnalysisComplete
  | LanguagePunctuationAnalysisFailure;

export interface LanguagePunctuationPolicy {
  readonly baseLanguage: string;
  /** Exact catalogued BCP 47 variant; absent on a base-language policy. */
  readonly variantTag?: string;
  readonly sentenceTerminators: readonly string[];
  readonly questionMarks: readonly string[];
  readonly exclamationMarks: readonly string[];
  readonly clauseSeparators: readonly string[];
  readonly openingDelimiters: readonly string[];
  readonly closingDelimiters: readonly string[];
  readonly pauseOrAbbreviation: readonly string[];
  readonly abbreviations: readonly string[];
  readonly decimalSeparators: readonly string[];
  readonly groupingSeparators: readonly string[];
  readonly sentenceBoundaryWithoutWhitespace: boolean;
}
const COMMON_OPEN = ["(", "[", "{", "«", "“", "‘"];
const COMMON_CLOSE = [")", "]", "}", "»", "”", "’"];
/** Straight quotation marks recognized only as suffixes after sentence terminals. */
export const SENTENCE_BOUNDARY_QUOTE_CLOSERS: readonly string[] = Object.freeze(["\u0022", "\u0027"]);
const DECLARED_PAIRED_DELIMITERS = Object.freeze([
  ["(", ")"], ["[", "]"], ["{", "}"],
  ["«", "»"], ["“", "”"], ["‘", "’"],
  ["（", "）"], ["【", "】"], ["《", "》"],
  ["「", "」"], ["『", "』"], ["〈", "〉"],
  ["¿", "?"], ["¡", "!"]
] as const);
const COMMON_END = [".", "!", "?", "…", "‼", "⁇", "⁈", "⁉"];
const COMMON_CLAUSE = [",", ";", ":"];
const COMMON_EXCLAMATION = ["!"];
const COMMON_QUESTION = ["?"];

const ABBREVIATIONS_BY_BASE: Readonly<Record<string, readonly string[]>> = Object.freeze({
  en:["mr","mrs","ms","dr","prof","st","vs","etc","e.g","i.e","a.m","p.m","no"],
  es:["sr","sra","srta","dr","dra","ud","uds","etc","p.ej","núm","pág"],
  fr:["m","mme","mlle","dr","pr","etc","p.ex","nº"],
  de:["z.b","u.a","d.h","dr","prof","usw","nr"],
  ru:["г","ул","д","т.д","т.е","стр"],
  pt:["sr","sra","srta","dr","dra","prof","etc","p.ex","nº"],
  it:["sig","sig.ra","dott","prof","ecc","p.es"],
  ar:["د","أ","م","ص","ج"],
  nl:["dhr","mevr","dr","prof","bijv","enz","nr"],
  hi:["डॉ","श्री","सुश्री"],
  bn:["ডা","ডঃ","মো"],
  ur:["ڈاکٹر","جناب","وغیرہ"],
  tr:["dr","prof","doç","cad","sok","vb"],
  pl:["dr","prof","np","itd","m.in","nr"],
  sv:["t.ex","bl.a","dr","prof","nr","osv"],
  fa:["دکتر","آقای","خانم"],
  id:["jl","dr","prof","sdr","dll","no"],
  vi:["tp","p","q","ts","th","v.v"],
  el:["π.χ","κ.λπ","αρ","κ"],
  he:["ד״ר","גב׳","עמ׳"],
  uk:["р","вул","д","т.д","т.п","ім"],
  ro:["dl","dna","dr","prof","nr","etc"],
  cs:["např","tj","č","str","atd","dr"],
  th:["พ.ศ","ค.ศ","ด.ช","ด.ญ"],
  da:["fx","bl.a","dr","prof","nr"],
  no:["f.eks","bl.a","dr","prof","nr"],
  ta:["டாக்டர்","திரு","திருமதி"]
});
const DECIMAL_SEPARATORS_BY_BASE: Readonly<Record<string, readonly string[]>> = Object.freeze({
  en:["."], zh:[".","．"], es:[","], fr:[","], de:[","], ru:[","], ja:[".","．"],
  pt:[","], it:[","], ar:["٫"], ko:["."], nl:[","], hi:["."], bn:["."], ur:["٫"],
  tr:[","], pl:[","], sv:[","], fa:["٫"], id:[","], vi:[","], el:[","], he:["."],
  uk:[","], ro:[","], cs:[","], th:["."], da:[","], no:[","], ta:["."]
});
const GROUPING_SEPARATORS_BY_BASE: Readonly<Record<string, readonly string[]>> = Object.freeze({
  en:[","], zh:[",","，"], ja:[",","，"], es:["."], fr:[" "," "], de:["."], ru:[" "], pt:["."],
  it:["."], ar:["٬"], ko:[","], nl:["."], hi:[","], bn:[","], ur:["٬"], tr:["."],
  pl:[" "], sv:[" "], fa:["٬"], id:["."], vi:["."], el:["."], he:[","], uk:[" "],
  ro:["."], cs:[" "], th:[","], da:["."], no:[" "], ta:[","]
});
const NO_SPACE_SENTENCE_BOUNDARIES = new Set(["zh","ja","th"]);

function policy(
  baseLanguage: string,
  extra: Partial<Omit<LanguagePunctuationPolicy, "baseLanguage">> = {}
): LanguagePunctuationPolicy {
  return Object.freeze({
    baseLanguage,
    ...(extra.variantTag === undefined ? {} : { variantTag: extra.variantTag }),
    sentenceTerminators: Object.freeze([...(extra.sentenceTerminators ?? COMMON_END)]),
    questionMarks: Object.freeze([...(extra.questionMarks ?? COMMON_QUESTION)]),
    exclamationMarks: Object.freeze([...(extra.exclamationMarks ?? COMMON_EXCLAMATION)]),
    clauseSeparators: Object.freeze([...(extra.clauseSeparators ?? COMMON_CLAUSE)]),
    openingDelimiters: Object.freeze([...(extra.openingDelimiters ?? COMMON_OPEN)]),
    closingDelimiters: Object.freeze([...(extra.closingDelimiters ?? COMMON_CLOSE)]),
    pauseOrAbbreviation: Object.freeze([...(extra.pauseOrAbbreviation ?? [])]),
    abbreviations: Object.freeze([...(extra.abbreviations ?? ABBREVIATIONS_BY_BASE[baseLanguage] ?? [])]),
    decimalSeparators: Object.freeze([...(extra.decimalSeparators ?? DECIMAL_SEPARATORS_BY_BASE[baseLanguage] ?? ["."])]),
    groupingSeparators: Object.freeze([...(extra.groupingSeparators ?? GROUPING_SEPARATORS_BY_BASE[baseLanguage] ?? [","])]),
    sentenceBoundaryWithoutWhitespace: extra.sentenceBoundaryWithoutWhitespace ?? NO_SPACE_SENTENCE_BOUNDARIES.has(baseLanguage)
  });
}

/** Exactly one explicit rule record exists for each project base language. */
export const LANGUAGE_PUNCTUATION_POLICIES: readonly LanguagePunctuationPolicy[] = Object.freeze([
  policy("en"),
  policy("zh", {
    sentenceTerminators: ["。", "！", "？", "．", "…"],
    questionMarks: ["？"],
    exclamationMarks: ["！"],
    clauseSeparators: ["，", "、", "；", "："],
    openingDelimiters: ["（", "【", "《", "「", "『", "“", "‘"],
    closingDelimiters: ["）", "】", "》", "」", "』", "”", "’"]
  }),
  policy("es", {
    openingDelimiters: [...COMMON_OPEN, "¿", "¡"],
    closingDelimiters: [...COMMON_CLOSE]
  }),
  policy("fr"),
  policy("de"),
  policy("ru"),
  policy("ja", {
    sentenceTerminators: ["。", "！", "？", "…"],
    questionMarks: ["？"],
    exclamationMarks: ["！"],
    clauseSeparators: ["、", "，", "；", "："],
    openingDelimiters: ["（", "【", "「", "『", "《", "“", "‘"],
    closingDelimiters: ["）", "】", "」", "』", "》", "”", "’"]
  }),
  policy("pt", { openingDelimiters: [...COMMON_OPEN, "¿", "¡"] }),
  policy("it"),
  policy("ar", {
    sentenceTerminators: [".", "!", "؟", "…"],
    questionMarks: ["؟"],
    exclamationMarks: ["!"],
    clauseSeparators: ["،", "؛", ":", ","],
    openingDelimiters: [...COMMON_OPEN, "«"],
    closingDelimiters: [...COMMON_CLOSE, "»"]
  }),
  policy("ko", {
    sentenceTerminators: [".", "!", "?", "。", "！", "？", "…"],
    questionMarks: ["?", "？"],
    exclamationMarks: ["!", "！"],
    clauseSeparators: [",", "，", "、", ";", ":", "；", "："],
    openingDelimiters: ["(", "[", "{", "「", "『", "【", "〈", "《", "“", "‘"],
    closingDelimiters: [")", "]", "}", "」", "』", "】", "〉", "》", "”", "’"]
  }),
  policy("nl"),
  policy("hi", {
    sentenceTerminators: [".", "!", "?", "।", "॥", "…"],
    questionMarks: ["?"],
    exclamationMarks: ["!"],
    clauseSeparators: [",", ";", ":", "،"],
    openingDelimiters: [...COMMON_OPEN, "「"],
    closingDelimiters: [...COMMON_CLOSE]
  }),
  policy("bn", {
    sentenceTerminators: [".", "!", "?", "।", "॥", "…"],
    questionMarks: ["?"],
    exclamationMarks: ["!"],
    clauseSeparators: [",", ";", ":"]
  }),
  policy("ur", {
    sentenceTerminators: [".", "۔", "!", "؟", "…"],
    questionMarks: ["؟"],
    exclamationMarks: ["!"],
    clauseSeparators: ["،", "؛", ",", ";", ":"]
  }),
  policy("tr"),
  policy("pl"),
  policy("sv"),
  policy("fa", {
    sentenceTerminators: [".", "!", "؟", "…"],
    questionMarks: ["؟"],
    exclamationMarks: ["!"],
    clauseSeparators: ["،", "؛", ",", ";", ":"]
  }),
  policy("id"),
  policy("vi"),
  policy("el", {
    sentenceTerminators: [".", "!", ";", ";", "…"],
    questionMarks: [";", ";"],
    exclamationMarks: ["!"],
    clauseSeparators: [",", "·", ":"]
  }),
  policy("he", {
    sentenceTerminators: [".", "!", "?", "׃", "…"],
    questionMarks: ["?"],
    exclamationMarks: ["!"],
    clauseSeparators: [",", ";", ":"]
  }),
  policy("uk"),
  policy("ro"),
  policy("cs"),
  policy("th", {
    sentenceTerminators: [".", "!", "?", "…"],
    questionMarks: ["?"],
    exclamationMarks: ["!"],
    clauseSeparators: [",", ";", ":"],
    pauseOrAbbreviation: ["ฯ"]
  }),
  policy("da"),
  policy("no"),
  policy("ta", {
    sentenceTerminators: [".", "!", "?", "…"],
    questionMarks: ["?"],
    exclamationMarks: ["!"],
    clauseSeparators: [",", ";", ":"]
  })
]);

const POLICY_BY_BASE = new Map(LANGUAGE_PUNCTUATION_POLICIES.map((item) => [item.baseLanguage, item]));

/**
 * Independently authored candidate overrides for a small set of catalogued
 * regional locales. The values were checked against Unicode CLDR 49 number
 * symbol tables as reference; the project stores no CLDR dataset or code.
 * These are still candidates and require native/regional review before use as
 * normative localization rules.
 */
export const LANGUAGE_PUNCTUATION_VARIANT_POLICIES: readonly LanguagePunctuationPolicy[] = Object.freeze([
  policy("de", { variantTag: "de-CH", decimalSeparators: ["."], groupingSeparators: ["'"] }),
  policy("de", { variantTag: "de-AT", decimalSeparators: [","], groupingSeparators: ["\u00a0"] }),
  policy("es", { variantTag: "es-419", decimalSeparators: ["."], groupingSeparators: [","] }),
  policy("fr", { variantTag: "fr-CA", decimalSeparators: [","], groupingSeparators: ["\u00a0"] }),
  policy("it", { variantTag: "it-CH", decimalSeparators: ["."], groupingSeparators: ["'"] }),
  policy("pt", { variantTag: "pt-PT", decimalSeparators: [","], groupingSeparators: ["\u00a0"] })
]);

const POLICY_BY_VARIANT = new Map<string, LanguagePunctuationPolicy>();
for (const item of LANGUAGE_PUNCTUATION_VARIANT_POLICIES) {
  const tag = item.variantTag;
  const resolution = resolveLanguageTag(tag);
  if (!tag || POLICY_BY_VARIANT.has(tag) || resolution.status !== "catalogued" ||
      !resolution.isVariant || resolution.baseLanguage !== item.baseLanguage) {
    throw new Error("La política de puntuación contiene un locale regional duplicado o fuera del catálogo.");
  }
  POLICY_BY_VARIANT.set(resolution.canonicalTag, item);
}
const ABBREVIATION_PUNCTUATION_BY_BASE = new Map<string, ReadonlySet<string>>(
  Object.entries(ABBREVIATIONS_BY_BASE).map(([baseLanguage, abbreviations]) => {
    // Include the optional trailing ASCII period; only inspect punctuation that
    // actually occurs in this language's declared abbreviation inventory.
    const markers = new Set<string>(["."]);
    for (const abbreviation of abbreviations) {
      for (const character of abbreviation) {
        if (isUnicodePunctuationCodePoint(character.codePointAt(0) ?? -1)) markers.add(character);
      }
    }
    return [baseLanguage, markers] as const;
  })
);
const LIMITATIONS = Object.freeze([
  "Las clases son reglas candidatas internas del proyecto; requieren revisión por idioma y variante.",
  "Una señal de terminación es evidencia de puntuación, no una decisión completa de límite de oración.",
  "Los separadores numéricos se clasifican como candidatos por locale y contexto de dígitos; no se analiza el valor ni su semántica.",
  "No se reescribe, normaliza, inserta ni elimina ningún signo del texto original.",
  "La auditoría de delimitadores solo empareja pares direccionales declarados por la política; no resuelve comillas simétricas, citas ambiguas ni el algoritmo bidi visual completo.",
  "La política no cubre toda la puntuación histórica, tipográfica, literaria ni especializada de cada lengua.",
  "La equivalencia canónica de abreviaturas usa una búsqueda acotada a 64 unidades UTF-16 y solo se activa ante marcas combinantes; no implica cobertura exhaustiva de abreviaturas.",
  "Seis variantes regionales tienen candidatos propios para separadores numéricos; no se han validado por hablantes nativos ni cubren las 97 variantes."
]);
const KINDS: readonly LanguagePunctuationSignalKind[] = Object.freeze([
  "sentence-terminal", "question-mark", "exclamation-mark", "opening-delimiter",
  "closing-delimiter", "clause-separator", "pause-or-abbreviation", "other-punctuation",
  "decimal-separator", "numeric-group-separator"
]);

const isInteger = (value: unknown): value is number =>
  typeof value === "number" && Number.isSafeInteger(value);
const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === "object" && value !== null && !Array.isArray(value);
const validId = (value: unknown, maxUnits = 2_048): value is string =>
  typeof value === "string" && value.trim().length > 0 && value.length <= maxUnits;
const onlyKeys = (value: Record<string, unknown>, allowed: readonly string[]): boolean =>
  Object.keys(value).every((key) => allowed.includes(key));

function fail(code: string, message: string, offsetUtf16?: number): LanguagePunctuationAnalysisFailure {
  return Object.freeze({
    schemaVersion: LANGUAGE_PUNCTUATION_ANALYSIS_SCHEMA_VERSION,
    policyVersion: LANGUAGE_PUNCTUATION_POLICY_VERSION,
    operation: "analyze-language-punctuation",
    status: "rejected",
    source: null,
    error: Object.freeze({ code, message, ...(offsetUtf16 === undefined ? {} : { offsetUtf16 }) })
  });
}
function firstIllFormedUtf16(text: string): number | null {
  for (let i = 0; i < text.length; i++) {
    const unit = text.charCodeAt(i);
    if (unit >= 0xd800 && unit <= 0xdbff) {
      const next = text.charCodeAt(i + 1);
      if (!(next >= 0xdc00 && next <= 0xdfff)) return i;
      i++;
    } else if (unit >= 0xdc00 && unit <= 0xdfff) return i;
  }
  return null;
}
function isAbbreviationWordCodePoint(char: string): boolean {
  return char.length > 0 && isUnicodeLetterMarkNumberCodePoint(char.codePointAt(0) ?? -1);
}
function hasAbbreviationBoundaryBefore(text: string, start: number): boolean {
  if (start === 0) return true;
  const previousStart = previousCodePointStart(text, start);
  const previous = text.slice(previousStart, start);
  if (isAbbreviationWordCodePoint(previous)) return false;
  // A dot between letters belongs to a dotted token (e.g. "т.д."),
  // not a boundary that permits matching a shorter suffix abbreviation.
  if (previous === "." && previousStart > 0) {
    const beforeDotStart = previousCodePointStart(text, previousStart);
    if (isAbbreviationWordCodePoint(text.slice(beforeDotStart, previousStart))) return false;
  }
  return true;
}
function hasAbbreviationBoundaryAfter(text: string, end: number): boolean {
  if (end >= text.length) return true;
  const next = codePointAt(text, end);
  if (isAbbreviationWordCodePoint(next)) return false;
  // Likewise, a dot followed by a letter continues a dotted token.
  if (next === "." && end + next.length < text.length &&
      isAbbreviationWordCodePoint(codePointAt(text, end + next.length))) return false;
  return true;
}
function codePointAt(text: string, offset: number): string {
  const value = text.codePointAt(offset);
  return value === undefined ? "" : String.fromCodePoint(value);
}
function previousCodePointStart(text: string, end: number): number {
  const last = text.charCodeAt(end - 1);
  return last >= 0xdc00 && last <= 0xdfff && end > 1 ? end - 2 : end - 1;
}
function isBetweenNumbers(text: string, offset: number): boolean {
  if (offset <= 0 || offset + 1 >= text.length) return false;
  const beforeStart = previousCodePointStart(text, offset);
  const before = text.slice(beforeStart, offset);
  const after = codePointAt(text, offset + 1);
  return isUnicodeDecimalDigitCodePoint(before.codePointAt(0) ?? -1) &&
    isUnicodeDecimalDigitCodePoint(after.codePointAt(0) ?? -1);
}
function isDecimalPoint(text: string, offset: number, selected: LanguagePunctuationPolicy): boolean {
  const char = codePointAt(text, offset);
  return selected.decimalSeparators.includes(char) && isBetweenNumbers(text, offset);
}
function isGroupingSeparator(text: string, offset: number, selected: LanguagePunctuationPolicy): boolean {
  const char = codePointAt(text, offset);
  return selected.groupingSeparators.includes(char) && isBetweenNumbers(text, offset);
}
const MAX_ABBREVIATION_CANONICAL_SCAN_UTF16 = 64;

function canonicalAbbreviationForm(value: string): string {
  return foldUnicodeCase(value);
}

/**
 * Finds a canonically equivalent spelling around the exact period being
 * classified. The bounded code-point scan tolerates decomposed combining marks
 * while all reported offsets continue to address the untouched source string.
 */
function canonicalAbbreviationRange(
  text: string,
  periodOffset: number,
  abbreviation: string,
  punctuationOffset: number
): { readonly start: number; readonly end: number } | null {
  const expectedPrefix = canonicalAbbreviationForm(abbreviation.slice(0, punctuationOffset));
  const expectedSuffix = canonicalAbbreviationForm(abbreviation.slice(punctuationOffset + 1));
  const suffixStart = periodOffset + 1;
  let start = periodOffset;

  while (start >= 0 && periodOffset - start <= MAX_ABBREVIATION_CANONICAL_SCAN_UTF16) {
    if (canonicalAbbreviationForm(text.slice(start, periodOffset)) === expectedPrefix) {
      let end = suffixStart;
      if (expectedSuffix.length > 0) {
        let cursor = suffixStart;
        let suffixMatched = false;
        while (cursor < text.length && cursor - suffixStart < MAX_ABBREVIATION_CANONICAL_SCAN_UTF16) {
          const next = codePointAt(text, cursor);
          if (next.length === 0) break;
          cursor += next.length;
          if (canonicalAbbreviationForm(text.slice(suffixStart, cursor)) === expectedSuffix) {
            end = cursor;
            suffixMatched = true;
            break;
          }
        }
        if (!suffixMatched) {
          if (start === 0) break;
          start = previousCodePointStart(text, start);
          continue;
        }
      }

      if (hasAbbreviationBoundaryBefore(text, start) && hasAbbreviationBoundaryAfter(text, end)) {
        return Object.freeze({ start, end });
      }
    }

    if (start === 0) break;
    start = previousCodePointStart(text, start);
  }
  return null;
}

function abbreviationAt(text: string, offset: number, selected: LanguagePunctuationPolicy, punctuation: string): string | null {
  if (selected.abbreviations.length === 0) return null;
  const fallbackStart = Math.max(0, offset - MAX_ABBREVIATION_CANONICAL_SCAN_UTF16);
  const fallbackEnd = Math.min(text.length, offset + 1 + MAX_ABBREVIATION_CANONICAL_SCAN_UTF16);
  const canonicalFallbackPossible = containsUnicodeMark(text.slice(fallbackStart, fallbackEnd));

  // Match only declared abbreviation shapes. This keeps the scan bounded and
  // supports internal punctuation (e.g. Hebrew gershayim) and numeral markers
  // (e.g. Spanish/Portuguese "nº") without normalizing or rewriting the source.
  // The exact path remains the fast path; NFC-equivalent matching is a bounded
  // fallback for source text that uses decomposed combining marks.
  for (const abbreviation of selected.abbreviations) {
    const normalized = abbreviation.toLowerCase();
    const punctuationOffsets: number[] = [];
    for (let index = 0; index < normalized.length; index++) {
      const candidate = codePointAt(normalized, index);
      if (isUnicodePunctuationCodePoint(candidate.codePointAt(0) ?? -1)) punctuationOffsets.push(index);
      index += Math.max(0, candidate.length - 1);
    }
    // A final ASCII period may terminate an abbreviation that has no final dot.
    if (punctuation === ".") punctuationOffsets.push(normalized.length);

    for (const punctuationOffset of punctuationOffsets) {
      const start = offset - punctuationOffset;
      const end = start + normalized.length;
      if (start >= 0 && end <= text.length && text.slice(start, end).toLowerCase() === normalized &&
          hasAbbreviationBoundaryBefore(text, start) && hasAbbreviationBoundaryAfter(text, end)) {
        return abbreviation;
      }

      if (canonicalFallbackPossible) {
        const canonicalRange = canonicalAbbreviationRange(text, offset, normalized, punctuationOffset);
        if (canonicalRange !== null) return abbreviation;
      }
    }
  }
  return null;
}
function classify(text: string, offset: number, char: string, selected: LanguagePunctuationPolicy): LanguagePunctuationSignalKind | null {
  if (isDecimalPoint(text, offset, selected)) return "decimal-separator";
  if (isGroupingSeparator(text, offset, selected)) return "numeric-group-separator";
  if (ABBREVIATION_PUNCTUATION_BY_BASE.get(selected.baseLanguage)?.has(char) &&
      abbreviationAt(text, offset, selected, char) !== null) return "pause-or-abbreviation";
  if (selected.questionMarks.includes(char)) return "question-mark";
  if (selected.exclamationMarks.includes(char)) return "exclamation-mark";
  if (selected.sentenceTerminators.includes(char)) return "sentence-terminal";
  if (selected.openingDelimiters.includes(char)) return "opening-delimiter";
  if (selected.closingDelimiters.includes(char)) return "closing-delimiter";
  if (selected.clauseSeparators.includes(char)) return "clause-separator";
  if (selected.pauseOrAbbreviation.includes(char)) return "pause-or-abbreviation";
  return isUnicodePunctuationCodePoint(char.codePointAt(0) ?? -1) ? "other-punctuation" : null;
}
function sentenceBoundaryAllowed(
  text: string,
  offset: number,
  charLength: number,
  selected: LanguagePunctuationPolicy
): boolean {
  let nextOffset = offset + charLength;
  while (nextOffset < text.length) {
    const next = codePointAt(text, nextOffset);
    if (!selected.closingDelimiters.includes(next) && !SENTENCE_BOUNDARY_QUOTE_CLOSERS.includes(next)) break;
    nextOffset += next.length;
  }
  if (nextOffset >= text.length || isUnicodeWhiteSpaceCodePoint(codePointAt(text, nextOffset).codePointAt(0) ?? -1)) return true;
  return selected.sentenceBoundaryWithoutWhitespace;
}

function auditPairedDelimiters(
  text: string,
  startUtf16: number,
  signals: readonly LanguagePunctuationSignal[],
  selected: LanguagePunctuationPolicy
): LanguagePunctuationDelimiterAudit {
  const pairs = DECLARED_PAIRED_DELIMITERS.filter(([opening, closing]) =>
    selected.openingDelimiters.includes(opening) &&
    (selected.closingDelimiters.includes(closing) ||
      (opening === "¿" && selected.questionMarks.includes(closing)) ||
      (opening === "¡" && selected.exclamationMarks.includes(closing)))
  );
  const expectedCloseByOpen = new Map<string, string>(pairs);
  const expectedOpenByClose = new Map<string, string>(pairs.map(([opening, closing]) => [closing, opening]));
  const stack: Array<{ readonly expectedClose: string; readonly opening: LanguagePunctuationDelimiterSpan }> = [];
  const unmatchedClosing: LanguagePunctuationDelimiterSpan[] = [];
  let matchedPairCount = 0;

  const span = (signal: LanguagePunctuationSignal): LanguagePunctuationDelimiterSpan =>
    Object.freeze({ text: signal.text, startUtf16: signal.startUtf16, endUtf16: signal.endUtf16 });
  const isWordCodePoint = (value: string): boolean =>
    value.length > 0 && isUnicodeLetterMarkNumberCodePoint(value.codePointAt(0) ?? -1);

  for (const signal of signals) {
    const expectedClose = expectedCloseByOpen.get(signal.text);
    if (signal.kind === "opening-delimiter" && expectedClose !== undefined) {
      stack.push({ expectedClose, opening: span(signal) });
      continue;
    }

    const expectedOpen = expectedOpenByClose.get(signal.text);
    if (expectedOpen === undefined) continue;
    const top = stack[stack.length - 1];

    // U+2019 is also an orthographic apostrophe in several languages.
    // Do not treat it as a quote closer inside a word or after a word unless
    // a single curly quote is currently open.
    if (signal.text === "’") {
      const localOffset = signal.startUtf16 - startUtf16;
      const previous = localOffset > 0
        ? text.slice(previousCodePointStart(text, localOffset), localOffset)
        : "";
      const nextOffset = localOffset + signal.text.length;
      const next = nextOffset < text.length ? codePointAt(text, nextOffset) : "";
      if ((isWordCodePoint(previous) && isWordCodePoint(next)) ||
          (isWordCodePoint(previous) && top?.expectedClose !== "’")) continue;
    }

    if (top?.expectedClose === signal.text) {
      stack.pop();
      matchedPairCount++;
    } else if (signal.kind === "closing-delimiter") {
      unmatchedClosing.push(span(signal));
    }
    // Bare ? and ! are terminals, not unmatched closers. They close inverted
    // Spanish/Portuguese openers only when that opener is the current stack top.
  }

  const unmatchedOpenings = stack.map(item => item.opening);
  return Object.freeze({
    supportedPairTypes: pairs.length,
    matchedPairCount,
    unmatchedOpeningDelimiters: Object.freeze(unmatchedOpenings),
    unmatchedClosingDelimiters: Object.freeze(unmatchedClosing),
    balanced: unmatchedOpenings.length === 0 && unmatchedClosing.length === 0
  });
}

/** Analyzes locale-bound punctuation candidates without modifying the source. */
function analyzeLanguagePunctuationUnchecked(input: unknown): LanguagePunctuationAnalysisResult {
  if (!isRecord(input) || !onlyKeys(input, [
    "projectId", "documentId", "revision", "blockId", "startUtf16", "text", "languageTag", "limits"
  ])) return fail("invalid-input", "La solicitud debe ser un objeto con campos admitidos.");
  const { projectId, documentId, revision, blockId, startUtf16, text, languageTag } = input;
  if (!validId(projectId) || !validId(documentId) || !validId(blockId) ||
      !isInteger(revision) || revision < 0 || !isInteger(startUtf16) || startUtf16 < 0 ||
      typeof text !== "string" || !validId(languageTag, 128)) {
    return fail("invalid-source", "Identidad, offset, texto o locale inválidos.");
  }
  if (input.limits !== undefined && !isRecord(input.limits)) return fail("invalid-limits", "limits debe ser un objeto.");
  const limits = isRecord(input.limits) ? input.limits : {};
  if (!onlyKeys(limits, ["maxTextUnits", "maxSignals"])) return fail("invalid-limits", "limits contiene campos desconocidos.");
  const maxTextUnits = limits.maxTextUnits ?? MAX_LANGUAGE_PUNCTUATION_TEXT_UNITS;
  const maxSignals = limits.maxSignals ?? MAX_LANGUAGE_PUNCTUATION_SIGNALS;
  if (!isInteger(maxTextUnits) || maxTextUnits < 1 || maxTextUnits > MAX_LANGUAGE_PUNCTUATION_TEXT_UNITS ||
      !isInteger(maxSignals) || maxSignals < 1 || maxSignals > MAX_LANGUAGE_PUNCTUATION_SIGNALS) {
    return fail("invalid-limits", "Los límites superan el presupuesto admitido.");
  }
  if (text.length > maxTextUnits) return fail("text-budget-exceeded", "El bloque supera el presupuesto UTF-16.");
  if (startUtf16 > Number.MAX_SAFE_INTEGER - text.length) {
    return fail("source-offset-overflow", "El rango UTF-16 absoluto supera el entero seguro.");
  }
  const malformed = firstIllFormedUtf16(text);
  if (malformed !== null) return fail("ill-formed-utf16", "El texto contiene una unidad sustituta aislada.", startUtf16 + malformed);
  const resolution = resolveLanguageTag(languageTag);
  if (resolution.status !== "catalogued") return fail("unsupported-language-tag", "El locale no pertenece al catálogo del proyecto.");
  const variantSpecific = resolution.isVariant ? POLICY_BY_VARIANT.get(resolution.canonicalTag) : undefined;
  const selected = variantSpecific ?? POLICY_BY_BASE.get(resolution.baseLanguage);
  if (!selected) return fail("missing-language-policy", "No existe política de puntuación para el idioma base.");

  const counts = Object.fromEntries(KINDS.map((kind) => [kind, 0])) as Record<LanguagePunctuationSignalKind, number>;
  const signals: LanguagePunctuationSignal[] = [];
  let offset = 0;
  for (const char of text) {
    const kind = classify(text, offset, char, selected);
    if (kind !== null) {
      if (signals.length >= maxSignals) return fail("signal-budget-exceeded", "El bloque supera el máximo de señales de puntuación.", startUtf16 + offset);
      const terminalKind = kind === "sentence-terminal" || kind === "question-mark" || kind === "exclamation-mark";
      let sentenceBoundaryCandidate = false;
      let suppressionReason: LanguagePunctuationSignal["suppressionReason"];
      if (terminalKind) {
        sentenceBoundaryCandidate = sentenceBoundaryAllowed(text, offset, char.length, selected);
        if (!sentenceBoundaryCandidate) suppressionReason = "missing-boundary-spacing";
      } else if (kind === "pause-or-abbreviation") {
        suppressionReason = "known-abbreviation";
      } else if (kind === "decimal-separator") {
        suppressionReason = "decimal-number";
      } else if (kind === "numeric-group-separator") {
        suppressionReason = "numeric-number-format";
      }
      const signal = Object.freeze({
        index: signals.length,
        text: char,
        startUtf16: startUtf16 + offset,
        endUtf16: startUtf16 + offset + char.length,
        kind,
        sentenceBoundaryCandidate,
        ...(suppressionReason === undefined ? {} : { suppressionReason })
      });
      signals.push(signal);
      counts[kind]++;
    }
    offset += char.length;
  }
  const delimiterAudit = auditPairedDelimiters(text, startUtf16, signals, selected);
  return Object.freeze({
    schemaVersion: LANGUAGE_PUNCTUATION_ANALYSIS_SCHEMA_VERSION,
    policyVersion: LANGUAGE_PUNCTUATION_POLICY_VERSION,
    operation: "analyze-language-punctuation",
    status: "complete",
    source: Object.freeze({
      projectId, documentId, revision, blockId,
      startUtf16, endUtf16: startUtf16 + text.length, textLengthUtf16: text.length
    }),
    language: Object.freeze({
      requestedTag: resolution.requestedTag,
      canonicalTag: resolution.canonicalTag,
      baseLanguage: resolution.baseLanguage,
      isVariant: resolution.isVariant
    }),
    policyStatus: "candidate-project-rules",
    localePolicyScope: variantSpecific ? "variant-specific-candidate" : resolution.isVariant ? "base-language-inherited" : "base-language-native",
    regionalVariantRulesApplied: variantSpecific !== undefined,
    signals: Object.freeze(signals),
    counts: Object.freeze(counts),
    delimiterAudit,
    limitations: LIMITATIONS
  });
}


/** Public boundary: caller accessors/proxies must not escape as thrown errors. */
export function analyzeLanguagePunctuation(input: unknown): LanguagePunctuationAnalysisResult {
  try {
    return analyzeLanguagePunctuationUnchecked(input);
  } catch {
    return fail(
      "invalid-input",
      "La solicitud de puntuación no pudo inspeccionarse de forma segura."
    );
  }
}
