import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { readFile } from "node:fs/promises";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";

export const LANGUAGE_PROFILE = Object.freeze({
  en:["Inglés",["Latn"],"ltr"], zh:["Chino mandarín",["Hani"],"ltr"],
  es:["Español",["Latn"],"ltr"], fr:["Francés",["Latn"],"ltr"],
  de:["Alemán",["Latn"],"ltr"], ru:["Ruso",["Cyrl"],"ltr"],
  ja:["Japonés",["Hani","Hira","Kana"],"ltr"], pt:["Portugués",["Latn"],"ltr"],
  it:["Italiano",["Latn"],"ltr"], ar:["Árabe",["Arab"],"rtl"],
  ko:["Coreano",["Hang"],"ltr"], nl:["Neerlandés",["Latn"],"ltr"],
  hi:["Hindi",["Deva"],"ltr"], bn:["Bengalí",["Beng"],"ltr"],
  ur:["Urdu",["Arab"],"rtl"], tr:["Turco",["Latn"],"ltr"],
  pl:["Polaco",["Latn"],"ltr"], sv:["Sueco",["Latn"],"ltr"],
  fa:["Persa (farsi)",["Arab"],"rtl"], id:["Indonesio",["Latn"],"ltr"],
  vi:["Vietnamita",["Latn"],"ltr"], el:["Griego",["Grek"],"ltr"],
  he:["Hebreo",["Hebr"],"rtl"], uk:["Ucraniano",["Cyrl"],"ltr"],
  ro:["Rumano",["Latn"],"ltr"], cs:["Checo",["Latn"],"ltr"],
  th:["Tailandés",["Thai"],"ltr"], da:["Danés",["Latn"],"ltr"],
  no:["Noruego",["Latn"],"ltr"], ta:["Tamil",["Taml"],"ltr"]
});
export const BASE_LANGUAGES = Object.freeze(Object.keys(LANGUAGE_PROFILE));
const BATCH_ID = "OWN-BASE-RELATIVE-COMPLEMENT-60-2026-12-01";
const DATA_PATH = resolve(dirname(fileURLToPath(import.meta.url)), "../data/own-language-packs/drafts/own-original-relative-complement-60-v0.1.0.jsonl");
const SCRIPT_PATTERNS = Object.freeze({
  Latn:/\p{Script=Latin}/u, Hani:/\p{Script=Han}/u,
  Hira:/\p{Script=Hiragana}/u, Kana:/\p{Script=Katakana}/u,
  Cyrl:/\p{Script=Cyrillic}/u, Arab:/\p{Script=Arabic}/u,
  Hang:/\p{Script=Hangul}/u, Deva:/\p{Script=Devanagari}/u,
  Beng:/\p{Script=Bengali}/u, Grek:/\p{Script=Greek}/u,
  Hebr:/\p{Script=Hebrew}/u, Thai:/\p{Script=Thai}/u,
  Taml:/\p{Script=Tamil}/u
});

function verifySpan(sentence, span, label) {
  assert.ok(span && typeof span.text === "string", \`missing \${label}\`);
  assert.ok(Number.isInteger(span.startUtf16) && Number.isInteger(span.endUtf16), \`invalid offsets: \${label}\`);
  assert.ok(span.startUtf16 >= 0 && span.startUtf16 < span.endUtf16 && span.endUtf16 <= sentence.length, \`out-of-range: \${label}\`);
  assert.equal(sentence.slice(span.startUtf16, span.endUtf16), span.text, \`incorrect UTF-16 substring: \${label}\`);
  assert.equal(span.endUtf16 - span.startUtf16, span.text.length, \`incorrect UTF-16 width: \${label}\`);
}
function verifyCommon(row) {
  assert.equal(row.schemaVersion, "0.1.0");
  assert.equal(row.batchId, BATCH_ID);
  assert.ok(BASE_LANGUAGES.includes(row.languageCode), \`unknown language: \${row.languageCode}\`);
  const profile = LANGUAGE_PROFILE[row.languageCode];
  assert.equal(row.languageName, profile[0]);
  assert.equal(row.languageTag, row.languageCode);
  assert.equal(row.variantTag, row.languageCode);
  assert.deepEqual(row.scriptCodes, profile[1]);
  assert.equal(row.direction, profile[2]);
  assert.equal(row.family, "syntax");
  assert.equal(row.annotationStatus, "candidate");
  assert.equal(row.authorship.status, "assistant-authored-original-draft");
  assert.equal(row.authorship.writtenSpecificallyFor, "Motor Literario");
  assert.equal(row.authorship.writtenDirectlyInTargetLanguage, true);
  assert.equal(row.authorship.translatedFrom, null);
  assert.equal(row.authorship.externalTextCopied, false);
  assert.equal(row.sourcePolicy, "no-third-party-dataset-used");
  assert.equal(row.review.nativeSpeakerStatus, "pending");
  assert.equal(row.review.rightsStatus, "pending-human-review");
  assert.equal(row.review.privacyStatus, "pending");
  assert.equal(row.review.goldStatus, "not-gold");
  assert.equal(row.review.empiricalCorpusStatus, "not-empirical-corpus");
  assert.equal(row.packageIntegration, false);
  assert.equal(row.offsetUnit, "utf16");
  assert.ok(typeof row.sentence === "string" && row.sentence.trim().length > 5);
  assert.ok(typeof row.analysisNoteEs === "string" && row.analysisNoteEs.length > 10);
  for (const script of profile[1]) {
    assert.ok(SCRIPT_PATTERNS[script].test(row.sentence), \`\${row.languageCode} sample missing script \${script}\`);
  }
}
export function validateOwnRelativeComplement60(source) {
  assert.equal(typeof source, "string");
  const rows = source.split(/\r?\n/u).filter(Boolean).map((line, index) => {
    let row;
    try { row = JSON.parse(line); }
    catch (error) { throw new Error(\`invalid JSONL line \${index + 1}: \${String(error)}\`); }
    verifyCommon(row);
    if (row.sampleKind === "relative-clause") {
      verifySpan(row.sentence, row.head, "relative head");
      verifySpan(row.sentence, row.relativeClause, "relative clause");
      assert.ok(typeof row.relativizerKind === "string" && row.relativizerKind.length > 2);
      if (row.relativizer) {
        verifySpan(row.sentence, row.relativizer, "relativizer");
        assert.ok(row.relativizer.startUtf16 >= row.relativeClause.startUtf16 && row.relativizer.endUtf16 <= row.relativeClause.endUtf16, "relativizer must be inside relative clause");
      } else {
        assert.match(row.relativizerKind, /zero/u, "null relativizer must be explained as zero-marked");
      }
    } else if (row.sampleKind === "clausal-complement") {
      verifySpan(row.sentence, row.matrixPredicate, "matrix predicate");
      verifySpan(row.sentence, row.complementClause, "complement clause");
      if (row.complementizer) {
        verifySpan(row.sentence, row.complementizer, "complementizer");
        if (row.complementizerPosition === "postposed") {
          assert.ok(row.complementizer.startUtf16 >= row.complementClause.endUtf16, "postposed complementizer must follow complement clause");
          assert.ok(row.complementizer.endUtf16 <= row.matrixPredicate.startUtf16, "postposed complementizer must precede matrix predicate");
        } else if (row.complementizerPosition === "preposed-or-attached") {
          assert.ok(row.complementizer.startUtf16 >= row.complementClause.startUtf16 && row.complementizer.endUtf16 <= row.complementClause.endUtf16, "preposed/attached complementizer must be inside complement clause");
        } else {
          assert.fail(\`unknown complementizerPosition: \${row.complementizerPosition}\`);
        }
      } else {
        assert.equal(row.complementizerKind, "zero-complementizer");
        assert.equal(row.complementizerPosition, "absent");
      }
    } else {
      throw new Error(\`unsupported sampleKind: \${row.sampleKind}\`);
    }
    return row;
  });
  assert.equal(rows.length, 60, "expected exactly 60 records");
  assert.equal(new Set(rows.map(row => row.entryId)).size, 60, "entry IDs must be unique");
  assert.equal(new Set(rows.map(row => row.sentence)).size, 60, "sentences must be unique");
  for (const code of BASE_LANGUAGES) {
    const group = rows.filter(row => row.languageCode === code);
    assert.equal(group.length, 2, \`\${code} must have two rows\`);
    assert.equal(group.filter(row => row.sampleKind === "relative-clause").length, 1, \`\${code} needs one relative clause\`);
    assert.equal(group.filter(row => row.sampleKind === "clausal-complement").length, 1, \`\${code} needs one clausal complement\`);
  }
  return rows;
}
export async function verifyOwnRelativeComplement60() {
  const bytes = await readFile(DATA_PATH);
  const source = new TextDecoder("utf-8", { fatal: true }).decode(bytes);
  const rows = validateOwnRelativeComplement60(source);
  return {
    batchId: BATCH_ID,
    languageCount: BASE_LANGUAGES.length,
    recordCount: rows.length,
    relativeClauseCount: rows.filter(row => row.sampleKind === "relative-clause").length,
    clausalComplementCount: rows.filter(row => row.sampleKind === "clausal-complement").length,
    byteLength: bytes.byteLength,
    sha256: createHash("sha256").update(bytes).digest("hex"),
    nativeReviewPending: rows.every(row => row.review.nativeSpeakerStatus === "pending"),
    empiricalCorpusCount: 0,
    approvedResourceCount: 0
  };
}
const invoked = process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url);
if (invoked) console.log(JSON.stringify(await verifyOwnRelativeComplement60(), null, 2));
