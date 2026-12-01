import test from "node:test";
import assert from "node:assert/strict";
import { ORTHOGRAPHY_PROFILES, auditLanguageOrthography } from "../dist/multilingual-language-orthography.js";

test("hay perfiles ortográficos explícitos para los 30 idiomas objetivo", () => {
  assert.equal(Object.keys(ORTHOGRAPHY_PROFILES).length, 30);
});

test("detecta señales ortográficas sin declarar que el idioma está validado", () => {
  const result = auditLanguageOrthography({ language: "es", text: "¡Qué niño!" });
  assert.equal(result.assessment, "signals-observed");
  assert.ok(result.markerGraphemeCount >= 3);
  assert.ok(result.limitations.some(x => x.includes("no prueban")));
});

test("se abstiene cuando el inventario compartido no discrimina la lengua", () => {
  const result = auditLanguageOrthography({ language: "id", text: "Bahasa Indonesia" });
  assert.equal(result.assessment, "no-discriminative-signal");
  assert.equal(result.markerCoverage, null);
});

test("cuenta marcas combinantes sin modificar el texto original", () => {
  const text = "a\u0303";
  const result = auditLanguageOrthography({ language: "vi", text });
  assert.equal(result.combiningMarkCount, 1);
  assert.equal(text, "a\u0303");
});

test("rechaza idioma desconocido y texto no textual", () => {
  assert.throws(() => auditLanguageOrthography({ language: "xx", text: "x" }), TypeError);
  assert.throws(() => auditLanguageOrthography({ language: "es", text: 42 }), TypeError);
});
