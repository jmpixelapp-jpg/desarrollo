import test from "node:test";
import assert from "node:assert/strict";
import {
  normalizeCC0TestSentence,
  parseOptions
} from "../scripts/acquire-cc0-test-corpus.mjs";

const language = { base: "en", name: "English", iso639_3: "eng" };
const baseSentence = {
  id: 987654,
  text: "A clear sentence for a runtime test.",
  lang: "eng",
  license: "CC0 1.0",
  is_unapproved: false,
  is_orphan: false
};

test("acepta solo registros cuya licencia de origen sea exactamente CC0 1.0", () => {
  const accepted = normalizeCC0TestSentence(
    baseSentence, language, "2026-12-03T00:00:00.000Z",
    "https://api.tatoeba.org/v1/sentences?lang=eng&license=CC0%201.0&origin=original"
  );
  assert.equal(accepted.reason, null);
  assert.equal(accepted.record.license, "CC0 1.0");
  assert.equal(accepted.record.usagePurpose, "runtime-functional-tests-only");
  assert.equal(accepted.record.split, "test");
  assert.equal(accepted.record.notForModelTraining, true);
  assert.equal(accepted.record.notForProductContent, true);
  assert.equal(accepted.record.notForRedistribution, true);
  assert.equal("contributor" in accepted.record, false);
});

test("rechaza CC BY, CC BY-SA y cualquier licencia desconocida", () => {
  for (const license of ["CC BY 2.0 FR", "CC BY-SA 4.0", "CC BY-NC 4.0", "PROBLEM", "unknown"]) {
    const result = normalizeCC0TestSentence(
      { ...baseSentence, license }, language, "2026-12-03T00:00:00.000Z",
      "https://api.tatoeba.org/v1/sentences?origin=original"
    );
    assert.equal(result.record, null);
    assert.equal(result.reason, "license-not-cc0");
  }
});

test("rechaza registros no aprobados, huérfanos o de otro idioma", () => {
  assert.equal(normalizeCC0TestSentence(
    { ...baseSentence, is_unapproved: true }, language, "2026-12-03T00:00:00.000Z", "https://api.tatoeba.org/v1/sentences?origin=original"
  ).reason, "unapproved-or-orphan");
  assert.equal(normalizeCC0TestSentence(
    { ...baseSentence, is_orphan: true }, language, "2026-12-03T00:00:00.000Z", "https://api.tatoeba.org/v1/sentences?origin=original"
  ).reason, "unapproved-or-orphan");
  assert.equal(normalizeCC0TestSentence(
    { ...baseSentence, lang: "spa" }, language, "2026-12-03T00:00:00.000Z", "https://api.tatoeba.org/v1/sentences?origin=original"
  ).reason, "language-mismatch");
});

test("rechaza texto inválido, espacios periféricos y patrones evidentes de contacto", () => {
  for (const text of ["", " text ", "Contact test@example.org", "Visit https://example.org", "Call +1 555 123 4567"]) {
    const result = normalizeCC0TestSentence(
      { ...baseSentence, text }, language, "2026-12-03T00:00:00.000Z", "https://api.tatoeba.org/v1/sentences?origin=original"
    );
    assert.equal(result.record, null);
  }
});

test("las opciones bloquean parámetros desconocidos o duplicados", () => {
  assert.equal(parseOptions(["--output-dir=/tmp/cc0", "--max-per-language=20"]).maxPerLanguage, 20);
  assert.throws(() => parseOptions(["--output-dir=/tmp/a", "--output-dir=/tmp/b"]), /Opción duplicada/u);
  assert.throws(() => parseOptions(["--bad-option=1"]), /Opción no reconocida/u);
  assert.throws(() => parseOptions(["--max-per-language=501"]), /max-per-language/u);
});

test("exige el filtro de oraciones originales y rechaza traducciones identificadas", () => {
  assert.equal(normalizeCC0TestSentence(
    baseSentence, language, "2026-12-03T00:00:00.000Z", "https://api.tatoeba.org/v1/sentences?origin=original"
  ).reason, null);
  assert.equal(normalizeCC0TestSentence(
    baseSentence, language, "2026-12-03T00:00:00.000Z", "https://api.tatoeba.org/v1/sentences"
  ).reason, "original-filter-missing");
  assert.equal(normalizeCC0TestSentence(
    { ...baseSentence, base: 123 }, language, "2026-12-03T00:00:00.000Z", "https://api.tatoeba.org/v1/sentences?origin=original"
  ).reason, "not-original-sentence");
});
