import test from "node:test";
import assert from "node:assert/strict";
import { readNarrativePdfFile, ingestNarrativeBookFile } from "../dist/motor-literario.js";

const encoder = new TextEncoder();
const textBytes = value => encoder.encode(value);
const pdfUtf16Hex = value => "<FEFF" + [...value].map(character =>
  character.charCodeAt(0).toString(16).padStart(4, "0")
).join("") + ">";

function fileFromBytes(bytes, name = "libro.pdf") {
  return {
    name,
    type: "application/pdf",
    size: bytes.byteLength,
    arrayBuffer: async () => bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength)
  };
}

function joinBytes(parts) {
  const total = parts.reduce((sum, part) => sum + part.byteLength, 0);
  const result = new Uint8Array(total);
  let offset = 0;
  for (const part of parts) {
    result.set(part, offset);
    offset += part.byteLength;
  }
  return result;
}

function object(number, body) {
  return textBytes(number + " 0 obj\n" + body + "\nendobj\n");
}

function streamObject(number, dictionary, bytes) {
  return [
    textBytes(number + " 0 obj\n<< /Length " + bytes.byteLength + " " + dictionary + " >>\nstream\n"),
    bytes,
    textBytes("\nendstream\nendobj\n")
  ];
}

function buildPdf(contentBytes, options = {}) {
  const fontBody = options.fontBody ??
    "<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica /Encoding /WinAnsiEncoding >>";
  const pageBody = "<< /Type /Page /Parent 2 0 R /MediaBox [0 0 612 792] /CropBox [0 0 612 792] /Resources 4 0 R /Contents 6 0 R " + (options.pageExtras ?? "") + " >>";
  const parts = [textBytes("%PDF-1.7\n")];
  if (options.objectStream) {
    const catalog = "<< /Type /Catalog /Pages 2 0 R /Lang (es) >>";
    const pages = "<< /Type /Pages /Kids [3 0 R] /Count 1 >>";
    const header = "1 0 2 " + (catalog.length + 1) + " ";
    const objectStream = textBytes(header + catalog + " " + pages);
    parts.push(...streamObject(9, "/Type /ObjStm /N 2 /First " + header.length, objectStream));
  } else {
    parts.push(object(1, "<< /Type /Catalog /Pages 2 0 R /Lang (es) " + (options.globalFieldBody ? "/AcroForm 12 0 R " : "") + (options.namedDestinationTree ? "/Names << /Dests << /Names [(capitulo) [3 0 R /Fit]] >> >> " : options.namedDestination ? "/Dests << /capitulo [3 0 R /Fit] >> " : "") + (options.outline ? "/Outlines 14 0 R /PageMode /UseOutlines " : "") + ">>"));
    parts.push(object(2, "<< /Type /Pages /Kids [3 0 R] /Count 1 >>"));
  }
  parts.push(object(3, pageBody));
  parts.push(object(4, "<< /Font << /F1 5 0 R >> " + (options.formBytes ? "/XObject << /Fm1 7 0 R >> " : "") + ">>"));
  parts.push(object(5, fontBody));
  parts.push(...streamObject(6, "", contentBytes));
  if (options.secondContentBytes) parts.push(...streamObject(10, "", options.secondContentBytes));
  if (options.indirectContentArray) parts.push(object(11, "[6 0 R" + (options.secondContentBytes ? " 10 0 R" : "") + "]"));
  if (options.cmapBytes) parts.push(...streamObject(7, "/Filter /FlateDecode", options.cmapBytes));
  if (options.formBytes) parts.push(...streamObject(7, "/Type /XObject /Subtype /Form /BBox [0 0 612 792] /Matrix [1 0 0 1 10 5] /Resources << /Font << /F1 5 0 R >> >>", options.formBytes));
  parts.push(object(8, "<< /Title (Prueba PDF) >>"));
  if (options.globalFieldBody) {
    parts.push(object(11, options.globalFieldBody));
    parts.push(object(12, "<< /Fields [11 0 R] /NeedAppearances true >>"));
    if (options.globalFieldChildBody) parts.push(object(13, options.globalFieldChildBody));
  }
  if (options.outline) {
    parts.push(object(14, "<< /Type /Outlines /First 15 0 R /Last " + (options.outlineCycle ? "15" : "16") + " 0 R /Count " + (options.outlineCycle ? "1" : "2") + " >>"));
    parts.push(object(15, options.outlineCycle
      ? "<< /Title (Capitulo ciclico) /Parent 14 0 R /Dest [3 0 R /Fit] /Next 15 0 R >>"
      : "<< /Title (Capitulo uno) /Parent 14 0 R /Dest [3 0 R /Fit] /First 17 0 R /Last 17 0 R /Count 1 /Next 16 0 R >>"));
    if (!options.outlineCycle) {
      parts.push(object(16, "<< /Title (Capitulo dos) /Parent 14 0 R /Dest /capitulo /Prev 15 0 R >>"));
      parts.push(object(17, "<< /Title (Escena inicial) /Parent 15 0 R /Dest [3 0 R /Fit] >>"));
    }
  }
  if (options.annotationBody) parts.push(object(9, options.annotationBody));
  if (options.widgetBody) parts.push(object(10, options.widgetBody));
  const encryption = options.encrypted ? " /Encrypt 10 0 R" : "";
  const size = options.outline ? 18 : options.globalFieldChildBody ? 14 : options.globalFieldBody ? 13 : options.widgetBody ? 11 : options.annotationBody ? 10 : options.objectStream ? 10 : 9;
  parts.push(textBytes("trailer\n<< /Root 1 0 R /Info 8 0 R /Size " + size + encryption + " >>\n%%EOF\n"));
  return joinBytes(parts);
}

async function deflate(bytes) {
  const stream = new CompressionStream("deflate");
  const writer = stream.writable.getWriter();
  await writer.write(bytes);
  await writer.close();
  return new Uint8Array(await new Response(stream.readable).arrayBuffer());
}

test("extrae texto digital por página y conserva coordenadas de origen", async () => {
  const content = textBytes(
    "BT /F1 12 Tf 1 0 0 1 72 720 Tm (Hola mundo) Tj 0 -16 Td (Segunda linea) Tj ET"
  );
  const source = await readNarrativePdfFile(fileFromBytes(buildPdf(content)));
  assert.equal(source.title, "Prueba PDF");
  assert.equal(source.language, "es");
  assert.equal(source.pages.length, 1);
  assert.equal(source.pages[0].width, 612);
  assert.equal(source.pages[0].height, 792);
  assert.equal(source.text, "Hola mundo\nSegunda linea");
  assert.equal(source.partial, false);
  assert.equal(source.sourceReferences.length, 2);
  assert.equal(source.sourceReferences[0].x, 72);
  assert.equal(source.sourceReferences[0].y, 720);
  for (const reference of source.sourceReferences) {
    assert.equal(source.text.slice(reference.start, reference.end).length, reference.end - reference.start);
    assert.ok(reference.width > 0);
    assert.equal(reference.pageNumber, 1);
  }
});

test("decodifica fuentes Type0 mediante ToUnicode en un stream Flate comprimido", async () => {
  const cmap = textBytes(
    "/CIDInit /ProcSet findresource begin\n" +
    "12 dict begin\nbegincmap\n" +
    "1 begincodespacerange <0000> <FFFF> endcodespacerange\n" +
    "2 beginbfchar <0001> <0041> <0002> <00E9> endbfchar\n" +
    "endcmap\nCMapName currentdict /CMap defineresource pop\nend\nend"
  );
  const compressedCmap = await deflate(cmap);
  const content = textBytes("BT /F1 12 Tf 1 0 0 1 50 700 Tm <00010002> Tj ET");
  const bytes = buildPdf(content, {
    fontBody: "<< /Type /Font /Subtype /Type0 /BaseFont /TestCID /Encoding /Identity-H /ToUnicode 7 0 R >>",
    cmapBytes: compressedCmap
  });
  const source = await readNarrativePdfFile(fileFromBytes(bytes));
  assert.equal(source.text, "Aé");
  assert.equal(source.unmappedGlyphs, 0);
  assert.equal(source.partial, false);
});

test("rechaza PDF cifrado detectado en el trailer", async () => {
  const bytes = buildPdf(textBytes("BT ET"), { encrypted: true });
  await assert.rejects(
    () => readNarrativePdfFile(fileFromBytes(bytes)),
    /PDF cifrado/u
  );
});

test("identifica PDF sin capa de texto como caso que requiere OCR", async () => {
  const bytes = buildPdf(textBytes("q Q"));
  await assert.rejects(
    () => readNarrativePdfFile(fileFromBytes(bytes)),
    /requieren OCR/u
  );
});

test("rechaza extensiones y cabeceras que no sean PDF", async () => {
  await assert.rejects(
    () => readNarrativePdfFile(fileFromBytes(textBytes("texto"), "libro.txt"))
  );
  await assert.rejects(
    () => readNarrativePdfFile(fileFromBytes(textBytes("no es un PDF")))
  );
});


test("conecta el lector PDF digital al ingestor narrativo y ajusta offsets absolutos", async () => {
  const content = textBytes("BT /F1 12 Tf 1 0 0 1 72 720 Tm (Capitulo uno) Tj ET");
  const result = await ingestNarrativeBookFile({
    projectId: "pdf-project",
    documentId: "pdf-document",
    revision: 2,
    baseOffset: 350,
    file: fileFromBytes(buildPdf(content))
  });
  assert.equal(result.sourceFormat, "pdf");
  assert.equal(result.ingestion.title, "Prueba PDF");
  assert.equal(result.ingestion.language, "es");
  assert.equal(result.ingestion.sourceLength, result.textSource.text.length);
  assert.equal(result.sourceReferences[0].start, 350);
  assert.equal(result.sourceReferences[0].end, 350 + result.textSource.sourceReferences[0].end);
  assert.equal(result.textSource.pages[0].start, 0);
});


test("no marca como parcial una página con catálogo de anotaciones vacío", async () => {
  const content = textBytes("BT /F1 12 Tf 1 0 0 1 72 720 Tm (Texto completo) Tj ET");
  const source = await readNarrativePdfFile(fileFromBytes(buildPdf(content, { pageExtras: "/Annots []" })));
  assert.equal(source.text, "Texto completo");
  assert.equal(source.partial, false);
  assert.equal(source.warnings.some(warning => /anotaciones|campos/u.test(warning)), false);
});

test("declara lectura parcial cuando existen anotaciones reales en la página", async () => {
  const content = textBytes("BT /F1 12 Tf 1 0 0 1 72 720 Tm (Texto visible) Tj ET");
  const source = await readNarrativePdfFile(fileFromBytes(buildPdf(content, { pageExtras: "/Annots [9 0 R]" })));
  assert.equal(source.text, "Texto visible");
  assert.equal(source.partial, true);
  assert.ok(source.warnings.some(warning => /anotaciones o campos/u.test(warning)));
});


test("recupera catálogo y árbol de páginas desde un object stream comprimido", async () => {
  const content = textBytes("BT /F1 12 Tf 1 0 0 1 72 720 Tm (Objeto comprimido) Tj ET");
  const source = await readNarrativePdfFile(fileFromBytes(buildPdf(content, { objectStream: true })));
  assert.equal(source.pages.length, 1);
  assert.equal(source.text, "Objeto comprimido");
});


test("rechaza índices duplicados dentro de un object stream PDF", async () => {
  const content = textBytes("BT /F1 12 Tf 1 0 0 1 72 720 Tm (Texto) Tj ET");
  const bytes = buildPdf(content, { objectStream: true });
  const source = latin1ForTest(bytes).replace("1 0 2 ", "1 0 1 ");
  const malformed = textBytes(source);
  await assert.rejects(
    () => readNarrativePdfFile(fileFromBytes(malformed)),
    /índice interno del object stream PDF inválido o duplicado/iu
  );
});

function latin1ForTest(bytes) {
  let result = "";
  for (let offset = 0; offset < bytes.length; offset += 8192) {
    result += String.fromCharCode(...bytes.subarray(offset, Math.min(offset + 8192, bytes.length)));
  }
  return result;
}


test("extrae texto de formularios XObject y conserva referencia al objeto de origen", async () => {
  const pageContent = textBytes("BT /F1 12 Tf 1 0 0 1 72 720 Tm (Texto principal) Tj ET q 2 0 0 2 100 200 cm /Fm1 Do Q q 1 0 0 1 200 300 cm /Fm1 Do Q");
  const formContent = textBytes("BT /F1 12 Tf 1 0 0 1 72 700 Tm (Texto del formulario) Tj ET");
  const source = await readNarrativePdfFile(fileFromBytes(buildPdf(pageContent, { formBytes: formContent })));
  assert.match(source.text, /Texto principal/u);
  assert.match(source.text, /Texto del formulario/u);
  const formReferences = source.sourceReferences.filter(reference =>
    reference.contentObjectNumber === 7 &&
    source.text.slice(reference.start, reference.end).includes("Texto del formulario")
  );
  assert.equal(formReferences.length, 2);
  assert.ok(formReferences.every(reference => reference.sourceKind === "form-xobject"));
  assert.ok(formReferences.some(reference => reference.x === 264 && reference.y === 1610));
  assert.ok(formReferences.some(reference => reference.x === 282 && reference.y === 1005));
  assert.ok(source.warnings.some(warning => /formularios XObject/u.test(warning)));
});


test("recupera notas PDF y valores de campos de formulario como contenido auxiliar trazable", async () => {
  const content = textBytes("BT /F1 12 Tf 1 0 0 1 72 720 Tm (Texto impreso) Tj ET");
  const source = await readNarrativePdfFile(fileFromBytes(buildPdf(content, {
    pageExtras: "/Annots [9 0 R 10 0 R]",
    annotationBody: `<< /Type /Annot /Subtype /Text /Rect [80 600 100 620] /T (Editor) /Subj ${pdfUtf16Hex("Aclaración")} /Contents ${pdfUtf16Hex("Esta nota explica un término.")} >>`,
    widgetBody: "<< /Type /Annot /Subtype /Widget /FT /Tx /T (Nombre) /V (Ada Lovelace) /Rect [80 560 200 580] >>"
  })));
  assert.equal(source.text, "Texto impreso");
  assert.equal(source.auxiliaryContent.length, 1);
  assert.equal(source.auxiliaryContent[0].kind, "annotation");
  assert.match(source.auxiliaryContent[0].text, /Esta nota explica un término/u);
  assert.match(source.auxiliaryContent[0].text, /Nombre: Ada Lovelace/u);
  assert.ok(source.auxiliaryContent[0].sourceReferences.some(reference =>
    reference.contentObjectNumber === 9 && reference.sourceKind === "annotation"
  ));
  assert.ok(source.auxiliaryContent[0].sourceReferences.some(reference =>
    reference.contentObjectNumber === 10 && reference.sourceKind === "annotation"
  ));
  assert.ok(source.sourceReferences.every(reference => reference.sourceKind !== "annotation"));
  assert.equal(source.partial, true);
  assert.ok(source.warnings.some(warning => /contenido auxiliar de anotaciones\/campos/u.test(warning)));
});


test("resuelve Contents como referencia indirecta a un array de streams", async () => {
  const first = textBytes("BT /F1 12 Tf 1 0 0 1 40 700 Tm (Primera parte) Tj ET");
  const second = textBytes("BT /F1 12 Tf 1 0 0 1 40 690 Tm (Segunda parte) Tj ET");
  const bytes = buildPdf(first, {
    secondContentBytes: second,
    indirectContentArray: true,
    pageExtras: "/Contents 11 0 R"
  });
  const source = await readNarrativePdfFile(fileFromBytes(bytes));
  assert.equal(source.text, "Primera parte\nSegunda parte");
  assert.equal(source.sourceReferences.length, 2);
  assert.deepEqual(
    [...new Set(source.sourceReferences.map(item => item.contentObjectNumber))].sort((a,b) => a-b),
    [6, 10]
  );
});

test("omite datos binarios de imágenes inline y continúa extrayendo texto", async () => {
  const prefix = textBytes("BT /F1 12 Tf 1 0 0 1 40 700 Tm (Antes) Tj ET\nBI /W 1 /H 1 /BPC 8 /CS /G ID\n");
  const imageData = new Uint8Array([0, 0x42, 0x45, 0x49, 0, 0xff]);
  const suffixPrefix = textBytes("\nEI\nBT /F1 12 Tf 1 0 0 1 40 690 Tm (Despu");
  const suffix = joinBytes([suffixPrefix, new Uint8Array([0xe9]), textBytes("s) Tj ET")]);
  const bytes = buildPdf(joinBytes([prefix, imageData, suffix]));
  const source = await readNarrativePdfFile(fileFromBytes(bytes));
  assert.equal(source.text, "Antes\nDespués");
});


test("recupera campos AcroForm globales sin anotación Widget en una página", async () => {
  const content = textBytes("BT /F1 12 Tf 1 0 0 1 72 720 Tm (Texto del libro) Tj ET");
  const source = await readNarrativePdfFile(fileFromBytes(buildPdf(content, {
    globalFieldBody: "<< /FT /Btn /T (Preferencias) /TU (Opciones seleccionadas) /V /Aceptado >>"
  })));
  assert.match(source.text, /Texto del libro/u);
  assert.equal(source.auxiliaryContent.length, 1);
  assert.equal(source.auxiliaryContent[0].kind, "acroform");
  assert.match(source.auxiliaryContent[0].text, /Campo AcroForm Btn/u);
  assert.match(source.auxiliaryContent[0].text, /Preferencias: Aceptado/u);
  assert.ok(source.auxiliaryContent[0].sourceReferences.some(reference => reference.contentObjectNumber === 11));
  assert.equal(source.partial, true);
  assert.ok(source.warnings.some(warning => /campos AcroForm sin widget/u.test(warning)));
});


test("recorre jerarquía AcroForm y hereda valor y tipo", async () => {
  const content = textBytes("BT /F1 12 Tf 1 0 0 1 72 720 Tm (Texto narrativo) Tj ET");
  const source = await readNarrativePdfFile(fileFromBytes(buildPdf(content, {
    globalFieldBody: "<< /FT /Tx /T (Grupo) /V (Valor heredado) /Kids [13 0 R] >>",
    globalFieldChildBody: "<< /T (Subcampo) >>"
  })));
  assert.equal(source.auxiliaryContent.length, 1);
  assert.match(source.auxiliaryContent[0].text, /Grupo\.Subcampo: Valor heredado/u);
  assert.ok(source.auxiliaryContent[0].sourceReferences.some(reference => reference.contentObjectNumber === 13));
  assert.equal(source.partial, true);
});


test("corta ciclos en el árbol global AcroForm sin bloquear la lectura", async () => {
  const content = textBytes("BT /F1 12 Tf 1 0 0 1 72 720 Tm (Lectura preservada) Tj ET");
  const source = await readNarrativePdfFile(fileFromBytes(buildPdf(content, {
    globalFieldBody: "<< /FT /Tx /T (Ciclo) /Kids [11 0 R] >>"
  })));
  assert.match(source.text, /Lectura preservada/u);
  assert.equal(source.partial, false);
  assert.ok(source.warnings.some(warning => /referencia repetida o cíclica/u.test(warning)));
});


test("el importador común no fusiona notas PDF con el texto que ingresa al motor narrativo", async () => {
  const content = textBytes("BT /F1 12 Tf 1 0 0 1 72 720 Tm (Texto del manuscrito) Tj ET");
  const bytes = buildPdf(content, {
    pageExtras: "/Annots [9 0 R]",
    annotationBody: "<< /Type /Annot /Subtype /Text /Rect [80 600 100 620] /Contents (Comentario no impreso) >>"
  });
  const result = await ingestNarrativeBookFile({
    projectId: "pdf-aux-project",
    documentId: "pdf-aux-document",
    revision: 1,
    file: fileFromBytes(bytes)
  });
  assert.equal(result.ingestion.sourceLength, "Texto del manuscrito".length);
  assert.equal(result.ingestion.paragraphs.some(item => item.text.includes("Comentario no impreso")), false);
  assert.equal(result.auxiliaryContent.length, 1);
  assert.ok(result.auxiliaryContent[0].text.includes("Comentario no impreso"));
});


test("recupera destinos internos de enlaces PDF con página y rectángulo", async () => {
  const content = joinBytes([textBytes("BT /F1 12 Tf 1 0 0 1 72 720 Tm (Cap"), new Uint8Array([0xed]), textBytes("tulo uno) Tj ET")]);
  const source = await readNarrativePdfFile(fileFromBytes(buildPdf(content, {
    pageExtras: "/Annots [9 0 R]",
    annotationBody: "<< /Type /Annot /Subtype /Link /Rect [40 680 150 700] /Dest [3 0 R /XYZ 0 792 null] >>"
  })));
  assert.equal(source.navigationReferences.length, 1);
  assert.equal(source.navigationReferences[0].kind, "internal");
  assert.equal(source.navigationReferences[0].pageNumber, 1);
  assert.equal(source.navigationReferences[0].targetPageNumber, 1);
  assert.deepEqual(source.navigationReferences[0].rect, [40, 680, 150, 700]);
  assert.equal(source.navigationReferences[0].annotationObjectNumber, 9);
});

test("conserva URI de enlaces PDF como metadatos sin abrirlos", async () => {
  const content = textBytes("BT /F1 12 Tf 1 0 0 1 72 720 Tm (Referencia externa) Tj ET");
  const source = await readNarrativePdfFile(fileFromBytes(buildPdf(content, {
    pageExtras: "/Annots [9 0 R]",
    annotationBody: "<< /Type /Annot /Subtype /Link /Rect [40 680 180 700] /A << /S /URI /URI (https://example.org/recurso) >> >>"
  })));
  assert.equal(source.navigationReferences.length, 1);
  assert.equal(source.navigationReferences[0].kind, "external");
  assert.equal(source.navigationReferences[0].uri, "https://example.org/recurso");
  assert.equal(source.navigationReferences[0].targetPageNumber, undefined);
});


test("resuelve destinos PDF con nombre desde el árbol de nombres", async () => {
  const content = textBytes("BT /F1 12 Tf 1 0 0 1 72 720 Tm (Destino nombrado) Tj ET");
  const source = await readNarrativePdfFile(fileFromBytes(buildPdf(content, {
    namedDestinationTree: true,
    pageExtras: "/Annots [9 0 R]",
    annotationBody: "<< /Type /Annot /Subtype /Link /Rect [40 680 150 700] /Dest /capitulo >>"
  })));
  assert.equal(source.navigationReferences.length, 1);
  assert.equal(source.navigationReferences[0].kind, "internal");
  assert.equal(source.navigationReferences[0].destinationName, "capitulo");
  assert.equal(source.navigationReferences[0].targetPageNumber, 1);
});


test("marca parcial un enlace PDF cuyo destino no puede resolverse", async () => {
  const content = textBytes("BT /F1 12 Tf 1 0 0 1 72 720 Tm (Enlace sin destino) Tj ET");
  const source = await readNarrativePdfFile(fileFromBytes(buildPdf(content, {
    pageExtras: "/Annots [9 0 R]",
    annotationBody: "<< /Type /Annot /Subtype /Link /Rect [40 680 150 700] >>"
  })));
  assert.equal(source.navigationReferences[0].kind, "unresolved");
  assert.equal(source.partial, true);
  assert.ok(source.warnings.some(warning => /enlace PDF sin destino/u.test(warning)));
});


test("clasifica destino nombrado inexistente como no resuelto y conserva su nombre", async () => {
  const content = textBytes("BT /F1 12 Tf 1 0 0 1 72 720 Tm (Destino) Tj ET");
  const source = await readNarrativePdfFile(fileFromBytes(buildPdf(content, {
    pageExtras: "/Annots [9 0 R]",
    annotationBody: "<< /Type /Annot /Subtype /Link /Rect [40 680 150 700] /Dest /no_existe >>"
  })));
  assert.equal(source.navigationReferences[0].kind, "unresolved");
  assert.equal(source.navigationReferences[0].destinationName, "no_existe");
  assert.equal(source.navigationReferences[0].targetPageNumber, undefined);
});


test("el importador común propaga destinos PDF como metadatos sin abrir URI externas", async () => {
  const content = textBytes("BT /F1 12 Tf 1 0 0 1 72 720 Tm (Referencia externa) Tj ET");
  const bytes = buildPdf(content, {
    pageExtras: "/Annots [9 0 R]",
    annotationBody: "<< /Type /Annot /Subtype /Link /Rect [40 680 180 700] /A << /S /URI /URI (https://example.org/recurso) >> >>"
  });
  const result = await ingestNarrativeBookFile({
    projectId: "pdf-link-project",
    documentId: "pdf-link-document",
    revision: 1,
    file: fileFromBytes(bytes)
  });
  assert.equal(result.navigationReferences.length, 1);
  assert.equal(result.navigationReferences[0].kind, "external");
  assert.equal(result.navigationReferences[0].uri, "https://example.org/recurso");
  assert.equal(result.ingestion.sourceLength, "Referencia externa".length);
});


test("propaga navegación PDF por el importador común sin ejecutar destinos", async () => {
  const content = joinBytes([textBytes("BT /F1 12 Tf 1 0 0 1 72 720 Tm (Cap"), new Uint8Array([0xed]), textBytes("tulo uno) Tj ET")]);
  const bytes = buildPdf(content, {
    pageExtras: "/Annots [9 0 R]",
    annotationBody: "<< /Type /Annot /Subtype /Link /Rect [40 680 180 700] /A << /S /URI /URI (https://example.org/recurso) >> >>"
  });
  const result = await ingestNarrativeBookFile({
    projectId: "pdf-nav-project",
    documentId: "pdf-nav-document",
    revision: 1,
    file: fileFromBytes(bytes)
  });
  assert.equal(result.navigationReferences.length, 1);
  assert.equal(result.navigationReferences[0].kind, "external");
  assert.equal(result.navigationReferences[0].uri, "https://example.org/recurso");
  assert.equal(result.ingestion.sourceLength, "Capítulo uno".length);
  assert.equal(result.auxiliaryContent.length, 0);
});


test("extrae esquema de marcadores PDF con jerarquía, destinos y orden editorial", async () => {
  const content = textBytes("BT /F1 12 Tf 1 0 0 1 72 720 Tm (Texto del libro) Tj ET");
  const source = await readNarrativePdfFile(fileFromBytes(buildPdf(content, { outline: true, namedDestination: true })));
  assert.deepEqual(source.outline.map(entry => [entry.title, entry.level, entry.targetPageNumber]), [
    ["Capitulo uno", 0, 1],
    ["Escena inicial", 1, 1],
    ["Capitulo dos", 0, 1]
  ]);
  assert.equal(source.outline[1].parentObjectNumber, 15);
  assert.equal(source.partial, false);
});

test("detecta ciclos en el esquema PDF y conserva marcadores recuperables", async () => {
  const content = textBytes("BT /F1 12 Tf 1 0 0 1 72 720 Tm (Texto del libro) Tj ET");
  const source = await readNarrativePdfFile(fileFromBytes(buildPdf(content, { outline: true, outlineCycle: true })));
  assert.equal(source.outline.length, 1);
  assert.equal(source.outline[0].title, "Capitulo ciclico");
  assert.equal(source.partial, true);
  assert.ok(source.warnings.some(warning => /Esquema PDF/u.test(warning)));
});


test("la ingesta común expone el esquema editorial del PDF", async () => {
  const content = textBytes("BT /F1 12 Tf 1 0 0 1 72 720 Tm (Texto) Tj ET");
  const result = await ingestNarrativeBookFile({
    projectId: "pdf-outline-project",
    documentId: "pdf-outline-document",
    revision: 1,
    file: fileFromBytes(buildPdf(content, { outline: true, namedDestination: true }))
  });
  assert.equal(result.outline.length, 3);
  assert.equal(result.outline[0].title, "Capitulo uno");
  assert.equal(result.outline[1].parentObjectNumber, 15);
  assert.equal(result.outline[2].title, "Capitulo dos");
});
