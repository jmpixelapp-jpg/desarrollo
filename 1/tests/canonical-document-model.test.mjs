import test from 'node:test';
import assert from 'node:assert/strict';
import { buildCanonicalTextDocumentModel } from '../dist/canonical-document-model.js';

const projectId = 'project-1';
const documentId = 'document-1';
const revision = 4;
const text = '# Intro\n\nFirst line.\n\n- red\n- blue\n';
const at = (needle) => text.indexOf(needle);
function fixture(overrides = {}) {
  const byteLength = Buffer.byteLength(text, 'utf8');
  const document = {
    fileName: 'book.md', sourceFormat: 'md', encoding: 'utf-8', bom: 'none',
    byteLength, textLengthUtf16: text.length, text,
    offsetMap: {
      version: 1, encoding: 'utf-8', bomLength: 0, byteLength,
      textLengthUtf16: text.length, checkpointIntervalBytes: 4096,
      checkpoints: [{ byteOffset: 0, utf16Offset: 0 }, { byteOffset: byteLength, utf16Offset: text.length }]
    }
  };
  const blocks = [
    { id: 'block-1', kind: 'heading', start: 0, end: 8, lineStart: 1, lineEnd: 1,
      excerpt: text.slice(0, 8), headingLevel: 1, headingStyle: 'atx' },
    { id: 'block-2', kind: 'paragraph', start: at('First'), end: at('First') + 12, lineStart: 3, lineEnd: 3,
      excerpt: text.slice(at('First'), at('First') + 12) },
    { id: 'block-3', kind: 'list', start: at('- red'), end: text.length, lineStart: 5, lineEnd: 6,
      excerpt: text.slice(at('- red')), listKind: 'unordered', listMarker: '-', listItems: [
        { start: at('- red'), end: at('- blue'), lineStart: 5, lineEnd: 5, marker: '-', kind: 'unordered', indent: 0, excerpt: text.slice(at('- red'), at('- blue')) },
        { start: at('- blue'), end: text.length, lineStart: 6, lineEnd: 6, marker: '-', kind: 'unordered', indent: 0, excerpt: text.slice(at('- blue')) }
      ] }
  ];
  const separators = [
    { id: 'sep-1', start: 8, end: 9, lineStart: 2, lineEnd: 2, excerpt: text.slice(8, 9) },
    { id: 'sep-2', start: at('First') + 12, end: at('- red'), lineStart: 4, lineEnd: 4, excerpt: text.slice(at('First') + 12, at('- red')) }
  ];
  const segmentation = {
    contractVersion: '1.0.0', engineVersion: '0.1.0', operation: 'segment-structural-text', status: 'complete',
    source: { projectId, documentId, revision, sourceFormat: 'md', textLengthUtf16: text.length, lineCount: 6 },
    blocks, separators, issues: [], omittedIssues: 0,
    reconstruction: { exact: true, coveredUnitsUtf16: text.length, uncoveredUnitsUtf16: 0 }
  };
  return {
    projectId, documentId, revision, document, segmentation,
    ...overrides
  };
}

const build = (overrides) => buildCanonicalTextDocumentModel(fixture(overrides));

test('construye el modelo completo preservando texto, identidad y mapa de origen', () => {
  const result = build();
  assert.equal(result.status, 'complete');
  assert.equal(result.model.text, text);
  assert.equal(result.model.identity.projectId, projectId);
  assert.equal(result.model.source.offsetMap.byteLength, Buffer.byteLength(text));
  assert.equal(result.model.integrity.reconstructionExact, true);
  assert.equal(result.model.integrity.uncoveredUnitsUtf16, 0);
});

test('construye ids y orden deterministas para la misma revisión', () => {
  const first = build();
  const second = build();
  assert.deepEqual(first.model.structure.nodes.map((node) => node.id), second.model.structure.nodes.map((node) => node.id));
  assert.deepEqual(first.model.structure.readingOrder, second.model.structure.readingOrder);
});

test('conserva heading sin inferir chapter, parte ni escena', () => {
  const result = build();
  const heading = result.model.structure.nodes.find((node) => node.kind === 'heading');
  assert.ok(heading);
  assert.equal(heading.attributes.headingLevel, 1);
  assert.equal(result.model.structure.nodes.some((node) => ['chapter', 'part', 'scene'].includes(node.kind)), false);
});

test('anida ítems de lista bajo su bloque y los conserva en orden de lectura', () => {
  const result = build();
  const list = result.model.structure.nodes.find((node) => node.kind === 'list');
  assert.equal(list.childIds.length, 2);
  const items = result.model.structure.nodes.filter((node) => node.kind === 'list-item');
  assert.deepEqual(items.map((item) => item.parentId), [list.id, list.id]);
  assert.deepEqual(result.model.structure.readingOrder.slice(-2), items.map((item) => item.id));
});

test('mantiene rangos UTF-16 y extractos literales, sin normalizar', () => {
  const result = build();
  for (const node of result.model.structure.nodes) {
    if (node.kind === 'document') continue;
    assert.equal(node.sourceRange.excerpt, text.slice(node.sourceRange.startUtf16, node.sourceRange.endUtf16));
  }
});

test('rechaza identidad de revisión distinta de la segmentación', () => {
  const f = fixture();
  f.segmentation.source.revision++;
  const result = buildCanonicalTextDocumentModel(f);
  assert.equal(result.status, 'rejected');
  assert.equal(result.error.code, 'segmentation-source-mismatch');
});

test('rechaza extracto de bloque que no coincide con la fuente literal', () => {
  const f = fixture();
  f.segmentation.blocks[0].excerpt = 'not source';
  const result = buildCanonicalTextDocumentModel(f);
  assert.equal(result.status, 'rejected');
  assert.equal(result.error.code, 'invalid-structural-block');
});

test('rechaza rangos top-level solapados', () => {
  const f = fixture();
  f.segmentation.separators[0].start = 7;
  f.segmentation.separators[0].end = 9;
  f.segmentation.separators[0].lineStart = 1;
  f.segmentation.separators[0].lineEnd = 2;
  f.segmentation.separators[0].excerpt = text.slice(7, 9);
  const result = buildCanonicalTextDocumentModel(f);
  assert.equal(result.status, 'rejected');
  assert.equal(result.error.code, 'overlapping-canonical-source-ranges');
});

test('rechaza mapa byte-UTF16 con puntos de control no monotónicos', () => {
  const f = fixture();
  f.document.offsetMap.checkpoints.push({ byteOffset: 0, utf16Offset: 1 });
  const result = buildCanonicalTextDocumentModel(f);
  assert.equal(result.status, 'rejected');
  assert.equal(result.error.code, 'invalid-text-document-snapshot');
});

test('preserva estado parcial e incidencias sin declarar integridad completa', () => {
  const f = fixture();
  f.segmentation.status = 'partial';
  f.segmentation.issues = [{ code: 'ambiguous-block', severity: 'warning', message: 'Ambiguous marker', line: 3, offset: 9 }];
  const result = buildCanonicalTextDocumentModel(f);
  assert.equal(result.status, 'partial');
  assert.equal(result.model.issues.length, 1);
  assert.equal(result.model.issues[0].code, 'ambiguous-block');
});

test('rechaza un span que parte un par sustituto UTF-16', () => {
  const f = fixture();
  const original = f.document.text;
  const emojiText = 'A😀B';
  f.document.text = emojiText;
  f.document.textLengthUtf16 = emojiText.length;
  f.document.byteLength = Buffer.byteLength(emojiText);
  f.document.offsetMap = {
    version: 1, encoding: 'utf-8', bomLength: 0, byteLength: Buffer.byteLength(emojiText),
    textLengthUtf16: emojiText.length, checkpointIntervalBytes: 4096,
    checkpoints: [{ byteOffset: 0, utf16Offset: 0 }, { byteOffset: Buffer.byteLength(emojiText), utf16Offset: emojiText.length }]
  };
  f.segmentation.source.textLengthUtf16 = emojiText.length;
  f.segmentation.source.lineCount = 1;
  f.segmentation.blocks = [{ id: 'bad', kind: 'paragraph', start: 1, end: 2, lineStart: 1, lineEnd: 1, excerpt: emojiText.slice(1, 2) }];
  f.segmentation.separators = [];
  f.segmentation.reconstruction = { exact: false, coveredUnitsUtf16: 1, uncoveredUnitsUtf16: 3 };
  const result = buildCanonicalTextDocumentModel(f);
  assert.equal(result.status, 'rejected');
  assert.equal(result.error.code, 'invalid-structural-block');
  assert.equal(original, text);
});

test('congela la salida para evitar cambios posteriores del grafo y del mapa', () => {
  const result = build();
  assert.equal(Object.isFrozen(result.model), true);
  assert.equal(Object.isFrozen(result.model.structure.nodes), true);
  assert.equal(Object.isFrozen(result.model.structure.nodes[0].childIds), true);
  assert.equal(Object.isFrozen(result.model.source.offsetMap.checkpoints), true);
});


test('conserva brechas reales como parcial, con unidades cubiertas y omitidas exactas', () => {
  const f = fixture();
  f.segmentation.blocks = [f.segmentation.blocks[0]];
  f.segmentation.separators = [];
  const covered = 8;
  f.segmentation.status = 'partial';
  f.segmentation.reconstruction = { exact: false, coveredUnitsUtf16: covered, uncoveredUnitsUtf16: text.length - covered };
  const result = buildCanonicalTextDocumentModel(f);
  assert.equal(result.status, 'partial');
  assert.equal(result.model.integrity.coveredUnitsUtf16, covered);
  assert.equal(result.model.integrity.uncoveredUnitsUtf16, text.length - covered);
  assert.equal(result.model.integrity.reconstructionExact, false);
});

test('rechaza métricas exactas cuando los spans no reconstruyen todo el texto', () => {
  const f = fixture();
  f.segmentation.separators = f.segmentation.separators.slice(1);
  const result = buildCanonicalTextDocumentModel(f);
  assert.equal(result.status, 'rejected');
  assert.equal(result.error.code, 'inconsistent-reconstruction-metrics');
});

test('rechaza lista cuyos ítems omiten contenido interior del bloque', () => {
  const f = fixture();
  const item = f.segmentation.blocks[2].listItems[1];
  item.start++;
  item.excerpt = text.slice(item.start, item.end);
  const result = buildCanonicalTextDocumentModel(f);
  assert.equal(result.status, 'rejected');
  assert.equal(result.error.code, 'invalid-list-item-range');
});

test('rechaza un snapshot con codificación y BOM incompatibles', () => {
  const f = fixture();
  f.document.encoding = 'windows-1252';
  const result = buildCanonicalTextDocumentModel(f);
  assert.equal(result.status, 'rejected');
  assert.equal(result.error.code, 'invalid-text-document-snapshot');
});

test('rechaza texto fuente con sustituto UTF-16 aislado', () => {
  const f = fixture();
  f.document.text = 'bad\ud800text';
  f.document.textLengthUtf16 = f.document.text.length;
  f.document.byteLength = Buffer.byteLength(f.document.text);
  f.document.offsetMap.byteLength = f.document.byteLength;
  f.document.offsetMap.textLengthUtf16 = f.document.text.length;
  f.segmentation.source.textLengthUtf16 = f.document.text.length;
  const result = buildCanonicalTextDocumentModel(f);
  assert.equal(result.status, 'rejected');
  assert.equal(result.error.code, 'invalid-text-document-snapshot');
});


test('cualquier incidencia o incidencia omitida impide declarar el modelo completo', () => {
  const f = fixture();
  f.segmentation.issues = [{ code: 'warning', severity: 'warning', message: 'Review source ordering', line: 1, offset: 0 }];
  const withIssue = buildCanonicalTextDocumentModel(f);
  assert.equal(withIssue.status, 'partial');
  const g = fixture();
  g.segmentation.omittedIssues = 1;
  const withOmitted = buildCanonicalTextDocumentModel(g);
  assert.equal(withOmitted.status, 'partial');
});

test('rechaza incidencias ubicadas fuera del número real de líneas', () => {
  const f = fixture();
  f.segmentation.issues = [{ code: 'bad-line', severity: 'warning', message: 'invalid', line: 99, offset: 0 }];
  const result = buildCanonicalTextDocumentModel(f);
  assert.equal(result.status, 'rejected');
  assert.equal(result.error.code, 'invalid-structural-issue');
});


test('incluye projectId en el espacio de IDs para aislar proyectos', () => {
  const first = build();
  const secondInput = fixture();
  secondInput.projectId = 'project-2';
  secondInput.segmentation.source.projectId = 'project-2';
  const second = buildCanonicalTextDocumentModel(secondInput);
  assert.notEqual(first.model.structure.rootId, second.model.structure.rootId);
  const firstIds = new Set(first.model.structure.nodes.map((node) => node.id));
  assert.equal(second.model.structure.nodes.some((node) => firstIds.has(node.id)), false);
});



test('rechaza rangos con números de línea que no corresponden a sus offsets', () => {
  const f = fixture();
  f.segmentation.blocks[0].lineStart = 2;
  const result = buildCanonicalTextDocumentModel(f);
  assert.equal(result.status, 'rejected');
  assert.equal(result.error.code, 'invalid-structural-block');
});

test('rechaza atributos de encabezado colocados en un párrafo', () => {
  const f = fixture();
  f.segmentation.blocks[1].headingLevel = 2;
  const result = buildCanonicalTextDocumentModel(f);
  assert.equal(result.status, 'rejected');
  assert.equal(result.error.code, 'heading-attributes-on-non-heading');
});

test('valida rangos multilínea con CRLF, CR y LF usando el índice de líneas', () => {
  const f = fixture();
  const sourceText = 'alpha\r\nbeta\rgamma\ndelta';
  const byteLength = Buffer.byteLength(sourceText, 'utf8');
  f.document.text = sourceText;
  f.document.byteLength = byteLength;
  f.document.textLengthUtf16 = sourceText.length;
  f.document.offsetMap = {
    version: 1, encoding: 'utf-8', bomLength: 0, byteLength,
    textLengthUtf16: sourceText.length, checkpointIntervalBytes: 4096,
    checkpoints: [
      { byteOffset: 0, utf16Offset: 0 },
      { byteOffset: byteLength, utf16Offset: sourceText.length }
    ]
  };
  f.segmentation.source.textLengthUtf16 = sourceText.length;
  f.segmentation.source.lineCount = 4;
  f.segmentation.blocks = [{
    id: 'mixed-newlines', kind: 'paragraph', start: 0, end: sourceText.length,
    lineStart: 1, lineEnd: 4, excerpt: sourceText
  }];
  f.segmentation.separators = [];
  f.segmentation.reconstruction = {
    exact: true, coveredUnitsUtf16: sourceText.length, uncoveredUnitsUtf16: 0
  };

  const result = buildCanonicalTextDocumentModel(f);
  assert.equal(result.status, 'complete');
  assert.equal(result.model.text, sourceText);

  f.segmentation.blocks[0].lineEnd = 3;
  const invalid = buildCanonicalTextDocumentModel(f);
  assert.equal(invalid.status, 'rejected');
  assert.equal(invalid.error.code, 'invalid-structural-block');
});
