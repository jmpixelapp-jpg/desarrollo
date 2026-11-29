import type {
  DocumentSnapshot,
  OperationResult
} from "./contracts.js";
import { MAX_TEXT_QUALITY_UNITS } from "./text-quality.js";

export const STYLE_METRICS_VERSION = "0.1.0";

export interface StyleMetricsInput extends DocumentSnapshot {
  readonly requestId: string;
}

export interface StyleMetricsReport {
  readonly characterUnits: number;
  readonly wordCount: number;
  readonly paragraphCount: number;
  readonly sentenceCount: number;
  readonly sentenceWords: {
    readonly min: number;
    readonly max: number;
    readonly mean: number;
    readonly median: number;
    readonly over30Words: number;
  };
  readonly limitations: readonly string[];
}

const WORD_PATTERN = /[\p{L}\p{M}\p{N}]+(?:['’][\p{L}\p{M}\p{N}]+)*/gu;

function validate(input: StyleMetricsInput): void {
  if (!input || typeof input !== "object") throw new TypeError("La entrada de métricas de estilo es obligatoria.");
  if (typeof input.requestId !== "string" || !input.requestId.trim()) throw new TypeError("requestId debe ser un texto no vacío.");
  if (typeof input.projectId !== "string" || !input.projectId.trim()) throw new TypeError("projectId debe ser un texto no vacío.");
  if (typeof input.documentId !== "string" || !input.documentId.trim()) throw new TypeError("documentId debe ser un texto no vacío.");
  if (!Number.isSafeInteger(input.revision) || input.revision < 0) throw new TypeError("revision debe ser un entero no negativo.");
  if (!["es", "pt", "en", "und"].includes(input.language)) throw new TypeError("language no está admitido.");
  if (typeof input.text !== "string") throw new TypeError("text debe ser una cadena.");
  if (input.text.length > MAX_TEXT_QUALITY_UNITS) throw new RangeError("El texto supera el límite de 2.000.000 unidades UTF-16.");
}

function words(value: string): number {
  return [...value.matchAll(WORD_PATTERN)].length;
}

function median(values: readonly number[]): number {
  const middle = Math.floor(values.length / 2);
  return values.length % 2 === 0
    ? ((values[middle - 1] ?? 0) + (values[middle] ?? 0)) / 2
    : values[middle] ?? 0;
}

/**
 * Calcula métricas descriptivas a petición explícita.
 * No califica el estilo ni modifica el texto original.
 */
export function analyzeStyleMetrics(input: StyleMetricsInput): OperationResult<StyleMetricsReport> {
  validate(input);
  const wordCount = words(input.text);
  const paragraphs = input.text
    .split(/\r\n|\n|\r/u)
    .reduce((count, line, index, lines) => {
      if (!line.trim()) return count;
      const previous = index === 0 ? "" : (lines[index - 1] ?? "");
      return count + (index === 0 || !previous.trim() ? 1 : 0);
    }, 0);

  const sentenceLengths = [...input.text.matchAll(/[^.!?…]+(?:[.!?…]+|$)/gu)]
    .map(match => words(match[0]))
    .filter(count => count > 0)
    .sort((a, b) => a - b);

  const sentenceCount = sentenceLengths.length;
  const sum = sentenceLengths.reduce((total, count) => total + count, 0);
  const report: StyleMetricsReport = {
    characterUnits: input.text.length,
    wordCount,
    paragraphCount: paragraphs,
    sentenceCount,
    sentenceWords: {
      min: sentenceCount ? sentenceLengths[0] ?? 0 : 0,
      max: sentenceCount ? sentenceLengths[sentenceCount - 1] ?? 0 : 0,
      mean: sentenceCount ? Number((sum / sentenceCount).toFixed(2)) : 0,
      median: sentenceCount ? median(sentenceLengths) : 0,
      over30Words: sentenceLengths.filter(count => count > 30).length
    },
    limitations: [
      "La segmentación por signos terminales es aproximada y puede dividir abreviaturas, decimales textuales o usos expresivos.",
      "Los recuentos describen la superficie del texto; no determinan calidad, ritmo percibido, voz ni intención autoral.",
      "Los párrafos se estiman por líneas no vacías separadas por una o más líneas vacías."
    ]
  };

  return {
    requestId: input.requestId,
    projectId: input.projectId,
    operation: "style-metrics",
    status: "complete",
    data: report,
    warnings: [],
    omissions: [],
    engineVersion: STYLE_METRICS_VERSION,
    contractVersion: "1.0.0"
  };
}
