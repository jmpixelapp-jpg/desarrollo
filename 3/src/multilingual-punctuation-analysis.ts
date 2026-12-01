import type { DocumentSnapshot, OperationResult } from "./contracts.js";

export const MULTILINGUAL_PUNCTUATION_ANALYSIS_VERSION = "0.2.0";
export const MAX_PUNCTUATION_ANALYSIS_UNITS = 2_000_000;

export type PunctuationIssueKind =
  | "space-before-comma-or-period"
  | "missing-space-after-punctuation"
  | "french-spacing-before-high-punctuation"
  | "repeated-punctuation";

export interface PunctuationIssue {
  readonly kind: PunctuationIssueKind;
  readonly start: number;
  readonly end: number;
  readonly excerpt: string;
  readonly observed: string;
  readonly expected: string;
  readonly explanation: string;
}

export interface MultilingualPunctuationReport {
  readonly language: DocumentSnapshot["language"];
  readonly profile: "space-delimited" | "cjk-no-space" | "unsupported";
  readonly issueCount: number;
  readonly counts: Readonly<Record<PunctuationIssueKind, number>>;
  readonly issues: readonly PunctuationIssue[];
  readonly limitations: readonly string[];
}

export interface MultilingualPunctuationInput extends DocumentSnapshot {
  readonly requestId: string;
}

const SPACE_DELIMITED = new Set([
  "en", "es", "fr", "de", "ru", "pt", "it", "ar", "ko", "nl",
  "hi", "bn", "ur", "tr", "pl", "sv", "fa", "id", "vi", "el",
  "he", "uk", "ro", "cs", "da", "no", "ta"
]);
const CJK_NO_SPACE = new Set(["zh", "ja", "th"]);
const KINDS: readonly PunctuationIssueKind[] = Object.freeze([
  "space-before-comma-or-period",
  "missing-space-after-punctuation",
  "french-spacing-before-high-punctuation",
  "repeated-punctuation"
]);
const LATIN_AFTER = new Set([",", ";", ":", "!", "?", ".", "،", "؛", "؟", "۔", "।", "॥"]);
const HIGH_PUNCTUATION = new Set([";", ":", "!", "?", "؟"]);

function validate(input: MultilingualPunctuationInput): void {
  if (!input || typeof input !== "object") throw new TypeError("La entrada de puntuación es obligatoria.");
  if (typeof input.requestId !== "string" || !input.requestId.trim()) throw new TypeError("requestId debe ser no vacío.");
  if (typeof input.projectId !== "string" || !input.projectId.trim()) throw new TypeError("projectId debe ser no vacío.");
  if (typeof input.documentId !== "string" || !input.documentId.trim()) throw new TypeError("documentId debe ser no vacío.");
  if (!Number.isSafeInteger(input.revision) || input.revision < 0) throw new TypeError("revision debe ser un entero no negativo.");
  if (typeof input.text !== "string") throw new TypeError("text debe ser una cadena.");
  if (input.text.length > MAX_PUNCTUATION_ANALYSIS_UNITS) throw new RangeError("El texto supera el límite de 2.000.000 unidades UTF-16.");
}

function issue(
  text: string,
  kind: PunctuationIssueKind,
  start: number,
  end: number,
  observed: string,
  expected: string,
  explanation: string
): PunctuationIssue {
  return Object.freeze({
    kind, start, end,
    excerpt: text.slice(Math.max(0, start - 12), Math.min(text.length, end + 12)),
    observed, expected, explanation
  });
}

/**
 * Auditoría tipográfica determinista y conservadora. Emite candidatos de revisión,
 * no correcciones automáticas ni juicios gramaticales. Todos los offsets son UTF-16.
 */
export function analyzeMultilingualPunctuation(
  input: MultilingualPunctuationInput
): OperationResult<MultilingualPunctuationReport> {
  validate(input);
  const text = input.text;
  const isSpaceDelimited = SPACE_DELIMITED.has(input.language);
  const isCjk = CJK_NO_SPACE.has(input.language);
  const isFrench = input.language === "fr";
  const issues: PunctuationIssue[] = [];

  if (isSpaceDelimited) {
    for (let index = 0; index < text.length; index += 1) {
      const current = text.charAt(index);
      const previous = index > 0 ? text.charAt(index - 1) : "";
      const next = index + 1 < text.length ? text.charAt(index + 1) : "";

      if ((current === "," || current === "." || current === "،") && previous && /\s/u.test(previous)) {
        issues.push(issue(text, "space-before-comma-or-period", index - 1, index + 1,
          previous + current, current, "En este perfil, la coma y el punto suelen ir unidos a la palabra anterior."));
      }

      if (LATIN_AFTER.has(current) && next && /[\p{L}\p{N}]/u.test(next)) {
        const decimalPoint = current === "." && /\p{N}/u.test(previous) && /\p{N}/u.test(next);
        if (!decimalPoint) {
          issues.push(issue(text, "missing-space-after-punctuation", index, index + 2,
            current + next, current + " " + next,
            "Posible falta de separación después del signo; revisar abreviaturas, cifras y convenciones del contexto."));
        }
      }

      if (isFrench && HIGH_PUNCTUATION.has(current) && !previous && index === 0) continue;
      if (isFrench && HIGH_PUNCTUATION.has(current) && previous && !/\s/u.test(previous)) {
        issues.push(issue(text, "french-spacing-before-high-punctuation", index - 1, index + 1,
          previous + current, previous + "\u00a0" + current,
          "La tipografía francesa suele separar ; : ? ! mediante un espacio, preferentemente inseparable o fino."));
      }
    }
  }

  const punctuationCharacters = new Set([
    "!", "?", "！", "？", "؟", "。", "．", ",", "，", ";", "；",
    ":", "：", ".", "،", "؛", "۔", "।", "॥", "…"
  ]);
  for (let index = 0; index < text.length;) {
    const character = text.charAt(index);
    if (!punctuationCharacters.has(character)) { index += 1; continue; }
    let end = index + 1;
    while (end < text.length && punctuationCharacters.has(text.charAt(end))) end += 1;
    const observed = text.slice(index, end);
    const conventionalEllipsis = observed === "..." || observed === "…" || observed === "……";
    if (observed.length > 1 && !conventionalEllipsis) {
      issues.push(issue(text, "repeated-punctuation", index, end, observed, observed.charAt(0),
        "Secuencia consecutiva de dos o más signos; puede ser expresiva o deliberada y requiere revisión editorial contextual."));
    }
    index = end;
  }

  const counts = Object.fromEntries(KINDS.map(kind => [
    kind, issues.filter(item => item.kind === kind).length
  ])) as Record<PunctuationIssueKind, number>;
  const profile = isSpaceDelimited ? "space-delimited" : isCjk ? "cjk-no-space" : "unsupported";
  const limitations = [
    "Los hallazgos son candidatos tipográficos, no errores gramaticales confirmados.",
    "No se aplican cambios al texto; los offsets start/end son unidades UTF-16 del snapshot original.",
    "No se resuelven abreviaturas, diálogos, citas, poesía, licencias expresivas ni convenciones editoriales particulares.",
    "Las reglas actuales son conservadoras y no sustituyen perfiles regionales, revisión humana ni corpus gold."
  ];
  if (isCjk) limitations.push("Este perfil evita imponer espacios entre palabras o signos; solo informa repeticiones consecutivas.");
  if (!isSpaceDelimited && !isCjk) limitations.push("No existe perfil tipográfico implementado para esta etiqueta; solo se informa repetición literal de signos.");

  const data: MultilingualPunctuationReport = Object.freeze({
    language: input.language,
    profile,
    issueCount: issues.length,
    counts: Object.freeze(counts),
    issues: Object.freeze(issues),
    limitations: Object.freeze(limitations)
  });
  return Object.freeze({
    requestId: input.requestId,
    projectId: input.projectId,
    operation: "multilingual-punctuation-analysis",
    status: "complete",
    data,
    warnings: issues.length ? ["Se detectaron candidatos de puntuación que requieren revisión contextual."] : [],
    omissions: [],
    engineVersion: MULTILINGUAL_PUNCTUATION_ANALYSIS_VERSION,
    contractVersion: "1.0.0"
  });
}
