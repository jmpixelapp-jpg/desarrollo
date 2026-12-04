import type { NarrativeLanguageCode } from "./source-surface-observations.js";
import type { GraphemeSegmentationResult } from "./grapheme-segmentation.js";

export type IndicOrthographicMarkFamily =
  | "indic-vowel-sign-candidate"
  | "indic-virama-linker-candidate"
  | "indic-nasalization-candidate"
  | "indic-visarga-candidate"
  | "indic-nukta-modifier-candidate"
  | "indic-vocalic-or-accent-mark-candidate";

export interface IndicOrthographicMarkCandidate {
  readonly ordinal: number;
  readonly clusterOrdinal: number;
  readonly start: number;
  readonly end: number;
  readonly surface: string;
  readonly codePoint: number;
  readonly family: IndicOrthographicMarkFamily;
  readonly attachedToBaseLetter: boolean;
  readonly baseCodePoint: number | null;
  readonly clusterStart: number;
  readonly clusterEnd: number;
}

export interface IndicOrthographicMarkObservation {
  readonly extractor: "narrative-intelligence/source-indic-orthographic-marks";
  readonly version: "0.1.0";
  readonly algorithm: "project-authored-indic-mark-ranges-2026-12";
  readonly algorithmCoverage: "enumerated-devanagari-bengali-tamil-mark-ranges";
  readonly declaredLanguage: NarrativeLanguageCode;
  readonly status: "not-applicable" | "complete" | "partial";
  readonly processedTextUnits: number;
  readonly candidates: readonly IndicOrthographicMarkCandidate[];
  readonly markCount: number;
  readonly clusterCount: number;
  readonly attachedMarkCount: number;
  readonly unattachedMarkCount: number;
  readonly familyCounts: Readonly<Record<IndicOrthographicMarkFamily, number>>;
  readonly unprocessedRange: { readonly start: number; readonly end: number } | null;
  readonly warnings: readonly string[];
  readonly omissions: readonly string[];
}

export const SOURCE_INDIC_ORTHOGRAPHIC_MARKS_VERSION = "0.1.0" as const;
const INDIC_LANGUAGES: ReadonlySet<NarrativeLanguageCode> = new Set(["hi", "bn", "ta"]);

function emptyFamilyCounts(): Record<IndicOrthographicMarkFamily, number> {
  return {
    "indic-vowel-sign-candidate": 0,
    "indic-virama-linker-candidate": 0,
    "indic-nasalization-candidate": 0,
    "indic-visarga-candidate": 0,
    "indic-nukta-modifier-candidate": 0,
    "indic-vocalic-or-accent-mark-candidate": 0
  };
}

function isDevanagariBaseLetter(cp: number): boolean {
  return (cp >= 0x0904 && cp <= 0x0939) ||
    (cp >= 0x0958 && cp <= 0x0961) ||
    (cp >= 0x0971 && cp <= 0x097f);
}

function isBengaliBaseLetter(cp: number): boolean {
  return (cp >= 0x0985 && cp <= 0x09b9) ||
    (cp >= 0x09dc && cp <= 0x09df) ||
    (cp >= 0x09f0 && cp <= 0x09f1);
}

function isTamilBaseLetter(cp: number): boolean {
  return (cp >= 0x0b85 && cp <= 0x0b8a) ||
    (cp >= 0x0b8e && cp <= 0x0b90) ||
    (cp >= 0x0b92 && cp <= 0x0b95) ||
    (cp >= 0x0b99 && cp <= 0x0b9a) ||
    cp === 0x0b9c || (cp >= 0x0b9e && cp <= 0x0b9f) ||
    (cp >= 0x0ba3 && cp <= 0x0ba4) ||
    (cp >= 0x0ba8 && cp <= 0x0baa) ||
    (cp >= 0x0bae && cp <= 0x0bb9);
}

function isBaseLetter(language: NarrativeLanguageCode, cp: number): boolean {
  if (language === "hi") return isDevanagariBaseLetter(cp);
  if (language === "bn") return isBengaliBaseLetter(cp);
  return language === "ta" && isTamilBaseLetter(cp);
}

function classifyMark(language: NarrativeLanguageCode, cp: number): IndicOrthographicMarkFamily | null {
  if (language === "hi") {
    if (cp === 0x094d) return "indic-virama-linker-candidate";
    if (cp === 0x093c) return "indic-nukta-modifier-candidate";
    if (cp === 0x0901 || cp === 0x0902) return "indic-nasalization-candidate";
    if (cp === 0x0903) return "indic-visarga-candidate";
    if ((cp >= 0x093a && cp <= 0x094c) || cp === 0x094e || cp === 0x094f) {
      return "indic-vowel-sign-candidate";
    }
    if ((cp >= 0x0951 && cp <= 0x0957) || (cp >= 0x0962 && cp <= 0x0963)) {
      return "indic-vocalic-or-accent-mark-candidate";
    }
    return null;
  }

  if (language === "bn") {
    if (cp === 0x09cd) return "indic-virama-linker-candidate";
    if (cp === 0x09bc) return "indic-nukta-modifier-candidate";
    if (cp === 0x0981 || cp === 0x0982) return "indic-nasalization-candidate";
    if (cp === 0x0983) return "indic-visarga-candidate";
    if ((cp >= 0x09be && cp <= 0x09cc) || cp === 0x09d7) {
      return "indic-vowel-sign-candidate";
    }
    if (cp === 0x09e2 || cp === 0x09e3) return "indic-vocalic-or-accent-mark-candidate";
    return null;
  }

  if (language === "ta") {
    if (cp === 0x0bcd) return "indic-virama-linker-candidate";
    if (cp === 0x0b82) return "indic-nasalization-candidate";
    if (cp === 0x0b83) return "indic-visarga-candidate";
    if ((cp >= 0x0bbe && cp <= 0x0bcc) || cp === 0x0bd7) {
      return "indic-vowel-sign-candidate";
    }
  }
  return null;
}

/**
 * Captures selected Devanagari, Bengali and Tamil orthographic mark ranges.
 * This is a literal-span observer, not a tokenizer or morphological analyzer.
 */
export function observeNarrativeIndicOrthographicMarks(
  language: NarrativeLanguageCode,
  text: string,
  segmentation: GraphemeSegmentationResult
): IndicOrthographicMarkObservation {
  if (typeof text !== "string" || text.length > 2_000_000) {
    throw new RangeError("El texto debe ser una cadena de hasta 2.000.000 unidades UTF-16.");
  }
  if (!segmentation || typeof segmentation !== "object" ||
      segmentation.declaredLanguage !== language ||
      !Array.isArray(segmentation.clusters) ||
      !Number.isSafeInteger(segmentation.processedTextUnits) ||
      segmentation.processedTextUnits < 0 ||
      segmentation.processedTextUnits > text.length) {
    throw new TypeError("La segmentación no corresponde al texto o idioma declarado.");
  }

  const counts = emptyFamilyCounts();
  if (!INDIC_LANGUAGES.has(language)) {
    return Object.freeze({
      extractor: "narrative-intelligence/source-indic-orthographic-marks",
      version: SOURCE_INDIC_ORTHOGRAPHIC_MARKS_VERSION,
      algorithm: "project-authored-indic-mark-ranges-2026-12",
      algorithmCoverage: "enumerated-devanagari-bengali-tamil-mark-ranges",
      declaredLanguage: language,
      status: "not-applicable",
      processedTextUnits: 0,
      candidates: Object.freeze([]),
      markCount: 0,
      clusterCount: 0,
      attachedMarkCount: 0,
      unattachedMarkCount: 0,
      familyCounts: Object.freeze(counts),
      unprocessedRange: null,
      warnings: Object.freeze([]),
      omissions: Object.freeze([])
    });
  }

  const candidates: IndicOrthographicMarkCandidate[] = [];
  const clustersWithMarks = new Set<number>();
  let attachedMarkCount = 0;
  let unattachedMarkCount = 0;
  let expectedStart = 0;

  for (let clusterOrdinal = 0; clusterOrdinal < segmentation.clusters.length; clusterOrdinal += 1) {
    const cluster = segmentation.clusters[clusterOrdinal]!;
    if (cluster.start !== expectedStart || cluster.end <= cluster.start ||
        cluster.end > segmentation.processedTextUnits ||
        text.slice(cluster.start, cluster.end) !== cluster.surface) {
      throw new TypeError("Los spans de grafema deben ser contiguos y coincidir literalmente con el texto.");
    }
    const firstCodePoint = cluster.surface.codePointAt(0) ?? -1;
    const hasBaseLetter = isBaseLetter(language, firstCodePoint);
    let localOffset = 0;
    while (localOffset < cluster.surface.length) {
      const codePoint = cluster.surface.codePointAt(localOffset);
      if (codePoint === undefined) break;
      const width = codePoint > 0xffff ? 2 : 1;
      const family = classifyMark(language, codePoint);
      if (family !== null) {
        const start = cluster.start + localOffset;
        const end = start + width;
        const attachedToBaseLetter = localOffset > 0 && hasBaseLetter;
        candidates.push(Object.freeze({
          ordinal: candidates.length,
          clusterOrdinal,
          start,
          end,
          surface: text.slice(start, end),
          codePoint,
          family,
          attachedToBaseLetter,
          baseCodePoint: hasBaseLetter ? firstCodePoint : null,
          clusterStart: cluster.start,
          clusterEnd: cluster.end
        }));
        counts[family] += 1;
        clustersWithMarks.add(clusterOrdinal);
        if (attachedToBaseLetter) attachedMarkCount += 1;
        else unattachedMarkCount += 1;
      }
      localOffset += width;
    }
    expectedStart = cluster.end;
  }

  if (expectedStart !== segmentation.processedTextUnits) {
    throw new TypeError("El prefijo segmentado no coincide con los grafemas recibidos.");
  }
  if (segmentation.status === "complete" && expectedStart !== text.length) {
    throw new TypeError("Una segmentación completa debe cubrir todo el texto.");
  }

  const partial = segmentation.status === "partial";
  const warnings = [
    "Las familias son rangos internos explícitos de Devanagari, bengalí y tamil; no certifican gramática, pronunciación ni calidad nativa."
  ];
  if (candidates.length > 0) {
    warnings.push("Las marcas se conservan como spans literales; la asociación a una letra base es estructural y no determina su función morfológica.");
  }
  if (unattachedMarkCount > 0) {
    warnings.push("Hay marcas sin una letra base identificable en el mismo grafema; se conservan sin reasignarlas.");
  }
  if (partial) {
    warnings.push("La observación solo cubre el prefijo segmentado; las marcas de la cola no procesada no se cuentan.");
  }

  return Object.freeze({
    extractor: "narrative-intelligence/source-indic-orthographic-marks",
    version: SOURCE_INDIC_ORTHOGRAPHIC_MARKS_VERSION,
    algorithm: "project-authored-indic-mark-ranges-2026-12",
    algorithmCoverage: "enumerated-devanagari-bengali-tamil-mark-ranges",
    declaredLanguage: language,
    status: partial ? "partial" : "complete",
    processedTextUnits: segmentation.processedTextUnits,
    candidates: Object.freeze(candidates),
    markCount: candidates.length,
    clusterCount: clustersWithMarks.size,
    attachedMarkCount,
    unattachedMarkCount,
    familyCounts: Object.freeze(counts),
    unprocessedRange: segmentation.unprocessedRange
      ? Object.freeze({ ...segmentation.unprocessedRange })
      : null,
    warnings: Object.freeze(warnings),
    omissions: Object.freeze(partial
      ? ["La cola posterior al prefijo segmentado queda fuera de esta observación."]
      : [])
  });
}
