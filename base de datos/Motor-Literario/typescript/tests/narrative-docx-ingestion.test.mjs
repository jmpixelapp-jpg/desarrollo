import test from "node:test";
import assert from "node:assert/strict";
import { readNarrativeDocxFile, ingestNarrativeBookFile, calculateNarrativeZipCrc32 } from "../dist/motor-literario.js";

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
  const centralSize = centrals.reduce((sum, item) => sum + item.length, 0);
  const end = new Uint8Array(22);
  const ev = new DataView(end.buffer);
  ev.setUint32(0, 0x06054b50, true);
  ev.setUint16(8, entries.length, true);
  ev.setUint16(10, entries.length, true);
  ev.setUint32(12, centralSize, true);
  ev.setUint32(16, offset, true);
  const parts = [...locals, ...centrals, end];
  const result = new Uint8Array(parts.reduce((sum, item) => sum + item.length, 0));
  let cursor = 0;
  for (const part of parts) { result.set(part, cursor); cursor += part.length; }
  return result;
}

function makeDocx(options = {}) {
  const document = [
    '<?xml version="1.0" encoding="UTF-8"?>',
    '<w:document xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main" xmlns:wp="http://schemas.openxmlformats.org/drawingml/2006/wordprocessingDrawing">',
    '<w:body>',
    '<w:p><w:pPr><w:pStyle w:val="Heading1"/></w:pPr><w:r><w:t>Capítulo Uno</w:t></w:r></w:p>',
    '<w:p><w:r><w:t>Una línea</w:t><w:tab/><w:t>y una segunda.</w:t></w:r></w:p>',
    '<w:p><w:pPr><w:pageBreakBefore/></w:pPr><w:r><w:t>Inicio de página</w:t><w:lastRenderedPageBreak/><w:t>continúa.</w:t></w:r></w:p>',
    '<w:tbl><w:tr><w:tc><w:p><w:r><w:t>Nombre</w:t></w:r></w:p></w:tc><w:tc><w:p><w:r><w:t>Ana</w:t></w:r></w:p></w:tc></w:tr>',
    '<w:tr><w:tc><w:p><w:r><w:t>Edad</w:t></w:r></w:p></w:tc><w:tc><w:p><w:r><w:br w:type="page"/><w:t>30</w:t></w:r></w:p></w:tc></w:tr></w:tbl>',
    '<w:p><w:r><w:del><w:r><w:delText>Texto eliminado</w:delText></w:r></w:del><w:t> Texto vigente.</w:t></w:r></w:p>',
    '<w:p><w:pPr><w:pStyle w:val="Heading2"/></w:pPr><w:r><w:t>Capítulo Dos</w:t></w:r></w:p>',
    '<w:p><w:r><w:drawing><wp:inline><wp:docPr id="1" name="Imagen" descr="Un mapa del puerto"/></wp:inline></w:drawing></w:r></w:p>',
    '</w:body></w:document>'
  ].join("");
  const styles = [
    '<?xml version="1.0"?>',
    '<w:styles xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main">',
    '<w:style w:type="paragraph" w:styleId="Heading1"><w:name w:val="heading 1"/><w:pPr><w:outlineLvl w:val="0"/></w:pPr></w:style>',
    '<w:style w:type="paragraph" w:styleId="Heading2"><w:name w:val="heading 2"/><w:pPr><w:outlineLvl w:val="1"/></w:pPr></w:style>',
    '</w:styles>'
  ].join("");
  const rels = options.rootedTarget
    ? '<Relationships><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="/word/document.xml"/></Relationships>'
    : '<Relationships><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="word/document.xml"/></Relationships>';
  const core = '<cp:coreProperties xmlns:cp="http://schemas.openxmlformats.org/package/2006/metadata/core-properties" xmlns:dc="http://purl.org/dc/elements/1.1/"><dc:title>La novela Word</dc:title><dc:language>es</dc:language></cp:coreProperties>';
  return createStoredZip([
    { name: "[Content_Types].xml", data: '<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="xml" ContentType="application/xml"/><Override PartName="/word/document.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.document.main+xml"/></Types>' },
    { name: "_rels/.rels", data: rels },
    { name: "word/document.xml", data: document },
    { name: "word/_rels/document.xml.rels", data: '<Relationships><Relationship Id="rStyles" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/styles" Target="styles/custom.xml"/></Relationships>' },
    { name: "word/styles/custom.xml", data: styles },
    { name: "docProps/core.xml", data: core },
    { name: "word/footnotes.xml", data: '<w:footnotes xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main"/>' },
    { name: "word/endnotes.xml", data: '<w:endnotes xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main"/>' },
    { name: "word/header1.xml", data: '<w:hdr xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main"/>' },
    { name: "word/footer1.xml", data: '<w:ftr xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main"/>' },
    { name: "word/comments.xml", data: '<w:comments xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main"/>' }
  ]);
}

function fileFromBytes(bytes) {
  return {
    name: "novela.docx",
    type: "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
    size: bytes.byteLength,
    arrayBuffer: async () => bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength)
  };
}

test("lee WordprocessingML, estilos de título, párrafos, tabuladores y tablas", async () => {
  const result = await readNarrativeDocxFile(fileFromBytes(makeDocx()));
  assert.equal(result.title, "La novela Word");
  assert.equal(result.language, "es");
  assert.ok(result.text.includes("Una línea\ty una segunda."));
  assert.ok(result.text.includes("Nombre"));
  assert.ok(result.text.includes("Ana"));
  assert.ok(result.text.includes("Texto vigente."));
  assert.ok(!result.text.includes("Texto eliminado"));
  assert.deepEqual(result.chapters.map(item => item.title), ["Capítulo Uno", "Capítulo Dos"]);
  const table = result.paragraphs.filter(item => item.container === "table-cell");
  assert.equal(table.length, 4);
  assert.deepEqual(table.map(item => [item.rowIndex, item.cellIndex]), [[0,0],[0,1],[1,0],[1,1]]);
});

test("conserva evidencias XML y vincula saltos de página a offsets reconstruidos", async () => {
  const result = await readNarrativeDocxFile(fileFromBytes(makeDocx()));
  for (const ref of result.sourceReferences) {
    assert.equal(result.text.slice(ref.start, ref.end).length, ref.end - ref.start);
    assert.ok(ref.markupEnd > ref.markupStart);
    assert.equal(ref.archivePath, "word/document.xml");
  }
  assert.deepEqual(result.pageBreaks.map(item => item.kind), [
    "page-break-before", "rendered-page-break", "explicit-page-break"
  ]);
  assert.ok(result.pageBreaks.every(item => item.textOffset >= 0 && item.textOffset <= result.text.length));
});

test("declara partes auxiliares no incorporadas al texto lineal y extrae descripción accesible", async () => {
  const result = await readNarrativeDocxFile(fileFromBytes(makeDocx()));
  assert.equal(result.omittedFootnotes, true);
  assert.equal(result.omittedEndnotes, true);
  assert.equal(result.omittedHeaders, true);
  assert.equal(result.omittedFooters, true);
  assert.equal(result.omittedComments, true);
  assert.ok(result.text.includes("Descripción de imagen: Un mapa del puerto"));
});

test("admite relaciones DOCX internas con destino absoluto desde la raíz OPC", async () => {
  const result = await readNarrativeDocxFile(fileFromBytes(makeDocx({ rootedTarget: true })));
  assert.ok(result.text.includes("Capítulo Uno"));
});

test("rechaza un ZIP sin estructura mínima de DOCX", async () => {
  const bytes = createStoredZip([{ name: "sample.txt", data: "not docx" }]);
  await assert.rejects(() => readNarrativeDocxFile(fileFromBytes(bytes)));
});


test("conecta la lectura DOCX al ingestor narrativo compartido", async () => {
  const bytes = makeDocx();
  const result = await ingestNarrativeBookFile({
    projectId: "docx-project",
    documentId: "docx-document",
    revision: 4,
    baseOffset: 700,
    file: fileFromBytes(bytes)
  });
  assert.equal(result.sourceFormat, "docx");
  assert.equal(result.ingestion.title, "La novela Word");
  assert.equal(result.ingestion.language, "es");
  assert.equal(result.ingestion.sourceLength, result.textSource.text.length);
  assert.ok(result.ingestion.paragraphs.some(item => item.text.includes("Una línea")));
  assert.equal(result.sourceReferences.length, result.textSource.paragraphs.length);
  assert.equal(result.sourceReferences[0].start, 700 + result.textSource.paragraphs[0].start);
  assert.equal(result.pageBreaks[0].textOffset, 700 + result.textSource.pageBreaks[0].textOffset);
});
