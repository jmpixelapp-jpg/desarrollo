import test from "node:test";
import assert from "node:assert/strict";
import { analyzeMultilingualPunctuation } from "../dist/multilingual-punctuation-analysis.js";

function input(language, text) {
  return {
    requestId: "mixed-punctuation-" + language,
    projectId: "project-synthetic-qa",
    documentId: "doc-mixed-punctuation",
    revision: 1,
    language,
    sourceFormat: "txt",
    text
  };
}

test("detects mixed adjacent punctuation as a review candidate and preserves ordinary ellipses", () => {
  const text = "¿Qué?! ¡De verdad?! Espera...";
  const result = analyzeMultilingualPunctuation(input("es", text));
  const findings = result.data.issues.filter(item => item.kind === "repeated-punctuation");
  assert.deepEqual(findings.map(item => item.observed), ["?!", "?!"]);
  assert.deepEqual(findings.map(item => text.slice(item.start, item.end)), ["?!", "?!"]);
  assert.equal(findings.some(item => item.observed === "..."), false);
});

test("keeps UTF-16 offsets when mixed punctuation follows a supplementary character", () => {
  const text = "😀¿Qué?!";
  const result = analyzeMultilingualPunctuation(input("es", text));
  const finding = result.data.issues.find(item => item.kind === "repeated-punctuation");
  assert.equal(finding?.start, 6);
  assert.equal(finding?.end, 8);
  assert.equal(text.slice(finding.start, finding.end), "?!");
});

test("recognizes mixed punctuation sequences in Arabic-script and Indic punctuation", () => {
  const arabic = analyzeMultilingualPunctuation(input("ar", "حقاً؟!ثم"));
  const hindi = analyzeMultilingualPunctuation(input("hi", "सच?!फिर"));
  assert.ok(arabic.data.issues.some(item => item.observed === "؟!"));
  assert.ok(hindi.data.issues.some(item => item.observed === "?!"));
});

test("does not alter source text or claim that expressive punctuation is an error", () => {
  const text = "Really?!";
  const result = analyzeMultilingualPunctuation(input("en", text));
  assert.equal(text, "Really?!");
  assert.match(result.data.issues[0].explanation, /puede ser expresiva/u);
  assert.equal(result.data.issues[0].expected, "?");
});


const languageSamples = [
  ["en", "Hello!World"], ["zh", "你好？！世界"], ["es", "Hola!Mundo"],
  ["fr", "Bonjour!Monde"], ["de", "Hallo!Welt"], ["ru", "Привет!Мир"],
  ["ja", "こんにちは？！世界"], ["pt", "Olá!Mundo"], ["it", "Ciao!Mondo"],
  ["ar", "مرحبا؟كيف"], ["ko", "안녕!세계"], ["nl", "Hallo!Wereld"],
  ["hi", "नमस्ते।दुनिया"], ["bn", "নমস্কার।বিশ্ব"], ["ur", "سلام؟دنیا"],
  ["tr", "Merhaba!Dünya"], ["pl", "Cześć!Świat"], ["sv", "Hej!Världen"],
  ["fa", "سلام؟دنیا"], ["id", "Halo!Dunia"], ["vi", "Xin chào!Thế giới"],
  ["el", "Γεια!Κόσμε"], ["he", "שלום!עולם"], ["uk", "Привіт!Світ"],
  ["ro", "Salut!Lume"], ["cs", "Ahoj!Svět"], ["th", "สวัสดี?!โลก"],
  ["da", "Hej!Verden"], ["no", "Hei!Verden"], ["ta", "வணக்கம்!உலகம்"]
];

test("executes a punctuation-specific synthetic QA sample for every target language", () => {
  assert.equal(languageSamples.length, 30);
  for (const [language, text] of languageSamples) {
    const result = analyzeMultilingualPunctuation(input(language, text));
    assert.ok(result.data.issueCount > 0, language);
    assert.ok(result.data.issues.every(item => text.slice(item.start, item.end) === item.observed), language);
  }
});
