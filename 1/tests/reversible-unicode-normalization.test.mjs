import test from 'node:test';
import assert from 'node:assert/strict';
import {
  normalizeTextWithOffsetMap as normalize,
  mapNormalizedOffsetToSource,
  mapSourceOffsetToNormalized,
  mapNormalizedRangeToSource,
  mapSourceRangeToNormalized,
  restoreReversibleNormalizationProjection
} from '../dist/reversible-unicode-normalization.js';

const run = (text, extra = {}) => normalize({
  projectId: 'project-a', documentId: 'book-a', revision: 8, text, ...extra
});

test('NFC compone marcas combinantes y conserva el mapa UTF-16 exacto', () => {
  const source = 'Cafe\u0301 😀';
  const result = run(source);
  assert.equal(result.status, 'complete');
  assert.equal(result.form, 'NFC');
  assert.equal(result.normalizedText, 'Café 😀');
  assert.equal(result.source.textLengthUtf16, source.length);
  assert.equal(result.normalizedTextLengthUtf16, result.normalizedText.length);
  assert.deepEqual(result.sourceBoundariesUtf16, [0, 1, 2, 3, 5, 6, 8]);
  assert.deepEqual(result.normalizedBoundariesUtf16, [0, 1, 2, 3, 4, 5, 7]);
  assert.equal(mapNormalizedOffsetToSource(result, 4).offsetUtf16, 5);
  assert.equal(mapSourceOffsetToNormalized(result, 5).offsetUtf16, 4);
});

test('NFC, NFD y restauración funcionan sin Intl.Segmenter del anfitrión', () => {
  const segmenterDescriptor = Object.getOwnPropertyDescriptor(Intl, 'Segmenter');
  assert.ok(segmenterDescriptor, 'Intl.Segmenter debe estar disponible para aislarlo en esta prueba');

  try {
    Object.defineProperty(Intl, 'Segmenter', {
      ...segmenterDescriptor,
      value: undefined
    });

    const source = 'Cafe\u0301 😀';
    const result = run(source);
    assert.equal(result.status, 'complete');
    assert.equal(result.engineVersion, '0.3.0');
    assert.equal(result.segmenter, 'project-owned UAX #29 (Unicode 18.0.0)');
    assert.equal(result.normalizedText, 'Café 😀');
    assert.deepEqual(result.sourceBoundariesUtf16, [0, 1, 2, 3, 5, 6, 8]);
    assert.deepEqual(result.normalizedBoundariesUtf16, [0, 1, 2, 3, 4, 5, 7]);

    const nfd = run('é', { form: 'NFD' });
    assert.equal(nfd.status, 'complete');
    assert.equal(nfd.normalizedText, 'é'.normalize('NFD'));
    assert.deepEqual(nfd.sourceBoundariesUtf16, [0, 1]);
    assert.deepEqual(nfd.normalizedBoundariesUtf16, [0, 2]);

    const languageSamples = [
      ["en", "The old brass compass rests beside a folded map."],
      ["zh", "窗边的陶杯盛着半杯温茶。"],
      ["es", "Una luciérnaga cruzó el patio después de la lluvia."],
      ["fr", "Le carnet bleu garde les esquisses d’un vieux phare."],
      ["de", "Zwischen den Tannen blieb ein schmaler Pfad sichtbar."],
      ["ru", "В маленькой мастерской пахло деревом и свежей краской."],
      ["ja", "古い時計は真夜中に三度だけ鳴った。"],
      ["pt", "A janela aberta deixava entrar o cheiro das laranjeiras."],
      ["it", "Sul tavolo riposava una conchiglia raccolta in estate."],
      ["ar", "وضعت مريم المفتاح النحاسي قرب النافذة."],
      ["ko", "작은 배는 안개 속에서 천천히 항구를 떠났다."],
      ["nl", "De tuinman zette de lege potten onder het afdak."],
      ["hi", "पुरानी डायरी के पन्नों पर नीले फूल बने थे।"],
      ["bn", "বৃষ্টির পরে উঠোনে ছোট ছোট পায়ের ছাপ দেখা গেল।"],
      ["ur", "کتاب کے درمیان ایک خشک پتا محفوظ تھا।"],
      ["tr", "Kıyıdaki fener her akşam aynı saatte yanardı."],
      ["pl", "Na półce czekała drewniana szkatułka bez zamka."],
      ["sv", "Den sista färjan lämnade ön före solnedgången."],
      ["fa", "در حیاط کوچک، گلدانی کنار در باقی مانده بود."],
      ["id", "Penjaga museum mencatat nomor pada setiap kotak."],
      ["vi", "Chiếc đèn giấy treo trước hiên khẽ lay động."],
      ["el", "Στο λιμάνι περίμενε ένα καράβι με λευκά πανιά."],
      ["he", "המכתב האחרון נשאר סגור בתוך המגירה."],
      ["uk", "На полиці стояла чашка з тріснутою ручкою."],
      ["ro", "În sertar se afla o cheie învelită într-o pânză."],
      ["cs", "Za mostem začínala cesta vedoucí k mlýnu."],
      ["th", "บนชั้นไม้มีตะเกียงเก่าวางอยู่ข้างหนังสือ"],
      ["da", "Fyrtårnet blinkede gennem regnen hele natten."],
      ["no", "En liten fugl bygde rede under takskjegget."],
      ["ta", "மழைக்குப் பிறகு தோட்டத்தில் புதிய இலைகள் முளைத்தன."]
    ];
    assert.equal(languageSamples.length, 30);
    for (const [tag, text] of languageSamples) {
      const projection = run(text, { form: 'NFC' });
      assert.equal(projection.status, 'complete', tag + ': normalization');
      assert.equal(projection.normalizedText, text.normalize('NFC'), tag + ': NFC output');
      assert.equal(projection.sourceBoundariesUtf16[0], 0, tag + ': source begins at zero');
      assert.equal(projection.sourceBoundariesUtf16.at(-1), text.length, tag + ': source ends exactly');
      assert.equal(projection.normalizedBoundariesUtf16.at(-1), projection.normalizedText.length,
        tag + ': normalized end offset');
      assert.deepEqual(mapSourceRangeToNormalized(projection, 0, text.length), {
        status: 'complete', startUtf16: 0, endUtf16: projection.normalizedText.length
      }, tag + ': exact full-text range mapping');
    }

    const serialized = JSON.parse(JSON.stringify(result));
    const snapshot = {
      projectId: 'project-a',
      documentId: 'book-a',
      revision: 8,
      text: source
    };
    const restored = restoreReversibleNormalizationProjection(serialized, snapshot);
    assert.equal(restored.status, 'complete');
    assert.equal(restored.projection.engineVersion, '0.3.0');
    assert.equal(restored.projection.segmenter, 'project-owned UAX #29 (Unicode 18.0.0)');

    const previousProjectSerialized = {
      ...serialized,
      engineVersion: '0.2.0',
      segmenter: 'project-owned UAX #29 (Unicode 18.0.0)'
    };
    const restoredPreviousProject = restoreReversibleNormalizationProjection(previousProjectSerialized, snapshot);
    assert.equal(restoredPreviousProject.status, 'complete');
    assert.equal(restoredPreviousProject.projection.engineVersion, '0.3.0');
    assert.equal(restoredPreviousProject.projection.normalizedText, result.normalizedText);

    const legacySerialized = {
      ...serialized,
      engineVersion: '0.1.0',
      segmenter: 'ECMAScript Intl.Segmenter (grapheme)'
    };
    const restoredLegacy = restoreReversibleNormalizationProjection(legacySerialized, snapshot);
    assert.equal(restoredLegacy.status, 'complete');
    assert.equal(restoredLegacy.projection.engineVersion, '0.3.0');
    assert.equal(restoredLegacy.projection.segmenter, 'project-owned UAX #29 (Unicode 18.0.0)');
  } finally {
    Object.defineProperty(Intl, 'Segmenter', segmenterDescriptor);
  }
});

test('NFD descompone una letra y rechaza el offset interior de su grafema', () => {
  const result = run('éx', { form: 'NFD' });
  assert.equal(result.status, 'complete');
  assert.equal(result.normalizedText, 'e\u0301x');
  assert.deepEqual(result.sourceBoundariesUtf16, [0, 1, 2]);
  assert.deepEqual(result.normalizedBoundariesUtf16, [0, 2, 3]);
  assert.deepEqual(mapNormalizedOffsetToSource(result, 1), {
    status: 'rejected',
    error: {
      code: 'offset-inside-normalized-grapheme',
      message: 'El offset divide un grafema normalizado y no tiene una correspondencia exacta.'
    }
  });
  assert.equal(mapNormalizedOffsetToSource(result, 2).offsetUtf16, 1);
});

test('convierte rangos completos en ambas direcciones sin aproximar offsets', () => {
  const result = run('A e\u0301 Z');
  assert.equal(result.status, 'complete');
  assert.deepEqual(mapSourceRangeToNormalized(result, 2, 5), {
    status: 'complete', startUtf16: 2, endUtf16: 4
  });
  assert.deepEqual(mapNormalizedRangeToSource(result, 2, 4), {
    status: 'complete', startUtf16: 2, endUtf16: 5
  });
  assert.equal(mapSourceRangeToNormalized(result, 3, 5).status, 'rejected');
  assert.deepEqual(mapNormalizedRangeToSource(result, 2, 3), {
    status: 'complete', startUtf16: 2, endUtf16: 4
  });
});

test('conserva emoji ZWJ y banderas como unidades indivisibles del mapa', () => {
  const family = '👩‍👩‍👧‍👦';
  const flag = '🇧🇷';
  const source = 'x' + family + flag + 'y';
  const result = run(source, { form: 'NFD' });
  assert.equal(result.status, 'complete');
  assert.equal(result.normalizedText, source);
  assert.equal(result.graphemeCount, 4);
  assert.equal(mapSourceOffsetToNormalized(result, 2).status, 'rejected');
  assert.equal(mapSourceOffsetToNormalized(result, 1 + family.length).status, 'complete');
});

test('preserva la secuencia lógica de escritura RTL y contenido mixto', () => {
  const source = 'A العربية e\u0301 עברית 😀';
  const result = run(source);
  assert.equal(result.status, 'complete');
  assert.equal(result.normalizedText, 'A العربية é עברית 😀');
  assert.equal(result.normalizedText.normalize('NFC'), result.normalizedText);
  assert.equal(mapNormalizedRangeToSource(result, 0, result.normalizedText.length).endUtf16, source.length);
});

test('normaliza Hangul canónico sin perder el rango fuente', () => {
  const jamo = '\u1100\u1161\u11A8';
  const result = run(jamo, { form: 'NFC' });
  assert.equal(result.status, 'complete');
  assert.equal(result.normalizedText, '각');
  assert.equal(result.source.textLengthUtf16, 3);
  assert.equal(result.normalizedTextLengthUtf16, 1);
  assert.deepEqual(mapNormalizedRangeToSource(result, 0, 1), {
    status: 'complete', startUtf16: 0, endUtf16: 3
  });
});

test('mantiene CRLF y solo permite mapear sus extremos', () => {
  const result = run('uno\r\ndos');
  assert.equal(result.status, 'complete');
  assert.equal(result.normalizedText, 'uno\r\ndos');
  assert.equal(mapSourceOffsetToNormalized(result, 4).status, 'rejected');
  assert.equal(mapSourceOffsetToNormalized(result, 5).status, 'complete');
});

test('texto vacío genera un mapa con un solo límite', () => {
  const result = run('');
  assert.equal(result.status, 'complete');
  assert.deepEqual(result.sourceBoundariesUtf16, [0]);
  assert.deepEqual(result.normalizedBoundariesUtf16, [0]);
  assert.deepEqual(mapSourceRangeToNormalized(result, 0, 0), {
    status: 'complete', startUtf16: 0, endUtf16: 0
  });
});

test('rechaza UTF-16 malformado sin sustituirlo', () => {
  const result = run('abc\ud800');
  assert.equal(result.status, 'rejected');
  assert.equal(result.error.code, 'ill-formed-utf16');
  assert.equal(result.error.offsetUtf16, 3);
});

test('rechaza normalización de compatibilidad y no aplica NFKC silenciosamente', () => {
  const result = run('①', { form: 'NFKC' });
  assert.equal(result.status, 'rejected');
  assert.equal(result.error.code, 'unsupported-normalization-form');
  assert.equal(run('①').normalizedText, '①');
});

test('aplica límites de fuente, salida y grafemas antes de devolver un mapa', () => {
  assert.equal(run('abc', { limits: { maxSourceUnits: 2 } }).error.code, 'source-text-budget-exceeded');
  assert.equal(run('abc', { limits: { maxOutputUnits: 2 } }).error.code, 'normalized-text-budget-exceeded');
  assert.equal(run('abcd', { limits: { maxGraphemes: 3 } }).error.code, 'grapheme-budget-exceeded');
  assert.equal(run('abc', { limits: { maxGraphemes: 0 } }).error.code, 'invalid-normalization-limits');
});

test('el mapa rechaza límites inválidos, desordenados o de longitud incoherente', () => {
  const result = run('éx');
  assert.equal(result.status, 'complete');
  const bad = {
    ...result,
    sourceBoundariesUtf16: [0, 2, 1],
  };
  assert.equal(mapNormalizedOffsetToSource(bad, 0).status, 'rejected');
  const badLength = { ...result, normalizedTextLengthUtf16: 999 };
  assert.equal(mapSourceOffsetToNormalized(badLength, 0).status, 'rejected');
});

test('rechaza mapas congelados falsificados que no fueron creados o restaurados por el motor', () => {
  const genuine = run('éx');
  assert.equal(genuine.status, 'complete');

  // El objeto y los arreglos están congelados y cumplen las comprobaciones
  // superficiales de forma, pero la tabla fuente contiene un límite duplicado.
  const forged = Object.freeze({
    ...genuine,
    source: Object.freeze({ ...genuine.source }),
    sourceBoundariesUtf16: Object.freeze([0, 2, 2]),
    normalizedBoundariesUtf16: Object.freeze([0, 1, 2])
  });

  assert.equal(Object.isFrozen(forged), true);
  assert.equal(Object.isFrozen(forged.sourceBoundariesUtf16), true);
  assert.deepEqual(mapSourceOffsetToNormalized(forged, 2), {
    status: 'rejected',
    error: {
      code: 'invalid-normalization-map',
      message: 'La proyección o su mapa de offsets no son válidos.'
    }
  });
  assert.deepEqual(mapNormalizedOffsetToSource(forged, 2), {
    status: 'rejected',
    error: {
      code: 'invalid-normalization-map',
      message: 'La proyección o su mapa de offsets no son válidos.'
    }
  });
});

test('conserva identidad de revisión, es determinista e inmutable', () => {
  const source = 'Cafe\u0301';
  const first = run(source);
  const second = run(source);
  assert.deepEqual(first, second);
  assert.equal(first.source.projectId, 'project-a');
  assert.equal(first.source.documentId, 'book-a');
  assert.equal(first.source.revision, 8);
  assert.equal(Object.isFrozen(first), true);
  assert.equal(Object.isFrozen(first.source), true);
  assert.equal(Object.isFrozen(first.sourceBoundariesUtf16), true);
  assert.equal(Object.isFrozen(first.normalizedBoundariesUtf16), true);
  assert.equal(source, 'Cafe\u0301');
});

test('rechaza solicitud e identidad incompletas', () => {
  assert.equal(normalize(null).status, 'rejected');
  assert.equal(normalize({ projectId: '', documentId: 'd', revision: 0, text: '' }).status, 'rejected');
  assert.equal(normalize({ projectId: 'p', documentId: 'd', revision: -1, text: '' }).status, 'rejected');
});


test('mantiene offsets en muestras CJK, tailandés, devanagari, bengalí, tamil y RTL', () => {
  const source = 'English 中文 日本語 한국어 ภาษาไทย हिन्दी বাংলা தமிழ் العربية اردو فارسی e\u0323\u0302';
  const result = run(source, { form: 'NFC' });
  assert.equal(result.status, 'complete');
  assert.equal(result.normalizedText, source.normalize('NFC'));
  assert.equal(result.sourceBoundariesUtf16[0], 0);
  assert.equal(result.sourceBoundariesUtf16.at(-1), source.length);
  assert.deepEqual(mapNormalizedRangeToSource(result, 0, result.normalizedText.length), {
    status: 'complete', startUtf16: 0, endUtf16: source.length
  });
  const combiningStart = source.indexOf('e\u0323');
  assert.equal(mapSourceOffsetToNormalized(result, combiningStart + 1).status, 'rejected');
});


test('restaura un mapa JSON verificando límites antes de habilitar búsquedas', () => {
  const original = run('Cafe\u0301 😀');
  assert.equal(original.status, 'complete');
  const serialized = JSON.parse(JSON.stringify(original));
  const sourceSnapshot = {
    projectId: 'project-a', documentId: 'book-a', revision: 8, text: 'Cafe\u0301 😀'
  };
  const restored = restoreReversibleNormalizationProjection(serialized, sourceSnapshot);
  assert.equal(restored.status, 'complete');
  assert.equal(Object.isFrozen(restored.projection), true);
  assert.equal(Object.isFrozen(restored.projection.sourceBoundariesUtf16), true);
  assert.deepEqual(restored.projection.sourceBoundariesUtf16, [0, 1, 2, 3, 5, 6, 8]);
  assert.deepEqual(restored.projection.normalizedBoundariesUtf16, [0, 1, 2, 3, 4, 5, 7]);
  assert.deepEqual(mapNormalizedOffsetToSource(restored.projection, 4), {
    status: "complete",
    offsetUtf16: 5
  });

  const corrupted = {
    ...serialized,
    sourceBoundariesUtf16: [0, 1, 4, 3, 6, 7, 8]
  };
  const rejected = restoreReversibleNormalizationProjection(corrupted, sourceSnapshot);
  assert.equal(rejected.status, 'rejected');
  assert.equal(rejected.error.code, 'invalid-normalization-boundaries');
  const mismatched = restoreReversibleNormalizationProjection(serialized, {
    ...sourceSnapshot, revision: 9
  });
  assert.equal(mismatched.status, 'rejected');
  assert.equal(mismatched.error.code, 'source-snapshot-mismatch');
  const wrongText = restoreReversibleNormalizationProjection(serialized, {
    ...sourceSnapshot, text: 'Dafe\u0301 😀'
  });
  assert.equal(wrongText.status, 'rejected');
  assert.equal(wrongText.error.code, 'source-normalization-mismatch');
  assert.equal(restoreReversibleNormalizationProjection(serialized).status, 'rejected');
});
