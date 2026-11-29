import test from "node:test";
import assert from "node:assert/strict";
import { segmentNarrativeSentences, auditNarrativeExtractionCoverage, auditNarrativeExtractionByDomain } from "../dist/motor-literario.js";

test("no corta decimales, abreviaturas ni iniciales personales", () => {
  const text = "El Dr. J. R. llegó a las 3.14. Luego habló con la Sra. Pérez.";
  const spans = segmentNarrativeSentences(text);
  assert.deepEqual(spans.map(span => text.slice(span.start, span.end)), [
    "El Dr. J. R. llegó a las 3.14.",
    "Luego habló con la Sra. Pérez."
  ]);
});

test("conserva cierres de diálogo, elipsis y offsets UTF-16", () => {
  const text = "🌊 «¿Vienes...?», preguntó Ana. Sí, respondió."; 
  const spans = segmentNarrativeSentences(text);
  assert.deepEqual(spans.map(span => text.slice(span.start, span.end)), [
    "🌊 «¿Vienes...?», preguntó Ana.",
    "Sí, respondió."
  ]);
  assert.equal(spans[0].start, text.indexOf("🌊"));
});

test("trata saltos LF y CRLF como límites sin crear segmentos vacíos", () => {
  const text = "Primera línea.\r\n\r\nSegunda línea";
  assert.deepEqual(segmentNarrativeSentences(text).map(span => text.slice(span.start, span.end)), [
    "Primera línea.", "Segunda línea"
  ]);
});

test("limita resultados y valida argumentos", () => {
  assert.equal(segmentNarrativeSentences("Una. Dos. Tres.", 2).length, 2);
  assert.throws(() => segmentNarrativeSentences("texto", 0));
});


test("ambas auditorías comparten los mismos límites conservadores", () => {
  const text = "El Dr. J. R. llegó a las 3.14. Luego habló con la Sra. Pérez.";
  const global = auditNarrativeExtractionCoverage({
    documentId: "segmentation", revision: 1, text, observations: [], events: []
  });
  const domains = auditNarrativeExtractionByDomain({
    documentId: "segmentation", revision: 1, text, evidenceByDomain: {}
  });
  assert.equal(global.sentenceCount, 2);
  assert.equal(domains.domains[0].sentenceCount, 2);
});


test("no corta una oración por un salto de línea simple dentro del párrafo", () => {
  const text = "La primera parte continúa\r\nen la línea siguiente sin cerrar la oración. Luego empieza otra.";
  const spans = segmentNarrativeSentences(text);
  assert.deepEqual(spans.map(span => text.slice(span.start, span.end)), [
    "La primera parte continúa\r\nen la línea siguiente sin cerrar la oración.",
    "Luego empieza otra."
  ]);
});

test("las auditorías no inflan el conteo por saltos de ajuste de línea", () => {
  const text = "Una oración que continúa\r\nen la línea siguiente. Otra oración.";
  const global = auditNarrativeExtractionCoverage({
    documentId: "soft-wrap", revision: 1, text, observations: [], events: []
  });
  const domains = auditNarrativeExtractionByDomain({
    documentId: "soft-wrap", revision: 1, text, evidenceByDomain: {}
  });
  assert.equal(global.sentenceCount, 2);
  assert.equal(domains.domains[0].sentenceCount, 2);
});
