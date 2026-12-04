import test from "node:test";
import assert from "node:assert/strict";
import { observeNarrativeSourceSurface } from "../dist/index.js";

const SAMPLES = [
  ["en", "The cat."], ["zh", "中文。"], ["es", "El niño."],
  ["fr", "Élève."], ["de", "Straße."], ["ru", "Привет."],
  ["ja", "日本語かなカナ。"], ["pt", "Coração."], ["it", "L'azione."],
  ["ar", "مرحبا!"], ["ko", "한국어."], ["nl", "De jongen."],
  ["hi", "नमस्ते।"], ["bn", "বাংলা।"], ["ur", "اردو۔"],
  ["tr", "Türkçe."], ["pl", "Żółć."], ["sv", "Åäö."],
  ["fa", "فارسی."], ["id", "Bahasa."], ["vi", "Tiếng Việt."],
  ["el", "Ελληνικά."], ["he", "שלום!"], ["uk", "Україна."],
  ["ro", "Știință."], ["cs", "Příliš."], ["th", "ภาษาไทย."],
  ["da", "Rødgrød."], ["no", "Bokmål."], ["ta", "தமிழ்."]
];

const RTL_LANGUAGES = new Set(["ar", "ur", "fa", "he"]);
const INDIC_LANGUAGES = new Set(["hi", "bn", "ta"]);

test("DATA-143: conecta las capas ortográficas especializadas sin fallos en los 30 idiomas", () => {
  assert.equal(SAMPLES.length, 30);
  for (const [language, text] of SAMPLES) {
    const result = observeNarrativeSourceSurface({
      projectId: "mark-coverage-30",
      documentId: "sample-" + language,
      revision: 1,
      language,
      text,
      sourceFormat: "txt"
    });
    assert.equal(result.status, "complete", language);
    assert.equal(result.declaredLanguage, language, language);
    assert.equal(result.observations.map(item => item.surface).join(""), text, language);

    const expectedRtl = RTL_LANGUAGES.has(language) ? "complete" : "not-applicable";
    const expectedIndic = INDIC_LANGUAGES.has(language) ? "complete" : "not-applicable";
    assert.equal(result.rtlOrthographicMarks.status, expectedRtl, language);
    assert.equal(result.indicOrthographicMarks.status, expectedIndic, language);

    for (const layer of [result.rtlOrthographicMarks, result.indicOrthographicMarks]) {
      for (const mark of layer.candidates) {
        assert.ok(mark.start >= 0 && mark.end > mark.start, language);
        assert.equal(text.slice(mark.start, mark.end), mark.surface, language);
      }
    }
  }
});
