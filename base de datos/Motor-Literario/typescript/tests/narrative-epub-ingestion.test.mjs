import test from "node:test";
import assert from "node:assert/strict";
import {
  readNarrativeEpubFile,
  NarrativeZipContainer,
  calculateNarrativeZipCrc32
} from "../dist/motor-literario.js";

function createStoredZip(entries, centralOrder = entries.map((_, index) => index)) {
  const encoder = new TextEncoder();
  const localParts = [];
  const centralParts = [];
  let localOffset = 0;
  for (const entry of entries) {
    const name = encoder.encode(entry.name);
    const data = typeof entry.data === "string" ? encoder.encode(entry.data) : entry.data;
    const crc = calculateNarrativeZipCrc32(data);
    const local = new Uint8Array(30 + name.length + data.length);
    const lv = new DataView(local.buffer);
    lv.setUint32(0, 0x04034b50, true);
    lv.setUint16(4, 20, true);
    lv.setUint16(6, 0x0800, true);
    lv.setUint16(8, 0, true);
    lv.setUint32(14, crc, true);
    lv.setUint32(18, data.length, true);
    lv.setUint32(22, data.length, true);
    lv.setUint16(26, name.length, true);
    local.set(name, 30);
    local.set(data, 30 + name.length);
    localParts.push(local);

    const central = new Uint8Array(46 + name.length);
    const cv = new DataView(central.buffer);
    cv.setUint32(0, 0x02014b50, true);
    cv.setUint16(4, 20, true);
    cv.setUint16(6, 20, true);
    cv.setUint16(8, 0x0800, true);
    cv.setUint16(10, 0, true);
    cv.setUint32(16, crc, true);
    cv.setUint32(20, data.length, true);
    cv.setUint32(24, data.length, true);
    cv.setUint16(28, name.length, true);
    cv.setUint32(42, localOffset, true);
    central.set(name, 46);
    centralParts.push(central);
    localOffset += local.length;
  }
  const orderedCentral = centralOrder.map(index => centralParts[index]);
  const centralSize = orderedCentral.reduce((sum, item) => sum + item.length, 0);
  const end = new Uint8Array(22);
  const ev = new DataView(end.buffer);
  ev.setUint32(0, 0x06054b50, true);
  ev.setUint16(8, entries.length, true);
  ev.setUint16(10, entries.length, true);
  ev.setUint32(12, centralSize, true);
  ev.setUint32(16, localOffset, true);
  const all = [...localParts, ...orderedCentral, end];
  const result = new Uint8Array(all.reduce((sum, item) => sum + item.length, 0));
  let offset = 0;
  for (const part of all) { result.set(part, offset); offset += part.length; }
  return result;
}


async function createDeflatedZip(name, text) {
  const plain = new TextEncoder().encode(text);
  const stream = new CompressionStream("deflate-raw");
  const writer = stream.writable.getWriter();
  await writer.write(plain);
  await writer.close();
  const compressed = new Uint8Array(await new Response(stream.readable).arrayBuffer());
  const filename = new TextEncoder().encode(name);
  const crc = calculateNarrativeZipCrc32(plain);
  const local = new Uint8Array(30 + filename.length + compressed.length);
  const lv = new DataView(local.buffer);
  lv.setUint32(0, 0x04034b50, true);
  lv.setUint16(4, 20, true);
  lv.setUint16(6, 0x0800, true);
  lv.setUint16(8, 8, true);
  lv.setUint32(14, crc, true);
  lv.setUint32(18, compressed.length, true);
  lv.setUint32(22, plain.length, true);
  lv.setUint16(26, filename.length, true);
  local.set(filename, 30);
  local.set(compressed, 30 + filename.length);

  const central = new Uint8Array(46 + filename.length);
  const cv = new DataView(central.buffer);
  cv.setUint32(0, 0x02014b50, true);
  cv.setUint16(4, 20, true);
  cv.setUint16(6, 20, true);
  cv.setUint16(8, 0x0800, true);
  cv.setUint16(10, 8, true);
  cv.setUint32(16, crc, true);
  cv.setUint32(20, compressed.length, true);
  cv.setUint32(24, plain.length, true);
  cv.setUint16(28, filename.length, true);
  central.set(filename, 46);

  const end = new Uint8Array(22);
  const ev = new DataView(end.buffer);
  ev.setUint32(0, 0x06054b50, true);
  ev.setUint16(8, 1, true);
  ev.setUint16(10, 1, true);
  ev.setUint32(12, central.length, true);
  ev.setUint32(16, local.length, true);
  const parts = [local, central, end];
  const result = new Uint8Array(parts.reduce((sum, part) => sum + part.length, 0));
  let offset = 0;
  for (const part of parts) { result.set(part, offset); offset += part.length; }
  return result;
}

function epubBytes(options = {}) {
  const href = options.unsafeHref ? "../../outside.xhtml" : "Text/first.xhtml";
  const opf = '<?xml version="1.0" encoding="UTF-8"?>' +
    '<package xmlns="http://www.idpf.org/2007/opf" xmlns:dc="http://purl.org/dc/elements/1.1/" version="3.0">' +
    '<metadata><dc:title>La prueba del río</dc:title><dc:language>es</dc:language><dc:identifier>urn:test:river</dc:identifier></metadata>' +
    '<manifest><item id="second" href="Text/second.xhtml" media-type="application/xhtml+xml"/>' +
    '<item id="nav" href="nav.xhtml" media-type="application/xhtml+xml" properties="nav"/>' +
    '<item id="first" href="' + href + '" media-type="application/xhtml+xml"/></manifest>' +
    '<spine><itemref idref="first"/><itemref idref="nav" linear="no"/><itemref idref="second"/></spine></package>';
  const first = '<html xmlns="http://www.w3.org/1999/xhtml" xmlns:epub="http://www.idpf.org/2007/ops">' +
    '<head><title>No incluir</title><style>.x{}</style></head><body>' +
    '<h1 id="chapter-one">Capítulo Uno</h1><p id="p-one">Ana llegó al <em>castillo</em> &amp; luego salió.</p>' +
    '<div epub:type="pagebreak" id="page-seven" title="7"/>' +
    '<p>La noche cayó.<img alt="Una luna llena"/></p><p id="poem">Línea uno<br/>Línea dos</p><script>código que no debe aparecer</script></body></html>';
  const second = '<html xmlns="http://www.w3.org/1999/xhtml"><body><h1>Capítulo Dos</h1>' +
    '<p>El río siguió su curso.</p></body></html>';
  const nav = '<html xmlns="http://www.w3.org/1999/xhtml"><body><p>Índice excluido</p></body></html>';
  return createStoredZip([
    { name: "mimetype", data: "application/epub+zip" },
    { name: "META-INF/container.xml", data: '<?xml version="1.0"?><container><rootfiles><rootfile full-path="wrong.opf" media-type="application/not-supported"/><rootfile full-path="OPS/package.opf" media-type="application/oebps-package+xml"/></rootfiles></container>' },
    { name: "OPS/package.opf", data: opf },
    { name: "OPS/Text/first.xhtml", data: first },
    { name: "OPS/Text/second.xhtml", data: second },
    { name: "OPS/nav.xhtml", data: nav }
  ], [5, 4, 3, 2, 1, 0]);
}

function fileFromBytes(bytes, name = "novela.epub") {
  return {
    name, type: "application/epub+zip", size: bytes.byteLength,
    arrayBuffer: async () => bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength)
  };
}

test("lee EPUB por manifest/spine y conserva orden, capítulos y referencias XHTML", async () => {
  const source = await readNarrativeEpubFile(fileFromBytes(epubBytes()));
  assert.equal(source.title, "La prueba del río");
  assert.equal(source.language, "es");
  assert.equal(source.identifier, "urn:test:river");
  assert.equal(source.omittedNonlinearSpineItems, 1);
  assert.deepEqual(source.chapters.map(chapter => chapter.title), ["Capítulo Uno", "Capítulo Dos"]);
  assert.ok(source.text.indexOf("Capítulo Uno") < source.text.indexOf("Capítulo Dos"));
  assert.ok(source.text.includes("castillo & luego salió."));
  assert.ok(source.text.includes("Una luna llena"));
  assert.ok(source.text.includes("Línea uno\nLínea dos"));
  assert.ok(!source.text.includes("Índice excluido"));
  assert.ok(!source.text.includes("código que no debe aparecer"));
  assert.equal(source.sourceReferences.length, 6);
  for (const reference of source.sourceReferences) {
    assert.equal(source.text.slice(reference.start, reference.end).length, reference.end - reference.start);
    assert.ok(reference.markupEnd > reference.markupStart);
  }
  assert.deepEqual(source.pageBreaks.map(item => item.pageLabel), ["7"]);
  assert.equal(source.text.slice(source.pageBreaks[0].textOffset).startsWith("La noche cayó."), true);
});

test("ZIP expone entradas en orden físico y comprueba CRC al leer", async () => {
  const archive = NarrativeZipContainer.open(epubBytes());
  assert.equal(archive.list()[0].path, "mimetype");
  assert.equal(archive.list()[1].path, "META-INF/container.xml");
  assert.equal(await archive.readText("mimetype"), "application/epub+zip");
});

test("rechaza referencias EPUB que intentan escapar de la raíz", async () => {
  await assert.rejects(
    () => readNarrativeEpubFile(fileFromBytes(epubBytes({ unsafeHref: true }))),
    /ruta relativa insegura|directorio raíz/u
  );
});

test("rechaza archivos que no son contenedores EPUB válidos", async () => {
  const bytes = new TextEncoder().encode("no es un zip");
  await assert.rejects(() => readNarrativeEpubFile(fileFromBytes(bytes)));
  await assert.rejects(() => readNarrativeEpubFile(fileFromBytes(epubBytes(), "novela.txt")));
});


test("rechaza nombres de entrada ZIP con rutas ascendentes", () => {
  const malicious = createStoredZip([{ name: "../escape.txt", data: "no" }]);
  assert.throws(() => NarrativeZipContainer.open(malicious), /ruta relativa insegura/u);
});


test("rechaza una entrada ZIP cuyo contenido no coincide con su CRC-32", async () => {
  const bytes = epubBytes();
  const needle = new TextEncoder().encode("application/epub+zip");
  let found = -1;
  for (let index = 0; index <= bytes.length - needle.length; index += 1) {
    let match = true;
    for (let offset = 0; offset < needle.length; offset += 1) {
      if (bytes[index + offset] !== needle[offset]) { match = false; break; }
    }
    if (match) { found = index; break; }
  }
  assert.ok(found >= 0);
  bytes[found + needle.length - 1] ^= 1;
  const archive = NarrativeZipContainer.open(bytes);
  await assert.rejects(() => archive.read("mimetype"), /CRC-32/u);
});


test("descomprime DEFLATE sin cabecera zlib y verifica tamaño y CRC", async () => {
  const bytes = await createDeflatedZip("chapter.txt", "Un texto comprimido con DEFLATE sin procesar.");
  const archive = NarrativeZipContainer.open(bytes);
  assert.equal(archive.list()[0].compressionMethod, 8);
  assert.equal(await archive.readText("chapter.txt"), "Un texto comprimido con DEFLATE sin procesar.");
});
