import test from "node:test";
import assert from "node:assert/strict";
import { summarizeTokenizerLocaleCoverage } from "../scripts/tokenizer-locale-coverage.mjs";

const targets = {
  en: ["en", "en-US", "en-GB"],
  ta: ["ta", "ta-IN"]
};

test("counts exact locale pairs selected for BPE and reports every missing target", () => {
  const result = summarizeTokenizerLocaleCoverage([
    { language: "en", variant: "en" },
    { language: "en", variant: "en-US" },
    { language: "en", variant: "en-US" },
    { language: "ta", variant: "ta" },
    { language: "fr", variant: "fr" }
  ], targets);

  assert.deepEqual(result.documentsByVariant, {
    "en|en": 1,
    "en|en-US": 2,
    "fr|fr": 1,
    "ta|ta": 1
  });
  assert.equal(result.localePairs, 4);
  assert.deepEqual(result.missingTargetLocales, ["en|en-GB", "ta|ta-IN"]);
});

test("does not confuse base-language presence with regional-variant coverage", () => {
  const result = summarizeTokenizerLocaleCoverage([
    { language: "en", variant: "en" },
    { language: "ta", variant: "ta" }
  ], targets);
  assert.deepEqual(result.missingTargetLocales, ["en|en-GB", "en|en-US", "ta|ta-IN"]);
});

test("rejects malformed documents and target maps instead of silently weakening the gate", () => {
  assert.throws(() => summarizeTokenizerLocaleCoverage([{ language: "en" }], targets), /idioma y variante/);
  assert.throws(() => summarizeTokenizerLocaleCoverage([], { en: [] }), /lista no vacía/);
  assert.throws(() => summarizeTokenizerLocaleCoverage(null, targets), /lista de documentos/);
});
