import test from 'node:test';
import assert from 'node:assert/strict';
import { buildCanonicalBookModel } from '../dist/canonical-book-model.js';

const projectId = 'project-alpha';
function makeDocument(documentId, content, revision = 1, project = projectId) {
  const bytes = Buffer.byteLength(content, 'utf8');
  const rootId = \`document/\${project.length}:\${project}/\${documentId.length}:\${documentId}/r\${revision}\`;
  return Object.freeze({
    schemaVersion: '1.0.0', contractVersion: '1.0.0', engineVersion: '0.1.0', status: 'complete',
    identity: Object.freeze({ projectId: project, documentId, revision }),
    source: Object.freeze({
      fileName: \`\${documentId}.txt\`, sourceFormat: 'txt', encoding: 'utf-8', bom: 'none',
      byteLength: bytes, textLengthUtf16: content.length, lineCount: content.split(/\r\n|\r|\n/u).length,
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
      nodes: Object.freeze([Object.freeze({ id: rootId, kind: 'document', order: 0, childIds: Object.freeze([]), sourceRange: { startUtf16: 0, endUtf16: content.length } })]),
      readingOrder: Object.freeze([])
    }),
    integrity: Object.freeze({ reconstructionExact: true, coveredUnitsUtf16: content.length, uncoveredUnitsUtf16: 0,
      nodeCount: 1, blockCount: 0, separatorCount: 0, listItemCount: 0 }),
    issues: Object.freeze([]), omittedIssues: 0,
    provenance: Object.freeze({ reader: 'readTextDocument', segmenter: 'segmentTextDocument', segmenterVersion: '0.1.0' })
  });
}

const docA = makeDocument('doc-a', '# First\n\nText A.\n');
const docB = makeDocument('doc-b', '# Second\n\nText B.\n');
const docC = makeDocument('doc-c', 'Loose appendix.\n');

function container(id, kind, title, order, documentId, parentId) {
  return {
    id, kind, title, order,
    ...(parentId ? { parentId } : {}),
    provenance: {
      type: 'source-metadata', documentId,
      locator: \`epub:toc/\${id}\`
    }
  };
}

function build(overrides = {}) {
  return buildCanonicalBookModel({
    projectId, bookId: 'book-1', revision: 2, title: 'A Book',
    containers: [
      container('vol-1', 'volume', 'Volume I', 0, 'doc-a'),
      container('part-1', 'part', 'Part One', 0, 'doc-a', 'vol-1'),
      container('chapter-1', 'chapter', 'Chapter 1', 0, 'doc-a', 'part-1'),
      container('chapter-2', 'chapter', 'Chapter 2', 1, 'doc-b', 'part-1')
    ],
    documents: [
      { model: docA, order: 0, parentId: 'chapter-1' },
      { model: docB, order: 0, parentId: 'chapter-2' },
      { model: docC, order: 1 }
    ],
    ...overrides
  });
}

test('compone libro, volumen, parte, capítulos y documentos en preorden', () => {
  const result = build();
  assert.equal(result.status, 'complete');
  assert.equal(result.model.structure.nodes[0].kind, 'book');
  assert.deepEqual(result.model.structure.nodes.map(node => node.kind), [
    'book', 'volume', 'part', 'chapter', 'document', 'chapter', 'document', 'document'
  ]);
  assert.deepEqual(result.model.structure.readingOrder.map(id => result.model.structure.nodes.find(n => n.id === id).documentRef.documentId), [
    'doc-a', 'doc-b', 'doc-c'
  ]);
});

test('ordena por índices editoriales explícitos y no por el orden del arreglo de entrada', () => {
  const first = build();
  const shuffled = build({
    documents: [
      { model: docC, order: 1 },
      { model: docB, order: 0, parentId: 'chapter-2' },
      { model: docA, order: 0, parentId: 'chapter-1' }
    ],
    containers: [
      container('chapter-2', 'chapter', 'Chapter 2', 1, 'doc-b', 'part-1'),
      container('part-1', 'part', 'Part One', 0, 'doc-a', 'vol-1'),
      container('chapter-1', 'chapter', 'Chapter 1', 0, 'doc-a', 'part-1'),
      container('vol-1', 'volume', 'Volume I', 0, 'doc-a')
    ]
  });
  assert.equal(shuffled.status, 'complete');
  assert.deepEqual(shuffled.model.structure.nodes.map(node => node.id), first.model.structure.nodes.map(node => node.id));
});

test('incluye procedencia declarada para cada contenedor', () => {
  const result = build();
  const chapters = result.model.structure.nodes.filter(node => node.kind === 'chapter');
  assert.equal(chapters.length, 2);
  assert.ok(chapters.every(node => node.provenance.type === 'source-metadata'));
  assert.ok(chapters.every(node => node.provenance.locator.startsWith('epub:toc/')));
});

test('conserva evidencia literal cuando la agrupación señala un rango fuente', () => {
  const startUtf16 = docA.text.indexOf('First');
  const result = build({
    containers: [{
      ...container('chapter-evidenced', 'chapter', 'First', 0, 'doc-a'),
      provenance: {
        type: 'source-metadata', documentId: 'doc-a', locator: 'toc#chapter-1',
        evidence: { documentId: 'doc-a', startUtf16, endUtf16: startUtf16 + 5, excerpt: 'First' }
      }
    }],
    documents: [{ model: docA, order: 0, parentId: 'chapter-evidenced' }]
  });
  assert.equal(result.status, 'complete');
  const chapter = result.model.structure.nodes.find(node => node.kind === 'chapter');
  assert.equal(chapter.provenance.evidence.excerpt, 'First');
});

test('rechaza evidencia de contenedor que no coincide con el texto fuente', () => {
  const result = build({
    containers: [{
      ...container('chapter-1', 'chapter', 'Chapter 1', 0, 'doc-a'),
      provenance: {
        type: 'source-metadata', documentId: 'doc-a', locator: 'toc#1',
        evidence: { documentId: 'doc-a', startUtf16: 0, endUtf16: 7, excerpt: 'bogus!!' }
      }
    }],
    documents: [{ model: docA, order: 0, parentId: 'chapter-1' }]
  });
  assert.equal(result.status, 'rejected');
  assert.equal(result.error.code, 'invalid-book-container-provenance');
});

test('rechaza documentos de otro proyecto', () => {
  const other = makeDocument('other-doc', 'Text', 1, 'other-project');
  const result = build({ containers: [], documents: [{ model: other, order: 0 }] });
  assert.equal(result.status, 'rejected');
  assert.equal(result.error.code, 'cross-project-document');
});

test('rechaza el mismo documento repetido en el libro', () => {
  const result = build({ containers: [], documents: [{ model: docA, order: 0 }, { model: docA, order: 1 }] });
  assert.equal(result.status, 'rejected');
  assert.equal(result.error.code, 'duplicate-book-document');
});

test('rechaza contenedores sin procedencia', () => {
  const result = build({ containers: [{ id: 'chapter', kind: 'chapter', title: 'Chapter', order: 0 }], documents: [{ model: docA, order: 0 }] });
  assert.equal(result.status, 'rejected');
  assert.equal(result.error.code, 'invalid-book-container-provenance');
});

test('rechaza contenedor con referencia a documento inexistente', () => {
  const result = build({ containers: [container('chapter', 'chapter', 'Chapter', 0, 'missing-doc')], documents: [{ model: docA, order: 0 }] });
  assert.equal(result.status, 'rejected');
  assert.equal(result.error.code, 'invalid-book-container-provenance');
});

test('rechaza jerarquía inválida como volumen dentro de capítulo', () => {
  const result = build({
    containers: [
      container('chapter', 'chapter', 'Chapter', 0, 'doc-a'),
      container('volume', 'volume', 'Volume', 0, 'doc-a', 'chapter')
    ],
    documents: [{ model: docA, order: 0, parentId: 'chapter' }]
  });
  assert.equal(result.status, 'rejected');
  assert.equal(result.error.code, 'invalid-book-container-hierarchy');
});

test('rechaza documento con contenedor padre inexistente', () => {
  const result = build({
    containers: [],
    documents: [{ model: docA, order: 0, parentId: 'missing-parent' }]
  });
  assert.equal(result.status, 'rejected');
  assert.equal(result.error.code, 'missing-book-document-parent');
});

test('rechaza órdenes hermanos duplicados', () => {
  const result = build({ containers: [], documents: [{ model: docA, order: 0 }, { model: docB, order: 0 }] });
  assert.equal(result.status, 'rejected');
  assert.equal(result.error.code, 'duplicate-book-sibling-order');
});

test('rechaza padre de contenedor no existente', () => {
  const result = build({
    containers: [container('chapter', 'chapter', 'Chapter', 0, 'doc-a', 'no-parent')],
    documents: [{ model: docA, order: 0, parentId: 'chapter' }]
  });
  assert.equal(result.status, 'rejected');
  assert.equal(result.error.code, 'missing-book-container-parent');
});

test('rechaza título vacío', () => {
  const result = build({ title: '   ', containers: [], documents: [{ model: docA, order: 0 }] });
  assert.equal(result.status, 'rejected');
  assert.equal(result.error.code, 'invalid-book-title');
});

test('un documento parcial hace parcial el libro sin borrar los demás', () => {
  const partial = { ...docB, status: 'partial' };
  const result = build({ containers: [], documents: [{ model: docA, order: 0 }, { model: partial, order: 1 }] });
  assert.equal(result.status, 'partial');
  assert.equal(result.model.integrity.partialDocuments, 1);
  assert.equal(result.model.integrity.completeDocuments, 1);
});

test('la salida es profundamente inmutable y solo contiene referencias documentales compactas', () => {
  const result = build();
  assert.equal(Object.isFrozen(result.model), true);
  assert.equal(Object.isFrozen(result.model.structure.nodes), true);
  assert.equal(Object.isFrozen(result.model.structure.nodes[0].childIds), true);
  const documentNode = result.model.structure.nodes.find(node => node.kind === 'document');
  assert.equal('text' in documentNode, false);
  assert.equal(Object.isFrozen(documentNode.documentRef), true);
});

test('aisla los identificadores entre libros y revisiones distintas', () => {
  const one = build();
  const two = build({ bookId: 'book-2' });
  const revision = build({ revision: 3 });
  assert.notEqual(one.model.structure.rootId, two.model.structure.rootId);
  assert.notEqual(one.model.structure.rootId, revision.model.structure.rootId);
});

test('rechaza modelo documental cuyo ID raíz no corresponde a su identidad', () => {
  const forged = { ...docA, structure: { ...docA.structure, rootId: 'document/other' } };
  const result = build({ containers: [], documents: [{ model: forged, order: 0 }] });
  assert.equal(result.status, 'rejected');
  assert.equal(result.error.code, 'invalid-book-document-entry');
});

test('rechaza un documento marcado completo con brechas o incidencias', () => {
  const forged = {
    ...docA,
    integrity: { ...docA.integrity, reconstructionExact: false, uncoveredUnitsUtf16: 1, coveredUnitsUtf16: docA.text.length - 1 }
  };
  const result = build({ containers: [], documents: [{ model: forged, order: 0 }] });
  assert.equal(result.status, 'rejected');
  assert.equal(result.error.code, 'invalid-book-document-entry');
});

test('propaga estado parcial por una entrada documental no completa', () => {
  const partial = { ...docB, status: 'partial', integrity: { ...docB.integrity, reconstructionExact: false, uncoveredUnitsUtf16: 2, coveredUnitsUtf16: docB.text.length - 2 } };
  const result = build({ containers: [], documents: [{ model: docA, order: 0 }, { model: partial, order: 1 }] });
  assert.equal(result.status, 'partial');
  assert.equal(result.model.integrity.partialDocuments, 1);
});
