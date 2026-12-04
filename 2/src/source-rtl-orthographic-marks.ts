import type { NarrativeLanguageCode } from "./source-surface-observations.js";
import type { GraphemeSegmentationResult } from "./grapheme-segmentation.js";

export type RtlOrthographicMarkFamily =
  | "arabic-vocalization-candidate"
  | "arabic-letter-modifier-candidate"
  | "arabic-phonetic-mark-candidate"
  | "arabic-quranic-annotation-candidate"
  | "hebrew-vocalization-candidate"
  | "hebrew-cantillation-candidate"
  | "hebrew-consonantal-point-candidate"
  | "hebrew-other-mark-candidate";

export interface RtlOrthographicMarkCandidate {
  readonly ordinal: number;
  readonly clusterOrdinal: number;
  readonly start: number;
  readonly end: number;
  readonly surface: string;
  readonly codePoint: number;
  readonly family: RtlOrthographicMarkFamily;
  readonly attachedToBaseLetter: boolean;
  readonly baseCodePoint: number | null;
  readonly clusterStart: number;
  readonly clusterEnd: number;
}

export interface RtlOrthographicMarkObservation {
  readonly extractor: "narrative-intelligence/source-rtl-orthographic-marks";
  readonly version: "0.1.0";
  readonly algorithm: "project-authored-rtl-mark-ranges-2026-12";
  readonly algorithmCoverage: "enumerated-script-specific-mark-ranges";
  readonly declaredLanguage: NarrativeLanguageCode;
  readonly status: "not-applicable" | "complete" | "partial";
  readonly processedTextUnits: number;
  readonly candidates: readonly RtlOrthographicMarkCandidate[];
  readonly markCount: number;
  readonly clusterCount: number;
  readonly attachedMarkCount: number;
  readonly unattachedMarkCount: number;
  readonly familyCounts: Readonly<Record<RtlOrthographicMarkFamily, number>>;
  readonly unprocessedRange: { readonly start: number; readonly end: number } | null;
  readonly warnings: readonly string[];
  readonly omissions: readonly string[];
}

export const SOURCE_RTL_ORTHOGRAPHIC_MARKS_VERSION = "0.1.0" as const;
const RTL_LANGUAGES: ReadonlySet<NarrativeLanguageCode> = new Set(["ar", "ur", "fa", "he"]);

function emptyFamilyCounts(): Record<RtlOrthographicMarkFamily, number> {
  return {
    "arabic-vocalization-candidate": 0,
    "arabic-letter-modifier-candidate": 0,
    "arabic-phonetic-mark-candidate": 0,
    "arabic-quranic-annotation-candidate": 0,
    "hebrew-vocalization-candidate": 0,
    "hebrew-cantillation-candidate": 0,
    "hebrew-consonantal-point-candidate": 0,
    "hebrew-other-mark-candidate": 0
  };
}

function isArabicBaseLetter(cp: number): boolean {
  return (cp >= 0x0621 && cp <= 0x063f) ||
    (cp >= 0x0641 && cp <= 0x064a) ||
    (cp >= 0x066e && cp <= 0x066f) ||
    (cp >= 0x0671 && cp <= 0x06d3) ||
    (cp >= 0x06fa && cp <= 0x06fc) || cp === 0x06ff ||
    (cp >= 0x0750 && cp <= 0x077f) ||
    (cp >= 0x08a0 && cp <= 0x08c9) ||
    (cp >= 0xfb50 && cp <= 0xfdff) ||
    (cp >= 0xfe70 && cp <= 0xfeff);
}

function isHebrewBaseLetter(cp: number): boolean {
  return (cp >= 0x05d0 && cp <= 0x05ea) ||
    (cp >= 0x05ef && cp <= 0x05f2) ||
    (cp >= 0xfb1d && cp <= 0xfb4f);
}

function classifyMark(language: NarrativeLanguageCode, cp: number): RtlOrthographicMarkFamily | null {
  if (language === "he") {
    if (cp >= 0x0591 && cp <= 0x05af) return "hebrew-cantillation-candidate";
    if ((cp >= 0x05b0 && cp <= 0x05bd) || cp === 0x05c7) return "hebrew-vocalization-candidate";
    if (cp === 0x05bf || (cp >= 0x05c1 && cp <= 0x05c2) ||
        (cp >= 0x05c4 && cp <= 0x05c5)) return "hebrew-consonantal-point-candidate";
    return null;
  }

  if (language === "ar" || language === "ur" || language === "fa") {
    if ((cp >= 0x064b && cp <= 0x0652) || cp === 0x0670) return "arabic-vocalization-candidate";
    if (cp >= 0x0653 && cp <= 0x0655) return "arabic-letter-modifier-candidate";
    if (cp >= 0x0656 && cp <= 0x065f) return "arabic-phonetic-mark-candidate";
    if ((cp >= 0x06d6 && cp <= 0x06dc) ||
        (cp >= 0x06df && cp <= 0x06e4) ||
        (cp >= 0x06e7 && cp <= 0x06e8) ||
        (cp >= 0x06ea && cp <= 0x06ed) ||
        (cp >= 0x08d3 && cp <= 0x08d7) ||
        (cp >= 0x08d9 && cp <= 0x08e1) ||
        (cp >= 0x08e3 && cp <= 0x08ff)) return "arabic-quranic-annotation-candidate";
  }
  return null;
}

function isBaseLetter(language: NarrativeLanguageCode, cp: number): boolean {
  return language === "he" ? isHebrewBaseLetter(cp) : isArabicBaseLetter(cp);
}

/**
 * Observes explicit RTL orthographic-mark ranges over the project's grapheme
 * spans. It preserves literal source surfaces and absolute UTF-16 offsets.
 */
export function observeNarrativeRtlOrthographicMarks(
  language: NarrativeLanguageCode,
  text: string,
  segmentation: GraphemeSegmentationResult
): RtlOrthographicMarkObservation {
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
  if (!RTL_LANGUAGES.has(language)) {
    return Object.freeze({
      extractor: "narrative-intelligence/source-rtl-orthographic-marks",
      version: SOURCE_RTL_ORTHOGRAPHIC_MARKS_VERSION,
      algorithm: "project-authored-rtl-mark-ranges-2026-12",
      algorithmCoverage: "enumerated-script-specific-mark-ranges",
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

  const candidates: RtlOrthographicMarkCandidate[] = [];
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
    "Las familias son rangos internos explícitos y candidatos de observación; no certifican vocalización, pronunciación, gramática ni variante."
  ];
  if (candidates.length > 0) {
    warnings.push("Las marcas se conservan como spans literales. La asociación a una letra base es estructural y no determina su función lingüística.");
  }
  if (unattachedMarkCount > 0) {
    warnings.push("Hay marcas sin una letra base identificable en el mismo grafema; se conservan sin reasignarlas.");
  }
  if (partial) {
    warnings.push("La observación solo cubre el prefijo segmentado; las marcas de la cola no procesada no se cuentan.");
  }

  return Object.freeze({
    extractor: "narrative-intelligence/source-rtl-orthographic-marks",
    version: SOURCE_RTL_ORTHOGRAPHIC_MARKS_VERSION,
    algorithm: "project-authored-rtl-mark-ranges-2026-12",
    algorithmCoverage: "enumerated-script-specific-mark-ranges",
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
