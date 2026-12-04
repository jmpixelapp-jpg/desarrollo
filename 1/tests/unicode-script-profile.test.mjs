import test from 'node:test';
import assert from 'node:assert/strict';
import {
  profileUnicodeScriptAndDirection as profile,
  MAX_SCRIPT_PROFILE_TEXT_UNITS,
  MAX_UNICODE_BIDI_OVERRIDE_OCCURRENCES,
  MAX_UNICODE_BIDI_CONTROL_ISSUES
} from '../dist/unicode-script-profile.js';

const run = (text, extra = {}) => profile({
  projectId: 'p-1', documentId: 'd-1', revision: 3,
  blockId: 'block-7', startUtf16: 120, text, ...extra
});

test('detecta escritura latina sin inferir idioma ni variante', () => {
  const result = run('Español português English');
  assert.equal(result.status, 'complete');
  assert.equal(result.writingSystem.status, 'single-script');
  assert.deepEqual(result.writingSystem.scripts, [{ code: 'Latn', count: 23, direction: 'ltr' }]);
  assert.deepEqual(result.language, {
    tag: 'und', status: 'undetermined',
    reason: 'script-profile-is-not-language-detection'
  });
  assert.equal(result.direction.flow, 'ltr');
});

test('reconoce cirílico y griego como escrituras distintas', () => {
  assert.deepEqual(run('Привет мир').writingSystem.scripts.map(x => x.code), ['Cyrl']);
  assert.deepEqual(run('Καλημέρα κόσμε').writingSystem.scripts.map(x => x.code), ['Grek']);
});

test('reconoce árabe y hebreo como RTL sin decidir el idioma', () => {
  const arabic = run('العربية');
  const hebrew = run('עברית');
  assert.equal(arabic.direction.flow, 'rtl');
  assert.equal(arabic.direction.firstStrong, 'rtl');
  assert.deepEqual(arabic.writingSystem.scripts.map(x => x.code), ['Arab']);
  assert.equal(hebrew.direction.flow, 'rtl');
  assert.deepEqual(hebrew.writingSystem.scripts.map(x => x.code), ['Hebr']);
  assert.equal(arabic.language.tag, 'und');
  assert.equal(hebrew.language.tag, 'und');
});

test('reconoce Han pero no confunde chino con japonés', () => {
  const result = run('中文漢字');
  assert.equal(result.writingSystem.status, 'single-script');
  assert.deepEqual(result.writingSystem.scripts.map(x => x.code), ['Hani']);
  assert.equal(result.language.tag, 'und');
});

test('detecta mezcla de Han, Hiragana y Katakana en japonés', () => {
  const result = run('日本語かなカナ');
  assert.equal(result.writingSystem.status, 'mixed-script');
  assert.deepEqual(result.writingSystem.scripts.map(x => x.code), ['Hani', 'Hira', 'Kana']);
  assert.equal(result.direction.flow, 'ltr');
  assert.equal(result.language.tag, 'und');
});

test('reconoce Hangul y Han mezclados en bloques coreanos', () => {
  const result = run('한국어 漢字');
  assert.equal(result.writingSystem.status, 'mixed-script');
  assert.deepEqual(result.writingSystem.scripts.map(x => x.code), ['Hani', 'Hang']);
});

test('reconoce Devanagari, Bengali, Thai y Tamil', () => {
  const samples = [
    ['नमस्ते', 'Deva'],
    ['বাংলা', 'Beng'],
    ['ภาษาไทย', 'Thai'],
    ['தமிழ்', 'Taml']
  ];
  for (const [sample, code] of samples) {
    const result = run(sample);
    assert.equal(result.writingSystem.status, 'single-script', sample);
    assert.deepEqual(result.writingSystem.scripts.map(x => x.code), [code], sample);
  }
});

test('mide dirección mixta y conserva el primer carácter fuerte', () => {
  const result = run('مرحبا English');
  assert.equal(result.direction.flow, 'mixed');
  assert.equal(result.direction.firstStrong, 'rtl');
  assert.ok(result.direction.rtlLetterCount > 0);
  assert.ok(result.direction.ltrLetterCount > 0);
  const reversed = run('English مرحبا');
  assert.equal(reversed.direction.flow, 'mixed');
  assert.equal(reversed.direction.firstStrong, 'ltr');
});

test('cuenta controles bidi sin afirmar resolver el algoritmo bidi completo', () => {
  const result = run('abc\u200fאבג\u2067x\u2069');
  assert.equal(result.direction.bidiControlCount, 3);
  assert.equal(result.direction.flow, 'mixed');
  assert.equal(result.direction.limitation, 'not-full-unicode-bidi-resolution');
});

test('audita pares de embedding e isolate sin ejecutar reordenación visual', () => {
  const result = run('A\u2068\u202bאב\u202c\u2069B');
  assert.equal(result.direction.controlAudit.balanced, true);
  assert.equal(result.direction.controlAudit.controlCount, 4);
  assert.equal(result.direction.controlAudit.matchedPairCount, 2);
  assert.equal(result.direction.controlAudit.unclosedEmbeddingCount, 0);
  assert.equal(result.direction.controlAudit.unclosedIsolateCount, 0);
  assert.deepEqual(result.direction.controlAudit.issues, []);
});

test('marca PDF y PDI sin apertura correspondiente con offsets UTF-16 absolutos', () => {
  const result = run('A\u202cB\u2069');
  const audit = result.direction.controlAudit;
  assert.equal(audit.balanced, false);
  assert.equal(audit.unmatchedPdfCount, 1);
  assert.equal(audit.unmatchedPdiCount, 1);
  assert.deepEqual(audit.issues.map(issue => issue.code), ['unmatched-pdf', 'unmatched-pdi']);
  assert.deepEqual(audit.issues.map(issue => issue.startUtf16), [121, 123]);
});

test('informa embeddings e isolates que permanecen abiertos al final del bloque', () => {
  const result = run('\u202aאב\u2067x');
  const audit = result.direction.controlAudit;
  assert.equal(audit.balanced, false);
  assert.equal(audit.unclosedEmbeddingCount, 1);
  assert.equal(audit.unclosedIsolateCount, 1);
  assert.deepEqual(audit.issues.map(issue => issue.code), ['unclosed-embedding', 'unclosed-isolate']);
  assert.deepEqual(audit.issues.map(issue => issue.startUtf16), [120, 123]);
});

test('PDI termina el isolate y los embeddings anidados; LRM/RLM se cuentan sin emparejar', () => {
  const nested = run('\u2066\u202aabc\u2069');
  assert.equal(nested.direction.controlAudit.balanced, true);
  assert.equal(nested.direction.controlAudit.matchedPairCount, 1);
  assert.equal(nested.direction.controlAudit.unclosedEmbeddingCount, 0);

  const marks = run('a\u200eא\u200f');
  assert.equal(marks.direction.controlAudit.balanced, true);
  assert.equal(marks.direction.controlAudit.directionalMarkCount, 2);
  assert.equal(marks.direction.controlAudit.matchedPairCount, 0);
});

test('distingue texto neutral, solo dígitos y emoji de un bloque con letras', () => {
  for (const sample of ['', '12345 — …', '😀👩‍🚀🇧🇷']) {
    const result = run(sample);
    assert.equal(result.writingSystem.status, 'no-letters');
    assert.equal(result.direction.flow, 'neutral');
    assert.deepEqual(result.writingSystem.scripts, []);
  }
});

test('informa letras de escrituras no incluidas sin adjudicarlas a otra escritura', () => {
  const result = run('ሰላም');
  assert.equal(result.writingSystem.status, 'unclassified');
  assert.equal(result.writingSystem.unclassifiedLetterCount, 3);
  assert.deepEqual(result.writingSystem.scripts, []);
  assert.equal(result.language.tag, 'und');
  assert.equal(result.direction.flow, 'unclassified');
});

test('informa mezcla de script reconocido y letras no clasificadas', () => {
  const result = run('A ሰ');
  assert.equal(result.writingSystem.status, 'mixed-script');
  assert.equal(result.writingSystem.unclassifiedLetterCount, 1);
  assert.deepEqual(result.writingSystem.scripts.map(x => x.code), ['Latn']);
  assert.equal(result.direction.flow, 'partially-determined');
});

test('mantiene marcas heredadas y offsets absolutos del bloque', () => {
  const text = 'e\u0301 العربية';
  const result = run(text, { startUtf16: 500, documentTextLengthUtf16: 900 });
  assert.equal(result.status, 'complete');
  assert.equal(result.source.startUtf16, 500);
  assert.equal(result.source.endUtf16, 500 + text.length);
  assert.equal(result.source.textLengthUtf16, text.length);
  assert.equal(result.writingSystem.scripts.find(x => x.code === 'Latn')?.count, 1);
  assert.equal(result.writingSystem.scripts.find(x => x.code === 'Arab')?.count, 7);
});

test('rechaza bloque fuera de rango del documento y overflow de offset', () => {
  assert.equal(run('abc', { documentTextLengthUtf16: 122 }).error.code, 'source-range-out-of-document');
  assert.equal(run('x', { startUtf16: Number.MAX_SAFE_INTEGER }).error.code, 'source-offset-overflow');
});

test('rechaza identidades, offsets y UTF-16 malformado', () => {
  assert.equal(profile(null).status, 'rejected');
  assert.equal(profile({ projectId: '', documentId: 'd', revision: 0, blockId: 'b', startUtf16: 0, text: '' }).status, 'rejected');
  assert.equal(run('x', { startUtf16: -1 }).status, 'rejected');
  const malformed = run('abc\ud800');
  assert.equal(malformed.error.code, 'ill-formed-utf16');
  assert.equal(malformed.error.offsetUtf16, 123);
});

test('aplica presupuesto de texto y rechaza límites superiores inválidos', () => {
  assert.equal(run('abcd', { limits: { maxTextUnits: 3 } }).error.code, 'text-budget-exceeded');
  assert.equal(run('abc', { limits: { maxTextUnits: MAX_SCRIPT_PROFILE_TEXT_UNITS + 1 } }).error.code, 'invalid-text-budget');
  assert.equal(run('abc', { limits: 'invalid' }).status, 'rejected');
});

test('la misma entrada produce resultado estable e inmutable', () => {
  const first = run('日本語 العربية');
  const second = run('日本語 العربية');
  assert.deepEqual(first, second);
  assert.equal(Object.isFrozen(first), true);
  assert.equal(Object.isFrozen(first.source), true);
  assert.equal(Object.isFrozen(first.writingSystem), true);
  assert.equal(Object.isFrozen(first.writingSystem.scripts), true);
  assert.equal(Object.isFrozen(first.direction), true);
});


test("señala LRO/RLO como sobreescrituras direccionales aunque los pares estén balanceados", () => {
  const source = "archivo.txt " + String.fromCodePoint(0x202e) + "gpj" + String.fromCodePoint(0x202c);
  const result = run(source, { startUtf16: 700 });
  assert.equal(result.status, "complete");
  assert.equal(result.engineVersion, "0.2.3");
  const audit = result.direction.controlAudit;
  const overrideOffset = 700 + source.indexOf(String.fromCodePoint(0x202e));
  assert.equal(audit.balanced, true, "pair balance and directional safety are separate");
  assert.equal(audit.controlCount, 2);
  assert.equal(audit.overrideControlCount, 1);
  assert.deepEqual(audit.overrideControls, [{
    kind: "right-to-left-override",
    startUtf16: overrideOffset,
    endUtf16: overrideOffset + 1
  }]);
  assert.equal(audit.omittedOverrideControls, 0);

  const leftToRight = run(String.fromCodePoint(0x202d) + "abc" + String.fromCodePoint(0x202c));
  assert.equal(leftToRight.direction.controlAudit.overrideControlCount, 1);
  assert.equal(leftToRight.direction.controlAudit.overrideControls[0].kind, "left-to-right-override");
});

test("limita las ubicaciones retenidas de overrides bidi sin perder el conteo total", () => {
  const pairs = MAX_UNICODE_BIDI_OVERRIDE_OCCURRENCES + 19;
  const source = (String.fromCodePoint(0x202e) + String.fromCodePoint(0x202c)).repeat(pairs);
  const result = run(source);
  assert.equal(result.status, "complete");
  const audit = result.direction.controlAudit;
  assert.equal(audit.balanced, true);
  assert.equal(audit.overrideControlCount, pairs);
  assert.equal(audit.overrideControls.length, MAX_UNICODE_BIDI_OVERRIDE_OCCURRENCES);
  assert.equal(audit.omittedOverrideControls, 19);
});


test("acota las ubicaciones de incidencias bidi y conserva el total estructural", () => {
  const issueTotal = MAX_UNICODE_BIDI_CONTROL_ISSUES + 17;
  const source = String.fromCodePoint(0x202c).repeat(issueTotal);
  const result = run(source, { startUtf16: 1_500 });
  assert.equal(result.status, "complete");
  const audit = result.direction.controlAudit;
  assert.equal(audit.balanced, false);
  assert.equal(audit.unmatchedPdfCount, issueTotal);
  assert.equal(audit.issueCount, issueTotal);
  assert.equal(audit.issues.length, MAX_UNICODE_BIDI_CONTROL_ISSUES);
  assert.equal(audit.omittedIssueCount, 17);
  assert.ok(audit.issues.every(issue => issue.code === "unmatched-pdf"));
  assert.equal(audit.issues[0].startUtf16, 1_500);
  assert.equal(audit.issues.at(-1).startUtf16, 1_500 + MAX_UNICODE_BIDI_CONTROL_ISSUES - 1);
});


test('la auditoría bidi no escanea el stack completo por cada PDI sin isolate', () => {
  const nesting = 50_000;
  const text = '\u202a'.repeat(nesting) + '\u2069'.repeat(nesting);
  const result = run(text);
  assert.equal(result.status, 'complete');
  const audit = result.direction.controlAudit;
  assert.equal(audit.controlCount, nesting * 2);
  assert.equal(audit.unmatchedPdiCount, nesting);
  assert.equal(audit.unclosedEmbeddingCount, nesting);
  assert.equal(audit.matchedPairCount, 0);
  assert.equal(audit.issueCount, nesting * 2);
  assert.equal(audit.issues.length, MAX_UNICODE_BIDI_CONTROL_ISSUES);
  assert.equal(audit.omittedIssueCount, nesting * 2 - MAX_UNICODE_BIDI_CONTROL_ISSUES);
  assert.equal(audit.balanced, false);
});


test('conserva el anidamiento de isolates y embeddings al cerrar con PDI', () => {
  const text = '\u2066\u202a\u2067\u202btexto\u202c\u2069\u202c\u2069';
  const result = run(text);
  assert.equal(result.status, 'complete');
  const audit = result.direction.controlAudit;
  assert.equal(audit.balanced, true);
  assert.equal(audit.controlCount, 8);
  assert.equal(audit.matchedPairCount, 4);
  assert.equal(audit.unmatchedPdfCount, 0);
  assert.equal(audit.unmatchedPdiCount, 0);
  assert.equal(audit.unclosedEmbeddingCount, 0);
  assert.equal(audit.unclosedIsolateCount, 0);
  assert.deepEqual(audit.issues, []);
});


test("Bidi_Control de Unicode 18 se cuenta y audita sin depender del regex del host",()=>{
 const controls=String.fromCodePoint(
  0x061c,0x200e,0x200f,0x202a,0x202b,0x202c,0x202d,0x202e,0x2066,0x2067,0x2068,0x2069
 );
 const result=run("A"+controls+"B");
 const audit=result.direction.controlAudit;
 assert.equal(audit.controlCount,12);
 assert.equal(audit.directionalMarkCount,3);
 assert.equal(audit.overrideControlCount,2);
 assert.equal(audit.matchedPairCount,2);
 assert.equal(audit.unmatchedPdfCount,0);
 assert.equal(audit.unmatchedPdiCount,0);
 assert.equal(audit.unclosedEmbeddingCount,3);
 assert.equal(audit.unclosedIsolateCount,1);
 assert.equal(audit.balanced,false);
 assert.equal(audit.matchedPairCount,3);
 assert.equal(audit.issueCount,4);
});
