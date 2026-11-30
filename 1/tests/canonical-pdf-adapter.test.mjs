import test from 'node:test';
import assert from 'node:assert/strict';
import { buildCanonicalPdfImport } from '../dist/canonical-pdf-adapter.js';
import { buildCanonicalTextDocumentModel } from '../dist/canonical-document-model.js';

const projectId = 'project-pdf';
const documentId = 'pdf-main';
const revision = 3;
const bookId = 'book-pdf';
const bookRevision = 2;
const pageOneText = 'First page\nSecond line';
const pageTwoText = 'Page two text';
const bodyText = `${pageOneText}\n\n${pageTwoText}`;
const p2Start = pageOneText.length + 2;
const utf8 = (value) => new TextEncoder().encode(value);

function makeDocument(text = bodyText, documentIdentity = documentId, docRevision = revision) {
  const bytes = utf8(text);
  const offsetMap = {
    version: 1, encoding: 'utf-8', bomLength: 0, byteLength: bytes.length,
    textLengthUtf16: text.length, checkpointIntervalBytes: 4096,
    checkpoints: [{ byteOffset: 0, utf16Offset: 0 }, { byteOffset: bytes.length, utf16Offset: text.length }]
  };
  const lineCount = text.split(/\r\n|\r|\n/u).length;
  const segmentation = {
    contractVersion: '1.0.0', engineVersion: '0.1.0', operation: 'segment-structural-text', status: 'complete',
    source: { projectId, documentId: documentIdentity, revision: docRevision, sourceFormat: 'txt', textLengthUtf16: text.length, lineCount },
    blocks: [{ id: 'body', kind: 'paragraph', start: 0, end: text.length, lineStart: 1, lineEnd: lineCount, excerpt: text }],
    separators: [], issues: [], omittedIssues: 0,
    reconstruction: { exact: true, coveredUnitsUtf16: text.length, uncoveredUnitsUtf16: 0 }
  };
  const result = buildCanonicalTextDocumentModel({
    projectId, documentId: documentIdentity, revision: docRevision,
    document: {
      fileName: 'pdf-extracted-text.txt', sourceFormat: 'txt', encoding: 'utf-8', bom: 'none',
      byteLength: bytes.length, textLengthUtf16: text.length, text,
      offsetMap
    },
    segmentation
  });
  assert.equal(result.status, 'complete');
  return result.model;
}

function reference(start, end, pageNumber, lineIndex, contentObjectNumber = pageNumber * 100) {
  return {
    start, end, pageNumber, lineIndex, contentObjectNumber, sourceKind: 'page-content',
    x: 72, y: 720 - lineIndex * 20, width: end - start, height: 12, fontSize: 12
  };
}

function fixture(overrides = {}) {
  const source = {
    fileName: 'novel.pdf', mediaType: 'application/pdf', byteLength: 4096, sourceFormat: 'pdf',
    title: 'A PDF Book', language: 'en', text: bodyText,
    pages: [
      { pageNumber: 1, width: 612, height: 792, rotation: 0, text: pageOneText, start: 0, end: pageOneText.length, lineCount: 2, columnEstimate: 1 },
      { pageNumber: 2, width: 612, height: 792, rotation: 0, text: pageTwoText, start: p2Start, end: p2Start + pageTwoText.length, lineCount: 1, columnEstimate: 1 }
    ],
    sourceReferences: [
      reference(0, 10, 1, 0),
      reference(11, pageOneText.length, 1, 1),
      reference(p2Start, p2Start + pageTwoText.length, 2, 0)
    ],
    auxiliaryContent: [
      { kind: 'annotation', pageNumber: 1, text: 'Note text', sourceReferences: [
        { ...reference(0, 9, 1, 0, 700), sourceKind: 'annotation' }
      ] }
    ],
    navigationReferences: [
      { kind: 'external', pageNumber: 1, annotationObjectNumber: 800, uri: 'https://example.invalid/target', rect: [10, 20, 30, 40] }
    ],
    outline: [
      { title: 'Second Page', level: 1, objectNumber: 900, targetPageNumber: 2, destinationKind: 'internal' }
    ],
    warnings: [], partial: false, encrypted: false, unmappedGlyphs: 0, unsupportedStreams: 0
  };
  return {
    projectId, documentId, revision, bookId, bookRevision,
    source,
    document: makeDocument(),
    ...overrides
  };
}

const build = (overrides) => buildCanonicalPdfImport(fixture(overrides));

test('compone un documento PDF y un libro canónico preservando páginas y orden', () => {
  const result = build();
  assert.equal(result.status, 'complete');
  assert.equal(result.result.book.structure.nodes[0].kind, 'book');
  assert.deepEqual(result.result.pages.map(page => page.pageNumber), [1, 2]);
  assert.deepEqual(result.result.book.structure.readingOrder.map(id => result.result.book.structure.nodes.find(n => n.id === id).documentRef.documentId), [documentId]);
});

test('preserva geometría, rotación y estimación de columnas sin reordenar coordenadas', () => {
  const f = fixture();
  f.source.pages[0].rotation = 90;
  f.source.pages[0].columnEstimate = 2;
  f.source.partial = true;
  f.source.warnings = ['Página 1: columnas aproximadas.'];
  const result = build(f);
  assert.equal(result.status, 'partial');
  assert.equal(result.result.pages[0].rotation, 90);
  assert.equal(result.result.pages[0].columnEstimate, 2);
  assert.equal(result.result.textReferences[0].x, 72);
  assert.equal(result.result.textReferences[0].coordinateSpace, 'pdf-page-user-space');
});

test('mantiene las referencias textuales enlazadas a página y extracto exacto', () => {
  const result = build();
  for (const ref of result.result.textReferences) {
    assert.equal(result.result.document.text.slice(ref.startUtf16, ref.endUtf16), ref.excerpt);
    const page = result.result.pages[ref.pageNumber - 1];
    assert.ok(ref.startUtf16 >= page.startUtf16 && ref.endUtf16 <= page.endUtf16);
  }
});

test('preserva texto auxiliar y offsets locales sin mezclarlos con el cuerpo', () => {
  const result = build();
  const auxiliary = result.result.auxiliaryContent[0];
  assert.equal(auxiliary.text, 'Note text');
  assert.equal(auxiliary.sourceReferences[0].excerpt, 'Note text');
  assert.equal(auxiliary.sourceReferences[0].startUtf16, 0);
  assert.equal(result.result.document.text.includes(auxiliary.text), false);
});

test('conserva enlaces PDF como metadatos inertes y no los sigue', () => {
  const result = build();
  assert.equal(result.result.navigationReferences[0].uri, 'https://example.invalid/target');
  assert.deepEqual(result.result.navigationReferences[0].rect, [10, 20, 30, 40]);
});

test('conserva el outline como candidato y no inventa nodos de capítulo', () => {
  const result = build();
  assert.equal(result.result.outlineCandidates[0].status, 'page-backed-candidate');
  assert.equal(result.result.outlineCandidates[0].targetPageNumber, 2);
  assert.deepEqual(result.result.book.structure.nodes.map(node => node.kind), ['book', 'document']);
});

test('distingue bytes originales del PDF de bytes UTF-8 derivados', () => {
  const result = build();
  assert.equal(result.result.source.byteLength, 4096);
  assert.equal(result.result.document.source.byteLength, utf8(bodyText).length);
  assert.notEqual(result.result.source.byteLength, result.result.document.source.byteLength);
});

test('propaga estado parcial del lector al libro aunque el texto derive completo', () => {
  const f = fixture();
  f.source.partial = true;
  const result = build(f);
  assert.equal(result.status, 'partial');
  assert.equal(result.result.book.status, 'partial');
});

test('warnings de extracción hacen parcial el resultado y se preservan', () => {
  const f = fixture();
  f.source.warnings = ['Se detectaron glifos aproximados.'];
  const result = build(f);
  assert.equal(result.status, 'partial');
  assert.deepEqual(result.result.warnings, f.source.warnings);
});

test('glifos sin mapa marcan la salida como parcial y conservan el contador', () => {
  const f = fixture();
  f.source.unmappedGlyphs = 2;
  const result = build(f);
  assert.equal(result.status, 'partial');
  assert.equal(result.result.source.unmappedGlyphs, 2);
});

test('rechaza un documento derivado de otro proyecto', () => {
  const f = fixture();
  f.document = makeDocument(bodyText, documentId, revision);
  f.document = { ...f.document, identity: { ...f.document.identity, projectId: 'other-project' } };
  const result = build(f);
  assert.equal(result.status, 'rejected');
  assert.equal(result.error.code, 'invalid-pdf-canonical-document');
});

test('rechaza documento derivado con texto distinto del PDF', () => {
  const f = fixture();
  f.document = makeDocument('different PDF text');
  const result = build(f);
  assert.equal(result.status, 'rejected');
  assert.equal(result.error.code, 'invalid-pdf-canonical-document');
});

test('rechaza snapshot derivado con codificación distinta de UTF-8 o BOM', () => {
  const f = fixture();
  f.document = { ...f.document, source: { ...f.document.source, encoding: 'utf-16le' } };
  const result = build(f);
  assert.equal(result.status, 'rejected');
  assert.equal(result.error.code, 'invalid-pdf-canonical-document');
});

test('rechaza una página cuyo texto no coincide con su rango fuente', () => {
  const f = fixture();
  f.source.pages[0].text = 'forged page';
  const result = build(f);
  assert.equal(result.status, 'rejected');
  assert.equal(result.error.code, 'pdf-page-text-mismatch');
});

test('rechaza un salto o una brecha no declarada entre páginas', () => {
  const f = fixture();
  const page = f.source.pages[0];
  page.start = 1;
  page.text = bodyText.slice(page.start, page.end);
  const result = build(f);
  assert.equal(result.status, 'rejected');
  assert.equal(result.error.code, 'pdf-page-order-gap');
});

test('rechaza páginas duplicadas o fuera de orden', () => {
  const f = fixture();
  f.source.pages[1].pageNumber = 1;
  const result = build(f);
  assert.equal(result.status, 'rejected');
  assert.equal(result.error.code, 'invalid-pdf-page');
});

test('rechaza referencia de texto fuera de su página', () => {
  const f = fixture();
  f.source.sourceReferences[0].end = p2Start + 2;
  const result = build(f);
  assert.equal(result.status, 'rejected');
  assert.equal(result.error.code, 'invalid-pdf-text-reference');
});

test('rechaza referencias solapadas, fuera de orden o con geometría no finita', () => {
  const f = fixture();
  f.source.sourceReferences[1].x = Number.NaN;
  const result = build(f);
  assert.equal(result.status, 'rejected');
  assert.equal(result.error.code, 'invalid-pdf-text-reference');
});

test('rechaza referencias auxiliares que no coinciden con su texto local', () => {
  const f = fixture();
  f.source.auxiliaryContent[0].sourceReferences[0].end = 20;
  const result = build(f);
  assert.equal(result.status, 'rejected');
  assert.equal(result.error.code, 'invalid-pdf-auxiliary-reference');
});

test('rechaza navegación que apunta a una página inexistente', () => {
  const f = fixture();
  f.source.navigationReferences[0].targetPageNumber = 99;
  const result = build(f);
  assert.equal(result.status, 'rejected');
  assert.equal(result.error.code, 'invalid-pdf-navigation-reference');
});

test('rechaza outline con destino a página inexistente', () => {
  const f = fixture();
  f.source.outline[0].targetPageNumber = 99;
  const result = build(f);
  assert.equal(result.status, 'rejected');
  assert.equal(result.error.code, 'invalid-pdf-outline-entry');
});

test('rechaza outline con referencia padre huérfana o ciclo', () => {
  const missing = fixture();
  missing.source.outline[0].parentObjectNumber = 1234;
  const missingResult = build(missing);
  assert.equal(missingResult.status, 'rejected');
  assert.equal(missingResult.error.code, 'missing-pdf-outline-parent');
  const cycle = fixture();
  cycle.source.outline = [
    { title: 'A', level: 1, objectNumber: 1, parentObjectNumber: 2, destinationKind: 'unresolved' },
    { title: 'B', level: 2, objectNumber: 2, parentObjectNumber: 1, destinationKind: 'unresolved' }
  ];
  const cycleResult = build(cycle);
  assert.equal(cycleResult.status, 'rejected');
  assert.equal(cycleResult.error.code, 'pdf-outline-cycle');
});

test('rechaza PDF cifrado y documentos sin texto digital', () => {
  const encrypted = fixture();
  encrypted.source.encrypted = true;
  const encryptedResult = build(encrypted);
  assert.equal(encryptedResult.status, 'rejected');
  assert.equal(encryptedResult.error.code, 'invalid-pdf-text-source');
  const empty = fixture();
  empty.source.text = '';
  const emptyResult = build(empty);
  assert.equal(emptyResult.status, 'rejected');
  assert.equal(emptyResult.error.code, 'invalid-pdf-text-source');
});

test('rechaza texto fuente con surrogate aislado', () => {
  const f = fixture();
  f.source.text = 'bad\ud800text';
  const result = build(f);
  assert.equal(result.status, 'rejected');
  assert.equal(result.error.code, 'invalid-pdf-text-source');
});

test('rechaza una salida PDF fuera del presupuesto de bytes', () => {
  const f = fixture();
  f.source.byteLength = 21_000_000;
  const result = build(f);
  assert.equal(result.status, 'rejected');
  assert.equal(result.error.code, 'invalid-pdf-text-source');
});

test('congela la salida, páginas, coordenadas y sidecars auxiliares', () => {
  const result = build();
  assert.equal(Object.isFrozen(result.result), true);
  assert.equal(Object.isFrozen(result.result.pages), true);
  assert.equal(Object.isFrozen(result.result.pages[0]), true);
  assert.equal(Object.isFrozen(result.result.textReferences), true);
  assert.equal(Object.isFrozen(result.result.auxiliaryContent[0].sourceReferences), true);
  assert.equal(Object.isFrozen(result.result.navigationReferences[0].rect), true);
});