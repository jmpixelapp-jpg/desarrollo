import test from "node:test";
import assert from "node:assert/strict";
import { observeNarrativeQuoteBoundaries } from "../dist/index.js";

function snapshot(language, text, overrides = {}) {
  return {
    projectId: "project-quotes",
    documentId: "document-quotes",
    revision: 3,
    language,
    text,
    ...overrides
  };
}

const LANGUAGE_SAMPLES = [
  ["en", "“hello”"], ["zh", "“你好”"], ["es", "«hola»"], ["fr", "«bonjour»"],
  ["de", "„hallo“"], ["ru", "«привет»"], ["ja", "「こんにちは」"], ["pt", "“olá”"],
  ["it", "«ciao»"], ["ar", "«مرحبا»"], ["ko", "“안녕”"], ["nl", "„hallo”"],
  ["hi", "“नमस्ते”"], ["bn", "“নমস্কার”"], ["ur", "«سلام»"], ["tr", "“merhaba”"],
  ["pl", "„cześć”"], ["sv", "“hej”"], ["fa", "«سلام»"], ["id", "“halo”"],
  ["vi", "“xin chào”"], ["el", "«γειά σου»"], ["he", "“שלום”"], ["uk", "«привіт»"],
  ["ro", "„bună”"], ["cs", "„ahoj“"], ["th", "“สวัสดี”"], ["da", "»hej«"],
  ["no", "«hei»"], ["ta", "“வணக்கம்”"]
];

test("extrae una cita literal en cada uno de los 30 códigos declarados", () => {
  assert.equal(LANGUAGE_SAMPLES.length, 30);
  for (const [language, text] of LANGUAGE_SAMPLES) {
    const result = observeNarrativeQuoteBoundaries(snapshot(language, text));
    assert.equal(result.status, "complete", language);
    assert.equal(result.declaredLanguage, language, language);
    assert.equal(result.quotedSpans.length, 1, language);
    const span = result.quotedSpans[0];
    assert.equal(span.surface, text, language);
    assert.equal(span.content, text.slice(span.contentStart, span.contentEnd), language);
    assert.equal(text.slice(span.start, span.end), span.surface, language);
    assert.equal(result.openCandidates.length, 0, language);
  }
});

test("conserva citas anidadas y la profundidad sin atribuir hablantes", () => {
  const text = "«Dijo: “hola”.»";
  const result = observeNarrativeQuoteBoundaries(snapshot("es", text));
  assert.equal(result.quotedSpans.length, 2);
  const [outer, inner] = result.quotedSpans;
  assert.equal(outer.surface, text);
  assert.equal(outer.depth, 0);
  assert.equal(inner.surface, "“hola”");
  assert.equal(inner.content, "hola");
  assert.equal(inner.depth, 1);
  assert.equal(result.maximumNestingDepth, 2);
});

test("reconoce comillas simétricas y varios tramos en el mismo texto", () => {
  const text = '“uno” y "dos"';
  const result = observeNarrativeQuoteBoundaries(snapshot("pt", text));
  assert.deepEqual(result.quotedSpans.map(span => span.content), ["uno", "dos"]);
});

test("expone cierres huérfanos y aperturas no cerradas como candidatos separados", () => {
  const unmatched = observeNarrativeQuoteBoundaries(snapshot("en", "texto»"));
  assert.equal(unmatched.unmatchedClosingCount, 1);
  assert.equal(unmatched.quotedSpans.length, 0);
  const unclosed = observeNarrativeQuoteBoundaries(snapshot("ja", "「sin cierre"));
  assert.equal(unclosed.openCandidates.length, 1);
  assert.equal(unclosed.openCandidates[0].status, "unclosed-at-end");
  assert.equal(unclosed.openCandidates[0].observedSurface, "「sin cierre");
});

test("no confunde apóstrofos curvos internos con aperturas o cierres de cita", () => {
  const text = "L’homme n’est pas ici.";
  const result = observeNarrativeQuoteBoundaries(snapshot("fr", text));
  assert.equal(result.quotedSpans.length, 0);
  assert.equal(result.openCandidates.length, 0);
  assert.equal(result.unmatchedClosingCount, 0);
});

test("limita marcas sin emitir una cita truncada como completa", () => {
  const text = "“a” “b”";
  const result = observeNarrativeQuoteBoundaries(snapshot("en", text), { maxQuoteMarks: 2 });
  assert.equal(result.status, "partial");
  assert.equal(result.quotedSpans.length, 1);
  assert.deepEqual(result.unprocessedRange, { start: 4, end: text.length });
});

test("los presupuestos de puntos de código y UTF-16 conservan límites de escalares", () => {
  const text = "😀“x”";
  const byCodePoints = observeNarrativeQuoteBoundaries(snapshot("en", text), { maxCodePoints: 1 });
  assert.equal(byCodePoints.status, "partial");
  assert.deepEqual(byCodePoints.unprocessedRange, { start: 2, end: text.length });
  const byTextUnits = observeNarrativeQuoteBoundaries(snapshot("en", "😀abc"), { maxTextUnits: 1 });
  assert.equal(byTextUnits.processedTextUnits, 0);
  assert.deepEqual(byTextUnits.unprocessedRange, { start: 0, end: 5 });
});

test("preserva offsets UTF-16 después de un carácter suplementario", () => {
  const text = "😀 «hola»";
  const result = observeNarrativeQuoteBoundaries(snapshot("es", text));
  assert.equal(result.quotedSpans[0].start, 3);
  assert.equal(result.quotedSpans[0].end, text.length);
  assert.equal(text.slice(result.quotedSpans[0].start, result.quotedSpans[0].end), "«hola»");
});

test("texto vacío y texto sin delimitadores no producen citas ficticias", () => {
  for (const text of ["", "sin delimitadores", "don't stop"]) {
    const result = observeNarrativeQuoteBoundaries(snapshot("en", text));
    assert.equal(result.status, "complete");
    assert.deepEqual(result.quotedSpans, []);
    assert.deepEqual(result.openCandidates, []);
  }
});

test("rechaza idiomas, getters y presupuestos inválidos", () => {
  assert.throws(() => observeNarrativeQuoteBoundaries(snapshot("xx", "texto")), /catálogo de 30 idiomas/);
  assert.throws(() => observeNarrativeQuoteBoundaries(snapshot("en", "texto"), { maxQuoteMarks: 0 }), /maxQuoteMarks/);
  const hostile = snapshot("en", "texto");
  Object.defineProperty(hostile, "text", { enumerable: true, get() { throw new Error("no ejecutar"); } });
  assert.throws(() => observeNarrativeQuoteBoundaries(hostile), /propiedad ausente o ejecutable/);
});
