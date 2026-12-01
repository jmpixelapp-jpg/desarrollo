import type { DocumentSnapshot, OperationResult } from "./contracts.js";

export const MULTILINGUAL_SURFACE_ANALYSIS_VERSION = "0.1.0";
export const MAX_MULTILINGUAL_SURFACE_UNITS = 2_000_000;

export type ScriptCode =
  | "Latn" | "Cyrl" | "Hans" | "Hant" | "Hani" | "Hira" | "Kana"
  | "Hang" | "Arab" | "Hebr" | "Deva" | "Beng" | "Thai" | "Grek" | "Taml";

export type ScriptAssessment = "compatible" | "mixed" | "mismatch" | "insufficient-evidence";
export type TokenizationModel = "space-delimited" | "script-segmented" | "mixed-or-language-specific";

export interface LanguageSurfaceProfile {
  readonly language: Exclude<DocumentSnapshot["language"], "und">;
  readonly expectedScripts: readonly ScriptCode[];
  readonly direction: "ltr" | "rtl";
  readonly tokenization: TokenizationModel;
  readonly sentenceTerminators: readonly string[];
  readonly caveats: readonly string[];
}

export interface MultilingualSurfaceInput extends DocumentSnapshot {
  readonly requestId: string;
}

export interface MultilingualSurfaceReport {
  readonly declaredLanguage: DocumentSnapshot["language"];
  readonly expectedScripts: readonly ScriptCode[];
  readonly observedScriptCounts: Readonly<Partial<Record<ScriptCode, number>>>;
  readonly unexpectedScripts: readonly ScriptCode[];
  readonly scriptAssessment: ScriptAssessment;
  readonly direction: "ltr" | "rtl" | "unknown";
  readonly tokenizationModel: TokenizationModel | "unknown";
  readonly whitespaceTokenCount: number | null;
  readonly sentenceTerminatorCount: number;
  readonly paragraphCount: number;
  readonly letterCount: number;
  readonly limitations: readonly string[];
}

const profile = (
  language: LanguageSurfaceProfile["language"],
  expectedScripts: readonly ScriptCode[],
  direction: "ltr" | "rtl",
  tokenization: TokenizationModel,
  sentenceTerminators: readonly string[],
  caveats: readonly string[] = []
): LanguageSurfaceProfile => Object.freeze({
  language, expectedScripts: Object.freeze([...expectedScripts]), direction,
  tokenization, sentenceTerminators: Object.freeze([...sentenceTerminators]),
  caveats: Object.freeze([...caveats])
});

const LATIN_TERMINATORS = [".", "!", "?", "…"];
const CJK_TERMINATORS = [".", "!", "?", "。", "！", "？", "…"];

export const MULTILINGUAL_LANGUAGE_PROFILES: Readonly<Record<LanguageSurfaceProfile["language"], LanguageSurfaceProfile>> = Object.freeze({
  en: profile("en", ["Latn"], "ltr", "space-delimited", LATIN_TERMINATORS),
  zh: profile("zh", ["Hans", "Hant", "Hani"], "ltr", "script-segmented", CJK_TERMINATORS, ["El código zh no distingue por sí solo mandarín/cantonés ni escritura simplificada/tradicional."]),
  es: profile("es", ["Latn"], "ltr", "space-delimited", LATIN_TERMINATORS),
  fr: profile("fr", ["Latn"], "ltr", "space-delimited", LATIN_TERMINATORS),
  de: profile("de", ["Latn"], "ltr", "space-delimited", LATIN_TERMINATORS),
  ru: profile("ru", ["Cyrl"], "ltr", "space-delimited", LATIN_TERMINATORS),
  ja: profile("ja", ["Hani", "Hira", "Kana"], "ltr", "script-segmented", CJK_TERMINATORS, ["No se infiere lectura, segmentación morfológica ni variedad japonesa a partir del script."]),
  pt: profile("pt", ["Latn"], "ltr", "space-delimited", LATIN_TERMINATORS, ["pt-BR y pt-PT requieren anotación regional separada."]),
  it: profile("it", ["Latn"], "ltr", "space-delimited", LATIN_TERMINATORS),
  ar: profile("ar", ["Arab"], "rtl", "space-delimited", [".", "!", "؟", "…"], ["La escritura árabe no identifica dialecto ni vocalización."]),
  ko: profile("ko", ["Hang", "Hani"], "ltr", "mixed-or-language-specific", CJK_TERMINATORS, ["El conteo por espacios no equivale a análisis de eojeol ni morfología coreana."]),
  nl: profile("nl", ["Latn"], "ltr", "space-delimited", LATIN_TERMINATORS),
  hi: profile("hi", ["Deva"], "ltr", "space-delimited", [".", "!", "?", "।", "॥"]),
  bn: profile("bn", ["Beng"], "ltr", "space-delimited", [".", "!", "?", "।", "॥"]),
  ur: profile("ur", ["Arab"], "rtl", "space-delimited", [".", "!", "؟", "…"], ["La forma tipográfica Nastaliq no se deduce del bloque Unicode Arabic."]),
  tr: profile("tr", ["Latn"], "ltr", "space-delimited", LATIN_TERMINATORS),
  pl: profile("pl", ["Latn"], "ltr", "space-delimited", LATIN_TERMINATORS),
  sv: profile("sv", ["Latn"], "ltr", "space-delimited", LATIN_TERMINATORS),
  fa: profile("fa", ["Arab"], "rtl", "space-delimited", [".", "!", "؟", "…"], ["La escritura árabe no distingue por sí sola persa de otras lenguas."]),
  id: profile("id", ["Latn"], "ltr", "space-delimited", LATIN_TERMINATORS),
  vi: profile("vi", ["Latn"], "ltr", "space-delimited", LATIN_TERMINATORS),
  el: profile("el", ["Grek"], "ltr", "space-delimited", LATIN_TERMINATORS),
  he: profile("he", ["Hebr"], "rtl", "space-delimited", [".", "!", "?", "…"]),
  uk: profile("uk", ["Cyrl"], "ltr", "space-delimited", LATIN_TERMINATORS),
  ro: profile("ro", ["Latn"], "ltr", "space-delimited", LATIN_TERMINATORS),
  cs: profile("cs", ["Latn"], "ltr", "space-delimited", LATIN_TERMINATORS),
  th: profile("th", ["Thai"], "ltr", "script-segmented", ["。", ".", "!", "?", "ฯ"], ["Los espacios no delimitan de forma fiable las palabras tailandesas."]),
  da: profile("da", ["Latn"], "ltr", "space-delimited", LATIN_TERMINATORS),
  no: profile("no", ["Latn"], "ltr", "space-delimited", LATIN_TERMINATORS, ["Bokmål y Nynorsk requieren anotación regional separada."]),
  ta: profile("ta", ["Taml"], "ltr", "space-delimited", [".", "!", "?", "।"], ["La separación por espacios es una métrica superficial, no un segmentador morfológico tamil."])
});

const SCRIPT_PATTERNS: Readonly<Record<ScriptCode, RegExp>> = Object.freeze({
  Latn: /\p{Script=Latin}/u,
  Cyrl: /\p{Script=Cyrillic}/u,
  Hans: /\p{Script=Han}/u,
  Hant: /\p{Script=Han}/u,
  Hani: /\p{Script=Han}/u,
  Hira: /\p{Script=Hiragana}/u,
  Kana: /\p{Script=Katakana}/u,
  Hang: /\p{Script=Hangul}/u,
  Arab: /\p{Script=Arabic}/u,
  Hebr: /\p{Script=Hebrew}/u,
  Deva: /\p{Script=Devanagari}/u,
  Beng: /\p{Script=Bengali}/u,
  Thai: /\p{Script=Thai}/u,
  Grek: /\p{Script=Greek}/u,
  Taml: /\p{Script=Tamil}/u
});

function validate(input: MultilingualSurfaceInput): void {
  if (!input || typeof input !== "object") throw new TypeError("La entrada de análisis multilingüe es obligatoria.");
  if (typeof input.requestId !== "string" || !input.requestId.trim()) throw new TypeError("requestId debe ser un texto no vacío.");
  if (typeof input.projectId !== "string" || !input.projectId.trim()) throw new TypeError("projectId debe ser un texto no vacío.");
  if (typeof input.documentId !== "string" || !input.documentId.trim()) throw new TypeError("documentId debe ser un texto no vacío.");
  if (!Number.isSafeInteger(input.revision) || input.revision < 0) throw new TypeError("revision debe ser un entero no negativo.");
  if (typeof input.text !== "string") throw new TypeError("text debe ser una cadena.");
  if (input.text.length > MAX_MULTILINGUAL_SURFACE_UNITS) throw new RangeError("El texto supera el límite de 2.000.000 unidades UTF-16.");
  if (input.language !== "und" && !Object.hasOwn(MULTILINGUAL_LANGUAGE_PROFILES, input.language)) {
    throw new TypeError("language no tiene un perfil de análisis superficial.");
  }
}

function countParagraphs(text: string): number {
  let count = 0;
  let inside = false;
  for (const line of text.split(/\r\n|\n|\r/u)) {
    if (!line.trim()) inside = false;
    else if (!inside) { count += 1; inside = true; }
  }
  return count;
}

/**
 * Audita señales de escritura y estructura, no identifica la lengua ni interpreta
 * morfología/semántica. Los resultados son observaciones superficiales con abstención.
 */
export function analyzeMultilingualSurface(input: MultilingualSurfaceInput): OperationResult<MultilingualSurfaceReport> {
  validate(input);
  const selected = input.language === "und" ? undefined : MULTILINGUAL_LANGUAGE_PROFILES[input.language];
  const observed: Partial<Record<ScriptCode, number>> = {};
  let letterCount = 0;
  for (const character of input.text) {
    if (!/\p{L}/u.test(character)) continue;
    letterCount += 1;
    for (const [script, pattern] of Object.entries(SCRIPT_PATTERNS) as [ScriptCode, RegExp][]) {
      if (pattern.test(character)) {
        observed[script] = (observed[script] ?? 0) + 1;
        break;
      }
    }
  }

  // Han is one Unicode script; Hans/Hant are writing-system variants, not
  // distinguishable from code points alone. Keep one canonical observed key.
  if (observed.Hani !== undefined) {
    observed.Hans = observed.Hani;
    observed.Hant = observed.Hani;
    delete observed.Hani;
  }
  const observedScripts = Object.entries(observed)
    .filter(([, count]) => (count ?? 0) > 0)
    .map(([script]) => script as ScriptCode);
  const expected = selected?.expectedScripts ?? [];
  const compatible = observedScripts.some(script =>
    expected.includes(script) ||
    (script === "Hans" && expected.some(item => item === "Hani" || item === "Hans" || item === "Hant")) ||
    (script === "Hant" && expected.some(item => item === "Hani" || item === "Hans" || item === "Hant"))
  );
  const unexpectedScripts = selected
    ? observedScripts.filter(script => !expected.includes(script) &&
      !(["Hans", "Hant"].includes(script) && expected.some(item => ["Hani", "Hans", "Hant"].includes(item))))
    : [];
  const scriptAssessment: ScriptAssessment = letterCount === 0
    ? "insufficient-evidence"
    : !selected
      ? "insufficient-evidence"
      : !compatible
        ? "mismatch"
        : unexpectedScripts.length > 0
          ? "mixed"
          : "compatible";

  const terminators = selected?.sentenceTerminators ?? [];
  let sentenceTerminatorCount = 0;
  for (const character of input.text) if (terminators.includes(character)) sentenceTerminatorCount += 1;
  const tokenizationModel = selected?.tokenization ?? "unknown";
  const whitespaceTokenCount = selected && tokenizationModel === "space-delimited"
    ? (input.text.match(/[^\s]+/gu) ?? []).length
    : null;

  const limitations = [
    "El script observado no identifica una lengua: varias lenguas comparten escritura y una lengua puede usar varios scripts.",
    "Los perfiles son metadatos iniciales para auditoría superficial; no constituyen gramática, detector de idioma ni cobertura lingüística validada.",
    "No se calcula calidad, significado, sentimiento, morfología, sintaxis ni corrección ortográfica.",
    "El conteo de signos terminales es literal y puede incluir abreviaturas, citas, elipsis o puntuación expresiva."
  ];
  if (selected) limitations.push(...selected.caveats);
  if (scriptAssessment === "mixed") limitations.push("Se observan escrituras adicionales; puede ser préstamo, nombre propio, cita, transliteración o cambio de idioma. No se clasifica automáticamente como error.");
  if (scriptAssessment === "mismatch") limitations.push("La escritura observada no coincide con los scripts esperados del perfil declarado; revisar etiqueta gold y contenido antes de atribuir una lengua.");
  if (tokenizationModel !== "space-delimited") limitations.push("No se ofrece recuento de palabras para este perfil porque la separación por espacios no es una aproximación fiable de sus unidades léxicas.");

  const report: MultilingualSurfaceReport = {
    declaredLanguage: input.language,
    expectedScripts: expected,
    observedScriptCounts: Object.freeze({ ...observed }),
    unexpectedScripts: Object.freeze(unexpectedScripts),
    scriptAssessment,
    direction: selected?.direction ?? "unknown",
    tokenizationModel,
    whitespaceTokenCount,
    sentenceTerminatorCount,
    paragraphCount: countParagraphs(input.text),
    letterCount,
    limitations: Object.freeze(limitations)
  };

  return {
    requestId: input.requestId,
    projectId: input.projectId,
    operation: "multilingual-surface-analysis",
    status: "complete",
    data: report,
    warnings: scriptAssessment === "mismatch" || scriptAssessment === "mixed"
      ? ["La compatibilidad de escritura requiere revisión; no equivale a detección de idioma."]
      : [],
    omissions: [],
    engineVersion: MULTILINGUAL_SURFACE_ANALYSIS_VERSION,
    contractVersion: "1.0.0"
  };
}
