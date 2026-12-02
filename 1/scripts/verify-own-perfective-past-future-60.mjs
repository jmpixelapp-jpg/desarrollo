import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { readFile } from "node:fs/promises";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";

export const LANGUAGE_PROFILE = Object.freeze({
  en:{name:"Inglés",scripts:["Latn"],direction:"ltr"}, zh:{name:"Chino mandarín",scripts:["Hani"],direction:"ltr"},
  es:{name:"Español",scripts:["Latn"],direction:"ltr"}, fr:{name:"Francés",scripts:["Latn"],direction:"ltr"},
  de:{name:"Alemán",scripts:["Latn"],direction:"ltr"}, ru:{name:"Ruso",scripts:["Cyrl"],direction:"ltr"},
  ja:{name:"Japonés",scripts:["Hani","Hira","Kana"],direction:"ltr"}, pt:{name:"Portugués",scripts:["Latn"],direction:"ltr"},
  it:{name:"Italiano",scripts:["Latn"],direction:"ltr"}, ar:{name:"Árabe",scripts:["Arab"],direction:"rtl"},
  ko:{name:"Coreano",scripts:["Hang"],direction:"ltr"}, nl:{name:"Neerlandés",scripts:["Latn"],direction:"ltr"},
  hi:{name:"Hindi",scripts:["Deva"],direction:"ltr"}, bn:{name:"Bengalí",scripts:["Beng"],direction:"ltr"},
  ur:{name:"Urdu",scripts:["Arab"],direction:"rtl"}, tr:{name:"Turco",scripts:["Latn"],direction:"ltr"},
  pl:{name:"Polaco",scripts:["Latn"],direction:"ltr"}, sv:{name:"Sueco",scripts:["Latn"],direction:"ltr"},
  fa:{name:"Persa (farsi)",scripts:["Arab"],direction:"rtl"}, id:{name:"Indonesio",scripts:["Latn"],direction:"ltr"},
  vi:{name:"Vietnamita",scripts:["Latn"],direction:"ltr"}, el:{name:"Griego",scripts:["Grek"],direction:"ltr"},
  he:{name:"Hebreo",scripts:["Hebr"],direction:"rtl"}, uk:{name:"Ucraniano",scripts:["Cyrl"],direction:"ltr"},
  ro:{name:"Rumano",scripts:["Latn"],direction:"ltr"}, cs:{name:"Checo",scripts:["Latn"],direction:"ltr"},
  th:{name:"Tailandés",scripts:["Thai"],direction:"ltr"}, da:{name:"Danés",scripts:["Latn"],direction:"ltr"},
  no:{name:"Noruego",scripts:["Latn"],direction:"ltr"}, ta:{name:"Tamil",scripts:["Taml"],direction:"ltr"}
});
export const BASE_LANGUAGES = Object.freeze(Object.keys(LANGUAGE_PROFILE));
const BATCH_ID = "OWN-BASE-PERFECTIVE-PAST-FUTURE-60-2026-12-01";
const DATA_PATH = resolve(dirname(fileURLToPath(import.meta.url)), "../data/own-language-packs/drafts/own-original-perfective-past-future-60-v0.1.0.jsonl");
const SCRIPT_PATTERNS = Object.freeze({
  Latn:/\p{Script=Latin}/u,Hani:/\p{Script=Han}/u,Hira:/\p{Script=Hiragana}/u,Kana:/\p{Script=Katakana}/u,
  Cyrl:/\p{Script=Cyrillic}/u,Arab:/\p{Script=Arabic}/u,Hang:/\p{Script=Hangul}/u,Deva:/\p{Script=Devanagari}/u,
  Beng:/\p{Script=Bengali}/u,Grek:/\p{Script=Greek}/u,Hebr:/\p{Script=Hebrew}/u,Thai:/\p{Script=Thai}/u,Taml:/\p{Script=Tamil}/u
});
function verifySpan(sentence, span, label) {
  assert.ok(span && typeof span.text === "string", `missing ${label}`);
  assert.ok(Number.isInteger(span.startUtf16) && Number.isInteger(span.endUtf16), `non-integer offsets: ${label}`);
  assert.ok(span.startUtf16 >= 0 && span.endUtf16 <= sentence.length && span.startUtf16 < span.endUtf16, `out-of-range offsets: ${label}`);
  assert.equal(sentence.slice(span.startUtf16, span.endUtf16), span.text, `wrong UTF-16 span: ${label}`);
  assert.equal(span.endUtf16 - span.startUtf16, span.text.length, `wrong UTF-16 width: ${label}`);
}
function verifyCommon(row) {
  assert.equal(row.schemaVersion, "0.1.0");
  assert.equal(row.batchId, BATCH_ID);
  assert.ok(BASE_LANGUAGES.includes(row.languageCode), `unknown language ${row.languageCode}`);
  const profile = LANGUAGE_PROFILE[row.languageCode];
  assert.equal(row.languageName, profile.name);
  assert.equal(row.languageTag, row.languageCode);
  assert.equal(row.variantTag, row.languageCode);
  assert.deepEqual(row.scriptCodes, profile.scripts);
  assert.equal(row.direction, profile.direction);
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
  for (const script of profile.scripts) assert.ok(SCRIPT_PATTERNS[script].test(row.sentence), `${row.languageCode} missing script ${script}`);
}
export function validateOwnPerfectivePastFuture60(source) {
  assert.equal(typeof source, "string");
  const rows = source.split(/\r?\n/u).filter(Boolean).map((line, index) => {
    let row;
    try { row = JSON.parse(line); } catch (error) { throw new Error(`invalid JSONL line ${index + 1}: ${String(error)}`); }
    verifyCommon(row);
    if (row.sampleKind === "verbal-aspect-perfective-resultative") {
      assert.equal(row.family, "morphology");
      assert.equal(row.aspectType, "perfective-or-resultative-viewpoint");
      assert.ok(typeof row.aspectStrategy === "string" && row.aspectStrategy.length > 3);
      assert.ok(Array.isArray(row.aspectPredicateParts) && row.aspectPredicateParts.length >= 1);
      assert.ok(Array.isArray(row.aspectMarkers) && row.aspectMarkers.length >= 1);
      row.aspectPredicateParts.forEach(span => verifySpan(row.sentence, span, "aspect predicate"));
      row.aspectMarkers.forEach(span => verifySpan(row.sentence, span, "aspect marker"));
    } else if (row.sampleKind === "temporal-reference-past-future") {
      assert.equal(row.family, "syntax");
      assert.equal(row.temporalRelation, "explicit-past-event-and-future-reference");
      for (const [key, label] of [["pastTimeMarker","past time marker"],["pastEvent","past event"],["futureTimeMarker","future time marker"],["futureEvent","future event"],["futurePredicate","future predicate"]]) {
        verifySpan(row.sentence, row[key], label);
      }
      assert.ok(row.pastTimeMarker.endUtf16 <= row.futureTimeMarker.startUtf16, "past marker must precede future marker");
      assert.ok(row.pastEvent.endUtf16 <= row.futureEvent.startUtf16, "past event must precede future event");
      assert.ok(row.futurePredicate.startUtf16 >= row.futureEvent.startUtf16 && row.futurePredicate.endUtf16 <= row.futureEvent.endUtf16, "future predicate must be inside future event");
    } else throw new Error(`unsupported sampleKind: ${row.sampleKind}`);
    return row;
  });
  assert.equal(rows.length, 60, "expected exactly 60 records");
  assert.equal(new Set(rows.map(row => row.entryId)).size, 60, "entryId must be unique");
  assert.equal(new Set(rows.map(row => row.sentence)).size, 60, "sentences must be unique within batch");
  for (const code of BASE_LANGUAGES) {
    const group = rows.filter(row => row.languageCode === code);
    assert.equal(group.length, 2, `${code} must have two rows`);
    assert.equal(group.filter(row => row.sampleKind === "verbal-aspect-perfective-resultative").length, 1, `${code} needs one perfective/resultative row`);
    assert.equal(group.filter(row => row.sampleKind === "temporal-reference-past-future").length, 1, `${code} needs one past/future row`);
  }
  return rows;
}
export async function verifyOwnPerfectivePastFuture60() {
  const bytes = await readFile(DATA_PATH);
  const source = new TextDecoder("utf-8", { fatal: true }).decode(bytes);
  const rows = validateOwnPerfectivePastFuture60(source);
  return {
    batchId: BATCH_ID,
    languageCount: BASE_LANGUAGES.length,
    recordCount: rows.length,
    perfectiveResultativeCount: rows.filter(row => row.sampleKind === "verbal-aspect-perfective-resultative").length,
    pastFutureCount: rows.filter(row => row.sampleKind === "temporal-reference-past-future").length,
    byteLength: bytes.byteLength,
    sha256: createHash("sha256").update(bytes).digest("hex"),
    nativeReviewPending: rows.every(row => row.review.nativeSpeakerStatus === "pending"),
    empiricalCorpusCount: 0,
    approvedResourceCount: 0
  };
}
const invoked = process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url);
if (invoked) console.log(JSON.stringify(await verifyOwnPerfectivePastFuture60(), null, 2));
