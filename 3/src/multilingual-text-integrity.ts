import type { DocumentSnapshot, OperationResult } from "./contracts.js";

export const MULTILINGUAL_TEXT_INTEGRITY_VERSION = "0.1.0";
export const MAX_MULTILINGUAL_INTEGRITY_UNITS = 2_000_000;

export type IntegrityFindingKind =
  | "unpaired-surrogate"
  | "forbidden-control"
  | "bidirectional-control"
  | "invisible-format-character"
  | "replacement-character";

export interface IntegrityFinding {
  readonly kind: IntegrityFindingKind;
  readonly severity: "warning" | "review";
  readonly codePoint: string;
  readonly start: number;
  readonly end: number;
  readonly excerpt: string;
  readonly explanation: string;
}

export interface MultilingualTextIntegrityReport {
  readonly utf16Length: number;
  readonly unicodeScalarCount: number;
  readonly hasUnpairedSurrogate: boolean;
  readonly normalization: {
    readonly form: "NFC";
    readonly status: "already-normalized" | "normalization-would-change-text";
    readonly changed: boolean;
  };
  readonly newlineStyles: readonly ("LF" | "CRLF" | "CR")[];
  readonly findings: readonly IntegrityFinding[];
  readonly findingCounts: Readonly<Record<IntegrityFindingKind, number>>;
  readonly limitations: readonly string[];
}

export interface MultilingualTextIntegrityInput extends DocumentSnapshot {
  readonly requestId: string;
}

const BIDI_CONTROLS = new Set([
  0x061c, 0x200e, 0x200f, 0x202a, 0x202b, 0x202c, 0x202d, 0x202e,
  0x2066, 0x2067, 0x2068, 0x2069
]);
const INVISIBLE_FORMAT = new Set([0x200b, 0x200c, 0x200d, 0x2060, 0xfeff]);
const CONTROL_WHITESPACE = new Set([0x0009, 0x000a, 0x000d]);
const KIND_LIST: readonly IntegrityFindingKind[] = Object.freeze([
  "unpaired-surrogate", "forbidden-control", "bidirectional-control",
  "invisible-format-character", "replacement-character"
]);

function hex(value: number): string {
  return "U+" + value.toString(16).toUpperCase().padStart(4, "0");
}

function validate(input: MultilingualTextIntegrityInput): void {
  if (!input || typeof input !== "object") throw new TypeError("La entrada de integridad Unicode es obligatoria.");
  if (typeof input.requestId !== "string" || !input.requestId.trim()) throw new TypeError("requestId debe ser un texto no vacío.");
  if (typeof input.projectId !== "string" || !input.projectId.trim()) throw new TypeError("projectId debe ser un texto no vacío.");
  if (typeof input.documentId !== "string" || !input.documentId.trim()) throw new TypeError("documentId debe ser un texto no vacío.");
  if (!Number.isSafeInteger(input.revision) || input.revision < 0) throw new TypeError("revision debe ser un entero no negativo.");
  if (typeof input.text !== "string") throw new TypeError("text debe ser una cadena.");
  if (input.text.length > MAX_MULTILINGUAL_INTEGRITY_UNITS) throw new RangeError("El texto supera el límite de 2.000.000 unidades UTF-16.");
}

function evidenceFinding(
  input: MultilingualTextIntegrityInput,
  kind: IntegrityFindingKind,
  codePoint: string,
  start: number,
  end: number,
  explanation: string,
  severity: "warning" | "review" = "review"
): IntegrityFinding {
  const excerpt = input.text.slice(Math.max(0, start - 12), Math.min(input.text.length, end + 12));
  return Object.freeze({ kind, severity, codePoint, start, end, excerpt, explanation });
}

/**
 * Inspección conservadora de integridad Unicode. Nunca normaliza ni modifica
 * el documento; todos los offsets corresponden a unidades UTF-16 originales.
 */
export function analyzeMultilingualTextIntegrity(
  input: MultilingualTextIntegrityInput
): OperationResult<MultilingualTextIntegrityReport> {
  validate(input);
  const findings: IntegrityFinding[] = [];
  let unicodeScalarCount = 0;
  let hasUnpairedSurrogate = false;
  const text = input.text;

  for (let index = 0; index < text.length;) {
    const first = text.charCodeAt(index);
    const start = index;
    let point: number;
    let width = 1;
    if (first >= 0xd800 && first <= 0xdbff) {
      const second = text.charCodeAt(index + 1);
      if (second >= 0xdc00 && second <= 0xdfff) {
        point = 0x10000 + ((first - 0xd800) << 10) + (second - 0xdc00);
        width = 2;
      } else {
        point = first;
        hasUnpairedSurrogate = true;
        findings.push(evidenceFinding(input, "unpaired-surrogate", hex(point), start, start + 1,
          "Sustituto alto sin pareja; la cadena no representa una secuencia Unicode escalar válida."));
      }
    } else if (first >= 0xdc00 && first <= 0xdfff) {
      point = first;
      hasUnpairedSurrogate = true;
      findings.push(evidenceFinding(input, "unpaired-surrogate", hex(point), start, start + 1,
        "Sustituto bajo sin pareja; la cadena no representa una secuencia Unicode escalar válida."));
    } else {
      point = first;
    }
    if (!hasUnpairedSurrogate || (first < 0xd800 || first > 0xdfff)) unicodeScalarCount += 1;
    else if (first >= 0xd800 && first <= 0xdbff && width === 2) unicodeScalarCount += 1;
    const end = start + width;
    if (point === 0xfffd) {
      findings.push(evidenceFinding(input, "replacement-character", hex(point), start, end,
        "Carácter de reemplazo Unicode: puede indicar una decodificación previa con pérdida."));
    } else if (BIDI_CONTROLS.has(point)) {
      findings.push(evidenceFinding(input, "bidirectional-control", hex(point), start, end,
        "Control bidireccional invisible; puede ser legítimo en escritura RTL, pero requiere inspección contextual."));
    } else if (INVISIBLE_FORMAT.has(point)) {
      findings.push(evidenceFinding(input, "invisible-format-character", hex(point), start, end,
        "Carácter de formato invisible o de ancho cero; comprobar si es ortográficamente necesario."));
    } else if ((point <= 0x1f || (point >= 0x7f && point <= 0x9f)) && !CONTROL_WHITESPACE.has(point)) {
      findings.push(evidenceFinding(input, "forbidden-control", hex(point), start, end,
        "Carácter de control no permitido en texto literario normalizado."));
    }
    index += width;
  }

  const newlineStyles: ("LF" | "CRLF" | "CR")[] = [];
  if (/\r\n/u.test(text)) newlineStyles.push("CRLF");
  if (/(?<!\r)\n/u.test(text)) newlineStyles.push("LF");
  if (/\r(?!\n)/u.test(text)) newlineStyles.push("CR");

  const normalized = text.normalize("NFC");
  const changed = normalized !== text;
  const counts = Object.fromEntries(KIND_LIST.map(kind => [
    kind, findings.filter(finding => finding.kind === kind).length
  ])) as Record<IntegrityFindingKind, number>;

  const report: MultilingualTextIntegrityReport = Object.freeze({
    utf16Length: text.length,
    unicodeScalarCount,
    hasUnpairedSurrogate,
    normalization: Object.freeze({
      form: "NFC",
      status: changed ? "normalization-would-change-text" : "already-normalized",
      changed
    }),
    newlineStyles: Object.freeze(newlineStyles),
    findings: Object.freeze(findings),
    findingCounts: Object.freeze(counts),
    limitations: Object.freeze([
      "El análisis no cambia, repara ni normaliza el texto; NFC se informa solo como comparación.",
      "Un control bidireccional o carácter de formato puede ser legítimo según idioma y contexto; el hallazgo solicita revisión, no declara un error.",
      "La integridad Unicode no demuestra idioma, autoría, derechos, legibilidad ni corrección lingüística.",
      "Los offsets start/end usan unidades UTF-16 del texto original y no índices de bytes ni grafemas."
    ])
  });

  return Object.freeze({
    requestId: input.requestId,
    projectId: input.projectId,
    operation: "multilingual-text-integrity",
    status: "complete",
    data: report,
    warnings: findings.length > 0 ? ["Se detectaron puntos de código que requieren revisión de integridad Unicode."] : [],
    omissions: [],
    engineVersion: MULTILINGUAL_TEXT_INTEGRITY_VERSION,
    contractVersion: "1.0.0"
  });
}
