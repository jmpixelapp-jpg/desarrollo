import test from 'node:test';
import assert from 'node:assert/strict';
import { buildCanonicalEpubImport, createCanonicalEpubSpineDocumentId } from '../dist/canonical-epub-adapter.js';

const projectId = 'project-epub';
const baseDocumentId = 'source-epub';
const revision = 3;
const bookId = 'book-from-epub';
const bookRevision = 2;
const text = 'Chapter One\nAna vio una estrella 😀.\n\nChapter Two\nThe river moved.\n';
const chapterOneText = text.slice(0, text.indexOf('\n\n'));
const chapterTwoStart = text.indexOf('Chapter Two');
const chapterTwoText = text.slice(chapterTwoStart);

function makeDocument(documentId, chapterText, rev = revision, project = projectId) {
  const bytes = Buffer.byteLength(chapterText, 'utf8');
  const rootId = `document/${project.length}:${project}/${documentId.length}:${documentId}/r${rev}`;
  return Object.freeze({
    schemaVersion: '1.0.0', contractVersion: '1.0.0', engineVersion: '0.1.0', status: 'complete',
    identity: Object.freeze({ projectId: project, documentId, revision: rev }),
    source: Object.freeze({
      fileName: `${documentId}.txt`, sourceFormat: 'txt', encoding: 'utf-8', bom: 'none',
      byteLength: bytes, textLengthUtf16: chapterText.length, lineCount: chapterText.split(/\r\n|\r|\n/u).length,
      offsetMap: Object.freeze({
        version: 1, encoding: 'utf-8', bomLength: 0, byteLength: bytes,
        textLengthUtf16: chapterText.length, checkpointIntervalBytes: 4096,
        checkpoints: Object.freeze([
          Object.freeze({ byteOffset: 0, utf16Offset: 0 }),
          Object.freeze({ byteOffset: bytes, utf16Offset: chapterText.length })
        ])
      })
    }),
    text: chapterText,
    structure: Object.freeze({
      rootId,
      nodes: Object.freeze([Object.freeze({
        id: rootId, kind: 'document', order: 0, childIds: Object.freeze([]),
        sourceRange: Object.freeze({ startUtf16: 0, endUtf16: chapterText.length })
      })]),
      readingOrder: Object.freeze([])
    }),
    integrity: Object.freeze({
      reconstructionExact: true, coveredUnitsUtf16: chapterText.length, uncoveredUnitsUtf16: 0,
      nodeCount: 1, blockCount: 0, separatorCount: 0, listItemCount: 0
    }),
    issues: Object.freeze([]), omittedIssues: 0,
    provenance: Object.freeze({ reader: 'readTextDocument', segmenter: 'segmentTextDocument', segmenterVersion: '0.1.0' })
  });
}

const doc1Id = `${baseDocumentId}:spine:0`;
const doc2Id = `${baseDocumentId}:spine:2`;
const doc1 = makeDocument(doc1Id, chapterOneText);
const doc2 = makeDocument(doc2Id, chapterTwoText);

function source(overrides = {}) {
  const start1 = text.indexOf('Ana');
  const end1 = text.indexOf('😀') + 2;
  const start2 = text.indexOf('The river');
  return {
    fileName: 'novel.epub', mediaType: 'application/epub+zip', byteLength: 18432, sourceFormat: 'epub',
    title: 'The Example Novel', language: 'en', identifier: 'urn:example:novel',
    text,
    chapters: [
      {
        spineIndex: 0, idref: 'chapter-one-ref', manifestId: 'chapter-one',
        href: 'Text/chapter-one.xhtml', archivePath: 'OPS/Text/chapter-one.xhtml',
        mediaType: 'application/xhtml+xml', title: 'Chapter One', start: 0, end: chapterOneText.length,
        text: chapterOneText, paragraphCount: 2
      },
      {
        spineIndex: 2, idref: 'chapter-two-ref', manifestId: 'chapter-two',
        href: 'Text/chapter-two.xhtml', archivePath: 'OPS/Text/chapter-two.xhtml',
        mediaType: 'application/xhtml+xml', title: 'Chapter Two', start: chapterTwoStart, end: text.length,
        text: chapterTwoText, paragraphCount: 2
      }
    ],
    sourceReferences: [
      {
        start: start1, end: end1, archivePath: 'OPS/Text/chapter-one.xhtml', spineIndex: 0,
        elementId: 'para-1', blockKind: 'p', markupStart: 40, markupEnd: 92
      },
      {
        start: start2, end: text.length - 1, archivePath: 'OPS/Text/chapter-two.xhtml', spineIndex: 2,
        blockKind: 'p', markupStart: 12, markupEnd: 55
      }
    ],
    pageBreaks: [
      {
        archivePath: 'OPS/Text/chapter-two.xhtml', spineIndex: 2, pageLabel: '12',
        elementId: 'page-12', markupOffset: 88, textOffset: text.indexOf('The river')
      }
    ],
    omittedNonlinearSpineItems: 1,
    ...overrides
  };
}

const build = (overrides = {}) => buildCanonicalEpubImport({
  projectId, documentId: baseDocumentId, revision, bookId, bookRevision,
  source: source(),
  documents: [{ spineIndex: 0, model: doc1 }, { spineIndex: 2, model: doc2 }],
  ...overrides
});

test('adapta el spine lineal a un libro canónico sin inventar capítulos', () => {
  const result = build();
  assert.equal(result.status, 'partial');
  assert.equal(result.result.book.title, 'The Example Novel');
  assert.equal(result.result.book.integrity.documentCount, 2);
  assert.equal(result.result.book.status, 'partial');
  assert.deepEqual(result.result.book.structure.nodes.filter(node => node.kind === 'document').map(node => node.title), ['Chapter One', 'Chapter Two']);
  assert.deepEqual(result.result.book.structure.readingOrder, [
    result.result.book.structure.readingOrder[0],
    result.result.book.structure.readingOrder[1]
  ]);
  assert.deepEqual(result.result.book.structure.nodes.map(node => node.kind), ['book', 'document', 'document']);
  assert.equal(result.result.spineDocuments.length, 2);
  assert.equal(result.result.spineDocuments[0].titleStatus, 'matched-in-text');
  assert.equal(result.result.spineDocuments[1].titleStatus, 'matched-in-text');
  assert.equal(result.result.omittedNonlinearSpineItems, 1);
  assert.equal(result.result.warnings.length, 1);
});

test('conserva rutas XHTML y convierte offsets globales a offsets locales por recurso', () => {
  const result = build();
  assert.equal(result.status, 'partial');
  const first = result.result.sourceReferences[0];
  const second = result.result.sourceReferences[1];
  assert.equal(first.documentId, doc1Id);
  assert.equal(first.archivePath, 'OPS/Text/chapter-one.xhtml');
  assert.equal(first.excerpt, 'Ana vio una estrella 😀');
  assert.equal(first.markupOffsetUnit, 'utf16');
  assert.equal(second.documentId, doc2Id);
  assert.equal(second.startUtf16, chapterTwoText.indexOf('The river'));
});

test('conserva saltos de página y su origen de marcado', () => {
  const result = build();
  const page = result.result.pageBreaks[0];
  assert.equal(page.documentId, doc2Id);
  assert.equal(page.textOffsetUtf16, chapterTwoText.indexOf('The river'));
  assert.equal(page.pageLabel, '12');
  assert.equal(page.markupOffsetUtf16, 88);
  assert.equal(page.markupOffsetUnit, 'utf16');
});

test('preserva separadores entre documentos sin adjudicarlos a un capítulo', () => {
  const result = build();
  assert.deepEqual(result.result.interChapterSeparators, [{
    startUtf16: chapterOneText.length,
    endUtf16: chapterTwoStart,
    excerpt: '\n\n'
  }]);
});

test('un spine completamente lineal y sin omisiones puede ser complete', () => {
  const clean = source({ omittedNonlinearSpineItems: 0 });
  const result = build({ source: clean });
  assert.equal(result.status, 'complete');
  assert.equal(result.result.book.status, 'complete');
});

test('no convierte un título que solo aparece dentro de una frase en evidencia de encabezado', () => {
  const customText = 'An ordinary line contains Chapter One inside a sentence.\n';
  const customDoc = makeDocument(doc1Id, customText);
  const customSource = source({
    title: 'Another title',
    text: customText,
    chapters: [{
      spineIndex: 0, idref: 'one', manifestId: 'one', href: 'Text/one.xhtml',
      archivePath: 'OPS/Text/one.xhtml', mediaType: 'application/xhtml+xml',
      title: 'Chapter One', start: 0, end: customText.length, text: customText, paragraphCount: 1
    }],
    sourceReferences: [], pageBreaks: []
  });
  const result = build({
    source: { ...customSource, omittedNonlinearSpineItems: 0 },
    documents: [{ spineIndex: 0, model: customDoc }]
  });
  assert.equal(result.status, 'complete');
  assert.equal(result.result.spineDocuments[0].titleStatus, 'metadata-only');
  assert.equal(result.result.spineDocuments[0].titleEvidence, undefined);
  assert.ok(result.result.warnings.some(item => item.includes('metadatos')));
});

test('rechaza si un modelo documental deriva de otro contenido', () => {
  const wrong = makeDocument(doc1Id, 'different text');
  const result = build({ documents: [{ spineIndex: 0, model: wrong }, { spineIndex: 2, model: doc2 }] });
  assert.equal(result.status, 'rejected');
  assert.equal(result.error.code, 'epub-canonical-document-mismatch');
});

test('rechaza snapshots derivados que no son UTF-8 sin BOM', () => {
  const wrong = makeDocument(doc1Id, chapterOneText);
  const altered = {
    ...wrong,
    source: { ...wrong.source, encoding: 'utf-16le' }
  };
  const result = build({ documents: [{ spineIndex: 0, model: altered }, { spineIndex: 2, model: doc2 }] });
  assert.equal(result.status, 'rejected');
  assert.equal(result.error.code, 'epub-canonical-document-mismatch');
});

test('rechaza referencias XHTML desordenadas dentro del mismo spine', () => {
  const altered = source();
  altered.sourceReferences = [
    { ...altered.sourceReferences[0], start: text.indexOf('The river'), end: text.length - 1, spineIndex: 2, archivePath: 'OPS/Text/chapter-two.xhtml' },
    altered.sourceReferences[0]
  ];
  const result = build({ source: altered });
  assert.equal(result.status, 'rejected');
  assert.equal(result.error.code, 'epub-source-reference-outside-spine');
});

test('rechaza saltos de página fuera del orden del texto reconstruido', () => {
  const altered = source();
  altered.pageBreaks = [
    { ...altered.pageBreaks[0], textOffset: text.length - 1 },
    { ...altered.pageBreaks[0], textOffset: chapterTwoStart }
  ];
  const result = build({ source: altered });
  assert.equal(result.status, 'rejected');
  assert.equal(result.error.code, 'epub-page-break-outside-spine');
});

test('rechaza modelos documentales que pertenecen a otro proyecto', () => {
  const wrong = makeDocument(doc1Id, chapterOneText, revision, 'other-project');
  const result = build({ documents: [{ spineIndex: 0, model: wrong }, { spineIndex: 2, model: doc2 }] });
  assert.equal(result.status, 'rejected');
  assert.equal(result.error.code, 'epub-canonical-document-mismatch');
});

test('rechaza documentos derivados para otra revisión', () => {
  const wrong = makeDocument(doc1Id, chapterOneText, revision + 1);
  const result = build({ documents: [{ spineIndex: 0, model: wrong }, { spineIndex: 2, model: doc2 }] });
  assert.equal(result.status, 'rejected');
  assert.equal(result.error.code, 'epub-canonical-document-mismatch');
});

test('rechaza capítulos solapados o fuera del snapshot lineal', () => {
  const altered = source();
  altered.chapters[1] = { ...altered.chapters[1], start: altered.chapters[1].start - 1 };
  const result = build({ source: altered });
  assert.equal(result.status, 'rejected');
  assert.equal(result.error.code, 'invalid-epub-spine-chapter');
});

test('rechaza si el separador entre recursos no coincide con el añadido por el lector', () => {
  const altered = source();
  altered.text = `${chapterOneText}\nOMITTED\n${chapterTwoText}`;
  altered.chapters[1] = {
    ...altered.chapters[1],
    start: chapterOneText.length + 9,
    end: altered.text.length,
    text: chapterTwoText
  };
  const result = build({ source: altered });
  assert.equal(result.status, 'rejected');
  assert.equal(result.error.code, 'unexpected-epub-inter-chapter-gap');
});

test('rechaza texto inicial que no pertenece al spine', () => {
  const altered = source();
  altered.text = `LEADING\n${text}`;
  altered.chapters[0] = {
    ...altered.chapters[0],
    start: 8,
    end: chapterOneText.length + 8,
    text: chapterOneText
  };
  altered.chapters[1] = {
    ...altered.chapters[1],
    start: chapterTwoStart + 8,
    end: altered.text.length,
    text: chapterTwoText
  };
  const result = build({ source: altered });
  assert.equal(result.status, 'rejected');
  assert.equal(result.error.code, 'epub-leading-text-outside-spine');
});

test('rechaza texto final que no pertenece al spine', () => {
  const altered = source();
  altered.text += 'TRAILING';
  const result = build({ source: altered });
  assert.equal(result.status, 'rejected');
  assert.equal(result.error.code, 'epub-trailing-text-outside-spine');
});

test('rechaza una referencia XHTML que apunta a otro spine o fuera del rango del capítulo', () => {
  const altered = source();
  altered.sourceReferences[0] = {
    ...altered.sourceReferences[0],
    spineIndex: 2,
    archivePath: 'OPS/Text/chapter-two.xhtml'
  };
  const result = build({ source: altered });
  assert.equal(result.status, 'rejected');
  assert.equal(result.error.code, 'epub-source-reference-outside-spine');
});

test('rechaza saltos de página que no pertenecen a un recurso del spine', () => {
  const altered = source();
  altered.pageBreaks[0] = { ...altered.pageBreaks[0], spineIndex: 7 };
  const result = build({ source: altered });
  assert.equal(result.status, 'rejected');
  assert.equal(result.error.code, 'epub-page-break-outside-spine');
});

test('rechaza tamaños de archivo fuera del presupuesto', () => {
  const altered = source({ byteLength: 20_000_001 });
  const result = build({ source: altered });
  assert.equal(result.status, 'rejected');
  assert.equal(result.error.code, 'invalid-epub-text-source');
});

test('rechaza entrada si falta un modelo documental para un elemento lineal del spine', () => {
  const result = build({ documents: [{ spineIndex: 0, model: doc1 }] });
  assert.equal(result.status, 'rejected');
  assert.equal(result.error.code, 'epub-document-count-mismatch');
});

test('rechaza un snapshot fuente con sustituto UTF-16 aislado', () => {
  const malformed = source();
  malformed.text = 'Bad \ud800 text';
  const result = build({ source: malformed });
  assert.equal(result.status, 'rejected');
  assert.equal(result.error.code, 'invalid-epub-text-source');
});

test('congela salida y separa bytes del EPUB original de bytes derivados UTF-8', () => {
  const result = build();
  assert.equal(Object.isFrozen(result.result), true);
  assert.equal(Object.isFrozen(result.result.spineDocuments), true);
  assert.equal(Object.isFrozen(result.result.sourceReferences), true);
  assert.equal(result.result.source.byteLength, 18432);
  assert.equal(result.result.documents[0].source.byteLength, Buffer.byteLength(chapterOneText));
  assert.notEqual(result.result.source.byteLength, result.result.documents[0].source.byteLength);
});


test('expone una función determinista para construir IDs de documentos del spine', () => {
  assert.equal(createCanonicalEpubSpineDocumentId(baseDocumentId, 2), doc2Id);
  assert.throws(() => createCanonicalEpubSpineDocumentId('', 0), /identidad/u);
  assert.throws(() => createCanonicalEpubSpineDocumentId(baseDocumentId, 2000), /identidad/u);
});


test('rechaza modelos documentales con estructura interna malformada sin lanzar excepción', () => {
  const malformed = { model: { text: chapterOneText }, spineIndex: 0 };
  const result = build({ documents: [malformed, { spineIndex: 2, model: doc2 }] });
  assert.equal(result.status, 'rejected');
  assert.equal(result.error.code, 'invalid-epub-document-input');
});

test('rechaza referencias cuyo orden de marcado XHTML retrocede dentro de un spine', () => {
  const altered = source();
  const first = altered.sourceReferences[0];
  altered.sourceReferences = [
    { ...first, start: 0, end: 5, markupStart: 80, markupEnd: 90 },
    { ...first, start: first.start, end: first.end, markupStart: 20, markupEnd: 60 },
    altered.sourceReferences[1]
  ];
  const result = build({ source: altered });
  assert.equal(result.status, 'rejected');
  assert.equal(result.error.code, 'epub-source-reference-outside-spine');
});

test('rechaza saltos de página cuyo orden de marcado XHTML retrocede', () => {
  const altered = source();
  const page = altered.pageBreaks[0];
  altered.pageBreaks = [
    { ...page, textOffset: chapterTwoStart + 1, markupOffset: 100 },
    { ...page, textOffset: chapterTwoStart + 2, markupOffset: 90 }
  ];
  const result = build({ source: altered });
  assert.equal(result.status, 'rejected');
  assert.equal(result.error.code, 'epub-page-break-outside-spine');
});