import test from 'node:test';
import assert from 'node:assert/strict';
import { segmentTextDocument } from '../dist/structural-segmenter.js';
import { buildCanonicalTextDocumentModel } from '../dist/canonical-document-model.js';
import { buildCanonicalBookModel } from '../dist/canonical-book-model.js';
import { DEFAULT_CANONICAL_SCRIPT_PROFILE_BLOCKS } from '../dist/canonical-document-script-profile.js';
import {
  profileCanonicalBookScripts as profile,
  DEFAULT_CANONICAL_BOOK_SCRIPT_PROFILE_DOCUMENTS,
  DEFAULT_CANONICAL_BOOK_SCRIPT_PROFILE_BLOCKS,
  DEFAULT_CANONICAL_BOOK_SCRIPT_PROFILE_TEXT_UNITS,
  MAX_CANONICAL_BOOK_SCRIPT_PROFILE_DOCUMENTS,
  MAX_CANONICAL_BOOK_SCRIPT_PROFILE_BLOCKS,
  MAX_CANONICAL_BOOK_SCRIPT_PROFILE_TEXT_UNITS
} from '../dist/canonical-book-script-profile.js';

const projectId = 'project-book';
const bookId = 'book-main';
const bookRevision = 3;

function makeDocument(documentId, text, revision = 1, options = {}) {
  const sourceFormat = options.sourceFormat ?? 'txt';
  const fileName = documentId + '.' + sourceFormat;
  const segmentation = segmentTextDocument({
    projectId, documentId, revision,
    document: { fileName, sourceFormat, text }
  });
  assert.notEqual(segmentation.status, 'rejected');
  const byteLength = Buffer.byteLength(text, 'utf8');
  const document = {
    fileName, sourceFormat, encoding: 'utf-8', bom: 'none',
    byteLength, textLengthUtf16: text.length, text,
    offsetMap: {
      version: 1, encoding: 'utf-8', bomLength: 0, byteLength,
      textLengthUtf16: text.length, checkpointIntervalBytes: 4096,
      checkpoints: [{ byteOffset: 0, utf16Offset: 0 }, { byteOffset: byteLength, utf16Offset: text.length }]
    }
  };
  const result = buildCanonicalTextDocumentModel({
    projectId, documentId, revision, document, segmentation
  });
  assert.notEqual(result.status, 'rejected');
  return result.model;
}

function makeBook(models, options = {}) {
  const chapterId = options.withChapter === false ? undefined : 'chapter-one';
  const containers = chapterId === undefined ? [] : [{
    id: chapterId,
    kind: 'chapter',
    title: 'Chapter One',
    order: 0,
    provenance: {
      type: 'source-metadata',
      documentId: models[0].identity.documentId,
      locator: 'fixture/toc/chapter-one'
    }
  }];
  const documents = models.map((model, index) => ({
    model,
    order: index,
    ...(chapterId === undefined ? {} : { parentId: chapterId }),
    title: 'Document ' + (index + 1)
  }));
  const result = buildCanonicalBookModel({
    projectId, bookId, revision: bookRevision,
    title: 'Multilingual fixture',
    containers, documents
  });
  assert.notEqual(result.status, 'rejected');
  return result.model;
}

function buildInput(texts, options = {}) {
  const docs = texts.map((text, index) => makeDocument('doc-' + (index + 1), text, options.revisions?.[index] ?? 1));
  return { book: makeBook(docs, options), documents: docs };
}

test('perfila todos los documentos y respeta el orden editorial del libro', () => {
  const docs = [
    makeDocument('doc-es', 'Hola mundo.\n\nSegundo párrafo.'),
    makeDocument('doc-ar', 'مرحبا بالعالم.')
  ];
  const book = makeBook(docs);
  const result = profile({ book, documents: [docs[1], docs[0]] });
  assert.equal(result.status, 'complete', JSON.stringify(result));
  assert.deepEqual(result.documents.map(item => item.documentId), ['doc-es', 'doc-ar']);
  assert.equal(result.coverage.bookDocuments, 2);
  assert.equal(result.coverage.profiledDocuments, 2);
  assert.equal(result.coverage.omittedDocuments, 0);
  assert.equal(result.language.tag, 'und');
});

test('agrega escrituras entre capítulos y documentos sin convertirlas en idioma', () => {
  const docs = [
    makeDocument('doc-latin', 'English sentence.'),
    makeDocument('doc-arabic', 'مرحبا بالعالم.'),
    makeDocument('doc-japanese', '日本語かな')
  ];
  const result = profile({ book: makeBook(docs), documents: docs });
  assert.equal(result.writingSystem.status, 'mixed-script');
  assert.ok(result.writingSystem.scripts.some(s => s.code === 'Latn'));
  assert.ok(result.writingSystem.scripts.some(s => s.code === 'Arab'));
  assert.ok(result.writingSystem.scripts.some(s => s.code === 'Hani'));
  assert.ok(result.writingSystem.scripts.some(s => s.code === 'Hira'));
  assert.equal(result.direction.observedFlow, 'mixed');
  assert.equal(result.language.tag, 'und');
  assert.ok(result.documents.every(d => d.profile.language.tag === 'und'));
});

test('acepta directamente la forma de importación plural usada por EPUB', () => {
  const input = buildInput(['First EPUB chapter.', 'Second EPUB chapter.']);
  const adapterLikeResult = {
    schemaVersion: '1.0.0',
    status: 'complete',
    book: input.book,
    documents: input.documents
  };
  const result = profile(adapterLikeResult);
  assert.equal(result.status, 'complete');
  assert.equal(result.documents.length, 2);
});

test('acepta directamente la forma singular usada por DOCX y PDF', () => {
  const doc = makeDocument('doc-single', 'Texto de un documento.');
  const book = makeBook([doc]);
  const adapterLikeDocx = { status: 'complete', book, document: doc, source: { sourceFormat: 'docx' } };
  const adapterLikePdf = { status: 'complete', book, document: doc, source: { sourceFormat: 'pdf' } };
  assert.equal(profile(adapterLikeDocx).status, 'complete');
  assert.equal(profile(adapterLikePdf).status, 'complete');
});

test('acepta la promoción a parcial que el adaptador PDF aplica a la referencia del libro', () => {
  const doc = makeDocument('doc-pdf-partial', 'PDF text with a recoverable warning.');
  const partialBookDocument = structuredClone(doc);
  partialBookDocument.status = 'partial';
  const book = makeBook([partialBookDocument]);
  const adapterResult = {
    status: 'partial',
    book,
    document: doc,
    source: { sourceFormat: 'pdf' }
  };
  const result = profile(adapterResult);
  assert.equal(result.status, 'partial');
  assert.equal(profile({ book, document: doc }).error.code, 'book-document-reference-mismatch');
  assert.equal(result.coverage.sourcePartialDocuments, 1);
  assert.equal(result.coverage.profilePartialDocuments, 0);
  assert.equal(result.documents[0].profile.status, 'complete');
});

test('conserva títulos de libro y documentos en la salida', () => {
  const doc = makeDocument('doc-title', 'Título y texto.');
  const book = makeBook([doc]);
  const result = profile({ book, documents: [doc] });
  assert.equal(result.source.title, 'Multilingual fixture');
  assert.equal(result.documents[0].title, 'Document 1');
  assert.equal(result.documents[0].bookNodeId, book.structure.readingOrder[0]);
  assert.equal(result.documents[0].profile.source.documentId, 'doc-title');
});

test('cuenta cada documento una sola vez aunque el libro tenga contenedores anidados', () => {
  const docs = [makeDocument('doc-one', 'Uno.'), makeDocument('doc-two', 'Two.')];
  const result = profile({ book: makeBook(docs), documents: docs });
  assert.equal(result.coverage.bookDocuments, 2);
  assert.equal(result.coverage.profiledDocuments, 2);
  assert.equal(result.documents.length, 2);
  assert.equal(new Set(result.documents.map(d => d.documentId)).size, 2);
});

test('el presupuesto de documentos omite documentos enteros con razón explícita', () => {
  const input = buildInput(['First text.', 'Second text.', 'Third text.']);
  const result = profile(input, { maxDocuments: 1 });
  assert.equal(result.status, 'partial');
  assert.equal(result.coverage.profiledDocuments, 1);
  assert.equal(result.coverage.omittedDocuments, 2);
  assert.equal(result.omissions.length, 2);
  assert.ok(result.omissions.every(o => o.reason === 'document-budget-exceeded'));
  assert.equal(result.direction.hasUnprocessedDocuments, true);
});

test('el presupuesto global de bloques se comparte entre documentos', () => {
  const input = buildInput(['First paragraph.', 'Second paragraph.']);
  const result = profile(input, { maxTotalBlocks: 1 });
  assert.equal(result.status, 'partial');
  assert.equal(result.coverage.terminalTextBlocks, 2);
  assert.equal(result.coverage.profiledBlocks, 1);
  assert.equal(result.coverage.omittedBlocks, 1);
  assert.equal(result.documents[1].profile.coverage.omittedBlocks, 1);
});

test('el presupuesto global de texto no se reinicia para cada documento', () => {
  const input = buildInput(['abc', 'defgh']);
  const result = profile(input, { maxTotalTextUnits: 3 });
  assert.equal(result.status, 'partial');
  assert.equal(result.coverage.profiledTextUnitsUtf16, 3);
  assert.equal(result.coverage.omittedTextUnitsUtf16, 5);
  assert.equal(result.documents.length, 2);
  assert.equal(result.documents[1].profile.coverage.profiledBlocks, 0);
});

test('marca la primera dirección como observada y no como book-wide si hay documentos omitidos', () => {
  const docs = [makeDocument('doc-first-rtl', 'مرحبا.'), makeDocument('doc-unseen-ltr', 'English.')];
  const result = profile({ book: makeBook(docs), documents: docs }, { maxDocuments: 1 });
  assert.equal(result.direction.firstStrong, 'rtl');
  assert.equal(result.direction.firstStrongScope, 'observed-documents-only');
  assert.equal(result.coverage.omittedDocuments, 1);
});

test('la salida es determinista, inmutable y conserva el aislamiento de revisión', () => {
  const input = buildInput(['First text.', 'مرحبا.']);
  const first = profile(input);
  const second = profile(input);
  assert.deepEqual(first, second);
  assert.equal(Object.isFrozen(first), true);
  assert.equal(Object.isFrozen(first.documents), true);
  assert.equal(Object.isFrozen(first.documents[0]), true);
  assert.equal(Object.isFrozen(first.documents[0].profile), true);
  const otherRevisionDoc = makeDocument('doc-1', 'First text.', 2);
  const otherRevisionBook = makeBook([otherRevisionDoc, input.documents[1]]);
  const otherRevision = profile({ book: otherRevisionBook, documents: [otherRevisionDoc, input.documents[1]] });
  assert.equal(otherRevision.documents[0].revision, 2);
  assert.notEqual(first.documents[0].revision, otherRevision.documents[0].revision);
});

test('acumula unidades realmente no cubiertas sin confundirlas con bloques omitidos por presupuesto', () => {
  const doc = structuredClone(makeDocument('doc-uncovered', 'Coverage first.\n\nCoverage last.'));
  const secondParagraph = doc.structure.nodes.find(node =>
    node.kind === 'paragraph' && node.sourceRange.startUtf16 > 0
  );
  const root = doc.structure.nodes[0];
  root.childIds = root.childIds.filter(id => id !== secondParagraph.id);
  doc.structure.nodes = doc.structure.nodes.filter(node => node.id !== secondParagraph.id);
  doc.structure.readingOrder = doc.structure.readingOrder.filter(id => id !== secondParagraph.id);
  doc.integrity.nodeCount--;
  doc.integrity.blockCount--;
  doc.integrity.coveredUnitsUtf16 = doc.structure.nodes
    .filter(node => node.kind !== 'document')
    .reduce((total, node) => total + node.sourceRange.endUtf16 - node.sourceRange.startUtf16, 0);
  doc.integrity.uncoveredUnitsUtf16 = doc.text.length - doc.integrity.coveredUnitsUtf16;
  doc.integrity.reconstructionExact = false;
  doc.status = 'partial';
  const result = profile({ book: makeBook([doc]), documents: [doc] });
  assert.equal(result.status, 'partial');
  assert.ok(result.coverage.uncoveredSourceUnitsUtf16 > 0);
  assert.equal(result.coverage.omittedBlocks, 0);
});

test('una revisión parcial de un documento se refleja sin alterar la fuente', () => {
  const doc = structuredClone(makeDocument('doc-partial', 'Partial text.'));
  doc.status = 'partial';
  const result = profile({ book: makeBook([doc]), documents: [doc] });
  assert.equal(result.status, 'partial');
  assert.equal(result.coverage.sourcePartialDocuments, 1);
  assert.equal(result.documents[0].profile.status, 'partial');
});

test('una estructura de libro parcial sigue siendo parcial aunque todos los documentos se perfilaran', () => {
  const doc = makeDocument('doc-book-partial', 'Book text.');
  const book = structuredClone(makeBook([doc]));
  book.status = 'partial';
  const result = profile({ book, documents: [doc] });
  assert.equal(result.status, 'partial');
  assert.equal(result.coverage.documentCoverageComplete, true);
  assert.equal(result.coverage.structuralCoverageComplete, false);
});

test('reporta documentos con escritura desconocida sin asignar una etiqueta de idioma', () => {
  const doc = makeDocument('doc-unknown', 'ሰላም');
  const result = profile({ book: makeBook([doc]), documents: [doc] });
  assert.equal(result.writingSystem.status, 'unclassified');
  assert.equal(result.writingSystem.unclassifiedLetterCount, 3);
  assert.equal(result.direction.observedFlow, 'unclassified');
  assert.equal(result.language.tag, 'und');
});

test('distingue escritura conocida y letras de escritura no clasificada en el agregado', () => {
  const doc = makeDocument('doc-script-mixture', 'Aሰ');
  const result = profile({ book: makeBook([doc]), documents: [doc] });
  assert.equal(result.status, 'complete');
  assert.equal(result.writingSystem.status, 'mixed-script');
  assert.equal(result.writingSystem.scripts.length, 1);
  assert.equal(result.writingSystem.unclassifiedLetterCount, 1);
  assert.equal(result.direction.observedFlow, 'partially-determined');
  assert.equal(result.writingSystem.documentsWithIncompleteLetterCoverage, 0);
});

test('no afirma ausencia de letras cuando hay bloques no examinados', () => {
  const input = buildInput(['12345']);
  const result = profile(input, { maxTotalBlocks: 0 });
  assert.equal(result.status, 'partial');
  assert.equal(result.writingSystem.status, 'not-profiled');
  assert.equal(result.writingSystem.coverageComplete, false);
  assert.equal(result.direction.observedFlow, 'partially-determined');
});

test('no cuenta documentos sin letras si su perfil quedó incompleto', () => {
  const input = buildInput(['12345']);
  const result = profile(input, { maxTotalTextUnits: 0 });
  assert.equal(result.coverage.profiledDocuments, 1);
  assert.equal(result.writingSystem.documentsWithoutLetters, 0);
  assert.equal(result.writingSystem.documentsWithIncompleteLetterCoverage, 1);
});

test('rechaza un documento de otro proyecto', () => {
  const doc = makeDocument('doc-other-project', 'Wrong project.');
  const book = makeBook([doc]);
  const other = structuredClone(doc);
  other.identity.projectId = 'other-project';
  const result = profile({ book, documents: [other] });
  assert.equal(result.status, 'rejected');
  assert.equal(result.error.code, 'book-document-reference-mismatch');
});

test('rechaza un documento con una revisión distinta a la referencia del libro', () => {
  const doc = makeDocument('doc-revision', 'Revision.');
  const book = makeBook([doc]);
  const other = structuredClone(doc);
  other.identity.revision++;
  const result = profile({ book, documents: [other] });
  assert.equal(result.status, 'rejected');
  assert.equal(result.error.code, 'book-document-reference-mismatch');
});

test('rechaza documentos ausentes, duplicados o que no pertenecen al libro', () => {
  const docs = [makeDocument('doc-a', 'A text.'), makeDocument('doc-b', 'B text.')];
  const book = makeBook(docs);
  assert.equal(profile({ book, documents: [docs[0]] }).error.code, 'book-document-set-mismatch');
  assert.equal(profile({ book, documents: [docs[0], docs[0]] }).error.code, 'duplicate-book-document');
  const foreign = makeDocument('doc-c', 'Foreign.');
  assert.equal(profile({ book, documents: [docs[0], foreign] }).error.code, 'unreferenced-book-document');
});

test('rechaza versiones de libro, referencias y orden de lectura manipulados', () => {
  const doc = makeDocument('doc-corrupt', 'Canonical.');
  const wrongVersion = structuredClone(makeBook([doc]));
  wrongVersion.schemaVersion = '8.0.0';
  assert.equal(profile({ book: wrongVersion, documents: [doc] }).error.code, 'invalid-canonical-book');

  const wrongReference = structuredClone(makeBook([doc]));
  const docNode = wrongReference.structure.nodes.find(n => n.kind === 'document');
  docNode.documentRef.revision++;
  assert.equal(profile({ book: wrongReference, documents: [doc] }).error.code, 'book-document-reference-mismatch');

  const secondDoc = makeDocument('doc-corrupt-second', 'Second document.');
  const wrongOrder = structuredClone(makeBook([doc, secondDoc]));
  wrongOrder.structure.readingOrder.reverse();
  assert.equal(profile({ book: wrongOrder, documents: [doc, secondDoc] }).error.code, 'invalid-canonical-book-reading-order');
});

test('rechaza nodos huérfanos, contenedores inválidos y métricas manipuladas', () => {
  const doc = makeDocument('doc-tree', 'Tree.');
  const orphan = structuredClone(makeBook([doc]));
  orphan.structure.nodes.push({
    id: 'orphan', kind: 'chapter', order: 99, childIds: [], title: 'Orphan'
  });
  orphan.integrity.nodeCount++;
  orphan.integrity.containerCount++;
  assert.equal(profile({ book: orphan, documents: [doc] }).error.code, 'orphan-canonical-book-node');

  const wrongCount = structuredClone(makeBook([doc]));
  wrongCount.integrity.documentCount++;
  assert.equal(profile({ book: wrongCount, documents: [doc] }).error.code, 'invalid-canonical-book');
});

test('rechaza texto fuente malformado durante el perfil profundo', () => {
  const valid = makeDocument('doc-malformed', 'Valid.');
  const book = makeBook([valid]);
  const malformed = structuredClone(valid);
  malformed.text = '\uD800abcde';
  const result = profile({ book, documents: [malformed] });
  assert.equal(result.status, 'rejected');
  assert.equal(result.error.code, 'canonical-document-profile-rejected');
});

test('valida límites y no permite superar los máximos', () => {
  const input = buildInput(['Limits.']);
  assert.equal(profile(input, null).error.code, 'invalid-book-profile-limits');
  assert.equal(profile(input, { maxDocuments: -1 }).error.code, 'invalid-book-profile-limits');
  assert.equal(profile(input, { maxDocuments: MAX_CANONICAL_BOOK_SCRIPT_PROFILE_DOCUMENTS + 1 }).error.code, 'invalid-book-profile-limits');
  assert.equal(profile(input, { maxTotalBlocks: MAX_CANONICAL_BOOK_SCRIPT_PROFILE_BLOCKS + 1 }).error.code, 'invalid-book-profile-limits');
  assert.equal(profile(input, { maxTotalTextUnits: MAX_CANONICAL_BOOK_SCRIPT_PROFILE_TEXT_UNITS + 1 }).error.code, 'invalid-book-profile-limits');
});

test('expone los presupuestos predeterminados de forma estable', () => {
  assert.equal(DEFAULT_CANONICAL_BOOK_SCRIPT_PROFILE_DOCUMENTS, 2_000);
  assert.equal(DEFAULT_CANONICAL_BOOK_SCRIPT_PROFILE_BLOCKS, DEFAULT_CANONICAL_SCRIPT_PROFILE_BLOCKS);
  assert.equal(DEFAULT_CANONICAL_BOOK_SCRIPT_PROFILE_TEXT_UNITS, 64 * 1024 * 1024);
});
