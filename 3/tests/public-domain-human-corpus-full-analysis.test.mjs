import test from "node:test";
import assert from "node:assert/strict";
import { analyzePublicDomainHumanCorpus } from "../scripts/analyze-public-domain-human-corpus.mjs";

test("runs the integrated engine over every complete staged human text and reports per-language diagnostics", { timeout: 180_000 }, async (t) => {
  const report = await analyzePublicDomainHumanCorpus();
  assert.equal(report.analysisMode, "full-document");
  assert.equal(report.classification.sourceText, "human_authored_public_domain");
  assert.equal(report.classification.syntheticTextIncluded, false);
  assert.equal(report.classification.humanGoldValidated, false);
  assert.equal(report.classification.countsAsHumanGold, false);
  assert.equal(report.summary.analyzedLanguageCount, 28);
  assert.equal(report.summary.failedLanguageCount, 0);
  assert.equal(report.summary.analyzedDocuments, 28);
  assert.deepEqual(report.failures, []);
  assert.equal(report.reports.length, 28);
  assert.ok(report.summary.total.sentences > 0);
  assert.ok(report.summary.total.utf16Units > 28 * 500);
  assert.equal(report.summary.total.integrityFindings, 320);
  assert.equal(report.byLanguage.bn.integrityFindingCounts["invisible-format-character"], 84);
  assert.equal(report.byLanguage.fa.integrityFindingCounts["invisible-format-character"], 236);
  assert.equal(report.byLanguage.bn.integrityFindingCounts["unpaired-surrogate"], 0);
  assert.equal(report.byLanguage.fa.integrityFindingCounts["replacement-character"], 0);
  for (const row of report.reports) {
    assert.equal(row.analysisWindow, "full-document");
    assert.equal(row.counts.utf16Units, row.analyzedTextUtf16Units);
    assert.ok(row.counts.sentences >= 0);
    assert.match(row.sourceFileSha256, /^[a-f0-9]{64}$/u);
    assert.match(row.analyzedTextSha256, /^[a-f0-9]{64}$/u);
    assert.equal(row.interpretationStatus, "surface-evidence-collected-semantic-resolution-pending");
  }
  t.diagnostic("PUBLIC_DOMAIN_HUMAN_FULL_ANALYSIS_SUMMARY " + JSON.stringify(report.summary));
  t.diagnostic("PUBLIC_DOMAIN_HUMAN_FULL_ANALYSIS_BY_LANGUAGE " + JSON.stringify(report.byLanguage));
});
