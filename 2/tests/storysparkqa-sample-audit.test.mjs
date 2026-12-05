import test from "node:test";
import assert from "node:assert/strict";
import { auditStorySparkQaSample } from "../scripts/audit-storysparkqa-sample.mjs";

test("audits StorySparkQA MIT annotations, Peter Rabbit rights metadata and all QA rows", async () => {
  const report = await auditStorySparkQaSample();
  assert.equal(report.status, "storysparkqa-sample-license-and-integrity-audited");
  assert.equal(report.datasetLicense, "MIT");
  assert.equal(report.underlyingWork, "The Tale of Peter Rabbit");
  assert.equal(report.underlyingWorkPublicDomainInBrazilFrom, "2014-01-01");
  assert.deepEqual(report.counts, { qaPairs: 19, conceptSurfaceMatchCount: 18, conceptSurfaceMismatchCount: 1, sections: 9, uniqueConcepts: 19, relationTypes: 5 });
  assert.equal(report.files.length, 2);
  assert.ok(report.files.every(file => /^[a-f0-9]{40}$/u.test(file.gitBlobSha)));
  assert.ok(report.files.every(file => /^[a-f0-9]{64}$/u.test(file.sha256)));
  assert.ok(report.limitations.some(item => item.includes("not multilingual")));
  assert.ok(report.limitations.some(item => item.includes("adjudication remains pending")));
});
