import test from 'node:test';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { mkdtemp, open as openFile, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join as joinPath } from 'node:path';
import { readTextDocumentStream as read, readTextDocumentStreamFromRangeSource as readFromRange, createBlobTextDocumentRangeSource as createBlobSource, createVerifiedBlobTextDocumentRangeSource as createVerifiedBlobSource, createNodeFileHandleTextDocumentRangeSource as createNodeFileHandleSource, createVerifiedNodeFileHandleTextDocumentRangeSource as createVerifiedNodeFileHandleSource } from '../dist/text-document-stream-reader.js';

const utf8 = (value) => new TextEncoder().encode(value);
const utf32 = (value, little = true) => {
  const output = [];
  for (const character of value) {
    const cp = character.codePointAt(0);
    if (little) output.push(cp & 255, (cp >>> 8) & 255, (cp >>> 16) & 255, (cp >>> 24) & 255);
    else output.push((cp >>> 24) & 255, (cp >>> 16) & 255, (cp >>> 8) & 255, cp & 255);
  }
  return new Uint8Array(output);
};
const join = (chunks) => {
  const size = chunks.reduce((sum, chunk) => sum + chunk.length, 0);
  const result = new Uint8Array(size);
  let cursor = 0;
  for (const chunk of chunks) { result.set(chunk, cursor); cursor += chunk.length; }
  return result;
};
const split = (bytes, sizes) => {
  const result = [];
  let cursor = 0;
  for (const size of sizes) {
    if (cursor >= bytes.length) break;
    result.push(bytes.slice(cursor, cursor + size));
    cursor += size;
  }
  if (cursor < bytes.length) result.push(bytes.slice(cursor));
  return result;
};
async function capture(chunks, options = {}) {
  const emitted = [];
  const result = await read({
    fileName: 'stream.txt',
    chunks,
    onChunk: (chunk) => emitted.push(chunk),
    ...options
  });
  return { result, emitted };
}

test('reconstruye UTF-8 aunque BOM y caracteres multibyte estén divididos byte a byte', async () => {
  const text = 'Inicio español 😀 中文 தமிழ் fin';
  const bytes = join([new Uint8Array([0xef, 0xbb, 0xbf]), utf8(text)]);
  const { result, emitted } = await capture(split(bytes, Array(bytes.length).fill(1)));
  assert.equal(result.status, 'complete');
  assert.equal(result.document.encoding, 'utf-8');
  assert.equal(result.document.bom, 'utf-8');
  assert.equal(emitted.map((chunk) => chunk.text).join(''), text);
  assert.equal(result.document.textLengthUtf16, text.length);
  assert.equal(emitted[0].sourceByteStart, 3);
  for (let index = 0; index < emitted.length; index++) {
    assert.equal(emitted[index].index, index);
    assert.equal(emitted[index].textStartUtf16, emitted.slice(0, index).reduce((n, part) => n + part.text.length, 0));
    assert.equal(bytes.slice(emitted[index].sourceByteStart, emitted[index].sourceByteEnd).length > 0, true);
  }
});

test('fragmentos de salida respetan límites UTF-16 sin cortar emoji', async () => {
  const text = 'A😀B😀C';
  const { result, emitted } = await capture([utf8(text)], { maxChunkTextUnits: 2 });
  assert.equal(result.status, 'complete');
  assert.equal(emitted.map((chunk) => chunk.text).join(''), text);
  assert.ok(emitted.every((chunk) => chunk.text.length <= 2));
  for (const chunk of emitted) assert.doesNotMatch(chunk.text, /[\uD800-\uDBFF]$/u);
});

test('decodifica UTF-16LE con BOM y pares sustitutos partidos entre fragmentos', async () => {
  const bytes = new Uint8Array([0xff,0xfe,0x41,0x00,0x3d,0xd8,0x00,0xde,0x42,0x00]);
  const { result, emitted } = await capture(split(bytes, Array(bytes.length).fill(1)));
  assert.equal(result.status, 'complete');
  assert.equal(result.document.encoding, 'utf-16le');
  assert.equal(emitted.map((chunk) => chunk.text).join(''), 'A😀B');
  assert.deepEqual(emitted.map((chunk) => [chunk.sourceByteStart, chunk.sourceByteEnd]), [[2,4],[4,8],[8,10]]);
});

test('decodifica UTF-16BE con BOM y chunking irregular', async () => {
  const bytes = new Uint8Array([0xfe,0xff,0x00,0x41,0xd8,0x3d,0xde,0x00,0x00,0x42]);
  const { result, emitted } = await capture(split(bytes, [1,2,1,3,1,2]));
  assert.equal(result.status, 'complete');
  assert.equal(result.document.encoding, 'utf-16be');
  assert.equal(emitted.map((chunk) => chunk.text).join(''), 'A😀B');
});

test('Windows-1252 funciona solo cuando se declara expresamente', async () => {
  const { result, emitted } = await capture([new Uint8Array([80,114,101,99,105,111,32,128])], { encoding: 'windows-1252' });
  assert.equal(result.status, 'complete');
  assert.equal(emitted.map((chunk) => chunk.text).join(''), 'Precio €');
  assert.ok(result.warnings.some((warning) => warning.includes('Windows-1252')));
});

test('UTF-8 sin BOM usa modo estricto y emite advertencia', async () => {
  const { result, emitted } = await capture([utf8('texto')]);
  assert.equal(result.status, 'complete');
  assert.equal(emitted.map((chunk) => chunk.text).join(''), 'texto');
  assert.ok(result.warnings.some((warning) => warning.includes('Sin BOM')));
});

test('rechaza bytes UTF-8 inválidos sin reemplazarlos', async () => {
  const { result, emitted } = await capture([new Uint8Array([65,0xc3,0x28])]);
  assert.equal(result.status, 'rejected');
  assert.equal(result.error.code, 'text-decoding-failed');
  assert.equal(emitted.map((chunk) => chunk.text).join(''), 'A');
});

test('rechaza UTF-8 truncado al finalizar el origen', async () => {
  const { result } = await capture([new Uint8Array([0xe2,0x82])]);
  assert.equal(result.status, 'rejected');
  assert.equal(result.error.code, 'text-decoding-failed');
});

test('rechaza par sustituto UTF-16 aislado y unidad final impar', async () => {
  const isolated = await capture([new Uint8Array([0xff,0xfe,0x00,0xdc])]);
  const odd = await capture([new Uint8Array([0xff,0xfe,0x41])]);
  assert.equal(isolated.result.status, 'rejected');
  assert.equal(odd.result.status, 'rejected');
  assert.equal(isolated.result.error.code, 'text-decoding-failed');
  assert.equal(odd.result.error.code, 'text-decoding-failed');
});

test('rechaza BOM incompatible con la codificación solicitada', async () => {
  const { result } = await capture([new Uint8Array([0xff,0xfe,0x41,0x00])], { encoding: 'utf-8' });
  assert.equal(result.status, 'rejected');
  assert.equal(result.error.code, 'encoding-bom-conflict');
});

test('registra rangos byte y UTF-16 contiguos sin pérdida entre fragmentos', async () => {
  const text = 'café 😀 漢字';
  const bytes = utf8(text);
  const { result, emitted } = await capture(split(bytes, [2,1,4,2,3]));
  assert.equal(result.status, 'complete');
  assert.equal(emitted.map((chunk) => chunk.text).join(''), text);
  assert.equal(emitted[0].textStartUtf16, 0);
  assert.equal(emitted.at(-1).textEndUtf16, text.length);
  for (let index = 1; index < emitted.length; index++) {
    assert.equal(emitted[index].sourceByteStart, emitted[index - 1].sourceByteEnd);
    assert.equal(emitted[index].textStartUtf16, emitted[index - 1].textEndUtf16);
  }
  assert.equal(emitted[0].sourceByteStart, 0);
  assert.equal(emitted.at(-1).sourceByteEnd, bytes.length);
});

test('aplica backpressure: no solicita el siguiente fragmento hasta terminar el callback', async () => {
  let requested = 0;
  let release;
  const gate = new Promise((resolve) => { release = resolve; });
  async function* source() {
    requested++; yield utf8('ab');
    requested++; yield utf8('cd');
  }
  let delivered = 0;
  const pending = read({
    fileName: 'flow.txt', chunks: source(), maxChunkTextUnits: 2,
    onChunk: async () => { delivered++; if (delivered === 1) await gate; }
  });
  while (delivered === 0) await new Promise((resolve) => setImmediate(resolve));
  assert.equal(requested, 1);
  release();
  const result = await pending;
  assert.equal(result.status, 'complete');
  assert.equal(requested, 2);
  assert.equal(delivered, 2);
});

test('la cancelación detiene la lectura y cierra el iterador', async () => {
  const controller = new AbortController();
  let requested = 0;
  let closed = false;
  async function* source() {
    try { requested++; yield utf8('ab'); requested++; yield utf8('cd'); }
    finally { closed = true; }
  }
  const pending = read({
    fileName: 'cancel.txt', chunks: source(), maxChunkTextUnits: 2, signal: controller.signal,
    onChunk: () => { controller.abort(); }
  });
  const result = await pending;
  await new Promise((resolve) => setImmediate(resolve));
  assert.equal(result.status, 'cancelled');
  assert.equal(requested, 1);
  assert.equal(closed, true);
});

test('una señal ya cancelada no consume bytes', async () => {
  const controller = new AbortController();
  controller.abort();
  let requested = 0;
  async function* source() { requested++; yield utf8('not read'); }
  const result = await read({ fileName: 'cancel.txt', chunks: source(), signal: controller.signal, onChunk: () => {} });
  assert.equal(result.status, 'cancelled');
  assert.equal(requested, 0);
});

test('cancelación interrumpe un callback que permanece pendiente', async () => {
  const controller = new AbortController();
  let delivered = 0;
  const pending = read({
    fileName: 'cancel-callback.txt',
    chunks: [utf8('abc')],
    maxChunkTextUnits: 2,
    signal: controller.signal,
    onChunk: async () => { delivered++; await new Promise(() => {}); }
  });
  while (delivered === 0) await new Promise((resolve) => setImmediate(resolve));
  controller.abort();
  const result = await pending;
  assert.equal(result.status, 'cancelled');
  assert.equal(result.progress.chunksEmitted, 0);
});

test('informa el presupuesto de bytes y unidades UTF-16', async () => {
  const tooManyBytes = await capture([utf8('abcd')], { maxBytes: 3 });
  const tooManyUnits = await capture([utf8('abcd')], { maxTextUnits: 3 });
  assert.equal(tooManyBytes.result.status, 'rejected');
  assert.equal(tooManyBytes.result.error.code, 'source-byte-budget-exceeded');
  assert.equal(tooManyUnits.result.status, 'rejected');
  assert.equal(tooManyUnits.result.error.code, 'decoded-text-budget-exceeded');
});

test('espera a EOF y entrega correctamente un archivo vacío o solo BOM', async () => {
  const empty = await capture([]);
  const bomOnly = await capture([new Uint8Array([0xef,0xbb,0xbf])]);
  assert.equal(empty.result.status, 'complete');
  assert.equal(empty.result.document.textLengthUtf16, 0);
  assert.equal(bomOnly.result.status, 'complete');
  assert.equal(bomOnly.result.document.bom, 'utf-8');
  assert.equal(bomOnly.result.document.textLengthUtf16, 0);
});

test('acepta Iterable síncrono además de AsyncIterable', async () => {
  const { result, emitted } = await capture([utf8('uno'), utf8(' dos')]);
  assert.equal(result.status, 'complete');
  assert.equal(emitted.map((chunk) => chunk.text).join(''), 'uno dos');
});

test('propaga errores del origen y consumidor como estados explícitos', async () => {
  async function* brokenSource() { yield utf8('a'); throw new Error('source broke'); }
  const source = await capture(brokenSource());
  const consumer = await capture([utf8('a')], { onChunk: () => { throw new Error('consumer broke'); } });
  assert.equal(source.result.status, 'rejected');
  assert.equal(source.result.error.code, 'stream-source-failed');
  assert.equal(consumer.result.status, 'rejected');
  assert.equal(consumer.result.error.code, 'stream-consumer-failed');
});

test('rechaza fragmentos de entrada inválidos', async () => {
  const invalid = await capture([new Uint8Array(), 'no bytes']);
  assert.equal(invalid.result.status, 'rejected');
  assert.equal(invalid.result.error.code, 'invalid-byte-chunk');
});

test('el archivo Markdown y la extensión inválida se validan antes de consumir el flujo', async () => {
  const md = await read({ fileName: 'novela.markdown', chunks: [utf8('# capítulo')], onChunk: () => {} });
  const invalid = await read({ fileName: 'novela.pdf', chunks: [utf8('pdf')], onChunk: () => {} });
  assert.equal(md.status, 'complete');
  assert.equal(md.document.sourceFormat, 'md');
  assert.equal(invalid.status, 'rejected');
  assert.equal(invalid.error.code, 'unsupported-text-format');
});


test('rechaza el consumidor y cierra la fuente antes de terminar', async () => {
  let closed = false;
  async function* source() {
    try {
      yield utf8('abc');
      yield utf8('must not be requested');
    } finally {
      closed = true;
    }
  }
  const result = await read({
    fileName: 'consumer-failure.txt',
    chunks: source(),
    onChunk: () => { throw new Error('consumer failed'); }
  });
  await new Promise((resolve) => setImmediate(resolve));
  assert.equal(result.status, 'rejected');
  assert.equal(result.error.code, 'stream-consumer-failed');
  assert.equal(closed, true);
});

test('valida límites antes de inicializar una fuente iterable con efectos', async () => {
  let initialized = 0;
  const chunks = {
    [Symbol.iterator]() {
      initialized++;
      return [utf8('x')][Symbol.iterator]();
    }
  };
  const invalid = await read({
    fileName: 'limits.txt',
    chunks,
    maxChunkTextUnits: 1,
    onChunk: () => {}
  });
  assert.equal(invalid.status, 'rejected');
  assert.equal(invalid.error.code, 'invalid-stream-limits');
  assert.equal(initialized, 0);
});

test('valida AbortSignal antes de inicializar la fuente', async () => {
  let initialized = 0;
  const chunks = {
    [Symbol.iterator]() {
      initialized++;
      return [utf8('x')][Symbol.iterator]();
    }
  };
  const invalid = await read({
    fileName: 'signal.txt',
    chunks,
    signal: {},
    onChunk: () => {}
  });
  assert.equal(invalid.status, 'rejected');
  assert.equal(invalid.error.code, 'invalid-abort-signal');
  assert.equal(initialized, 0);
});


test('codificación inválida se rechaza antes de inicializar la fuente', async () => {
  let initialized = 0;
  const chunks = {
    [Symbol.iterator]() {
      initialized++;
      return [utf8('x')][Symbol.iterator]();
    }
  };
  const result = await read({
    fileName: 'encoding.txt',
    chunks,
    encoding: 'utf-32' ,
    onChunk: () => {}
  });
  assert.equal(result.status, 'rejected');
  assert.equal(result.error.code, 'unsupported-encoding');
  assert.equal(initialized, 0);
});

test('una fábrica de iterador defectuosa se informa sin escapar excepción', async () => {
  const chunks = {
    [Symbol.asyncIterator]() {
      throw new Error('iterator factory failed');
    }
  };
  const result = await read({
    fileName: 'factory.txt',
    chunks,
    onChunk: () => {}
  });
  assert.equal(result.status, 'rejected');
  assert.equal(result.error.code, 'invalid-chunk-source');
  assert.match(result.error.message, /iterator factory failed/u);
});


test('cuenta el fragmento cuando el callback síncrono termina y luego cancela', async () => {
  const controller = new AbortController();
  async function* source() {
    yield utf8('ab');
    yield utf8('cd');
  }
  const result = await read({
    fileName: 'sync-abort.txt',
    chunks: source(),
    maxChunkTextUnits: 2,
    signal: controller.signal,
    onChunk: () => { controller.abort(); }
  });
  assert.equal(result.status, 'cancelled');
  assert.equal(result.progress.chunksEmitted, 1);
  assert.equal(result.progress.textUnitsEmitted, 2);
});


test('no lee un segundo fragmento antes de emitir texto cuando el primer byte descarta BOM', async () => {
  let produced = 0;
  let delivered = 0;
  let release;
  const gate = new Promise((resolve) => { release = resolve; });
  async function* source() {
    produced++;
    yield utf8('ab');
    produced++;
    yield utf8('cd');
  }
  const pending = read({
    fileName: 'early-backpressure.txt',
    chunks: source(),
    maxChunkTextUnits: 2,
    onChunk: async (chunk) => {
      delivered++;
      assert.equal(chunk.text, delivered === 1 ? 'ab' : 'cd');
      if (delivered === 1) {
        assert.equal(produced, 1);
        await gate;
      }
    }
  });
  while (delivered === 0) await new Promise((resolve) => setImmediate(resolve));
  assert.equal(produced, 1);
  release();
  const result = await pending;
  assert.equal(result.status, 'complete');
  assert.equal(produced, 2);
  assert.equal(delivered, 2);
});


const streamIdentity = (bytes, overrides = {}) => ({
  projectId: 'resume-project',
  documentId: 'resume-document',
  revision: 12,
  byteLength: bytes.length,
  sha256: 'a'.repeat(64),
  ...overrides
});

test('reanuda desde un cursor JSON validado sin perder offsets absolutos', async () => {
  const text = 'AB😀CD';
  const bytes = join([new Uint8Array([0xef, 0xbb, 0xbf]), utf8(text)]);
  const identity = streamIdentity(bytes);
  const controller = new AbortController();
  let cursor;
  const firstText = [];

  const first = await read({
    fileName: 'resumable.txt',
    chunks: [bytes],
    sourceIdentity: identity,
    signal: controller.signal,
    maxChunkTextUnits: 2,
    onChunk: (chunk) => {
      firstText.push(chunk.text);
      cursor = chunk.resumeCursor;
      controller.abort();
    }
  });

  assert.equal(first.status, 'cancelled');
  assert.equal(first.progress.chunksEmitted, 1);
  assert.equal(firstText.join(''), 'AB');
  assert.ok(cursor);
  assert.equal(cursor.nextByteOffset, 5);
  assert.equal(cursor.nextTextStartUtf16, 2);
  assert.equal(cursor.nextChunkIndex, 1);
  assert.equal(cursor.encoding, 'utf-8');
  assert.equal(cursor.bom, 'utf-8');
  assert.equal(cursor.bomLength, 3);

  const serializedCursor = JSON.parse(JSON.stringify(cursor));
  const rest = bytes.slice(serializedCursor.nextByteOffset);
  const resumedChunks = [];
  const resumed = await read({
    fileName: 'resumable.txt',
    chunks: split(rest, [1, 2, 1]),
    sourceIdentity: identity,
    resumeFrom: serializedCursor,
    maxChunkTextUnits: 2,
    onChunk: (chunk) => resumedChunks.push(chunk)
  });

  assert.equal(resumed.status, 'complete');
  assert.equal(firstText.join('') + resumedChunks.map((chunk) => chunk.text).join(''), text);
  assert.deepEqual(resumedChunks.map((chunk) => chunk.index), [1, 2]);
  assert.equal(resumedChunks[0].sourceByteStart, cursor.nextByteOffset);
  assert.equal(resumedChunks[0].textStartUtf16, cursor.nextTextStartUtf16);
  assert.equal(resumed.document.byteLength, bytes.length);
  assert.equal(resumed.document.textLengthUtf16, text.length);
  assert.equal(resumed.document.chunksEmitted, 3);
  assert.deepEqual(resumed.document.sourceIdentity, identity);
});

test('rechaza un cursor si cambia proyecto, documento, revisión, longitud o hash', async () => {
  const bytes = utf8('ABCD');
  const identity = streamIdentity(bytes);
  let cursor;
  const first = await read({
    fileName: 'resume.txt',
    chunks: [bytes],
    sourceIdentity: identity,
    maxChunkTextUnits: 2,
    onChunk: (chunk) => { cursor = chunk.resumeCursor; }
  });
  assert.equal(first.status, 'complete');
  assert.ok(cursor);

  const variants = [
    { ...identity, projectId: 'another-project' },
    { ...identity, documentId: 'another-document' },
    { ...identity, revision: identity.revision + 1 },
    { ...identity, byteLength: identity.byteLength + 1 },
    { ...identity, sha256: 'b'.repeat(64) }
  ];
  for (const changedIdentity of variants) {
    let initialized = 0;
    const source = {
      [Symbol.iterator]() {
        initialized++;
        return [bytes.slice(cursor.nextByteOffset)][Symbol.iterator]();
      }
    };
    const result = await read({
      fileName: 'resume.txt',
      chunks: source,
      sourceIdentity: changedIdentity,
      resumeFrom: cursor,
      onChunk: () => {}
    });
    assert.equal(result.status, 'rejected');
    assert.equal(result.error.code, 'stream-resume-source-mismatch');
    assert.equal(initialized, 0);
  }
});

test('rechaza cursor sin identidad de fuente o con offsets fuera de rango', async () => {
  const bytes = utf8('ABCD');
  const identity = streamIdentity(bytes);
  let cursor;
  const first = await read({
    fileName: 'resume.txt',
    chunks: [bytes],
    sourceIdentity: identity,
    maxChunkTextUnits: 2,
    onChunk: (chunk) => { cursor = chunk.resumeCursor; }
  });
  assert.equal(first.status, 'complete');
  assert.ok(cursor);

  const missingIdentity = await read({
    fileName: 'resume.txt',
    chunks: [bytes.slice(cursor.nextByteOffset)],
    resumeFrom: cursor,
    onChunk: () => {}
  });
  assert.equal(missingIdentity.status, 'rejected');
  assert.equal(missingIdentity.error.code, 'missing-stream-source-identity');

  const tampered = { ...cursor, nextByteOffset: identity.byteLength + 1 };
  const invalid = await read({
    fileName: 'resume.txt',
    chunks: [new Uint8Array(0)],
    sourceIdentity: identity,
    resumeFrom: tampered,
    onChunk: () => {}
  });
  assert.equal(invalid.status, 'rejected');
  assert.equal(invalid.error.code, 'invalid-stream-resume-cursor');
});

test('rechaza cuando la codificación solicitada contradice el cursor', async () => {
  const bytes = join([new Uint8Array([0xef, 0xbb, 0xbf]), utf8('ABCD')]);
  const identity = streamIdentity(bytes);
  let cursor;
  const first = await read({
    fileName: 'resume.txt',
    chunks: [bytes],
    sourceIdentity: identity,
    maxChunkTextUnits: 2,
    onChunk: (chunk) => { cursor = chunk.resumeCursor; }
  });
  assert.equal(first.status, 'complete');

  const result = await read({
    fileName: 'resume.txt',
    chunks: [bytes.slice(cursor.nextByteOffset)],
    sourceIdentity: identity,
    resumeFrom: cursor,
    encoding: 'windows-1252',
    onChunk: () => {}
  });
  assert.equal(result.status, 'rejected');
  assert.equal(result.error.code, 'stream-resume-encoding-mismatch');
});

test('valida la longitud completa declarada antes de aceptar el resultado', async () => {
  const bytes = utf8('real source');
  const identity = streamIdentity(bytes, { byteLength: bytes.length + 1 });
  const result = await read({
    fileName: 'resume.txt',
    chunks: [bytes],
    sourceIdentity: identity,
    onChunk: () => {}
  });
  assert.equal(result.status, 'rejected');
  assert.equal(result.error.code, 'stream-source-identity-length-mismatch');
});

test('reanuda en un límite UTF-8 completo y conserva la codificación sin redetectar BOM', async () => {
  const text = 'uno😀dos€tres';
  const bytes = join([new Uint8Array([0xef, 0xbb, 0xbf]), utf8(text)]);
  const identity = streamIdentity(bytes);
  let cursor;
  let firstPart = '';
  const controller = new AbortController();

  const first = await read({
    fileName: 'utf8-resume.txt',
    chunks: [bytes],
    sourceIdentity: identity,
    maxChunkTextUnits: 3,
    signal: controller.signal,
    onChunk: (chunk) => {
      firstPart += chunk.text;
      cursor = chunk.resumeCursor;
      controller.abort();
    }
  });
  assert.equal(first.status, 'cancelled');
  assert.equal(firstPart, 'uno');
  assert.ok(cursor);

  const remainder = [];
  const resumed = await read({
    fileName: 'utf8-resume.txt',
    chunks: [bytes.slice(cursor.nextByteOffset)],
    sourceIdentity: identity,
    resumeFrom: cursor,
    maxChunkTextUnits: 3,
    onChunk: (chunk) => remainder.push(chunk.text)
  });
  assert.equal(resumed.status, 'complete');
  assert.equal(firstPart + remainder.join(''), text);
  assert.equal(resumed.document.textLengthUtf16, text.length);
});

test('rechaza identidad de fuente con SHA-256 malformado antes de crear el iterador', async () => {
  let initialized = 0;
  const bytes = utf8('no read');
  const source = {
    [Symbol.iterator]() {
      initialized++;
      return [bytes][Symbol.iterator]();
    }
  };
  const result = await read({
    fileName: 'resume.txt',
    chunks: source,
    sourceIdentity: streamIdentity(bytes, { sha256: 'invalid' }),
    onChunk: () => {}
  });
  assert.equal(result.status, 'rejected');
  assert.equal(result.error.code, 'invalid-stream-source-identity');
  assert.equal(initialized, 0);
});


function rangeSource(bytes, identity, options = {}) {
  const state = { reads: [], closeCount: 0 };
  const source = {
    identity,
    async readRange(offset, maxLength, signal) {
      state.reads.push({ offset, maxLength });
      if (signal?.aborted) throw new Error('range read aborted');
      if (options.emptyAfterOffset !== undefined && offset >= options.emptyAfterOffset) {
        return new Uint8Array(0);
      }
      if (options.oversize) return bytes.slice(offset, offset + maxLength + 1);
      const length = Math.min(maxLength, options.maxReturnBytes ?? maxLength);
      return bytes.slice(offset, offset + length);
    },
    close() { state.closeCount += 1; }
  };
  return { source, state };
}

test('adapta lectura por rangos y cierra la fuente una sola vez', async () => {
  const text = 'Hola 😀 中文 مرحبا';
  const bytes = join([new Uint8Array([0xef, 0xbb, 0xbf]), utf8(text)]);
  const identity = streamIdentity(bytes);
  const { source, state } = rangeSource(bytes, identity, { maxReturnBytes: 2 });
  const emitted = [];
  const result = await readFromRange({
    fileName: 'range.txt',
    source,
    chunkByteLength: 4,
    maxChunkTextUnits: 3,
    onChunk: (chunk) => emitted.push(chunk)
  });

  assert.equal(result.status, 'complete');
  assert.equal(emitted.map((chunk) => chunk.text).join(''), text);
  assert.equal(result.document.byteLength, bytes.length);
  assert.equal(result.document.textLengthUtf16, text.length);
  assert.equal(state.reads[0].offset, 0);
  assert.ok(state.reads.every((call) => call.maxLength <= 4));
  assert.equal(state.closeCount, 1);
});

test('reanuda desde el byte absoluto indicado por el cursor en fuente por rangos', async () => {
  const text = 'AB😀CD';
  const bytes = join([new Uint8Array([0xef, 0xbb, 0xbf]), utf8(text)]);
  const identity = streamIdentity(bytes);
  const controller = new AbortController();
  let cursor;
  const firstSource = rangeSource(bytes, identity, { maxReturnBytes: 2 });
  const firstPart = [];
  const first = await readFromRange({
    fileName: 'range-resume.txt',
    source: firstSource.source,
    chunkByteLength: 3,
    maxChunkTextUnits: 2,
    signal: controller.signal,
    onChunk: (chunk) => {
      firstPart.push(chunk.text);
      cursor = chunk.resumeCursor;
      controller.abort();
    }
  });
  assert.equal(first.status, 'cancelled');
  assert.equal(firstSource.state.closeCount, 1);
  assert.ok(cursor);

  const resumedSource = rangeSource(bytes, identity, { maxReturnBytes: 2 });
  const remainder = [];
  const resumed = await readFromRange({
    fileName: 'range-resume.txt',
    source: resumedSource.source,
    chunkByteLength: 3,
    maxChunkTextUnits: 2,
    resumeFrom: JSON.parse(JSON.stringify(cursor)),
    onChunk: (chunk) => remainder.push(chunk)
  });
  assert.equal(resumed.status, 'complete');
  assert.equal(firstPart.join('') + remainder.map((chunk) => chunk.text).join(''), text);
  assert.equal(resumedSource.state.reads[0].offset, cursor.nextByteOffset);
  assert.equal(remainder[0].sourceByteStart, cursor.nextByteOffset);
  assert.equal(remainder[0].textStartUtf16, cursor.nextTextStartUtf16);
  assert.equal(resumed.document.byteLength, bytes.length);
  assert.equal(resumed.document.textLengthUtf16, text.length);
  assert.equal(resumedSource.state.closeCount, 1);
});

test('fuente por rangos corta temprano, informa longitud incorrecta y libera el handle', async () => {
  const bytes = utf8('range data');
  const identity = streamIdentity(bytes);
  const { source, state } = rangeSource(bytes, identity, { emptyAfterOffset: 4, maxReturnBytes: 4 });
  const result = await readFromRange({
    fileName: 'range-short.txt',
    source,
    chunkByteLength: 4,
    onChunk: () => {}
  });
  assert.equal(result.status, 'rejected');
  assert.equal(result.error.code, 'stream-source-identity-length-mismatch');
  assert.equal(state.closeCount, 1);
});

test('fuente por rangos rechaza datos mayores que el rango solicitado y cierra', async () => {
  const bytes = utf8('oversized');
  const identity = streamIdentity(bytes);
  const { source, state } = rangeSource(bytes, identity, { oversize: true });
  const result = await readFromRange({
    fileName: 'range-oversized.txt',
    source,
    chunkByteLength: 2,
    onChunk: () => {}
  });
  assert.equal(result.status, 'rejected');
  assert.equal(result.error.code, 'stream-source-failed');
  assert.equal(state.closeCount, 1);
});

test('adaptador por rangos libera la fuente aunque el consumidor falle', async () => {
  const bytes = utf8('consumer error');
  const identity = streamIdentity(bytes);
  const { source, state } = rangeSource(bytes, identity);
  const result = await readFromRange({
    fileName: 'range-consumer-error.txt',
    source,
    chunkByteLength: 2,
    onChunk: () => { throw new Error('write failed'); }
  });
  assert.equal(result.status, 'rejected');
  assert.equal(result.error.code, 'stream-consumer-failed');
  assert.equal(state.closeCount, 1);
});

test('adaptador por rangos rechaza tamaño de lectura inválido sin abrir fuente', async () => {
  const bytes = utf8('no read');
  const identity = streamIdentity(bytes);
  const { source, state } = rangeSource(bytes, identity);
  const result = await readFromRange({
    fileName: 'range-invalid.txt',
    source,
    chunkByteLength: 2 * 1024 * 1024,
    onChunk: () => {}
  });
  assert.equal(result.status, 'rejected');
  assert.equal(result.error.code, 'invalid-range-source-chunk-size');
  assert.equal(state.reads.length, 0);
  assert.equal(state.closeCount, 1);
});


test('aborta una lectura por rangos pendiente y cierra la fuente', async () => {
  const bytes = utf8('pending range');
  const identity = streamIdentity(bytes);
  const controller = new AbortController();
  let markStarted;
  const started = new Promise((resolve) => { markStarted = resolve; });
  let closeCount = 0;
  const source = {
    identity,
    readRange(_offset, _maxLength, signal) {
      markStarted();
      return new Promise((_resolve, reject) => {
        signal.addEventListener('abort', () => reject(new Error('range request aborted')), { once: true });
      });
    },
    close() { closeCount += 1; }
  };
  const pending = readFromRange({
    fileName: 'range-abort.txt',
    source,
    signal: controller.signal,
    onChunk: () => {}
  });
  await started;
  controller.abort();
  const result = await pending;

  assert.equal(result.status, 'cancelled');
  assert.equal(closeCount, 1);
});

test('libera el recurso si falla la lectura de un rango', async () => {
  const bytes = utf8('read range failure');
  const identity = streamIdentity(bytes);
  let closeCount = 0;
  const source = {
    identity,
    async readRange() { throw new Error('disk range failure'); },
    close() { closeCount += 1; }
  };

  const result = await readFromRange({
    fileName: 'range-read-failure.txt',
    source,
    onChunk: () => {}
  });

  assert.equal(result.status, 'rejected');
  assert.equal(result.error.code, 'stream-source-failed');
  assert.match(result.error.message, /disk range failure/u);
  assert.equal(closeCount, 1);
});


test('informa el fallo de cierre aunque close lance undefined', async () => {
  const bytes = utf8('close throws undefined');
  const identity = streamIdentity(bytes);
  const source = {
    identity,
    readRange(offset, maxLength) {
      return bytes.slice(offset, offset + maxLength);
    },
    async close() { throw undefined; }
  };

  const result = await readFromRange({
    fileName: 'range-close-undefined.txt',
    source,
    chunkByteLength: 5,
    onChunk: () => {}
  });

  assert.equal(result.status, 'rejected');
  assert.equal(result.error.code, 'range-source-close-failed');
  assert.match(result.error.message, /cerrar la fuente/u);
  assert.equal(result.progress.bytesReceived, bytes.length);
  assert.equal(result.progress.bytesConsumed, bytes.length);
});

test('lee un Blob/File local por rangos acotados y conserva BOM y UTF-8', async () => {
  const text = 'Archivo local 😀 中文 مرحبا';
  const bytes = join([new Uint8Array([0xef, 0xbb, 0xbf]), utf8(text)]);
  const blob = new Blob([bytes]);
  const source = createBlobSource(blob, streamIdentity(bytes));
  const emitted = [];
  const result = await readFromRange({
    fileName: 'local-file.txt',
    source,
    chunkByteLength: 5,
    maxChunkTextUnits: 3,
    onChunk: (chunk) => emitted.push(chunk)
  });

  assert.equal(result.status, 'complete');
  assert.equal(emitted.map((chunk) => chunk.text).join(''), text);
  assert.equal(result.document.bom, 'utf-8');
  assert.equal(result.document.byteLength, bytes.length);
  assert.equal(result.document.textLengthUtf16, text.length);
  assert.ok(Object.isFrozen(source.identity));
});


test('reanuda Blob/File desde un cursor absoluto sin releer bytes previos', async () => {
  const text = 'A😀B 中文 C';
  const bytes = join([new Uint8Array([0xef, 0xbb, 0xbf]), utf8(text)]);
  const blob = new Blob([bytes]);
  const identity = streamIdentity(bytes);
  const controller = new AbortController();
  let cursor;
  const firstPart = [];
  const first = await readFromRange({
    fileName: 'local-resume.txt',
    source: createBlobSource(blob, identity),
    chunkByteLength: 5,
    maxChunkTextUnits: 2,
    signal: controller.signal,
    onChunk: (chunk) => {
      firstPart.push(chunk.text);
      cursor = chunk.resumeCursor;
      controller.abort();
    }
  });

  assert.equal(first.status, 'cancelled');
  assert.ok(cursor);
  const remainder = [];
  const resumed = await readFromRange({
    fileName: 'local-resume.txt',
    source: createBlobSource(blob, identity),
    chunkByteLength: 4,
    maxChunkTextUnits: 2,
    resumeFrom: JSON.parse(JSON.stringify(cursor)),
    onChunk: (chunk) => remainder.push(chunk)
  });

  assert.equal(resumed.status, 'complete');
  assert.equal(firstPart.join('') + remainder.map((chunk) => chunk.text).join(''), text);
  assert.equal(remainder[0].sourceByteStart, cursor.nextByteOffset);
  assert.equal(remainder[0].textStartUtf16, cursor.nextTextStartUtf16);
});


test('Blob/File rechaza identidad con longitud distinta y rangos inválidos', async () => {
  const bytes = utf8('local size');
  const source = createBlobSource(new Blob([bytes]), streamIdentity(bytes));
  assert.throws(
    () => createBlobSource(new Blob([utf8('different length')]), streamIdentity(bytes)),
    /no coincide con byteLength/u
  );
  await assert.rejects(source.readRange(-1, 1), RangeError);
  await assert.rejects(source.readRange(0, 0), RangeError);
  await assert.rejects(source.readRange(0, 1024 * 1024 + 1), RangeError);

  const controller = new AbortController();
  controller.abort();
  await assert.rejects(source.readRange(0, 1, controller.signal), /cancelada/u);
});

test('lee un FileHandle nativo con offsets posicionales y cierra el descriptor', async () => {
  const text = 'Archivo nativo 😀 中文 مرحبا';
  const bytes = join([new Uint8Array([0xef, 0xbb, 0xbf]), utf8(text)]);
  const directory = await mkdtemp(joinPath(tmpdir(), 'motor-ingestion-filehandle-'));
  const filePath = joinPath(directory, 'book.txt');
  await writeFile(filePath, bytes);
  const handle = await openFile(filePath, 'r');
  const identity = streamIdentity(bytes, {
    sha256: createHash('sha256').update(bytes).digest('hex')
  });

  try {
    const source = await createNodeFileHandleSource(handle, identity);
    const emitted = [];
    const result = await readFromRange({
      fileName: 'book.txt',
      source,
      chunkByteLength: 7,
      maxChunkTextUnits: 4,
      onChunk: (chunk) => emitted.push(chunk)
    });

    assert.equal(result.status, 'complete');
    assert.equal(emitted.map((chunk) => chunk.text).join(''), text);
    assert.equal(result.document.byteLength, bytes.length);
    assert.equal(result.document.textLengthUtf16, text.length);
    assert.equal(result.document.bom, 'utf-8');
    await assert.rejects(handle.stat(), /closed|file handle/u);
  } finally {
    try { await handle.close(); } catch { /* ya fue cerrado por el adaptador */ }
    await rm(directory, { recursive: true, force: true });
  }
});


test('reanuda un FileHandle desde el offset absoluto tras cerrar y volver a abrir', async () => {
  const text = 'A😀B desde disco 中文';
  const bytes = join([new Uint8Array([0xef, 0xbb, 0xbf]), utf8(text)]);
  const directory = await mkdtemp(joinPath(tmpdir(), 'motor-ingestion-resume-'));
  const filePath = joinPath(directory, 'resume.txt');
  await writeFile(filePath, bytes);
  const identity = streamIdentity(bytes, {
    sha256: createHash('sha256').update(bytes).digest('hex')
  });
  const controller = new AbortController();
  let cursor;
  const firstText = [];
  let firstHandle;

  try {
    firstHandle = await openFile(filePath, 'r');
    const firstSource = await createNodeFileHandleSource(firstHandle, identity);
    const first = await readFromRange({
      fileName: 'resume.txt',
      source: firstSource,
      chunkByteLength: 5,
      maxChunkTextUnits: 2,
      signal: controller.signal,
      onChunk: (chunk) => {
        firstText.push(chunk.text);
        cursor = chunk.resumeCursor;
        controller.abort();
      }
    });
    assert.equal(first.status, 'cancelled');
    assert.ok(cursor);
    await assert.rejects(firstHandle.stat(), /closed|file handle/u);

    const resumedHandle = await openFile(filePath, 'r');
    const resumedSource = await createNodeFileHandleSource(resumedHandle, identity);
    const remainder = [];
    const resumed = await readFromRange({
      fileName: 'resume.txt',
      source: resumedSource,
      chunkByteLength: 4,
      maxChunkTextUnits: 2,
      resumeFrom: JSON.parse(JSON.stringify(cursor)),
      onChunk: (chunk) => remainder.push(chunk)
    });

    assert.equal(resumed.status, 'complete');
    assert.equal(firstText.join('') + remainder.map((chunk) => chunk.text).join(''), text);
    assert.equal(remainder[0].sourceByteStart, cursor.nextByteOffset);
    assert.equal(remainder[0].textStartUtf16, cursor.nextTextStartUtf16);
    await assert.rejects(resumedHandle.stat(), /closed|file handle/u);
  } finally {
    try { await firstHandle?.close(); } catch { /* ya fue cerrado por el adaptador */ }
    await rm(directory, { recursive: true, force: true });
  }
});


test('acepta lecturas posicionales parciales sin saltar bytes', async () => {
  const bytes = utf8('partial reads 😀');
  const positions = [];
  let closeCount = 0;
  const handle = {
    async stat() { return { size: bytes.length, isFile: () => true }; },
    async read(buffer, bufferOffset, length, position) {
      positions.push(position);
      const part = bytes.slice(position, position + Math.min(length, 2));
      buffer.set(part, bufferOffset);
      return { bytesRead: part.length, buffer };
    },
    async close() { closeCount += 1; }
  };
  const source = await createNodeFileHandleSource(handle, streamIdentity(bytes));
  const emitted = [];
  const result = await readFromRange({
    fileName: 'partial.txt',
    source,
    chunkByteLength: 5,
    onChunk: (chunk) => emitted.push(chunk)
  });

  assert.equal(result.status, 'complete');
  assert.equal(emitted.map((chunk) => chunk.text).join(''), 'partial reads 😀');
  assert.deepEqual(positions, Array.from({ length: Math.ceil(bytes.length / 2) }, (_, index) => index * 2));
  assert.equal(closeCount, 1);
});


test('rechaza FileHandle no regular o cuyo tamaño no coincide y cierra por defecto', async () => {
  const bytes = utf8('descriptor integrity');
  let closeCount = 0;
  const handle = {
    async stat() { return { size: bytes.length + 1, isFile: () => true }; },
    async read() { throw new Error('read must not run'); },
    async close() { closeCount += 1; }
  };

  await assert.rejects(
    createNodeFileHandleSource(handle, streamIdentity(bytes)),
    /no coincide con byteLength/u
  );
  assert.equal(closeCount, 1);

  let directoryCloseCount = 0;
  const directoryHandle = {
    async stat() { return { size: 0, isFile: () => false }; },
    async read() { throw new Error('read must not run'); },
    async close() { directoryCloseCount += 1; }
  };
  await assert.rejects(
    createNodeFileHandleSource(directoryHandle, streamIdentity(new Uint8Array(0))),
    /archivo regular/u
  );
  assert.equal(directoryCloseCount, 1);
});


test('permite que el anfitrión conserve la propiedad explícita del FileHandle', async () => {
  const bytes = utf8('caller owns handle');
  let closeCount = 0;
  const handle = {
    async stat() { return { size: bytes.length, isFile: () => true }; },
    async read(buffer, bufferOffset, length, position) {
      const part = bytes.slice(position, position + length);
      buffer.set(part, bufferOffset);
      return { bytesRead: part.length, buffer };
    },
    async close() { closeCount += 1; }
  };
  const source = await createNodeFileHandleSource(handle, streamIdentity(bytes), {
    closeOnFinish: false
  });
  const result = await readFromRange({
    fileName: 'caller-owned.txt',
    source,
    onChunk: () => {}
  });

  assert.equal(result.status, 'complete');
  assert.equal(closeCount, 0);
  assert.equal((await handle.stat()).size, bytes.length);
  await handle.close();
  assert.equal(closeCount, 1);
});


test('FileHandle valida AbortSignal antes de emitir una lectura', async () => {
  const bytes = utf8('abort before native read');
  let reads = 0;
  let closeCount = 0;
  const handle = {
    async stat() { return { size: bytes.length, isFile: () => true }; },
    async read() { reads += 1; return { bytesRead: 0 }; },
    async close() { closeCount += 1; }
  };
  const source = await createNodeFileHandleSource(handle, streamIdentity(bytes));
  const controller = new AbortController();
  controller.abort();

  await assert.rejects(source.readRange(0, 5, controller.signal), /cancelada/u);
  assert.equal(reads, 0);
  await source.close();
  assert.equal(closeCount, 1);
});

test('verifica SHA-256 real antes de devolver la fuente posicional', async () => {
  const text = 'Integrity before read 😀 中文';
  const bytes = join([new Uint8Array([0xef, 0xbb, 0xbf]), utf8(text)]);
  const directory = await mkdtemp(joinPath(tmpdir(), 'motor-verified-hash-'));
  const filePath = joinPath(directory, 'verified.txt');
  await writeFile(filePath, bytes);
  const handle = await openFile(filePath, 'r');
  const identity = streamIdentity(bytes, { sha256: createHash('sha256').update(bytes).digest('hex') });

  try {
    const source = await createVerifiedNodeFileHandleSource(handle, identity, { verificationChunkByteLength: 7 });
    const emitted = [];
    const result = await readFromRange({
      fileName: 'verified.txt',
      source,
      chunkByteLength: 9,
      onChunk: (chunk) => emitted.push(chunk)
    });
    assert.equal(result.status, 'complete');
    assert.equal(emitted.map((chunk) => chunk.text).join(''), text);
    await assert.rejects(handle.stat(), /closed|file handle/u);
  } finally {
    try { await handle.close(); } catch { /* already closed */ }
    await rm(directory, { recursive: true, force: true });
  }
});


test('rechaza SHA-256 falso antes de emitir texto y cierra el FileHandle', async () => {
  const bytes = utf8('the real file content');
  const directory = await mkdtemp(joinPath(tmpdir(), 'motor-wrong-hash-'));
  const filePath = joinPath(directory, 'wrong.txt');
  await writeFile(filePath, bytes);
  const handle = await openFile(filePath, 'r');
  try {
    await assert.rejects(
      createVerifiedNodeFileHandleSource(handle, streamIdentity(bytes, { sha256: '0'.repeat(64) }), {
        verificationChunkByteLength: 3
      }),
      /SHA-256 real.*no coincide/u
    );
    await assert.rejects(handle.stat(), /closed|file handle/u);
  } finally {
    try { await handle.close(); } catch { /* already closed */ }
    await rm(directory, { recursive: true, force: true });
  }
});


test('verifica lecturas parciales repetidas sin saltar bytes durante SHA-256', async () => {
  const bytes = utf8('partial verification reads 😀');
  const positions = [];
  const verificationPositions = [];
  let verifying = true;
  let closeCount = 0;
  const handle = {
    async stat() {
      return { size: bytes.length, dev: 2, ino: 3, mode: 0o100600, mtimeMs: 10, ctimeMs: 10, isFile: () => true };
    },
    async read(buffer, bufferOffset, length, position) {
      if (verifying) verificationPositions.push(position);
      positions.push(position);
      const part = bytes.slice(position, position + Math.min(2, length));
      buffer.set(part, bufferOffset);
      return { bytesRead: part.length, buffer };
    },
    async close() { closeCount += 1; }
  };
  const identity = streamIdentity(bytes, { sha256: createHash('sha256').update(bytes).digest('hex') });
  const source = await createVerifiedNodeFileHandleSource(handle, identity, { verificationChunkByteLength: 5 });
  verifying = false;

  const expected = [];
  for (let offset = 0; offset < bytes.length; offset += 5) {
    const count = Math.min(5, bytes.length - offset);
    for (let filled = 0; filled < count; filled += 2) expected.push(offset + filled);
  }
  assert.deepEqual(verificationPositions, expected);

  const emitted = [];
  const result = await readFromRange({
    fileName: 'partial-verification.txt',
    source,
    chunkByteLength: 6,
    onChunk: (chunk) => emitted.push(chunk)
  });
  assert.equal(result.status, 'complete');
  assert.equal(emitted.map((chunk) => chunk.text).join(''), 'partial verification reads 😀');
  assert.equal(closeCount, 1);
});


test('rechaza EOF prematuro durante SHA-256 y cierra el descriptor', async () => {
  const bytes = utf8('expected bytes');
  let closeCount = 0;
  const handle = {
    async stat() {
      return { size: bytes.length, dev: 1, ino: 1, mode: 0o100600, mtimeMs: 1, ctimeMs: 1, isFile: () => true };
    },
    async read() { return { bytesRead: 0 }; },
    async close() { closeCount += 1; }
  };
  await assert.rejects(createVerifiedNodeFileHandleSource(handle, streamIdentity(bytes)), /terminó antes/u);
  assert.equal(closeCount, 1);
});


test('rechaza cambios de metadatos durante la verificación SHA-256', async () => {
  const bytes = utf8('file mutation');
  let statCalls = 0;
  let closeCount = 0;
  const handle = {
    async stat() {
      statCalls += 1;
      return {
        size: bytes.length, dev: 1, ino: 2, mode: 0o100600,
        mtimeMs: statCalls <= 1 ? 1 : 2, ctimeMs: 1, isFile: () => true
      };
    },
    async read(buffer, bufferOffset, length, position) {
      const part = bytes.slice(position, position + length);
      buffer.set(part, bufferOffset);
      return { bytesRead: part.length, buffer };
    },
    async close() { closeCount += 1; }
  };
  await assert.rejects(createVerifiedNodeFileHandleSource(handle, streamIdentity(bytes)), /cambió mientras/u);
  assert.equal(closeCount, 1);
});


test('detecta cambios de metadatos después de verificar y antes de exponer un rango', async () => {
  const bytes = utf8('change after hash');
  let statCalls = 0;
  let closeCount = 0;
  const handle = {
    async stat() {
      statCalls += 1;
      return {
        size: bytes.length, dev: 1, ino: 2, mode: 0o100600,
        mtimeMs: statCalls <= 4 ? 1 : 2, ctimeMs: 1, isFile: () => true
      };
    },
    async read(buffer, bufferOffset, length, position) {
      const part = bytes.slice(position, position + length);
      buffer.set(part, bufferOffset);
      return { bytesRead: part.length, buffer };
    },
    async close() { closeCount += 1; }
  };
  const identity = streamIdentity(bytes, { sha256: createHash('sha256').update(bytes).digest('hex') });
  const source = await createVerifiedNodeFileHandleSource(handle, identity);
  await assert.rejects(source.readRange(0, 5), /cambió después de verificar/u);
  await source.close();
  assert.equal(closeCount, 1);
});


test('cancela verificación previa al primer read y respeta propiedad del anfitrión', async () => {
  const bytes = utf8('cancelled verification');
  let readCount = 0;
  let closeCount = 0;
  const handle = {
    async stat() {
      return { size: bytes.length, dev: 1, ino: 3, mode: 0o100600, mtimeMs: 1, ctimeMs: 1, isFile: () => true };
    },
    async read() { readCount += 1; return { bytesRead: 0 }; },
    async close() { closeCount += 1; }
  };
  const controller = new AbortController();
  controller.abort();
  await assert.rejects(
    createVerifiedNodeFileHandleSource(handle, streamIdentity(bytes), {
      signal: controller.signal,
      closeOnFinish: false
    }),
    /cancelada/u
  );
  assert.equal(readCount, 0);
  assert.equal(closeCount, 0);
});

test('verifica el SHA-256 real de Blob antes de exponer una fuente por rangos', async () => {
  const text = 'Blob local verificado 😀 中文 مرحبا';
  const bytes = join([new Uint8Array([0xef, 0xbb, 0xbf]), utf8(text)]);
  const blob = new Blob([bytes]);
  const identity = streamIdentity(bytes, { sha256: createHash('sha256').update(bytes).digest('hex') });
  const source = await createVerifiedBlobSource(blob, identity, { verificationChunkByteLength: 3 });
  const emitted = [];
  const result = await readFromRange({
    fileName: 'verified-blob.txt',
    source,
    chunkByteLength: 8,
    onChunk: (chunk) => emitted.push(chunk)
  });
  assert.equal(result.status, 'complete');
  assert.equal(emitted.map((chunk) => chunk.text).join(''), text);
  assert.equal(result.document.bom, 'utf-8');
  assert.equal(result.document.byteLength, bytes.length);
});


test('rechaza Blob con SHA-256 declarado incorrecto antes de devolver la fuente', async () => {
  const bytes = utf8('Blob hash mismatch');
  const blob = new Blob([bytes]);
  await assert.rejects(
    createVerifiedBlobSource(blob, streamIdentity(bytes, { sha256: 'f'.repeat(64) })),
    /SHA-256 real del Blob no coincide/u
  );
});


test('admite Blob vacío solo cuando declara el SHA-256 vacío real', async () => {
  const blob = new Blob([]);
  const identity = streamIdentity(new Uint8Array(0), {
    sha256: 'e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855'
  });
  const source = await createVerifiedBlobSource(blob, identity);
  const result = await readFromRange({
    fileName: 'empty-verified.txt',
    source,
    onChunk: () => {}
  });
  assert.equal(result.status, 'complete');
  assert.equal(result.document.byteLength, 0);
  assert.equal(result.document.textLengthUtf16, 0);
});


test('rechaza Blob cuyo tamaño no coincide con identidad', async () => {
  const bytes = utf8('known length');
  await assert.rejects(
    createVerifiedBlobSource(new Blob([bytes]), streamIdentity(bytes, { byteLength: bytes.length + 1 })),
    /no coincide con byteLength/u
  );
});


test('cancela verificación Blob antes de crear la fuente y valida tamaño de bloque', async () => {
  const bytes = utf8('cancel Blob hash');
  const blob = new Blob([bytes]);
  const controller = new AbortController();
  controller.abort();
  await assert.rejects(
    createVerifiedBlobSource(blob, streamIdentity(bytes), { signal: controller.signal }),
    /cancelada/u
  );
  await assert.rejects(
    createVerifiedBlobSource(blob, streamIdentity(bytes), { verificationChunkByteLength: 1024 * 1024 + 1 }),
    /verificationChunkByteLength/u
  );
});


test('decodifica UTF-32LE con BOM dividido byte a byte y límites de fragmento exactos', async () => {
  const text = 'A😀B水';
  const bytes = join([new Uint8Array([0xff,0xfe,0x00,0x00]), utf32(text, true)]);
  const { result, emitted } = await capture(split(bytes, Array(bytes.length).fill(1)), { maxChunkTextUnits: 2 });
  assert.equal(result.status, 'complete');
  assert.equal(result.document.encoding, 'utf-32le');
  assert.equal(result.document.bom, 'utf-32le');
  assert.equal(result.document.byteLength, bytes.length);
  assert.equal(emitted.map((chunk) => chunk.text).join(''), text);
  assert.deepEqual(emitted.map((chunk) => [chunk.sourceByteStart, chunk.sourceByteEnd]), [[4,8],[8,12],[12,16],[16,20]]);
  assert.ok(emitted.every((chunk) => chunk.text.length <= 2));
});

test('decodifica UTF-32BE con BOM dividido y codificación de endianess correcta', async () => {
  const text = 'Hola𐐷中文';
  const bytes = join([new Uint8Array([0x00,0x00,0xfe,0xff]), utf32(text, false)]);
  const { result, emitted } = await capture(split(bytes, [1,1,1,1,2,3,1,4]));
  assert.equal(result.status, 'complete');
  assert.equal(result.document.encoding, 'utf-32be');
  assert.equal(result.document.bom, 'utf-32be');
  assert.equal(emitted.map((chunk) => chunk.text).join(''), text);
  assert.equal(emitted[0].sourceByteStart, 4);
});

test('UTF-32 sin BOM exige encoding explícito y rechaza scalars inválidos o truncados', async () => {
  const payload = utf32('Hello', true);
  const implicit = await capture([payload]);
  const explicit = await capture(split(payload, [2,1,1,3]), { encoding: 'utf-32le' });
  const surrogate = await capture([new Uint8Array([0x00,0xd8,0x00,0x00])], { encoding: 'utf-32le' });
  const truncated = await capture([new Uint8Array([0x41,0x00,0x00])], { encoding: 'utf-32le' });
  assert.equal(implicit.result.status, 'complete');
  assert.equal(implicit.result.document.encoding, 'utf-8');
  assert.notEqual(implicit.emitted.map((chunk) => chunk.text).join(''), 'Hello');
  assert.equal(explicit.result.status, 'complete');
  assert.equal(explicit.emitted.map((chunk) => chunk.text).join(''), 'Hello');
  assert.equal(surrogate.result.status, 'rejected');
  assert.equal(surrogate.result.error.code, 'text-decoding-failed');
  assert.equal(truncated.result.status, 'rejected');
  assert.equal(truncated.result.error.code, 'text-decoding-failed');
});

test('UTF-32 incluye endianess y offsets alineados en cursor de reanudación 1.1.0', async () => {
  const text = 'AB😀CD';
  const bytes = join([new Uint8Array([0xff,0xfe,0x00,0x00]), utf32(text, true)]);
  const identity = streamIdentity(bytes);
  const controller = new AbortController();
  let cursor;
  const first = await read({
    fileName: 'utf32-resume.txt', chunks: [bytes], sourceIdentity: identity,
    maxChunkTextUnits: 2, signal: controller.signal,
    onChunk: (chunk) => { cursor = chunk.resumeCursor; controller.abort(); }
  });
  assert.equal(first.status, 'cancelled');
  assert.equal(cursor.encoding, 'utf-32le');
  assert.equal(cursor.bom, 'utf-32le');
  assert.equal(cursor.bomLength, 4);
  assert.equal(cursor.nextByteOffset, 12);
  assert.equal(cursor.schemaVersion, '1.1.0');
  const rest = bytes.slice(cursor.nextByteOffset);
  const resumed = await read({
    fileName: 'utf32-resume.txt', chunks: split(rest, [1,2,1,4]),
    sourceIdentity: identity, resumeFrom: JSON.parse(JSON.stringify(cursor)),
    onChunk: () => {}
  });
  assert.equal(resumed.status, 'complete');
  assert.equal(resumed.document.encoding, 'utf-32le');
  assert.equal(resumed.document.textLengthUtf16, text.length);
});


test('rechaza cursor UTF-32 cuyo offset de reanudación cae dentro de un scalar', async () => {
  const bytes = join([new Uint8Array([0xff,0xfe,0x00,0x00]), utf32('AB😀CD', true)]);
  const identity = streamIdentity(bytes);
  const controller = new AbortController();
  let cursor;
  await read({
    fileName: 'utf32-resume.txt', chunks: [bytes], sourceIdentity: identity,
    maxChunkTextUnits: 2, signal: controller.signal,
    onChunk: (chunk) => { cursor = chunk.resumeCursor; controller.abort(); }
  });
  assert.ok(cursor);
  const tampered = { ...cursor, nextByteOffset: cursor.nextByteOffset + 1 };
  const result = await read({
    fileName: 'utf32-resume.txt', chunks: [bytes.slice(tampered.nextByteOffset)],
    sourceIdentity: identity, resumeFrom: tampered, onChunk: () => {}
  });
  assert.equal(result.status, 'rejected');
  assert.equal(result.error.code, 'invalid-stream-resume-cursor');
});
