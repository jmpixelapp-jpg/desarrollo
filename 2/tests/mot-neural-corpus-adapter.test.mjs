import test from "node:test";
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { MOT_ARCHIVES, prepareMotArticleRecords } from "../scripts/mot-neural-corpus-adapter.mjs";

const hash = value => createHash("sha256").update(value, "utf8").digest("hex");
const archive = MOT_ARCHIVES.ell;
function record(overrides = {}) {
  return {
    filename: "article/0001.json",
    url: "https://gr.voanews.com/a/sample/123.html",
    url_origin: "https://gr.voanews.com/",
    content_type: "article",
    site_language: "ell",
    predicted_language: "ell",
    title: "A sample public-domain article",
    authors: ["VOA News"],
    paragraphs: ["A sufficiently long sample paragraph. ".repeat(30)],
    ...overrides
  };
}
function run(rows) {
  return prepareMotArticleRecords(rows, {
    archiveLanguage: "ell",
    archiveName: archive.name,
    archiveSha256: "a".repeat(64)
  });
}

test("prepares only pinned MOT article records as train-only with source and CC BY attribution", () => {
  const result = run([record()]);
  assert.equal(result.documents.length, 1);
  const doc = result.documents[0];
  assert.equal(doc.baseLanguage, "el");
  assert.equal(doc.languageTag, "el");
  assert.equal(doc.split, "train");
  assert.equal(doc.sourceWorkLicense, "public-domain");
  assert.equal(doc.collectionLicense, "cc-by-4.0");
  assert.equal(doc.attributionRequired, true);
  assert.equal(doc.attribution.sourceUrl, doc.sourceUrl);
  assert.equal(doc.textSha256, hash(doc.text));
  assert.equal(result.summary.rawTextPublished, false);
});

test("excludes audio, video, photo and short records", () => {
  const result = run([
    record({content_type:"audio"}),
    record({filename:"article/2.json",paragraphs:["short"]})
  ]);
  assert.equal(result.documents.length, 0);
  assert.equal(result.summary.rejectedByReason["non-article-content-type"], 1);
  assert.equal(result.summary.rejectedByReason["article-too-short-or-empty"], 1);
});

test("rejects metadata language mismatch and missing attribution", () => {
  const result = run([
    record({filename:"article/2.json",site_language:"eng"}),
    record({filename:"article/3.json",authors:[]})
  ]);
  assert.equal(result.documents.length, 0);
  assert.equal(result.summary.rejectedByReason["language-metadata-mismatch"], 1);
  assert.equal(result.summary.rejectedByReason["missing-title-or-author-attribution"], 1);
});

test("excludes syndicated AP, AFP and Reuters bylines", () => {\n  const result = run([record({authors:["Associated Press"]})]);\n  assert.equal(result.documents.length, 0);\n  assert.equal(result.summary.rejectedByReason["excluded-syndicated-byline"], 1);\n});\n\ntest("rejects non-VOA sources and unpinned archive metadata", () => {
  assert.equal(run([record({url:"https://example.org/article"})]).documents.length, 0);
  assert.throws(() => prepareMotArticleRecords([record()], {
    archiveLanguage:"ell", archiveName:"un-pinned.tgz", archiveSha256:"a".repeat(64)
  }), /archive name or SHA-256/);
});

test("deduplicates exact article text within a language", () => {
  const result = run([record(), record({filename:"article/0002.json"})]);
  assert.equal(result.documents.length, 1);
  assert.equal(result.summary.rejectedByReason["duplicate-text-in-language"], 1);
});
