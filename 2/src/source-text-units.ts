import type { NarrativeLanguageCode, NarrativeSourceSnapshot } from "./source-surface-observations.js";
import { getSourceLanguageAcquisitionProfile, SOURCE_LANGUAGE_ACQUISITION_PROFILES_VERSION, type SourceLanguageTextUnitStrategy } from "./source-language-acquisition-profiles.js";
import {
  segmentNarrativeGraphemes,
  type NarrativeGrapheme
} from "./grapheme-segmentation.js";

export type SourceTextUnitKind =
  | "whitespace"
  | "punctuation"
  | "orthographic-token-candidate"
  | "eojeol-candidate"
  | "syllable-candidate"
  | "lexicon-word-candidate"
  | "unresolved-script-run";

export type SourceTextUnitBasis =
  | "source-whitespace"
  | "source-punctuation"
  | "internal-provisional-lexicon"
  | "unresolved-without-lexicon-match";

export interface SourceTextUnit {
  readonly kind: SourceTextUnitKind;
  readonly basis: SourceTextUnitBasis;
  readonly start: number;
  readonly end: number;
  readonly surface: string;
  readonly ordinal: number;
  readonly candidate: boolean;
}

export interface SourceIcuWordSegment {
  readonly start: number;
  readonly end: number;
  readonly surface: string;
  readonly ordinal: number;
}

export interface SourceTextUnitOptions {
  readonly maxUnits?: number;
  readonly maxCodePoints?: number;
  readonly maxTextUnits?: number;
}

export interface SourceTextUnitResult {
  readonly extractor: "narrative-intelligence/source-text-units";
  readonly version: "0.7.0";
  readonly algorithm: "project-profile-directed-orthographic-eojeol-and-provisional-lexicon-plus-icu-advisory-2026-12";
  readonly algorithmCoverage:
    | "orthographic-boundaries-only"
    | "provisional-internal-lexicon"
    | "syllable-candidates-only"
    | "eojeol-candidates-only";
  readonly projectId: string;
  readonly documentId: string;
  readonly revision: number;
  readonly declaredLanguage: NarrativeLanguageCode;
  readonly strategy: SourceLanguageTextUnitStrategy;
  readonly languageProfileId: string;
  readonly languageProfileVersion: typeof SOURCE_LANGUAGE_ACQUISITION_PROFILES_VERSION;
  readonly status: "complete" | "partial";
  readonly units: readonly SourceTextUnit[];
  readonly wordCandidates: readonly SourceTextUnit[];
  readonly eojeolCandidates: readonly SourceTextUnit[];
  readonly unresolvedRuns: readonly SourceTextUnit[];
  /** Runtime ICU output is advisory and never changes the primary units/unresolved runs. */
  readonly icuWordSegmentationStatus: "not-applicable" | "complete" | "partial" | "unavailable";
  readonly icuWordSegmenterLocale: string | null;
  readonly icuWordSegments: readonly SourceIcuWordSegment[];
  /** Word-like ICU segments wholly contained in unresolved runs; still unapproved candidates. */
  readonly icuWordCandidates: readonly SourceIcuWordSegment[];
  readonly counts: {
    readonly units: number;
    readonly wordCandidates: number;
    readonly eojeolCandidates: number;
    readonly unresolvedRuns: number;
    readonly icuWordSegments: number;
    readonly icuWordCandidates: number;
    readonly punctuation: number;
    readonly whitespace: number;
  };
  readonly processedTextUnits: number;
  readonly processedCodePointCount: number;
  readonly unprocessedRange: { readonly start: number; readonly end: number } | null;
  readonly warnings: readonly string[];
  readonly omissions: readonly string[];
}

interface TrieNode {
  readonly next: Map<string, TrieNode>;
  terminal: boolean;
}

const LANGUAGE_CODES: readonly NarrativeLanguageCode[] = Object.freeze([
  "en", "zh", "es", "fr", "de", "ru", "ja", "pt", "it", "ar", "ko", "nl",
  "hi", "bn", "ur", "tr", "pl", "sv", "fa", "id", "vi", "el", "he", "uk",
  "ro", "cs", "th", "da", "no", "ta"
]);

export const SOURCE_TEXT_UNITS_VERSION = "0.7.0" as const;
export const DEFAULT_MAX_SOURCE_TEXT_UNITS = 100_000;
export const MAX_SOURCE_TEXT_UNITS = 250_000;
export const DEFAULT_MAX_SOURCE_TEXT_CODE_POINTS = 250_000;
export const MAX_SOURCE_TEXT_CODE_POINTS = 500_000;
export const MAX_SOURCE_TEXT_UTF16_UNITS = 2_000_000;

const PROVISIONAL_WORDS: Readonly<Partial<Record<"zh" | "ja" | "th", readonly string[]>>> = Object.freeze({
  zh: Object.freeze([
    // DATA-90: candidatos minados en secuencias Han aún no resueltas tras DATA-89.
    // Recurrencia mínima: 6 documentos train y 3 holdout; siguen siendo provisionales.
    "十二月", "一次", "記下", "检查", "负责", "下次",
    "重新", "设备", "同一", "存放", "尺寸", "避免",
    // DATA-89: candidatos chinos completos con recurrencia documental y holdout interno.
    // El vocabulario es provisional; las variantes simplificadas/tradicionales no son gold.
    "日期", "位置", "管理", "保留", "整理", "照片", "工作", "時間", "不同",
    "回答", "使用", "记录", "記錄", "发现", "發現", "檢查", "資料", "完成",
    "通知", "入口", "是否", "登记", "核对", "核對", "人员", "确认", "编号",
    "編號", "公告", "上次", "市場", "找到", "说明", "需要", "沒有",
    // DATA-87: términos recurrentes en escritos propios y presentes en holdout interno;
    // coincidencias de léxico provisional, no entradas humanas/gold.
    "下午", "维修", "上午", "確認",
    "我们", "他们", "她们", "中国", "中文", "你好", "世界", "故事", "小说", "人物",
    "朋友", "学校", "老师", "学生", "城市", "今天", "明天", "昨天", "现在", "已经",
    "没有", "可以", "因为", "所以", "但是", "如果", "然后", "说道", "问道",
    "我", "你", "他", "她", "它", "爱", "猫", "狗", "书", "家", "人", "好", "是", "不", "在", "有"
  ]),
  ja: Object.freeze([
    // DATA-91: candidatos japoneses extraídos de tramos residuales con split por documento.
    // Son coincidencias provisionales propias, no anotaciones morfológicas ni gold.
    "確認", "古い", "小さな", "いる", "する", "地図", "場所", "午前",
    // DATA-84 / DATA-85: candidatos repetidos en documentos originales independientes;
    // coincidencias provisionales, no un diccionario humano/gold.
    "担当者", "写真", "記録", "番号", "名前",
    "状態", "資料室", "入口", "前回", "午後", "駅前",
    "日本語", "日本", "物語", "小説", "人物", "友達", "学校", "先生", "学生", "東京",
    "今日", "明日", "昨日", "時間", "世界", "そして", "しかし", "だから", "それから",
    "私", "僕", "彼", "彼女", "猫", "犬", "本", "家", "人", "愛", "好き", "です", "ます",
    "は", "が", "を", "に", "へ", "で", "と", "の", "も", "から", "まで", "より", "ね", "よ", "か"
  ]),
  th: Object.freeze([
    // DATA-88: cinco unidades completas recurrentes en escritos th/th-TH;
    // selección train/holdout interna, no lexicón nativo ni gold.
    "ตรวจ", "เวลา", "บันทึก", "เอกสาร", "ข้อมูล",
    "ภาษาไทย", "สวัสดี", "ประเทศไทย", "เรื่องราว", "โรงเรียน", "นักเรียน", "อาจารย์",
    "วันนี้", "พรุ่งนี้", "เมื่อวาน", "เพื่อน", "ครอบครัว", "หนังสือ", "ความรัก",
    "ฉัน", "ผม", "คุณ", "เขา", "เธอ", "เรา", "รัก", "แมว", "สุนัข", "บ้าน", "กิน",
    "ไป", "มา", "และ", "ไม่", "เป็น", "มี", "ได้", "ใน", "ของ", "ที่"
  ])
});

const WHITESPACE_CODE_POINTS = new Set([
  0x0009, 0x000a, 0x000b, 0x000c, 0x000d, 0x0020, 0x0085, 0x00a0,
  0x1680, 0x200b, 0x2028, 0x2029, 0x202f, 0x205f, 0x3000
]);

/**
 * Unicode format controls that must not be misclassified as punctuation.
 * They remain literal source data; U+200B is additionally treated as an
 * explicit zero-width separator by WHITESPACE_CODE_POINTS.
 */
const NON_PUNCTUATION_FORMAT_CONTROLS: ReadonlySet<number> = new Set([
  0x200b, // ZERO WIDTH SPACE
  0x200c, // ZERO WIDTH NON-JOINER
  0x200d, // ZERO WIDTH JOINER
  0x200e, // LEFT-TO-RIGHT MARK
  0x200f, // RIGHT-TO-LEFT MARK
  0x202a, 0x202b, 0x202c, 0x202d, 0x202e, // bidi embedding/override controls
  0x2060, 0x2061, 0x2062, 0x2063, 0x2064, 0x2065,
  0x2066, 0x2067, 0x2068, 0x2069, 0x206a, 0x206b, 0x206c, 0x206d, 0x206e, 0x206f,
  0xfeff // ZERO WIDTH NO-BREAK SPACE / BOM
]);

function isPlainRecord(value: unknown): value is Record<string, unknown> {
  if (typeof value !== "object" || value === null || Array.isArray(value)) return false;
  try {
    const prototype = Object.getPrototypeOf(value);
    return prototype === Object.prototype || prototype === null;
  } catch {
    return false;
  }
}

function readDataProperty(record: Record<string, unknown>, key: string): unknown {
  let descriptor: PropertyDescriptor | undefined;
  try {
    descriptor = Object.getOwnPropertyDescriptor(record, key);
  } catch {
    throw new TypeError("La entrada contiene propiedades inaccesibles.");
  }
  if (!descriptor || !Object.hasOwn(descriptor, "value")) {
    throw new TypeError("La entrada contiene una propiedad ausente o ejecutable: " + key + ".");
  }
  return descriptor.value;
}

function validateSnapshot(value: unknown): asserts value is NarrativeSourceSnapshot {
  if (!isPlainRecord(value)) throw new TypeError("La instantánea debe ser un objeto plano.");
  const projectId = readDataProperty(value, "projectId");
  const documentId = readDataProperty(value, "documentId");
  const revision = readDataProperty(value, "revision");
  const language = readDataProperty(value, "language");
  const text = readDataProperty(value, "text");
  if (typeof projectId !== "string" || !projectId.trim() || projectId.length > 256 ||
      typeof documentId !== "string" || !documentId.trim() || documentId.length > 256) {
    throw new TypeError("projectId o documentId no es válido.");
  }
  if (typeof revision !== "number" || !Number.isSafeInteger(revision) || revision < 0) {
    throw new TypeError("revision debe ser un entero seguro no negativo.");
  }
  if (typeof language !== "string" || !LANGUAGE_CODES.includes(language as NarrativeLanguageCode)) {
    throw new TypeError("El código de idioma declarado no pertenece al catálogo de 30 idiomas.");
  }
  if (typeof text !== "string" || text.length > MAX_SOURCE_TEXT_UTF16_UNITS) {
    throw new RangeError("El texto supera el límite de 2.000.000 unidades UTF-16 o no es una cadena.");
  }
}

function firstCodePoint(cluster: NarrativeGrapheme): number {
  return cluster.surface.codePointAt(0) ?? -1;
}

function isWhitespaceCluster(cluster: NarrativeGrapheme): boolean {
  if (cluster.surface.length === 0) return false;
  for (let offset = 0; offset < cluster.surface.length;) {
    const codePoint = cluster.surface.codePointAt(offset);
    if (codePoint === undefined || !WHITESPACE_CODE_POINTS.has(codePoint)) return false;
    offset += codePoint > 0xffff ? 2 : 1;
  }
  return true;
}

function isPunctuationCodePoint(codePoint: number, language: NarrativeLanguageCode): boolean {
  // General Punctuation includes both visible punctuation and invisible
  // format controls. Exclude the latter before applying the broad range.
  if (NON_PUNCTUATION_FORMAT_CONTROLS.has(codePoint)) return false;

  // Language-specific punctuation omitted by the broad shared ranges:
  // Greek ano teleia; Hebrew paseq and sof pasuq.
  if (language === "el" && codePoint === 0x0387) return true;
  if (language === "he" && (codePoint === 0x05be || codePoint === 0x05c0 || codePoint === 0x05c3)) return true;

  return (codePoint >= 0x0021 && codePoint <= 0x002f) ||
    (codePoint >= 0x003a && codePoint <= 0x0040) ||
    (codePoint >= 0x005b && codePoint <= 0x0060) ||
    (codePoint >= 0x007b && codePoint <= 0x007e) ||
    (codePoint >= 0x2000 && codePoint <= 0x206f) ||
    (codePoint >= 0x2e00 && codePoint <= 0x2e7f) ||
    (codePoint >= 0x3001 && codePoint <= 0x303f) ||
    (codePoint >= 0xfe10 && codePoint <= 0xfe1f) ||
    (codePoint >= 0xfe30 && codePoint <= 0xfe4f) ||
    (codePoint >= 0xff01 && codePoint <= 0xff0f) ||
    (codePoint >= 0xff1a && codePoint <= 0xff20) ||
    (codePoint >= 0xff3b && codePoint <= 0xff40) ||
    (codePoint >= 0xff5b && codePoint <= 0xff65) ||
    codePoint === 0x00a1 || codePoint === 0x00ab || codePoint === 0x00bb ||
    codePoint === 0x00bf || codePoint === 0x060c || codePoint === 0x061b ||
    codePoint === 0x061f || codePoint === 0x06d4 || codePoint === 0x0964 ||
    codePoint === 0x0965 || codePoint === 0x0e2f || codePoint === 0x0e46 ||
    codePoint === 0x0e4f || codePoint === 0x0e5a || codePoint === 0x0e5b;
}

function isPunctuationCluster(cluster: NarrativeGrapheme, language: NarrativeLanguageCode): boolean {
  return isPunctuationCodePoint(firstCodePoint(cluster), language);
}

function isInternalConnector(
  clusters: readonly NarrativeGrapheme[],
  index: number,
  language: NarrativeLanguageCode
): boolean {
  const cluster = clusters[index];
  if (!cluster) return false;
  const surface = cluster.surface;
  const codePoint = firstCodePoint(cluster);
  const commonConnector = surface === "'" || surface === "\u2019" ||
    surface === "-" || surface === "\u2010" || surface === "\u2011";
  // U+30FB se usa como separador de elementos en nombres japoneses; entre
  // elementos contiguos no debe destruir el span ortográfico.
  const japaneseNameConnector = language === "ja" && codePoint === 0x30fb;
  // Hebrew maqaf (U+05BE) joins the two orthographic parts of a compound.
  const hebrewMaqafConnector = language === "he" && codePoint === 0x05be;
  if (!commonConnector && !japaneseNameConnector && !hebrewMaqafConnector) return false;
  const left = clusters[index - 1];
  const right = clusters[index + 1];
  return Boolean(left && right &&
    !isWhitespaceCluster(left) && !isPunctuationCluster(left, language) &&
    !isWhitespaceCluster(right) && !isPunctuationCluster(right, language));
}

function isLanguageSuffixMarker(
  clusters: readonly NarrativeGrapheme[],
  index: number,
  language: NarrativeLanguageCode
): boolean {
  const codePoint = firstCodePoint(clusters[index]!);
  if (language === "th") {
    // U+0E46 (mai yamok) y U+0E2F (paiyannoi) se adhieren al tramo previo.
    if (codePoint !== 0x0e46 && codePoint !== 0x0e2f) return false;
  } else if (language === "ja") {
    // Marcas japonesas de repetición: 々, 〻, 〱–〵, ゝ/ゞ y ヽ/ヾ.
    // Se adhieren al elemento precedente sin expandirse ni interpretarse.
    const japaneseIterationMark = codePoint === 0x3005 || codePoint === 0x303b ||
      (codePoint >= 0x3031 && codePoint <= 0x3035) ||
      (codePoint >= 0x309d && codePoint <= 0x309e) ||
      (codePoint >= 0x30fd && codePoint <= 0x30fe);
    if (!japaneseIterationMark) return false;
  } else {
    return false;
  }
  const left = clusters[index - 1];
  return Boolean(left && !isWhitespaceCluster(left));
}

function isBoundaryPunctuation(
  clusters: readonly NarrativeGrapheme[],
  index: number,
  language: NarrativeLanguageCode
): boolean {
  return isPunctuationCluster(clusters[index]!, language) &&
    !isInternalConnector(clusters, index, language) &&
    !isLanguageSuffixMarker(clusters, index, language);
}

function createTrie(words: readonly string[]): TrieNode {
  const root: TrieNode = { next: new Map(), terminal: false };
  for (const word of words) {
    const clusters = Array.from(word.normalize("NFC"));
    let node = root;
    for (const cluster of clusters) {
      let child = node.next.get(cluster);
      if (!child) {
        child = { next: new Map(), terminal: false };
        node.next.set(cluster, child);
      }
      node = child;
    }
    node.terminal = true;
  }
  return root;
}

const PROVISIONAL_TRIES = new Map<"zh" | "ja" | "th", TrieNode>(
  Object.entries(PROVISIONAL_WORDS).map(([language, words]) => [
    language as "zh" | "ja" | "th",
    createTrie(words ?? [])
  ])
);

function longestMatch(
  clusters: readonly NarrativeGrapheme[],
  start: number,
  trie: TrieNode
): number {
  let node: TrieNode | undefined = trie;
  let best = 0;
  for (let index = start; index < clusters.length && node; index += 1) {
    // El trie y cada grafema se comparan en NFC para admitir equivalencia canónica
    // (por ejemplo, kana con dakuten precompuesto/descompuesto). La normalización
    // solo afecta la clave de búsqueda: los spans y superficies salen del texto original.
    for (const codePoint of clusters[index]!.surface.normalize("NFC")) {
      node = node.next.get(codePoint);
      if (!node) break;
    }
    if (node?.terminal) best = index - start + 1;
  }
  return best;
}

function makeUnit(
  text: string,
  kind: SourceTextUnitKind,
  basis: SourceTextUnitBasis,
  start: number,
  end: number,
  ordinal: number
): SourceTextUnit {
  return Object.freeze({
    kind,
    basis,
    start,
    end,
    surface: text.slice(start, end),
    ordinal,
    candidate: kind === "orthographic-token-candidate" ||
      kind === "syllable-candidate" || kind === "lexicon-word-candidate" ||
      kind === "eojeol-candidate"
  });
}

function buildUnits(
  text: string,
  clusters: readonly NarrativeGrapheme[],
  language: NarrativeLanguageCode,
  strategy: SourceLanguageTextUnitStrategy,
  maxUnits: number
): { readonly units: readonly SourceTextUnit[]; readonly overflowStart: number | null } {
  const units: SourceTextUnit[] = [];
  const trie = PROVISIONAL_TRIES.get(language as "zh" | "ja" | "th");
  let index = 0;
  let overflowStart: number | null = null;

  const append = (
    kind: SourceTextUnitKind,
    basis: SourceTextUnitBasis,
    startIndex: number,
    endIndex: number
  ): boolean => {
    const first = clusters[startIndex];
    const last = clusters[endIndex - 1];
    if (!first || !last) return true;
    if (units.length >= maxUnits) {
      overflowStart = first.start;
      return false;
    }
    units.push(makeUnit(text, kind, basis, first.start, last.end, units.length));
    return true;
  };

  while (index < clusters.length) {
    const current = clusters[index]!;
    if (isWhitespaceCluster(current)) {
      const start = index;
      while (index < clusters.length && isWhitespaceCluster(clusters[index]!)) index += 1;
      if (!append("whitespace", "source-whitespace", start, index)) break;
      continue;
    }
    if (isBoundaryPunctuation(clusters, index, language)) {
      const start = index;
      while (index < clusters.length && isBoundaryPunctuation(clusters, index, language)) index += 1;
      if (!append("punctuation", "source-punctuation", start, index)) break;
      continue;
    }

    if (trie) {
      const matchedLength = longestMatch(clusters, index, trie);
      if (matchedLength > 0) {
        let matchedEnd = index + matchedLength;
        while (matchedEnd < clusters.length &&
            isLanguageSuffixMarker(clusters, matchedEnd, language)) {
          matchedEnd += 1;
        }
        if (!append("lexicon-word-candidate", "internal-provisional-lexicon",
          index, matchedEnd)) break;
        index = matchedEnd;
        continue;
      }
      const start = index;
      index += 1;
      while (index < clusters.length &&
          !isWhitespaceCluster(clusters[index]!) &&
          !isBoundaryPunctuation(clusters, index, language) &&
          longestMatch(clusters, index, trie) === 0) {
        index += 1;
      }
      if (!append("unresolved-script-run", "unresolved-without-lexicon-match", start, index)) break;
      continue;
    }

    const start = index;
    index += 1;
    while (index < clusters.length &&
        !isWhitespaceCluster(clusters[index]!) &&
        !isBoundaryPunctuation(clusters, index, language)) {
      index += 1;
    }
    const kind: SourceTextUnitKind = strategy === "space-delimited-syllabic"
      ? "syllable-candidate"
      : strategy === "space-delimited-orthographic-unit"
        ? "eojeol-candidate"
        : "orthographic-token-candidate";
    if (!append(kind, "source-whitespace", start, index)) break;
  }

  return Object.freeze({
    units: Object.freeze(units),
    overflowStart
  });
}

function buildIcuWordSegments(
  text: string,
  language: NarrativeLanguageCode,
  processedTextUnits: number,
  unresolvedRuns: readonly SourceTextUnit[]
): {
  readonly status: "not-applicable" | "complete" | "partial" | "unavailable";
  readonly locale: string | null;
  readonly segments: readonly SourceIcuWordSegment[];
  readonly candidates: readonly SourceIcuWordSegment[];
  readonly issue: "initialization" | "iteration" | "invalid-span" | null;
} {
  const empty = (status: "not-applicable" | "unavailable",
    issue: "initialization" | null = null) => Object.freeze({
    status,
    locale: null,
    segments: Object.freeze([]) as readonly SourceIcuWordSegment[],
    candidates: Object.freeze([]) as readonly SourceIcuWordSegment[],
    issue
  });
  if (language !== "zh" && language !== "ja" && language !== "th") {
    return empty("not-applicable");
  }
  if (typeof Intl === "undefined" || typeof Intl.Segmenter !== "function") {
    return empty("unavailable");
  }

  const prefix = text.slice(0, processedTextUnits);
  let segmenter: Intl.Segmenter;
  let locale: string;
  try {
    segmenter = new Intl.Segmenter(language, { granularity: "word" });
    const resolvedLocale = segmenter.resolvedOptions().locale;
    if (typeof resolvedLocale !== "string" || resolvedLocale.length === 0) {
      return empty("unavailable", "initialization");
    }
    locale = resolvedLocale;
  } catch {
    // ICU is an advisory channel. Its failure must never abort primary acquisition.
    return empty("unavailable", "initialization");
  }

  const segments: SourceIcuWordSegment[] = [];
  const candidates: SourceIcuWordSegment[] = [];
  let partial = processedTextUnits < text.length;
  let issue: "iteration" | "invalid-span" | null = null;
  let unresolvedIndex = 0;
  let previousSegmentEnd = 0;

  try {
    for (const segment of segmenter.segment(prefix)) {
      if (segment.isWordLike !== true) continue;
      if (segments.length >= MAX_SOURCE_TEXT_UNITS) { partial = true; break; }

      const start = segment.index;
      const end = start + segment.segment.length;
      if (!Number.isSafeInteger(start) || !Number.isSafeInteger(end) ||
          end <= start || start < previousSegmentEnd || start < 0 ||
          end > processedTextUnits || text.slice(start, end) !== segment.segment) {
        partial = true;
        issue = "invalid-span";
        break;
      }

      previousSegmentEnd = end;
      const item = Object.freeze({ start, end, surface: segment.segment, ordinal: segments.length });
      segments.push(item);

      // Both arrays are ordered by source offset. Advance once instead of scanning
      // every unresolved run for every ICU segment (O(segments + unresolved runs)).
      while (unresolvedIndex < unresolvedRuns.length &&
          unresolvedRuns[unresolvedIndex]!.end <= start) {
        unresolvedIndex += 1;
      }
      const unresolved = unresolvedRuns[unresolvedIndex];
      if (unresolved && start >= unresolved.start && end <= unresolved.end) {
        candidates.push(item);
      }
    }
  } catch {
    // Preserve only fully validated spans collected before the runtime failed.
    partial = true;
    issue = "iteration";
  }

  const unavailable = issue !== null && segments.length === 0;
  return Object.freeze({
    status: unavailable ? "unavailable" : partial ? "partial" : "complete",
    locale,
    segments: Object.freeze(segments),
    candidates: Object.freeze(candidates),
    issue
  });
}

/**
 * Extrae unidades ortográficas candidatas desde el texto fuente.
 *
 * En idiomas con espacios obtiene grupos ortográficos, no siempre palabras
 * lingüísticas. En vietnamita etiqueta sílabas candidatas; en coreano, unidades
 * eojeol candidatas delimitadas por espacios. En zh/ja/th aplica solo un léxico interno provisional por
 * coincidencia más larga y conserva cualquier resto como tramo no resuelto.
 * No usa segmentadores ni diccionarios del runtime o de terceros.
 */
export function observeNarrativeTextUnits(
  snapshotValue: unknown,
  options: SourceTextUnitOptions = {}
): SourceTextUnitResult {
  validateSnapshot(snapshotValue);
  if (!isPlainRecord(options)) throw new TypeError("Las opciones deben ser un objeto plano.");
  const maxUnitsValue = Object.hasOwn(options, "maxUnits")
    ? readDataProperty(options as Record<string, unknown>, "maxUnits")
    : DEFAULT_MAX_SOURCE_TEXT_UNITS;
  const maxCodePointsValue = Object.hasOwn(options, "maxCodePoints")
    ? readDataProperty(options as Record<string, unknown>, "maxCodePoints")
    : DEFAULT_MAX_SOURCE_TEXT_CODE_POINTS;
  const maxTextUnitsValue = Object.hasOwn(options, "maxTextUnits")
    ? readDataProperty(options as Record<string, unknown>, "maxTextUnits")
    : MAX_SOURCE_TEXT_UTF16_UNITS;
  if (typeof maxUnitsValue !== "number" || !Number.isSafeInteger(maxUnitsValue) ||
      maxUnitsValue < 1 || maxUnitsValue > MAX_SOURCE_TEXT_UNITS) {
    throw new RangeError("maxUnits debe estar entre 1 y " + MAX_SOURCE_TEXT_UNITS + ".");
  }
  if (typeof maxCodePointsValue !== "number" || !Number.isSafeInteger(maxCodePointsValue) ||
      maxCodePointsValue < 1 || maxCodePointsValue > MAX_SOURCE_TEXT_CODE_POINTS) {
    throw new RangeError("maxCodePoints debe estar entre 1 y " + MAX_SOURCE_TEXT_CODE_POINTS + ".");
  }
  if (typeof maxTextUnitsValue !== "number" || !Number.isSafeInteger(maxTextUnitsValue) ||
      maxTextUnitsValue < 1 || maxTextUnitsValue > MAX_SOURCE_TEXT_UTF16_UNITS) {
    throw new RangeError("maxTextUnits debe estar entre 1 y " + MAX_SOURCE_TEXT_UTF16_UNITS + ".");
  }

  const snapshot = snapshotValue;
  const graphemeResult = segmentNarrativeGraphemes(snapshot, {
    maxGraphemes: MAX_SOURCE_TEXT_UNITS,
    maxCodePoints: maxCodePointsValue
  });
  const eligibleEnd = Math.min(snapshot.text.length, maxTextUnitsValue);
  const clusters = graphemeResult.clusters.filter(cluster => cluster.end <= eligibleEnd);
  const crossedCluster = graphemeResult.clusters.find(cluster =>
    cluster.start < eligibleEnd && cluster.end > eligibleEnd);
  const languageProfile = getSourceLanguageAcquisitionProfile(snapshot.language);
  const languageStrategy = languageProfile.textUnitStrategy;
  const built = buildUnits(snapshot.text, clusters, snapshot.language, languageStrategy, maxUnitsValue);
  const candidateStarts = [
    built.overflowStart,
    crossedCluster?.start ?? null,
    graphemeResult.unprocessedRange?.start ?? null,
    eligibleEnd < snapshot.text.length ? (crossedCluster?.start ?? eligibleEnd) : null
  ].filter((value): value is number => value !== null);
  const unprocessedStart = candidateStarts.length > 0 ? Math.min(...candidateStarts) : null;
  const partial = unprocessedStart !== null || graphemeResult.status === "partial";
  const processedTextUnits = partial
    ? (unprocessedStart ?? 0)
    : snapshot.text.length;
  const processedCodePointCount = clusters
    .filter(cluster => cluster.end <= processedTextUnits)
    .reduce((total, cluster) => total + cluster.codePointCount, 0);
  const units = Object.freeze(built.units.filter(unit => unit.end <= processedTextUnits));
  const wordCandidates = Object.freeze(units.filter(unit =>
    unit.kind === "orthographic-token-candidate" ||
    unit.kind === "syllable-candidate" ||
    unit.kind === "lexicon-word-candidate" ||
    unit.kind === "eojeol-candidate"));
  const eojeolCandidates = Object.freeze(units.filter(unit => unit.kind === "eojeol-candidate"));
  const unresolvedRuns = Object.freeze(units.filter(unit => unit.kind === "unresolved-script-run"));
  const icu = buildIcuWordSegments(snapshot.text, snapshot.language, processedTextUnits, unresolvedRuns);
  const punctuation = units.filter(unit => unit.kind === "punctuation").length;
  const whitespace = units.filter(unit => unit.kind === "whitespace").length;
  const algorithmCoverage: SourceTextUnitResult["algorithmCoverage"] =
    languageStrategy === "provisional-longest-match-with-unresolved-runs"
      ? "provisional-internal-lexicon"
      : languageStrategy === "space-delimited-syllabic"
        ? "syllable-candidates-only"
        : languageStrategy === "space-delimited-orthographic-unit"
          ? "eojeol-candidates-only"
          : "orthographic-boundaries-only";
  const warnings = [
    "Los segmentos ortográficos no equivalen siempre a palabras lingüísticas; no hay lematización, morfología ni análisis sintáctico.",
    "Las coincidencias del léxico interno son candidatos provisionales, no una validación lexical ni una cobertura suficiente del idioma.",
    "Los tramos sin coincidencia léxica se conservan como unresolved-script-run; no se dividen en palabras inventadas.",
    "La puntuación se separa mediante rangos internos limitados y puede requerir revisión por escritura y variante."
  ];
  if (snapshot.language === "vi") {
    warnings.push("En vietnamita, los espacios suelen separar sílabas ortográficas, no necesariamente palabras léxicas.");
  }
  if (snapshot.language === "ko") {
    warnings.push("En coreano, cada span delimitado por espacios se publica como eojeol-candidate; no se resuelven morfemas, partículas ni palabras morfológicas.");
  }
  if (snapshot.language === "zh" || snapshot.language === "ja" || snapshot.language === "th") {
    warnings.push("El léxico interno es una semilla pequeña creada para esta implementación; no sustituye recursos completos ni revisión lingüística.");
    warnings.push("Intl.Segmenter aporta segmentos word-like solo como canal auxiliar dependiente de ICU; no cambia units/unresolvedRuns ni confirma palabras.");
  }
  if (icu.status === "unavailable") {
    warnings.push("El canal auxiliar ICU no está disponible o no pudo inicializarse; las unidades primarias no cambian.");
  }
  if (icu.issue === "iteration" || icu.issue === "invalid-span") {
    warnings.push("El canal auxiliar ICU se interrumpió; solo conserva spans validados y la adquisición primaria permanece disponible.");
  }
  if (snapshot.language === "ja") {
    warnings.push("El punto medio japonés ・ entre elementos contiguos se conserva dentro del tramo ortográfico; no confirma que el tramo sea un nombre ni una palabra.");
  }
  if (snapshot.language === "ja") {
    warnings.push("Las marcas japonesas de repetición (々, 〻, 〱–〵, ゝ/ゞ y ヽ/ヾ) se adhieren al tramo precedente; no se expanden ni se interpretan.");
  }
  if (snapshot.language === "th") {
    warnings.push("Los marcadores tailandeses ๆ y ฯ se adjuntan al tramo ortográfico precedente; su función no se interpreta.");
  }
  if (snapshot.text.includes("\u0be4") || snapshot.text.includes("\u0be5")) {
    warnings.push("U+0BE4 y U+0BE5 son puntos reservados en Unicode; se conservan como texto fuente y no se clasifican como puntuación. Para danda y doble danda en tamil se reconocen U+0964 y U+0965.");
  }
  if (["fa", "ur"].includes(snapshot.language)) {
    warnings.push("U+200C ZERO WIDTH NON-JOINER se conserva dentro del span ortográfico; no se trata como límite de palabra ni se separan sus componentes.");
  }
  if (snapshot.text.includes("\u200b")) {
    warnings.push("U+200B ZERO WIDTH SPACE se conserva literalmente y se emite como separador de ancho cero.");
  }
  if (snapshot.text.includes("\u200e") || snapshot.text.includes("\u200f") ||
      snapshot.text.includes("\u2060") || snapshot.text.includes("\u2066") ||
      snapshot.text.includes("\u2067") || snapshot.text.includes("\u2068") ||
      snapshot.text.includes("\u2069")) {
    warnings.push("Las marcas direccionales y de unión invisibles se preservan como controles de formato; no se clasifican como puntuación.");
  }
  const omissions = partial
    ? ["La cola del texto no se segmentó por alcanzar maxUnits, maxCodePoints o maxTextUnits; consulte unprocessedRange."]
    : [];
  if (icu.status === "partial") {
    omissions.push(icu.issue
      ? "El canal auxiliar ICU se interrumpió tras un fallo del runtime o un span inválido; solo se conservan segmentos validados."
      : "El canal auxiliar ICU cubre solo el prefijo procesado o alcanzó el límite independiente de segmentos; consulte processedTextUnits.");
  }

  return Object.freeze({
    extractor: "narrative-intelligence/source-text-units",
    version: SOURCE_TEXT_UNITS_VERSION,
    algorithm: "project-profile-directed-orthographic-eojeol-and-provisional-lexicon-plus-icu-advisory-2026-12",
    algorithmCoverage,
    projectId: snapshot.projectId,
    documentId: snapshot.documentId,
    revision: snapshot.revision,
    declaredLanguage: snapshot.language,
    strategy: languageStrategy,
    languageProfileId: languageProfile.profileId,
    languageProfileVersion: SOURCE_LANGUAGE_ACQUISITION_PROFILES_VERSION,
    status: partial ? "partial" : "complete",
    units,
    wordCandidates,
    eojeolCandidates,
    unresolvedRuns,
    icuWordSegmentationStatus: icu.status,
    icuWordSegmenterLocale: icu.locale,
    icuWordSegments: icu.segments,
    icuWordCandidates: icu.candidates,
    counts: Object.freeze({
      units: units.length,
      wordCandidates: wordCandidates.length,
      eojeolCandidates: eojeolCandidates.length,
      unresolvedRuns: unresolvedRuns.length,
      icuWordSegments: icu.segments.length,
      icuWordCandidates: icu.candidates.length,
      punctuation,
      whitespace
    }),
    processedTextUnits,
    processedCodePointCount,
    unprocessedRange: partial && unprocessedStart !== null
      ? Object.freeze({ start: unprocessedStart, end: snapshot.text.length })
      : null,
    warnings: Object.freeze(warnings),
    omissions: Object.freeze(omissions)
  });
}
