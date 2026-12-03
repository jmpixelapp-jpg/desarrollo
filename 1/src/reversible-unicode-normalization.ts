/**
 * Crea una vista NFC/NFD separada del texto fuente y conserva un mapa
 * exacto entre límites de grafema de ambos textos. La fuente nunca se muta.
 */
export const MAX_NORMALIZATION_SOURCE_UNITS = 1024 * 1024;
export const MAX_NORMALIZATION_OUTPUT_UNITS = 4 * 1024 * 1024;
export const MAX_NORMALIZATION_GRAPHEMES = 1_000_000;

export type TextNormalizationForm = "NFC" | "NFD";

export interface ReversibleNormalizationLimits {
  readonly maxSourceUnits?: number;
  readonly maxOutputUnits?: number;
  readonly maxGraphemes?: number;
}

export interface NormalizationSourceIdentity {
  readonly projectId: string;
  readonly documentId: string;
  readonly revision: number;
  readonly textLengthUtf16: number;
}

export interface NormalizationSourceSnapshot {
  readonly projectId: string;
  readonly documentId: string;
  readonly revision: number;
  readonly text: string;
}

export interface ReversibleNormalizationProjection {
  readonly contractVersion: "1.0.0";
  readonly engineVersion: "0.1.0";
  readonly operation: "normalize-text-with-offset-map";
  readonly status: "complete";
  readonly source: NormalizationSourceIdentity;
  readonly form: TextNormalizationForm;
  readonly normalizedText: string;
  readonly normalizedTextLengthUtf16: number;
  /**
   * Paired grapheme boundaries. The same array index identifies the same
   * logical boundary in source and normalized text. All offsets are UTF-16.
   */
  readonly sourceBoundariesUtf16: readonly number[];
  readonly normalizedBoundariesUtf16: readonly number[];
  readonly graphemeCount: number;
  readonly segmenter: "ECMAScript Intl.Segmenter (grapheme)";
  readonly locale: "und";
}

export interface ReversibleNormalizationFailure {
  readonly contractVersion: "1.0.0";
  readonly engineVersion: "0.1.0";
  readonly operation: "normalize-text-with-offset-map";
  readonly status: "rejected" | "unavailable";
  readonly source: null;
  readonly error: {
    readonly code: string;
    readonly message: string;
    readonly offsetUtf16?: number;
  };
}

export type ReversibleNormalizationResult =
  | ReversibleNormalizationProjection
  | ReversibleNormalizationFailure;

export type NormalizationProjectionRestoreResult =
  | { readonly status: "complete"; readonly projection: ReversibleNormalizationProjection }
  | { readonly status: "rejected"; readonly error: { readonly code: string; readonly message: string } };

export type NormalizationOffsetResult =
  | { readonly status: "complete"; readonly offsetUtf16: number }
  | { readonly status: "rejected"; readonly error: { readonly code: string; readonly message: string } };

export type NormalizationRangeResult =
  | { readonly status: "complete"; readonly startUtf16: number; readonly endUtf16: number }
  | { readonly status: "rejected"; readonly error: { readonly code: string; readonly message: string } };

type RecordValue = Record<string, unknown>;
const isRecord = (value: unknown): value is RecordValue =>
  typeof value === "object" && value !== null && !Array.isArray(value);
const safeInteger = (value: unknown): value is number =>
  typeof value === "number" && Number.isSafeInteger(value);
const validId = (value: unknown): value is string =>
  typeof value === "string" && value.trim().length > 0 && value.length <= 512;

// A frozen shape is not proof of provenance: callers can freeze forged maps too.
// Only projections created here or fully revalidated during restoration are trusted.
const trustedProjections = new WeakSet<object>();

function failure(
  status: "rejected" | "unavailable",
  code: string,
  message: string,
  offsetUtf16?: number
): ReversibleNormalizationFailure {
  return {
    contractVersion: "1.0.0",
    engineVersion: "0.1.0",
    operation: "normalize-text-with-offset-map",
    status,
    source: null,
    error: {
      code,
      message,
      ...(offsetUtf16 === undefined ? {} : { offsetUtf16 })
    }
  };
}

function offsetFailure(code: string, message: string): NormalizationOffsetResult {
  return { status: "rejected", error: { code, message } };
}

function rangeFailure(code: string, message: string): NormalizationRangeResult {
  return { status: "rejected", error: { code, message } };
}

function firstIllFormedUtf16(text: string): number | null {
  for (let offset = 0; offset < text.length; offset++) {
    const unit = text.charCodeAt(offset);
    if (unit >= 0xd800 && unit <= 0xdbff) {
      const next = text.charCodeAt(offset + 1);
      if (!(next >= 0xdc00 && next <= 0xdfff)) return offset;
      offset++;
    } else if (unit >= 0xdc00 && unit <= 0xdfff) {
      return offset;
    }
  }
  return null;
}

function validateProjection(value: unknown): value is ReversibleNormalizationProjection {
  if (!isRecord(value) || !trustedProjections.has(value) || value.status !== "complete" ||
      value.operation !== "normalize-text-with-offset-map" ||
      !isRecord(value.source) ||
      !validId(value.source.projectId) || !validId(value.source.documentId) ||
      !safeInteger(value.source.revision) || value.source.revision < 0 ||
      (value.form !== "NFC" && value.form !== "NFD") ||
      typeof value.normalizedText !== "string" ||
      !safeInteger(value.source.textLengthUtf16) || value.source.textLengthUtf16 < 0 ||
      !safeInteger(value.normalizedTextLengthUtf16) ||
      value.normalizedTextLengthUtf16 !== value.normalizedText.length ||
      value.normalizedText.length > MAX_NORMALIZATION_OUTPUT_UNITS ||
      !Array.isArray(value.sourceBoundariesUtf16) ||
      !Array.isArray(value.normalizedBoundariesUtf16) ||
      value.sourceBoundariesUtf16.length !== value.normalizedBoundariesUtf16.length ||
      value.sourceBoundariesUtf16.length < 1 ||
      value.sourceBoundariesUtf16.length > MAX_NORMALIZATION_GRAPHEMES + 1 ||
      !safeInteger(value.graphemeCount) ||
      value.graphemeCount !== value.sourceBoundariesUtf16.length - 1 ||
      value.sourceBoundariesUtf16[0] !== 0 || value.normalizedBoundariesUtf16[0] !== 0 ||
      value.sourceBoundariesUtf16.at(-1) !== value.source.textLengthUtf16 ||
      value.normalizedBoundariesUtf16.at(-1) !== value.normalizedTextLengthUtf16 ||
      !Object.isFrozen(value) || !Object.isFrozen(value.source) ||
      !Object.isFrozen(value.sourceBoundariesUtf16) ||
      !Object.isFrozen(value.normalizedBoundariesUtf16)) return false;

  // The producer creates strictly increasing frozen boundary tables. Checking
  // frozen identity here keeps every lookup O(log n), not O(number of graphemes).
  // Imported JSON must be fully revalidated by the host before being frozen.
  return true;
}

/** Creates an NFC/NFD projection and a grapheme-aligned, reversible offset map. */
export function normalizeTextWithOffsetMap(input: unknown): ReversibleNormalizationResult {
  if (!isRecord(input)) {
    return failure("rejected", "invalid-input", "La solicitud debe ser un objeto.");
  }

  const { projectId, documentId, revision, text } = input;
  if (!validId(projectId) || !validId(documentId) || !safeInteger(revision) ||
      revision < 0 || typeof text !== "string") {
    return failure("rejected", "invalid-document-snapshot", "Se requiere proyecto, documento, revisión y texto válidos.");
  }

  const form = input.form === undefined ? "NFC" : input.form;
  if (form !== "NFC" && form !== "NFD") {
    return failure("rejected", "unsupported-normalization-form", "Solo se admiten las formas canónicas NFC y NFD; no se permite normalización de compatibilidad.");
  }

  const rawLimits = input.limits;
  if (rawLimits !== undefined && !isRecord(rawLimits)) {
    return failure("rejected", "invalid-normalization-limits", "Los límites deben ser un objeto.");
  }
  const limits = isRecord(rawLimits) ? rawLimits : {};
  const maxSourceUnits = limits.maxSourceUnits ?? MAX_NORMALIZATION_SOURCE_UNITS;
  const maxOutputUnits = limits.maxOutputUnits ?? MAX_NORMALIZATION_OUTPUT_UNITS;
  const maxGraphemes = limits.maxGraphemes ?? MAX_NORMALIZATION_GRAPHEMES;
  if (!safeInteger(maxSourceUnits) || maxSourceUnits < 1 || maxSourceUnits > MAX_NORMALIZATION_SOURCE_UNITS ||
      !safeInteger(maxOutputUnits) || maxOutputUnits < 1 || maxOutputUnits > MAX_NORMALIZATION_OUTPUT_UNITS ||
      !safeInteger(maxGraphemes) || maxGraphemes < 1 || maxGraphemes > MAX_NORMALIZATION_GRAPHEMES) {
    return failure("rejected", "invalid-normalization-limits", "Los límites deben ser enteros positivos y no superar los máximos del módulo.");
  }
  if (text.length > maxSourceUnits) {
    return failure("rejected", "source-text-budget-exceeded", "El texto fuente supera el presupuesto UTF-16.");
  }

  const malformedOffset = firstIllFormedUtf16(text);
  if (malformedOffset !== null) {
    return failure("rejected", "ill-formed-utf16", "El texto fuente contiene una unidad sustituta aislada.", malformedOffset);
  }

  if (typeof Intl.Segmenter !== "function") {
    return failure("unavailable", "grapheme-segmenter-unavailable", "El runtime no proporciona Intl.Segmenter con granularidad de grafemas.");
  }

  try {
    const segmenter = new Intl.Segmenter("und", { granularity: "grapheme" });
    const sourceBoundaries: number[] = [0];
    const normalizedBoundaries: number[] = [0];
    const pieces: string[] = [];
    let expectedSourceStart = 0;
    let normalizedLength = 0;
    let graphemeCount = 0;

    for (const part of segmenter.segment(text)) {
      if (part.index !== expectedSourceStart || part.segment.length === 0) {
        return failure("unavailable", "non-contiguous-grapheme-segmentation", "El runtime devolvió segmentos de grafema no contiguos.");
      }
      if (graphemeCount >= maxGraphemes) {
        return failure("rejected", "grapheme-budget-exceeded", "El texto supera el presupuesto de grafemas; no se devuelve un mapa parcial.");
      }
      const normalizedPiece = part.segment.normalize(form);
      if (normalizedLength + normalizedPiece.length > maxOutputUnits) {
        return failure("rejected", "normalized-text-budget-exceeded", "El texto normalizado supera el presupuesto UTF-16.");
      }

      pieces.push(normalizedPiece);
      normalizedLength += normalizedPiece.length;
      expectedSourceStart = part.index + part.segment.length;
      sourceBoundaries.push(expectedSourceStart);
      normalizedBoundaries.push(normalizedLength);
      graphemeCount++;
    }

    if (expectedSourceStart !== text.length) {
      return failure("unavailable", "incomplete-grapheme-segmentation", "El segmentador no cubrió toda la fuente.");
    }

    const normalizedText = pieces.join("");
    if (normalizedText.length !== normalizedLength || normalizedText !== text.normalize(form)) {
      return failure(
        "unavailable",
        "normalization-boundary-mismatch",
        "La normalización independiente por grafema difiere de la normalización global; se rechaza el mapa para no perder procedencia."
      );
    }

    const normalizedGraphemeBoundaries: number[] = [0];
    let normalizedGraphemeOffset = 0;
    for (const part of segmenter.segment(normalizedText)) {
      if (part.index !== normalizedGraphemeOffset || part.segment.length === 0) {
        return failure("unavailable", "non-contiguous-normalized-segmentation", "El texto normalizado no se pudo segmentar de forma contigua.");
      }
      normalizedGraphemeOffset = part.index + part.segment.length;
      normalizedGraphemeBoundaries.push(normalizedGraphemeOffset);
    }
    if (normalizedGraphemeOffset !== normalizedText.length ||
        normalizedGraphemeBoundaries.length !== normalizedBoundaries.length ||
        normalizedGraphemeBoundaries.some((offset, index) => offset !== normalizedBoundaries[index])) {
      return failure(
        "unavailable",
        "normalized-grapheme-boundary-mismatch",
        "Los límites por grafema fuente no coinciden con los grafemas de la proyección normalizada; se rechaza el mapa."
      );
    }

    const projection: ReversibleNormalizationProjection = Object.freeze({
      contractVersion: "1.0.0",
      engineVersion: "0.1.0",
      operation: "normalize-text-with-offset-map",
      status: "complete",
      source: Object.freeze({
        projectId,
        documentId,
        revision,
        textLengthUtf16: text.length
      }),
      form,
      normalizedText,
      normalizedTextLengthUtf16: normalizedText.length,
      sourceBoundariesUtf16: Object.freeze(sourceBoundaries),
      normalizedBoundariesUtf16: Object.freeze(normalizedBoundaries),
      graphemeCount,
      segmenter: "ECMAScript Intl.Segmenter (grapheme)",
      locale: "und"
    });
    trustedProjections.add(projection);
    return projection;
  } catch {
    return failure("unavailable", "normalization-failed", "El runtime no pudo completar la proyección Unicode.");
  }
}

/**
 * Rehydrates a JSON-stored projection. The host must retrieve it for the exact
 * immutable source revision identified by projectId/documentId/revision.
 * This validates the complete boundary arrays once, then freezes the copy so
 * subsequent offset lookups remain O(log graphemeCount).
 */
export function restoreReversibleNormalizationProjection(input: unknown, sourceSnapshot: unknown): NormalizationProjectionRestoreResult {
  if (!isRecord(input) || input.contractVersion !== "1.0.0" || input.engineVersion !== "0.1.0" ||
      input.operation !== "normalize-text-with-offset-map" || input.status !== "complete" ||
      !isRecord(input.source) || !validId(input.source.projectId) || !validId(input.source.documentId) ||
      !safeInteger(input.source.revision) || input.source.revision < 0 ||
      !safeInteger(input.source.textLengthUtf16) || input.source.textLengthUtf16 < 0 ||
      (input.form !== "NFC" && input.form !== "NFD") ||
      typeof input.normalizedText !== "string" ||
      !safeInteger(input.normalizedTextLengthUtf16) ||
      input.normalizedTextLengthUtf16 !== input.normalizedText.length ||
      input.normalizedText.length > MAX_NORMALIZATION_OUTPUT_UNITS ||
      !Array.isArray(input.sourceBoundariesUtf16) ||
      !Array.isArray(input.normalizedBoundariesUtf16) ||
      input.sourceBoundariesUtf16.length !== input.normalizedBoundariesUtf16.length ||
      input.sourceBoundariesUtf16.length < 1 ||
      input.sourceBoundariesUtf16.length > MAX_NORMALIZATION_GRAPHEMES + 1 ||
      !safeInteger(input.graphemeCount) ||
      input.graphemeCount !== input.sourceBoundariesUtf16.length - 1 ||
      input.segmenter !== "ECMAScript Intl.Segmenter (grapheme)" || input.locale !== "und") {
    return { status: "rejected", error: { code: "invalid-normalization-projection", message: "La proyección serializada no cumple el esquema esperado." } };
  }

  if (!isRecord(sourceSnapshot) || !validId(sourceSnapshot.projectId) ||
      !validId(sourceSnapshot.documentId) || !safeInteger(sourceSnapshot.revision) ||
      sourceSnapshot.revision < 0 || typeof sourceSnapshot.text !== "string") {
    return { status: "rejected", error: { code: "missing-source-snapshot", message: "La restauración requiere la instantánea fuente original para verificar la procedencia." } };
  }
  if (sourceSnapshot.projectId !== input.source.projectId ||
      sourceSnapshot.documentId !== input.source.documentId ||
      sourceSnapshot.revision !== input.source.revision ||
      sourceSnapshot.text.length !== input.source.textLengthUtf16 ||
      sourceSnapshot.text.length > MAX_NORMALIZATION_SOURCE_UNITS) {
    return { status: "rejected", error: { code: "source-snapshot-mismatch", message: "La instantánea no coincide con el proyecto, documento, revisión, longitud o presupuesto del mapa." } };
  }
  if (firstIllFormedUtf16(sourceSnapshot.text) !== null) {
    return { status: "rejected", error: { code: "ill-formed-source-snapshot", message: "La instantánea fuente contiene UTF-16 malformado." } };
  }
  if (typeof Intl.Segmenter !== "function") {
    return { status: "rejected", error: { code: "grapheme-segmenter-unavailable", message: "No se puede verificar el mapa sin Intl.Segmenter." } };
  }

  try {
    const sourceTextLength = input.source.textLengthUtf16 as number;
    const normalizedText = input.normalizedText as string;
    const normalizedTextLength = input.normalizedTextLengthUtf16 as number;
    const serializedSourceBoundaries = input.sourceBoundariesUtf16 as unknown[];
    const serializedNormalizedBoundaries = input.normalizedBoundariesUtf16 as unknown[];

    const sourceBoundaries: number[] = [];
    const normalizedBoundaries: number[] = [];
    let previousSource = -1;
    let previousNormalized = -1;
    for (let index = 0; index < serializedSourceBoundaries.length; index++) {
      const sourceOffset: unknown = serializedSourceBoundaries[index];
      const normalizedOffset: unknown = serializedNormalizedBoundaries[index];
      if (!safeInteger(sourceOffset) || !safeInteger(normalizedOffset) ||
          sourceOffset < 0 || sourceOffset > sourceTextLength ||
          normalizedOffset < 0 || normalizedOffset > normalizedTextLength ||
          (index > 0 && (sourceOffset <= previousSource || normalizedOffset <= previousNormalized))) {
        return { status: "rejected", error: { code: "invalid-normalization-boundaries", message: "Los límites deben ser enteros estrictamente crecientes y permanecer dentro de ambos textos." } };
      }
      sourceBoundaries.push(sourceOffset);
      normalizedBoundaries.push(normalizedOffset);
      previousSource = sourceOffset;
      previousNormalized = normalizedOffset;
    }

    if (firstIllFormedUtf16(normalizedText) !== null ||
        normalizedText.normalize(input.form) !== normalizedText) {
      return { status: "rejected", error: { code: "invalid-normalized-text", message: "El texto serializado no está bien formado o no corresponde a la forma declarada." } };
    }

    const segmenter = new Intl.Segmenter("und", { granularity: "grapheme" });
    const expectedSourceBoundaries: number[] = [0];
    const expectedNormalizedBoundaries: number[] = [0];
    let expectedSourceOffset = 0;
    let expectedNormalizedOffset = 0;
    for (const part of segmenter.segment(sourceSnapshot.text)) {
      if (part.index !== expectedSourceOffset || part.segment.length === 0) {
        return { status: "rejected", error: { code: "invalid-source-grapheme-segmentation", message: "La instantánea fuente no se pudo segmentar de forma contigua." } };
      }
      const normalizedPiece = part.segment.normalize(input.form);
      expectedSourceOffset = part.index + part.segment.length;
      expectedNormalizedOffset += normalizedPiece.length;
      expectedSourceBoundaries.push(expectedSourceOffset);
      expectedNormalizedBoundaries.push(expectedNormalizedOffset);
    }
    if (expectedSourceOffset !== sourceSnapshot.text.length ||
        expectedNormalizedOffset !== normalizedTextLength ||
        sourceSnapshot.text.normalize(input.form) !== normalizedText) {
      return { status: "rejected", error: { code: "source-normalization-mismatch", message: "El texto normalizado no coincide con la instantánea fuente y la forma declarada." } };
    }

    const normalizedGraphemeBoundaries: number[] = [0];
    let expectedNormalizedGraphemeOffset = 0;
    for (const part of segmenter.segment(normalizedText)) {
      if (part.index !== expectedNormalizedGraphemeOffset || part.segment.length === 0) {
        return { status: "rejected", error: { code: "invalid-normalized-grapheme-segmentation", message: "El texto normalizado no se pudo segmentar de forma contigua." } };
      }
      expectedNormalizedGraphemeOffset = part.index + part.segment.length;
      normalizedGraphemeBoundaries.push(expectedNormalizedGraphemeOffset);
    }
    if (expectedNormalizedGraphemeOffset !== normalizedText.length ||
        expectedSourceBoundaries.length !== serializedSourceBoundaries.length ||
        expectedNormalizedBoundaries.length !== serializedNormalizedBoundaries.length ||
        normalizedGraphemeBoundaries.length !== serializedNormalizedBoundaries.length ||
        expectedSourceBoundaries.some((offset, index) => offset !== serializedSourceBoundaries[index]) ||
        expectedNormalizedBoundaries.some((offset, index) => offset !== serializedNormalizedBoundaries[index]) ||
        normalizedGraphemeBoundaries.some((offset, index) => offset !== serializedNormalizedBoundaries[index])) {
      return { status: "rejected", error: { code: "normalization-source-boundary-mismatch", message: "Las tablas serializadas no coinciden con los límites del texto fuente y del texto normalizado." } };
    }

    if (sourceBoundaries[0] !== 0 || normalizedBoundaries[0] !== 0 ||
        sourceBoundaries[sourceBoundaries.length - 1] !== sourceTextLength ||
        normalizedBoundaries[normalizedBoundaries.length - 1] !== normalizedTextLength) {
      return { status: "rejected", error: { code: "incomplete-normalization-boundaries", message: "La tabla debe cubrir ambos textos desde el offset cero hasta el final." } };
    }

    const projection: ReversibleNormalizationProjection = Object.freeze({
      contractVersion: "1.0.0",
      engineVersion: "0.1.0",
      operation: "normalize-text-with-offset-map",
      status: "complete",
      source: Object.freeze({
        projectId: input.source.projectId,
        documentId: input.source.documentId,
        revision: input.source.revision,
        textLengthUtf16: sourceTextLength
      }),
      form: input.form,
      normalizedText,
      normalizedTextLengthUtf16: normalizedTextLength,
      sourceBoundariesUtf16: Object.freeze(sourceBoundaries),
      normalizedBoundariesUtf16: Object.freeze(normalizedBoundaries),
      graphemeCount: input.graphemeCount,
      segmenter: "ECMAScript Intl.Segmenter (grapheme)",
      locale: "und"
    });
    trustedProjections.add(projection);
    return { status: "complete", projection };
  } catch {
    return { status: "rejected", error: { code: "normalization-projection-restore-failed", message: "No se pudo restaurar la proyección serializada." } };
  }
}

function findExactBoundary(boundaries: readonly number[], target: number): number {
  let low = 0;
  let high = boundaries.length - 1;
  while (low <= high) {
    const middle = Math.floor((low + high) / 2);
    const candidate = boundaries[middle]!;
    if (candidate === target) return middle;
    if (candidate > target) high = middle - 1;
    else low = middle + 1;
  }
  return -1;
}

/** Maps only exact normalized grapheme boundaries back to source UTF-16. */
export function mapNormalizedOffsetToSource(
  projection: ReversibleNormalizationProjection,
  normalizedOffsetUtf16: number
): NormalizationOffsetResult {
  if (!validateProjection(projection)) {
    return offsetFailure("invalid-normalization-map", "La proyección o su mapa de offsets no son válidos.");
  }
  if (!safeInteger(normalizedOffsetUtf16) || normalizedOffsetUtf16 < 0 ||
      normalizedOffsetUtf16 > projection.normalizedTextLengthUtf16) {
    return offsetFailure("normalized-offset-out-of-range", "El offset normalizado está fuera del texto.");
  }
  const boundary = findExactBoundary(projection.normalizedBoundariesUtf16, normalizedOffsetUtf16);
  if (boundary < 0) {
    return offsetFailure("offset-inside-normalized-grapheme", "El offset divide un grafema normalizado y no tiene una correspondencia exacta.");
  }
  return { status: "complete", offsetUtf16: projection.sourceBoundariesUtf16[boundary]! };
}

/** Maps only exact source grapheme boundaries into normalized UTF-16. */
export function mapSourceOffsetToNormalized(
  projection: ReversibleNormalizationProjection,
  sourceOffsetUtf16: number
): NormalizationOffsetResult {
  if (!validateProjection(projection)) {
    return offsetFailure("invalid-normalization-map", "La proyección o su mapa de offsets no son válidos.");
  }
  if (!safeInteger(sourceOffsetUtf16) || sourceOffsetUtf16 < 0 ||
      sourceOffsetUtf16 > projection.source.textLengthUtf16) {
    return offsetFailure("source-offset-out-of-range", "El offset fuente está fuera del texto.");
  }
  const boundary = findExactBoundary(projection.sourceBoundariesUtf16, sourceOffsetUtf16);
  if (boundary < 0) {
    return offsetFailure("offset-inside-source-grapheme", "El offset divide un grafema fuente y no tiene una correspondencia exacta.");
  }
  return { status: "complete", offsetUtf16: projection.normalizedBoundariesUtf16[boundary]! };
}

/** Maps a normalized [start,end) range to its exact source range. */
export function mapNormalizedRangeToSource(
  projection: ReversibleNormalizationProjection,
  startNormalizedUtf16: number,
  endNormalizedUtf16: number
): NormalizationRangeResult {
  if (!safeInteger(startNormalizedUtf16) || !safeInteger(endNormalizedUtf16) ||
      startNormalizedUtf16 < 0 || endNormalizedUtf16 < startNormalizedUtf16) {
    return rangeFailure("invalid-normalized-range", "El rango normalizado debe ser válido y tener fin exclusivo.");
  }
  const start = mapNormalizedOffsetToSource(projection, startNormalizedUtf16);
  if (start.status !== "complete") return rangeFailure(start.error.code, start.error.message);
  const end = mapNormalizedOffsetToSource(projection, endNormalizedUtf16);
  if (end.status !== "complete") return rangeFailure(end.error.code, end.error.message);
  return { status: "complete", startUtf16: start.offsetUtf16, endUtf16: end.offsetUtf16 };
}

/** Maps a source [start,end) range to its exact normalized range. */
export function mapSourceRangeToNormalized(
  projection: ReversibleNormalizationProjection,
  startSourceUtf16: number,
  endSourceUtf16: number
): NormalizationRangeResult {
  if (!safeInteger(startSourceUtf16) || !safeInteger(endSourceUtf16) ||
      startSourceUtf16 < 0 || endSourceUtf16 < startSourceUtf16) {
    return rangeFailure("invalid-source-range", "El rango fuente debe ser válido y tener fin exclusivo.");
  }
  const start = mapSourceOffsetToNormalized(projection, startSourceUtf16);
  if (start.status !== "complete") return rangeFailure(start.error.code, start.error.message);
  const end = mapSourceOffsetToNormalized(projection, endSourceUtf16);
  if (end.status !== "complete") return rangeFailure(end.error.code, end.error.message);
  return { status: "complete", startUtf16: start.offsetUtf16, endUtf16: end.offsetUtf16 };
}
