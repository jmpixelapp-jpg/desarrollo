import test from "node:test";
import assert from "node:assert/strict";
import { analyzeTextQuality } from "../dist/text-quality.js";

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

test("text-quality accepts 30 base language codes without claiming language-specific coverage", () => {
  assert.equal(samples.length, 30);
  for (const [language, text] of samples) {
    const result = analyzeTextQuality({
      requestId: "smoke-" + language,
      projectId: "project-multilingual",
      documentId: "doc-" + language,
      revision: 1,
      language,
      text,
      sourceFormat: "txt"
    });
    assert.equal(result.status, "complete", language);
    assert.equal(result.data.inspectedTextUnits, text.length, language);
    assert.equal(result.data.findings.every(item => item.status === "candidate"), true, language);
  }
});

test("keeps language-specific grammar heuristics scoped to their implemented languages", () => {
  const german = analyzeTextQuality({
    requestId: "grammar-de",
    projectId: "project-multilingual",
    documentId: "doc-de",
    revision: 1,
    language: "de",
    text: "Die Haus sind alt.",
    sourceFormat: "txt"
  });
  assert.equal(german.data.findings.some(item =>
    item.value.ruleId === "es-article-number-agreement" ||
    item.value.ruleId === "pt-article-number-agreement" ||
    item.value.ruleId === "es-subject-verb-agreement" ||
    item.value.ruleId === "pt-subject-verb-agreement"
  ), false);
});
