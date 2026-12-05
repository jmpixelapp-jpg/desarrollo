import { foldUnicodeCase } from "./unicode-case-fold.js";
import { isUnicodeLetterMarkCodePoint, isUnicodeMarkCodePoint, stripUnicodeMarks } from "./unicode-text-properties.js";
/**
 * LNG-003A: conservative, evidence-only language candidate preclassification.
 * This module never assigns a language or a confidence value.
 */
import { LANGUAGE_CATALOG } from "./language-catalog.js";
import type { CataloguedLanguageCode, LanguageCatalogEntry } from "./language-catalog.js";
import { profileUnicodeScriptAndDirection } from "./unicode-script-profile.js";
import type {
  FirstStrongDirection,
  ScriptProfileComplete,
  TextDirectionFlow,
  UnicodeScriptCode,
  UnicodeScriptProfileResult
} from "./unicode-script-profile.js";

export const LANGUAGE_EVIDENCE_SCHEMA_VERSION = "1.1.0" as const;
export const LANGUAGE_EVIDENCE_OPERATION = "collect-language-evidence-candidates" as const;
export const MAX_LANGUAGE_EVIDENCE_TEXT_UNITS = 1024 * 1024;
export const DEFAULT_LANGUAGE_EVIDENCE_TOKENS = 16_384;
export const MAX_LANGUAGE_EVIDENCE_TOKENS = 32_768;
export const DEFAULT_LANGUAGE_EVIDENCE_SPANS = 16;
export const MAX_LANGUAGE_EVIDENCE_SPANS = 64;
export const DEFAULT_LANGUAGE_EVIDENCE_CANDIDATES = 30;
export const MAX_LANGUAGE_EVIDENCE_CANDIDATES = 30;

export interface LanguageEvidenceLimits {
  readonly maxTextUnits?: number;
  readonly maxTokens?: number;
  readonly maxEvidenceSpansPerCandidate?: number;
  readonly maxCandidates?: number;
}

export interface LanguageEvidenceSpan {
  readonly startUtf16: number;
  readonly endUtf16: number;
  readonly text: string;
  readonly normalizedToken: string;
  readonly matchKind: "whole-token" | "substring";
}

export interface LanguageEvidenceCandidate {
  readonly baseLanguage: CataloguedLanguageCode;
  readonly nameEs: string;
  readonly scriptCompatible: boolean;
  readonly observedScripts: readonly UnicodeScriptCode[];
  readonly evidenceKinds: readonly ("script-compatibility" | "lexical-marker" | "substring-marker")[];
  readonly distinctMarkerCount: number;
  readonly matchedMarkerOccurrences: number;
  readonly omittedDistinctMarkers: number;
  readonly evidence: readonly LanguageEvidenceSpan[];
}

export interface LanguageEvidenceSuccess {
  readonly schemaVersion: typeof LANGUAGE_EVIDENCE_SCHEMA_VERSION;
  readonly operation: typeof LANGUAGE_EVIDENCE_OPERATION;
  readonly status: "complete" | "partial";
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
    readonly tag: "und";
    readonly status: "undetermined";
    readonly reason: "candidate-evidence-is-not-calibrated-language-detection";
  };
  readonly writingSystem: {
    readonly status: ScriptProfileComplete["writingSystem"]["status"];
    readonly scripts: ScriptProfileComplete["writingSystem"]["scripts"];
    readonly unclassifiedLetterCount: number;
    readonly letterCount: number;
  };
  readonly direction: {
    readonly flow: TextDirectionFlow;
    readonly firstStrong: FirstStrongDirection;
    readonly ltrLetterCount: number;
    readonly rtlLetterCount: number;
    readonly bidiControlCount: number;
  };
  readonly candidates: readonly LanguageEvidenceCandidate[];
  readonly variantAnalysis: {
    readonly status: "not-evaluated";
    readonly reason: "variant-markers-and-calibration-not-implemented";
  };
  readonly metrics: {
    readonly tokensExamined: number;
    readonly lexicalMarkerOccurrences: number;
    readonly substringMarkerOccurrences: number;
    readonly candidateCountBeforeLimit: number;
    readonly omittedCandidates: number;
    readonly omittedEvidenceSpans: number;
    readonly tokenBudgetReached: boolean;
  };
  readonly warnings: readonly string[];
  readonly limitations: readonly string[];
}

export interface LanguageEvidenceFailure {
  readonly schemaVersion: typeof LANGUAGE_EVIDENCE_SCHEMA_VERSION;
  readonly operation: typeof LANGUAGE_EVIDENCE_OPERATION;
  readonly status: "rejected" | "unavailable";
  readonly source: null;
  readonly language: {
    readonly tag: "und";
    readonly status: "undetermined";
    readonly reason: "candidate-evidence-is-not-calibrated-language-detection";
  };
  readonly candidates: readonly [];
  readonly error: {
    readonly code: string;
    readonly message: string;
    readonly offsetUtf16?: number;
  };
}

export type LanguageEvidenceResult = LanguageEvidenceSuccess | LanguageEvidenceFailure;

interface CandidateAccumulator {
  readonly entry: LanguageCatalogEntry;
  readonly scriptCompatible: boolean;
  readonly observedScripts: readonly UnicodeScriptCode[];
  readonly distinctMarkers: Set<string>;
  readonly wholeTokenMarkers: Set<string>;
  readonly substringMarkers: Set<string>;
  readonly evidence: LanguageEvidenceSpan[];
  matchedMarkerOccurrences: number;
  omittedDistinctMarkers: number;
}

const LANGUAGE_MARKERS: Readonly<Record<CataloguedLanguageCode, readonly string[]>> = Object.freeze({
  en: ["the", "and", "but", "with", "from", "have", "this", "that", "not", "you", "are", "was", "were", "their"],
  zh: [],
  es: ["el", "la", "los", "las", "una", "uno", "pero", "con", "para", "como", "está", "también", "porque", "noche"],
  fr: ["le", "les", "une", "des", "mais", "avec", "pour", "dans", "est", "pas", "cette", "sont", "aussi", "nuit"],
  de: ["der", "die", "das", "und", "mit", "nicht", "eine", "einen", "ist", "sind", "auch", "weil", "nacht"],
  ru: ["что", "это", "для", "она", "они", "был", "были", "также", "который", "если"],
  ja: [],
  pt: ["não", "uma", "um", "você", "também", "com", "para", "está", "porque", "muito", "noite"],
  it: ["il", "lo", "gli", "della", "che", "per", "con", "sono", "non", "una", "anche", "notte"],
  ar: ["هذا", "هذه", "ذلك", "التي", "الذي", "كان", "كانت", "لذلك", "هناك"],
  ko: ["그리고", "에서", "으로", "아니다", "있는", "것은", "하지만", "때문에"],
  nl: ["het", "een", "van", "niet", "met", "zijn", "voor", "maar", "deze", "omdat"],
  hi: ["और", "है", "हैं", "में", "का", "की", "से", "को", "यह", "था", "लिए"],
  bn: ["এবং", "এই", "আমি", "আপনি", "হয়", "না", "থেকে", "একটি"],
  ur: ["اور", "ہے", "ہیں", "یہ", "میں", "کے", "کی", "کا", "تھا", "لیے"],
  tr: ["ve", "bir", "için", "ile", "değil", "bu", "çok", "olarak", "gibi"],
  pl: ["jest", "nie", "że", "dla", "oraz", "przez", "który", "która", "są", "się"],
  sv: ["och", "det", "att", "som", "inte", "med", "för", "är", "en", "ett"],
  fa: ["این", "است", "برای", "به", "از", "در", "که", "بود", "همچنین"],
  id: ["yang", "dan", "untuk", "dengan", "tidak", "dari", "ini", "itu"],
  vi: ["và", "là", "của", "cho", "không", "những", "trong", "được"],
  el: ["και", "το", "της", "είναι", "σε", "με", "για", "από", "δεν"],
  he: ["של", "את", "הוא", "היא", "זה", "לא", "עם", "אשר"],
  uk: ["що", "це", "для", "вона", "вони", "був", "була", "також", "який"],
  ro: ["și", "este", "în", "cu", "pentru", "care", "din", "nu", "sunt"],
  cs: ["je", "se", "že", "pro", "jako", "který", "která", "není", "jsou"],
  th: [],
  da: ["og", "det", "at", "som", "ikke", "med", "for", "er", "en", "et"],
  no: ["og", "det", "som", "ikke", "med", "for", "er", "en", "et", "jeg"],
  ta: []
});

const LANGUAGE_MARKER_EXTENSIONS: Readonly<Partial<Record<CataloguedLanguageCode, readonly string[]>>> = Object.freeze({
  en: ["although", "because", "however", "therefore", "perhaps", "several", "another", "enough", "throughout", "within", "whose", "whether"],
  es: ["aunque", "mientras", "siempre", "nunca", "todavía", "entonces", "durante", "quizás", "quienes", "aquello", "sería", "habrían"],
  fr: ["toujours", "jamais", "cependant", "pourtant", "lorsque", "puisque", "pendant", "depuis", "étaient", "avaient", "plusieurs", "quelque"],
  de: ["während", "obwohl", "deshalb", "trotzdem", "zwischen", "niemals", "vorher", "danach", "welcher", "welches", "mehrere", "vielleicht"],
  ru: ["потому", "чтобы", "хотя", "никогда", "всегда", "сейчас", "почему", "между", "несколько", "возможно", "вместе", "однажды"],
  pt: ["sempre", "nunca", "embora", "enquanto", "portanto", "talvez", "durante", "entretanto", "ninguém", "algumas", "qualquer", "deveria"],
  it: ["perché", "sebbene", "tuttavia", "durante", "sempre", "nessuno", "qualcuno", "mentre", "quindi", "oppure", "qualunque", "sarebbe"],
  ar: ["لأن", "الكتاب", "جديد", "المنزل", "دائما", "أبدا", "ربما", "الذين", "يمكن", "أيضا", "لكن", "عندما"],
  ko: ["왜냐하면", "그래서", "그러나", "그동안", "이것", "그것", "어디", "항상", "절대로", "함께", "먼저", "이야기"],
  nl: ["terwijl", "hoewel", "daarom", "misschien", "wanneer", "waarom", "tijdens", "meerdere", "niemand", "iedereen", "daardoor", "eindelijk"],
  hi: ["क्योंकि", "लेकिन", "हालाँकि", "इसलिए", "हमेशा", "कभी", "शायद", "कहानी", "समय", "लोग", "किसी", "कहाँ"],
  bn: ["কারণ", "কিন্তু", "যখন", "তখন", "সবসময়", "কখনও", "সেখানে", "এখানে", "আমরা", "তাদের", "গল্প", "সময়"],
  ur: ["کیونکہ", "نہیں", "ہمیشہ", "کبھی", "شاید", "کہانی", "وقت", "لوگ", "درمیان", "اگر", "لیکن", "کہاں"],
  tr: ["çünkü", "ancak", "rağmen", "herhangi", "birlikte", "hiçbir", "sonrasında", "öncesinde", "hikâye", "arasında", "özellikle", "muhtemelen"],
  pl: ["ponieważ", "chociaż", "jednak", "zawsze", "nigdy", "później", "wcześniej", "pomiędzy", "dlaczego", "opowieść", "ktokolwiek", "niektóre"],
  sv: ["eftersom", "medan", "därför", "ändå", "kanske", "aldrig", "alltid", "fortfarande", "berättelse", "människor", "någon", "flera"],
  fa: ["زیرا", "خوب", "داستان", "همیشه", "هرگز", "شاید", "هنوز", "دوباره", "بنابراین", "وقتی", "مردم", "میان"],
  id: ["karena", "tetapi", "namun", "selalu", "pernah", "mungkin", "meskipun", "sehingga", "kemudian", "cerita", "waktu", "mereka"],
  vi: ["vì", "nhưng", "luôn", "chưa", "trước", "sau", "giữa", "chuyện", "người", "nếu", "dù", "đang"],
  el: ["επειδή", "αλλά", "πάντα", "ποτέ", "ίσως", "ανάμεσα", "χωρίς", "ιστορία", "χρόνος", "άνθρωποι", "μπορεί", "ενώ"],
  he: ["מפני", "שלום", "אבל", "כאשר", "תמיד", "לעולם", "אולי", "אחרי", "לפני", "סיפור", "אנשים", "בגלל"],
  uk: ["тому", "але", "завжди", "ніколи", "можливо", "після", "перед", "між", "історія", "люди", "час", "хоча"],
  ro: ["deoarece", "întotdeauna", "niciodată", "poate", "după", "înainte", "între", "poveste", "oameni", "timp", "oricine", "nimeni"],
  cs: ["protože", "ačkoli", "vždy", "nikdy", "možná", "potom", "před", "mezi", "příběh", "lidé", "čas", "někdo"],
  da: ["fordi", "selvom", "altid", "aldrig", "måske", "efter", "før", "mellem", "historie", "mennesker", "stadig", "allerede"],
  no: ["fordi", "alltid", "aldri", "kanskje", "etter", "før", "mellom", "historie", "mennesker", "fortsatt", "allerede", "sammen"]
});

const ALL_LANGUAGE_MARKERS = Object.freeze(
  Object.fromEntries(LANGUAGE_CATALOG.map(entry => [
    entry.tag,
    Object.freeze([
      ...LANGUAGE_MARKERS[entry.tag],
      ...(LANGUAGE_MARKER_EXTENSIONS[entry.tag] ?? [])
    ])
  ])) as Record<CataloguedLanguageCode, readonly string[]>
);

const SUBSTRING_MARKERS: Readonly<Partial<Record<CataloguedLanguageCode, readonly string[]>>> = Object.freeze({
  zh: ["因为", "但是", "我们", "他们", "没有", "这个", "一个", "已经", "可以", "所以", "如果", "什么", "时候", "这样", "不过", "因此", "虽然", "还是", "自己", "知道"],
  ja: ["です", "ます", "でした", "ません", "する", "した", "して", "いる", "ある", "こと", "もの", "ため", "から", "まで", "そして", "しかし", "では", "には", "という", "それ", "これ", "その", "また", "ので", "ように", "だった", "ない"],
  th: ["และ", "เป็น", "ใน", "ของ", "ที่", "ได้", "ไม่", "มี", "จะ", "ให้", "จาก", "กับ", "ว่า", "นี้", "นั้น", "เรา", "แต่", "เมื่อ", "เพราะ", "แล้ว", "อยู่", "คือ", "ต้อง", "ด้วย"],
  ta: ["மற்றும்", "இது", "அது", "ஒரு", "என்று", "உள்ள", "இல்", "க்கு", "இன்", "ஆக", "அவர்", "நான்", "நாம்", "என", "பிறகு", "ஆனால்", "இருந்து", "செய்து", "என்பது", "உடன்"]
});

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === "object" && value !== null && !Array.isArray(value);
const isSafeInteger = (value: unknown): value is number =>
  typeof value === "number" && Number.isSafeInteger(value);
const validLimit = (value: unknown, maximum: number): value is number =>
  isSafeInteger(value) && value >= 0 && value <= maximum;
function* iterateUnicodeWordRuns(text: string): IterableIterator<{ readonly text: string; readonly index: number }> {
  let runStart = -1;
  let offset = 0;
  for (const scalar of text) {
    const point = scalar.codePointAt(0);
    const isLetterOrMark = point !== undefined && isUnicodeLetterMarkCodePoint(point);
    if (isLetterOrMark && runStart < 0) runStart = offset;
    else if (!isLetterOrMark && runStart >= 0) {
      yield Object.freeze({ text: text.slice(runStart, offset), index: runStart });
      runStart = -1;
    }
    offset += scalar.length;
  }
  if (runStart >= 0) yield Object.freeze({ text: text.slice(runStart), index: runStart });
}
const UNDETERMINED = Object.freeze({
  tag: "und" as const,
  status: "undetermined" as const,
  reason: "candidate-evidence-is-not-calibrated-language-detection" as const
});
const LIMITATIONS = Object.freeze([
  "Los marcadores léxicos son una lista curada inicial, no un corpus estadístico ni un modelo lingüístico.",
  "Los conteos de candidatos no son probabilidades ni confianza calibrada y nunca se convierten en asignación de idioma.",
  "Los marcadores por subcadena para chino, japonés, tailandés y tamil son señales heurísticas; no equivalen a segmentación de palabras y pueden coincidir con partes de palabras o expresiones compartidas.",
  "La compatibilidad de escritura solo reduce candidatos; las escrituras compartidas no distinguen por sí solas idiomas.",
  "La detección de idioma mixto a nivel de oración, las citas y los nombres propios siguen pendientes.",
  "Las variantes regionales no se evalúan en esta fase; el resultado conserva und.",
  "La cobertura debe medirse por idioma, variante, género, longitud y formato antes de habilitar decisiones automáticas."
]);

function normalizeMarker(value: string): string {
  return foldUnicodeCase(value);
}

interface NormalizedSourceRange {
  readonly startUtf16: number;
  readonly endUtf16: number;
}

interface NormalizedTokenWithSourceMap {
  readonly text: string;
  readonly sourceRanges: readonly NormalizedSourceRange[];
}

/**
 * Normalizes each base-plus-combining-mark run separately so every normalized
 * UTF-16 unit can be mapped back to the exact literal source range.
 */
function normalizeTokenWithSourceMap(value: string): NormalizedTokenWithSourceMap {
  let normalizedText = "";
  const sourceRanges: NormalizedSourceRange[] = [];

  for (let cursor = 0; cursor < value.length;) {
    const clusterStart = cursor;
    const firstPoint = value.codePointAt(cursor);
    if (firstPoint === undefined) break;
    cursor += firstPoint > 0xffff ? 2 : 1;

    while (cursor < value.length) {
      const point = value.codePointAt(cursor);
      if (point === undefined) break;
      const next = String.fromCodePoint(point);
      if (!isUnicodeMarkCodePoint(point)) break;
      cursor += point > 0xffff ? 2 : 1;
    }

    const normalizedCluster = normalizeMarker(value.slice(clusterStart, cursor));
    normalizedText += normalizedCluster;
    for (let index = 0; index < normalizedCluster.length; index++) {
      sourceRanges.push(Object.freeze({ startUtf16: clusterStart, endUtf16: cursor }));
    }
  }

  return { text: normalizedText, sourceRanges: Object.freeze(sourceRanges) };
}

function buildMarkerIndex(
  markerSets: Readonly<Partial<Record<CataloguedLanguageCode, readonly string[]>>>
): Map<string, readonly CataloguedLanguageCode[]> {
  const mutable = new Map<string, CataloguedLanguageCode[]>();
  for (const rawLanguage of Object.keys(markerSets)) {
    const language = rawLanguage as CataloguedLanguageCode;
    for (const rawMarker of markerSets[language] ?? []) {
      const marker = normalizeMarker(rawMarker);
      const current = mutable.get(marker) ?? [];
      if (!current.includes(language)) current.push(language);
      mutable.set(marker, current);
    }
  }
  const index = new Map<string, readonly CataloguedLanguageCode[]>();
  for (const [marker, languages] of mutable) {
    index.set(marker, Object.freeze([...languages].sort()));
  }
  return index;
}

const MARKER_INDEX = buildMarkerIndex(ALL_LANGUAGE_MARKERS);

// Arabic, Urdu, Persian and Hebrew often omit vowel marks in ordinary writing.
// Match those optional marks for candidate retrieval while preserving the
// literal source span. Do not fold marks for Vietnamese or Indic languages.
const OPTIONAL_DIACRITIC_LANGUAGES = new Set<CataloguedLanguageCode>(["ar", "ur", "fa", "he"]);
function normalizeWithoutOptionalMarks(value: string): string {
  return stripUnicodeMarks(foldUnicodeCase(value));
}
function buildOptionalDiacriticMarkerIndex(): Map<string, readonly CataloguedLanguageCode[]> {
  const mutable = new Map<string, CataloguedLanguageCode[]>();
  for (const language of OPTIONAL_DIACRITIC_LANGUAGES) {
    for (const rawMarker of ALL_LANGUAGE_MARKERS[language]) {
      const marker = normalizeWithoutOptionalMarks(rawMarker);
      const current = mutable.get(marker) ?? [];
      if (!current.includes(language)) current.push(language);
      mutable.set(marker, current);
    }
  }
  return new Map([...mutable].map(([marker, languages]) =>
    [marker, Object.freeze([...languages].sort())]
  ));
}
const OPTIONAL_DIACRITIC_MARKER_INDEX = buildOptionalDiacriticMarkerIndex();
const SUBSTRING_MARKER_INDEX = buildMarkerIndex(SUBSTRING_MARKERS);

interface SubstringMarkerTrieNode {
  readonly children: Map<string, SubstringMarkerTrieNode>;
  markerIndex: number | undefined;
}

const SUBSTRING_MARKER_ENTRIES = Object.freeze([...SUBSTRING_MARKER_INDEX.entries()]);

function buildSubstringMarkerTrie(): SubstringMarkerTrieNode {
  const root: SubstringMarkerTrieNode = { children: new Map(), markerIndex: undefined };
  for (let markerIndex = 0; markerIndex < SUBSTRING_MARKER_ENTRIES.length; markerIndex++) {
    const marker = SUBSTRING_MARKER_ENTRIES[markerIndex]![0];
    let node = root;
    for (let cursor = 0; cursor < marker.length; cursor++) {
      const unit = marker[cursor]!;
      let next = node.children.get(unit);
      if (next === undefined) {
        next = { children: new Map(), markerIndex: undefined };
        node.children.set(unit, next);
      }
      node = next;
    }
    node.markerIndex = markerIndex;
  }
  return root;
}

const SUBSTRING_MARKER_TRIE = buildSubstringMarkerTrie();

/**
 * Finds all overlapping substring markers in one trie pass per source offset.
 * Match arrays retain source order; callers iterate marker rows in the original
 * index order to preserve the evidence ranking and first-span semantics.
 */
function findSubstringMarkerMatches(
  normalizedText: string
): readonly (readonly number[] | undefined)[] {
  const matches: (number[] | undefined)[] = new Array(SUBSTRING_MARKER_ENTRIES.length);
  for (let start = 0; start < normalizedText.length; start++) {
    let node = SUBSTRING_MARKER_TRIE;
    for (let cursor = start; cursor < normalizedText.length; cursor++) {
      const next = node.children.get(normalizedText[cursor]!);
      if (next === undefined) break;
      node = next;
      if (node.markerIndex !== undefined) {
        const markerMatches = matches[node.markerIndex] ?? [];
        markerMatches.push(start);
        matches[node.markerIndex] = markerMatches;
      }
    }
  }
  return matches;
}

const CATALOG_BY_LANGUAGE = new Map<CataloguedLanguageCode, LanguageCatalogEntry>(
  LANGUAGE_CATALOG.map((entry) => [entry.tag, entry])
);
const SUBSTRING_MARKER_SCRIPT_CODES: ReadonlySet<UnicodeScriptCode> = new Set(
  [...new Set(SUBSTRING_MARKER_ENTRIES.flatMap(([, languages]) => languages))]
    .flatMap(language => CATALOG_BY_LANGUAGE.get(language)?.scripts ?? [])
);

function reject(
  status: "rejected" | "unavailable",
  code: string,
  message: string,
  offsetUtf16?: number
): LanguageEvidenceFailure {
  return Object.freeze({
    schemaVersion: LANGUAGE_EVIDENCE_SCHEMA_VERSION,
    operation: LANGUAGE_EVIDENCE_OPERATION,
    status,
    source: null,
    language: UNDETERMINED,
    candidates: Object.freeze([]) as readonly [],
    error: Object.freeze({
      code,
      message,
      ...(offsetUtf16 === undefined ? {} : { offsetUtf16 })
    })
  });
}

function createAccumulator(
  entry: LanguageCatalogEntry,
  observedScripts: readonly UnicodeScriptCode[],
  unclassifiedLetterCount: number
): CandidateAccumulator {
  const scriptCompatible = observedScripts.length > 0 &&
    unclassifiedLetterCount === 0 &&
    observedScripts.every((script) => entry.scripts.includes(script));
  return {
    entry,
    scriptCompatible,
    observedScripts: Object.freeze(entry.scripts.filter((script) => observedScripts.includes(script))),
    distinctMarkers: new Set<string>(),
    wholeTokenMarkers: new Set<string>(),
    substringMarkers: new Set<string>(),
    evidence: [],
    matchedMarkerOccurrences: 0,
    omittedDistinctMarkers: 0
  };
}

/** Collects deterministic evidence for one pre-segmented block; language always stays undetermined. */
export function collectLanguageEvidenceCandidates(input: unknown): LanguageEvidenceResult {
  return collectLanguageEvidenceCandidatesInternal(input);
}

/**
 * Internal runtime path: reuse a script profile that was computed for this exact
 * block immediately beforehand. This helper is deliberately not re-exported by
 * the package barrel; it is not a new public API or a language-assignment hook.
 */
export function collectLanguageEvidenceCandidatesWithScriptProfile(
  input: unknown,
  scriptProfile: UnicodeScriptProfileResult
): LanguageEvidenceResult {
  return collectLanguageEvidenceCandidatesInternal(input, scriptProfile);
}

function collectLanguageEvidenceCandidatesInternal(
  input: unknown,
  suppliedScriptProfile?: UnicodeScriptProfileResult
): LanguageEvidenceResult {
  if (!isRecord(input)) return reject("rejected", "invalid-input", "La solicitud debe ser un objeto.");
  const text = input.text;
  if (typeof text !== "string") return reject("rejected", "invalid-text", "El texto de origen debe ser una cadena.");
  if (input.limits !== undefined && !isRecord(input.limits)) {
    return reject("rejected", "invalid-limits", "Los límites deben formar un objeto.");
  }

  const limits = isRecord(input.limits) ? input.limits : {};
  const maxTextUnits = limits.maxTextUnits ?? MAX_LANGUAGE_EVIDENCE_TEXT_UNITS;
  const maxTokens = limits.maxTokens ?? DEFAULT_LANGUAGE_EVIDENCE_TOKENS;
  const maxEvidenceSpans = limits.maxEvidenceSpansPerCandidate ?? DEFAULT_LANGUAGE_EVIDENCE_SPANS;
  const maxCandidates = limits.maxCandidates ?? DEFAULT_LANGUAGE_EVIDENCE_CANDIDATES;

  if (!validLimit(maxTextUnits, MAX_LANGUAGE_EVIDENCE_TEXT_UNITS) ||
      !validLimit(maxTokens, MAX_LANGUAGE_EVIDENCE_TOKENS) ||
      !validLimit(maxEvidenceSpans, MAX_LANGUAGE_EVIDENCE_SPANS) ||
      !isSafeInteger(maxCandidates) || maxCandidates < 1 || maxCandidates > MAX_LANGUAGE_EVIDENCE_CANDIDATES) {
    return reject("rejected", "invalid-budget", "Uno o más límites están fuera de los rangos admitidos.");
  }

  const scriptResult = suppliedScriptProfile ?? profileUnicodeScriptAndDirection({
    projectId: input.projectId,
    documentId: input.documentId,
    revision: input.revision,
    blockId: input.blockId,
    startUtf16: input.startUtf16,
    ...(input.documentTextLengthUtf16 === undefined
      ? {}
      : { documentTextLengthUtf16: input.documentTextLengthUtf16 }),
    text,
    limits: { maxTextUnits }
  });
  if (scriptResult.status !== "complete") {
    return reject(
      scriptResult.status === "unavailable" ? "unavailable" : "rejected",
      scriptResult.error.code,
      scriptResult.error.message,
      scriptResult.error.offsetUtf16
    );
  }
  if (suppliedScriptProfile !== undefined) {
    const source = scriptResult.source;
    const documentLengthMatches = input.documentTextLengthUtf16 === undefined ||
      source.documentTextLengthUtf16 === input.documentTextLengthUtf16;
    if (source.projectId !== input.projectId ||
        source.documentId !== input.documentId ||
        source.revision !== input.revision ||
        source.blockId !== input.blockId ||
        source.startUtf16 !== input.startUtf16 ||
        source.endUtf16 !== (input.startUtf16 as number) + text.length ||
        source.textLengthUtf16 !== text.length ||
        !documentLengthMatches) {
      return reject("rejected", "precomputed-script-profile-source-mismatch",
        "El perfil Unicode reutilizado no corresponde exactamente al bloque de origen.");
    }
  }

  const observedScripts = scriptResult.writingSystem.scripts.map((script) => script.code);
  const hasSubstringMarkerScript = observedScripts.some(script => SUBSTRING_MARKER_SCRIPT_CODES.has(script));
  const accumulators = new Map<CataloguedLanguageCode, CandidateAccumulator>();
  const ensureCandidate = (language: CataloguedLanguageCode): CandidateAccumulator => {
    const existing = accumulators.get(language);
    if (existing) return existing;
    const entry = CATALOG_BY_LANGUAGE.get(language);
    if (!entry) throw new Error("El catálogo y el índice de marcadores no están sincronizados.");
    const created = createAccumulator(entry, observedScripts, scriptResult.writingSystem.unclassifiedLetterCount);
    accumulators.set(language, created);
    return created;
  };

  if (observedScripts.length > 0 && scriptResult.writingSystem.unclassifiedLetterCount === 0) {
    for (const entry of LANGUAGE_CATALOG) {
      const candidate = createAccumulator(entry, observedScripts, 0);
      if (candidate.scriptCompatible) accumulators.set(entry.tag, candidate);
    }
  }

  let tokensExamined = 0;
  let lexicalMarkerOccurrences = 0;
  let substringMarkerOccurrences = 0;
  let tokenBudgetReached = false;

  const recordMarkerEvidence = (
    language: CataloguedLanguageCode,
    normalizedMarker: string,
    span: LanguageEvidenceSpan
  ): void => {
    const candidate = ensureCandidate(language);
    candidate.matchedMarkerOccurrences++;
    if (span.matchKind === "substring") candidate.substringMarkers.add(normalizedMarker);
    else candidate.wholeTokenMarkers.add(normalizedMarker);
    if (candidate.distinctMarkers.has(normalizedMarker)) return;
    candidate.distinctMarkers.add(normalizedMarker);
    if (candidate.evidence.length < maxEvidenceSpans) candidate.evidence.push(span);
    else candidate.omittedDistinctMarkers++;
  };
  for (const match of iterateUnicodeWordRuns(text)) {
    if (tokensExamined >= maxTokens) {
      tokenBudgetReached = true;
      break;
    }
    tokensExamined++;
    const literalToken = match.text;
    const normalizedToken = normalizeMarker(literalToken);
    const matchedLanguages = MARKER_INDEX.get(normalizedToken);
    if (matchedLanguages) {
      lexicalMarkerOccurrences++;
      const startUtf16 = scriptResult.source.startUtf16 + match.index;
      const span: LanguageEvidenceSpan = Object.freeze({
        startUtf16,
        endUtf16: startUtf16 + literalToken.length,
        text: literalToken,
        normalizedToken,
        matchKind: "whole-token"
      });

      for (const language of matchedLanguages) {
        recordMarkerEvidence(language, normalizedToken, span);
      }
    }

    const optionalMarkKey = normalizeWithoutOptionalMarks(literalToken);
    const optionalMarkLanguages = OPTIONAL_DIACRITIC_MARKER_INDEX.get(optionalMarkKey);
    if (optionalMarkLanguages) {
      const newOptionalMatches = optionalMarkLanguages.filter(language => !matchedLanguages?.includes(language));
      if (newOptionalMatches.length > 0) {
        if (!matchedLanguages) lexicalMarkerOccurrences++;
        const startUtf16 = scriptResult.source.startUtf16 + match.index;
        const optionalSpan: LanguageEvidenceSpan = Object.freeze({
          startUtf16,
          endUtf16: startUtf16 + literalToken.length,
          text: literalToken,
          normalizedToken: optionalMarkKey,
          matchKind: "whole-token"
        });
        for (const language of newOptionalMatches) {
          recordMarkerEvidence(language, optionalMarkKey, optionalSpan);
        }
      }
    }

    if (hasSubstringMarkerScript && SUBSTRING_MARKER_ENTRIES.length > 0) {
      const normalizedSource = normalizeTokenWithSourceMap(literalToken);
      const matchesByMarker = findSubstringMarkerMatches(normalizedSource.text);
      for (let markerOrder = 0; markerOrder < SUBSTRING_MARKER_ENTRIES.length; markerOrder++) {
        const markerRow = SUBSTRING_MARKER_ENTRIES[markerOrder]!;
        const substringMarker = markerRow[0];
        const substringLanguages = markerRow[1];
        const markerStarts = matchesByMarker[markerOrder];
        if (markerStarts === undefined) continue;
        for (const markerStart of markerStarts) {
          const firstRange = normalizedSource.sourceRanges[markerStart];
          const lastRange = normalizedSource.sourceRanges[markerStart + substringMarker.length - 1];
          if (firstRange && lastRange) {
            const sourceStart = firstRange.startUtf16;
            const sourceEnd = lastRange.endUtf16;
            const markerText = literalToken.slice(sourceStart, sourceEnd);
            const absoluteStart = scriptResult.source.startUtf16 + match.index + sourceStart;
            const substringSpan: LanguageEvidenceSpan = Object.freeze({
              startUtf16: absoluteStart,
              endUtf16: absoluteStart + markerText.length,
              text: markerText,
              normalizedToken: substringMarker,
              matchKind: "substring"
            });
            substringMarkerOccurrences++;
            for (const language of substringLanguages) {
              recordMarkerEvidence(language, substringMarker, substringSpan);
            }
          }
        }
      }
    }
  }

  const ranked = [...accumulators.values()].sort((left, right) => {
    const distinct = right.distinctMarkers.size - left.distinctMarkers.size;
    if (distinct !== 0) return distinct;
    const occurrences = right.matchedMarkerOccurrences - left.matchedMarkerOccurrences;
    if (occurrences !== 0) return occurrences;
    if (left.scriptCompatible !== right.scriptCompatible) return left.scriptCompatible ? -1 : 1;
    return left.entry.tag < right.entry.tag ? -1 : left.entry.tag > right.entry.tag ? 1 : 0;
  });

  const omittedCandidates = Math.max(0, ranked.length - maxCandidates);
  const selected = ranked.slice(0, maxCandidates);
  const omittedEvidenceSpans = selected.reduce((sum, candidate) => sum + candidate.omittedDistinctMarkers, 0);
  const partial = tokenBudgetReached || omittedCandidates > 0 || omittedEvidenceSpans > 0;
  const candidates: LanguageEvidenceCandidate[] = selected.map((candidate) => {
    const evidenceKinds: ("script-compatibility" | "lexical-marker" | "substring-marker")[] = [];
    if (candidate.scriptCompatible) evidenceKinds.push("script-compatibility");
    if (candidate.wholeTokenMarkers.size > 0) evidenceKinds.push("lexical-marker");
    if (candidate.substringMarkers.size > 0) evidenceKinds.push("substring-marker");
    return Object.freeze({
      baseLanguage: candidate.entry.tag,
      nameEs: candidate.entry.nameEs,
      scriptCompatible: candidate.scriptCompatible,
      observedScripts: candidate.observedScripts,
      evidenceKinds: Object.freeze(evidenceKinds),
      distinctMarkerCount: candidate.distinctMarkers.size,
      matchedMarkerOccurrences: candidate.matchedMarkerOccurrences,
      omittedDistinctMarkers: candidate.omittedDistinctMarkers,
      evidence: Object.freeze([...candidate.evidence])
    });
  });

  const warnings = [
    "No se asigna idioma: los candidatos son evidencia preliminar y requieren calibración independiente."
  ];
  if (substringMarkerOccurrences > 0) warnings.push("Se encontraron marcadores por subcadena en secuencias continuas (zh/ja/th) o formas aglutinadas (ta); se conservan como evidencia literal, no como palabras segmentadas.");
  if (tokenBudgetReached) warnings.push("Se alcanzó el presupuesto de tokens; la lista de candidatos puede estar incompleta.");
  if (omittedCandidates > 0) warnings.push("Se omitieron candidatos por el límite configurado.");
  if (omittedEvidenceSpans > 0) warnings.push("Se limitaron spans de evidencia por candidato; los contadores incluyen las coincidencias omitidas.");

  return Object.freeze({
    schemaVersion: LANGUAGE_EVIDENCE_SCHEMA_VERSION,
    operation: LANGUAGE_EVIDENCE_OPERATION,
    status: partial ? "partial" : "complete",
    source: Object.freeze({
      projectId: scriptResult.source.projectId,
      documentId: scriptResult.source.documentId,
      revision: scriptResult.source.revision,
      blockId: scriptResult.source.blockId,
      startUtf16: scriptResult.source.startUtf16,
      endUtf16: scriptResult.source.endUtf16,
      textLengthUtf16: scriptResult.source.textLengthUtf16
    }),
    language: UNDETERMINED,
    writingSystem: Object.freeze({
      status: scriptResult.writingSystem.status,
      scripts: scriptResult.writingSystem.scripts,
      unclassifiedLetterCount: scriptResult.writingSystem.unclassifiedLetterCount,
      letterCount: scriptResult.writingSystem.letterCount
    }),
    direction: Object.freeze({
      flow: scriptResult.direction.flow,
      firstStrong: scriptResult.direction.firstStrong,
      ltrLetterCount: scriptResult.direction.ltrLetterCount,
      rtlLetterCount: scriptResult.direction.rtlLetterCount,
      bidiControlCount: scriptResult.direction.bidiControlCount
    }),
    candidates: Object.freeze(candidates),
    variantAnalysis: Object.freeze({
      status: "not-evaluated",
      reason: "variant-markers-and-calibration-not-implemented"
    }),
    metrics: Object.freeze({
      tokensExamined,
      lexicalMarkerOccurrences,
      substringMarkerOccurrences,
      candidateCountBeforeLimit: ranked.length,
      omittedCandidates,
      omittedEvidenceSpans,
      tokenBudgetReached
    }),
    warnings: Object.freeze(warnings),
    limitations: LIMITATIONS
  });
}
