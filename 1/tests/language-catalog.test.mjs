import test from 'node:test';
import assert from 'node:assert/strict';
import {
  LANGUAGE_CATALOG,
  LANGUAGE_CATALOG_EXPECTED_COUNT,
  LANGUAGE_CATALOG_VERSION,
  listLanguageCatalog,
  resolveLanguageTag
} from '../dist/language-catalog.js';

test('publica exactamente los 30 idiomas base del proyecto, sin duplicados', () => {
  const catalog = listLanguageCatalog();
  assert.equal(LANGUAGE_CATALOG_VERSION, '1.0.0');
  assert.equal(LANGUAGE_CATALOG_EXPECTED_COUNT, 30);
  assert.equal(catalog.length, 30);
  assert.equal(new Set(catalog.map((entry) => entry.tag)).size, 30);
  assert.deepEqual(catalog.map((entry) => entry.tag), [
    'en', 'zh', 'es', 'fr', 'de', 'ru', 'ja', 'pt', 'it', 'ar',
    'ko', 'nl', 'hi', 'bn', 'ur', 'tr', 'pl', 'sv', 'fa', 'id',
    'vi', 'el', 'he', 'uk', 'ro', 'cs', 'th', 'da', 'no', 'ta'
  ]);
});


test('cada idioma base se resuelve sin inferir una variante regional', () => {
  for (const entry of LANGUAGE_CATALOG) {
    const resolved = resolveLanguageTag(entry.tag);
    assert.equal(resolved.status, 'catalogued', entry.tag);
    assert.equal(resolved.canonicalTag, entry.tag, entry.tag);
    assert.equal(resolved.baseLanguage, entry.tag, entry.tag);
    assert.equal(resolved.isVariant, false, entry.tag);
  }
});


test('resuelve variantes BCP 47 frecuentes con capitalización canónica', () => {
  const examples = [
    ['EN-us', 'en-US'],
    ['pt-br', 'pt-BR'],
    ['zh-hans-cn', 'zh-Hans-CN'],
    ['zh-hant-tw', 'zh-Hant-TW'],
    ['es-419', 'es-419'],
    ['ur-pk', 'ur-PK'],
    ['fa-ir', 'fa-IR']
  ];
  for (const [input, expected] of examples) {
    const result = resolveLanguageTag(input);
    assert.equal(result.status, 'catalogued', input);
    assert.equal(result.canonicalTag, expected, input);
    assert.equal(result.isVariant, true, input);
  }
});


test('preserva la diferencia entre chino simplificado, tradicional y códigos regionales', () => {
  const simplified = resolveLanguageTag('zh-Hans');
  const traditional = resolveLanguageTag('zh-Hant');
  const mainland = resolveLanguageTag('zh-CN');
  const taiwan = resolveLanguageTag('zh-TW');
  assert.equal(simplified.status, 'catalogued');
  assert.equal(traditional.status, 'catalogued');
  assert.equal(mainland.status, 'catalogued');
  assert.equal(taiwan.status, 'catalogued');
  assert.equal(simplified.canonicalTag, 'zh-Hans');
  assert.equal(traditional.canonicalTag, 'zh-Hant');
  assert.equal(simplified.profile.tag, 'zh');
  assert.equal(traditional.profile.tag, 'zh');
});


test('conserva perfiles de escritura compuesta japonesa y coreana', () => {
  const japanese = resolveLanguageTag('ja-JP');
  const korean = resolveLanguageTag('ko-KR');
  assert.equal(japanese.status, 'catalogued');
  assert.deepEqual(japanese.profile.scripts, ['Hani', 'Hira', 'Kana']);
  assert.equal(korean.status, 'catalogued');
  assert.deepEqual(korean.profile.scripts, ['Hang', 'Hani']);
});


test('declara dirección por defecto RTL sin sustituir el perfil bidi por bloque', () => {
  for (const tag of ['ar', 'ur', 'fa', 'he']) {
    const result = resolveLanguageTag(tag);
    assert.equal(result.status, 'catalogued', tag);
    assert.equal(result.profile.defaultDirection, 'rtl', tag);
  }
  assert.equal(resolveLanguageTag('en').status, 'catalogued');
  const english = resolveLanguageTag('en');
  assert.equal(english.status, 'catalogued');
  assert.equal(english.profile.defaultDirection, 'ltr');
});


test('no reduce una región válida pero no catalogada al idioma base', () => {
  const result = resolveLanguageTag('pt-AO');
  assert.equal(result.status, 'unsupported-variant');
  assert.equal(result.baseLanguage, 'pt');
  assert.deepEqual(result.acceptedTags, ['pt', 'pt-BR', 'pt-PT']);
});


test('no reduce variantes de idioma base ausente como nb o nn a noruego no', () => {
  assert.equal(resolveLanguageTag('nb-NO').status, 'unsupported-language');
  assert.equal(resolveLanguageTag('nn-NO').status, 'unsupported-language');
});


test('no confunde idioma no catalogado con variante no registrada', () => {
  const result = resolveLanguageTag('xx-US');
  assert.equal(result.status, 'unsupported-language');
  assert.equal(result.baseLanguage, 'xx');
});


test('mantiene und y mul como estados especiales sin inventar un perfil', () => {
  assert.deepEqual(resolveLanguageTag('und'), {
    status: 'undetermined',
    requestedTag: 'und',
    canonicalTag: 'und',
    explanation: 'language-not-yet-determined'
  });
  assert.deepEqual(resolveLanguageTag('MUL'), {
    status: 'multiple-languages',
    requestedTag: 'mul',
    canonicalTag: 'mul',
    explanation: 'multiple-languages-present'
  });
});


test('distingue espacios externos de etiquetas con forma BCP 47 no admitida', () => {
  for (const tag of [' en', 'en ']) {
    assert.equal(resolveLanguageTag(tag).status, 'rejected', tag);
  }
  for (const tag of ['es_MX', 'en--US', 'es-419-extra']) {
    assert.equal(resolveLanguageTag(tag).status, 'unsupported-tag-shape', tag);
  }
});


test('rechaza extensiones y subtags privados no registrados en vez de ignorarlos', () => {
  for (const tag of ['en-US-u-ca-gregory', 'zh-Hans-x-book', 'x-private']) {
    assert.equal(resolveLanguageTag(tag).status, 'unsupported-tag-shape', tag);
  }
});


test('rechaza valores no string y etiquetas excesivamente largas', () => {
  assert.equal(resolveLanguageTag(null).status, 'rejected');
  assert.equal(resolveLanguageTag(12).status, 'rejected');
  assert.equal(resolveLanguageTag('a'.repeat(129)).status, 'rejected');
});


test('el catálogo, sus variantes y sus escrituras son inmutables', () => {
  assert.ok(Object.isFrozen(LANGUAGE_CATALOG));
  for (const entry of LANGUAGE_CATALOG) {
    assert.ok(Object.isFrozen(entry));
    assert.ok(Object.isFrozen(entry.scripts));
    assert.ok(Object.isFrozen(entry.variants));
    assert.ok(entry.variants.every((tag) => typeof tag === 'string'));
  }
});


test('cada perfil declara al menos una escritura y una dirección por defecto válida', () => {
  for (const entry of LANGUAGE_CATALOG) {
    assert.ok(entry.scripts.length > 0, entry.tag);
    assert.ok(entry.scripts.every((script) => /^[A-Z][a-z]{3}$/.test(script)), entry.tag);
    assert.ok(['ltr', 'rtl'].includes(entry.defaultDirection), entry.tag);
  }
});
