import { MAX_TEXT_SOURCE_BYTES, MAX_TEXT_SOURCE_UNITS } from "./text-document-reader.js";
import type { TextDocumentEncoding, TextDocumentFormat } from "./text-document-reader.js";

export const DEFAULT_STREAM_CHUNK_TEXT_UNITS = 64 * 1024;
export const MAX_STREAM_CHUNK_TEXT_UNITS = 1024 * 1024;
export const MAX_STREAM_CHUNKS = 1_000_000;
export const MAX_STREAM_INPUT_CHUNK_BYTES = 1024 * 1024;
export const MAX_STREAM_INPUT_CHUNKS = 1_000_000;

export interface TextDocumentStreamChunk {
  readonly index: number;
  readonly text: string;
  readonly sourceByteStart: number;
  readonly sourceByteEnd: number;
  readonly textStartUtf16: number;
  readonly textEndUtf16: number;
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
}

export interface TextDocumentStreamProgress {
  readonly bytesReceived: number;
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
        readonly bom: "utf-8" | "utf-16le" | "utf-16be" | "none";
        readonly byteLength: number;
        readonly textLengthUtf16: number;
        readonly chunksEmitted: number;
      };
      readonly warnings: readonly string[];
    }
  | {
      readonly status: "rejected" | "cancelled";
      readonly error: { readonly code: string; readonly message: string };
      readonly progress: TextDocumentStreamProgress;
    };

type Failure = { readonly code: string; readonly message: string };
type Bom = "utf-8" | "utf-16le" | "utf-16be" | "none";
type SourceFormat = TextDocumentFormat;
type Step = { readonly status: "ok"; readonly byteLength: number; readonly units: 1 | 2 } | { readonly status: "incomplete" } | { readonly status: "invalid" };
type Scan = { readonly end: number; readonly units: number; readonly failure?: Failure };
type ByteIterator = AsyncIterator<Uint8Array> | Iterator<Uint8Array>;

const encodings = new Set<TextDocumentEncoding>(["utf-8", "utf-16le", "utf-16be", "windows-1252"]);
const windows1252High = [
  0x20ac, 0x0081, 0x201a, 0x0192, 0x201e, 0x2026, 0x2020, 0x2021,
  0x02c6, 0x2030, 0x0160, 0x2039, 0x0152, 0x008d, 0x017d, 0x008f,
  0x0090, 0x2018, 0x2019, 0x201c, 0x201d, 0x2022, 0x2013, 0x2014,
  0x02dc, 0x2122, 0x0161, 0x203a, 0x0153, 0x009d, 0x017e, 0x0178
] as const;
const safeInteger = (value: unknown): value is number => typeof value === "number" && Number.isSafeInteger(value);
const fail = (code: string, message: string): Failure => ({ code, message });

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

function concatBytes(first: Uint8Array, second: Uint8Array): Uint8Array {
  if (first.length === 0) return second;
  if (second.length === 0) return first;
  const result = new Uint8Array(first.length + second.length);
  result.set(first, 0);
  result.set(second, first.length);
  return result;
}

function detectBom(bytes: Uint8Array, final: boolean): { readonly bom: Bom; readonly length: 0 | 2 | 3 } | null {
  if (bytes.length === 0) return final ? { bom: "none", length: 0 } : null;
  const first = bytes[0]!;
  if (first === 0xff || first === 0xfe) {
    if (bytes.length < 2) return final ? { bom: "none", length: 0 } : null;
    if (first === 0xff && bytes[1] === 0xfe) return { bom: "utf-16le", length: 2 };
    if (first === 0xfe && bytes[1] === 0xff) return { bom: "utf-16be", length: 2 };
    return { bom: "none", length: 0 };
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
  let bomLength: 0 | 2 | 3 = 0;
  let encoding: TextDocumentEncoding | undefined;
  let pending = new Uint8Array(0);
  let pendingStart = 0;
  const warnings: string[] = [];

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
          : new TextDecoder(encoding!, { fatal: true, ignoreBOM: true }).decode(raw);
      } catch {
        return fail("text-decoding-failed", `No se pudo decodificar ${encoding!} en el byte ${sourceByteStart}.`);
      }
      if (text.length !== scan.units) return fail("decoded-length-mismatch", "La longitud UTF-16 decodificada no coincide con el escaneo de bytes.");
      if (textUnitsEmitted + text.length > Number(maxTextUnits)) return fail("decoded-text-budget-exceeded", "El texto decodificado supera el presupuesto de unidades UTF-16.");
      if (chunksEmitted >= MAX_STREAM_CHUNKS) return fail("stream-chunk-budget-exceeded", "Se alcanzó el máximo de fragmentos de salida.");
      const chunk: TextDocumentStreamChunk = Object.freeze({
        index: chunksEmitted,
        text,
        sourceByteStart,
        sourceByteEnd,
        textStartUtf16: textUnitsEmitted,
        textEndUtf16: textUnitsEmitted + text.length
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
    if (bytesReceived + next.value.byteLength > Number(maxBytes)) return stop("source-byte-budget-exceeded", "El archivo supera el límite de bytes.");
    const chunk = next.value;
    const previousReceived = bytesReceived;
    bytesReceived += chunk.byteLength;

    if (bom === undefined) {
      const needed = Math.max(0, 3 - startup.length);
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
  return {
    status: "complete",
    document: {
      fileName: fileName as string,
      sourceFormat: format,
      encoding: encoding!,
      bom: bom!,
      byteLength: bytesReceived,
      textLengthUtf16: textUnitsEmitted,
      chunksEmitted
    },
    warnings
  };
}
