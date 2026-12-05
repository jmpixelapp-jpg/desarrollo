import test from "node:test";
import assert from "node:assert/strict";
import { auditLitBankSource } from "../scripts/audit-litbank-source.mjs";

test("audits LitBank CC BY 4.0 source provenance and exact file bytes", async () => {
  const report = await auditLitBankSource();
  assert.equal(report.status, "source-license-and-provenance-audited");
  assert.equal(report.datasetId, "litbank-alice-chapter1-en");
  assert.equal(report.license, "CC-BY-4.0");
  assert.equal(report.language, "en");
  assert.equal(report.files.length, 5);
  assert.ok(report.files.every(file => /^[a-f0-9]{40}$/u.test(file.gitBlobSha)));
  assert.ok(report.files.every(file => /^[a-f0-9]{64}$/u.test(file.sha256)));
  assert.equal(report.records.coreferenceMentions, 452);
  assert.equal(report.records.entityMentions, 75);
  assert.equal(report.records.eventMentions, 93);
  assert.equal(report.records.quotationTurns, 19);
  assert.equal(report.records.speakerAttributions, 19);
  assert.ok(report.limitations.some(item => item.includes("not multilingual")));
});
