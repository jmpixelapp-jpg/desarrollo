import test from 'node:test';
import assert from 'node:assert/strict';
import {
  buildCanonicalPdfOcrImport,
  CANONICAL_PDF_OCR_ADAPTER_VERSION,
  MAX_CANONICAL_PDF_OCR_PAGES
} from '../dist/canonical-pdf-ocr-adapter.js';

const PDF_HASH = 'a'.repeat(64);
const RASTER_HASH = 'b'.repeat(64);
const MODEL_HASH = 'c'.repeat(64);
const box = (x, y, width, height) => ({ x, y, width, height });

function ocrInput(pageNumber, text = 'Hola mundo', overrides = {}) {
  const tokenEnd = text.length;
  return {
    projectId: 'project-ocr',
    documentId: 'scan-book',
    revision: 3,
    sourcePdf: { fileName: 'scan-book.pdf', byteLength: 4096, sha256: PDF_HASH },
    page: { pageNumber, widthPoints: 612, heightPoints: 792, rotation: 0 },
    raster: {
      format: 'png',
      widthPixels: 1200,
      heightPixels: 1600,
      dpi: 144,
      sha256: RASTER_HASH,
      rotationApplied: false
    },
    engine: {
      id: 'local-test-engine',
      version: '1.0.0',
      execution: 'local',
      modelId: 'test-es',
      modelVersion: '1',
      modelSha256: MODEL_HASH,
      requestedLanguageTags: ['es']
    },
    blocks: text.length === 0 ? [] : [{
      id: 'block-' + pageNumber,
      order: 0,
      role: 'paragraph',
      box: box(10, 8, 500, 30),
      languageTag: 'es',
      scriptTag: 'Latn',
      writingDirection: 'ltr',
      lines: [{
        id: 'line-' + pageNumber,
        order: 0,
        text,
        box: box(11, 9, 450, 14),
        tokens: [{
          id: 'token-' + pageNumber,
          startUtf16: 0,
          endUtf16: tokenEnd,
          text,
          box: box(12, 10, Math.max(1, tokenEnd * 5), 12),
          score: { value: 81, minimum: 0, maximum: 100, metric: 'native-score' }
        }]
      }]
    }],
    ...overrides
  };
}

function page(pageNumber, text = 'Hola mundo', overrides = {}) {
  return {
    pageNumber,
    widthPoints: 612,
    heightPoints: 792,
    rotation: 0,
    outcome: {
      type: 'ocr',
      input: ocrInput(pageNumber, text, overrides)
    }
  };
}

function fixture(overrides = {}) {
  return {
    projectId: 'project-ocr',
    documentId: 'scan-book',
    revision: 3,
    bookId: 'book-ocr',
    bookRevision: 1,
    title: 'Manuscrito escaneado',
    sourcePdf: { fileName: 'scan-book.pdf', byteLength: 4096, sha256: PDF_HASH },
    pageCount: 2,
    pages: [page(1, 'Primera página'), page(2, 'Segunda página')],
    ...overrides
  };
}

const build = (overrides = {}) => buildCanonicalPdfOcrImport(fixture(overrides));

test('compone un PDF escaneado en libro/documento canónicos sin mezclar texto digital', () => {
  const result = build();
  assert.equal(result.status, 'complete');
  assert.equal(result.result.status, 'complete');
  assert.equal(result.result.book.identity.bookId, 'book-ocr');
  assert.equal(result.result.document.text, 'Primera página\n\nSegunda página');
  assert.equal(result.result.document.source.sourceFormat, 'txt');
  assert.equal(result.result.source.textOrigin, 'local-ocr-only');
  assert.equal(result.result.source.language, 'und');
  assert.equal(result.result.coverage.expectedPages, 2);
  assert.equal(result.result.coverage.processedPages, 2);
  assert.equal(result.result.coverage.extractedTextUnitsUtf16, result.result.document.text.length);
});

test('mantiene offsets globales por página y offsets locales de líneas/tokens', () => {
  const result = build();
  const first = result.result.pages[0];
  const second = result.result.pages[1];
  assert.equal(first.startUtf16, 0);
  assert.equal(first.endUtf16, 'Primera página'.length);
  assert.equal(second.separatorBefore.excerpt, '\n\n');
  assert.equal(second.startUtf16, 'Primera página'.length + 2);
  assert.equal(second.textOffsetBaseUtf16, second.startUtf16);
  const localToken = second.evidence.blocks[0].lines[0].tokens[0];
  assert.equal(second.text.slice(localToken.startUtf16, localToken.endUtf16), localToken.text);
  assert.equal(result.result.document.text.slice(second.textOffsetBaseUtf16 + localToken.startUtf16,
    second.textOffsetBaseUtf16 + localToken.endUtf16), localToken.text);
});

test('propaga páginas OCR parciales al documento y libro canónicos', () => {
  const p1 = page(1, 'Parte leída', { omittedRegions: 1, warnings: ['Una zona no pudo procesarse.'] });
  const result = build({ pages: [p1, page(2, 'Continuación')] });
  assert.equal(result.status, 'partial');
  assert.equal(result.result.document.status, 'partial');
  assert.equal(result.result.book.status, 'partial');
  assert.equal(result.result.coverage.partialPages, 1);
});

test('registra la omisión explícita de una página y conserva el texto posterior con offsets exactos', () => {
  const omitted = {
    pageNumber: 2,
    widthPoints: 612,
    heightPoints: 792,
    rotation: 0,
    outcome: { type: 'omitted', code: 'rasterization-failed', reason: 'No se pudo crear el raster por presupuesto.' }
  };
  const result = build({ pageCount: 3, pages: [page(1, 'Inicio'), omitted, page(3, 'Final')] });
  assert.equal(result.status, 'partial');
  assert.equal(result.result.pages[1].status, 'omitted');
  assert.equal(result.result.pages[1].omission.code, 'rasterization-failed');
  assert.equal(result.result.pages[1].startUtf16, result.result.pages[1].endUtf16);
  assert.equal(result.result.document.text, 'Inicio\n\nFinal');
  assert.equal(result.result.pages[2].startUtf16, 8);
  assert.equal(result.result.coverage.omittedPages, 1);
  assert.match(result.result.warnings.join(' '), /Página 2 omitida/u);
});

test('preserva una página sin texto reconocido sin afirmar que esté en blanco', () => {
  const result = build({ pages: [page(1, ''), page(2, 'Texto')] });
  assert.equal(result.status, 'complete');
  assert.equal(result.result.pages[0].status, 'no-text');
  assert.equal(result.result.pages[0].text, '');
  assert.equal(result.result.coverage.noTextPages, 1);
  assert.match(result.result.warnings.join(' '), /no se infiere que la página esté en blanco/u);
  assert.equal(result.result.document.text, 'Texto');
});

test('un PDF con páginas procesadas pero sin texto crea un documento vacío trazable', () => {
  const result = build({ pages: [page(1, ''), page(2, '')] });
  assert.equal(result.status, 'complete');
  assert.equal(result.result.document.text, '');
  assert.equal(result.result.book.integrity.documentCount, 1);
  assert.equal(result.result.coverage.extractedTextUnitsUtf16, 0);
});

test('rechaza una página sin representación explícita, con hueco o fuera de orden', () => {
  const missing = build({ pages: [page(1, 'solo una')] });
  assert.equal(missing.status, 'rejected');
  assert.equal(missing.error.code, 'invalid-pdf-ocr-page-coverage');
  const gap = build({ pages: [page(1), { ...page(2), pageNumber: 3 }] });
  assert.equal(gap.status, 'rejected');
  assert.equal(gap.error.code, 'invalid-pdf-ocr-page');
});

test('rechaza identidad de proyecto/documento/revisión divergente', () => {
  const altered = page(2);
  altered.outcome.input.documentId = 'other-document';
  const result = build({ pages: [page(1), altered] });
  assert.equal(result.status, 'rejected');
  assert.equal(result.error.code, 'pdf-ocr-page-identity-mismatch');
});

test('rechaza página OCR proveniente de otro PDF aunque coincida el número de página', () => {
  const altered = page(2);
  altered.outcome.input.sourcePdf.sha256 = 'd'.repeat(64);
  const result = build({ pages: [page(1), altered] });
  assert.equal(result.status, 'rejected');
  assert.equal(result.error.code, 'pdf-ocr-source-identity-mismatch');
});

test('rechaza diferencias en tamaño o rotación de página', () => {
  const altered = page(1);
  altered.outcome.input.page.rotation = 90;
  const result = build({ pages: [altered, page(2)] });
  assert.equal(result.status, 'rejected');
  assert.equal(result.error.code, 'pdf-ocr-page-geometry-mismatch');
});

test('rechaza backend que no declara ejecución local', () => {
  const altered = page(1);
  altered.outcome.input.engine.execution = 'remote';
  const result = build({ pages: [altered, page(2)] });
  assert.equal(result.status, 'rejected');
  assert.match(result.error.code, /invalid-local-engine/u);
});

test('mantiene el score nativo sin convertirlo en probabilidad o confianza calibrada', () => {
  const result = build();
  const token = result.result.pages[0].evidence.blocks[0].lines[0].tokens[0];
  assert.equal(token.rawScore.metric, 'native-score');
  assert.equal('confidence' in token, false);
  assert.equal(token.calibratedConfidence, undefined);
});

test('rechaza una omisión sin motivo y códigos no reconocidos', () => {
  const invalid = {
    pageNumber: 2, widthPoints: 612, heightPoints: 792, rotation: 0,
    outcome: { type: 'omitted', code: 'unknown', reason: '' }
  };
  const result = build({ pages: [page(1), invalid] });
  assert.equal(result.status, 'rejected');
  assert.equal(result.error.code, 'invalid-pdf-ocr-omission');
});

test('rechaza páginas OCR con rango o texto UTF-16 malformado', () => {
  const altered = page(1, 'Texto');
  altered.outcome.input.blocks[0].lines[0].tokens[0].endUtf16 = 99;
  const result = build({ pages: [altered, page(2)] });
  assert.equal(result.status, 'rejected');
  assert.match(result.error.code, /invalid-ocr-token/u);
});

test('rechaza fuente PDF con hash o tamaño inválidos', () => {
  const result = build({ sourcePdf: { fileName: 'scan.pdf', byteLength: 4096, sha256: 'bad' } });
  assert.equal(result.status, 'rejected');
  assert.equal(result.error.code, 'invalid-pdf-ocr-source');
});

test('rechaza página con coordenadas PDF no finitas o dimensiones no positivas', () => {
  const altered = page(1);
  altered.widthPoints = Number.NaN;
  const result = build({ pages: [altered, page(2)] });
  assert.equal(result.status, 'rejected');
  assert.equal(result.error.code, 'invalid-pdf-ocr-page');
});

test('preserva Unicode astral y offsets UTF-16 al componer páginas', () => {
  const result = build({ pages: [page(1, 'A 😀'), page(2, 'مرحبا')] });
  assert.equal(result.result.document.text, 'A 😀\n\nمرحبا');
  assert.equal(result.result.pages[1].startUtf16, 'A 😀'.length + 2);
  assert.equal(result.result.pages[1].evidence.text, 'مرحبا');
});

test('serializa de forma determinista y vuelve a validar las páginas tras JSON', () => {
  const original = build();
  const restored = build(JSON.parse(JSON.stringify(fixture())));
  assert.equal(JSON.stringify(original), JSON.stringify(restored));
  assert.equal(restored.status, 'complete');
});

test('congela documento, libro, páginas, evidencia y cobertura', () => {
  const result = build().result;
  assert.equal(Object.isFrozen(result), true);
  assert.equal(Object.isFrozen(result.pages), true);
  assert.equal(Object.isFrozen(result.pages[0]), true);
  assert.equal(Object.isFrozen(result.pages[0].evidence), true);
  assert.equal(Object.isFrozen(result.document.structure.nodes), true);
  assert.equal(Object.isFrozen(result.book.structure.nodes), true);
  assert.equal(Object.isFrozen(result.coverage), true);
});

test('expone la versión del adaptador y los límites de páginas', () => {
  assert.equal(CANONICAL_PDF_OCR_ADAPTER_VERSION, '1.0.0');
  assert.equal(MAX_CANONICAL_PDF_OCR_PAGES, 20_000);
});
