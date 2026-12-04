import test from "node:test";
import assert from "node:assert/strict";
import { observeNarrativeSourceSurface } from "../dist/index.js";

function snapshot(language, text) {
  return { projectId: "indic-mark-project", documentId: "indic-mark-document",
    revision: 1, language, text, sourceFormat: "txt" };
}

test("DATA-143: captura signos vocálicos y nasalización en hindi", () => {
  const text = "किताबें";
  const result = observeNarrativeSourceSurface(snapshot("hi", text));
  const marks = result.indicOrthographicMarks;
  assert.equal(marks.status, "complete");
  assert.equal(marks.declaredLanguage, "hi");
  assert.ok(marks.markCount >= 3);
  assert.ok(marks.familyCounts["indic-vowel-sign-candidate"] >= 2);
  assert.ok(marks.familyCounts["indic-nasalization-candidate"] >= 1);
  assert.ok(marks.candidates.every(mark =>
    text.slice(mark.start, mark.end) === mark.surface && mark.end === mark.start + 1));
  assert.ok(marks.attachedMarkCount > 0);
});

test("DATA-143: captura vocalización y nasalización bengalíes", () => {
  const text = "বাংলা";
  const marks = observeNarrativeSourceSurface(snapshot("bn", text)).indicOrthographicMarks;
  assert.equal(marks.status, "complete");
  assert.ok(marks.familyCounts["indic-vowel-sign-candidate"] >= 1);
  assert.ok(marks.familyCounts["indic-nasalization-candidate"] >= 1);
  assert.ok(marks.candidates.every(mark => text.slice(mark.start, mark.end) === mark.surface));
});

test("DATA-143: captura signo vocálico y virama tamil", () => {
  const text = "தமிழ்";
  const marks = observeNarrativeSourceSurface(snapshot("ta", text)).indicOrthographicMarks;
  assert.equal(marks.status, "complete");
  assert.ok(marks.familyCounts["indic-vowel-sign-candidate"] >= 1);
  assert.equal(marks.familyCounts["indic-virama-linker-candidate"], 1);
  assert.ok(marks.candidates.every(mark => text.slice(mark.start, mark.end) === mark.surface));
});

test("DATA-143: conserva nukta como modificador literal", () => {
  const text = "क़";
  const marks = observeNarrativeSourceSurface(snapshot("hi", text)).indicOrthographicMarks;
  assert.equal(marks.familyCounts["indic-nukta-modifier-candidate"], 1);
  assert.equal(marks.candidates[0].surface, "़");
  assert.equal(marks.candidates[0].attachedToBaseLetter, true);
});

test("DATA-143: mantiene no asociadas las marcas iniciales", () => {
  const text = "\u093fक";
  const marks = observeNarrativeSourceSurface(snapshot("hi", text)).indicOrthographicMarks;
  assert.equal(marks.markCount, 1);
  assert.equal(marks.unattachedMarkCount, 1);
  assert.equal(marks.candidates[0].attachedToBaseLetter, false);
  assert.equal(marks.candidates[0].baseCodePoint, null);
});

test("DATA-143: idiomas no índicos se declaran no aplicables", () => {
  const marks = observeNarrativeSourceSurface(snapshot("en", "A book.")).indicOrthographicMarks;
  assert.equal(marks.status, "not-applicable");
  assert.equal(marks.markCount, 0);
  assert.deepEqual(marks.candidates, []);
});

test("DATA-143: la observación parcial no cuenta marcas fuera del prefijo", () => {
  const text = "किताबें";
  const result = observeNarrativeSourceSurface(snapshot("hi", text), { maxCodePoints: 3 });
  const marks = result.indicOrthographicMarks;
  assert.equal(result.status, "partial");
  assert.equal(marks.status, "partial");
  assert.ok(marks.processedTextUnits < text.length);
  assert.ok(marks.candidates.every(mark => mark.end <= marks.processedTextUnits));
  assert.ok(marks.omissions.length > 0);
});
