import test from 'node:test';
import assert from 'node:assert/strict';
import {
  buildLocalOcrPageEvidence,
  assessPdfPagesForOcr,
  MAX_LOCAL_OCR_PAGE_PIXELS
} from '../dist/local-ocr-evidence.js';

const HASH = 'a'.repeat(64);
const box = (x, y, width, height) => ({ x, y, width, height });
const token = (id, text, startUtf16, endUtf16, x = 12, y = 10) => ({
  id, text, startUtf16, endUtf16, box: box(x, y, Math.max(2, endUtf16 - startUtf16) * 7, 12),
  score: { value: 82, minimum: 0, maximum: 100, metric: 'backend-score-0-100' }
});
function fixture(overrides = {}) {
  return {
    projectId: 'p-1', documentId: 'scan-1', revision: 4,
    sourcePdf: { fileName: 'scan.pdf', byteLength: 4096, sha256: HASH },
    page: { pageNumber: 1, widthPoints: 612, heightPoints: 792, rotation: 0 },
    raster: { format: 'png', widthPixels: 1200, heightPixels: 1600, dpi: 144, sha256: 'b'.repeat(64), rotationApplied: false },
    engine: { id: 'local-adapter-test', version: '1.2.0', execution: 'local', modelId: 'spa-basic', modelVersion: '2026-01', modelSha256: 'c'.repeat(64), requestedLanguageTags: ['es'] },
    blocks: [{ id: 'b-1', order: 0, role: 'paragraph', box: box(10, 8, 500, 30), languageTag: 'es', lines: [
      { id: 'l-1', order: 0, text: 'Hola mundo', box: box(11, 9, 150, 14), tokens: [token('w-1', 'Hola', 0, 4), token('w-2', 'mundo', 5, 10, 48)] }
    ] }],
    ...overrides
  };
}
const build = (overrides = {}) => buildLocalOcrPageEvidence(fixture(overrides));

test('normaliza una página OCR manteniendo procedencia PDF, raster, motor y offsets UTF-16', () => {
  const result = build();
  assert.equal(result.status, 'complete');
  assert.equal(result.page.text, 'Hola mundo');
  assert.equal(result.page.blocks[0].lines[0].tokens[1].startUtf16, 5);
  assert.equal(result.page.blocks[0].lines[0].tokens[1].endUtf16, 10);
  assert.equal(result.page.raster.coordinateSpace, 'raster-pixel-top-left');
  assert.equal(result.page.sourcePdf.sha256, HASH);
  assert.equal(result.page.integrity.tokenCount, 2);
  assert.ok(Object.isFrozen(result.page.blocks[0].lines[0].tokens[0]));
});

test('ordena bloques y líneas por índices declarados, no por el array de entrada', () => {
  const input = fixture({ blocks: [
    { id: 'b2', order: 2, role: 'paragraph', box: box(0, 40, 500, 20), lines: [{ id: 'l2', order: 0, text: 'Final', box: box(2, 40, 80, 14), tokens: [token('w2', 'Final', 0, 5, 2, 40)] }] },
    { id: 'b1', order: 1, role: 'heading', box: box(0, 10, 500, 20), lines: [{ id: 'l1', order: 0, text: 'Inicio', box: box(2, 10, 80, 14), tokens: [token('w1', 'Inicio', 0, 6, 2, 10)] }] }
  ] });
  const result = build(input);
  assert.equal(result.status, 'complete');
  assert.equal(result.page.text, 'Inicio\n\nFinal');
  assert.deepEqual(result.page.blocks.map(b => b.order), [1, 2]);
});

test('marca coincidencias exactas con texto digital sin eliminar el OCR', () => {
  const result = build({ digitalPageText: 'Hola mundo\nOtra línea' });
  assert.equal(result.page.blocks[0].lines[0].digitalTextMatch, 'exact-line-match');
  assert.equal(result.page.integrity.possibleDigitalDuplicates, 1);
  assert.equal(result.page.text, 'Hola mundo');
});

test('no equipara igualdad normalizada parcial con duplicado exacto', () => {
  const result = build({ digitalPageText: 'Hola mundo ampliado' });
  assert.equal(result.page.blocks[0].lines[0].digitalTextMatch, 'no-exact-line-match');
});

test('declara no-text para una página sin bloques y no fabrica texto', () => {
  const result = build({ blocks: [] });
  assert.equal(result.status, 'no-text');
  assert.equal(result.page.text, '');
  assert.equal(result.page.integrity.tokenCount, 0);
});

test('propaga omisiones como partial con advertencia', () => {
  const result = build({ omittedRegions: 2, warnings: ['Se omitieron dos zonas por presupuesto.'] });
  assert.equal(result.status, 'partial');
  assert.equal(result.page.omittedRegions, 2);
});

test('marca el texto de encabezado o línea como pendiente de revisión sin degradar la geometría', () => {
  const input = fixture();
  input.blocks[0].lines[0].needsReview = true;
  const result = build(input);
  assert.equal(result.page.blocks[0].needsReview, true);
  assert.equal(result.page.integrity.reviewRequiredCount, 1);
});

test('conserva score bruto sin presentarlo como probabilidad', () => {
  const result = build();
  const score = result.page.blocks[0].lines[0].tokens[0].rawScore;
  assert.equal(score.value, 82);
  assert.equal(score.metric, 'backend-score-0-100');
  assert.equal('confidence' in result.page.blocks[0].lines[0].tokens[0], false);
});

test('adjunta confianza calibrada solo cuando existe un perfil de calibración trazable', () => {
  const profile = { id: 'es-cal-1', version: '1', corpusId: 'gold-es-v1', languageTag: 'es', sampleCount: 1200, method: 'isotonic', metric: 'brier', metricValue: 0.08 };
  const input = fixture({ calibrationProfiles: [profile] });
  input.blocks[0].lines[0].tokens[0].calibratedConfidence = { value: 0.91, profileId: 'es-cal-1' };
  const result = build(input);
  assert.equal(result.page.blocks[0].lines[0].tokens[0].calibratedConfidence.value, 0.91);
  assert.equal(result.page.blocks[0].lines[0].tokens[0].calibratedConfidence.profile.corpusId, 'gold-es-v1');
});

test('rechaza confianza calibrada sin perfil registrado', () => {
  const input = fixture();
  input.blocks[0].lines[0].tokens[0].calibratedConfidence = { value: 0.9, profileId: 'missing' };
  assert.equal(build(input).error.code, 'invalid-token-calibration');
});

test('rechaza perfil calibrado con idioma diferente al bloque', () => {
  const profile = { id: 'pt-cal', version: '1', corpusId: 'gold-pt', languageTag: 'pt', sampleCount: 300, method: 'isotonic', metric: 'brier', metricValue: 0.1 };
  const input = fixture({ calibrationProfiles: [profile] });
  input.blocks[0].lines[0].tokens[0].calibratedConfidence = { value: 0.8, profileId: 'pt-cal' };
  assert.equal(build(input).error.code, 'calibration-language-mismatch');
});

test('rechaza backend que no declara ejecución local', () => {
  const input = fixture();
  input.engine.execution = 'remote';
  assert.equal(build(input).error.code, 'invalid-local-engine');
});

test('rechaza checksum inválido del PDF', () => {
  const input = fixture();
  input.sourcePdf.sha256 = 'not-a-hash';
  assert.equal(build(input).error.code, 'invalid-pdf-provenance');
});

test('rechaza checksum inválido del raster', () => {
  const input = fixture();
  input.raster.sha256 = 'not-a-hash';
  assert.equal(build(input).error.code, 'invalid-raster-provenance');
});

test('rechaza imagen raster que supera el límite de píxeles', () => {
  const input = fixture();
  input.raster.widthPixels = 100_000;
  input.raster.heightPixels = 100_000;
  assert.equal(build(input).error.code, 'invalid-raster-provenance');
  assert.ok(MAX_LOCAL_OCR_PAGE_PIXELS < input.raster.widthPixels * input.raster.heightPixels);
});

test('rechaza cajas fuera del lienzo raster', () => {
  const input = fixture();
  input.blocks[0].lines[0].box = box(1190, 10, 20, 12);
  assert.equal(build(input).error.code, 'invalid-ocr-line');
});

test('rechaza línea que no está contenida en su bloque', () => {
  const input = fixture();
  input.blocks[0].lines[0].box = box(600, 20, 100, 12);
  assert.equal(build(input).error.code, 'invalid-ocr-line');
});

test('rechaza token con extracto que no coincide con sus offsets', () => {
  const input = fixture();
  input.blocks[0].lines[0].tokens[0].text = 'Hpla';
  assert.equal(build(input).error.code, 'invalid-ocr-token');
});

test('rechaza token cuyo rango parte un par sustituto UTF-16', () => {
  const input = fixture({ blocks: [{ id: 'b', order: 0, role: 'paragraph', box: box(0, 0, 200, 30), lines: [
    { id: 'l', order: 0, text: 'A😀B', box: box(1, 1, 50, 15), tokens: [
      { id: 'bad', startUtf16: 1, endUtf16: 2, text: '\ud83d', box: box(1, 1, 10, 12) }
    ] }
  ] }] });
  assert.equal(build(input).error.code, 'invalid-ocr-token');
});

test('rechaza rangos de token solapados', () => {
  const input = fixture();
  input.blocks[0].lines[0].tokens[1].startUtf16 = 3;
  assert.equal(build(input).error.code, 'invalid-ocr-token');
});

test('rechaza bloques con orden duplicado', () => {
  const input = fixture();
  input.blocks.push({ ...input.blocks[0], id: 'b-2' });
  assert.equal(build(input).error.code, 'invalid-ocr-block');
});

test('rechaza líneas con orden duplicado', () => {
  const input = fixture();
  input.blocks[0].lines.push({ ...input.blocks[0].lines[0], id: 'l-2' });
  assert.equal(build(input).error.code, 'invalid-ocr-line');
});

test('rechaza IDs de línea repetidos entre bloques', () => {
  const input = fixture();
  input.blocks.push({ id: 'b-2', order: 1, role: 'paragraph', box: box(0, 40, 200, 30), lines: [
    { id: 'l-1', order: 0, text: 'Final', box: box(1, 40, 50, 12), tokens: [] }
  ] });
  assert.equal(build(input).error.code, 'invalid-ocr-line');
});

test('conserva idioma, escritura y dirección RTL sin reordenar por coordenadas', () => {
  const input = fixture({ blocks: [{
    id: 'rtl', order: 0, role: 'paragraph', box: box(0, 0, 500, 40),
    languageTag: 'ar', scriptTag: 'Arab', writingDirection: 'rtl',
    lines: [{ id: 'rtl-line', order: 0, text: 'مرحبا', box: box(200, 8, 90, 16), tokens: [
      { id: 'rtl-word', startUtf16: 0, endUtf16: 5, text: 'مرحبا', box: box(220, 8, 70, 16) }
    ] }]
  }] });
  const result = build(input);
  assert.equal(result.status, 'complete');
  assert.equal(result.page.blocks[0].scriptTag, 'Arab');
  assert.equal(result.page.blocks[0].writingDirection, 'rtl');
  assert.equal(result.page.text, 'مرحبا');
});

test('rechaza código ISO 15924 de escritura malformado', () => {
  const input = fixture();
  input.blocks[0].scriptTag = 'arab';
  assert.equal(build(input).error.code, 'invalid-block-script');
});

test('ordena páginas del plan OCR por número y nunca infiere que una página mixta no necesita OCR', () => {
  const result = assessPdfPagesForOcr([
    { pageNumber: 3, text: '' }, { pageNumber: 1, text: 'Digital header' }, { pageNumber: 2, text: '' }
  ]);
  assert.deepEqual(result.map(page => page.pageNumber), [1, 2, 3]);
  assert.equal(result[0].status, 'digital-text-present-image-coverage-unknown');
});

test('rechaza idioma BCP 47 inválido', () => {
  const input = fixture();
  input.blocks[0].languageTag = 'not_a_tag';
  assert.equal(build(input).error.code, 'invalid-block-language');
});

test('rechaza omisiones sin advertencia explicativa', () => {
  assert.equal(build({ omittedRegions: 1 }).error.code, 'missing-omission-warning');
});

test('marca la necesidad de OCR en páginas sin texto digital', () => {
  const result = assessPdfPagesForOcr([{ pageNumber: 1, text: '' }, { pageNumber: 2, text: 'Digital text' }]);
  assert.equal(result[0].status, 'no-digital-text-image-assessment-required');
  assert.equal(result[1].status, 'digital-text-present-image-coverage-unknown');
  assert.ok(Object.isFrozen(result));
});

test('no declara innecesario el OCR en una página que contiene texto digital', () => {
  const result = assessPdfPagesForOcr([{ pageNumber: 1, text: 'Some extracted text' }]);
  assert.equal(result[0].status, 'digital-text-present-image-coverage-unknown');
});

test('rechaza páginas repetidas al evaluar necesidad de OCR', () => {
  assert.throws(() => assessPdfPagesForOcr([{ pageNumber: 1, text: '' }, { pageNumber: 1, text: '' }]), /inválida o está duplicada/u);
});

test('una página con todas las regiones omitidas por presupuesto es parcial, no no-text', () => {
  const result = build({ blocks: [], omittedRegions: 4, warnings: ['Presupuesto de regiones agotado.'] });
  assert.equal(result.status, 'partial');
  assert.equal(result.page.text, '');
  assert.equal(result.page.omittedRegions, 4);
});

test('no congela objetos que pertenecen al resultado del motor', () => {
  const input = fixture();
  const originalBox = input.blocks[0].lines[0].box;
  const result = buildLocalOcrPageEvidence(input);
  assert.equal(result.status, 'complete');
  assert.equal(Object.isFrozen(originalBox), false);
  assert.equal(Object.isFrozen(input.blocks[0]), false);
  assert.equal(Object.isFrozen(result.page.blocks[0]), true);
});

test('rechaza IDs de tokens repetidos dentro de una línea', () => {
  const input = fixture();
  input.blocks[0].lines[0].tokens[1].id = 'w-1';
  assert.equal(build(input).error.code, 'invalid-ocr-token');
});

test('rechaza perfil calibrado de línea con idioma diferente', () => {
  const profile = { id: 'pt-cal', version: '1', corpusId: 'gold-pt', languageTag: 'pt', sampleCount: 300, method: 'isotonic', metric: 'brier', metricValue: 0.1 };
  const input = fixture({ calibrationProfiles: [profile] });
  input.blocks[0].lines[0].calibratedConfidence = { value: 0.8, profileId: 'pt-cal' };
  assert.equal(build(input).error.code, 'calibration-language-mismatch');
});

test('rechaza textos de entrada con surrogate aislado', () => {
  const input = fixture();
  input.blocks[0].lines[0].text = '\ud800';
  assert.equal(build(input).error.code, 'invalid-ocr-line');
});