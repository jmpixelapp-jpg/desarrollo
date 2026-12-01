import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { assessMultilingualCorpusReadiness, MULTILINGUAL_CORPUS_MIN_DOCUMENTS_PER_VARIANT, MULTILINGUAL_CORPUS_MIN_SOURCES_PER_VARIANT, MULTILINGUAL_CORPUS_MIN_GENRES } from "../dist/multilingual-corpus-readiness.js";
import { createTargetCorpusVariantScope } from "../dist/multilingual-corpus-target-variants.js";

const root = new URL("../fixtures/synthetic-multilingual/", import.meta.url);
const baseFile = new URL("synthetic-smoke-30-languages.jsonl", root);
const regionalFile = new URL("synthetic-regional-67-variants.jsonl", root);
const expected = [
"en","en-US","en-GB","en-CA","en-AU",
"zh","zh-Hans","zh-Hant","zh-Hans-CN","zh-Hant-TW","zh-Hant-HK","zh-CN","zh-TW","zh-HK",
"es","es-ES","es-MX","es-AR","es-419",
"fr","fr-FR","fr-CA","fr-BE","de","de-DE","de-AT","de-CH",
"ru","ru-RU","ru-UA","ja","ja-JP","pt","pt-BR","pt-PT","it","it-IT","it-CH",
"ar","ar-EG","ar-SA","ar-MA","ar-AE","ko","ko-KR","ko-KP","nl","nl-NL","nl-BE",
"hi","hi-IN","bn","bn-BD","bn-IN","ur","ur-PK","ur-IN","tr","tr-TR","pl","pl-PL",
"sv","sv-SE","sv-FI","fa","fa-IR","fa-AF","id","id-ID","vi","vi-VN","el","el-GR","el-CY",
"he","he-IL","uk","uk-UA","ro","ro-RO","ro-MD","cs","cs-CZ","th","th-TH","da","da-DK",
"no","no-NO","nb","nb-NO","nn","nn-NO","ta","ta-IN","ta-LK","ta-SG"
];

async function parseJsonl(url) {
  const raw = await readFile(url, "utf8");
  return raw.trimEnd().split("\n").map((line, index) => {
    try { return JSON.parse(line); }
    catch { assert.fail("Invalid JSON at " + url.pathname + " line " + (index + 1)); }
  });
}

test("synthetic fixtures cover all 97 catalog variant tags exactly once", async () => {
  const rows = [...await parseJsonl(baseFile), ...await parseJsonl(regionalFile)];
  const tags = rows.map(row => row.variantTag);
  assert.equal(rows.length, 97);
  assert.equal(new Set(tags).size, 97);
  assert.deepEqual([...tags].sort(), [...expected].sort());
  for (const row of rows) {
    assert.equal(row.schemaVersion, "synthetic-test-1.0.0");
    assert.equal(row.provenance.kind, "assistant-authored-synthetic");
    assert.equal(row.provenance.humanAuthored, false);
    assert.equal(row.provenance.thirdPartySource, false);
    assert.ok(row.text.length > 30, row.variantTag + " sample too short");
    assert.ok(["development", "validation", "test"].includes(row.partition));
  }
});

test("regional fixture has 67 unique locale-specific records and balanced partitions", async () => {
  const rows = await parseJsonl(regionalFile);
  assert.equal(rows.length, 67);
  assert.equal(new Set(rows.map(row => row.recordId)).size, 67);
  const counts = Object.fromEntries(["development", "validation", "test"].map(p => [
    p, rows.filter(row => row.partition === p).length
  ]));
  assert.deepEqual(counts, { development: 23, validation: 22, test: 22 });
  assert.ok(rows.every(row => row.regionalAdaptation === "assistant-authored-locale-specific-smoke-sample"));
});

test("all 97 synthetic locale fixtures are rejected by human-corpus readiness", async () => {
  const rows = [...await parseJsonl(baseFile), ...await parseJsonl(regionalFile)];
  // Hashes and review fields below are inert placeholders used only to isolate
  // the explicit synthetic-data rejection branch; they are not evidence.
  const evidence = rows.map((row, index) => ({
    recordId: row.recordId,
    sourceDocumentId: "synthetic-test-document-" + index,
    sourceOwnerId: "synthetic-test-owner-" + index,
    sourceReference: "synthetic-test-only:" + row.variantTag,
    language: row.language,
    variantTag: row.variantTag,
    scripts: [row.script],
    genre: row.genre,
    partition: row.partition,
    sourceOrigin: "original",
    recordKind: "single-language",
    goldBaseLanguages: [row.language],
    rightsBasis: "synthetic",
    dataClassification: "synthetic",
    piiDisposition: "none-identified",
    sourceAvailable: true,
    sourceSha256: "0".repeat(64),
    sourceByteLength: 1,
    canonicalTextSha256: "0".repeat(64),
    canonicalTextUtf8ByteLength: 1,
    canonicalTextLengthUtf16: row.text.length,
    rightsStatus: "approved",
    rightsReviewReference: "synthetic-test-placeholder",
    privacyStatus: "approved",
    privacyReviewReference: "synthetic-test-placeholder",
    goldReviewStatus: "approved",
    goldReviewReference: "synthetic-test-placeholder",
    goldReviewerReferences: ["synthetic-reviewer-a", "synthetic-reviewer-b"],
    goldAdjudicated: true,
    sourceDigestStatus: "verified",
    canonicalDigestStatus: "verified",
    extractionStatus: "complete",
    snapshotReference: "synthetic-test-placeholder"
  }));
  const report = assessMultilingualCorpusReadiness({
    records: evidence,
    targetVariantTagsByLanguage: createTargetCorpusVariantScope()
  });
  assert.equal(report.status, "blocked");
  assert.equal(report.candidateReadyLanguageCount, 0);
  const rejected = report.languages.flatMap(language => language.rejectedRecords);
  assert.equal(rejected.length, 97);
  assert.ok(rejected.every(item => item.reasons.includes("synthetic-record-not-admissible")));
});

test("fixture script metadata matches each language and Chinese script tag", async () => {
  const rows = [...await parseJsonl(baseFile), ...await parseJsonl(regionalFile)];
  const scriptByLanguage = {
    en: "Latn", es: "Latn", fr: "Latn", de: "Latn", ru: "Cyrl",
    ja: "Jpan", pt: "Latn", it: "Latn", ar: "Arab", ko: "Kore",
    nl: "Latn", hi: "Deva", bn: "Beng", ur: "Arab", tr: "Latn",
    pl: "Latn", sv: "Latn", fa: "Arab", id: "Latn", vi: "Latn",
    el: "Grek", he: "Hebr", uk: "Cyrl", ro: "Latn", cs: "Latn",
    th: "Thai", da: "Latn", no: "Latn", ta: "Taml"
  };
  for (const row of rows) {
    const expectedScript = row.language === "zh"
      ? (row.variantTag.includes("Hant") || ["zh-TW", "zh-HK"].includes(row.variantTag) ? "Hant" : "Hans")
      : scriptByLanguage[row.language];
    assert.equal(row.script, expectedScript, row.variantTag);
    assert.equal(row.text, row.text.normalize("NFC"), row.variantTag + " should be NFC-normalized");
  }
});


test("target scope contains 97 unique BCP-47 tags and readiness thresholds are explicit", () => {
  const scope = createTargetCorpusVariantScope();
  const allTags = Object.values(scope).flat();
  assert.equal(allTags.length, 97);
  assert.equal(new Set(allTags).size, 97);
  assert.equal(MULTILINGUAL_CORPUS_MIN_DOCUMENTS_PER_VARIANT, 3);
  assert.equal(MULTILINGUAL_CORPUS_MIN_SOURCES_PER_VARIANT, 3);
  assert.equal(MULTILINGUAL_CORPUS_MIN_GENRES, 2);
  assert.deepEqual(scope.no, ["no", "no-NO", "nb", "nb-NO", "nn", "nn-NO"]);
});

test("every fixture tag is scoped under its matching base language", async () => {
  const rows = [...await parseJsonl(baseFile), ...await parseJsonl(regionalFile)];
  const scope = createTargetCorpusVariantScope();
  for (const row of rows) {
    assert.ok(scope[row.language]?.includes(row.variantTag),
      row.variantTag + " must be scoped under " + row.language);
  }
});
