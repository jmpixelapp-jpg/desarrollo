import test from "node:test";
import assert from "node:assert/strict";
import {
  FEED_SCHEMA, parseVariantCatalog, validateFeedRecords
} from "../scripts/export-neural-training-feed.mjs";

const catalog = Object.freeze({
  en: Object.freeze(["en", "en-US", "en-GB", "en-CA", "en-AU"]),
  es: Object.freeze(["es", "es-ES", "es-MX", "es-AR", "es-419"]),
  fr: Object.freeze(["fr", "fr-FR", "fr-CA", "fr-BE"]),
  de: Object.freeze(["de", "de-DE", "de-AT", "de-CH"]),
  ru: Object.freeze(["ru", "ru-RU", "ru-UA"]),
  ja: Object.freeze(["ja", "ja-JP"]),
  pt: Object.freeze(["pt", "pt-BR", "pt-PT"]),
  it: Object.freeze(["it", "it-IT", "it-CH"]),
  ar: Object.freeze(["ar", "ar-EG", "ar-SA", "ar-MA", "ar-AE"]),
  ko: Object.freeze(["ko", "ko-KR", "ko-KP"]),
  nl: Object.freeze(["nl", "nl-NL", "nl-BE"]),
  hi: Object.freeze(["hi", "hi-IN"]),
  bn: Object.freeze(["bn", "bn-BD", "bn-IN"]),
  ur: Object.freeze(["ur", "ur-PK", "ur-IN"]),
  tr: Object.freeze(["tr", "tr-TR"]),
  pl: Object.freeze(["pl", "pl-PL"]),
  sv: Object.freeze(["sv", "sv-SE", "sv-FI"]),
  fa: Object.freeze(["fa", "fa-IR", "fa-AF"]),
  id: Object.freeze(["id", "id-ID"]),
  vi: Object.freeze(["vi", "vi-VN"]),
  el: Object.freeze(["el", "el-GR", "el-CY"]),
  he: Object.freeze(["he", "he-IL"]),
  uk: Object.freeze(["uk", "uk-UA"]),
  ro: Object.freeze(["ro", "ro-RO", "ro-MD"]),
  cs: Object.freeze(["cs", "cs-CZ"]),
  th: Object.freeze(["th", "th-TH"]),
  da: Object.freeze(["da", "da-DK"]),
  no: Object.freeze(["no", "no-NO", "nb", "nb-NO", "nn", "nn-NO"]),
  ta: Object.freeze(["ta", "ta-IN", "ta-LK", "ta-SG"]),
  zh: Object.freeze(["zh", "zh-Hans", "zh-Hant", "zh-Hans-CN", "zh-Hant-TW", "zh-Hant-HK", "zh-CN", "zh-TW", "zh-HK"])
});
assert.equal(Object.keys(catalog).length, 30);
assert.equal(Object.values(catalog).reduce((sum, tags) => sum + tags.length, 0), 97);

function makeRow(overrides = {}) {
  const text = "Alice opens the old door.";
  const baseExample = {
    id: "ex-1", task: "event", text, label: "opens",
    language: "en", variant: "en",
    continuity: { continuityId: "work-1", sequenceIndex: 0, sequenceOffset: 0 },
    provenance: {
      origin: "project-original", sourceId: "project-original-writing",
      workId: "work-1", release: "v1", licenseId: "project-owned-internal",
      rightsVerified: true, purpose: "training", split: "train"
    }
  };
  const example = {
    ...baseExample, ...overrides.example,
    continuity: { ...baseExample.continuity, ...overrides.example?.continuity },
    provenance: { ...baseExample.provenance, ...overrides.example?.provenance }
  };
  const annotation = {
    task: example.task, label: example.label, status: "project-original-weak",
    method: "assistant-ai-evidence-review", reviewerReference: "assistant-ai",
    reviewedAt: "2026-12-08", confidence: 0.72, licenseId: "project-owned-internal",
    evidence: [{ start: 6, end: 11, excerpt: "opens" }],
    ...overrides.annotation
  };
  return {
    schemaVersion: FEED_SCHEMA, example, annotation,
    ...(overrides.rightsManifest ? { rightsManifest: overrides.rightsManifest } : {}),
    ...(overrides.variantReview ? { variantReview: overrides.variantReview } : {})
  };
}

test("parser loads the exact official 30/97 target catalogue", () => {
  const source = `export const TARGET_CORPUS_VARIANT_TAGS_BY_LANGUAGE = Object.freeze({
  en: Object.freeze(["en", "en-US"]),
  es: Object.freeze(["es", "es-MX"])
});`;
  assert.throws(() => parseVariantCatalog(source), /30 idiomas y 97 tags/u);
  assert.equal(Object.keys(catalog).length, 30);
});

test("validates project-original weak labels and exports engine-compatible provenance", () => {
  const result = validateFeedRecords([makeRow()], { variantCatalog: catalog });
  assert.equal(result.counts.total, 1);
  assert.equal(result.counts.byOrigin["project-original"], 1);
  assert.equal(result.examples[0].annotationProvenance.status, "weak");
  assert.equal(result.examples[0].annotationProvenance.reviewerReference, "assistant-ai");
  assert.equal(result.examples[0].provenance.split, "train");
});

test("rejects evidence offsets that do not match the exact UTF-16 source slice", () => {
  const row = makeRow({ annotation: { evidence: [{ start: 6, end: 12, excerpt: "opens." }] } });
  assert.throws(() => validateFeedRecords([row], { variantCatalog: catalog }), /offset\/evidencia/u);
});

test("rejects unsupported language-variant labels instead of inferring them", () => {
  const row = makeRow({ example: { variant: "en-AU" } });
  const result = validateFeedRecords([row], { variantCatalog: catalog });
  assert.equal(result.examples[0].variant, "en-AU");
  const bad = makeRow({ example: { variant: "en-ZZ" } });
  assert.throws(() => validateFeedRecords([bad], { variantCatalog: catalog }), /fuera del catálogo exacto/u);
});

test("rejects work leakage across train and test even when example IDs differ", () => {
  const train = makeRow();
  const testRow = makeRow({
    example: { id: "ex-2", provenance: { purpose: "evaluation", split: "test" } },
    annotation: { evidence: [{ start: 0, end: 5, excerpt: "Alice" }] }
  });
  assert.throws(() => validateFeedRecords([train, testRow], { variantCatalog: catalog }), /fuga entre train/u);
});

test("rejects synthetic-test examples from training and calibration", () => {
  const row = makeRow({
    example: { provenance: { origin: "synthetic-test" } }
  });
  assert.throws(() => validateFeedRecords([row], { variantCatalog: catalog }), /no pueden entrar en train/u);
});

test("rejects duplicate example identifiers", () => {
  assert.throws(() => validateFeedRecords([makeRow(), makeRow()], { variantCatalog: catalog }), /ID duplicado/u);
});

test("rejects unsupported tasks and labels detached from their annotation", () => {
  const row = makeRow({ example: { task: "intent" } });
  assert.throws(() => validateFeedRecords([row], { variantCatalog: catalog }), /tarea\/etiqueta no coinciden/u);
});
