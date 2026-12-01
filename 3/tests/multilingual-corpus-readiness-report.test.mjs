import test from "node:test";
import assert from "node:assert/strict";
import { mkdtemp, rm, writeFile } from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { buildMultilingualCorpusReadinessReport } from "../scripts/multilingual-corpus-readiness-report.mjs";

test("produces explicit blockers for all 97 target variants when no evidence has been received", async t => {
  const root = await mkdtemp(path.join(os.tmpdir(), "area3-readiness-empty-"));
  t.after(() => rm(root, { recursive: true, force: true }));
  const manifest = path.join(root, "manifest.jsonl");
  await writeFile(manifest, "", "utf8");
  const report = await buildMultilingualCorpusReadinessReport(manifest);
  assert.equal(report.status, "blocked");
  assert.equal(report.summary.targetLanguageCount, 30);
  assert.equal(report.summary.targetVariantCount, 97);
  assert.equal(report.summary.manifestRows, 0);
  assert.equal(report.summary.byteVerifiedRows, 0);
  assert.equal(report.summary.structurallyAcceptedDocuments, 0);
  assert.equal(report.summary.candidateReadyVariants, 0);
  assert.equal(report.summary.blockedVariants, 97);
  assert.ok(report.variants.every(variant => variant.blockers.includes("requires-at-least-3-independent-original-documents")));
});

test("reports malformed manifest rows without counting them as human evidence", async t => {
  const root = await mkdtemp(path.join(os.tmpdir(), "area3-readiness-malformed-"));
  t.after(() => rm(root, { recursive: true, force: true }));
  const manifest = path.join(root, "manifest.jsonl");
  await writeFile(manifest, "{not-json}\n", "utf8");
  const report = await buildMultilingualCorpusReadinessReport(manifest);
  assert.equal(report.summary.manifestRows, 1);
  assert.equal(report.summary.parseableEvidenceRows, 0);
  assert.equal(report.summary.malformedRows, 1);
  assert.equal(report.summary.structurallyAcceptedDocuments, 0);
  assert.equal(report.malformedRows[0].reason, "invalid-json");
  assert.equal(report.summary.blockedVariants, 97);
});
