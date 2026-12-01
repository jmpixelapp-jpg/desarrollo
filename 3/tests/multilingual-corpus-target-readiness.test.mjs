import test from "node:test";
import assert from "node:assert/strict";
import { assessFullTargetMultilingualCorpusReadiness } from "../dist/multilingual-corpus-target-readiness.js";
import { TARGET_CORPUS_VARIANT_TAG_COUNT, TARGET_CORPUS_VARIANT_TAGS_BY_LANGUAGE } from "../dist/multilingual-corpus-target-variants.js";

test("la entrada de alcance completo enumera automáticamente los 93 tags ausentes con corpus vacío", () => {
  const report = assessFullTargetMultilingualCorpusReadiness([]);
  assert.equal(report.languageCount, 30);
  assert.equal(report.status, "blocked");
  assert.equal(report.candidateReadyLanguageCount, 0);
  assert.equal(report.blockedLanguageCount, 30);
  const missing = report.languages.flatMap(item => item.variantCoverage.missingVariantTags);
  assert.equal(missing.length, TARGET_CORPUS_VARIANT_TAG_COUNT);
  assert.equal(missing.length, 93);
  for (const item of report.languages) {
    assert.equal(item.variantCoverage.status, "partial");
    assert.deepEqual(item.variantCoverage.targetVariantTags, [...TARGET_CORPUS_VARIANT_TAGS_BY_LANGUAGE[item.language]].sort());
    assert.equal(item.acceptedDocumentCount, 0);
  }
});

test("la entrada completa no permite omitir registros mal formados", () => {
  assert.throws(() => assessFullTargetMultilingualCorpusReadiness(null), TypeError);
  assert.throws(() => assessFullTargetMultilingualCorpusReadiness({}), TypeError);
});
