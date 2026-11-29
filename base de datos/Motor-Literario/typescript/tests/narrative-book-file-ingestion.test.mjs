import test from "node:test";
import assert from "node:assert/strict";
import { ingestNarrativeBookFile, calculateNarrativeZipCrc32 } from "../dist/motor-literario.js";

function createStoredZip(entries) {
  const encoder = new TextEncoder();
  const locals = [];
  const centrals = [];
  let offset = 0;
  for (const entry of entries) {
    const name = encoder.encode(entry.name);
    const data = encoder.encode(entry.data);
    const crc = calculateNarrativeZipCrc32(data);
    const local = new Uint8Array(30 + name.length + data.length);
    const lv = new DataView(local.buffer);
    lv.setUint32(0, 0x04034b50, true);
    lv.setUint16(4, 20, true);
    lv.setUint16(6, 0x0800, true);
    lv.setUint32(14, crc, true);
    lv.setUint32(18, data.length, true);
    lv.setUint32(22, data.length, true);
    lv.setUint16(26, name.length, true);
    local.set(name, 30);
    local.set(data, 30 + name.length);
    locals.push(local);

    const central = new Uint8Array(46 + name.length);
    const cv = new DataView(central.buffer);
    cv.setUint32(0, 0x02014b50, true);
    cv.setUint16(4, 20, true);
    cv.setUint16(6, 20, true);
    cv.setUint16(8, 0x0800, true);
    cv.setUint32(16, crc, true);
    cv.setUint32(20, data.length, true);
    cv.setUint32(24, data.length, true);
    cv.setUint16(28, name.length, true);
    cv.setUint32(42, offset, true);
    central.set(name, 46);
    centrals.push(central);
    offset += local.length;
  }
  const centralLength = centrals.reduce((sum, item) => sum + item.length, 0);
  const end = new Uint8Array(22);
  const ev = new DataView(end.buffer);
  ev.setUint32(0, 0x06054b50, true);
  ev.setUint16(8, entries.length, true);
  ev.setUint16(10, entries.length, true);
  ev.setUint32(12, centralLength, true);
  ev.setUint32(16, offset, true);
  const parts = [...locals, ...centrals, end];
  const result = new Uint8Array(parts.reduce((sum, part) => sum + part.length, 0));
  let cursor = 0;
  for (const part of parts) { result.set(part, cursor); cursor += part.length; }
  return result;
}

function bytesFile(name, bytes, type) {
  return { name, type, size: bytes.length, arrayBuffer: async () => bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength) };
}

function makeEpub() {
  const opf = '<package xmlns="http://www.idpf.org/2007/opf" xmlns:dc="http://purl.org/dc/elements/1.1/">' +
    '<metadata><dc:title>Libro integrado</dc:title><dc:language>es</dc:language></metadata>' +
    '<manifest><item id="c1" href="one.xhtml" media-type="application/xhtml+xml"/></manifest>' +
    '<spine><itemref idref="c1"/></spine></package>';
  const chapter = '<html xmlns="http://www.w3.org/1999/xhtml"><body><h1>Capítulo I</h1>' +
    '<p>Personaje Ana llegó al puerto.</p></body></html>';
  return createStoredZip([
    { name: "mimetype", data: "application/epub+zip" },
    { name: "META-INF/container.xml", data: '<container><rootfiles><rootfile full-path="OPS/book.opf"/></rootfiles></container>' },
    { name: "OPS/book.opf", data: opf },
    { name: "OPS/one.xhtml", data: chapter }
  ]);
}

test("despacha TXT al ingestor común y conserva metadatos del archivo", async () => {
  const bytes = new TextEncoder().encode("Personaje Ana\n\nAna llegó al puerto.");
  const result = await ingestNarrativeBookFile({
    projectId: "p", documentId: "txt-doc", revision: 1,
    file: bytesFile("libro.txt", bytes, "text/plain")
  });
  assert.equal(result.sourceFormat, "text");
  assert.equal(result.fileName, "libro.txt");
  assert.equal(result.ingestion.projectId, "p");
  assert.equal(result.ingestion.language, "und");
  assert.equal(result.ingestion.sourceLength, result.textSource.text.length);
});

test("despacha EPUB, mantiene metadatos y pasa el texto a la ingesta común", async () => {
  const bytes = makeEpub();
  const result = await ingestNarrativeBookFile({
    projectId: "p", documentId: "epub-doc", revision: 2,
    file: bytesFile("libro.epub", bytes, "application/epub+zip")
  });
  assert.equal(result.sourceFormat, "epub");
  assert.equal(result.ingestion.title, "Libro integrado");
  assert.equal(result.ingestion.language, "es");
  assert.equal(result.ingestion.sourceLength, result.textSource.text.length);
  assert.equal(result.sourceReferences.length, 2);
  assert.ok(result.ingestion.paragraphs.some(item => item.text.includes("Ana llegó al puerto")));
});

test("rechaza proyectos/documentos/revisiones inválidos antes de leer el archivo", async () => {
  let called = false;
  await assert.rejects(() => ingestNarrativeBookFile({
    projectId: "", documentId: "d", revision: 1,
    file: { name: "book.txt", arrayBuffer: async () => { called = true; return new ArrayBuffer(0); } }
  }));
  assert.equal(called, false);
});
