import test from "node:test";
import assert from "node:assert/strict";
import {
  LANGUAGE_CATALOG,
  LANGUAGE_PUNCTUATION_POLICIES,
  LANGUAGE_PUNCTUATION_VARIANT_POLICIES,
  analyzeLanguagePunctuation,
  segmentLanguageText
} from "../dist/index.js";

const policies = new Map(LANGUAGE_PUNCTUATION_POLICIES.map(policy => [policy.baseLanguage, policy]));
const variantPolicies = new Map(LANGUAGE_PUNCTUATION_VARIANT_POLICIES.map(policy => [policy.variantTag.toLowerCase(), policy]));

test("all registered regional tags declare inherited or variant-specific punctuation and preserve numeric UTF-16 spans", () => {
  let testedVariants = 0;

  for (const entry of LANGUAGE_CATALOG) {
    const policy = policies.get(entry.tag);
    assert.ok(policy, entry.tag + ": base punctuation policy");

    for (const tag of entry.variants) {
      const variantPolicy = variantPolicies.get(tag.toLowerCase());
      const selectedPolicy = variantPolicy ?? policy;
      const grouping = selectedPolicy.groupingSeparators[0];
      const decimal = selectedPolicy.decimalSeparators[0];
      const question = policy.questionMarks[0];
      const terminal = policy.sentenceTerminators[0];
      const numeric = "1" + grouping + "234" + decimal + "56";
      const text = "🧭 " + numeric + " " + question + " " + "Fin" + terminal;
      const startUtf16 = 31;

      const result = analyzeLanguagePunctuation({
        projectId: "regional-punctuation-inheritance",
        documentId: "variant-" + tag,
        revision: 1,
        blockId: "block-" + tag,
        startUtf16,
        text,
        languageTag: tag
      });

      assert.equal(result.status, "complete", tag);
      assert.equal(result.language.requestedTag, tag);
      assert.equal(result.language.canonicalTag, tag);
      assert.equal(result.language.baseLanguage, entry.tag);
      assert.equal(result.language.isVariant, true);
      assert.equal(result.localePolicyScope,
        variantPolicy ? "variant-specific-candidate" : "base-language-inherited");
      assert.equal(result.regionalVariantRulesApplied, variantPolicy !== undefined);
      assert.equal(result.policyStatus, "candidate-project-rules");

      const decimals = result.signals.filter(signal => signal.kind === "decimal-separator");
      const groupings = result.signals.filter(signal => signal.kind === "numeric-group-separator");
      assert.equal(decimals.length, 1, tag + ": one decimal signal");
      assert.equal(groupings.length, 1, tag + ": one grouping signal");
      assert.equal(decimals[0].text, decimal, tag + ": selected decimal policy");
      assert.equal(groupings[0].text, grouping, tag + ": selected grouping policy");

      for (const signal of result.signals) {
        assert.equal(signal.text, text.slice(
          signal.startUtf16 - startUtf16,
          signal.endUtf16 - startUtf16
        ), tag + ": absolute UTF-16 span");
      }
      testedVariants++;
    }
  }

  assert.equal(testedVariants, 67);
});


test("el segmentador de palabras aplica los separadores numéricos de cada variante regional", () => {
  for (const entry of LANGUAGE_CATALOG) {
    const basePolicy = policies.get(entry.tag);
    assert.ok(basePolicy, entry.tag + ": política base disponible");
    for (const tag of entry.variants) {
      const variantPolicy = variantPolicies.get(tag.toLowerCase());
      const selectedPolicy = variantPolicy ?? basePolicy;
      const grouping = selectedPolicy.groupingSeparators[0];
      const decimal = selectedPolicy.decimalSeparators[0];
      const numeric = "1" + grouping + "234" + decimal + "56";
      const result = segmentLanguageText({
        projectId: "regional-number-segmentation",
        documentId: "variant-" + tag,
        revision: 1,
        blockId: "block-" + tag,
        startUtf16: 0,
        text: numeric,
        granularity: "word",
        languageTag: tag
      });
      assert.ok(result.status === "complete" || result.status === "partial", tag + ": resultado de segmentación");
      const numberPieces = result.segments.filter(piece => piece.kind === "number");
      assert.equal(numberPieces.length, 1, tag + ": el número regional se mantiene en una unidad");
      assert.equal(numberPieces[0].text, numeric, tag + ": separadores regionales preservados");
      assert.equal(numberPieces[0].startUtf16, 0, tag + ": inicio UTF-16");
      assert.equal(numberPieces[0].endUtf16, numeric.length, tag + ": fin UTF-16");
    }
  }
});

test("numeric punctuation keeps Unicode supplementary-plane digits intact in UTF-16 spans", () => {
  const text = "𝟙,𝟚.𝟛";
  const result = analyzeLanguagePunctuation({
    projectId: "supplementary-number-punctuation",
    documentId: "mathematical-digits",
    revision: 1,
    blockId: "numeric-block",
    startUtf16: 7,
    text,
    languageTag: "en"
  });
  assert.equal(result.status, "complete");
  assert.equal(result.source.startUtf16, 7);
  assert.equal(result.source.endUtf16, 15);
  assert.equal(result.source.textLengthUtf16, 8);
  assert.deepEqual(result.signals.map(signal => ({
    text: signal.text,
    kind: signal.kind,
    startUtf16: signal.startUtf16,
    endUtf16: signal.endUtf16
  })), [
    { text: ",", kind: "numeric-group-separator", startUtf16: 9, endUtf16: 10 },
    { text: ".", kind: "decimal-separator", startUtf16: 12, endUtf16: 13 }
  ]);
  for (const signal of result.signals) {
    assert.equal(signal.text, text.slice(signal.startUtf16 - 7, signal.endUtf16 - 7));
  }
});
