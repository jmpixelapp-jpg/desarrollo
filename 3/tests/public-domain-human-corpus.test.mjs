import test from "node:test";
import { analyzePublicDomainHumanCorpus } from "../scripts/analyze-public-domain-human-corpus.mjs";
import assert from "node:assert/strict";
import { auditPublicDomainHumanCorpus } from "../scripts/audit-public-domain-human-corpus.mjs";

test("the staged public-domain corpus has traceable, valid UTF-8 samples and explicit non-gold status", async () => {
  const report = await auditPublicDomainHumanCorpus();
  assert.equal(report.status, "integrity-verified-awaiting-rights-and-quality-review");
  assert.equal(report.targetLanguageCount, 30);
  assert.equal(report.acquiredLanguageCount, 29);
  assert.equal(report.fileCount, 29);
  assert.deepEqual(report.missingLanguages, ["id"]);
  assert.equal(report.humanGoldValidated, false);
  assert.equal(report.countsAsHumanGold, false);
  assert.equal(report.standingAuthorizationRecorded, true);
  assert.deepEqual(report.errors, []);
  assert.equal(new Set(report.files.map(row => row.contentSha256)).size, 29);
  for (const file of report.files) {
    assert.match(file.contentSha256, /^[a-f0-9]{64}$/u);
    assert.ok(file.byteLength > 500);
    assert.ok(file.codePointLength >= 500);
  }
});

test("every staged sample has a source URL, author, locale, and immutable upstream source reference", async () => {
  const { readFile } = await import("node:fs/promises");
  const path = await import("node:path");
  const { fileURLToPath } = await import("node:url");
  const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
  const manifest = JSON.parse(await readFile(path.join(root, "corpus/human/manifest.json"), "utf8"));
  assert.equal(manifest.records.length, 29);
  for (const row of manifest.records) {
    assert.ok(row.sourceUrl.startsWith("https://"));
    assert.ok(row.author && row.title && row.locale);
    assert.match(row.upstreamBlobSha ?? row.upstreamRevision, /^[a-f0-9]{40}$/u);
    assert.ok(["tideswellgroup/multilingual-classics-markdown", "dracor-org/rodracor", "chcaa/grundtvigs-works"].includes(row.upstreamRepository));
    assert.equal(row.upstreamContentLicense, "CC0-1.0");
    assert.equal(row.rightsReviewStatus, "pending_local_jurisdiction_and_edition_check");
    assert.equal(row.humanGoldStatus, "not_annotated_not_validated");
    assert.equal(row.countsAsHumanGold, false);
  }
});


test("the integrated 30-language engine accepts bounded source-text windows for all 29 acquired languages", async () => {
  const report = await analyzePublicDomainHumanCorpus({ maxTextUnitsPerDocument: 1800 });
  assert.equal(report.analysisMode, "bounded-prefix-smoke-analysis");
  assert.equal(report.classification.sourceText, "human_authored_public_domain");
  assert.equal(report.classification.syntheticTextIncluded, false);
  assert.equal(report.classification.humanGoldValidated, false);
  assert.equal(report.classification.countsAsHumanGold, false);
  assert.equal(report.summary.analyzedLanguageCount, 29);
  assert.equal(report.summary.failedLanguageCount, 0);
  assert.deepEqual(report.failures, []);
  assert.deepEqual(Object.keys(report.byLanguage).sort(), [
    "ar","bn","cs","da","de","el","en","es","fa","fr","he","hi","it","ja","ko",
    "nl","no","pl","pt","ro","ru","sv","ta","th","tr","uk","ur","vi","zh"
  ]);
  assert.equal(report.reports.find(row => row.locale === "da-DK")?.analysisWindow, "full-document");
  assert.ok(report.reports.some(row => row.analysisWindow === "bounded-prefix"));
  for (const row of report.reports) {
    assert.equal(row.counts.utf16Units, row.analyzedTextUtf16Units);
    assert.ok(row.counts.sentences >= 0);
    assert.match(row.analyzedTextSha256, /^[a-f0-9]{64}$/u);
    assert.ok(["bounded-prefix", "full-document"].includes(row.analysisWindow));
    assert.equal(row.interpretationStatus, "surface-evidence-collected-semantic-resolution-pending");
  }
});
