/**
 * Auditoría de límites de grafemas sobre una instantánea textual inmutable.
 * Los offsets expuestos son unidades UTF-16 absolutas del texto recibido.
 * No normaliza, translitera ni modifica el contenido fuente.
 */
export const MAX_GRAPHEME_AUDIT_TEXT_UNITS = 4 * 1024 * 1024;
export const MAX_GRAPHEME_AUDIT_CLUSTERS = 2_000_000;

export interface GraphemeAuditLimits {
  readonly maxTextUnits?: number;
  readonly maxClusters?: number;
}

export interface GraphemeAuditSource {
  readonly projectId: string;
  readonly documentId: string;
  readonly revision: number;
  readonly textLengthUtf16: number;
}

export interface GraphemeAuditComplete {
  readonly contractVersion: "1.0.0";
  readonly engineVersion: "0.1.0";
  readonly operation: "audit-grapheme-boundaries";
  readonly status: "complete";
  readonly source: GraphemeAuditSource;
  /**
   * Índices UTF-16 de límites de grafema. Siempre contiene 0 y text.length;
   * cada par consecutivo [i, i+1] delimita un grafema.
   */
  readonly boundariesUtf16: readonly number[];
  readonly graphemeCount: number;
  readonly codePointCount: number;
  readonly maxGraphemeLengthUtf16: number;
  readonly segmenter: "ECMAScript Intl.Segmenter (grapheme)";
  readonly locale: "und";
}

export interface GraphemeAuditRejected {
  readonly contractVersion: "1.0.0";
  readonly engineVersion: "0.1.0";
  readonly operation: "audit-grapheme-boundaries";
  readonly status: "rejected" | "unavailable";
  readonly source: null;
  readonly error: {
    readonly code: string;
    readonly message: string;
    readonly offsetUtf16?: number;
  };
}

export type GraphemeAuditResult = GraphemeAuditComplete | GraphemeAuditRejected;

type RecordValue = Record<string, unknown>;
const isRecord = (value: unknown): value is RecordValue =>
  typeof value === "object" && value !== null && !Array.isArray(value);
const safeInteger = (value: unknown): value is number =>
  typeof value === "number" && Number.isSafeInteger(value);
const validId = (value: unknown): value is string =>
  typeof value === "string" && value.trim().length > 0 && value.length <= 512;

function rejected(
  status: "rejected" | "unavailable",
  code: string,
  message: string,
  offsetUtf16?: number
): GraphemeAuditRejected {
  return {
    contractVersion: "1.0.0",
    engineVersion: "0.1.0",
    operation: "audit-grapheme-boundaries",
    status,
    source: null,
    error: {
      code,
      message,
      ...(offsetUtf16 === undefined ? {} : { offsetUtf16 })
    }
  };
}

/** Returns the first ill-formed UTF-16 code-unit offset, or null. */
function findIllFormedUtf16(text: string): { offset: number | null; codePoints: number } {
  let codePoints = 0;
  for (let offset = 0; offset < text.length; offset++) {
    const unit = text.charCodeAt(offset);
    if (unit >= 0xd800 && unit <= 0xdbff) {
      const next = text.charCodeAt(offset + 1);
      if (!(next >= 0xdc00 && next <= 0xdfff)) return { offset, codePoints };
      offset++;
    } else if (unit >= 0xdc00 && unit <= 0xdfff) {
      return { offset, codePoints };
    }
    codePoints++;
  }
  return { offset: null, codePoints };
}

/** Builds a compact table of grapheme boundaries without changing source text. */
export function auditGraphemeBoundaries(input: unknown): GraphemeAuditResult {
  if (!isRecord(input)) {
    return rejected("rejected", "invalid-input", "La solicitud debe ser un objeto.");
  }

  const { projectId, documentId, revision, text } = input;
  if (!validId(projectId) || !validId(documentId) || !safeInteger(revision) || revision < 0 || typeof text !== "string") {
    return rejected("rejected", "invalid-document-snapshot", "Se requiere proyecto, documento, revisión y texto válidos.");
  }

  const rawLimits = input.limits;
  if (rawLimits !== undefined && !isRecord(rawLimits)) {
    return rejected("rejected", "invalid-grapheme-limits", "Los límites deben ser un objeto.");
  }
  const limits = isRecord(rawLimits) ? rawLimits : {};
  const maxTextUnits = limits.maxTextUnits ?? MAX_GRAPHEME_AUDIT_TEXT_UNITS;
  const maxClusters = limits.maxClusters ?? MAX_GRAPHEME_AUDIT_CLUSTERS;
  if (!safeInteger(maxTextUnits) || maxTextUnits < 1 || maxTextUnits > MAX_GRAPHEME_AUDIT_TEXT_UNITS ||
      !safeInteger(maxClusters) || maxClusters < 1 || maxClusters > MAX_GRAPHEME_AUDIT_CLUSTERS) {
    return rejected("rejected", "invalid-grapheme-limits", "Los límites deben ser enteros positivos y no superar los máximos del módulo.");
  }
  if (text.length > maxTextUnits) {
    return rejected("rejected", "text-budget-exceeded", "El texto supera el presupuesto UTF-16 de esta operación.");
  }

  const unicode = findIllFormedUtf16(text);
  if (unicode.offset !== null) {
    return rejected("rejected", "ill-formed-utf16", "El texto contiene una unidad sustituta UTF-16 aislada.", unicode.offset);
  }

  if (typeof Intl.Segmenter !== "function") {
    return rejected("unavailable", "grapheme-segmenter-unavailable", "El runtime no proporciona Intl.Segmenter con granularidad de grafemas.");
  }

  try {
    const segmenter = new Intl.Segmenter("und", { granularity: "grapheme" });
    const boundaries: number[] = [0];
    let graphemeCount = 0;
    let maxGraphemeLengthUtf16 = 0;
    let expectedStart = 0;

    for (const part of segmenter.segment(text)) {
      if (part.index !== expectedStart || part.segment.length === 0) {
        return rejected("unavailable", "non-contiguous-segmentation", "El runtime devolvió límites de grafema no contiguos.");
      }
      if (graphemeCount >= maxClusters) {
        return rejected("rejected", "grapheme-budget-exceeded", "El documento supera el máximo de grafemas de esta operación.");
      }
      const end = part.index + part.segment.length;
      boundaries.push(end);
      maxGraphemeLengthUtf16 = Math.max(maxGraphemeLengthUtf16, part.segment.length);
      graphemeCount++;
      expectedStart = end;
    }

    if (expectedStart !== text.length || boundaries[boundaries.length - 1] !== text.length) {
      return rejected("unavailable", "incomplete-segmentation", "El runtime no cubrió el texto completo al segmentar grafemas.");
    }

    return Object.freeze({
      contractVersion: "1.0.0",
      engineVersion: "0.1.0",
      operation: "audit-grapheme-boundaries",
      status: "complete",
      source: Object.freeze({
        projectId,
        documentId,
        revision,
        textLengthUtf16: text.length
      }),
      boundariesUtf16: Object.freeze(boundaries),
      graphemeCount,
      codePointCount: unicode.codePoints,
      maxGraphemeLengthUtf16,
      segmenter: "ECMAScript Intl.Segmenter (grapheme)",
      locale: "und"
    });
  } catch {
    return rejected("unavailable", "grapheme-segmentation-failed", "El runtime no pudo completar la segmentación de grafemas.");
  }
}

/** True only when offset is an exact grapheme boundary in this audit result. */
export function isGraphemeBoundary(audit: GraphemeAuditComplete, offsetUtf16: number): boolean {
  if (!isRecord(audit) || audit.status !== "complete" || !isRecord(audit.source) ||
      !Array.isArray(audit.boundariesUtf16) || !safeInteger(audit.source.textLengthUtf16) ||
      !safeInteger(offsetUtf16) || offsetUtf16 < 0 || offsetUtf16 > audit.source.textLengthUtf16) return false;
  const boundaries = audit.boundariesUtf16;
  let low = 0;
  let high = boundaries.length - 1;
  while (low <= high) {
    const middle = Math.floor((low + high) / 2);
    const candidate: unknown = boundaries[middle];
    if (candidate === offsetUtf16) return true;
    if (!safeInteger(candidate) || candidate > offsetUtf16) high = middle - 1;
    else low = middle + 1;
  }
  return false;
}

/**
 * Validates [start,end) as a source range without splitting grapheme clusters.
 * The caller must first ensure that the audit belongs to the same project,
 * document, revision and exact text snapshot as the range being checked.
 */
export function isSafeGraphemeRange(
  audit: GraphemeAuditComplete,
  startUtf16: number,
  endUtf16: number
): boolean {
  return isRecord(audit) && isRecord(audit.source) &&
    safeInteger(startUtf16) && safeInteger(endUtf16) &&
    startUtf16 >= 0 && endUtf16 >= startUtf16 &&
    safeInteger(audit.source.textLengthUtf16) && endUtf16 <= audit.source.textLengthUtf16 &&
    isGraphemeBoundary(audit, startUtf16) &&
    isGraphemeBoundary(audit, endUtf16);
}
