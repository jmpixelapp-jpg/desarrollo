import test from "node:test";
import assert from "node:assert/strict";
import {
  preflightDocumentFormat,
  FORMAT_PREFLIGHT_SCHEMA_VERSION,
  MAX_FORMAT_PREFLIGHT_SOURCE_BYTES,
  DEFAULT_FORMAT_PREFLIGHT_SOURCE_BYTES,
  MAX_CONTAINER_SOURCE_BYTES,
  PDF_HEADER_SEARCH_BYTES
} from "../dist/index.js";

const bytes = (...values) => new Uint8Array(values);
const textBytes = (value) => new TextEncoder().encode(value);
const pdf = () => textBytes("%PDF-1.7\n");
const zip = () => bytes(0x50, 0x4b, 0x03, 0x04, 0x14, 0, 0, 0);
const png = () => bytes(0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0, 0, 0, 0);
const jpeg = () => bytes(0xff, 0xd8, 0xff, 0xe0, 0, 0x10);
const tiffLE = () => bytes(0x49, 0x49, 0x2a, 0x00);
const tiffBE = () => bytes(0x4d, 0x4d, 0x00, 0x2a);
const rtf = () => textBytes("{\\rtf1\\ansi Hello}");
const get = (result) => {
  assert.ok(result.report);
  return result.report;
};

test("publica versión y límites explícitos de preflight", () => {
  assert.equal(FORMAT_PREFLIGHT_SCHEMA_VERSION, "1.0.0");
  assert.equal(DEFAULT_FORMAT_PREFLIGHT_SOURCE_BYTES, 64 * 1024 * 1024);
  assert.equal(MAX_FORMAT_PREFLIGHT_SOURCE_BYTES, 64 * 1024 * 1024);
  assert.equal(MAX_CONTAINER_SOURCE_BYTES, 20_000_000);
  assert.equal(PDF_HEADER_SEARCH_BYTES, 1024);
});

test("reconoce PDF con firma y conserva PDF digital/escaneado como candidatos separados", () => {
  const result = preflightDocumentFormat({ fileName: "book.pdf", bytes: pdf(), claimedMimeType: "application/pdf" });
  assert.equal(result.status, "ready-for-reader");
  assert.deepEqual(get(result).evidence.formatCandidates, ["pdf-digital", "pdf-scanned"]);
  assert.equal(get(result).evidence.signature, "pdf");
  assert.equal(get(result).evidence.extensionCheck, "matched");
  assert.equal(get(result).evidence.mimeCheck, "matched");
});

test("reconoce cabecera PDF hasta 1024 bytes sin decodificar el resto", () => {
  const prefix = new Uint8Array(1024 + 12);
  prefix.set(textBytes("%PDF-1.7"), 1016);
  const result = preflightDocumentFormat({ fileName: "late-header.pdf", bytes: prefix });
  assert.equal(result.status, "ready-for-reader");
  assert.equal(get(result).evidence.signatureOffset, 1016);
});

test("no busca cabeceras PDF más allá de los primeros 1024 bytes", () => {
  const prefix = new Uint8Array(1032);
  prefix.set(textBytes("%PDF-1.7"), 1024);
  const result = preflightDocumentFormat({ fileName: "late-header.pdf", bytes: prefix });
  assert.equal(result.status, "extension-only");
  assert.equal(get(result).evidence.signature, "unknown");
});

test("reconoce ZIP como contenedor genérico, no como EPUB/DOCX probado", () => {
  const epub = preflightDocumentFormat({
    fileName: "book.epub", bytes: zip(), claimedMimeType: "application/epub+zip"
  });
  assert.equal(epub.status, "requires-container-validation");
  assert.deepEqual(get(epub).evidence.formatCandidates, ["epub"]);
  assert.equal(get(epub).evidence.signature, "zip-container");
  assert.equal(get(epub).evidence.signatureState, "generic-container");
  assert.equal(get(epub).security.archiveDecompression, "not-performed");
  assert.equal(get(epub).security.archiveEntryPaths, "not-inspected");
});

test("reconoce DOCX como ZIP y exige validación OPC/OOXML del lector propietario", () => {
  const result = preflightDocumentFormat({
    fileName: "draft.docx",
    bytes: zip(),
    claimedMimeType: "application/vnd.openxmlformats-officedocument.wordprocessingml.document"
  });
  assert.equal(result.status, "requires-container-validation");
  assert.deepEqual(get(result).evidence.formatCandidates, ["docx"]);
  assert.ok(get(result).warnings.some((warning) => warning.includes("contenedor genérico")));
});

test("no confunde ZIP genérico con EPUB, DOCX u ODT cuando no hay extensión", () => {
  const result = preflightDocumentFormat({ fileName: "archive.zip", bytes: zip(), claimedMimeType: "application/zip" });
  assert.equal(result.status, "requires-container-validation");
  assert.deepEqual(get(result).evidence.formatCandidates, []);
});

test("ODT sigue reconocido como no implementado incluso si el contenedor es ZIP", () => {
  const result = preflightDocumentFormat({
    fileName: "document.odt",
    bytes: zip(),
    claimedMimeType: "application/vnd.oasis.opendocument.text"
  });
  assert.equal(result.status, "recognized-but-not-implemented");
  assert.deepEqual(get(result).evidence.formatCandidates, ["odt"]);
});

test("un MIME ZIP genérico no se trata como firma EPUB ni como prueba de seguridad", () => {
  const result = preflightDocumentFormat({
    fileName: "book.epub", bytes: zip(), claimedMimeType: "application/zip"
  });
  assert.equal(result.status, "requires-container-validation");
  assert.equal(get(result).evidence.mimeCheck, "generic");
  assert.equal(get(result).security.encryption, "not-inspected");
  assert.equal(get(result).security.archiveExpansion, "not-inspected");
});

test("reconoce PNG pero no lo presenta como importador raster implementado", () => {
  const result = preflightDocumentFormat({ fileName: "cover.png", bytes: png(), claimedMimeType: "image/png" });
  assert.equal(result.status, "recognized-but-not-implemented");
  assert.deepEqual(get(result).evidence.formatCandidates, ["raster-image"]);
  assert.equal(get(result).evidence.signature, "png");
});

test("reconoce JPEG en JPG y JPEG sin certificar decodificación de píxeles", () => {
  for (const name of ["cover.jpg", "cover.jpeg"]) {
    const result = preflightDocumentFormat({ fileName: name, bytes: jpeg(), claimedMimeType: "image/jpeg" });
    assert.equal(result.status, "recognized-but-not-implemented");
    assert.equal(get(result).evidence.signature, "jpeg");
  }
});

test("reconoce ambas variantes de byte order de TIFF", () => {
  for (const [name, buffer] of [["page.tif", tiffLE()], ["page.tiff", tiffBE()]]) {
    const result = preflightDocumentFormat({ fileName: name, bytes: buffer, claimedMimeType: "image/tiff" });
    assert.equal(result.status, "recognized-but-not-implemented");
    assert.equal(get(result).evidence.signature, "tiff");
  }
});

test("reconoce encabezado RTF pero no declara un parser RTF implementado", () => {
  const result = preflightDocumentFormat({ fileName: "memo.rtf", bytes: rtf(), claimedMimeType: "application/rtf" });
  assert.equal(result.status, "recognized-but-not-implemented");
  assert.equal(get(result).evidence.signature, "rtf");
});

test("HTML se trata como pista textual débil y no como firma autenticadora", () => {
  const result = preflightDocumentFormat({
    fileName: "page.html", bytes: textBytes("  <!doctype html><html></html>"), claimedMimeType: "text/html"
  });
  assert.equal(result.status, "recognized-but-not-implemented");
  assert.equal(get(result).evidence.signature, "html-hint");
  assert.equal(get(result).evidence.signatureState, "weak-text-hint");
});

test("TXT sin firma binaria permanece extension-only y delega decodificación estricta", () => {
  const result = preflightDocumentFormat({
    fileName: "chapter.txt", bytes: textBytes("Text with accents: niño"), claimedMimeType: "text/plain"
  });
  assert.equal(result.status, "extension-only");
  assert.deepEqual(get(result).evidence.formatCandidates, ["txt"]);
  assert.equal(get(result).evidence.signature, "unknown");
});

test("Markdown acepta MIME text/plain como declaración no concluyente", () => {
  const result = preflightDocumentFormat({
    fileName: "chapter.md", bytes: textBytes("# Chapter"), claimedMimeType: "text/plain"
  });
  assert.equal(result.status, "extension-only");
  assert.deepEqual(get(result).evidence.formatCandidates, ["markdown"]);
  assert.equal(get(result).evidence.mimeCheck, "matched");
});

test("los BOM distinguen solo codificación y respetan UTF-32 antes de UTF-16", () => {
  const cases = [
    [bytes(0xff, 0xfe, 0, 0), "utf-32le"],
    [bytes(0, 0, 0xfe, 0xff), "utf-32be"],
    [bytes(0xef, 0xbb, 0xbf), "utf-8"],
    [bytes(0xff, 0xfe), "utf-16le"],
    [bytes(0xfe, 0xff), "utf-16be"]
  ];
  for (const [buffer, encoding] of cases) {
    const result = preflightDocumentFormat({ fileName: "text.txt", bytes: buffer });
    assert.equal(result.status, "extension-only");
    assert.equal(get(result).evidence.signature, "text-bom");
    assert.equal(get(result).evidence.encodingHint, encoding);
  }
});

test("el BOM no se interpreta como firma de EPUB o PDF", () => {
  const result = preflightDocumentFormat({
    fileName: "file.epub", bytes: bytes(0xff, 0xfe, 0, 0), claimedMimeType: "application/epub+zip"
  });
  assert.equal(result.status, "rejected");
  assert.equal(result.error.code, "format-metadata-conflict");
});

test("rechaza PDF con extensión TXT", () => {
  const result = preflightDocumentFormat({ fileName: "chapter.txt", bytes: pdf() });
  assert.equal(result.status, "rejected");
  assert.equal(result.error.code, "signature-extension-conflict");
});

test("rechaza PNG con extensión PDF", () => {
  const result = preflightDocumentFormat({ fileName: "book.pdf", bytes: png() });
  assert.equal(result.status, "rejected");
  assert.equal(result.error.code, "signature-extension-conflict");
});

test("rechaza JPG con firma PNG aunque la clase genérica sea raster", () => {
  const result = preflightDocumentFormat({ fileName: "cover.jpg", bytes: png(), claimedMimeType: "image/jpeg" });
  assert.equal(result.status, "rejected");
  assert.equal(result.error.code, "format-metadata-conflict");
});

test("rechaza MIME PDF sobre bytes JPEG", () => {
  const result = preflightDocumentFormat({ fileName: "photo.jpg", bytes: jpeg(), claimedMimeType: "application/pdf" });
  assert.equal(result.status, "rejected");
  assert.equal(result.error.code, "format-metadata-conflict");
});

test("rechaza extensión EPUB junto con MIME DOCX", () => {
  const result = preflightDocumentFormat({
    fileName: "book.epub", bytes: zip(),
    claimedMimeType: "application/vnd.openxmlformats-officedocument.wordprocessingml.document"
  });
  assert.equal(result.status, "rejected");
  assert.equal(result.error.code, "format-metadata-conflict");
});

test("rechaza firma PDF truncada en un archivo PDF", () => {
  const result = preflightDocumentFormat({ fileName: "broken.pdf", bytes: textBytes("%PDF") });
  assert.equal(result.status, "rejected");
  assert.equal(result.error.code, "truncated-format-signature");
  assert.equal(get(result).evidence.signature, "truncated");
});

test("rechaza firma PNG truncada en un archivo PNG", () => {
  const result = preflightDocumentFormat({ fileName: "broken.png", bytes: bytes(0x89, 0x50, 0x4e, 0x47) });
  assert.equal(result.status, "rejected");
  assert.equal(result.error.code, "truncated-format-signature");
});

test("un prefijo PK dentro de texto TXT no dispara un falso rechazo de truncamiento ZIP", () => {
  const result = preflightDocumentFormat({ fileName: "notes.txt", bytes: textBytes("PK") });
  assert.equal(result.status, "extension-only");
  assert.notEqual(result.error?.code, "truncated-format-signature");
});

test("acepta PDF con MIME genérico application/octet-stream sin tratarlo como contradicción", () => {
  const result = preflightDocumentFormat({
    fileName: "book.pdf", bytes: pdf(), claimedMimeType: "application/octet-stream"
  });
  assert.equal(result.status, "ready-for-reader");
  assert.equal(get(result).evidence.mimeCheck, "generic-container");
});

test("acepta parámetros MIME y normaliza el tipo sin alterar el valor declarado", () => {
  const result = preflightDocumentFormat({
    fileName: "book.pdf", bytes: pdf(), claimedMimeType: "Application/PDF; version=1.7"
  });
  assert.equal(result.status, "ready-for-reader");
  assert.equal(get(result).source.claimedMimeType, "Application/PDF; version=1.7");
  assert.equal(get(result).source.normalizedMimeType, "application/pdf");
});

test("MIME desconocido aporta advertencia y no sustituye la firma", () => {
  const result = preflightDocumentFormat({
    fileName: "book.pdf", bytes: pdf(), claimedMimeType: "application/x-private-book"
  });
  assert.equal(result.status, "ready-for-reader");
  assert.ok(get(result).warnings.some((warning) => warning.includes("no está en la matriz")));
});

test("un MIME reconocido sin firma y sin extensión no autentica el tipo", () => {
  const result = preflightDocumentFormat({
    fileName: "upload.bin", bytes: textBytes("not a PDF"), claimedMimeType: "application/pdf"
  });
  assert.equal(result.status, "metadata-only");
  assert.deepEqual(get(result).evidence.formatCandidates, ["pdf-digital", "pdf-scanned"]);
});

test("un tipo desconocido sin extensión, MIME ni firma es rechazado", () => {
  const result = preflightDocumentFormat({ fileName: "payload.bin", bytes: bytes(1, 2, 3, 4) });
  assert.equal(result.status, "rejected");
  assert.equal(result.error.code, "unsupported-file-type");
});

test("un nombre con traversal o separadores de ruta se rechaza antes de analizar bytes", () => {
  for (const fileName of ["../book.pdf", "..\\book.pdf", "C:/book.pdf", "folder\\book.pdf"]) {
    const result = preflightDocumentFormat({ fileName, bytes: pdf() });
    assert.equal(result.status, "rejected");
    assert.equal(result.error.code, "invalid-file-name");
  }
});

test("rechaza caracteres de control en nombres y MIME", () => {
  assert.equal(preflightDocumentFormat({ fileName: "a\n.pdf", bytes: pdf() }).error.code, "invalid-file-name");
  assert.equal(preflightDocumentFormat({
    fileName: "a.pdf", bytes: pdf(), claimedMimeType: "application/pdf\n"
  }).error.code, "invalid-mime-type");
});

test("acepta un TXT vacío para que el lector de texto decida su validez", () => {
  const result = preflightDocumentFormat({ fileName: "empty.txt", bytes: new Uint8Array() });
  assert.equal(result.status, "extension-only");
  assert.equal(get(result).source.byteLength, 0);
});

test("rechaza fuentes binarias vacías", () => {
  for (const fileName of ["broken.pdf", "broken.epub", "broken.png"]) {
    const result = preflightDocumentFormat({ fileName, bytes: new Uint8Array() });
    assert.equal(result.status, "rejected");
    assert.equal(result.error.code, "empty-binary-source");
  }
});

test("aplica límite específico de contenedor menor que el máximo textual", () => {
  const result = preflightDocumentFormat({ fileName: "archive.epub", bytes: zip() });
  assert.equal(result.status, "requires-container-validation");
  assert.equal(get(result).source.effectiveByteLimit, MAX_CONTAINER_SOURCE_BYTES);
});

test("permite al llamador reducir maxBytes y rechaza al superar el límite", () => {
  const result = preflightDocumentFormat({
    fileName: "chapter.txt", bytes: textBytes("four"), maxBytes: 3
  });
  assert.equal(result.status, "rejected");
  assert.equal(result.error.code, "source-byte-budget-exceeded");
  assert.equal(get(result).source.effectiveByteLimit, 3);
});

test("no permite que maxBytes amplíe el máximo duro", () => {
  const result = preflightDocumentFormat({
    fileName: "text.txt", bytes: textBytes("x"), maxBytes: MAX_FORMAT_PREFLIGHT_SOURCE_BYTES + 1
  });
  assert.equal(result.status, "rejected");
  assert.equal(result.error.code, "invalid-read-limit");
});

test("rechaza maxBytes cero, fraccional y no numérico", () => {
  for (const maxBytes of [0, 1.5, "100"]) {
    const result = preflightDocumentFormat({ fileName: "text.txt", bytes: textBytes("x"), maxBytes });
    assert.equal(result.status, "rejected");
    assert.equal(result.error.code, "invalid-read-limit");
  }
});

test("valida la forma del objeto y rechaza claves inesperadas", () => {
  assert.equal(preflightDocumentFormat(null).error.code, "invalid-input");
  assert.equal(preflightDocumentFormat({ fileName: "x.txt", bytes: textBytes("x"), path: "/tmp/x" }).error.code, "invalid-input");
});

test("requiere Uint8Array y no acepta strings como fuente ya decodificada", () => {
  const result = preflightDocumentFormat({ fileName: "text.txt", bytes: "text" });
  assert.equal(result.status, "rejected");
  assert.equal(result.error.code, "invalid-byte-buffer");
});

test("valida MIME type/subtype y límites de su campo", () => {
  for (const claimedMimeType of ["invalid", "application/", "a/b/c", "x".repeat(200)]) {
    const result = preflightDocumentFormat({ fileName: "x.txt", bytes: textBytes("x"), claimedMimeType });
    assert.equal(result.status, "rejected");
    assert.equal(result.error.code, "invalid-mime-type");
  }
});

test("reporta cifrado, paths ZIP y expansión como no inspeccionados", () => {
  const result = preflightDocumentFormat({ fileName: "book.epub", bytes: zip() });
  const report = get(result);
  assert.equal(report.security.encryption, "not-inspected");
  assert.equal(report.security.archiveEntryPaths, "not-inspected");
  assert.equal(report.security.archiveExpansion, "not-inspected");
  assert.equal(report.security.archiveDecompression, "not-performed");
  assert.equal(report.security.internalFormatStructure, "not-inspected");
});

test("no devuelve ni copia bytes o extractos del archivo", () => {
  const inputBytes = pdf();
  const result = preflightDocumentFormat({ fileName: "book.pdf", bytes: inputBytes });
  const serialized = JSON.stringify(result);
  assert.ok(!serialized.includes("PDF-1.7"));
  assert.ok(!("bytes" in get(result).source));
  assert.equal(inputBytes[0], 0x25);
});

test("la salida válida es serializable y profundamente inmutable", () => {
  const result = preflightDocumentFormat({ fileName: "book.pdf", bytes: pdf(), claimedMimeType: "application/pdf" });
  assert.doesNotThrow(() => JSON.stringify(result));
  assert.ok(Object.isFrozen(result));
  assert.ok(Object.isFrozen(get(result)));
  assert.ok(Object.isFrozen(get(result).source));
  assert.ok(Object.isFrozen(get(result).evidence));
  assert.ok(Object.isFrozen(get(result).evidence.formatCandidates));
  assert.ok(Object.isFrozen(get(result).security));
  assert.ok(Object.isFrozen(get(result).warnings));
});

test("la sonda no modifica los bytes proporcionados", () => {
  const input = pdf();
  const before = Array.from(input);
  preflightDocumentFormat({ fileName: "book.pdf", bytes: input });
  assert.deepEqual(Array.from(input), before);
});

test("un archivo con extensión PDF pero sin firma permanece inconcluso, no autenticado", () => {
  const result = preflightDocumentFormat({ fileName: "unknown.pdf", bytes: textBytes("not a PDF") });
  assert.equal(result.status, "extension-only");
  assert.equal(get(result).evidence.signatureCheck, "not-found");
  assert.ok(get(result).warnings.some((warning) => warning.includes("No se encontró firma")));
});

test("no infiere PDF escaneado frente a digital a partir de la cabecera", () => {
  const result = preflightDocumentFormat({ fileName: "scan.pdf", bytes: pdf() });
  assert.deepEqual(get(result).evidence.formatCandidates, ["pdf-digital", "pdf-scanned"]);
  assert.ok(get(result).warnings.some((warning) => warning.includes("no distingue documentos digitales de escaneados")));
});


test("reconoce ZIP por extensión genérica sin inferir un paquete de libro", () => {
  const result = preflightDocumentFormat({ fileName: "archive.zip", bytes: zip(), claimedMimeType: "application/zip" });
  assert.equal(result.status, "requires-container-validation");
  assert.equal(get(result).evidence.extensionCheck, "matched");
  assert.equal(get(result).evidence.mimeCheck, "generic-container");
  assert.deepEqual(get(result).evidence.formatCandidates, []);
});

test("rechaza una extensión desconocida cuando la firma binaria apunta a otro tipo", () => {
  const result = preflightDocumentFormat({ fileName: "payload.bin", bytes: pdf() });
  assert.equal(result.status, "rejected");
  assert.equal(result.error.code, "signature-extension-conflict");
});

test("el informe registra que el tamaño excedió el límite efectivo", () => {
  const result = preflightDocumentFormat({ fileName: "small.txt", bytes: textBytes("1234"), maxBytes: 3 });
  assert.equal(result.status, "rejected");
  assert.equal(get(result).security.sourceSize, "exceeds-limit");
});

test("un MIME desconocido no contradice por sí solo una firma exacta y extensión coherentes", () => {
  const result = preflightDocumentFormat({
    fileName: "book.pdf", bytes: pdf(), claimedMimeType: "application/x-private-book"
  });
  assert.equal(result.status, "ready-for-reader");
  assert.equal(get(result).evidence.mimeCheck, "not-recognized");
  assert.ok(get(result).warnings.some((warning) => warning.includes("no está en la matriz")));
});

test("un MIME conocido de imagen no puede encubrir una firma ZIP", () => {
  const result = preflightDocumentFormat({
    fileName: "archive.zip", bytes: zip(), claimedMimeType: "image/png"
  });
  assert.equal(result.status, "rejected");
  assert.equal(result.error.code, "format-metadata-conflict");
});

test("un MIME conocido no textual contradice un BOM textual", () => {
  const result = preflightDocumentFormat({
    fileName: "chapter.txt", bytes: bytes(0xff, 0xfe), claimedMimeType: "application/pdf"
  });
  assert.equal(result.status, "rejected");
  assert.equal(result.error.code, "format-metadata-conflict");
});


test("rechaza MIME ZIP conocido cuando la firma corresponde a PDF", () => {
  const result = preflightDocumentFormat({
    fileName: "book.pdf", bytes: pdf(), claimedMimeType: "application/zip"
  });
  assert.equal(result.status, "rejected");
  assert.equal(result.error.code, "format-metadata-conflict");
});

test("un MIME desconocido no invalida ZIP genérico cuando la extensión es coherente", () => {
  const result = preflightDocumentFormat({
    fileName: "book.epub", bytes: zip(), claimedMimeType: "application/x-private-book"
  });
  assert.equal(result.status, "requires-container-validation");
  assert.equal(get(result).evidence.mimeCheck, "not-recognized");
});

test("un BOM textual no se acepta como cabecera de PDF", () => {
  const result = preflightDocumentFormat({ fileName: "book.pdf", bytes: bytes(0xff, 0xfe, 0x41, 0x00) });
  assert.equal(result.status, "rejected");
  assert.equal(result.error.code, "signature-extension-conflict");
});

test("maxBytes null no se interpreta como permiso para usar el valor por defecto", () => {
  const result = preflightDocumentFormat({ fileName: "text.txt", bytes: textBytes("x"), maxBytes: null });
  assert.equal(result.status, "rejected");
  assert.equal(result.error.code, "invalid-read-limit");
});


test("rechaza MIME ZIP con firma PDF aunque la extensión coincida con PDF", () => {
  const result = preflightDocumentFormat({ fileName: "book.pdf", bytes: pdf(), claimedMimeType: "application/zip" });
  assert.equal(result.status, "rejected");
  assert.equal(result.error.code, "format-metadata-conflict");
});

test("rechaza un contenedor ZIP con extensión arbitraria no registrada", () => {
  const result = preflightDocumentFormat({ fileName: "payload.bin", bytes: zip(), claimedMimeType: "application/zip" });
  assert.equal(result.status, "rejected");
  assert.equal(result.error.code, "signature-extension-conflict");
});

test("un prefijo binario ambiguo en texto se informa como parcial y no como firma autenticada", () => {
  const result = preflightDocumentFormat({ fileName: "notes.txt", bytes: textBytes("PK") });
  assert.equal(result.status, "extension-only");
  assert.equal(get(result).evidence.signature, "truncated");
  assert.equal(get(result).evidence.signatureCheck, "truncated");
});


test("rechaza nombres que no son hojas portables o contienen controles bidireccionales", () => {
  for (const fileName of [".", "..", "C:book.pdf", "book.pdf ", "book.\u202Efdp"]) {
    const result = preflightDocumentFormat({ fileName, bytes: pdf() });
    assert.equal(result.status, "rejected");
    assert.equal(result.error.code, "invalid-file-name");
  }
});

test("un resultado rechazado con informe también es profundamente inmutable", () => {
  const result = preflightDocumentFormat({ fileName: "book.txt", bytes: pdf() });
  assert.equal(result.status, "rejected");
  assert.ok(Object.isFrozen(result));
  assert.ok(Object.isFrozen(result.error));
  assert.ok(Object.isFrozen(result.report));
  assert.ok(Object.isFrozen(result.report.source));
  assert.ok(Object.isFrozen(result.report.evidence));
});


test("rechaza una firma ZIP presentada con extensión de texto plano", () => {
  const result = preflightDocumentFormat({ fileName: "notes.txt", bytes: zip() });
  assert.equal(result.status, "rejected");
  assert.equal(result.error.code, "signature-extension-conflict");
});


test("un prefijo ZIP parcial con MIME text/plain no invalida un TXT", () => {
  const result = preflightDocumentFormat({
    fileName: "notes.txt", bytes: textBytes("PK"), claimedMimeType: "text/plain"
  });
  assert.equal(result.status, "extension-only");
  assert.equal(result.error?.code, undefined);
  assert.equal(get(result).evidence.signature, "truncated");
  assert.equal(get(result).evidence.mimeCheck, "matched");
  assert.equal(get(result).evidence.extensionCheck, "not-available");
});

test("MIME PDF limita el tamaño incluso sin extensión o firma reconocida", () => {
  const result = preflightDocumentFormat({
    fileName: "upload.bin",
    bytes: new Uint8Array(1),
    claimedMimeType: "application/pdf",
    maxBytes: 1
  });
  assert.equal(result.status, "metadata-only");
  assert.equal(get(result).source.effectiveByteLimit, MAX_CONTAINER_SOURCE_BYTES);
});


test("la firma ZIP con MIME EPUB y sin extensión solo propone el lector anfitrión", () => {
  const result = preflightDocumentFormat({
    fileName: "upload",
    bytes: zip(),
    claimedMimeType: "application/epub+zip"
  });
  assert.equal(result.status, "requires-container-validation");
  assert.deepEqual(get(result).evidence.formatCandidates, ["epub"]);
  assert.equal(get(result).evidence.signatureState, "generic-container");
});

test("la cabecera ZIP no autentica EPUB cuando la extensión es desconocida", () => {
  const result = preflightDocumentFormat({
    fileName: "upload.bin",
    bytes: zip(),
    claimedMimeType: "application/epub+zip"
  });
  assert.equal(result.status, "rejected");
  assert.equal(result.error.code, "signature-extension-conflict");
});
