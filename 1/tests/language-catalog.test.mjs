import test from 'node:test';
import assert from 'node:assert/strict';
import {
  LANGUAGE_CATALOG,
  LANGUAGE_CATALOG_EXPECTED_COUNT,
  LANGUAGE_CATALOG_VERSION,
  listLanguageCatalog,
  parseLanguageTag,
  resolveLanguageTag
} from '../dist/language-catalog.js';

test('publica exactamente los 30 idiomas base del proyecto, sin duplicados', () => {
  const catalog = listLanguageCatalog();
  assert.equal(LANGUAGE_CATALOG_VERSION, '1.2.0');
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


test('verifica exhaustivamente las 97 etiquetas base y variantes del catálogo', () => {
  const allTags = LANGUAGE_CATALOG.flatMap(entry => [entry.tag, ...entry.variants]);
  assert.equal(allTags.length, 97, '30 idiomas base + 67 variantes explícitas');
  assert.equal(new Set(allTags.map(tag => tag.toLowerCase())).size, 97,
    'las etiquetas no deben duplicarse ignorando mayúsculas');
  for (const tag of allTags) {
    const resolved = resolveLanguageTag(tag);
    assert.equal(resolved.status, 'catalogued', tag);
    assert.equal(resolved.canonicalTag, tag, tag);
    assert.equal(resolved.baseLanguage, LANGUAGE_CATALOG.find(entry =>
      entry.tag === tag || entry.variants.some(variant => variant.toLowerCase() === tag.toLowerCase())
    )?.tag, tag);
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


test('preserva Bokmål y Nynorsk como etiquetas distintas dentro del paquete noruego', () => {
  for (const [tag, expected] of [['nb', 'nb'], ['nb-NO', 'nb-NO'], ['nn', 'nn'], ['nn-NO', 'nn-NO']]) {
    const result = resolveLanguageTag(tag);
    assert.equal(result.status, 'catalogued', tag);
    assert.equal(result.canonicalTag, expected, tag);
    assert.equal(result.baseLanguage, 'no', tag);
    assert.equal(result.profile.tag, 'no', tag);
    assert.equal(result.isVariant, true, tag);
  }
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
  for (const tag of ['es_MX', 'en--US', 'en-US-Latn', 'en-a', 'x']) {
    assert.equal(resolveLanguageTag(tag).status, 'unsupported-tag-shape', tag);
  }
  assert.equal(resolveLanguageTag('es-419-extra').status, 'unsupported-variant');
});


test('analiza extensiones y uso privado BCP 47 sin declararlos soportados', () => {
  for (const tag of ['en-US-u-ca-gregory', 'zh-Hans-x-book']) {
    const result = resolveLanguageTag(tag);
    assert.equal(result.status, 'unsupported-variant', tag);
    assert.equal(result.parsedTag.kind, 'language');
    assert.equal(result.baseLanguage, tag.startsWith('en') ? 'en' : 'zh');
  }
  const privateOnly = resolveLanguageTag('x-private');
  assert.equal(privateOnly.status, 'private-use-only');
  assert.deepEqual(privateOnly.parsedTag.privateUse, ['private']);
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


test('parseLanguageTag canonicaliza script/region sin depender del locale del runtime',()=>{
 const r=parseLanguageTag('ZH-hAnT-tW');assert.equal(r.status,'parsed');assert.equal(r.parsed.canonicalTag,'zh-Hant-TW');assert.equal(r.parsed.script,'Hant');assert.equal(r.parsed.region,'TW');
});
test('analiza hasta tres subtags extlang antes de script y region',()=>{
 const r=parseLanguageTag('zh-cmn-Hans-CN');assert.equal(r.status,'parsed');assert.equal(r.parsed.canonicalTag,'zh-cmn-Hans-CN');assert.deepEqual(r.parsed.extlangs,['cmn']);
});
test('reconoce variantes numericas y alfanumericas por forma',()=>{
 for(const tag of ['de-1901','en-1996','sl-rozaj','en-oxendict','de-CH-1901-1996'])assert.equal(parseLanguageTag(tag).status,'parsed',tag);
});
test('conserva extensiones multiples y private use final',()=>{
 const r=parseLanguageTag('EN-us-U-ca-gregory-a-FOO-BAR-x-Book-Local');assert.equal(r.status,'parsed');assert.equal(r.parsed.canonicalTag,'en-US-u-ca-gregory-a-foo-bar-x-book-local');assert.deepEqual(r.parsed.extensions,[{singleton:'u',subtags:['ca','gregory']},{singleton:'a',subtags:['foo','bar']}]);assert.deepEqual(r.parsed.privateUse,['book','local']);
});
test('reconoce etiqueta solo privada sin inferir idioma',()=>{
 const r=parseLanguageTag('X-Local-Book-Edition2');assert.equal(r.status,'parsed');assert.equal(r.parsed.kind,'private-use-only');assert.equal(r.parsed.canonicalTag,'x-local-book-edition2');
});
test('reconoce las 26 etiquetas grandfathered sin reinterpretar idioma base',()=>{
 const tags=['en-GB-oed','i-ami','i-bnn','i-default','i-enochian','i-hak','i-klingon','i-lux','i-mingo','i-navajo','i-pwn','i-tao','i-tay','i-tsu','sgn-BE-FR','sgn-BE-NL','sgn-CH-DE','art-lojban','cel-gaulish','no-bok','no-nyn','zh-guoyu','zh-hakka','zh-min','zh-min-nan','zh-xiang'];assert.equal(tags.length,26);
 for(const tag of tags){const r=parseLanguageTag(tag.toUpperCase());assert.equal(r.status,'parsed');assert.equal(r.parsed.kind,'grandfathered');assert.equal(r.parsed.canonicalTag.toLowerCase(),tag.toLowerCase());}
});
test('resolver conserva grandfathered en estado separado',()=>{
 for(const tag of ['i-klingon','no-bok','zh-min-nan','en-GB-oed']){const r=resolveLanguageTag(tag);assert.equal(r.status,'unsupported-grandfathered-tag');assert.equal(r.parsedTag.kind,'grandfathered');}
});
test('rechaza variantes y singletons duplicados',()=>{
 const v=parseLanguageTag('sl-rozaj-ROZAJ');assert.equal(v.status,'rejected');assert.equal(v.error.code,'duplicate-variant-subtag');
 const e=parseLanguageTag('en-a-foo-A-bar');assert.equal(e.status,'rejected');assert.equal(e.error.code,'duplicate-extension-singleton');
});
test('rechaza extensiones incompletas, orden imposible y subtag excesivo',()=>{
 for(const tag of ['en-a','en-x','en-US-Latn','zh-Hans-CN-Latn','en-123456789'])assert.equal(parseLanguageTag(tag).status,'rejected',tag);
});
test('resolver conserva toda la estructura de tags no catalogados y evita fallback',()=>{
 const r=resolveLanguageTag('PT-br-u-nu-latn-x-author-copy');assert.equal(r.status,'unsupported-variant');assert.equal(r.baseLanguage,'pt');assert.equal(r.parsedTag.canonicalTag,'pt-BR-u-nu-latn-x-author-copy');assert.deepEqual(r.parsedTag.extensions,[{singleton:'u',subtags:['nu','latn']}]);assert.deepEqual(r.parsedTag.privateUse,['author','copy']);
});
test('separa private use, idioma desconocido y extension privada',()=>{
 assert.equal(resolveLanguageTag('x-local-book').status,'private-use-only');assert.equal(resolveLanguageTag('nb-NO').status,'catalogued');assert.equal(resolveLanguageTag('en-x-private').status,'unsupported-variant');
});
test('parseo sintactico no certifica pertenencia al registro IANA',()=>{
 assert.equal(parseLanguageTag('en-zzzz-unknown').status,'parsed');const r=resolveLanguageTag('en-zzzz-unknown');assert.equal(r.status,'unsupported-variant');assert.match(r.error.message,/no se afirma validez IANA/i);
});
