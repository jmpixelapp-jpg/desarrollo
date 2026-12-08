import test from "node:test";
import assert from "node:assert/strict";
import { validateNarrativeNeuralExternalPackage, validateNarrativeNeuralRightsReviewedExternalPackage } from "../dist/index.js";

// Synthetic metadata-only sentinel: this test intentionally never opens,
// prepares, or reads any LitBank text or annotation.
function excludedLitBankCandidate(sourceId = "litbank", provider = "LitBank") {
  return {
    id: "excluded-litbank-fixture",
    task: "event",
    text: "Synthetic policy sentinel; not corpus material.",
    label: "signal-present",
    language: "en",
    variant: "en",
    provenance: {
      origin: "external-corpus",
      sourceId,
      workId: "synthetic-policy-sentinel",
      release: "policy-test-only",
      licenseId: "CC-BY-4.0",
      rightsVerified: true,
      rightsEvidenceUrl: "https://example.org/policy-sentinel",
      purpose: "training",
      split: "train"
    },
    rightsManifest: { provider }
  };
}

test("LitBank is blocked before any source text or annotations are read or prepared", () => {
  for (const candidate of [
    excludedLitBankCandidate("litbank", "LitBank"),
    excludedLitBankCandidate("dbamman/litbank", "LitBank annotations"),
    excludedLitBankCandidate("approved-source", "LitBank")
  ]) {
    assert.throws(() => validateNarrativeNeuralExternalPackage([candidate]), /fuente expresamente excluida/u);
    assert.throws(() => validateNarrativeNeuralRightsReviewedExternalPackage([candidate]), /fuente expresamente excluida/u);
  }
});
