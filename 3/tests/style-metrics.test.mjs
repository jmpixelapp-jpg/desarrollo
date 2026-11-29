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
