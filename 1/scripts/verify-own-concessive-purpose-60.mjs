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
  ko:["Coreano",["Hang","Hani"],"ltr"], nl:["Neerlandés",["Latn"],"ltr"],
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
const BATCH_ID = "OWN-BASE-CONCESSIVE-PURPOSE-60-2026-12-02";
const DATA_PATH = resolve(dirname(fileURLToPath(import.meta.url)),
  "../data/own-language-packs/drafts/own-original-concessive-purpose-60-v0.1.0.jsonl");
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
  assert.ok(span && typeof span.text === "string", "missing " + label);
  assert.ok(Number.isSafeInteger(span.startUtf16) && Number.isSafeInteger(span.endUtf16),
    "invalid UTF-16 offsets: " + label);
  assert.ok(span.startUtf16 >= 0 && span.startUtf16 < span.endUtf16 &&
    span.endUtf16 <= sentence.length, "out-of-range span: " + label);
  assert.equal(sentence.slice(span.startUtf16, span.endUtf16), span.text,
    "incorrect UTF-16 substring: " + label);
  assert.equal(span.endUtf16 - span.startUtf16, span.text.length,
    "incorrect UTF-16 width: " + label);
}
function verifyCommon(row) {
  assert.equal(row.schemaVersion, "0.1.0");
  assert.equal(row.batchId, BATCH_ID);
  assert.ok(BASE_LANGUAGES.includes(row.languageCode), "unknown language: " + row.languageCode);
  const profile = LANGUAGE_PROFILE[row.languageCode];
  assert.equal(row.languageName, profile[0]);
  assert.equal(row.languageTag, row.languageCode);
  assert.equal(row.variantTag, row.languageCode);
  assert.deepEqual(row.scriptCodes, profile[1]);
  assert.equal(row.direction, profile[2]);
  assert.equal(row.family, "syntax");
  assert.ok(typeof row.sentence === "string" && row.sentence.trim().length > 5);
  assert.ok(typeof row.analysisNoteEs === "string" && row.analysisNoteEs.length > 20);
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
  verifySpan(row.sentence, row.sentenceSpan, "complete sentence");
  assert.equal(row.sentenceSpan.startUtf16, 0);
  assert.equal(row.sentenceSpan.endUtf16, row.sentence.length);
  verifySpan(row.sentence, row.connector, "subordinator or purpose connector");
  assert.ok(row.connector.text.length > 0);
  assert.equal(row.sentence.indexOf(row.connector.text), row.sentence.lastIndexOf(row.connector.text),
    "marked connector must occur exactly once");
  for (const code of profile[1]) {
    if (SCRIPT_PATTERNS[code]) continue;
  }
  assert.ok(profile[1].some(code => SCRIPT_PATTERNS[code].test(row.sentence)),
    row.languageCode + " sample does not use any declared script");
  if (row.sampleKind === "concessive-clause") {
    assert.equal(row.relation, "concessive");
    assert.equal(row.connector.role, "concessive-connector");
  } else if (row.sampleKind === "purpose-clause") {
    assert.equal(row.relation, "purpose");
    assert.equal(row.connector.role, "purpose-connector");
  } else {
    assert.fail("unsupported sampleKind: " + row.sampleKind);
  }
}
export function validateOwnConcessivePurpose60(source) {
  assert.equal(typeof source, "string");
  const rows = source.split(/\r?\n/u).filter(Boolean).map((line, index) => {
    let row;
    try { row = JSON.parse(line); }
    catch (error) { throw new Error("invalid JSONL line " + (index + 1) + ": " + String(error)); }
    verifyCommon(row);
    return row;
  });
  assert.equal(rows.length, 60, "expected exactly 60 records");
  assert.equal(new Set(rows.map(row => row.entryId)).size, 60, "entry IDs must be unique");
  assert.equal(new Set(rows.map(row => row.sentence)).size, 60, "sentences must be unique");
  assert.equal(new Set(rows.map(row => row.languageCode)).size, 30, "expected all 30 base languages");
  assert.equal(rows.filter(row => row.sampleKind === "concessive-clause").length, 30);
  assert.equal(rows.filter(row => row.sampleKind === "purpose-clause").length, 30);
  for (const code of BASE_LANGUAGES) {
    const group = rows.filter(row => row.languageCode === code);
    assert.equal(group.length, 2, code + " must have exactly two rows");
    assert.deepEqual(group.map(row => row.sampleKind).sort(), ["concessive-clause","purpose-clause"]);
    assert.equal(group[0].direction, LANGUAGE_PROFILE[code][2]);
  }
  return rows;
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const source = await readFile(DATA_PATH, "utf8");
  const rows = validateOwnConcessivePurpose60(source);
  console.log(JSON.stringify({
    status: "valid", batchId: BATCH_ID, records: rows.length,
    languages: BASE_LANGUAGES.length, concessive: 30, purpose: 30,
    utf16SpanErrors: 0, bytesUtf8: Buffer.byteLength(source, "utf8"),
    sha256: createHash("sha256").update(source, "utf8").digest("hex")
  }, null, 2));
}
