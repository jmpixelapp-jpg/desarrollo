import test from "node:test";
import assert from "node:assert/strict";
import { observeNarrativeSourceStructure } from "../dist/index.js";

function snapshot(language, text, overrides = {}) {
  return {
    projectId: "project-structure",
    documentId: "document-structure",
    revision: 9,
    language,
    text,
    sourceFormat: "txt",
    ...overrides
  };
}

const LANGUAGE_SAMPLES = [
  ["en", "The cat."],
  ["zh", "猫在家。"],
  ["es", "El gato."],
  ["fr", "Le chat !"],
  ["de", "Die Katze."],
  ["ru", "Кот дома."],
  ["ja", "猫です。"],
  ["pt", "O gato."],
  ["it", "Il gatto."],
  ["ar", "القط؟"],
  ["ko", "고양이."],
  ["nl", "De kat."],
  ["hi", "बिल्ली।"],
  ["bn", "বিড়াল।"],
  ["ur", "بلی؟"],
  ["tr", "Kedi."],
  ["pl", "Kot."],
  ["sv", "Katten."],
  ["fa", "گربه؟"],
  ["id", "Kucing."],
  ["vi", "Con mèo."],
  ["el", "Η γάτα."],
  ["he", "חתול׃"],
  ["uk", "Кіт."],
  ["ro", "Pisica."],
  ["cs", "Kočka."],
  ["th", "แมวอยู่บ้าน"],
  ["da", "Katten."],
  ["no", "Katten."],
  ["ta", "பூனை."]
];

test("acepta los 30 códigos y conserva candidatos de puntuación sin asignar idioma", () => {
  assert.equal(LANGUAGE_SAMPLES.length, 30);
  for (const [language, text] of LANGUAGE_SAMPLES) {
    const result = observeNarrativeSourceStructure(snapshot(language, text));
    assert.equal(result.status, "complete", language);
    assert.equal(result.declaredLanguage, language, language);
    assert.equal(result.sentenceCandidates.length, 1, language);
    assert.equal(result.sentenceCandidates[0].surface, text, language);
    assert.equal(result.sentenceCandidates[0].boundaryKind,
      language === "th" ? "unterminated-tail" : "terminal-punctuation", language);
    assert.equal(result.sentenceCandidates[0].start, 0, language);
    assert.equal(result.sentenceCandidates[0].end, text.length, language);
  }
});

test("aplica terminadores propios del griego y tailandés sin asignar signos reservados al tamil", () => {
  const cases = [
    ["el", "«Πού είσαι;» Είμαι εδώ." , ["«Πού είσαι;»", "Είμαι εδώ."]],
    ["th", "ข้อความหนึ่ง๚ะข้อความสอง๚ะ๛", ["ข้อความหนึ่ง๚ะข้อความสอง๚ะ๛"]]
  ];
  for (const [language, text, expected] of cases) {
    const result = observeNarrativeSourceStructure(snapshot(language, text));
    assert.equal(result.status, "complete", language);
    assert.deepEqual(result.sentenceCandidates.map(item => item.surface), expected, language);
    if (language === "th") {
      assert.equal(result.sentenceCandidates.length, 1);
      assert.equal(result.sentenceCandidates[0].boundaryKind, "unterminated-tail");
      assert.equal(result.counts.sectionBoundaries, 3);
      assert.deepEqual(result.sectionBoundaries.map(item => item.surface), ["๚", "๚", "๛"]);
      assert.deepEqual(result.sectionBoundaries.map(item => item.boundaryType), [
        "long-section-end", "long-section-end", "chapter-or-document-end"
      ]);
      assert.ok(result.sectionBoundaries.every(item =>
        text.slice(item.start, item.end) === item.surface && item.end - item.start === 1));
      assert.ok(result.warnings.some(item => item.includes("no dividen candidatos de oración")));
    } else {
      assert.ok(result.sentenceCandidates.every(item =>
        item.boundaryKind === "terminal-punctuation"), language);
    }
  }

  const reservedTamil = "அவன் வந்தான்\u0be4 அவள் சென்றாள்\u0be5";
  const reservedResult = observeNarrativeSourceStructure(snapshot("ta", reservedTamil));
  assert.equal(reservedResult.status, "complete");
  assert.equal(reservedResult.sentenceCandidates.length, 1);
  assert.equal(reservedResult.sentenceCandidates[0].surface, reservedTamil);
  assert.equal(reservedResult.sentenceCandidates[0].boundaryKind, "unterminated-tail");

  const ordinaryTamil = "அவன் வந்தான். அவள் சென்றாள்? மூன்றாவது!";
  const ordinaryResult = observeNarrativeSourceStructure(snapshot("ta", ordinaryTamil));
  assert.deepEqual(ordinaryResult.sentenceCandidates.map(item => item.surface), [
    "அவன் வந்தான்.", "அவள் சென்றாள்?", "மூன்றாவது!"
  ]);
});

test("extrae líneas, separadores CRLF/LF/CR y párrafos con offsets UTF-16", () => {
  const text = "Primera línea.\r\nSegunda línea.\n\nTercer bloque.\rFinal.";
  const result = observeNarrativeSourceStructure(snapshot("es", text));
  assert.equal(result.status, "complete");
  assert.deepEqual(result.lines.map(item => item.surface), [
    "Primera línea.", "Segunda línea.", "", "Tercer bloque.", "Final."
  ]);
  assert.deepEqual(result.lineBreaks.map(item => item.surface), ["\r\n", "\n", "\n", "\r"]);
  assert.deepEqual(result.paragraphs.map(item => item.surface), [
    "Primera línea.\r\nSegunda línea.", "Tercer bloque.\rFinal."
  ]);
  assert.equal(result.blankLines.length, 1);
  for (const item of [...result.lines, ...result.paragraphs, ...result.lineBreaks]) {
    assert.equal(text.slice(item.start, item.end), item.surface);
  }
});

test("separa candidatos de oración por puntuación multiescritura y conserva comillas", () => {
  const text = "«Primera frase.» ¿Segunda? ¡Tercera! 中文。";
  const result = observeNarrativeSourceStructure(snapshot("es", text));
  assert.deepEqual(result.sentenceCandidates.map(item => item.surface), [
    "«Primera frase.»", "¿Segunda?", "¡Tercera!", "中文。"
  ]);
  assert.deepEqual(result.sentenceCandidates.map(item => item.boundaryKind), [
    "terminal-punctuation", "terminal-punctuation", "terminal-punctuation", "terminal-punctuation"
  ]);
  assert.equal(result.counts.terminalPunctuationCandidates, 4);
});

test("declara la cola sin puntuación terminal como candidato no terminado", () => {
  const text = "Primera. Segunda sin signo";
  const result = observeNarrativeSourceStructure(snapshot("es", text));
  assert.deepEqual(result.sentenceCandidates.map(item => item.surface), [
    "Primera.", "Segunda sin signo"
  ]);
  assert.equal(result.sentenceCandidates[1].boundaryKind, "unterminated-tail");
  assert.equal(result.sentenceCandidates[1].terminalPunctuation, null);
});

test("preserva una línea vacía final solo cuando el origen la contiene como separador", () => {
  const withBreak = observeNarrativeSourceStructure(snapshot("en", "line\n"));
  const noBreak = observeNarrativeSourceStructure(snapshot("en", "line"));
  assert.equal(withBreak.lines.length, 2);
  assert.equal(withBreak.lines[1].surface, "");
  assert.deepEqual(withBreak.lineBreaks.map(item => item.surface), ["\n"]);
  assert.equal(noBreak.lines.length, 1);
  assert.equal(noBreak.lineBreaks.length, 0);
});

test("alcanza el presupuesto de texto sin emitir un segmento parcial", () => {
  const text = "Primera línea.\nSegunda línea.";
  const result = observeNarrativeSourceStructure(snapshot("es", text), { maxTextUnits: 10 });
  assert.equal(result.status, "partial");
  assert.equal(result.processedTextUnits, 0);
  assert.deepEqual(result.unprocessedRange, { start: 0, end: text.length });
  assert.deepEqual(result.lines, []);
  assert.equal(result.omissions.length, 1);
});


test("el presupuesto UTF-16 no corta separadores CRLF ni pares sustitutos", () => {
  const crlfAtLimit = "X\\r\\nY";
  const crlfLimited = observeNarrativeSourceStructure(
    snapshot("es", crlfAtLimit),
    { maxTextUnits: 2 }
  );
  assert.equal(crlfLimited.status, "partial");
  assert.equal(crlfLimited.processedTextUnits, 0);
  assert.deepEqual(crlfLimited.unprocessedRange, { start: 0, end: crlfAtLimit.length });
  assert.deepEqual(crlfLimited.lines, []);
  assert.deepEqual(crlfLimited.lineBreaks, []);
  assert.ok(crlfLimited.processedTextUnits <= 2);

  const priorCompleteLine = "uno\\nDos\\r\\nTres";
  const secondBreakLimited = observeNarrativeSourceStructure(
    snapshot("es", priorCompleteLine),
    { maxTextUnits: 8 }
  );
  assert.equal(secondBreakLimited.status, "partial");
  assert.equal(secondBreakLimited.processedTextUnits, 4);
  assert.deepEqual(secondBreakLimited.lines.map(item => item.surface), ["uno"]);
  assert.deepEqual(secondBreakLimited.lineBreaks.map(item => item.surface), ["\\n"]);
  assert.deepEqual(secondBreakLimited.unprocessedRange, { start: 4, end: priorCompleteLine.length });
  assert.ok(secondBreakLimited.processedTextUnits <= 8);

  const splitSurrogate = "A\\n😀B";
  const surrogateLimited = observeNarrativeSourceStructure(
    snapshot("es", splitSurrogate),
    { maxTextUnits: 3 }
  );
  assert.equal(surrogateLimited.status, "partial");
  assert.equal(surrogateLimited.processedTextUnits, 2);
  assert.deepEqual(surrogateLimited.lines.map(item => item.surface), ["A"]);
  assert.deepEqual(surrogateLimited.unprocessedRange, { start: 2, end: splitSurrogate.length });
  assert.equal(splitSurrogate.slice(surrogateLimited.unprocessedRange.start), "😀B");
  assert.ok(surrogateLimited.processedTextUnits <= 3);
});

test("el presupuesto de elementos informa el inicio de la línea no procesada", () => {
  const text = "uno\ndos\ntres";
  const result = observeNarrativeSourceStructure(snapshot("es", text), { maxItems: 2 });
  assert.equal(result.status, "partial");
  assert.deepEqual(result.lines.map(item => item.surface), ["uno", "dos"]);
  assert.deepEqual(result.unprocessedRange, { start: 8, end: text.length });
});

test("el presupuesto de candidatos de oración conserva el resto literal", () => {
  const text = "Uno. Dos. Tres.";
  const result = observeNarrativeSourceStructure(snapshot("es", text), { maxItems: 2 });
  assert.equal(result.status, "partial");
  assert.deepEqual(result.sentenceCandidates.map(item => item.surface), ["Uno.", "Dos."]);
  assert.deepEqual(result.unprocessedRange, { start: 10, end: text.length });
});

test("limita los límites de sección sin perder la cola UTF-16", () => {
  const text = "அத்தியாயம் ஒன்று๛தொடர்கிறது๛முடிவு";
  const result = observeNarrativeSourceStructure(snapshot("th", text), { maxItems: 1 });
  assert.equal(result.status, "partial");
  assert.equal(result.sectionBoundaries.length, 1);
  assert.equal(result.sectionBoundaries[0].surface, "๛");
  const secondMarker = text.indexOf("๛", text.indexOf("๛") + 1);
  assert.deepEqual(result.unprocessedRange, { start: secondMarker, end: text.length });
  assert.equal(text.slice(result.unprocessedRange.start), "๛முடிவு");
});

test("un texto vacío no inventa párrafos ni candidatos", () => {
  const result = observeNarrativeSourceStructure(snapshot("ta", ""));
  assert.equal(result.status, "complete");
  assert.equal(result.lines.length, 1);
  assert.equal(result.lines[0].surface, "");
  assert.deepEqual(result.paragraphs, []);
  assert.deepEqual(result.sentenceCandidates, []);
  assert.equal(result.processedTextUnits, 0);
});

test("rechaza código desconocido, getters y presupuestos fuera de rango", () => {
  assert.throws(() => observeNarrativeSourceStructure(snapshot("xx", "abc")), /catálogo de 30 idiomas/);
  assert.throws(() => observeNarrativeSourceStructure(snapshot("en", "abc"), { maxItems: 0 }), /maxItems/);
  assert.throws(() => observeNarrativeSourceStructure(snapshot("en", "abc"), { maxTextUnits: 0 }), /maxTextUnits/);
  const hostile = snapshot("en", "abc");
  Object.defineProperty(hostile, "text", { enumerable: true, get() { throw new Error("no ejecutar"); } });
  assert.throws(() => observeNarrativeSourceStructure(hostile), /propiedad ausente o ejecutable/);
});
