import test from "node:test";
import assert from "node:assert/strict";
import { analyzeStyleMetrics } from "../dist/index.js";

function input(text, overrides = {}) {
  return {
    requestId: "metrics-request",
    projectId: "project-a",
    documentId: "document-a",
    revision: 2,
    language: "es",
    sourceFormat: "txt",
    text,
    ...overrides
  };
}

test("counts words, sentences, paragraphs and sentence length distribution", () => {
  const result = analyzeStyleMetrics(input("Una frase breve.\n\nOtra tiene cuatro palabras."));
  assert.equal(result.status, "complete");
  assert.equal(result.data.wordCount, 7);
  assert.equal(result.data.sentenceCount, 2);
  assert.equal(result.data.paragraphCount, 2);
  assert.equal(result.data.sentenceWords.min, 3);
  assert.equal(result.data.sentenceWords.max, 4);
  assert.equal(result.data.sentenceWords.mean, 3.5);
  assert.equal(result.data.sentenceWords.median, 3.5);
});

test("counts Unicode words with combining marks and apostrophes", () => {
  const result = analyzeStyleMetrics(input("L’été y la acción continúan."));
  assert.equal(result.data.wordCount, 5);
});

test("returns stable zero metrics for empty or whitespace-only text", () => {
  const empty = analyzeStyleMetrics(input(""));
  const whitespace = analyzeStyleMetrics(input(" \n \n"));
  assert.equal(empty.data.wordCount, 0);
  assert.equal(empty.data.paragraphCount, 0);
  assert.equal(empty.data.sentenceCount, 0);
  assert.equal(empty.data.sentenceWords.mean, 0);
  assert.equal(whitespace.data.paragraphCount, 0);
});

test("counts long sentences without turning the metric into an editorial verdict", () => {
  const longSentence = Array.from({ length: 31 }, (_, index) => "palabra" + index).join(" ") + ".";
  const result = analyzeStyleMetrics(input(longSentence));
  assert.equal(result.data.sentenceWords.over30Words, 1);
  assert.ok(result.data.limitations.some(item => item.includes("no determinan calidad")));
});

test("does not mutate the input snapshot", () => {
  const source = input("Primera oración. Segunda oración.");
  const before = source.text;
  analyzeStyleMetrics(source);
  assert.equal(source.text, before);
});

test("rejects missing request identity and oversized text", () => {
  assert.throws(() => analyzeStyleMetrics(input("texto", { requestId: " " })), /requestId/);
  assert.throws(() => analyzeStyleMetrics(input("x".repeat(2_000_001))), /supera el límite/);
});

test("does not split numeric decimals into separate sentences", () => {
  const result = analyzeStyleMetrics(input("El valor es 3.14. Luego sigue."));
  assert.equal(result.data.sentenceCount, 2);
  assert.equal(result.data.sentenceWords.min, 2);
});

test("rejects an unsupported source format", () => {
  assert.throws(() => analyzeStyleMetrics(input("texto", { sourceFormat: "binary" })), /sourceFormat/);
});


test("accepts all 30 project languages and uses Unicode word segmentation", () => {
  const languages = ["en","zh","es","fr","de","ru","ja","pt","it","ar","ko","nl","hi","bn","ur","tr","pl","sv","fa","id","vi","el","he","uk","ro","cs","th","da","no","ta"];
  const examples = {
    en: "A small boat crossed the quiet river.",
    zh: "小船穿过安静的河流。",
    es: "Una barca cruzó el río tranquilo.",
    fr: "Un petit bateau traversa la rivière.",
    de: "Ein kleines Boot fuhr über den ruhigen Fluss.",
    ru: "Небольшая лодка пересекла тихую реку.",
    ja: "小さな船が静かな川を渡った。",
    pt: "Um pequeno barco atravessou o rio tranquilo.",
    it: "Una piccola barca attraversò il fiume tranquillo.",
    ar: "عبر قارب صغير النهر الهادئ.",
    ko: "작은 배가 조용한 강을 건넜다.",
    nl: "Een kleine boot stak de rustige rivier over.",
    hi: "एक छोटी नाव शांत नदी पार कर गई।",
    bn: "একটি ছোট নৌকা শান্ত নদী পার হলো।",
    ur: "ایک چھوٹی کشتی پُرسکون دریا کے پار گئی۔",
    tr: "Küçük bir tekne sakin nehri geçti.",
    pl: "Mała łódź przepłynęła przez spokojną rzekę.",
    sv: "En liten båt korsade den stilla floden.",
    fa: "قایق کوچکی از رودخانه آرام گذشت.",
    id: "Perahu kecil menyeberangi sungai yang tenang.",
    vi: "Một chiếc thuyền nhỏ băng qua dòng sông yên ả.",
    el: "Μια μικρή βάρκα διέσχισε το ήσυχο ποτάμι.",
    he: "סירה קטנה חצתה את הנהר השקט.",
    uk: "Невеликий човен перетнув тиху річку.",
    ro: "O barcă mică a traversat râul liniștit.",
    cs: "Malá loď přeplula klidnou řeku.",
    th: "เรือลำเล็กข้ามแม่น้ำที่เงียบสงบ",
    da: "En lille båd krydsede den stille flod.",
    no: "En liten båt krysset den rolige elven.",
    ta: "ஒரு சிறிய படகு அமைதியான ஆற்றைக் கடந்தது."
  };
  for (const language of languages) {
    const result = analyzeStyleMetrics(input(examples[language], { language }));
    assert.equal(result.status, "complete", language);
    assert.ok(result.data.wordCount > 0, language);
    assert.equal(result.data.characterUnits, examples[language].length, language);
  }
  assert.ok(analyzeStyleMetrics(input(examples.zh, { language: "zh" })).data.wordCount > 1);
  assert.ok(analyzeStyleMetrics(input(examples.ja, { language: "ja" })).data.wordCount > 1);
  assert.ok(analyzeStyleMetrics(input(examples.th, { language: "th" })).data.wordCount > 1);
});

test("recognizes sentence-final punctuation used by CJK, Arabic and Indic scripts", () => {
  const examples = [
    ["zh", "第一句。第二句！"],
    ["ja", "第一文。第二文！"],
    ["ar", "الجملة الأولى؟ الجملة الثانية."],
    ["hi", "पहला वाक्य। दूसरा वाक्य।"],
    ["bn", "প্রথম বাক্য। দ্বিতীয় বাক্য।"]
  ];
  for (const [language, text] of examples) {
    const result = analyzeStyleMetrics(input(text, { language }));
    assert.equal(result.data.sentenceCount, 2, language);
  }
});
