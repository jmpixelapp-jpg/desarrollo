import test from "node:test";
import assert from "node:assert/strict";
import { observeNarrativeSourceSurface } from "../dist/index.js";

function snapshot(language, text) {
  return {
    projectId: "rtl-mark-project",
    documentId: "rtl-mark-document",
    revision: 1,
    language,
    text,
    sourceFormat: "txt"
  };
}

test("DATA-142: captura marcas vocálicas árabes como spans UTF-16 literales", () => {
  const text = "بِسْمِ اللَّهِ";
  const marks = observeNarrativeSourceSurface(snapshot("ar", text)).rtlOrthographicMarks;
  assert.equal(marks.status, "complete");
  assert.equal(marks.declaredLanguage, "ar");
  assert.ok(marks.markCount >= 5);
  assert.ok(marks.attachedMarkCount > 0);
  assert.equal(marks.unattachedMarkCount, 0);
  assert.ok(marks.candidates.every(mark =>
    text.slice(mark.start, mark.end) === mark.surface && mark.end === mark.start + 1
  ));
  assert.ok(marks.candidates.every(mark => mark.family === "arabic-vocalization-candidate"));
});

test("DATA-142: separa vocalización y cantilación hebreas sin alterar el original", () => {
  const text = "שָׁלוֹם֑";
  const result = observeNarrativeSourceSurface(snapshot("he", text));
  const marks = result.rtlOrthographicMarks;
  assert.equal(marks.status, "complete");
  assert.ok(marks.familyCounts["hebrew-vocalization-candidate"] >= 1);
  assert.equal(marks.familyCounts["hebrew-cantillation-candidate"], 1);
  assert.ok(marks.candidates.every(mark => text.slice(mark.start, mark.end) === mark.surface));
  assert.equal(result.observations.map(item => item.surface).join(""), text);
});

test("DATA-142: urdu y persa usan categorías explícitas de rango árabe", () => {
  for (const [language, text] of [["ur", "بِلی"], ["fa", "مُهر"]]) {
    const marks = observeNarrativeSourceSurface(snapshot(language, text)).rtlOrthographicMarks;
    assert.equal(marks.status, "complete", language);
    assert.equal(marks.declaredLanguage, language);
    assert.ok(marks.markCount > 0, language);
    assert.ok(marks.candidates.every(mark =>
      mark.family === "arabic-vocalization-candidate" &&
      text.slice(mark.start, mark.end) === mark.surface
    ), language);
  }
});

test("DATA-142: conserva marcas sin letra base identificable", () => {
  const text = "\u0650ب";
  const marks = observeNarrativeSourceSurface(snapshot("ar", text)).rtlOrthographicMarks;
  assert.equal(marks.markCount, 1);
  assert.equal(marks.unattachedMarkCount, 1);
  assert.equal(marks.candidates[0].attachedToBaseLetter, false);
  assert.equal(marks.candidates[0].baseCodePoint, null);
});

test("DATA-142: idiomas no RTL se declaran no aplicables", () => {
  const marks = observeNarrativeSourceSurface(snapshot("en", "The book.")).rtlOrthographicMarks;
  assert.equal(marks.status, "not-applicable");
  assert.equal(marks.markCount, 0);
  assert.deepEqual(marks.candidates, []);
});

test("DATA-142: declara el prefijo incompleto y no cuenta la cola", () => {
  const text = "بِسْمِ";
  const result = observeNarrativeSourceSurface(snapshot("ar", text), { maxCodePoints: 3 });
  const marks = result.rtlOrthographicMarks;
  assert.equal(result.status, "partial");
  assert.equal(marks.status, "partial");
  assert.ok(marks.processedTextUnits < text.length);
  assert.ok(marks.candidates.every(mark => mark.end <= marks.processedTextUnits));
  assert.ok(marks.omissions.length > 0);
});
