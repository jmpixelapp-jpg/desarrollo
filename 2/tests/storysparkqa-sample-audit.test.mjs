import test from "node:test";
import assert from "node:assert/strict";
import { auditStorySparkQaSample, parseStorySparkQaCsv } from "../scripts/audit-storysparkqa-sample.mjs";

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


test("CSV parser rejects malformed quote placement instead of silently accepting corrupted annotations", () => {
  const header = "section_id,section_text,word_id,concept(sub),relation,obj,question,answer\n";
  assert.throws(() => parseStorySparkQaCsv(header + '1,abc"def,1,concept,relation,obj,question,answer\n'),
    /quote inside an unquoted field/u);
  assert.throws(() => parseStorySparkQaCsv(header + '1,"abc"x,1,concept,relation,obj,question,answer\n'),
    /characters after a closing quote/u);
  assert.throws(() => parseStorySparkQaCsv(header + '1,"unterminated,1,concept,relation,obj,question,answer\n'),
    /ends inside a quoted field/u);
});

test("CSV parser preserves escaped quotes, embedded newlines and CRLF row endings", () => {
  const header = "section_id,section_text,word_id,concept(sub),relation,obj,question,answer\r\n";
  const rows = parseStorySparkQaCsv(header + '1,"line one\n""quoted"" line",2,concept,relation,obj,question,answer\r\n');
  assert.equal(rows.length, 1);
  assert.equal(rows[0].section_text, 'line one\n"quoted" line');
});


test("CSV parser rejects bare carriage returns and accepts CRLF after quoted fields", () => {
  const header = "section_id,section_text,word_id,concept(sub),relation,obj,question,answer\\n";
  assert.throws(() => parseStorySparkQaCsv(header + '1,"abc"\\r,1,concept,relation,obj,question,answer\\n'),
    /characters after a closing quote/u);
  assert.throws(() => parseStorySparkQaCsv(header + '1,ab\\rc,1,concept,relation,obj,question,answer\\n'),
    /bare carriage return/u);
  const crlf = "section_id,section_text,word_id,concept(sub),relation,obj,question,answer\\r\\n" +
    '1,"abc"\\r\\n,1,concept,relation,obj,question,answer\\r\\n';
  assert.equal(parseStorySparkQaCsv(crlf)[0].section_text, "abc");
});
