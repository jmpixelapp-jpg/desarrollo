import { MAX_TEXT_SOURCE_BYTES, MAX_TEXT_SOURCE_UNITS } from "./text-document-reader.js";
import { Sha256 } from "./sha256.js";
import type { TextDocumentEncoding, TextDocumentFormat } from "./text-document-reader.js";

export const DEFAULT_STREAM_CHUNK_TEXT_UNITS = 64 * 1024;
export const MAX_STREAM_CHUNK_TEXT_UNITS = 1024 * 1024;
export const MAX_STREAM_CHUNKS = 1_000_000;
export const MAX_STREAM_INPUT_CHUNK_BYTES = 1024 * 1024;
export const MAX_STREAM_INPUT_CHUNKS = 1_000_000;
export const TEXT_DOCUMENT_STREAM_RESUME_CURSOR_VERSION = "1.1.0" as const;

export interface TextDocumentStreamSourceIdentity {
  readonly projectId: string;
  readonly documentId: string;
  readonly revision: number;
  readonly byteLength: number;
  /** SHA-256 del archivo completo, calculado por la capa de carga; este lector no lo recalcula. */
  readonly sha256: string;
}

export interface TextDocumentStreamResumeCursor {
  readonly schemaVersion: typeof TEXT_DOCUMENT_STREAM_RESUME_CURSOR_VERSION;
  readonly source: TextDocumentStreamSourceIdentity;
  /** Byte absoluto desde el que el siguiente iterador debe continuar. */
  readonly nextByteOffset: number;
  /** Offset UTF-16 absoluto en el texto completo después del último fragmento confirmado. */
  readonly nextTextStartUtf16: number;
  /** Índice del siguiente fragmento de salida. */
  readonly nextChunkIndex: number;
  readonly encoding: TextDocumentEncoding;
  readonly bom: "utf-8" | "utf-16le" | "utf-16be" | "utf-32le" | "utf-32be" | "none";
  readonly bomLength: 0 | 2 | 3 | 4;
}

export interface TextDocumentStreamChunk {
  readonly index: number;
  readonly text: string;
  readonly sourceByteStart: number;
  readonly sourceByteEnd: number;
  readonly textStartUtf16: number;
  readonly textEndUtf16: number;
  /** Cursor para continuar después de este fragmento confirmado, cuando se declaró sourceIdentity. */
  readonly resumeCursor?: TextDocumentStreamResumeCursor;
}

export interface TextDocumentStreamInput {
  readonly fileName: string;
  readonly chunks: AsyncIterable<Uint8Array> | Iterable<Uint8Array>;
  readonly onChunk: (chunk: TextDocumentStreamChunk) => void | Promise<void>;
  readonly encoding?: TextDocumentEncoding;
  readonly maxBytes?: number;
  readonly maxTextUnits?: number;
  readonly maxChunkTextUnits?: number;
  readonly signal?: AbortSignal;
  /** Identidad y hash SHA-256 del archivo completo declarados por la capa de carga. */
  readonly sourceIdentity?: TextDocumentStreamSourceIdentity;
  /** Cursor serializable emitido por un fragmento anterior. chunks debe comenzar en nextByteOffset. */
  readonly resumeFrom?: TextDocumentStreamResumeCursor;
}

export interface TextDocumentStreamRangeSource {
  /** Metadatos del archivo completo, verificados por la capa de carga/almacenamiento. */
  readonly identity: TextDocumentStreamSourceIdentity;
  /** Lee exactamente el rango pedido o uno más corto; nunca debe devolver bytes fuera del rango. */
  readRange(
    startByteOffset: number,
    maxLength: number,
    signal?: AbortSignal
  ): Uint8Array | Promise<Uint8Array>;
  /** Libera el descriptor/handle asociado a esta lectura; se invoca una sola vez al finalizar. */
  close?(): void | Promise<void>;
}

export interface TextDocumentStreamRangeSourceInput {
  readonly fileName: string;
  readonly source: TextDocumentStreamRangeSource;
  readonly chunkByteLength?: number;
  readonly onChunk: (chunk: TextDocumentStreamChunk) => void | Promise<void>;
  readonly encoding?: TextDocumentEncoding;
  readonly maxBytes?: number;
  readonly maxTextUnits?: number;
  readonly maxChunkTextUnits?: number;
  readonly signal?: AbortSignal;
  readonly resumeFrom?: TextDocumentStreamResumeCursor;
}

export interface TextDocumentStreamProgress {
  /** Offset absoluto final en el origen; al reanudar comienza en el cursor recibido. */
  readonly bytesReceived: number;
  /** Offset absoluto hasta el último fragmento confirmado por el consumidor. */
  readonly bytesConsumed: number;
  readonly textUnitsEmitted: number;
  readonly chunksEmitted: number;
}

export type TextDocumentStreamResult =
  | {
      readonly status: "complete";
      readonly document: {
        readonly fileName: string;
        readonly sourceFormat: TextDocumentFormat;
        readonly encoding: TextDocumentEncoding;
        readonly bom: "utf-8" | "utf-16le" | "utf-16be" | "utf-32le" | "utf-32be" | "none";
        readonly byteLength: number;
        readonly textLengthUtf16: number;
        readonly chunksEmitted: number;
        readonly sourceIdentity?: TextDocumentStreamSourceIdentity;
      };
      readonly warnings: readonly string[];
    }
  | {
      readonly status: "rejected" | "cancelled";
      readonly error: { readonly code: string; readonly message: string };
      readonly progress: TextDocumentStreamProgress;
    };

type Failure = { readonly code: string; readonly message: string };
type Bom = "utf-8" | "utf-16le" | "utf-16be" | "utf-32le" | "utf-32be" | "none";
type SourceFormat = TextDocumentFormat;
type Step = { readonly status: "ok"; readonly byteLength: number; readonly units: 1 | 2 } | { readonly status: "incomplete" } | { readonly status: "invalid" };
type Scan = { readonly end: number; readonly units: number; readonly failure?: Failure };
type ByteIterator = AsyncIterator<Uint8Array> | Iterator<Uint8Array>;

const encodings = new Set<TextDocumentEncoding>(["utf-8", "utf-16le", "utf-16be", "utf-32le", "utf-32be", "windows-1252"]);
const windows1252High = [
  0x20ac, 0x0081, 0x201a, 0x0192, 0x201e, 0x2026, 0x2020, 0x2021,
  0x02c6, 0x2030, 0x0160, 0x2039, 0x0152, 0x008d, 0x017d, 0x008f,
  0x0090, 0x2018, 0x2019, 0x201c, 0x201d, 0x2022, 0x2013, 0x2014,
  0x02dc, 0x2122, 0x0161, 0x203a, 0x0153, 0x009d, 0x017e, 0x0178
] as const;
const safeInteger = (value: unknown): value is number => typeof value === "number" && Number.isSafeInteger(value);
const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === "object" && value !== null && !Array.isArray(value);
const nonempty = (value: unknown, max = 256): value is string =>
  typeof value === "string" && value.trim().length > 0 && value.length <= max;
const fail = (code: string, message: string): Failure => ({ code, message });

function validateStreamSourceIdentity(value: unknown, maxBytes: number):
  | { readonly ok: true; readonly identity: TextDocumentStreamSourceIdentity }
  | { readonly ok: false; readonly message: string } {
  if (!isRecord(value) ||
      !nonempty(value.projectId) || !nonempty(value.documentId) ||
      !safeInteger(value.revision) || value.revision < 0 ||
      !safeInteger(value.byteLength) || value.byteLength < 0 || value.byteLength > maxBytes ||
      typeof value.sha256 !== "string" || !/^[0-9a-f]{64}$/u.test(value.sha256)) {
    return { ok: false, message: "sourceIdentity requiere proyecto, documento, revisión, longitud y SHA-256 válidos." };
  }
  return {
    ok: true,
    identity: Object.freeze({
      projectId: value.projectId,
      documentId: value.documentId,
      revision: value.revision,
      byteLength: value.byteLength,
      sha256: value.sha256
    })
  };
}

function sameStreamSourceIdentity(
  left: TextDocumentStreamSourceIdentity,
  right: TextDocumentStreamSourceIdentity
): boolean {
  return left.projectId === right.projectId &&
    left.documentId === right.documentId &&
    left.revision === right.revision &&
    left.byteLength === right.byteLength &&
    left.sha256 === right.sha256;
}

function validateStreamResumeCursor(
  value: unknown,
  identity: TextDocumentStreamSourceIdentity,
  maxTextUnits: number
):
  | { readonly ok: true; readonly cursor: TextDocumentStreamResumeCursor }
  | { readonly ok: false; readonly code: string; readonly message: string } {
  if (!isRecord(value) || value.schemaVersion !== TEXT_DOCUMENT_STREAM_RESUME_CURSOR_VERSION ||
      !isRecord(value.source)) {
    return {
      ok: false,
      code: "invalid-stream-resume-cursor",
      message: "El cursor de reanudación no cumple la versión o estructura requerida."
    };
  }
  const source = validateStreamSourceIdentity(value.source, identity.byteLength);
  if (!source.ok || !sameStreamSourceIdentity(source.identity, identity)) {
    return {
      ok: false,
      code: "stream-resume-source-mismatch",
      message: "El cursor pertenece a otro proyecto, documento, revisión, longitud o hash."
    };
  }
  if (typeof value.encoding !== "string" || !encodings.has(value.encoding as TextDocumentEncoding) ||
      !["utf-8", "utf-16le", "utf-16be", "utf-32le", "utf-32be", "none"].includes(String(value.bom)) ||
      !safeInteger(value.bomLength) ||
      !safeInteger(value.nextByteOffset) ||
      !safeInteger(value.nextTextStartUtf16) ||
      !safeInteger(value.nextChunkIndex)) {
    return {
      ok: false,
      code: "invalid-stream-resume-cursor",
      message: "El cursor contiene codificación, BOM u offsets inválidos."
    };
  }
  const expectedBomLength = value.bom === "utf-8" ? 3 :
    value.bom === "utf-16le" || value.bom === "utf-16be" ? 2 :
    value.bom === "utf-32le" || value.bom === "utf-32be" ? 4 : 0;
  if (value.bomLength !== expectedBomLength ||
      (value.bom !== "none" && value.bom !== value.encoding) ||
      value.nextByteOffset <= value.bomLength ||
      value.nextByteOffset > identity.byteLength ||
      ((value.encoding === "utf-32le" || value.encoding === "utf-32be") && (value.nextByteOffset - value.bomLength) % 4 !== 0) ||
      value.nextTextStartUtf16 < 1 || value.nextTextStartUtf16 > maxTextUnits ||
      value.nextChunkIndex < 1 || value.nextChunkIndex > MAX_STREAM_CHUNKS) {
    return {
      ok: false,
      code: "invalid-stream-resume-cursor",
      message: "Los offsets, el BOM o el índice del cursor están fuera de los límites."
    };
  }
  return {
    ok: true,
    cursor: Object.freeze({
      schemaVersion: TEXT_DOCUMENT_STREAM_RESUME_CURSOR_VERSION,
      source: identity,
      nextByteOffset: value.nextByteOffset,
      nextTextStartUtf16: value.nextTextStartUtf16,
      nextChunkIndex: value.nextChunkIndex,
      encoding: value.encoding as TextDocumentEncoding,
      bom: value.bom as Bom,
      bomLength: value.bomLength as 0 | 2 | 3 | 4
    })
  };
}

function sourceFormat(fileName: string): SourceFormat | null {
  const normalized = fileName.trim().toLowerCase();
  if (normalized.endsWith(".txt")) return "txt";
  if (normalized.endsWith(".md") || normalized.endsWith(".markdown")) return "md";
  return null;
}

function decodeWindows1252(bytes: Uint8Array): string {
  const units = new Array<number>(bytes.length);
  for (let index = 0; index < bytes.length; index++) {
    const value = bytes[index]!;
    units[index] = value >= 0x80 && value <= 0x9f ? windows1252High[value - 0x80]! : value;
  }
  const parts: string[] = [];
  for (let offset = 0; offset < units.length; offset += 8192) {
    parts.push(String.fromCharCode(...units.slice(offset, offset + 8192)));
  }
  return parts.join("");
}

function decodeUtf32(bytes: Uint8Array, littleEndian: boolean): string {
  const units: number[] = [];
  for (let offset = 0; offset < bytes.length; offset += 4) {
    const scalar = littleEndian
      ? (bytes[offset]! | (bytes[offset + 1]! << 8) | (bytes[offset + 2]! << 16) | (bytes[offset + 3]! << 24)) >>> 0
      : ((bytes[offset]! << 24) | (bytes[offset + 1]! << 16) | (bytes[offset + 2]! << 8) | bytes[offset + 3]!) >>> 0;
    if (scalar > 0x10ffff || (scalar >= 0xd800 && scalar <= 0xdfff)) throw new Error("Scalar UTF-32 inválido.");
    if (scalar <= 0xffff) units.push(scalar);
    else { const value = scalar - 0x10000; units.push(0xd800 + (value >>> 10), 0xdc00 + (value & 0x3ff)); }
  }
  const chunks: string[] = [];
  for (let offset = 0; offset < units.length; offset += 8192) chunks.push(String.fromCharCode(...units.slice(offset, offset + 8192)));
  return chunks.join("");
}

function concatBytes(first: Uint8Array, second: Uint8Array): Uint8Array {
  if (first.length === 0) return second;
  if (second.length === 0) return first;
  const result = new Uint8Array(first.length + second.length);
  result.set(first, 0);
  result.set(second, first.length);
  return result;
}

function detectBom(bytes: Uint8Array, final: boolean): { readonly bom: Bom; readonly length: 0 | 2 | 3 | 4 } | null {
  if (bytes.length === 0) return final ? { bom: "none", length: 0 } : null;
  const first = bytes[0]!;
  if (first === 0xff) {
    if (bytes.length < 2) return final ? { bom: "none", length: 0 } : null;
    if (bytes[1] !== 0xfe) return { bom: "none", length: 0 };
    // FF FE es ambiguo: esperar hasta cuatro bytes para distinguir UTF-32LE de UTF-16LE.
    if (bytes.length < 4 && !final) return null;
    if (bytes.length >= 4 && bytes[2] === 0x00 && bytes[3] === 0x00) return { bom: "utf-32le", length: 4 };
    return { bom: "utf-16le", length: 2 };
  }
  if (first === 0xfe) {
    if (bytes.length < 2) return final ? { bom: "none", length: 0 } : null;
    return bytes[1] === 0xff ? { bom: "utf-16be", length: 2 } : { bom: "none", length: 0 };
  }
  if (first === 0x00) {
    if (bytes.length < 2) return final ? { bom: "none", length: 0 } : null;
    if (bytes[1] !== 0x00) return { bom: "none", length: 0 };
    if (bytes.length < 3) return final ? { bom: "none", length: 0 } : null;
    if (bytes[2] !== 0xfe) return { bom: "none", length: 0 };
    if (bytes.length < 4) return final ? { bom: "none", length: 0 } : null;
    return bytes[3] === 0xff ? { bom: "utf-32be", length: 4 } : { bom: "none", length: 0 };
  }
  if (first === 0xef) {
    if (bytes.length < 2) return final ? { bom: "none", length: 0 } : null;
    if (bytes[1] !== 0xbb) return { bom: "none", length: 0 };
    if (bytes.length < 3) return final ? { bom: "none", length: 0 } : null;
    return bytes[2] === 0xbf ? { bom: "utf-8", length: 3 } : { bom: "none", length: 0 };
  }
  return { bom: "none", length: 0 };
}

function readStep(bytes: Uint8Array, offset: number, encoding: TextDocumentEncoding): Step {
  if (offset >= bytes.length) return { status: "incomplete" };
  if (encoding === "windows-1252") return { status: "ok", byteLength: 1, units: 1 };
  if (encoding === "utf-32le" || encoding === "utf-32be") {
    if (offset + 4 > bytes.length) return { status: "incomplete" };
    const scalar = encoding === "utf-32le"
      ? (bytes[offset]! | (bytes[offset + 1]! << 8) | (bytes[offset + 2]! << 16) | (bytes[offset + 3]! << 24)) >>> 0
      : ((bytes[offset]! << 24) | (bytes[offset + 1]! << 16) | (bytes[offset + 2]! << 8) | bytes[offset + 3]!) >>> 0;
    if (scalar > 0x10ffff || (scalar >= 0xd800 && scalar <= 0xdfff)) return { status: "invalid" };
    return { status: "ok", byteLength: 4, units: scalar > 0xffff ? 2 : 1 };
  }

  if (encoding === "utf-8") {
    const first = bytes[offset]!;
    if (first <= 0x7f) return { status: "ok", byteLength: 1, units: 1 };
    let size: number;
    let scalar: number;
    if (first >= 0xc2 && first <= 0xdf) { size = 2; scalar = first & 0x1f; }
    else if (first >= 0xe0 && first <= 0xef) { size = 3; scalar = first & 0x0f; }
    else if (first >= 0xf0 && first <= 0xf4) { size = 4; scalar = first & 0x07; }
    else return { status: "invalid" };
    if (offset + size > bytes.length) return { status: "incomplete" };
    for (let index = 1; index < size; index++) {
      const next = bytes[offset + index]!;
      if ((next & 0xc0) !== 0x80) return { status: "invalid" };
      scalar = (scalar << 6) | (next & 0x3f);
    }
    if ((size === 2 && scalar < 0x80) || (size === 3 && scalar < 0x800) ||
        (size === 4 && scalar < 0x10000) || scalar > 0x10ffff ||
        (scalar >= 0xd800 && scalar <= 0xdfff)) return { status: "invalid" };
    return { status: "ok", byteLength: size, units: scalar > 0xffff ? 2 : 1 };
  }

  if (offset + 2 > bytes.length) return { status: "incomplete" };
  const first = encoding === "utf-16le"
    ? bytes[offset]! | (bytes[offset + 1]! << 8)
    : (bytes[offset]! << 8) | bytes[offset + 1]!;
  if (first >= 0xdc00 && first <= 0xdfff) return { status: "invalid" };
  if (first >= 0xd800 && first <= 0xdbff) {
    if (offset + 4 > bytes.length) return { status: "incomplete" };
    const second = encoding === "utf-16le"
      ? bytes[offset + 2]! | (bytes[offset + 3]! << 8)
      : (bytes[offset + 2]! << 8) | bytes[offset + 3]!;
    if (second < 0xdc00 || second > 0xdfff) return { status: "invalid" };
    return { status: "ok", byteLength: 4, units: 2 };
  }
  return { status: "ok", byteLength: 2, units: 1 };
}

function scanChunk(bytes: Uint8Array, start: number, maxChunkUnits: number, remainingUnits: number, encoding: TextDocumentEncoding): Scan {
  let offset = start;
  let units = 0;
  while (offset < bytes.length) {
    const step = readStep(bytes, offset, encoding);
    if (step.status === "invalid") {
      return { end: offset, units, failure: fail("text-decoding-failed", `Secuencia ${encoding} inválida en el byte local ${offset}.`) };
    }
    if (step.status === "incomplete") break;
    if (units + step.units > remainingUnits) {
      return { end: offset, units, failure: fail("decoded-text-budget-exceeded", "El texto decodificado supera el presupuesto de unidades UTF-16.") };
    }
    if (units + step.units > maxChunkUnits) break;
    offset += step.byteLength;
    units += step.units;
  }
  return { end: offset, units };
}

function makeIterator(chunks: unknown): ByteIterator | null {
  if (typeof chunks !== "object" || chunks === null) return null;
  const candidate = chunks as { [Symbol.asyncIterator]?: () => AsyncIterator<Uint8Array>; [Symbol.iterator]?: () => Iterator<Uint8Array> };
  const asyncFactory = candidate[Symbol.asyncIterator];
  if (typeof asyncFactory === "function") return asyncFactory.call(chunks);
  const syncFactory = candidate[Symbol.iterator];
  if (typeof syncFactory === "function") return syncFactory.call(chunks);
  return null;
}

async function nextWithAbort(
  iterator: ByteIterator,
  signal: AbortSignal | undefined
): Promise<{ readonly kind: "next"; readonly value: IteratorResult<Uint8Array> } | { readonly kind: "abort" } | { readonly kind: "failure"; readonly error: unknown }> {
  if (signal?.aborted) return { kind: "abort" };
  if (!signal) return { kind: "next", value: await iterator.next() };
  let abortListener: (() => void) | undefined;
  const aborted = new Promise<{ readonly kind: "abort" }>((resolve) => {
    abortListener = () => resolve({ kind: "abort" });
    signal.addEventListener("abort", abortListener, { once: true });
  });
  const pending = Promise.resolve(iterator.next()).then(
    (value) => ({ kind: "next" as const, value }),
    (error: unknown) => ({ kind: "failure" as const, error })
  );
  try {
    return await Promise.race([pending, aborted]);
  } finally {
    if (abortListener) signal.removeEventListener("abort", abortListener);
  }
}

async function awaitConsumer(
  onChunk: (chunk: TextDocumentStreamChunk) => void | Promise<void>,
  chunk: TextDocumentStreamChunk,
  signal: AbortSignal | undefined
): Promise<{ readonly kind: "complete" } | { readonly kind: "abort" } | { readonly kind: "failure"; readonly error: unknown }> {
  if (signal?.aborted) return { kind: "abort" };
  if (!signal) {
    try { await onChunk(chunk); return { kind: "complete" }; }
    catch (error) { return { kind: "failure", error }; }
  }
  let abortListener: (() => void) | undefined;
  const aborted = new Promise<{ readonly kind: "abort" }>((resolve) => {
    abortListener = () => resolve({ kind: "abort" });
    signal.addEventListener("abort", abortListener, { once: true });
  });
  let returned: void | Promise<void>;
  try { returned = onChunk(chunk); }
  catch (error) { return { kind: "failure", error }; }
  if (returned === undefined) return { kind: "complete" };
  const pending = Promise.resolve(returned).then(
    () => ({ kind: "complete" as const }),
    (error: unknown) => ({ kind: "failure" as const, error })
  );
  try { return await Promise.race([pending, aborted]); }
  finally { if (abortListener) signal.removeEventListener("abort", abortListener); }
}

function closeIterator(iterator: ByteIterator): void {
  const close = iterator.return as ((value?: unknown) => IteratorResult<Uint8Array> | PromiseLike<IteratorResult<Uint8Array>>) | undefined;
  if (typeof close === "function") {
    try { void Promise.resolve(close.call(iterator)).catch(() => undefined); } catch { /* limpieza best-effort */ }
  }
}

/**
 * Decodifica un iterable de bytes de forma incremental. Cada callback se espera antes
 * de solicitar/procesar más texto, por lo que el consumidor ejerce backpressure.
 */
export async function readTextDocumentStream(input: unknown): Promise<TextDocumentStreamResult> {
  let bytesReceived = 0;
  let bytesConsumed = 0;
  let textUnitsEmitted = 0;
  let chunksEmitted = 0;
  let inputChunksReceived = 0;
  const progress = (): TextDocumentStreamProgress => ({ bytesReceived, bytesConsumed, textUnitsEmitted, chunksEmitted });
  const rejected = (code: string, message: string): TextDocumentStreamResult => ({ status: "rejected", error: { code, message }, progress: progress() });
  const cancelled = (): TextDocumentStreamResult => ({ status: "cancelled", error: { code: "stream-cancelled", message: "La lectura se canceló mediante AbortSignal." }, progress: progress() });

  if (typeof input !== "object" || input === null || Array.isArray(input)) return rejected("invalid-input", "La solicitud debe ser un objeto.");
  const value = input as Record<string, unknown>;
  const fileName = value.fileName;
  const format = typeof fileName === "string" ? sourceFormat(fileName) : null;
  if (typeof fileName !== "string" || !fileName.trim() || fileName.length > 512) return rejected("invalid-file-name", "Nombre de archivo inválido.");
  if (!format) return rejected("unsupported-text-format", "Solo se admiten .txt, .md y .markdown.");
  if (typeof value.onChunk !== "function") return rejected("invalid-chunk-consumer", "Se requiere un callback onChunk.");
  if (value.signal !== undefined && !(value.signal instanceof AbortSignal)) return rejected("invalid-abort-signal", "signal debe ser AbortSignal.");
  if (value.encoding !== undefined && (typeof value.encoding !== "string" || !encodings.has(value.encoding as TextDocumentEncoding))) {
    return rejected("unsupported-encoding", "Codificación no permitida.");
  }

  const maxBytes = value.maxBytes ?? MAX_TEXT_SOURCE_BYTES;
  const maxTextUnits = value.maxTextUnits ?? MAX_TEXT_SOURCE_UNITS;
  const maxChunkTextUnits = value.maxChunkTextUnits ?? DEFAULT_STREAM_CHUNK_TEXT_UNITS;
  if (!safeInteger(maxBytes) || maxBytes < 1 || maxBytes > MAX_TEXT_SOURCE_BYTES ||
      !safeInteger(maxTextUnits) || maxTextUnits < 1 || maxTextUnits > MAX_TEXT_SOURCE_UNITS ||
      !safeInteger(maxChunkTextUnits) || maxChunkTextUnits < 2 || maxChunkTextUnits > MAX_STREAM_CHUNK_TEXT_UNITS) {
    return rejected("invalid-stream-limits", "Los límites deben ser positivos y no superar los máximos del paquete.");
  }

  let sourceIdentity: TextDocumentStreamSourceIdentity | undefined;
  if (value.sourceIdentity !== undefined) {
    const identity = validateStreamSourceIdentity(value.sourceIdentity, Number(maxBytes));
    if (!identity.ok) return rejected("invalid-stream-source-identity", identity.message);
    sourceIdentity = identity.identity;
  }
  let resumeFrom: TextDocumentStreamResumeCursor | undefined;
  if (value.resumeFrom !== undefined) {
    if (!sourceIdentity) {
      return rejected("missing-stream-source-identity", "Para reanudar se requiere sourceIdentity junto con el cursor.");
    }
    const cursor = validateStreamResumeCursor(value.resumeFrom, sourceIdentity, Number(maxTextUnits));
    if (!cursor.ok) return rejected(cursor.code, cursor.message);
    if (value.encoding !== undefined && value.encoding !== cursor.cursor.encoding) {
      return rejected("stream-resume-encoding-mismatch", "La codificación solicitada no coincide con el cursor.");
    }
    resumeFrom = cursor.cursor;
  }

  let iterator: ByteIterator | null;
  try { iterator = makeIterator(value.chunks); }
  catch (error) {
    const message = error instanceof Error ? error.message : "No se pudo abrir el iterador de bytes.";
    return rejected("invalid-chunk-source", message);
  }
  if (!iterator) return rejected("invalid-chunk-source", "chunks debe ser Iterable o AsyncIterable.");
  const stop = (code: string, message: string): TextDocumentStreamResult => {
    closeIterator(iterator!);
    return rejected(code, message);
  };

  const signal = value.signal as AbortSignal | undefined;
  const onChunk = value.onChunk as (chunk: TextDocumentStreamChunk) => void | Promise<void>;
  const requestedEncoding = value.encoding as TextDocumentEncoding | undefined;
  let startup: Uint8Array<ArrayBufferLike> = new Uint8Array(0);
  let bom: Bom | undefined;
  let bomLength: 0 | 2 | 3 | 4 = 0;
  let encoding: TextDocumentEncoding | undefined;
  let pending = new Uint8Array(0);
  let pendingStart = resumeFrom?.nextByteOffset ?? 0;
  const warnings: string[] = [];
  if (resumeFrom) {
    bom = resumeFrom.bom;
    bomLength = resumeFrom.bomLength;
    encoding = resumeFrom.encoding;
    bytesReceived = resumeFrom.nextByteOffset;
    bytesConsumed = resumeFrom.nextByteOffset;
    textUnitsEmitted = resumeFrom.nextTextStartUtf16;
    chunksEmitted = resumeFrom.nextChunkIndex;
    warnings.push("Reanudación desde cursor: el consumidor debe posicionar la fuente en el byte absoluto indicado y confirmar que corresponde al hash declarado.");
  }

  const consume = async (data: Uint8Array, absoluteStart: number): Promise<Failure | null> => {
    const start = pending.length > 0 ? pendingStart : absoluteStart;
    const combined = pending.length > 0 ? concatBytes(pending, data) : data;
    let cursor = 0;
    while (cursor < combined.length) {
      if (signal?.aborted) return fail("stream-cancelled", "La lectura se canceló mediante AbortSignal.");
      const remainingUnits = Number(maxTextUnits) - textUnitsEmitted;
      const scan = scanChunk(combined, cursor, Number(maxChunkTextUnits), remainingUnits, encoding!);
      if (scan.end === cursor) {
        if (scan.failure) return { code: scan.failure.code, message: `${scan.failure.message} (offset absoluto ${start + scan.end}).` };
        break;
      }
      const sourceByteStart = start + cursor;
      const sourceByteEnd = start + scan.end;
      const raw = combined.subarray(cursor, scan.end);
      let text: string;
      try {
        text = encoding === "windows-1252"
          ? decodeWindows1252(raw)
          : encoding === "utf-32le"
            ? decodeUtf32(raw, true)
            : encoding === "utf-32be"
              ? decodeUtf32(raw, false)
              : new TextDecoder(encoding!, { fatal: true, ignoreBOM: true }).decode(raw);
      } catch {
        return fail("text-decoding-failed", `No se pudo decodificar ${encoding!} en el byte ${sourceByteStart}.`);
      }
      if (text.length !== scan.units) return fail("decoded-length-mismatch", "La longitud UTF-16 decodificada no coincide con el escaneo de bytes.");
      if (textUnitsEmitted + text.length > Number(maxTextUnits)) return fail("decoded-text-budget-exceeded", "El texto decodificado supera el presupuesto de unidades UTF-16.");
      if (chunksEmitted >= MAX_STREAM_CHUNKS) return fail("stream-chunk-budget-exceeded", "Se alcanzó el máximo de fragmentos de salida.");
      const resumeCursor: TextDocumentStreamResumeCursor | undefined = sourceIdentity
        ? Object.freeze({
            schemaVersion: TEXT_DOCUMENT_STREAM_RESUME_CURSOR_VERSION,
            source: sourceIdentity,
            nextByteOffset: sourceByteEnd,
            nextTextStartUtf16: textUnitsEmitted + text.length,
            nextChunkIndex: chunksEmitted + 1,
            encoding: encoding!,
            bom: bom!,
            bomLength
          })
        : undefined;
      const chunk: TextDocumentStreamChunk = Object.freeze({
        index: chunksEmitted,
        text,
        sourceByteStart,
        sourceByteEnd,
        textStartUtf16: textUnitsEmitted,
        textEndUtf16: textUnitsEmitted + text.length,
        ...(resumeCursor ? { resumeCursor } : {})
      });
      const delivery = await awaitConsumer(onChunk, chunk, signal);
      if (delivery.kind === "abort") return fail("stream-cancelled", "La lectura se canceló mediante AbortSignal.");
      if (delivery.kind === "failure") {
        const message = delivery.error instanceof Error ? delivery.error.message : "El consumidor rechazó un fragmento.";
        return fail("stream-consumer-failed", message);
      }
      textUnitsEmitted += text.length;
      chunksEmitted++;
      bytesConsumed = sourceByteEnd;
      cursor = scan.end;
      if (scan.failure) return { code: scan.failure.code, message: `${scan.failure.message} (offset absoluto ${start + scan.end}).` };
    }
    pending = combined.slice(cursor);
    pendingStart = start + cursor;
    return null;
  };

  const resolveStartup = async (
    final: boolean,
    trailing: Uint8Array<ArrayBufferLike> = new Uint8Array(0)
  ): Promise<Failure | null> => {
    const detected = detectBom(startup, final);
    if (!detected) return null;
    bom = detected.bom;
    bomLength = detected.length;
    const fromBom: TextDocumentEncoding = bom === "none" ? "utf-8" : bom;
    if (requestedEncoding !== undefined && bom !== "none" && requestedEncoding !== fromBom) {
      return fail("encoding-bom-conflict", "La codificación solicitada contradice el BOM del archivo.");
    }
    encoding = requestedEncoding ?? fromBom;
    bytesConsumed = bomLength;
    if (bom === "none" && requestedEncoding === undefined) warnings.push("Sin BOM: se aplicó UTF-8 estricto; no se adivinó otra codificación.");
    if (requestedEncoding === "windows-1252") warnings.push("Windows-1252 fue declarado explícitamente; confirme su procedencia.");
    const payload = concatBytes(startup.subarray(bomLength), trailing);
    startup = new Uint8Array(0);
    const failure = await consume(payload, bomLength);
    return failure;
  };

  while (true) {
    if (signal?.aborted) {
      closeIterator(iterator)
      return cancelled();
    }
    let next: IteratorResult<Uint8Array>;
    try {
      const result = await nextWithAbort(iterator, signal);
      if (result.kind === "abort") {
        closeIterator(iterator)
        return cancelled();
      }
      if (result.kind === "failure") {
        const message = result.error instanceof Error ? result.error.message : "El origen de bytes falló.";
        return stop("stream-source-failed", message);
      }
      next = result.value;
    } catch (error) {
      const message = error instanceof Error ? error.message : "El origen de bytes falló.";
      return rejected("stream-source-failed", message);
    }
    if (next.done) break;
    inputChunksReceived++;
    if (inputChunksReceived > MAX_STREAM_INPUT_CHUNKS) return stop("stream-input-chunk-budget-exceeded", "Se alcanzó el máximo de fragmentos de entrada.");
    if (!(next.value instanceof Uint8Array)) return stop("invalid-byte-chunk", "Cada fragmento debe ser Uint8Array.");
    if (next.value.byteLength > MAX_STREAM_INPUT_CHUNK_BYTES) return stop("input-chunk-too-large", "Cada fragmento de entrada debe ser de 1 MiB o menos.");
    if (sourceIdentity && bytesReceived + next.value.byteLength > sourceIdentity.byteLength) {
      return stop("stream-source-identity-length-exceeded", "La fuente produjo bytes más allá de la longitud declarada.");
    }
    if (bytesReceived + next.value.byteLength > Number(maxBytes)) return stop("source-byte-budget-exceeded", "El archivo supera el límite de bytes.");
    const chunk = next.value;
    const previousReceived = bytesReceived;
    bytesReceived += chunk.byteLength;

    if (bom === undefined) {
      const needed = Math.max(0, 4 - startup.length);
      const take = Math.min(needed, chunk.length);
      startup = concatBytes(startup, chunk.subarray(0, take));
      const detected = detectBom(startup, false);
      if (!detected) continue;
      const rest = chunk.subarray(take);
      const failure = await resolveStartup(false, rest);
      if (failure) {
        if (failure.code === "stream-cancelled") { closeIterator(iterator); return cancelled(); }
        return stop(failure.code, failure.message);
      }
      continue;
    }

    const failure = await consume(chunk, previousReceived);
    if (failure) {
      if (failure.code === "stream-cancelled") { closeIterator(iterator); return cancelled(); }
      return rejected(failure.code, failure.message);
    }
  }

  if (bom === undefined) {
    const failure = await resolveStartup(true);
    if (failure) return rejected(failure.code, failure.message);
  }
  if (signal?.aborted) return cancelled();
  const finalFailure = await consume(new Uint8Array(0), bytesReceived);
  if (finalFailure) {
    if (finalFailure.code === "stream-cancelled") { closeIterator(iterator); return cancelled(); }
    return stop(finalFailure.code, finalFailure.message);
  }
  if (pending.length > 0) {
    return stop("text-decoding-failed", `Secuencia ${encoding!} incompleta o truncada en el byte ${pendingStart}.`);
  }
  if (sourceIdentity && bytesReceived !== sourceIdentity.byteLength) {
    return stop("stream-source-identity-length-mismatch", "El flujo terminó antes de alcanzar la longitud declarada de la fuente.");
  }
  return {
    status: "complete",
    document: {
      fileName: fileName as string,
      sourceFormat: format,
      encoding: encoding!,
      bom: bom!,
      byteLength: sourceIdentity?.byteLength ?? bytesReceived,
      textLengthUtf16: textUnitsEmitted,
      chunksEmitted,
      ...(sourceIdentity ? { sourceIdentity } : {})
    },
    warnings
  };
}


/**
 * Adaptador de lectura por rangos para almacenamiento con seek/lectura aleatoria.
 * El almacenamiento entrega bytes desde el offset indicado y conserva identidad
 * y hash del archivo completo. El adaptador cierra el recurso al acabar.
 */
export async function readTextDocumentStreamFromRangeSource(
  input: TextDocumentStreamRangeSourceInput
): Promise<TextDocumentStreamResult> {
  const emptyProgress: TextDocumentStreamProgress = Object.freeze({
    bytesReceived: 0,
    bytesConsumed: 0,
    textUnitsEmitted: 0,
    chunksEmitted: 0
  });
  const rejected = (code: string, message: string): TextDocumentStreamResult => ({
    status: "rejected",
    error: { code, message },
    progress: emptyProgress
  });

  if (!isRecord(input) || !isRecord(input.source) ||
      typeof input.source.readRange !== "function" ||
      (input.source.close !== undefined && typeof input.source.close !== "function")) {
    return rejected(
      "invalid-range-source",
      "Se requiere una fuente por rangos con readRange y close opcional."
    );
  }
  const source = input.source as unknown as TextDocumentStreamRangeSource;
  const rejectedAfterClose = async (code: string, message: string): Promise<TextDocumentStreamResult> => {
    try {
      await source.close?.();
    } catch (error) {
      return rejected(
        "range-source-close-failed",
        error instanceof Error ? error.message : "No se pudo cerrar la fuente por rangos."
      );
    }
    return rejected(code, message);
  };
  const identityValidation = validateStreamSourceIdentity(source.identity, MAX_TEXT_SOURCE_BYTES);
  if (!identityValidation.ok) {
    return rejectedAfterClose("invalid-stream-source-identity", identityValidation.message);
  }
  const sourceIdentity = identityValidation.identity;
  const chunkByteLength = input.chunkByteLength === undefined
    ? 64 * 1024
    : input.chunkByteLength;
  if (!safeInteger(chunkByteLength) || chunkByteLength < 1 ||
      chunkByteLength > MAX_STREAM_INPUT_CHUNK_BYTES) {
    return rejectedAfterClose(
      "invalid-range-source-chunk-size",
      "chunkByteLength debe ser un entero entre 1 byte y 1 MiB."
    );
  }

  const startOffset = isRecord(input.resumeFrom) && safeInteger(input.resumeFrom.nextByteOffset)
    ? input.resumeFrom.nextByteOffset
    : 0;
  const signal = input.signal as AbortSignal | undefined;
  let result: TextDocumentStreamResult;
  let sourceCloseError: unknown;
  let sourceCloseFailed = false;

  async function* readRanges(): AsyncGenerator<Uint8Array> {
    let offset = startOffset;
    const declaredLength = sourceIdentity.byteLength;
    if (!safeInteger(declaredLength) || declaredLength < 0) {
      throw new TypeError("La fuente por rangos no declara una longitud válida.");
    }
    while (offset < declaredLength) {
      if (signal?.aborted) return;
      const requestedLength = Math.min(
        Number(chunkByteLength),
        declaredLength - offset
      );
      const bytes = await source.readRange(
        offset,
        requestedLength,
        signal
      );
      if (!(bytes instanceof Uint8Array)) {
        throw new TypeError("readRange debe devolver Uint8Array.");
      }
      if (bytes.byteLength > requestedLength) {
        throw new RangeError("readRange devolvió bytes fuera del rango solicitado.");
      }
      if (bytes.byteLength === 0) return;
      yield bytes;
      offset += bytes.byteLength;
    }
  }

  try {
    result = await readTextDocumentStream({
      fileName: input.fileName as string,
      chunks: readRanges(),
      onChunk: input.onChunk as (chunk: TextDocumentStreamChunk) => void | Promise<void>,
      sourceIdentity,
      ...(input.resumeFrom !== undefined ? { resumeFrom: input.resumeFrom } : {}),
      ...(input.encoding !== undefined ? { encoding: input.encoding } : {}),
      ...(input.maxBytes !== undefined ? { maxBytes: input.maxBytes } : {}),
      ...(input.maxTextUnits !== undefined ? { maxTextUnits: input.maxTextUnits } : {}),
      ...(input.maxChunkTextUnits !== undefined ? { maxChunkTextUnits: input.maxChunkTextUnits } : {}),
      ...(input.signal !== undefined ? { signal: input.signal } : {})
    });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Falló el adaptador de fuente por rangos.";
    result = rejected("range-source-adapter-failed", message);
  } finally {
    if (typeof source.close === "function") {
      try {
        await source.close();
      } catch (error) {
        sourceCloseFailed = true;
        sourceCloseError = error;
      }
    }
  }

  if (sourceCloseFailed) {
    const progress = result.status === "complete"
      ? {
          bytesReceived: result.document.byteLength,
          bytesConsumed: result.document.byteLength,
          textUnitsEmitted: result.document.textLengthUtf16,
          chunksEmitted: result.document.chunksEmitted
        }
      : result.progress;
    const message = sourceCloseError instanceof Error
      ? sourceCloseError.message
      : "No se pudo cerrar la fuente por rangos.";
    return {
      status: "rejected",
      error: { code: "range-source-close-failed", message },
      progress
    };
  }
  return result;
}


/**
 * Adapta un Blob/File local a una fuente de rangos nativa.
 * Cada llamada materializa como máximo el rango solicitado (hasta 1 MiB);
 * no convierte el archivo completo a ArrayBuffer ni depende de filesystem externo.
 */
export function createBlobTextDocumentRangeSource(
  blob: Blob,
  identity: TextDocumentStreamSourceIdentity
): TextDocumentStreamRangeSource {
  if (typeof blob !== "object" || blob === null ||
      typeof blob.slice !== "function" || typeof blob.stream !== "function" ||
      !safeInteger(blob.size) || blob.size < 0) {
    throw new TypeError("Se requiere un Blob/File con size, slice y stream válidos.");
  }
  const identityValidation = validateStreamSourceIdentity(identity, MAX_TEXT_SOURCE_BYTES);
  if (!identityValidation.ok) {
    throw new TypeError(identityValidation.message);
  }
  const sourceIdentity = identityValidation.identity;
  if (blob.size !== sourceIdentity.byteLength) {
    throw new RangeError("El tamaño del Blob no coincide con byteLength de la identidad de fuente.");
  }

  return Object.freeze({
    identity: sourceIdentity,
    async readRange(
      startByteOffset: number,
      maxLength: number,
      signal?: AbortSignal
    ): Promise<Uint8Array> {
      if (!safeInteger(startByteOffset) || startByteOffset < 0 ||
          startByteOffset > sourceIdentity.byteLength) {
        throw new RangeError("startByteOffset está fuera de los límites del Blob.");
      }
      if (!safeInteger(maxLength) || maxLength < 1 ||
          maxLength > MAX_STREAM_INPUT_CHUNK_BYTES) {
        throw new RangeError("maxLength debe ser un entero entre 1 byte y 1 MiB.");
      }
      if (signal?.aborted) {
        throw new Error("La lectura del Blob fue cancelada.");
      }

      const endByteOffset = Math.min(sourceIdentity.byteLength, startByteOffset + maxLength);
      const reader = blob.slice(startByteOffset, endByteOffset).stream().getReader();
      const parts: Uint8Array[] = [];
      let byteLength = 0;
      const cancel = (): void => {
        void reader.cancel().catch(() => undefined);
      };
      signal?.addEventListener("abort", cancel, { once: true });
      try {
        while (true) {
          if (signal?.aborted) {
            throw new Error("La lectura del Blob fue cancelada.");
          }
          const next = await reader.read();
          if (next.done) break;
          if (!(next.value instanceof Uint8Array)) {
            throw new TypeError("El stream de Blob produjo un fragmento que no es Uint8Array.");
          }
          if (byteLength + next.value.byteLength > maxLength) {
            throw new RangeError("El stream de Blob excedió el rango solicitado.");
          }
          if (next.value.byteLength > 0) {
            parts.push(next.value);
            byteLength += next.value.byteLength;
          }
        }
        if (signal?.aborted) {
          throw new Error("La lectura del Blob fue cancelada.");
        }
        const result = new Uint8Array(byteLength);
        let cursor = 0;
        for (const part of parts) {
          result.set(part, cursor);
          cursor += part.byteLength;
        }
        return result;
      } catch (error) {
        try {
          await reader.cancel();
        } catch {
          // La fuente puede estar ya cancelada o en estado de error.
        }
        throw error;
      } finally {
        signal?.removeEventListener("abort", cancel);
        try {
          reader.releaseLock();
        } catch {
          // El lector ya puede haber liberado el bloqueo tras un error de stream.
        }
      }
    },
    close(): void {
      // Blob/File no mantiene un descriptor abierto que requiera liberación.
    }
  });
}


/** Opciones para verificar la identidad SHA-256 de un Blob/File del navegador. */
export interface VerifiedBlobTextDocumentRangeSourceOptions {
  /** Bytes por porción comprobada; predeterminado 256 KiB, máximo 1 MiB. */
  readonly verificationChunkByteLength?: number;
  /** Cancelación entre porciones; no interrumpe una lectura de Blob ya pendiente. */
  readonly signal?: AbortSignal;
}

/**
 * Calcula SHA-256 del Blob/File completo por porciones antes de exponerlo al lector.
 * No usa arrayBuffer() sobre el archivo completo ni confía solo en su tamaño.
 */
export async function createVerifiedBlobTextDocumentRangeSource(
  blob: Blob,
  identity: TextDocumentStreamSourceIdentity,
  options: VerifiedBlobTextDocumentRangeSourceOptions = {}
): Promise<TextDocumentStreamRangeSource> {
  if (typeof blob !== "object" || blob === null ||
      typeof blob.slice !== "function" || typeof blob.stream !== "function" ||
      !safeInteger(blob.size) || blob.size < 0) {
    throw new TypeError("Se requiere un Blob/File con size, slice y stream válidos.");
  }
  if (typeof options !== "object" || options === null || Array.isArray(options)) {
    throw new TypeError("Las opciones de verificación Blob deben ser un objeto.");
  }
  const identityValidation = validateStreamSourceIdentity(identity, MAX_TEXT_SOURCE_BYTES);
  if (!identityValidation.ok) {
    throw new TypeError(identityValidation.message);
  }
  const sourceIdentity = identityValidation.identity;
  if (blob.size !== sourceIdentity.byteLength) {
    throw new RangeError("El tamaño del Blob no coincide con byteLength de la identidad de fuente.");
  }

  const chunkLength = options.verificationChunkByteLength ?? 256 * 1024;
  if (!safeInteger(chunkLength) || chunkLength < 1 || chunkLength > MAX_STREAM_INPUT_CHUNK_BYTES) {
    throw new RangeError("verificationChunkByteLength debe estar entre 1 byte y 1 MiB.");
  }
  if (options.signal?.aborted) {
    throw new Error("La verificación SHA-256 del Blob fue cancelada.");
  }

  const hasher = new Sha256();
  let position = 0;
  while (position < sourceIdentity.byteLength) {
    if (options.signal?.aborted) {
      throw new Error("La verificación SHA-256 del Blob fue cancelada.");
    }
    const expectedLength = Math.min(chunkLength, sourceIdentity.byteLength - position);
    const reader = blob.slice(position, position + expectedLength).stream().getReader();
    let received = 0;
    const cancel = (): void => {
      void reader.cancel().catch(() => undefined);
    };
    options.signal?.addEventListener("abort", cancel, { once: true });
    try {
      while (true) {
        if (options.signal?.aborted) {
          throw new Error("La verificación SHA-256 del Blob fue cancelada.");
        }
        const next = await reader.read();
        if (next.done) break;
        if (!(next.value instanceof Uint8Array)) {
          throw new TypeError("El stream Blob produjo un fragmento que no es Uint8Array.");
        }
        if (next.value.byteLength > expectedLength - received) {
          throw new RangeError("El stream Blob excedió la porción de verificación solicitada.");
        }
        if (next.value.byteLength > 0) {
          hasher.update(next.value);
          received += next.value.byteLength;
        }
      }
      if (options.signal?.aborted) {
        throw new Error("La verificación SHA-256 del Blob fue cancelada.");
      }
      if (received !== expectedLength) {
        throw new Error("El Blob terminó antes de completar una porción de verificación SHA-256.");
      }
    } catch (error) {
      try {
        await reader.cancel();
      } catch {
        // El stream puede estar ya cancelado o en estado de error.
      }
      throw error;
    } finally {
      options.signal?.removeEventListener("abort", cancel);
      try {
        reader.releaseLock();
      } catch {
        // El stream puede haber liberado su lock después de un error.
      }
    }
    position += expectedLength;
  }

  if (options.signal?.aborted) {
    throw new Error("La verificación SHA-256 del Blob fue cancelada.");
  }
  if (hasher.digestHex() !== sourceIdentity.sha256) {
    throw new Error("El SHA-256 real del Blob no coincide con la identidad declarada.");
  }

  return createBlobTextDocumentRangeSource(blob, sourceIdentity);
}



/** Opciones para verificar la identidad del contenido antes de exponer un FileHandle. */
export interface VerifiedNodeFileHandleRangeSourceOptions extends NodeFileHandleTextDocumentRangeSourceOptions {
  /** Bytes por bloque de verificación; predeterminado 256 KiB, máximo 1 MiB. */
  readonly verificationChunkByteLength?: number;
  /** Cancelación entre lecturas; la llamada nativa que ya está pendiente no es interrumpible. */
  readonly signal?: AbortSignal;
}

interface NodeFileHandleSnapshot {
  readonly size: number;
  readonly dev: unknown;
  readonly ino: unknown;
  readonly mode: unknown;
  readonly mtimeMs: unknown;
  readonly ctimeMs: unknown;
}

function inspectNodeFileHandleSnapshot(value: unknown): NodeFileHandleSnapshot {
  if (!isRecord(value) || typeof value.isFile !== "function" || value.isFile() !== true ||
      !safeInteger(value.size) || value.size < 0) {
    throw new TypeError("El descriptor debe apuntar a un archivo regular con tamaño válido.");
  }
  for (const key of ["mtimeMs", "ctimeMs"] as const) {
    if (value[key] !== undefined && (typeof value[key] !== "number" || !Number.isFinite(value[key]))) {
      throw new TypeError("El FileHandle devolvió metadatos temporales inválidos.");
    }
  }
  return Object.freeze({
    size: value.size,
    dev: value.dev,
    ino: value.ino,
    mode: value.mode,
    mtimeMs: value.mtimeMs,
    ctimeMs: value.ctimeMs
  });
}

function sameNodeFileHandleSnapshot(left: NodeFileHandleSnapshot, right: NodeFileHandleSnapshot): boolean {
  return left.size === right.size &&
    Object.is(left.dev, right.dev) &&
    Object.is(left.ino, right.ino) &&
    Object.is(left.mode, right.mode) &&
    Object.is(left.mtimeMs, right.mtimeMs) &&
    Object.is(left.ctimeMs, right.ctimeMs);
}

/**
 * Verifica el SHA-256 del archivo completo con memoria acotada y devuelve una
 * fuente posicional solo si coincide con la identidad declarada. Comprueba
 * además que los metadatos del mismo descriptor no cambien durante su uso.
 */
export async function createVerifiedNodeFileHandleTextDocumentRangeSource(
  fileHandle: unknown,
  identity: TextDocumentStreamSourceIdentity,
  options: VerifiedNodeFileHandleRangeSourceOptions = {}
): Promise<TextDocumentStreamRangeSource> {
  if (!isRecord(fileHandle) ||
      typeof fileHandle.read !== "function" ||
      typeof fileHandle.stat !== "function" ||
      typeof fileHandle.close !== "function") {
    throw new TypeError("Se requiere un FileHandle abierto con read, stat y close.");
  }
  if (typeof options !== "object" || options === null || Array.isArray(options) ||
      (options.closeOnFinish !== undefined && typeof options.closeOnFinish !== "boolean")) {
    throw new TypeError("Las opciones de propiedad del FileHandle son inválidas.");
  }
  const closeOnFinish = options.closeOnFinish ?? true;
  const chunkLength = options.verificationChunkByteLength ?? 256 * 1024;
  if (!safeInteger(chunkLength) || chunkLength < 1 || chunkLength > MAX_STREAM_INPUT_CHUNK_BYTES) {
    throw new RangeError("verificationChunkByteLength debe estar entre 1 byte y 1 MiB.");
  }

  const handle = fileHandle as unknown as {
    read: (buffer: Uint8Array, offset: number, length: number, position: number) => Promise<unknown>;
    stat: () => Promise<unknown>;
    close: () => Promise<void>;
  };
  let ownershipTransferred = false;
  let handleClosed = false;
  const closeOnFailure = async (): Promise<void> => {
    if (!closeOnFinish || handleClosed) return;
    handleClosed = true;
    await handle.close();
  };

  try {
    const identityValidation = validateStreamSourceIdentity(identity, MAX_TEXT_SOURCE_BYTES);
    if (!identityValidation.ok) throw new TypeError(identityValidation.message);
    const sourceIdentity = identityValidation.identity;
    const before = inspectNodeFileHandleSnapshot(await handle.stat());
    if (before.size !== sourceIdentity.byteLength) {
      throw new RangeError("El tamaño real del archivo no coincide con byteLength.");
    }

    const hasher = new Sha256();
    let position = 0;
    while (position < sourceIdentity.byteLength) {
      if (options.signal?.aborted) {
        throw new Error("La verificación SHA-256 del archivo fue cancelada.");
      }
      const requested = Math.min(chunkLength, sourceIdentity.byteLength - position);
      const buffer = new Uint8Array(requested);
      let filled = 0;
      while (filled < requested) {
        if (options.signal?.aborted) {
          throw new Error("La verificación SHA-256 del archivo fue cancelada.");
        }
        const readResult = await handle.read(buffer, filled, requested - filled, position + filled);
        if (!isRecord(readResult) || !safeInteger(readResult.bytesRead) ||
            readResult.bytesRead < 0 || readResult.bytesRead > requested - filled) {
          throw new TypeError("FileHandle.read devolvió bytesRead inválido durante la verificación SHA-256.");
        }
        if (readResult.bytesRead === 0) {
          throw new Error("El archivo terminó antes de alcanzar byteLength durante la verificación SHA-256.");
        }
        filled += readResult.bytesRead;
      }
      if (options.signal?.aborted) {
        throw new Error("La verificación SHA-256 del archivo fue cancelada.");
      }
      hasher.update(buffer);
      position += requested;
    }

    const afterVerification = inspectNodeFileHandleSnapshot(await handle.stat());
    if (!sameNodeFileHandleSnapshot(before, afterVerification)) {
      throw new Error("El archivo cambió mientras se calculaba SHA-256; no se acepta esta revisión.");
    }
    if (hasher.digestHex() !== sourceIdentity.sha256) {
      throw new Error("El SHA-256 real del archivo no coincide con la identidad declarada.");
    }
    if (options.signal?.aborted) {
      throw new Error("La verificación SHA-256 del archivo fue cancelada.");
    }

    // The inner adapter remains non-owning; this wrapper owns exactly one close.
    const rangeSource = await createNodeFileHandleTextDocumentRangeSource(
      fileHandle,
      sourceIdentity,
      { closeOnFinish: false }
    );
    let wrapperClosed = false;
    const assertUnchanged = async (): Promise<void> => {
      if (wrapperClosed) throw new Error("La fuente verificada FileHandle ya fue cerrada.");
      const current = inspectNodeFileHandleSnapshot(await handle.stat());
      if (!sameNodeFileHandleSnapshot(before, current)) {
        throw new Error("El archivo cambió después de verificar SHA-256; se rechaza la lectura.");
      }
    };
    await assertUnchanged();
    ownershipTransferred = true;

    return Object.freeze({
      identity: rangeSource.identity,
      async readRange(startByteOffset: number, maxLength: number, signal?: AbortSignal): Promise<Uint8Array> {
        if (options.signal?.aborted || signal?.aborted) {
          throw new Error("La lectura del archivo verificado fue cancelada.");
        }
        await assertUnchanged();
        const bytes = await rangeSource.readRange(startByteOffset, maxLength, signal);
        await assertUnchanged();
        if (options.signal?.aborted || signal?.aborted) {
          throw new Error("La lectura del archivo verificado fue cancelada.");
        }
        return bytes;
      },
      async close(): Promise<void> {
        if (wrapperClosed) return;
        wrapperClosed = true;
        await rangeSource.close?.();
        await closeOnFailure();
      }
    });
  } catch (error) {
    if (!ownershipTransferred && closeOnFinish) {
      try {
        await closeOnFailure();
      } catch (closeError) {
        throw new AggregateError(
          [error, closeError],
          "La verificación de la fuente falló y tampoco se pudo cerrar el descriptor."
        );
      }
    }
    throw error;
  }
}

/** Opciones para adaptar un FileHandle de Node/Electron sin importar tipos de Node. */
export interface NodeFileHandleTextDocumentRangeSourceOptions {
  /**
   * Transfiere la propiedad del descriptor al adaptador y lo cierra al finalizar.
   * Por defecto true. false deja el cierre en manos del anfitrión.
   */
  readonly closeOnFinish?: boolean;
}

/**
 * Adapta un FileHandle nativo ya abierto (Node.js/Electron) a la fuente por rangos.
 * Usa read(buffer, offset, length, position), por lo que no altera el cursor compartido
 * del descriptor. El SHA-256 debe haber sido calculado/verificado por el cargador.
 */
export async function createNodeFileHandleTextDocumentRangeSource(
  fileHandle: unknown,
  identity: TextDocumentStreamSourceIdentity,
  options: NodeFileHandleTextDocumentRangeSourceOptions = {}
): Promise<TextDocumentStreamRangeSource> {
  if (!isRecord(fileHandle) ||
      typeof fileHandle.read !== "function" ||
      typeof fileHandle.stat !== "function" ||
      typeof fileHandle.close !== "function") {
    throw new TypeError("Se requiere un FileHandle abierto con read, stat y close.");
  }
  if (!isRecord(options) ||
      (options.closeOnFinish !== undefined && typeof options.closeOnFinish !== "boolean")) {
    throw new TypeError("closeOnFinish debe ser booleano.");
  }

  const handle = fileHandle as unknown as {
    read: (
      buffer: Uint8Array,
      offset: number,
      length: number,
      position: number
    ) => Promise<unknown>;
    stat: () => Promise<unknown>;
    close: () => Promise<void>;
  };
  const closeOnFinish = options.closeOnFinish ?? true;
  let disposed = false;

  const closeOnce = async (): Promise<void> => {
    if (disposed) return;
    disposed = true;
    if (closeOnFinish) await handle.close();
  };

  let sourceIdentity: TextDocumentStreamSourceIdentity;
  try {
    const identityValidation = validateStreamSourceIdentity(identity, MAX_TEXT_SOURCE_BYTES);
    if (!identityValidation.ok) {
      throw new TypeError(identityValidation.message);
    }
    sourceIdentity = identityValidation.identity;

    const stats = await handle.stat();
    if (!isRecord(stats) || typeof stats.isFile !== "function" || stats.isFile() !== true) {
      throw new TypeError("El FileHandle debe apuntar a un archivo regular.");
    }
    if (!safeInteger(stats.size) || stats.size !== sourceIdentity.byteLength) {
      throw new RangeError("El tamaño del archivo no coincide con byteLength de la identidad de fuente.");
    }
  } catch (error) {
    if (closeOnFinish) {
      try {
        await closeOnce();
      } catch (closeError) {
        throw new AggregateError(
          [error, closeError],
          "La preparación del FileHandle falló y tampoco se pudo cerrar el descriptor."
        );
      }
    }
    throw error;
  }

  return Object.freeze({
    identity: sourceIdentity,
    async readRange(
      startByteOffset: number,
      maxLength: number,
      signal?: AbortSignal
    ): Promise<Uint8Array> {
      if (disposed) throw new Error("El adaptador FileHandle ya fue cerrado.");
      if (!safeInteger(startByteOffset) || startByteOffset < 0 ||
          startByteOffset > sourceIdentity.byteLength) {
        throw new RangeError("startByteOffset está fuera de los límites del archivo.");
      }
      if (!safeInteger(maxLength) || maxLength < 1 ||
          maxLength > MAX_STREAM_INPUT_CHUNK_BYTES) {
        throw new RangeError("maxLength debe ser un entero entre 1 byte y 1 MiB.");
      }
      if (signal?.aborted) {
        throw new Error("La lectura del FileHandle fue cancelada.");
      }

      const length = Math.min(maxLength, sourceIdentity.byteLength - startByteOffset);
      if (length === 0) return new Uint8Array(0);
      const buffer = new Uint8Array(length);
      const readResult = await handle.read(buffer, 0, length, startByteOffset);
      if (!isRecord(readResult) || !safeInteger(readResult.bytesRead) ||
          readResult.bytesRead < 0 || readResult.bytesRead > length) {
        throw new TypeError("FileHandle.read devolvió un contador bytesRead inválido.");
      }
      if (signal?.aborted) {
        throw new Error("La lectura del FileHandle fue cancelada.");
      }
      return buffer.slice(0, readResult.bytesRead);
    },
    close: closeOnce
  });
}
