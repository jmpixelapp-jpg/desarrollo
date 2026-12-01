import test from "node:test";
import assert from "node:assert/strict";
import { analyzeMultilingualSurface, MULTILINGUAL_LANGUAGE_PROFILES } from "../dist/multilingual-surface-analysis.js";
import { analyzeMultilingualPunctuation } from "../dist/multilingual-punctuation-analysis.js";

const rows = [
  ["en","The old house stood beside the river.","ltr","space-delimited"],
  ["zh","古老的房子矗立在河边。","ltr","script-segmented"],
  ["es","La casa antigua estaba junto al río.","ltr","space-delimited"],
  ["fr","La vieille maison se tenait près de la rivière.","ltr","space-delimited"],
  ["de","Das alte Haus stand am Fluss.","ltr","space-delimited"],
  ["ru","Старый дом стоял у реки.","ltr","space-delimited"],
  ["ja","古い家は川のそばに建っていた。","ltr","script-segmented"],
  ["pt","A casa antiga ficava junto ao rio.","ltr","space-delimited"],
  ["it","La vecchia casa sorgeva vicino al fiume.","ltr","space-delimited"],
  ["ar","كان المنزل القديم يقف بجانب النهر۔","rtl","space-delimited"],
  ["ko","오래된 집은 강가에 서 있었다.","ltr","mixed-or-language-specific"],
  ["nl","Het oude huis stond aan de rivier.","ltr","space-delimited"],
  ["hi","पुराना घर नदी के किनारे खड़ा था।","ltr","space-delimited"],
  ["bn","পুরোনো বাড়িটি নদীর ধারে দাঁড়িয়ে ছিল।","ltr","space-delimited"],
  ["ur","پرانا گھر دریا کے کنارے کھڑا تھا۔","rtl","space-delimited"],
  ["tr","Eski ev nehrin yanında duruyordu.","ltr","space-delimited"],
  ["pl","Stary dom stał nad rzeką.","ltr","space-delimited"],
  ["sv","Det gamla huset stod vid floden.","ltr","space-delimited"],
  ["fa","خانه قدیمی کنار رودخانه ایستاده بود۔","rtl","space-delimited"],
  ["id","Rumah tua itu berdiri di tepi sungai.","ltr","space-delimited"],
  ["vi","Ngôi nhà cũ nằm bên bờ sông.","ltr","space-delimited"],
  ["el","Το παλιό σπίτι στεκόταν δίπλα στο ποτάμι.","ltr","space-delimited"],
  ["he","הבית הישן עמד ליד הנהר.","rtl","space-delimited"],
  ["uk","Старий будинок стояв біля річки.","ltr","space-delimited"],
  ["ro","Casa veche stătea lângă râu.","ltr","space-delimited"],
  ["cs","Starý dům stál u řeky.","ltr","space-delimited"],
  ["th","บ้านเก่าตั้งอยู่ริมแม่น้ำ","ltr","script-segmented"],
  ["da","Det gamle hus lå ved floden.","ltr","space-delimited"],
  ["no","Det gamle huset lå ved elven.","ltr","space-delimited"],
  ["ta","பழைய வீடு ஆற்றங்கரையில் நின்றது.","ltr","space-delimited"]
];

function input(language, text) {
  return { requestId: "matrix-" + language, projectId: "project-test",
    documentId: "doc-" + language, revision: 1, language, sourceFormat: "txt", text };
}

test("30 idiomas tienen perfil de escritura, dirección y modelo de segmentación explícitos", () => {
  assert.equal(rows.length, 30);
  assert.deepEqual(rows.map(row => row[0]).sort(), Object.keys(MULTILINGUAL_LANGUAGE_PROFILES).sort());
  for (const [language, text, direction, tokenization] of rows) {
    const report = analyzeMultilingualSurface(input(language, text)).data;
    assert.equal(report.direction, direction, language);
    assert.equal(report.tokenizationModel, tokenization, language);
    assert.ok(report.letterCount > 0, language);
    assert.notEqual(report.scriptAssessment, "mismatch", language);
  }
});

test("RTL se declara por perfil para árabe, urdu, persa y hebreo", () => {
  for (const language of ["ar", "ur", "fa", "he"]) {
    const report = analyzeMultilingualSurface(input(language, "123 — ...")).data;
    assert.equal(report.direction, "rtl", language);
    assert.equal(report.scriptAssessment, "insufficient-evidence", language);
    assert.equal(report.expectedScripts.length > 0, true, language);
  }
});

test("no se inventa segmentación por espacios para chino, japonés ni tailandés", () => {
  for (const language of ["zh", "ja", "th"]) {
    const report = analyzeMultilingualSurface(input(language, rows.find(row => row[0] === language)[1])).data;
    assert.equal(report.whitespaceTokenCount, null, language);
    assert.equal(report.tokenizationModel, "script-segmented", language);
  }
});

test("puntuación conserva perfiles CJK y no impone espacios tras sus signos", () => {
  for (const [language, sample] of [["zh","你好，世界。再见！"],["ja","こんにちは。次の文です！"],["th","สวัสดีฯต่อไป"]]) {
    const report = analyzeMultilingualPunctuation(input(language, sample)).data;
    assert.equal(report.profile, "cjk-no-space", language);
    assert.equal(report.counts["missing-space-after-punctuation"], 0, language);
    assert.equal(report.counts["space-before-comma-or-period"], 0, language);
  }
});

test("puntuación árabe e índica se reconoce sin convertirla en regla universal", () => {
  const arabic = analyzeMultilingualPunctuation(input("ar", "مرحبا،كيف حالك؟")).data;
  assert.ok(arabic.issues.some(item => item.observed === "،ك"));
  const devanagari = analyzeMultilingualPunctuation(input("hi", "नमस्ते।दुनिया॥")).data;
  assert.ok(devanagari.issues.some(item => item.observed === "।द"));
  const bengali = analyzeMultilingualPunctuation(input("bn", "শুভেচ্ছা।আবার দেখা হবে।")).data;
  assert.equal(bengali.profile, "space-delimited");
});

test("hallazgos tipográficos conservan offsets UTF-16 y nunca modifican el snapshot", () => {
  const source = "😀Hola ,mundo.Sigue.";
  const report = analyzeMultilingualPunctuation(input("es", source)).data;
  for (const issue of report.issues) {
    assert.equal(source.slice(issue.start, issue.end), issue.observed);
    assert.ok(issue.start >= 0 && issue.end <= source.length);
  }
  assert.equal(source, "😀Hola ,mundo.Sigue.");
});

test("normalización Unicode no se confunde con una certificación ortográfica", () => {
  const composed = analyzeMultilingualSurface(input("es", "café")).data;
  const decomposed = analyzeMultilingualSurface(input("es", "cafe\u0301")).data;
  assert.equal(composed.observedScriptCounts.Latn, decomposed.observedScriptCounts.Latn);
  assert.equal(composed.scriptAssessment, "compatible");
  assert.equal(decomposed.scriptAssessment, "compatible");
  assert.ok(decomposed.limitations.some(value => /corrección ortográfica/u.test(value)));
});
