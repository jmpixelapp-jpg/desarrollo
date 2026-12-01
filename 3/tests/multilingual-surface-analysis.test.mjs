import test from "node:test";
import assert from "node:assert/strict";
import {
  analyzeMultilingualSurface,
  MULTILINGUAL_LANGUAGE_PROFILES
} from "../dist/multilingual-surface-analysis.js";

const samples = [
  ["en", "The old house stood beside the river."],
  ["zh", "古老的房子矗立在河边。"],
  ["es", "La casa antigua estaba junto al río."],
  ["fr", "La vieille maison se tenait près de la rivière."],
  ["de", "Das alte Haus stand am Fluss."],
  ["ru", "Старый дом стоял у реки."],
  ["ja", "古い家は川のそばに建っていた。"],
  ["pt", "A casa antiga ficava junto ao rio."],
  ["it", "La vecchia casa sorgeva vicino al fiume."],
  ["ar", "كان المنزل القديم يقف بجانب النهر."],
  ["ko", "오래된 집은 강가에 서 있었다."],
  ["nl", "Het oude huis stond aan de rivier."],
  ["hi", "पुराना घर नदी के किनारे खड़ा था।"],
  ["bn", "পুরোনো বাড়িটি নদীর ধারে দাঁড়িয়ে ছিল।"],
  ["ur", "پرانا گھر دریا کے کنارے کھڑا تھا۔"],
  ["tr", "Eski ev nehrin yanında duruyordu."],
  ["pl", "Stary dom stał nad rzeką."],
  ["sv", "Det gamla huset stod vid floden."],
  ["fa", "خانه قدیمی کنار رودخانه ایستاده بود."],
  ["id", "Rumah tua itu berdiri di tepi sungai."],
  ["vi", "Ngôi nhà cũ nằm bên bờ sông."],
  ["el", "Το παλιό σπίτι στεκόταν δίπλα στο ποτάμι."],
  ["he", "הבית הישן עמד ליד הנהר."],
  ["uk", "Старий будинок стояв біля річки."],
  ["ro", "Casa veche stătea lângă râu."],
  ["cs", "Starý dům stál u řeky."],
  ["th", "บ้านเก่าตั้งอยู่ริมแม่น้ำ"],
  ["da", "Det gamle hus lå ved floden."],
  ["no", "Det gamle huset lå ved elven."],
  ["ta", "பழைய வீடு ஆற்றங்கரையில் நின்றது."]
];

function input(language, text, overrides = {}) {
  return {
    requestId: "surface-" + language,
    projectId: "project-real-corpus",
    documentId: "doc-" + language,
    revision: 1,
    language,
    sourceFormat: "txt",
    text,
    ...overrides
  };
}

test("defines exactly 30 explicit surface profiles", () => {
  assert.equal(Object.keys(MULTILINGUAL_LANGUAGE_PROFILES).length, 30);
  assert.deepEqual(samples.map(([language]) => language).sort(),
    Object.keys(MULTILINGUAL_LANGUAGE_PROFILES).sort());
});

test("audits Unicode script compatibility across all 30 language-labelled samples", () => {
  for (const [language, text] of samples) {
    const result = analyzeMultilingualSurface(input(language, text));
    assert.equal(result.status, "complete", language);
    assert.equal(result.operation, "multilingual-surface-analysis", language);
    assert.ok(result.data.letterCount > 0, language);
    assert.notEqual(result.data.scriptAssessment, "mismatch", language);
  }
});

test("does not infer a language from a shared script", () => {
  const arabic = analyzeMultilingualSurface(input("ar", "مرحبا بالعالم"));
  const persian = analyzeMultilingualSurface(input("fa", "مرحبا بالعالم"));
  assert.deepEqual(arabic.data.observedScriptCounts, persian.data.observedScriptCounts);
  assert.equal(arabic.data.scriptAssessment, "compatible");
  assert.equal(persian.data.scriptAssessment, "compatible");
  assert.ok(arabic.data.limitations.some(value => /no identifica una lengua/u.test(value)));
});

test("flags declared-script mismatch without claiming to redetect the language", () => {
  const result = analyzeMultilingualSurface(input("ar", "This is Latin text."));
  assert.equal(result.data.scriptAssessment, "mismatch");
  assert.equal(result.warnings.length, 1);
});

test("preserves mixed-script evidence as a review candidate, not an error", () => {
  const result = analyzeMultilingualSurface(input("ja", "東京のカフェでCoffeeを飲む。"));
  assert.equal(result.data.scriptAssessment, "mixed");
  assert.deepEqual(result.data.unexpectedScripts, ["Latn"]);
  assert.match(result.warnings[0], /no equivale a detección/u);
});

test("withholds whitespace token counts for Chinese, Japanese and Thai", () => {
  for (const [language, text] of samples.filter(([code]) => ["zh", "ja", "th"].includes(code))) {
    const result = analyzeMultilingualSurface(input(language, text));
    assert.equal(result.data.whitespaceTokenCount, null, language);
    assert.equal(result.data.tokenizationModel, "script-segmented", language);
  }
});

test("reports RTL profile for Arabic, Urdu, Persian and Hebrew", () => {
  for (const language of ["ar", "ur", "fa", "he"]) {
    const result = analyzeMultilingualSurface(input(language, "مرحبا"));
    assert.equal(result.data.direction, "rtl", language);
  }
});

test("counts paragraph blocks and literal terminators without changing source", () => {
  const text = "Primera línea.\nSegunda línea.\n\nTercer párrafo.";
  const result = analyzeMultilingualSurface(input("es", text));
  assert.equal(result.data.paragraphCount, 2);
  assert.equal(result.data.sentenceTerminatorCount, 3);
  assert.equal(text, "Primera línea.\nSegunda línea.\n\nTercer párrafo.");
});

test("und abstains on language-specific interpretation", () => {
  const result = analyzeMultilingualSurface(input("und", "東京 — مرحبا — தமிழ்"));
  assert.equal(result.data.scriptAssessment, "insufficient-evidence");
  assert.equal(result.data.direction, "unknown");
  assert.equal(result.data.whitespaceTokenCount, null);
});

test("rejects unsupported language labels and oversized documents", () => {
  assert.throws(() => analyzeMultilingualSurface(input("xx", "texto")), /perfil/u);
  assert.throws(() => analyzeMultilingualSurface(input("es", "x".repeat(2_000_001))), /límite/u);
});

test("counts Arabic full stop as a sentence terminator in Arabic-script profiles", () => {
  for (const language of ["ar", "ur", "fa"]) {
    const result = analyzeMultilingualSurface(input(language, "مرحبا۔كيف حالك؟"));
    assert.equal(result.data.sentenceTerminatorCount, 2, language);
    assert.equal(result.data.direction, "rtl", language);
  }
});
