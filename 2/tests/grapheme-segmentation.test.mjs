import test from "node:test";
import assert from "node:assert/strict";
import { segmentNarrativeGraphemes } from "../dist/index.js";

function snapshot(language, text, overrides = {}) {
  return {
    projectId: "project-1",
    documentId: "document-1",
    revision: 3,
    language,
    text,
    sourceFormat: "txt",
    ...overrides
  };
}

const LANGUAGE_SAMPLES = [
  ["en", "The cat."],
  ["zh", "中文。"],
  ["es", "El niño."],
  ["fr", "Élève."],
  ["de", "Straße."],
  ["ru", "Привет."],
  ["ja", "日本語かなカナ。"],
  ["pt", "Coração."],
  ["it", "L'azione."],
  ["ar", "مَرْحَبًا"],
  ["ko", "한국어."],
  ["nl", "De jongen."],
  ["hi", "नमस्ते।"],
  ["bn", "বাংলা।"],
  ["ur", "اردو۔"],
  ["tr", "Türkçe."],
  ["pl", "Żółć."],
  ["sv", "Åäö."],
  ["fa", "فارسی."],
  ["id", "Bahasa."],
  ["vi", "Tiếng Việt."],
  ["el", "Ελληνικά."],
  ["he", "שָׁלוֹם!"],
  ["uk", "Україна."],
  ["ro", "Știință."],
  ["cs", "Příliš."],
  ["th", "ภาษาไทย."],
  ["da", "Rødgrød."],
  ["no", "Bokmål."],
  ["ta", "தமிழ்."]
];

test("recorre muestras de los 30 códigos y conserva íntegramente la superficie", () => {
  assert.equal(LANGUAGE_SAMPLES.length, 30);
  for (const [language, text] of LANGUAGE_SAMPLES) {
    const result = segmentNarrativeGraphemes(snapshot(language, text));
    assert.equal(result.status, "complete", language);
    assert.equal(result.declaredLanguage, language, language);
    assert.equal(result.clusters.map(cluster => cluster.surface).join(""), text, language);
    assert.equal(result.processedTextUnits, text.length, language);
    assert.ok(result.clusters.every(cluster => cluster.end > cluster.start), language);
  }
});

test("mantiene marcas combinantes y pares sustitutos dentro del mismo grafema", () => {
  const text = "a\u0301😀e\u0301";
  const result = segmentNarrativeGraphemes(snapshot("en", text));
  assert.deepEqual(result.clusters.map(cluster => [cluster.start, cluster.end, cluster.surface]), [
    [0, 2, "a\u0301"], [2, 4, "😀"], [4, 6, "e\u0301"]
  ]);
  assert.equal(result.graphemeCount, 3);
  for (const cluster of result.clusters) {
    assert.equal(text.slice(cluster.start, cluster.end), cluster.surface);
  }
});

test("aplica CR × LF y separa controles del texto adyacente", () => {
  const text = "A\r\nB\u0000C";
  const result = segmentNarrativeGraphemes(snapshot("en", text));
  assert.deepEqual(result.clusters.map(item => item.surface), ["A", "\r\n", "B", "\u0000", "C"]);
});

test("conserva emoji ZWJ, modificadores de piel y pares de indicadores regionales", () => {
  const family = "👩‍👩‍👧‍👦";
  const thumbs = "👍🏽";
  const flagPair = "🇧🇷";
  const text = family + thumbs + flagPair + "🇯";
  const result = segmentNarrativeGraphemes(snapshot("en", text));
  assert.deepEqual(result.clusters.map(item => item.surface), [family, thumbs, flagPair, "🇯"]);
  assert.equal(result.clusters[0].codePointCount, 7);
  assert.equal(result.clusters[1].codePointCount, 2);
  assert.equal(result.clusters[2].codePointCount, 2);
});

test("une secuencias Hangul L × V × T", () => {
  const text = "한글";
  const result = segmentNarrativeGraphemes(snapshot("ko", text));
  assert.deepEqual(result.clusters.map(item => item.surface), ["한", "글"]);
});

test("conserva signos vocálicos y conjuntivos de escrituras índicas seleccionadas", () => {
  const samples = [
    ["hi", "कि क्ष", ["कि", " ", "क्ष"]],
    ["bn", "কি ক্ষ", ["কি", " ", "ক্ষ"]],
    ["ta", "கி க்ஷ", ["கி", " ", "க்ஷ"]]
  ];
  for (const [language, text, expected] of samples) {
    const result = segmentNarrativeGraphemes(snapshot(language, text));
    assert.deepEqual(result.clusters.map(item => item.surface), expected, language);
  }
});

test("anexa marcas diacríticas hebreas y árabes al carácter base", () => {
  const arabic = segmentNarrativeGraphemes(snapshot("ar", "مَرْحَبًا"));
  assert.ok(arabic.clusters.every(item => item.codePointCount >= 1));
  assert.ok(arabic.clusters.some(item => item.surface.includes("\u064e")));
  const hebrew = segmentNarrativeGraphemes(snapshot("he", "שָׁלוֹם"));
  assert.ok(hebrew.clusters.some(item => item.surface.includes("\u05b8")));
  assert.ok(hebrew.clusters.some(item => item.surface.includes("\u05c1")));
});

test("declara parcialidad al alcanzar el límite de grafemas con el offset del siguiente", () => {
  const result = segmentNarrativeGraphemes(snapshot("en", "a\u0301bc"), { maxGraphemes: 1 });
  assert.equal(result.status, "partial");
  assert.deepEqual(result.clusters.map(item => item.surface), ["a\u0301"]);
  assert.equal(result.processedTextUnits, 2);
  assert.deepEqual(result.unprocessedRange, { start: 2, end: 4 });
  assert.equal(result.omissions.length, 1);
});

test("no emite un grafema incompleto cuando se agota el presupuesto de puntos de código", () => {
  const result = segmentNarrativeGraphemes(snapshot("en", "a\u0301b"), { maxCodePoints: 2 });
  assert.equal(result.status, "partial");
  assert.deepEqual(result.clusters, []);
  assert.equal(result.processedTextUnits, 0);
  assert.deepEqual(result.unprocessedRange, { start: 0, end: 3 });
});

test("preserva y cuenta sustitutos aislados sin fingir que son caracteres válidos", () => {
  const text = "x\ud800y";
  const result = segmentNarrativeGraphemes(snapshot("en", text));
  assert.equal(result.status, "complete");
  assert.equal(result.clusters.map(item => item.surface).join(""), text);
  assert.equal(result.malformedSurrogateCount, 1);
  assert.equal(result.clusters[1].malformedSurrogateCount, 1);
});

test("rechaza códigos, snapshots, getters y presupuestos inválidos", () => {
  assert.throws(() => segmentNarrativeGraphemes(snapshot("xx", "abc")), /catálogo de 30 idiomas/);
  assert.throws(() => segmentNarrativeGraphemes(snapshot("en", "abc"), { maxGraphemes: 0 }), /maxGraphemes/);
  assert.throws(() => segmentNarrativeGraphemes(snapshot("en", "abc"), { maxCodePoints: 0 }), /maxCodePoints/);
  const hostile = snapshot("en", "abc");
  Object.defineProperty(hostile, "text", { enumerable: true, get() { throw new Error("no ejecutar"); } });
  assert.throws(() => segmentNarrativeGraphemes(hostile), /propiedad ausente o ejecutable/);
});

test("un texto vacío devuelve segmentación completa sin fabricar grafemas", () => {
  const result = segmentNarrativeGraphemes(snapshot("ta", ""));
  assert.equal(result.status, "complete");
  assert.deepEqual(result.clusters, []);
  assert.equal(result.processedTextUnits, 0);
  assert.equal(result.graphemeCount, 0);
  assert.equal(result.unprocessedRange, null);
});
