import test from "node:test";
import assert from "node:assert/strict";
import {
  LANGUAGE_CATALOG,
  LANGUAGE_PUNCTUATION_POLICIES,
  LANGUAGE_PUNCTUATION_VARIANT_POLICIES,
  analyzeLanguagePunctuation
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
