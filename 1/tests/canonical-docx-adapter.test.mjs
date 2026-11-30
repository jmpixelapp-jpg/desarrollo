import test from 'node:test';
import assert from 'node:assert/strict';
import { buildCanonicalDocxImport, createCanonicalDocxDocumentId } from '../dist/canonical-docx-adapter.js';

const projectId = 'project-docx';
const sourceDocumentId = 'source-docx';
const revision = 5;
const bookId = 'book-docx';
const bookRevision = 2;
const paragraphTexts = ['Heading One', 'Body paragraph with an emoji 😀.', 'Cell value'];
const text = paragraphTexts.join('\n\n');
const starts = [0, text.indexOf(paragraphTexts[1]), text.indexOf(paragraphTexts[2])];
const ends = paragraphTexts.map((value, index) => starts[index] + value.length);
const derivedId = `${sourceDocumentId}:body`;

function makeDocument(content = text, id = derivedId, rev = revision, project = projectId) {
  const bytes = Buffer.byteLength(content, 'utf8');
  const rootId = `document/${project.length}:${project}/${id.length}:${id}/r${rev}`;
  return Object.freeze({
    schemaVersion: '1.0.0', contractVersion: '1.0.0', engineVersion: '0.1.0', status: 'complete',
    identity: Object.freeze({ projectId: project, documentId: id, revision: rev }),
    source: Object.freeze({
      fileName: `${id}.txt`, sourceFormat: 'txt', encoding: 'utf-8', bom: 'none',
      byteLength: bytes, textLengthUtf16: content.length,
      lineCount: content.split(/\r\n|\r|\n/u).length,
      offsetMap: Object.freeze({
        version: 1, encoding: 'utf-8', bomLength: 0, byteLength: bytes,
        textLengthUtf16: content.length, checkpointIntervalBytes: 4096,
        checkpoints: Object.freeze([
          Object.freeze({ byteOffset: 0, utf16Offset: 0 }),
          Object.freeze({ byteOffset: bytes, utf16Offset: content.length })
        ])
      })
    }),
    text: content,
    structure: Object.freeze({
      rootId,
      nodes: Object.freeze([Object.freeze({
        id: rootId, kind: 'document', order: 0, childIds: Object.freeze([]),
        sourceRange: Object.freeze({ startUtf16: 0, endUtf16: content.length })
      })]),
      readingOrder: Object.freeze([])
    }),
    integrity: Object.freeze({
      reconstructionExact: true, coveredUnitsUtf16: content.length, uncoveredUnitsUtf16: 0,
      nodeCount: 1, blockCount: 0, separatorCount: 0, listItemCount: 0
    }),
    issues: Object.freeze([]), omittedIssues: 0,
    provenance: Object.freeze({ reader: 'readTextDocument', segmenter: 'segmentTextDocument', segmenterVersion: '0.1.0' })
  });
}

const document = makeDocument();

function source(overrides = {}) {
  const paragraphs = [
    { index: 0, text: paragraphTexts[0], start: starts[0], end: ends[0], styleId: 'Heading1', styleName: 'Heading 1', headingLevel: 1, container: 'body', markupStart: 10, markupEnd: 42 },
    { index: 1, text: paragraphTexts[1], start: starts[1], end: ends[1], styleId: 'Normal', styleName: 'Normal', container: 'body', markupStart: 43, markupEnd: 100 },
    { index: 2, text: paragraphTexts[2], start: starts[2], end: ends[2], styleId: 'TableText', styleName: 'Table Text', container: 'table-cell', tableIndex: 0, rowIndex: 0, cellIndex: 1, markupStart: 101, markupEnd: 140 }
  ];
  const sourceReferences = paragraphs.map((item) => ({
    start: item.start, end: item.end, archivePath: 'custom/main-document.xml', paragraphIndex: item.index,
    ...(item.styleId ? { styleId: item.styleId } : {}), container: item.container,
    markupStart: item.markupStart, markupEnd: item.markupEnd
  }));
  return {
    fileName: 'novel.docx',
    mediaType: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
    byteLength: 54_321, sourceFormat: 'docx', title: 'A DOCX Novel', language: 'en', text,
    paragraphs,
    chapters: [{ index: 0, title: 'Heading One', headingLevel: 1, start: starts[0], end: text.length, headingParagraphIndex: 0 }],
    sourceReferences,
    pageBreaks: [{ textOffset: starts[1] + 6, markupOffset: 60, kind: 'explicit-page-break', paragraphIndex: 1 }],
    omittedFootnotes: false, omittedEndnotes: false, omittedHeaders: false, omittedFooters: false, omittedComments: false,
    ...overrides
  };
}

const build = (overrides = {}) => buildCanonicalDocxImport({
  projectId, documentId: sourceDocumentId, revision, bookId, bookRevision,
  source: source(), document,
  ...overrides
});

test('adapta un DOCX completo a un libro canónico de un documento', () => {
  const result = build();
  assert.equal(result.status, 'complete');
  assert.equal(result.result.book.status, 'complete');
  assert.equal(result.result.book.integrity.documentCount, 1);
  assert.equal(result.result.document.identity.documentId, derivedId);
  assert.equal(result.result.document.text, text);
  assert.equal(result.result.source.sourceFormat, 'docx');
});

test('preserva párrafos, sus rangos UTF-16 y el orden original', () => {
  const result = build();
  assert.deepEqual(result.result.paragraphs.map(item => item.excerpt), paragraphTexts);
  assert.deepEqual(result.result.paragraphs.map(item => item.startUtf16), starts);
  assert.deepEqual(result.result.paragraphs.map(item => item.endUtf16), ends);
});

test('preserva tabla, fila, celda y estilo sin aplanar el locator', () => {
  const result = build();
  const cell = result.result.paragraphs[2];
  assert.equal(cell.container, 'table-cell');
  assert.equal(cell.tableIndex, 0);
  assert.equal(cell.rowIndex, 0);
  assert.equal(cell.cellIndex, 1);
  assert.equal(cell.styleName, 'Table Text');
});

test('expone títulos de estilo como candidatos y no como capítulos confirmados', () => {
  const result = build();
  assert.equal(result.result.headingCandidates.length, 1);
  assert.equal(result.result.headingCandidates[0].status, 'style-backed-candidate');
  assert.equal(result.result.headingCandidates[0].candidateIndex, 0);
  assert.equal(result.result.headingCandidates[0].paragraphIndex, 0);
  assert.equal(result.result.headingCandidates[0].title, 'Heading One');
  assert.equal(result.result.headingCandidates[0].readerSpanStartUtf16, 0);
  assert.equal(result.result.headingCandidates[0].readerSpanEndUtf16, text.length);
  assert.equal(result.result.book.structure.nodes.some(node => node.kind === 'chapter'), false);
});


function twoHeadingSource() {
  const altered = source();
  altered.paragraphs[1] = {
    ...altered.paragraphs[1], styleId: 'Heading2', styleName: 'Heading 2', headingLevel: 2
  };
  altered.sourceReferences[1] = {
    ...altered.sourceReferences[1], styleId: 'Heading2'
  };
  altered.chapters = [
    { index: 0, title: paragraphTexts[0], headingLevel: 1, start: starts[0], end: starts[1], headingParagraphIndex: 0 },
    { index: 1, title: paragraphTexts[1], headingLevel: 2, start: starts[1], end: text.length, headingParagraphIndex: 1 }
  ];
  return altered;
}

test('preserva intervalos de lectura por encabezado sin convertirlos en capítulos', () => {
  const result = build({ source: twoHeadingSource() });
  assert.equal(result.status, 'complete');
  assert.deepEqual(result.result.headingCandidates.map(item => ({
    candidateIndex: item.candidateIndex,
    paragraphIndex: item.paragraphIndex,
    headingLevel: item.headingLevel,
    startUtf16: item.startUtf16,
    endUtf16: item.endUtf16,
    readerSpanStartUtf16: item.readerSpanStartUtf16,
    readerSpanEndUtf16: item.readerSpanEndUtf16
  })), [
    {
      candidateIndex: 0, paragraphIndex: 0, headingLevel: 1,
      startUtf16: starts[0], endUtf16: ends[0],
      readerSpanStartUtf16: starts[0], readerSpanEndUtf16: starts[1]
    },
    {
      candidateIndex: 1, paragraphIndex: 1, headingLevel: 2,
      startUtf16: starts[1], endUtf16: ends[1],
      readerSpanStartUtf16: starts[1], readerSpanEndUtf16: text.length
    }
  ]);
  assert.equal(result.result.book.structure.nodes.some(node => node.kind === 'chapter'), false);
});

test('rechaza intervalos DOCX que no terminan en el siguiente encabezado', () => {
  const altered = twoHeadingSource();
  altered.chapters[0] = { ...altered.chapters[0], end: starts[1] - 1 };
  const result = build({ source: altered });
  assert.equal(result.status, 'rejected');
  assert.equal(result.error.code, 'docx-heading-scope-mismatch');
});

test('rechaza títulos candidatos distintos del párrafo fuente', () => {
  const altered = twoHeadingSource();
  altered.chapters[0] = { ...altered.chapters[0], title: 'Invented heading' };
  const result = build({ source: altered });
  assert.equal(result.status, 'rejected');
  assert.equal(result.error.code, 'docx-heading-scope-mismatch');
});

test('rechaza candidatos de encabezado omitidos en los metadatos del lector', () => {
  const altered = twoHeadingSource();
  altered.chapters = [altered.chapters[0]];
  const result = build({ source: altered });
  assert.equal(result.status, 'rejected');
  assert.equal(result.error.code, 'docx-heading-scope-mismatch');
});

test('acepta la cobertura fallback sin fabricar candidatos cuando no hay estilos de encabezado', () => {
  const altered = source();
  altered.paragraphs = altered.paragraphs.map(paragraph => {
    const { headingLevel, ...rest } = paragraph;
    if (paragraph.index !== 0) return rest;
    const { styleId, styleName, ...withoutHeadingStyle } = rest;
    return withoutHeadingStyle;
  });
  const { styleId: omittedStyleId, ...referenceWithoutHeadingStyle } = altered.sourceReferences[0];
  altered.sourceReferences[0] = referenceWithoutHeadingStyle;
  altered.chapters = [{
    index: 0, title: 'A DOCX Novel', headingLevel: 0,
    start: 0, end: text.length, headingParagraphIndex: 0
  }];
  const result = build({ source: altered });
  assert.equal(result.status, 'complete');
  assert.equal(result.result.headingCandidates.length, 0);
  assert.equal(result.result.book.structure.nodes.some(node => node.kind === 'chapter'), false);
});

test('conserva referencias OOXML y sus offsets de marcado UTF-16', () => {
  const result = build();
  assert.equal(result.result.sourceReferences.length, 3);
  assert.equal(result.result.sourceReferences[2].archivePath, 'custom/main-document.xml');
  assert.equal(result.result.sourceReferences[2].excerpt, 'Cell value');
  assert.equal(result.result.sourceReferences[2].markupOffsetUnit, 'utf16');
});

test('conserva saltos de página explícitos sin inventar números de página', () => {
  const result = build();
  assert.equal(result.result.pageBreaks.length, 1);
  assert.equal(result.result.pageBreaks[0].textOffsetUtf16, starts[1] + 6);
  assert.equal(result.result.pageBreaks[0].kind, 'explicit-page-break');
  assert.equal('pageNumber' in result.result.pageBreaks[0], false);
});

test('separa los bytes comprimidos del DOCX y los bytes UTF-8 derivados', () => {
  const result = build();
  assert.equal(result.result.source.byteLength, 54_321);
  assert.equal(result.result.document.source.byteLength, Buffer.byteLength(text));
  assert.notEqual(result.result.source.byteLength, result.result.document.source.byteLength);
});

test('omitir notas, encabezados, pies o comentarios propaga estado parcial al libro', () => {
  const result = build({ source: source({ omittedFootnotes: true, omittedHeaders: true }) });
  assert.equal(result.status, 'partial');
  assert.equal(result.result.book.status, 'partial');
  assert.equal(result.result.schemaVersion, '1.1.0');
  assert.equal(result.result.omitted.footnotes, true);
  assert.equal(result.result.omitted.headers, true);
  assert.equal(result.result.auxiliaryCoverage.footnotes, 'omitted');
  assert.equal(result.result.auxiliaryCoverage.headers, 'omitted');
  assert.equal(result.result.auxiliaryCoverage.endnotes, 'not-reported');
  assert.equal(result.result.auxiliaryCoverage.footers, 'not-reported');
  assert.equal(result.result.auxiliaryCoverage.comments, 'not-reported');
  assert.equal(result.result.warnings.length, 2);
});
const auxiliaryOmissionCases = [
  { kind: 'footnotes', sourceFlag: 'omittedFootnotes' },
  { kind: 'endnotes', sourceFlag: 'omittedEndnotes' },
  { kind: 'headers', sourceFlag: 'omittedHeaders' },
  { kind: 'footers', sourceFlag: 'omittedFooters' },
  { kind: 'comments', sourceFlag: 'omittedComments' }
];
for (const { kind, sourceFlag } of auxiliaryOmissionCases) {
  test(`registra la omisión auxiliar ${kind} sin contaminar las demás categorías`, () => {
    const result = build({ source: source({ [sourceFlag]: true }) });
    const expected = Object.fromEntries(auxiliaryOmissionCases.map(({ kind: key }) => [
      key, key === kind ? 'omitted' : 'not-reported'
    ]));
    assert.equal(result.status, 'partial');
    assert.equal(result.result.book.status, 'partial');
    assert.equal(result.result.omitted[kind], true);
    assert.deepEqual(result.result.auxiliaryCoverage, expected);
    assert.equal(result.result.warnings.length, 1);
  });
}
test('un DOCX sin omisiones mantiene cobertura no reportada, no ausencia demostrada', () => {
  const result = build();
  assert.equal(result.status, 'complete');
  assert.deepEqual(result.result.auxiliaryCoverage, {
    footnotes: 'not-reported', endnotes: 'not-reported', headers: 'not-reported',
    footers: 'not-reported', comments: 'not-reported'
  });
});

test('rechaza modelos derivados de otro proyecto, documento o revisión', () => {
  const wrong = makeDocument(text, derivedId, revision + 1);
  const result = build({ document: wrong });
  assert.equal(result.status, 'rejected');
  assert.equal(result.error.code, 'docx-canonical-document-mismatch');
});

test('rechaza modelos derivados que no usan UTF-8 sin BOM', () => {
  const wrong = { ...document, source: { ...document.source, encoding: 'utf-16le' } };
  const result = build({ document: wrong });
  assert.equal(result.status, 'rejected');
  assert.equal(result.error.code, 'docx-canonical-document-mismatch');
});

test('rechaza cuando el texto derivado no coincide con el cuerpo DOCX', () => {
  const wrong = makeDocument('a different document');
  const result = build({ document: wrong });
  assert.equal(result.status, 'rejected');
  assert.equal(result.error.code, 'docx-canonical-document-mismatch');
});

test('rechaza rango de párrafo cuyo extracto no coincide', () => {
  const altered = source();
  altered.paragraphs[1] = { ...altered.paragraphs[1], text: 'not source' };
  const result = build({ source: altered });
  assert.equal(result.status, 'rejected');
  assert.equal(result.error.code, 'invalid-docx-paragraph');
});

test('rechaza huecos de texto entre párrafos que no sean el separador del lector', () => {
  const altered = source();
  const firstText = paragraphTexts[0];
  const secondText = paragraphTexts[1];
  const thirdText = paragraphTexts[2];
  const secondStart = firstText.length + 2;
  const thirdStart = secondStart + secondText.length + 2;
  altered.text = `${firstText}\nX${secondText}\n\n${thirdText}`;
  altered.paragraphs = [
    { ...altered.paragraphs[0], start: 0, end: firstText.length },
    { ...altered.paragraphs[1], start: secondStart, end: secondStart + secondText.length },
    { ...altered.paragraphs[2], start: thirdStart, end: altered.text.length }
  ];
  altered.sourceReferences = altered.paragraphs.map((paragraph) => ({
    start: paragraph.start, end: paragraph.end, archivePath: 'custom/main-document.xml',
    paragraphIndex: paragraph.index, ...(paragraph.styleId ? { styleId: paragraph.styleId } : {}),
    container: paragraph.container, markupStart: paragraph.markupStart, markupEnd: paragraph.markupEnd
  }));
  const result = build({ source: altered, document: makeDocument(altered.text) });
  assert.equal(result.status, 'rejected');
  assert.equal(result.error.code, 'unexpected-docx-paragraph-gap');
});

test('rechaza referencias de origen duplicadas o distintas del párrafo', () => {
  const altered = source();
  altered.sourceReferences[1] = { ...altered.sourceReferences[1], paragraphIndex: 0 };
  const result = build({ source: altered });
  assert.equal(result.status, 'rejected');
  assert.equal(result.error.code, 'docx-source-reference-mismatch');
});

test('rechaza referencias incompletas', () => {
  const altered = source();
  altered.sourceReferences = altered.sourceReferences.slice(0, 2);
  const result = build({ source: altered });
  assert.equal(result.status, 'rejected');
  assert.equal(result.error.code, 'invalid-docx-text-source');
});

test('rechaza índices repetidos de párrafo', () => {
  const altered = source();
  altered.paragraphs[1] = { ...altered.paragraphs[1], index: 0 };
  const result = build({ source: altered });
  assert.equal(result.status, 'rejected');
  assert.equal(result.error.code, 'duplicate-docx-paragraph-index');
});

test('rechaza metadatos de tabla ausentes en un párrafo de celda', () => {
  const altered = source();
  altered.paragraphs[2] = { ...altered.paragraphs[2], cellIndex: undefined };
  const result = build({ source: altered });
  assert.equal(result.status, 'rejected');
  assert.equal(result.error.code, 'invalid-docx-paragraph');
});

test('rechaza un salto de página que no pertenece al rango de su párrafo', () => {
  const altered = source();
  altered.pageBreaks = [{ ...altered.pageBreaks[0], textOffset: 0 }];
  const result = build({ source: altered });
  assert.equal(result.status, 'rejected');
  assert.equal(result.error.code, 'docx-page-break-outside-paragraph');
});

test('rechaza snapshots DOCX con texto fuente de sustituto aislado', () => {
  const altered = source({ text: 'bad \ud800 text' });
  const result = build({ source: altered });
  assert.equal(result.status, 'rejected');
  assert.equal(result.error.code, 'invalid-docx-text-source');
});

test('rechaza estructuras internas de documento malformadas sin lanzar', () => {
  const result = build({ document: { text } });
  assert.equal(result.status, 'rejected');
  assert.equal(result.error.code, 'invalid-docx-document-input');
});

test('crea ID determinista y rechaza una identidad vacía', () => {
  assert.equal(createCanonicalDocxDocumentId(sourceDocumentId), derivedId);
  assert.throws(() => createCanonicalDocxDocumentId(''), /identidad/u);
});

test('congela la salida e incluye referencias compactas en el modelo del libro', () => {
  const result = build();
  assert.equal(Object.isFrozen(result.result), true);
  assert.equal(Object.isFrozen(result.result.paragraphs), true);
  assert.equal(Object.isFrozen(result.result.sourceReferences), true);
  const node = result.result.book.structure.nodes.find(item => item.kind === 'document');
  assert.equal(node.documentRef.documentId, derivedId);
  assert.equal('text' in node, false);
});