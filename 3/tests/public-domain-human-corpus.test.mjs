import test from "node:test";
import assert from "node:assert/strict";
import { auditPublicDomainHumanCorpus } from "../scripts/audit-public-domain-human-corpus.mjs";

test("the staged public-domain corpus has traceable, valid UTF-8 samples and explicit non-gold status", async () => {
  const report = await auditPublicDomainHumanCorpus();
  assert.equal(report.status, "integrity-verified-awaiting-rights-and-quality-review");
  assert.equal(report.targetLanguageCount, 30);
  assert.equal(report.acquiredLanguageCount, 27);
  assert.equal(report.fileCount, 27);
  assert.deepEqual(report.missingLanguages, ["id", "ro", "da"]);
  assert.equal(report.humanGoldValidated, false);
  assert.equal(report.countsAsHumanGold, false);
  assert.deepEqual(report.errors, []);
  assert.equal(new Set(report.files.map(row => row.contentSha256)).size, 27);
  for (const file of report.files) {
    assert.match(file.contentSha256, /^[a-f0-9]{64}$/u);
    assert.ok(file.byteLength > 500);
    assert.ok(file.codePointLength >= 500);
  }
});

test("every staged sample has a source URL, author, locale, and immutable upstream blob reference", async () => {
  const { readFile } = await import("node:fs/promises");
  const path = await import("node:path");
  const { fileURLToPath } = await import("node:url");
  const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
  const manifest = JSON.parse(await readFile(path.join(root, "corpus/human/manifest.json"), "utf8"));
  assert.equal(manifest.records.length, 27);
  for (const row of manifest.records) {
    assert.ok(row.sourceUrl.startsWith("https://"));
    assert.ok(row.author && row.title && row.locale);
    assert.match(row.upstreamBlobSha, /^[a-f0-9]{40}$/u);
    assert.equal(row.upstreamRepository, "tideswellgroup/multilingual-classics-markdown");
    assert.equal(row.upstreamContentLicense, "CC0-1.0");
    assert.equal(row.rightsReviewStatus, "pending_local_jurisdiction_and_edition_check");
    assert.equal(row.humanGoldStatus, "not_annotated_not_validated");
    assert.equal(row.countsAsHumanGold, false);
  }
});
