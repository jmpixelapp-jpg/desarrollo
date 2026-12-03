import test from 'node:test';
import assert from 'node:assert/strict';
import {
  auditGraphemeBoundaries as audit,
  isGraphemeBoundary,
  isSafeGraphemeRange
} from '../dist/unicode-grapheme-audit.js';

const run = (text, extra = {}) => audit({
  projectId: 'project-1', documentId: 'document-1', revision: 4, text, ...extra
});

test('mantiene offsets UTF-16 para combinantes y emoji suplementarios', () => {
  const text = 'A' + 'e\u0301' + '😀' + 'Z';
  const result = run(text);
  assert.equal(result.status, 'complete');
  assert.deepEqual(result.boundariesUtf16, [0, 1, 3, 5, 6]);
  assert.equal(result.graphemeCount, 4);
  assert.equal(result.codePointCount, 5);
  assert.equal(text.slice(result.boundariesUtf16[1], result.boundariesUtf16[2]), 'e\u0301');
});

test('trata secuencias ZWJ y banderas como grafemas completos', () => {
  const family = '👩‍👩‍👧‍👦';
  const flag = '🇧🇷';
  const result = run('x' + family + flag + 'y');
  assert.equal(result.status, 'complete');
  assert.equal(result.graphemeCount, 4);
  assert.deepEqual(result.boundariesUtf16, [0, 1, 1 + family.length, 1 + family.length + flag.length, 2 + family.length + flag.length]);
});

test('no altera escritura RTL ni texto mixto y conserva rangos lógicos', () => {
  const text = 'A العربية e\u0301 עברית 😀';
  const result = run(text);
  assert.equal(result.status, 'complete');
  assert.equal(result.boundariesUtf16[0], 0);
  assert.equal(result.boundariesUtf16.at(-1), text.length);
  for (let index = 1; index < result.boundariesUtf16.length; index++) {
    assert.ok(result.boundariesUtf16[index] > result.boundariesUtf16[index - 1]);
  }
});

test('CRLF es una unidad de grafema y no normaliza saltos de línea', () => {
  const text = 'uno\r\ndos';
  const result = run(text);
  assert.equal(result.status, 'complete');
  const crlfStart = text.indexOf('\r');
  assert.equal(isGraphemeBoundary(result, crlfStart), true);
  assert.equal(isGraphemeBoundary(result, crlfStart + 1), false);
  assert.equal(text.slice(crlfStart, crlfStart + 2), '\r\n');
});

test('rechaza rangos que parten una secuencia combinante, un emoji o CRLF', () => {
  const text = 'e\u0301😀\r\n';
  const result = run(text);
  assert.equal(result.status, 'complete');
  assert.equal(isSafeGraphemeRange(result, 0, 2), true);
  assert.equal(isSafeGraphemeRange(result, 2, 4), true);
  assert.equal(isSafeGraphemeRange(result, 4, 6), true);
  assert.equal(isSafeGraphemeRange(result, 0, 1), false);
  assert.equal(isSafeGraphemeRange(result, 3, 4), false);
  assert.equal(isSafeGraphemeRange(result, 5, 6), false);
  assert.equal(isSafeGraphemeRange(result, -1, 2), false);
  assert.equal(isSafeGraphemeRange(result, 5, 4), false);
});

test('un texto vacío tiene un único límite y cero grafemas', () => {
  const result = run('');
  assert.equal(result.status, 'complete');
  assert.deepEqual(result.boundariesUtf16, [0]);
  assert.equal(result.graphemeCount, 0);
  assert.equal(isSafeGraphemeRange(result, 0, 0), true);
});

test('rechaza UTF-16 malformado sin sustituir caracteres', () => {
  const result = run('abc\ud800x');
  assert.equal(result.status, 'rejected');
  assert.equal(result.error.code, 'ill-formed-utf16');
  assert.equal(result.error.offsetUtf16, 3);
});

test('rechaza límites excedidos antes de segmentar', () => {
  const result = run('abc', { limits: { maxTextUnits: 2 } });
  assert.equal(result.status, 'rejected');
  assert.equal(result.error.code, 'text-budget-exceeded');
  const invalid = run('abc', { limits: { maxClusters: 0 } });
  assert.equal(invalid.status, 'rejected');
  assert.equal(invalid.error.code, 'invalid-grapheme-limits');
});

test('rechaza al superar el presupuesto de grafemas sin devolver tabla parcial', () => {
  const result = run('abcd', { limits: { maxClusters: 3 } });
  assert.equal(result.status, 'rejected');
  assert.equal(result.error.code, 'grapheme-budget-exceeded');
  assert.equal('boundariesUtf16' in result, false);
});

test('identidad de revisión, resultado y tabla son estables e inmutables', () => {
  const text = 'A\u0301😀';
  const first = run(text);
  const second = run(text);
  assert.deepEqual(first, second);
  assert.equal(first.source.projectId, 'project-1');
  assert.equal(first.source.documentId, 'document-1');
  assert.equal(first.source.revision, 4);
  assert.equal(Object.isFrozen(first), true);
  assert.equal(Object.isFrozen(first.source), true);
  assert.equal(Object.isFrozen(first.boundariesUtf16), true);
});

test('rechaza solicitudes e identidades inválidas', () => {
  assert.equal(audit(null).status, 'rejected');
  assert.equal(audit({ projectId: '', documentId: 'd', revision: 0, text: '' }).status, 'rejected');
  assert.equal(audit({ projectId: 'p', documentId: 'd', revision: -1, text: '' }).status, 'rejected');
});

test('el audit funciona sin Intl.Segmenter y aplica las reglas extendidas Unicode', () => {
  const descriptor = Object.getOwnPropertyDescriptor(Intl, 'Segmenter');
  assert.ok(descriptor, 'Intl.Segmenter descriptor exists');
  try {
    Object.defineProperty(Intl, 'Segmenter', { configurable: true, writable: true, value: undefined });
    const clusters = ['e\u0301', '\r\n', '👩‍👩‍👧‍👦', '🇧🇷', 'क्ष'];
    const text = clusters.join('');
    const result = run(text);
    assert.equal(result.status, 'complete');
    assert.equal(result.segmenter, 'project-owned UAX #29 (Unicode 18.0.0)');
    assert.equal(result.graphemeCount, clusters.length);
    assert.deepEqual(result.boundariesUtf16, clusters.reduce((all, cluster) => {
      all.push(all[all.length - 1] + cluster.length);
      return all;
    }, [0]));
  } finally {
    Object.defineProperty(Intl, 'Segmenter', descriptor);
  }
});
