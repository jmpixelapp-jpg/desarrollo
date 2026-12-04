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
