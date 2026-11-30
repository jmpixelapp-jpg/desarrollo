import test from 'node:test';
import assert from 'node:assert/strict';
import { readTextDocumentStream as read } from '../dist/text-document-stream-reader.js';

const utf8 = (value) => new TextEncoder().encode(value);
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
