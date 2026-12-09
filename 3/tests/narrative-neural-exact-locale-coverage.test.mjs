import test from "node:test";
import assert from "node:assert/strict";
import { measureNarrativeNeuralExactLocaleCoverage } from "../dist/narrative-neural-exact-locale-coverage.js";

const targets = Object.freeze({
  en: Object.freeze(["en-US", "en-GB"]),
  es: Object.freeze(["es-ES"])
});

test("counts only exact language-variant pairs from the target registry", () => {
  const result = measureNarrativeNeuralExactLocaleCoverage([
    { language: "en", variant: "en-US" },
    { language: "en", variant: "en-US" },
    { language: "es", variant: "en-GB" },
    { language: "es", variant: "es-ES" },
    { language: "fr", variant: "fr-FR" }
  ], targets);
  assert.equal(result.exactLanguageVariantPairs, 2);
  assert.equal(result.targetLanguageVariantPairs, 3);
  assert.ok(Math.abs(result.pairCoveragePercent - 200 / 3) < Number.EPSILON * 100,
    "pair coverage should be numerically equivalent within floating-point precision");
  assert.deepEqual(result.missingLanguageVariantPairs, ["en/en-GB"]);
});

test("rejects duplicate target pairs and malformed training locale metadata", () => {
  assert.throws(() => measureNarrativeNeuralExactLocaleCoverage([], {
    en: ["en-US", "en-US"]
  }), /duplicadas/u);
  assert.throws(() => measureNarrativeNeuralExactLocaleCoverage([
    { language: "en", variant: "" }
  ], targets), /idioma y variante exactos/u);
});
