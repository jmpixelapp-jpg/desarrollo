/**
 * Segmentación propia para los 30 idiomas objetivo.
 * Los offsets son índices UTF-16 sobre el texto original.
 * Los léxicos zh/ja/th son semillas internas pequeñas, no diccionarios completos.
 */
export const MULTILINGUAL_SEGMENTATION_VERSION = "0.2.1";
export const MAX_SEGMENTATION_UNITS = 2_000_000;

export type SegmentationLanguage =
  | "en" | "zh" | "es" | "fr" | "de" | "ru" | "ja" | "pt" | "it" | "ar"
  | "ko" | "nl" | "hi" | "bn" | "ur" | "tr" | "pl" | "sv" | "fa" | "id"
  | "vi" | "el" | "he" | "uk" | "ro" | "cs" | "th" | "da" | "no" | "ta";

export interface TextSpan { readonly start: number; readonly end: number; readonly text: string; }
export interface TokenSpan extends TextSpan {
  readonly kind: "whitespace-unit" | "lexicon-match" | "unresolved-unit";
}
export interface MultilingualSegmentationInput {
  readonly language: SegmentationLanguage;
  readonly text: string;
  readonly maxUnits?: number;
}
export interface MultilingualSegmentationResult {
  readonly language: SegmentationLanguage;
  readonly paragraphs: readonly TextSpan[];
  readonly sentences: readonly TextSpan[];
  readonly tokens: readonly TokenSpan[];
  readonly tokenization: "whitespace-baseline" | "lexicon-baseline-with-unknowns";
  readonly warnings: readonly string[];
}

const NO_SPACE_WORD_BOUNDARIES = new Set<SegmentationLanguage>(["zh", "ja", "th"]);
const INTERNAL_LEXICONS: Readonly<Record<"zh" | "ja" | "th", readonly string[]>> = {
  zh: ["我们","今天","明天","昨天","城市","公园","花园","朋友","一起","学习","语言","文字","故事","时间","天气","很好","因为","所以","如果","但是","已经","开始","工作","生活","新的","计划","阅读","写作","一个","地方","孩子","老师","学校","可以","需要","帮助","正在","慢慢","开放","道路","河流"],
  ja: ["わたしたち","私たち","今日","明日","昨日","町","公園","庭","友達","一緒","勉強","言葉","文章","物語","時間","天気","とても","だから","しかし","もし","もう","始める","仕事","生活","新しい","計画","読む","書く","場所","子ども","先生","学校","できる","必要","助ける","少し","ゆっくり","道","川","です","ます","でした","ました","する","いる","ある","こと","もの","から","まで","そして","でも"],
  th: ["พวกเรา","วันนี้","พรุ่งนี้","เมื่อวาน","เมือง","สวนสาธารณะ","สวน","เพื่อน","ด้วยกัน","เรียน","ภาษา","ข้อความ","เรื่องราว","เวลา","อากาศ","ดีมาก","เพราะ","ดังนั้น","ถ้า","แต่","แล้ว","เริ่ม","ทำงาน","ชีวิต","ใหม่","แผน","อ่าน","เขียน","สถานที่","เด็ก","ครู","โรงเรียน","สามารถ","ต้องการ","ช่วย","กำลัง","ช้าๆ","ถนน","แม่น้ำ"]
};
const TERMINATORS: Readonly<Record<SegmentationLanguage, ReadonlySet<string>>> = Object.freeze({
  en:new Set([".","!","?","…"]), zh:new Set(["。","．",".","！","？","!","?","…"]),
  es:new Set([".","!","?","…"]), fr:new Set([".","!","?","…"]), de:new Set([".","!","?","…"]),
  ru:new Set([".","!","?","…"]), ja:new Set(["。","．",".","！","？","!","?","…"]),
  pt:new Set([".","!","?","…"]), it:new Set([".","!","?","…"]), ar:new Set([".","!","؟","…"]),
  ko:new Set([".","!","?","。","！","？","…"]), nl:new Set([".","!","?","…"]),
  hi:new Set(["।","॥",".","!","?"]), bn:new Set(["।","॥",".","!","?"]),
  ur:new Set([".","!","؟","…"]), tr:new Set([".","!","?","…"]), pl:new Set([".","!","?","…"]),
  sv:new Set([".","!","?","…"]), fa:new Set([".","!","؟","…"]), id:new Set([".","!","?","…"]),
  vi:new Set([".","!","?","…"]), el:new Set([".","!","?","…"]), he:new Set([".","!","?","…"]),
  uk:new Set([".","!","?","…"]), ro:new Set([".","!","?","…"]), cs:new Set([".","!","?","…"]),
  th:new Set([".","!","?","ฯ","…"]), da:new Set([".","!","?","…"]), no:new Set([".","!","?","…"]),
  ta:new Set([".","!","?","…"])
});
const CLOSERS = new Set(['"', "'", "”", "’", "»", "›", ")", "]", "}", "」", "』", "】", "）"]);
const isWhitespace = (value: string): boolean => /\s/u.test(value);
function span(text: string, start: number, end: number): TextSpan {
  return Object.freeze({ start, end, text: text.slice(start, end) });
}
function trimSpan(text: string, start: number, end: number): TextSpan | undefined {
  while (start < end && isWhitespace(text[start] ?? "")) start++;
  while (end > start && isWhitespace(text[end - 1] ?? "")) end--;
  return end > start ? span(text, start, end) : undefined;
}
function splitParagraphs(text: string): TextSpan[] {
  const result: TextSpan[] = [];
  const lineBreak = /\\r\\n|\\r|\\n/gu;
  let paragraphStart = 0;
  let lineStart = 0;
  for (const match of text.matchAll(lineBreak)) {
    const lineEnd = match.index ?? lineStart;
    const line = text.slice(lineStart, lineEnd);
    const nextLineStart = lineEnd + match[0].length;
    if (/^[\\t ]*$/u.test(line)) {
      const item = trimSpan(text, paragraphStart, lineStart);
      if (item) result.push(item);
      paragraphStart = nextLineStart;
    }
    lineStart = nextLineStart;
  }
  const tail = trimSpan(text, paragraphStart, text.length);
  if (tail) result.push(tail);
  return result;
}
function splitSentences(text: string, language: SegmentationLanguage): TextSpan[] {
  const result: TextSpan[] = [];
  const endings = TERMINATORS[language];
  let start = 0, cursor = 0;
  while (cursor < text.length) {
    const point = String.fromCodePoint(text.codePointAt(cursor) ?? 0);
    const next = cursor + point.length;
    if (endings.has(point)) {
      let end = next;
      while (end < text.length) {
        const following = String.fromCodePoint(text.codePointAt(end) ?? 0);
        if (!CLOSERS.has(following)) break;
        end += following.length;
      }
      const item = trimSpan(text, start, end);
      if (item) result.push(item);
      start = end; cursor = end;
    } else cursor = next;
  }
  const tail = trimSpan(text, start, text.length);
  if (tail) result.push(tail);
  return result;
}
function splitWhitespaceTokens(text: string): TokenSpan[] {
  const result: TokenSpan[] = [];
  for (const match of text.matchAll(/\S+/gu)) {
    const start = match.index ?? 0;
    result.push(Object.freeze({ ...span(text, start, start + match[0].length), kind: "whitespace-unit" }));
  }
  return result;
}
function splitLexiconTokens(text: string, language: "zh" | "ja" | "th"): TokenSpan[] {
  const words = [...INTERNAL_LEXICONS[language]].sort((a, b) => b.length - a.length);
  const result: TokenSpan[] = [];
  let cursor = 0;
  while (cursor < text.length) {
    const point = String.fromCodePoint(text.codePointAt(cursor) ?? 0);
    if (/\s/u.test(point)) { cursor += point.length; continue; }
    const match = words.find(word => text.startsWith(word, cursor));
    if (match) {
      result.push(Object.freeze({ ...span(text, cursor, cursor + match.length), kind: "lexicon-match" }));
      cursor += match.length;
      continue;
    }
    const next = cursor + point.length;
    if (/\p{M}/u.test(point) && result.length > 0) {
      const previous = result[result.length - 1]!;
      result[result.length - 1] = Object.freeze({
        ...span(text, previous.start, next),
        kind: previous.kind === "lexicon-match" ? "lexicon-match" : "unresolved-unit"
      });
    } else result.push(Object.freeze({ ...span(text, cursor, next), kind: "unresolved-unit" }));
    cursor = next;
  }
  return result;
}

export function segmentMultilingualText(input: MultilingualSegmentationInput): MultilingualSegmentationResult {
  if (!input || typeof input !== "object") throw new TypeError("La entrada es obligatoria.");
  if (typeof input.text !== "string") throw new TypeError("text debe ser una cadena.");
  if (!Object.hasOwn(TERMINATORS, input.language)) throw new TypeError("language no pertenece a los 30 idiomas objetivo.");
  const limit = input.maxUnits ?? MAX_SEGMENTATION_UNITS;
  if (!Number.isSafeInteger(limit) || limit < 0) throw new RangeError("maxUnits debe ser un entero no negativo.");
  if (input.text.length > limit) throw new RangeError("El texto supera el límite de unidades UTF-16.");
  const noSpace = NO_SPACE_WORD_BOUNDARIES.has(input.language);
  const tokens = noSpace
    ? splitLexiconTokens(input.text, input.language as "zh" | "ja" | "th")
    : splitWhitespaceTokens(input.text);
  return Object.freeze({
    language: input.language,
    paragraphs: Object.freeze(splitParagraphs(input.text)),
    sentences: Object.freeze(splitSentences(input.text, input.language)),
    tokens: Object.freeze(tokens),
    tokenization: noSpace ? "lexicon-baseline-with-unknowns" : "whitespace-baseline",
    warnings: Object.freeze([
      "Los límites de oración son heurísticos y pueden fallar con abreviaturas, decimales, elipsis y citas.",
      ...(noSpace
        ? ["El léxico interno es pequeño; las unidades desconocidas se marcan unresolved-unit y no se presentan como palabras verificadas.",
           "No resuelve contexto, flexión, homógrafos ni límites ausentes del léxico."]
        : ["Los tokens separados por espacios son una línea base, no análisis morfológico ni validación léxica."]),
      "Los offsets son índices UTF-16 sobre el texto original; no se normaliza ni modifica la entrada."
    ])
  });
}
