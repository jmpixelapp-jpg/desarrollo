import test from "node:test";
import assert from "node:assert/strict";
import { segmentLanguageText } from "../dist/language-segmenter.js";

function approvedEntry({ languageTag, variantTag, lemma, id }) {
  return {
    schemaVersion: "1.0.0",
    entryId: id,
    conceptId: "C_" + id.toUpperCase().replace(/[^A-Z0-9_]/gu, "_"),
    languageTag,
    variantTag,
    lemma,
    partOfSpeech: "lexeme",
    glossEs: "entrada de prueba",
    definitionEs: "Entrada controlada para una prueba Unicode.",
    authorship: "project-original-human-authored",
    sourcePolicy: "no-third-party-dataset-used",
    reviewStatus: "approved-native-speaker-review",
    reviewerReferences: ["native-reviewer-a", "native-reviewer-b"],
    reviewEvidenceReference: "review-evidence:" + id,
    reviewedAt: "2026-12-03T00:00:00.000Z"
  };
}

function run({ languageTag, text, lemma }) {
  const result = segmentLanguageText({
    projectId: "unicode-case-fold-tests",
    documentId: languageTag + "-" + lemma,
    revision: 1,
    blockId: "body",
    startUtf16: 40,
    text,
    granularity: "word",
    languageTag,
    approvedLexiconEntries: [approvedEntry({
      languageTag: languageTag.split("-")[0],
      variantTag: languageTag,
      lemma,
      id: "fold-" + languageTag.replace(/[^A-Za-z0-9]/gu, "-") + "-" + lemma.length
    })]
  });
  assert.equal(result.status, "complete", languageTag + ": " + (result.error?.message ?? ""));
  assert.equal(result.segments.map(piece => piece.text).join(""), text);
  for (const piece of result.segments) {
    assert.equal(piece.text, text.slice(piece.startUtf16 - 40, piece.endUtf16 - 40));
  }
  return result;
}

test("el trie casa ß con ss en ambos sentidos sin cambiar offsets ni grafía", () => {
  for (const sample of [
    { languageTag: "de", lemma: "Straße", text: "🌙STRASSE", expected: "STRASSE" },
    { languageTag: "de", lemma: "STRASSE", text: "🌙Straße", expected: "Straße" },
    { languageTag: "de", lemma: "ẞ", text: "🌙ß", expected: "ß" }
  ]) {
    const result = run(sample);
    assert.deepEqual(result.segments.filter(piece => piece.kind === "word").map(piece => piece.text),
      [sample.expected]);
  }
});

test("expansión de ligadura y equivalencia canónica funcionan dentro del trie", () => {
  const ligature = run({ languageTag: "en", lemma: "office", text: "🌙oﬃce" });
  assert.deepEqual(ligature.segments.filter(piece => piece.kind === "word").map(piece => piece.text), ["oﬃce"]);
  const canonical = run({ languageTag: "fr", lemma: "CAFÉ", text: "🌙Cafe\u0301" });
  assert.deepEqual(canonical.segments.filter(piece => piece.kind === "word").map(piece => piece.text), ["Cafe\u0301"]);
});

test("los overrides Turkic distinguen I/ı e İ/i dentro de coincidencias de palabra", () => {
  const result = run({ languageTag: "tr-TR", lemma: "ışık", text: "🌙IŞIK" });
  assert.deepEqual(result.segments.filter(piece => piece.kind === "word").map(piece => piece.text), ["IŞIK"]);
});

test("sigma griega final y normal comparte una única clave léxica", () => {
  const result = run({ languageTag: "el-GR", lemma: "ος", text: "🌙ΟΣ" });
  assert.deepEqual(result.segments.filter(piece => piece.kind === "word").map(piece => piece.text), ["ΟΣ"]);
});

test("el léxico rechaza como duplicados STRASSE y Straße tras full case folding", () => {
  const entries = [
    approvedEntry({ languageTag: "de", variantTag: "de", lemma: "Straße", id: "de-sharp-s" }),
    approvedEntry({ languageTag: "de", variantTag: "de", lemma: "STRASSE", id: "de-double-s" })
  ];
  const result = segmentLanguageText({
    projectId: "unicode-case-fold-tests",
    documentId: "duplicate",
    revision: 1,
    blockId: "body",
    startUtf16: 0,
    text: "Straße",
    granularity: "word",
    languageTag: "de",
    approvedLexiconEntries: entries
  });
  assert.equal(result.status, "rejected");
  assert.equal(result.error.code, "approved-lexicon-duplicate-entry");
});
