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


test("el léxico aprobado conserva procesamiento propio para los 30 idiomas base sin Intl.Segmenter", () => {
  const samples = [
    { languageTag: "en", lemma: "book", text: "BOOK" },
    { languageTag: "zh", lemma: "人工智能", text: "人工智能" },
    { languageTag: "es", lemma: "árbol", text: "ÁRBOL" },
    { languageTag: "fr", lemma: "été", text: "ÉTÉ" },
    { languageTag: "de", lemma: "straße", text: "STRASSE" },
    { languageTag: "ru", lemma: "книга", text: "КНИГА" },
    { languageTag: "ja", lemma: "本", text: "本" },
    { languageTag: "pt", lemma: "ação", text: "AÇÃO" },
    { languageTag: "it", lemma: "casa", text: "CASA" },
    { languageTag: "ar", lemma: "كتاب", text: "كتاب" },
    { languageTag: "ko", lemma: "책", text: "책" },
    { languageTag: "nl", lemma: "huis", text: "HUIS" },
    { languageTag: "hi", lemma: "किताब", text: "किताब" },
    { languageTag: "bn", lemma: "বই", text: "বই" },
    { languageTag: "ur", lemma: "کتاب", text: "کتاب" },
    { languageTag: "tr", lemma: "ışık", text: "IŞIK" },
    { languageTag: "pl", lemma: "łódź", text: "ŁÓDŹ" },
    { languageTag: "sv", lemma: "år", text: "ÅR" },
    { languageTag: "fa", lemma: "کتاب", text: "کتاب" },
    { languageTag: "id", lemma: "rumah", text: "RUMAH" },
    { languageTag: "vi", lemma: "đất", text: "ĐẤT" },
    { languageTag: "el", lemma: "ος", text: "ΟΣ" },
    { languageTag: "he", lemma: "ספר", text: "ספר" },
    { languageTag: "uk", lemma: "книга", text: "КНИГА" },
    { languageTag: "ro", lemma: "școală", text: "ȘCOALĂ" },
    { languageTag: "cs", lemma: "čas", text: "ČAS" },
    { languageTag: "th", lemma: "ภาษาไทย", text: "ภาษาไทย" },
    { languageTag: "da", lemma: "år", text: "ÅR" },
    { languageTag: "no", lemma: "øl", text: "ØL" },
    { languageTag: "ta", lemma: "புத்தகம்", text: "புத்தகம்" }
  ];
  assert.equal(samples.length, 30);
  const descriptor = Object.getOwnPropertyDescriptor(Intl, "Segmenter");
  assert.ok(descriptor);
  try {
    Object.defineProperty(Intl, "Segmenter", { ...descriptor, value: undefined });
    for (const sample of samples) {
      const result = run(sample);
      assert.equal(result.status, "complete", sample.languageTag + ": no host fallback required");
      assert.equal(result.segmenter, "project-owned", sample.languageTag);
      assert.deepEqual(result.segments.filter(piece => piece.kind === "word").map(piece => piece.text),
        [sample.text], sample.languageTag + ": approved own lexicon");
    }
  } finally {
    Object.defineProperty(Intl, "Segmenter", descriptor);
  }
});
