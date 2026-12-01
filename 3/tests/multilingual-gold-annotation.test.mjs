import test from "node:test";
import assert from "node:assert/strict";
import { validateMultilingualGoldAnnotation } from "../dist/multilingual-gold-annotation.js";

const corpusRecord = {
  recordId: "es-record-001",
  language: "es",
  variantTag: "es-MX"
};

function annotation(overrides = {}) {
  return {
    annotationId: "annotation-001",
    recordId: "es-record-001",
    language: "es",
    variantTag: "es-MX",
    task: "lexical-sense",
    spanStartUtf16: 0,
    spanEndUtf16: 4,
    label: "saludo",
    rationale: "Uso convencional en este contexto.",
    annotatorReference: "annotator-001",
    guidelineVersion: "gold-es-v1",
    ...overrides
  };
}

test("accepts an annotation linked to the exact language variant and valid UTF-16 span", () => {
  const result = validateMultilingualGoldAnnotation(annotation(), corpusRecord, "Hola mundo");
  assert.equal(result.valid, true);
  assert.deepEqual(result.errors, []);
});

test("rejects annotation language and variant mismatches", () => {
  const result = validateMultilingualGoldAnnotation(annotation({ language: "fr", variantTag: "es-AR" }), corpusRecord, "Hola mundo");
  assert.equal(result.valid, false);
  assert.ok(result.errors.includes("annotation-language-mismatch"));
  assert.ok(result.errors.includes("annotation-variant-mismatch"));
});

test("rejects spans outside the canonical snapshot", () => {
  const result = validateMultilingualGoldAnnotation(annotation({ spanEndUtf16: 99 }), corpusRecord, "Hola mundo");
  assert.ok(result.errors.includes("annotation-span-out-of-range"));
});

test("rejects UTF-16 offsets that split a supplementary Unicode character", () => {
  const result = validateMultilingualGoldAnnotation(annotation({ spanStartUtf16: 2, spanEndUtf16: 3 }), corpusRecord, "A😀B");
  assert.ok(result.errors.includes("annotation-span-splits-surrogate-pair"));
});

test("rejects unsupported tasks and missing annotation provenance", () => {
  const result = validateMultilingualGoldAnnotation(annotation({
    task: "translation-equivalence",
    annotatorReference: "",
    guidelineVersion: ""
  }), corpusRecord, "Hola mundo");
  assert.ok(result.errors.includes("annotation-task-unsupported"));
  assert.ok(result.errors.includes("annotation-annotator-reference-missing"));
  assert.ok(result.errors.includes("annotation-guideline-version-missing"));
});

test("rejects non-object annotation payloads", () => {
  const result = validateMultilingualGoldAnnotation(null, corpusRecord, "Hola mundo");
  assert.deepEqual(result.errors, ["annotation-must-be-object"]);
});

test("rejects invalid corpus record and canonical snapshot runtime values without throwing", () => {
  const invalidRecord = validateMultilingualGoldAnnotation(annotation(), null, "Hola mundo");
  assert.deepEqual(invalidRecord.errors, ["corpus-record-must-be-object"]);
  const invalidText = validateMultilingualGoldAnnotation(annotation(), corpusRecord, null);
  assert.deepEqual(invalidText.errors, ["canonical-text-must-be-string"]);
});
