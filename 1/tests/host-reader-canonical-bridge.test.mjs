import test from 'node:test';
import assert from 'node:assert/strict';
import {
  buildCanonicalTextDocumentFromHostReaderOutput,
  buildCanonicalTextBookFromHostReaderOutput,
  HOST_READER_CANONICAL_BRIDGE_VERSION,
  buildCanonicalEpubImportFromHostReader,
  buildCanonicalDocxImportFromHostReader,
  buildCanonicalPdfImportFromHostReader,
  HOST_READER_CANONICAL_OFFSET_SCOPE
} from '../dist/host-reader-canonical-bridge.js';

const json = value => JSON.parse(JSON.stringify(value));

test('convierte TXT/Markdown del anfitrión en un snapshot UTF-8 derivado sin falsificar los bytes originales', () => {
  const text = 'Primera línea.\nLa palabra 😀 conserva dos unidades UTF-16.';
  const hostSource = json({
    fileName: 'novela.txt',
    mediaType: 'text/plain',
    byteLength: 41,
    text
  });
  const result = buildCanonicalTextDocumentFromHostReaderOutput({
    projectId: 'project-text',
    documentId: 'document-text',
    revision: 4,
    source: hostSource
  });

  assert.equal(result.status, 'complete');
  assert.equal(result.source.fileName, 'novela.txt');
  assert.equal(result.source.originalByteLength, 41);
  assert.equal(result.document.text, text);
  assert.equal(result.document.source.encoding, 'utf-8');
  assert.equal(result.document.source.bom, 'none');
  assert.equal(result.document.source.byteLength, new TextEncoder().encode(text).byteLength);
  assert.equal(result.document.source.textLengthUtf16, text.length);
  assert.equal(result.offsetMapScope, HOST_READER_CANONICAL_OFFSET_SCOPE);
  assert.ok(result.warnings.some(item => item.includes('no a los bytes del archivo original')));
  assert.equal(result.document.identity.documentId, 'document-text');
});

test('admite Markdown por mediaType/extensión y rechaza una discrepancia de formato', () => {
  const valid = buildCanonicalTextDocumentFromHostReaderOutput({
    projectId: 'p', documentId: 'md', revision: 1,
    source: { fileName: 'novela.markdown', mediaType: 'text/markdown', byteLength: 8, text: '# Título' }
  });
  assert.equal(valid.status, 'complete');
  assert.equal(valid.document.source.sourceFormat, 'md');

  const invalid = buildCanonicalTextDocumentFromHostReaderOutput({
    projectId: 'p', documentId: 'bad-md', revision: 1,
    source: { fileName: 'novela.txt', mediaType: 'text/markdown', byteLength: 8, text: '# Título' }
  });
  assert.equal(invalid.status, 'rejected');
  assert.equal(invalid.error.code, 'host-text-reader-format-mismatch');
});

test('rechaza UTF-16 malformado y metadatos ambiguos antes de construir el offset map', () => {
  const malformed = buildCanonicalTextDocumentFromHostReaderOutput({
    projectId: 'p', documentId: 'bad-text', revision: 1,
    source: { fileName: 'bad.txt', mediaType: 'text/plain', byteLength: 4, text: 'x\ud800' }
  });
  assert.equal(malformed.status, 'rejected');
  assert.equal(malformed.error.code, 'ill-formed-derived-utf16');

  const mismatch = buildCanonicalTextDocumentFromHostReaderOutput({
    projectId: 'p', documentId: 'bad-size', revision: 1,
    source: { fileName: 'bad.txt', mediaType: 'text/plain', byteLength: -1, text: 'texto' }
  });
  assert.equal(mismatch.status, 'rejected');
  assert.equal(mismatch.error.code, 'invalid-host-text-reader-source');
});

function epubSource(overrides = {}) {
  const text = 'Chapter A\nBody 😀.';
  const bodyStart = text.indexOf('Body');
  return {
    fileName: 'novel.epub',
    mediaType: 'application/epub+zip',
    byteLength: 12_345,
    sourceFormat: 'epub',
    title: 'Novel A',
    language: 'en',
    identifier: 'urn:novel:a',
    text,
    chapters: [{
      spineIndex: 0,
      idref: 'chapter-a-ref',
      manifestId: 'chapter-a',
      href: 'Text/a.xhtml',
      archivePath: 'OPS/Text/a.xhtml',
      mediaType: 'application/xhtml+xml',
      title: 'Chapter A',
      start: 0,
      end: text.length,
      text,
      paragraphCount: 2
    }],
    sourceReferences: [{
      start: bodyStart,
      end: text.length,
      archivePath: 'OPS/Text/a.xhtml',
      spineIndex: 0,
      elementId: 'body-a',
      blockKind: 'p',
      markupStart: 40,
      markupEnd: 72
    }],
    pageBreaks: [],
    omittedNonlinearSpineItems: 0,
    ...overrides
  };
}

test('adapta la salida EPUB serializada conservando spine, referencias y offsets locales', () => {
  const source = json(epubSource());
  const result = buildCanonicalEpubImportFromHostReader({
    projectId: 'project-epub',
    documentId: 'source-epub',
    revision: 2,
    bookId: 'book-epub',
    bookRevision: 1,
    source
  });

  assert.equal(result.status, 'complete');
  assert.equal(result.result.book.integrity.documentCount, 1);
  assert.equal(result.result.documents[0].identity.documentId, 'source-epub:spine:0');
  assert.equal(result.result.documents[0].text, source.text);
  assert.equal(result.result.spineDocuments[0].titleStatus, 'matched-in-text');
  assert.equal(result.result.sourceReferences[0].excerpt, 'Body 😀.');
  assert.equal(result.result.sourceReferences[0].startUtf16, source.text.indexOf('Body'));
  assert.equal(result.result.sourceReferences[0].markupOffsetUnit, 'utf16');
  assert.deepEqual(result.result.book.structure.readingOrder.length, 1);
});

test('propaga como partial los recursos EPUB no lineales que el lector declaró omitidos', () => {
  const result = buildCanonicalEpubImportFromHostReader({
    projectId: 'p', documentId: 'epub', revision: 1, bookId: 'b', bookRevision: 1,
    source: json(epubSource({ omittedNonlinearSpineItems: 2 }))
  });
  assert.equal(result.status, 'partial');
  assert.equal(result.result.book.status, 'partial');
  assert.equal(result.result.omittedNonlinearSpineItems, 2);
  assert.ok(result.result.warnings.some(value => value.includes('no lineales')));
});

test('rechaza una referencia EPUB que no pertenece a la ruta/spine ni a su rango fuente', () => {
  const source = epubSource();
  source.sourceReferences = [{
    ...source.sourceReferences[0],
    archivePath: 'OPS/Text/other.xhtml'
  }];
  const result = buildCanonicalEpubImportFromHostReader({
    projectId: 'p', documentId: 'epub', revision: 1, bookId: 'b', bookRevision: 1,
    source: json(source)
  });
  assert.equal(result.status, 'rejected');
});

function docxSource(overrides = {}) {
  const first = 'Chapter One';
  const second = 'Body paragraph 😀.';
  const text = first + '\n\n' + second;
  const secondStart = text.indexOf(second);
  const paragraphs = [
    {
      index: 0, text: first, start: 0, end: first.length,
      styleId: 'Heading1', styleName: 'Heading 1', headingLevel: 1,
      container: 'body', markupStart: 10, markupEnd: 42
    },
    {
      index: 1, text: second, start: secondStart, end: text.length,
      styleId: 'Normal', styleName: 'Normal',
      container: 'body', markupStart: 43, markupEnd: 95
    }
  ];
  const sourceReferences = paragraphs.map(item => ({
    start: item.start,
    end: item.end,
    archivePath: 'word/document.xml',
    paragraphIndex: item.index,
    ...(item.styleId ? { styleId: item.styleId } : {}),
    container: item.container,
    markupStart: item.markupStart,
    markupEnd: item.markupEnd
  }));
  return {
    fileName: 'novel.docx',
    mediaType: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
    byteLength: 54_321,
    sourceFormat: 'docx',
    title: 'DOCX Novel',
    language: 'en',
    text,
    paragraphs,
    chapters: [{
      index: 0, title: first, headingLevel: 1,
      start: 0, end: text.length, headingParagraphIndex: 0
    }],
    sourceReferences,
    pageBreaks: [],
    omittedFootnotes: false,
    omittedEndnotes: false,
    omittedHeaders: false,
    omittedFooters: false,
    omittedComments: false,
    ...overrides
  };
}

test('adapta la salida DOCX serializada y conserva estilos, referencias y orden de párrafos', () => {
  const source = json(docxSource());
  const result = buildCanonicalDocxImportFromHostReader({
    projectId: 'project-docx',
    documentId: 'source-docx',
    revision: 5,
    bookId: 'book-docx',
    bookRevision: 2,
    source
  });

  assert.equal(result.status, 'complete');
  assert.equal(result.result.document.identity.documentId, 'source-docx:body');
  assert.equal(result.result.document.text, source.text);
  assert.deepEqual(result.result.paragraphs.map(item => item.excerpt), source.paragraphs.map(item => item.text));
  assert.equal(result.result.headingCandidates[0].status, 'style-backed-candidate');
  assert.equal(result.result.headingCandidates.length, 1);
  assert.equal(result.result.source.byteLength, source.byteLength);
  assert.equal(result.result.document.source.byteLength, new TextEncoder().encode(source.text).byteLength);
});

test('DOCX distingue omitted de not-reported y propaga partial sin inventar contenido auxiliar', () => {
  const source = json(docxSource({ omittedFootnotes: true, omittedHeaders: true }));
  const result = buildCanonicalDocxImportFromHostReader({
    projectId: 'p', documentId: 'docx', revision: 1, bookId: 'b', bookRevision: 1, source
  });

  assert.equal(result.status, 'partial');
  assert.equal(result.result.book.status, 'partial');
  assert.deepEqual(result.result.auxiliaryCoverage, {
    footnotes: 'omitted',
    endnotes: 'not-reported',
    headers: 'omitted',
    footers: 'not-reported',
    comments: 'not-reported'
  });
  assert.equal('auxiliaryContent' in result.result, false);
});

test('rechaza referencias DOCX que no coinciden con su párrafo y recurso OOXML', () => {
  const source = docxSource();
  source.sourceReferences[1] = {
    ...source.sourceReferences[1],
    archivePath: 'word/other.xml'
  };
  const result = buildCanonicalDocxImportFromHostReader({
    projectId: 'p', documentId: 'docx', revision: 1, bookId: 'b', bookRevision: 1,
    source: json(source)
  });
  assert.equal(result.status, 'rejected');
});

test('el puente DOCX conserva historias auxiliares después de JSON round-trip', () => {
  const raw = docxSource();
  const paragraph = raw.paragraphs[1];
  const storyText = 'A host-extracted footnote.';
  const sidecar = {
    schemaVersion: '1.0.0',
    readerVersion: 'host-docx/2.1.0',
    categories: {
      footnotes: {
        status: 'extracted',
        omittedCount: 0,
        stories: [{
          id: 'footnote-7',
          order: 0,
          archivePath: 'word/footnotes.xml',
          relationshipId: 'rIdFootnotes',
          status: 'extracted',
          text: storyText,
          blocks: [{
            index: 0, kind: 'paragraph', startUtf16: 0, endUtf16: storyText.length,
            text: storyText, markupStartUtf16: 10, markupEndUtf16: 68
          }],
          anchors: [{
            kind: 'body-reference',
            position: {
              paragraphIndex: paragraph.index,
              textOffsetUtf16: paragraph.start + 5,
              markupOffsetUtf16: 65
            }
          }]
        }]
      },
      endnotes: { status: 'not-present', omittedCount: 0, stories: [] },
      headers: { status: 'not-reported', omittedCount: 0, stories: [] },
      footers: { status: 'not-present', omittedCount: 0, stories: [] },
      comments: { status: 'not-present', omittedCount: 0, stories: [] }
    }
  };
  const source = json(docxSource({ auxiliaryStories: sidecar }));
  const result = buildCanonicalDocxImportFromHostReader({
    projectId: 'project-docx', documentId: 'source-docx', revision: 5,
    bookId: 'book-docx', bookRevision: 2, source
  });

  assert.equal(result.status, 'complete');
  assert.equal(result.result.schemaVersion, '1.2.0');
  assert.equal(result.result.auxiliaryContent.readerVersion, 'host-docx/2.1.0');
  assert.equal(result.result.auxiliaryContent.categories.footnotes.stories[0].text, storyText);
  assert.equal(result.result.document.text, source.text);
  assert.equal(result.result.auxiliaryContent.bodyDocumentId, 'source-docx:body');
});

test('el puente DOCX rechaza sidecars auxiliares adulterados antes de publicarlos', () => {
  const source = docxSource({
    auxiliaryStories: {
      schemaVersion: '1.0.0',
      categories: {
        footnotes: {
          status: 'extracted', omittedCount: 0,
          stories: [{
            id: 'note-1', order: 0, archivePath: 'word/../footnotes.xml',
            status: 'extracted', text: 'Note',
            blocks: [{
              index: 0, kind: 'paragraph', startUtf16: 0, endUtf16: 4,
              text: 'Note', markupStartUtf16: 1, markupEndUtf16: 9
            }],
            anchors: [{
              kind: 'body-reference',
              position: {
                paragraphIndex: 1, textOffsetUtf16: 0, markupOffsetUtf16: 50
              }
            }]
          }]
        },
        endnotes: { status: 'not-present', omittedCount: 0, stories: [] },
        headers: { status: 'not-present', omittedCount: 0, stories: [] },
        footers: { status: 'not-present', omittedCount: 0, stories: [] },
        comments: { status: 'not-present', omittedCount: 0, stories: [] }
      }
    }
  });
  const result = buildCanonicalDocxImportFromHostReader({
    projectId: 'p', documentId: 'docx', revision: 1, bookId: 'b', bookRevision: 1,
    source: json(source)
  });
  assert.equal(result.status, 'rejected');
  assert.equal(result.error.code, 'invalid-docx-auxiliary-story');
});

function pdfSource(overrides = {}) {
  const text = 'Page one 😀.';
  const reference = {
    start: 0, end: text.length, pageNumber: 1, contentObjectNumber: 100,
    sourceKind: 'page-content', x: 72, y: 720, width: 80, height: 12,
    fontSize: 12, lineIndex: 0
  };
  return {
    fileName: 'novel.pdf',
    mediaType: 'application/pdf',
    byteLength: 4096,
    sourceFormat: 'pdf',
    title: 'PDF Novel',
    language: 'en',
    text,
    pages: [{
      pageNumber: 1, width: 612, height: 792, rotation: 0,
      text, start: 0, end: text.length, lineCount: 1, columnEstimate: 1
    }],
    sourceReferences: [reference],
    auxiliaryContent: [{
      kind: 'annotation',
      pageNumber: 1,
      text: 'Note',
      sourceReferences: [{
        ...reference,
        start: 0, end: 4, contentObjectNumber: 700, sourceKind: 'annotation'
      }]
    }],
    navigationReferences: [{
      kind: 'external', pageNumber: 1, annotationObjectNumber: 800,
      uri: 'https://example.invalid/target', rect: [10, 20, 30, 40]
    }],
    outline: [],
    warnings: [],
    partial: false,
    encrypted: false,
    unmappedGlyphs: 0,
    unsupportedStreams: 0,
    ...overrides
  };
}

test('adapta PDF digital conservando página, coordenadas, sidecar, navegación y separando cuerpo/auxiliar', () => {
  const source = json(pdfSource());
  const result = buildCanonicalPdfImportFromHostReader({
    projectId: 'project-pdf',
    documentId: 'source-pdf',
    revision: 3,
    bookId: 'book-pdf',
    bookRevision: 2,
    source
  });

  assert.equal(result.status, 'complete');
  assert.equal(result.result.document.text, source.text);
  assert.equal(result.result.pages[0].pageNumber, 1);
  assert.equal(result.result.textReferences[0].excerpt, source.text);
  assert.equal(result.result.textReferences[0].coordinateSpace, 'pdf-page-user-space');
  assert.equal(result.result.auxiliaryContent[0].text, 'Note');
  assert.equal(result.result.auxiliaryContent[0].sourceReferences[0].startUtf16, 0);
  assert.equal(result.result.document.text.includes('Note'), false);
  assert.equal(result.result.navigationReferences[0].uri, 'https://example.invalid/target');
});

test('rechaza PDF cuando el texto de página no coincide con el texto lineal del lector', () => {
  const source = pdfSource();
  source.pages[0] = { ...source.pages[0], text: 'Different body' };
  const result = buildCanonicalPdfImportFromHostReader({
    projectId: 'p', documentId: 'pdf', revision: 1, bookId: 'b', bookRevision: 1,
    source: json(source)
  });
  assert.equal(result.status, 'rejected');
});

test('rechaza identidades cruzadas y propiedades de entrada no admitidas', () => {
  const source = docxSource();
  const foreignRevision = buildCanonicalPdfImportFromHostReader({
    projectId: 'p', documentId: 'pdf', revision: -1, bookId: 'b', bookRevision: 1,
    source: pdfSource()
  });
  assert.equal(foreignRevision.status, 'rejected');

  const extraField = buildCanonicalTextDocumentFromHostReaderOutput({
    projectId: 'p', documentId: 'd', revision: 1,
    unexpected: true,
    source: { fileName: 'book.txt', mediaType: 'text/plain', byteLength: 5, text: 'hello' }
  });
  assert.equal(extraField.status, 'rejected');
  assert.equal(extraField.error.code, 'invalid-host-text-reader-input');
});


test('compone TXT del anfitrión en libro canónico de un documento sin inventar capítulos', () => {
  const text = '# Capítulo escrito como título\\n\\nPrimera escena.\\n';
  const result = buildCanonicalTextBookFromHostReaderOutput({
    projectId: 'project-text-book',
    documentId: 'document-text-book',
    revision: 6,
    bookId: 'book-text-book',
    bookRevision: 2,
    title: 'Mi novela',
    source: json({
      fileName: 'novela.txt',
      mediaType: 'text/plain',
      byteLength: 52,
      text
    })
  });

  assert.equal(result.status, 'complete');
  assert.equal(HOST_READER_CANONICAL_BRIDGE_VERSION, '1.1.0');
  assert.deepEqual(result.identity, {
    projectId: 'project-text-book',
    documentId: 'document-text-book',
    revision: 6,
    bookId: 'book-text-book',
    bookRevision: 2
  });
  assert.equal(result.source.fileName, 'novela.txt');
  assert.equal(result.document.text, text);
  assert.equal(result.book.identity.bookId, 'book-text-book');
  assert.equal(result.book.identity.revision, 2);
  assert.equal(result.book.title, 'Mi novela');
  assert.equal(result.book.integrity.documentCount, 1);
  assert.deepEqual(result.book.structure.readingOrder.map(id =>
    result.book.structure.nodes.find(node => node.id === id).documentRef.documentId
  ), ['document-text-book']);
  assert.deepEqual(result.book.structure.nodes.map(node => node.kind), ['book', 'document']);
  assert.equal(result.offsetMapScope, 'derived-utf8-text');
});

test('compone Markdown con título de archivo y conserva el texto literal JSON round-trip', () => {
  const source = json({
    fileName: 'apendice.markdown',
    mediaType: 'text/markdown',
    byteLength: 15,
    text: '# Apéndice 😀'
  });
  const result = buildCanonicalTextBookFromHostReaderOutput({
    projectId: 'p-markdown',
    documentId: 'd-markdown',
    revision: 1,
    bookId: 'b-markdown',
    bookRevision: 1,
    source
  });

  assert.equal(result.status, 'complete');
  assert.equal(result.book.title, 'apendice');
  const docNode = result.book.structure.nodes.find(node => node.kind === 'document');
  assert.equal(docNode.title, 'apendice');
  assert.equal(result.document.text, source.text);
});

test('rechaza revisiones de libro o títulos inválidos antes de crear un modelo', () => {
  const source = {
    fileName: 'book.txt', mediaType: 'text/plain', byteLength: 5, text: 'hello'
  };
  const badRevision = buildCanonicalTextBookFromHostReaderOutput({
    projectId: 'p', documentId: 'd', revision: 1,
    bookId: 'b', bookRevision: -1, source
  });
  assert.equal(badRevision.status, 'rejected');
  assert.equal(badRevision.error.code, 'invalid-host-text-book-input');

  const badTitle = buildCanonicalTextBookFromHostReaderOutput({
    projectId: 'p', documentId: 'd', revision: 1,
    bookId: 'b', bookRevision: 1, title: '', source
  });
  assert.equal(badTitle.status, 'rejected');
  assert.equal(badTitle.error.code, 'invalid-host-text-book-input');
});


test('el puente de lector EPUB conserva el sidecar de navegación sin abrir el contenedor', () => {
  const source = json(epubSource({
    navigation: {
      status: 'not-present',
      entries: [],
      omittedEntries: 0
    }
  }));
  const result = buildCanonicalEpubImportFromHostReader({
    projectId: 'p', documentId: 'epub', revision: 1, bookId: 'b', bookRevision: 1,
    source
  });
  assert.equal(result.status, 'complete');
  assert.equal(result.result.navigation.status, 'not-present');
});
