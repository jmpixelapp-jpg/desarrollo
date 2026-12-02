import test from "node:test";
import assert from "node:assert/strict";
import {
  assessDeclaredSourceLanguageOrthographicEvidence,
  assessSourceLanguageVariant,
  getSourceLanguageOrthographicEvidenceProfile,
  SOURCE_LANGUAGE_ORTHOGRAPHIC_EVIDENCE_PROFILE_COUNT
} from "../dist/index.js";
import { loadArea2SourceCorpusTargetCatalog } from "../scripts/source-corpus-target-catalog.mjs";

test("publica un perfil de evidencia ortográfica para los 30 idiomas base", async () => {
  const catalog = await loadArea2SourceCorpusTargetCatalog();
  assert.equal(catalog.baseLanguageCount, 30);
  assert.equal(SOURCE_LANGUAGE_ORTHOGRAPHIC_EVIDENCE_PROFILE_COUNT, 30);
  let candidateProfiles = 0;
  let scriptOnlyProfiles = 0;
  for (const language of catalog.packages.keys()) {
    const profile = getSourceLanguageOrthographicEvidenceProfile(language);
    assert.equal(profile.language, language);
    assert.ok(profile.profileId.length > 0, language);
    assert.ok(profile.caution.length > 0, language);
    if (profile.evidenceMode === "project-authored-grapheme-candidate-set") {
      candidateProfiles += 1;
      assert.ok(profile.candidateMarkers.length > 0, language);
    } else {
      scriptOnlyProfiles += 1;
      assert.equal(profile.evidenceMode, "script-profile-only");
      assert.equal(profile.candidateMarkers.length, 0, language);
    }
  }
  assert.equal(candidateProfiles, 16);
  assert.equal(scriptOnlyProfiles, 14);
});

test("cuenta señales ortográficas candidatas originales en las lenguas con marcadores", () => {
  const samples = [
    ["es", "El niño llegó. ¡Qué alegría!"],
    ["fr", "Le cœur est lié à l’œuvre."],
    ["de", "Die Straße ist groß."],
    ["ru", "Ёж живёт здесь."],
    ["pt", "A maçã não está só."],
    ["ur", "یہ ٹرین تیزی سے چلی۔"],
    ["tr", "Işık büyük, güzel ve açık."],
    ["pl", "Łódź, żółć, śnieg i łąka."],
    ["sv", "Åsa såg älgen över sjön."],
    ["fa", "چرا ژاله گفت گلاب؟"],
    ["vi", "Đường phố có tiếng nói."],
    ["uk", "Її ґанок біля Києва."],
    ["ro", "Ștefan ține o pâine."],
    ["cs", "Příliš žluťoučký kůň."],
    ["da", "Ærlig øvelse på åben ø."],
    ["no", "Øyvind går på blå ås."]
  ];
  for (const [language, text] of samples) {
    const result = assessDeclaredSourceLanguageOrthographicEvidence(language, text);
    assert.equal(result.status, "markers-observed", language);
    assert.ok(result.observedMarkerCount > 0, language);
    assert.ok(result.distinctObservedMarkerCount > 0, language);
    assert.ok(result.matchedMarkerCodePoints.every(codePoint => text.includes(String.fromCodePoint(codePoint))), language);
    assert.equal(JSON.stringify(result).includes(text), false, language);
    assert.ok(result.caution.length > 0, language);
  }
});

test("mantiene el modo escritura-base en idiomas sin marcadores candidatos", () => {
  const scriptOnly = [
    ["en", "The author waits."],
    ["zh", "中文故事。"],
    ["ja", "日本語かなカナ。"],
    ["it", "La storia è qui."],
    ["ar", "مرحبا بالعالم؟"],
    ["ko", "한국어 문장."],
    ["nl", "De jongen wacht."],
    ["hi", "नमस्ते दुनिया।"],
    ["bn", "বাংলা ভাষা।"],
    ["id", "Bahasa cerita."],
    ["el", "Ελληνικά λόγια."],
    ["he", "שלום עולם!"],
    ["th", "ภาษาไทยวันนี้."],
    ["ta", "தமிழ் மொழி."]
  ];
  for (const [language, text] of scriptOnly) {
    const result = assessDeclaredSourceLanguageOrthographicEvidence(language, text);
    assert.equal(result.status, "script-profile-only", language);
    assert.equal(result.observedMarkerCount, 0, language);
    assert.deepEqual(result.matchedMarkerCodePoints, [], language);
  }
});

test("distingue presencia de marcadores de ausencia en perfiles con candidatos", () => {
  const positive = assessDeclaredSourceLanguageOrthographicEvidence("es", "El niño llegó.");
  const negative = assessDeclaredSourceLanguageOrthographicEvidence("es", "El libro está aquí.");
  assert.equal(positive.status, "markers-observed");
  assert.equal(positive.observedMarkerCount, 1);
  assert.deepEqual(positive.matchedMarkerCodePoints, [0x00f1]);
  assert.equal(negative.status, "no-marker-observed");
  assert.equal(negative.observedMarkerCount, 0);
  assert.deepEqual(negative.matchedMarkerCodePoints, []);
});

test("registra marcadores candidatos repetidos y limita la salida a señales", () => {
  const text = "ñ, Ñ, ñ";
  const result = assessDeclaredSourceLanguageOrthographicEvidence("es", text);
  assert.equal(result.status, "markers-observed");
  assert.equal(result.observedMarkerCount, 3);
  assert.equal(result.distinctObservedMarkerCount, 2);
  assert.deepEqual(result.matchedMarkerCodePoints, [0x00f1, 0x00d1]);
  assert.equal(JSON.stringify(result).includes(text), false);
});

test("la evaluación por variante incorpora evidencia ortográfica de idioma base", () => {
  const result = assessSourceLanguageVariant("es", "es-MX", "El niño llegó.");
  assert.equal(result.status, "not-profiled");
  assert.equal(result.baseLanguageOrthographicEvidence.language, "es");
  assert.equal(result.baseLanguageOrthographicEvidence.profileId, "es-latin-candidates-v1");
  assert.equal(result.baseLanguageOrthographicEvidence.status, "markers-observed");
  assert.deepEqual(result.baseLanguageOrthographicEvidence.matchedMarkerCodePoints, [0x00f1]);
});

test("rechaza entradas inválidas y compara formas Unicode canónicas sin reescribir la fuente", () => {
  assert.throws(
    () => getSourceLanguageOrthographicEvidenceProfile("xx"),
    /No existe un perfil/
  );
  assert.throws(
    () => assessDeclaredSourceLanguageOrthographicEvidence("es", null),
    /cadena/
  );
  const composedText = "niño";
  const decomposedText = "nin\u0303o";
  const composed = assessDeclaredSourceLanguageOrthographicEvidence("es", composedText);
  const decomposed = assessDeclaredSourceLanguageOrthographicEvidence("es", decomposedText);
  assert.equal(composed.status, "markers-observed");
  assert.equal(decomposed.status, "markers-observed");
  assert.deepEqual(composed.matchedMarkerCodePoints, [0x00f1]);
  assert.deepEqual(decomposed.matchedMarkerCodePoints, [0x00f1]);
  assert.equal(decomposed.comparisonNormalization, "NFC-temporary-comparison-only");
  assert.equal(decomposedText, "nin\u0303o");
  assert.equal(JSON.stringify(decomposed).includes(decomposedText), false);
});
