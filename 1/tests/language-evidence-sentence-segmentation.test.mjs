import test from "node:test";
import assert from "node:assert/strict";
import {
  collectLanguageEvidenceBySentence,
  DEFAULT_LANGUAGE_EVIDENCE_SENTENCES,
  LANGUAGE_EVIDENCE_SENTENCE_SEGMENTATION_SCHEMA_VERSION,
  MAX_LANGUAGE_EVIDENCE_SENTENCES,
  MAX_LANGUAGE_EVIDENCE_SENTENCE_TOKENS,
  MAX_LANGUAGE_EVIDENCE_SENTENCE_CANDIDATE_RECORDS,
  MAX_LANGUAGE_EVIDENCE_SENTENCE_EVIDENCE_SPANS,
  MAX_LANGUAGE_EVIDENCE_SENTENCE_TEXT_UNITS
} from "../dist/language-evidence-sentence-segmentation.js";

const makeInput = (text, overrides = {}) => ({
  projectId: "language-evidence-sentence-project",
  documentId: "chapter-7",
  revision: 12,
  blockId: "paragraph-9",
  startUtf16: 100,
  text,
  ...overrides
});

test("recoge evidencia independiente por oración y mantiene und", () => {
  const result = collectLanguageEvidenceBySentence(
    makeInput("La noche está tranquila. The stars are bright.")
  );

  assert.notEqual(result.status, "rejected");
  assert.notEqual(result.status, "unavailable");
  assert.equal(result.language.tag, "und");
  assert.equal(result.language.status, "undetermined");
  assert.equal(result.granularity, "sentence");
  assert.equal(result.sentences.length, 2);

  const spanish = result.sentences[0].candidates.find(candidate => candidate.baseLanguage === "es");
  const english = result.sentences[1].candidates.find(candidate => candidate.baseLanguage === "en");
  assert.ok(spanish);
  assert.ok(english);
  assert.ok(spanish.evidence.some(span => span.text.toLowerCase() === "noche"));
  assert.ok(english.evidence.some(span => span.text.toLowerCase() === "the"));
  assert.equal(result.coverage.complete, result.status === "complete");
  assert.equal(LANGUAGE_EVIDENCE_SENTENCE_SEGMENTATION_SCHEMA_VERSION, "1.1.0");
});

test("propaga evidencia interna en chino, japonés, tailandés y tamil sin asignar idioma", () => {
  const samples = [
    { language: "zh", text: "我们知道这个问题，因为时间不够。" },
    { language: "ja", text: "これは物語です。しかし、彼は来ませんでした。" },
    { language: "th", text: "วันนี้ฉันจะไปที่ตลาด เพราะมีของที่ต้องซื้อ" },
    { language: "ta", text: "நான் இன்று வீட்டிற்கு சென்றேன், ஆனால் அவர் அங்கு இல்லை." }
  ];

  for (const sample of samples) {
    const result = collectLanguageEvidenceBySentence(makeInput(sample.text, {
      startUtf16: 500,
      documentTextLengthUtf16: 500 + sample.text.length
    }));
    assert.notEqual(result.status, "rejected", sample.language);
    assert.equal(result.language.tag, "und", sample.language);
    const candidate = result.sentences.flatMap(sentence => sentence.candidates)
      .find(item => item.baseLanguage === sample.language);
    assert.ok(candidate, sample.language + ": candidato por marcadores internos");
    const spans = result.sentences.flatMap(sentence =>
      sentence.candidates
        .filter(item => item.baseLanguage === sample.language)
        .flatMap(item => item.evidence)
    ).filter(span => span.matchKind === "substring");
    assert.ok(spans.length > 0, sample.language + ": spans internos");
    for (const span of spans) {
      assert.equal(sample.text.slice(span.startUtf16 - 500, span.endUtf16 - 500), span.text);
    }
    assert.ok(result.coverage.substringMarkerOccurrences > 0, sample.language);
  }
});

test("conserva reconstrucción literal y offsets absolutos UTF-16 con caracteres astrales", () => {
  const text = "😀 La noche está tranquila. 🌙 The stars are bright.";
  const result = collectLanguageEvidenceBySentence(
    makeInput(text, { startUtf16: 250, documentTextLengthUtf16: 250 + text.length })
  );

  assert.notEqual(result.status, "rejected");
  assert.notEqual(result.status, "unavailable");
  assert.equal(result.source.startUtf16, 250);
  assert.equal(result.source.endUtf16, 250 + text.length);
  assert.equal(result.sentences.map(sentence => sentence.text).join(""), text);

  let expectedStart = 250;
  for (const sentence of result.sentences) {
    assert.equal(sentence.startUtf16, expectedStart);
    assert.equal(sentence.endUtf16 - sentence.startUtf16, sentence.text.length);
    expectedStart = sentence.endUtf16;

    for (const candidate of sentence.candidates) {
      for (const span of candidate.evidence) {
        assert.ok(span.startUtf16 >= sentence.startUtf16);
        assert.ok(span.endUtf16 <= sentence.endUtf16);
        assert.equal(
          text.slice(span.startUtf16 - 250, span.endUtf16 - 250),
          span.text
        );
      }
    }
  }
  assert.equal(expectedStart, 250 + text.length);
});

test("conserva candidatos simultáneos en escrituras compartidas por oración RTL", () => {
  const result = collectLanguageEvidenceBySentence(
    makeInput("هذا النص واضح. This is English.")
  );

  assert.notEqual(result.status, "rejected");
  assert.notEqual(result.status, "unavailable");
  const arabicCandidates = new Set(
    result.sentences[0].candidates.map(candidate => candidate.baseLanguage)
  );
  assert.ok(arabicCandidates.has("ar"));
  assert.ok(arabicCandidates.has("fa"));
  assert.ok(arabicCandidates.has("ur"));
  assert.equal(result.sentences[0].direction.flow, "rtl");
  assert.equal(result.language.tag, "und");
});

test("aplica el presupuesto de oraciones y registra el rango omitido", () => {
  const text = "One. Two. Three.";
  const result = collectLanguageEvidenceBySentence(
    makeInput(text, { limits: { maxSentences: 1 } })
  );

  assert.equal(result.status, "partial");
  assert.equal(result.sentences.length, 1);
  assert.equal(result.coverage.sentenceCount, 3);
  assert.equal(result.coverage.omittedSentenceCount, 2);
  assert.equal(result.omissions.length, 1);
  assert.equal(result.omissions[0].startUtf16, 100 + text.indexOf("Two."));
  assert.equal(result.omissions[0].endUtf16, 100 + text.length);
  assert.equal(
    result.omissions[0].textUnitsUtf16,
    text.length - text.indexOf("Two.")
  );
  assert.equal(result.omissions[0].reason, "sentence-budget-exceeded");
});

test("comparte el presupuesto de tokens entre oraciones", () => {
  const result = collectLanguageEvidenceBySentence(
    makeInput("The first sentence is here. The second sentence is also here.", {
      limits: { maxTokens: 2 }
    })
  );

  assert.equal(result.status, "partial");
  assert.ok(result.coverage.tokensExamined <= 2);
  assert.equal(result.coverage.tokenBudgetReached, true);
  assert.ok(result.warnings.some(warning => warning.includes("presupuesto global de tokens")));
});

test("aplica un presupuesto global de spans de evidencia sin perder contadores", () => {
  const result = collectLanguageEvidenceBySentence(
    makeInput("La noche está tranquila. La casa está en el bosque.", {
      limits: { maxEvidenceSpans: 1, maxEvidenceSpansPerCandidate: 8 }
    })
  );

  assert.equal(result.status, "partial");
  assert.ok(result.coverage.retainedEvidenceSpans <= 1);
  assert.ok(result.coverage.omittedEvidenceSpans > 0);
  assert.ok(result.warnings.some(warning => warning.includes("referencias de evidencia")));
  const candidates = result.sentences.flatMap(sentence => sentence.candidates);
  assert.ok(candidates.some(candidate => candidate.omittedDistinctMarkers > 0));
});

test("limita registros candidatos globales y omite la continuación con rango", () => {
  const text = "The story and the characters. La noche está tranquila. More words are here.";
  const result = collectLanguageEvidenceBySentence(
    makeInput(text, { limits: { maxCandidateRecords: 1 } })
  );

  assert.equal(result.status, "partial");
  assert.ok(result.coverage.candidateRecordCount <= 1);
  assert.ok(result.coverage.omittedSentenceCount > 0);
  assert.ok(result.omissions.length > 0);
  assert.equal(result.omissions[0].reason, "candidate-record-budget-exceeded");
});

test("el texto vacío produce una salida vacía y serializable", () => {
  const result = collectLanguageEvidenceBySentence(makeInput(""));

  assert.equal(result.status, "complete");
  assert.equal(result.language.tag, "und");
  assert.equal(result.sentences.length, 0);
  assert.equal(result.coverage.sentenceCount, 0);
  assert.equal(result.coverage.analyzedTextUnitsUtf16, 0);
  assert.equal(result.coverage.complete, true);
  assert.doesNotThrow(() => JSON.stringify(result));
});

test("rechaza identidad ausente, UTF-16 malformado y límites no admitidos", () => {
  const invalidSource = collectLanguageEvidenceBySentence({ text: "texto" });
  const malformed = collectLanguageEvidenceBySentence(makeInput("\uD800"));
  const invalidLimit = collectLanguageEvidenceBySentence(
    makeInput("Texto.", { limits: { maxSentences: MAX_LANGUAGE_EVIDENCE_SENTENCES + 1 } })
  );
  const unknownLimit = collectLanguageEvidenceBySentence(
    makeInput("Texto.", { limits: { maxSentenceCount: 1 } })
  );
  const oversized = collectLanguageEvidenceBySentence(
    makeInput("x".repeat(MAX_LANGUAGE_EVIDENCE_SENTENCE_TEXT_UNITS + 1))
  );

  assert.equal(invalidSource.status, "rejected");
  assert.equal(malformed.status, "rejected");
  assert.equal(invalidLimit.status, "rejected");
  assert.equal(unknownLimit.status, "rejected");
  assert.equal(oversized.status, "rejected");
  assert.ok(DEFAULT_LANGUAGE_EVIDENCE_SENTENCES > 0);
  assert.ok(MAX_LANGUAGE_EVIDENCE_SENTENCE_TOKENS > 0);
  assert.ok(MAX_LANGUAGE_EVIDENCE_SENTENCE_CANDIDATE_RECORDS > 0);
  assert.ok(MAX_LANGUAGE_EVIDENCE_SENTENCE_EVIDENCE_SPANS > 0);
});

test("es determinista, serializable e inmutable", () => {
  const input = makeInput("La noche está tranquila. The stars are bright.");
  const first = collectLanguageEvidenceBySentence(input);
  const second = collectLanguageEvidenceBySentence(input);

  assert.deepEqual(first, second);
  assert.equal(JSON.stringify(first), JSON.stringify(second));
  assert.ok(Object.isFrozen(first));
  assert.ok(Object.isFrozen(first.source));
  assert.ok(Object.isFrozen(first.sentences));
  assert.ok(Object.isFrozen(first.sentences[0]));
  assert.ok(Object.isFrozen(first.sentences[0].candidates));
  assert.ok(Object.isFrozen(first.sentences[0].candidates[0]));
  assert.ok(Object.isFrozen(first.sentences[0].candidates[0].evidence));
  assert.equal(
    LANGUAGE_EVIDENCE_SENTENCE_SEGMENTATION_SCHEMA_VERSION,
    "1.1.0"
  );
});

test("expone cuando und se resuelve al locale predeterminado del runtime", () => {
  const result = collectLanguageEvidenceBySentence(makeInput("First. Second."));

  assert.notEqual(result.status, "rejected");
  assert.notEqual(result.status, "unavailable");
  assert.equal(result.segmenter.requestedLocale, "und");

  if (result.segmenter.resolvedLocale.toLowerCase() !== "und") {
    assert.equal(result.segmenter.localeResolution, "runtime-default");
    assert.equal(result.status, "partial");
    assert.ok(result.sentences.every(sentence => sentence.status === "partial"));
    assert.ok(result.warnings.some(warning => warning.includes("locale predeterminado")));
  } else {
    assert.equal(result.segmenter.localeResolution, "language-neutral");
  }
});


test("propaga source-offset-overflow antes de segmentar oraciones o invocar ICU", () => {
  const result = collectLanguageEvidenceBySentence(makeInput("texto.", {
    startUtf16: Number.MAX_SAFE_INTEGER
  }));
  assert.equal(result.status, "rejected");
  assert.equal(result.error.code, "source-offset-overflow");
  assert.deepEqual(result.sentences, []);
  assert.deepEqual(result.omissions, []);
});
