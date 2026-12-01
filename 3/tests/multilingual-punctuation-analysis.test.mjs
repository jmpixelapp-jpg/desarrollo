import test from "node:test";
import assert from "node:assert/strict";
import { analyzeMultilingualPunctuation } from "../dist/multilingual-punctuation-analysis.js";

function input(language, text, overrides = {}) {
  return {
    requestId: "punctuation-" + language,
    projectId: "project-test",
    documentId: "doc-" + language,
    revision: 1,
    language,
    sourceFormat: "txt",
    text,
    ...overrides
  };
}

const languages = ["en","zh","es","fr","de","ru","ja","pt","it","ar","ko","nl","hi","bn","ur","tr","pl","sv","fa","id","vi","el","he","uk","ro","cs","th","da","no","ta"];

test("provides an explicit punctuation profile outcome for all 30 language codes", () => {
  for (const language of languages) {
    const result = analyzeMultilingualPunctuation(input(language, "Texto de prueba."));
    assert.equal(result.data.language, language);
    assert.ok(["space-delimited", "cjk-no-space"].includes(result.data.profile));
  }
});

test("flags spaces before comma and period and missing spaces after punctuation", () => {
  const result = analyzeMultilingualPunctuation(input("es", "Hola ,mundo.Sigue."));
  assert.equal(result.data.counts["space-before-comma-or-period"], 1);
  assert.equal(result.data.counts["missing-space-after-punctuation"], 2);
  assert.equal(result.data.issues[0].start, 4);
});

test("does not flag decimal points as missing word spaces", () => {
  const result = analyzeMultilingualPunctuation(input("en", "The value is 3.14 today."));
  assert.equal(result.data.counts["missing-space-after-punctuation"], 0);
});

test("reports French high-punctuation spacing as a review candidate", () => {
  const result = analyzeMultilingualPunctuation(input("fr", "Bonjour!Comment allez-vous ?"));
  assert.equal(result.data.counts["french-spacing-before-high-punctuation"], 1);
  assert.ok(result.data.issues.some(item => item.kind === "french-spacing-before-high-punctuation"));
});

test("does not impose whitespace rules on Chinese, Japanese or Thai", () => {
  for (const language of ["zh", "ja", "th"]) {
    const result = analyzeMultilingualPunctuation(input(language, "你好，世界。次の文。"));
    assert.equal(result.data.profile, "cjk-no-space");
    assert.equal(result.data.counts["missing-space-after-punctuation"], 0);
    assert.equal(result.data.counts["space-before-comma-or-period"], 0);
  }
});

test("flags repeated punctuation but preserves it as editorial review", () => {
  const result = analyzeMultilingualPunctuation(input("es", "¿Qué?? ¡No!! ..."));
  assert.equal(result.data.counts["repeated-punctuation"], 2);
  for (const item of result.data.issues) assert.equal("¿Qué?? ¡No!! ...".slice(item.start, item.end), item.observed);
});

test("uses original UTF-16 offsets with supplementary characters", () => {
  const text = "😀Hola ,mundo.";
  const result = analyzeMultilingualPunctuation(input("es", text));
  const found = result.data.issues.find(item => item.kind === "space-before-comma-or-period");
  assert.equal(found?.start, 6);
  assert.equal(text.slice(found.start, found.end), " ,");
});

test("rejects malformed inputs and oversized documents", () => {
  assert.throws(() => analyzeMultilingualPunctuation(null), /entrada/u);
  assert.throws(() => analyzeMultilingualPunctuation(input("es", "x".repeat(2_000_001))), /límite/u);
});

test("recognizes Arabic comma, semicolon and question punctuation", () => {
  const result = analyzeMultilingualPunctuation(input("ar", "مرحبا ،العالم؛كيف حالك؟"));
  assert.equal(result.data.profile, "space-delimited");
  assert.equal(result.data.counts["missing-space-after-punctuation"], 2);
  assert.ok(result.data.issues.some(item => item.observed === " ،"));
  assert.ok(result.data.issues.some(item => item.observed === "؛ك"));
});

test("recognizes Indic danda punctuation without imposing CJK spacing rules", () => {
  const result = analyzeMultilingualPunctuation(input("hi", "नमस्ते।दुनिया॥फिर"));
  assert.equal(result.data.profile, "space-delimited");
  assert.equal(result.data.counts["missing-space-after-punctuation"], 2);
  assert.ok(result.data.issues.some(item => item.observed === "।द"));
  assert.ok(result.data.issues.some(item => item.observed === "॥फ"));
});
