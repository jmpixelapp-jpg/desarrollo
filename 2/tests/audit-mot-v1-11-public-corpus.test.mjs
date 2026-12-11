import test from "node:test";
import assert from "node:assert/strict";
import {
  MOT_V111_ASSETS,
  validateMotReleaseMetadata,
  validateSafeMotTarMember,
  validateMotTarListing,
  validateMotArticleMetadata,
  deduplicateMotTrainingDocuments,
  sha256,
  summarizeMotParagraphs,
  extractMotTrainingText
} from "../scripts/audit-mot-v1-11-public-corpus.mjs";

test("MOT v1.11 registers nine public text assets for nine distinct DATA-30 base languages", () => {
  assert.equal(MOT_V111_ASSETS.length, 9);
  assert.deepEqual(
    MOT_V111_ASSETS.map(item => item.baseLanguage).sort(),
    ["bn","el","fa","ko","pt","th","ur","vi","zh"]
  );
  assert.ok(MOT_V111_ASSETS.every(item => item.languageTag === item.baseLanguage));
});

test("MOT archive member validation rejects traversal, absolute and Windows paths", () => {
  for (const unsafe of ["../outside.json", "a/../../outside", "/etc/passwd", "C:/temp/a.json", "folder\\evil.json", ""]) {
    assert.equal(validateSafeMotTarMember(unsafe), false, unsafe);
  }
  for (const safe of ["site/article/0001.json", "./site/article/0002.json", "site/article/"]) {
    assert.equal(validateSafeMotTarMember(safe), true, safe);
  }
});

test("MOT tar listing accepts only regular files and directories with reconciled size metadata", () => {
  const result = validateMotTarListing(
    ["site/", "site/article/", "site/article/a.json"],
    [
      "drwxr-xr-x owner/group 0 2025-05-08 10:00 site/",
      "drwxr-xr-x owner/group 0 2025-05-08 10:00 site/article/",
      "-rw-r--r-- owner/group 120 2025-05-08 10:00 site/article/a.json"
    ]
  );
  assert.deepEqual(result, {
    archiveEntries: 3,
    regularFiles: 1,
    directories: 2,
    uncompressedBytes: 120
  });
  assert.throws(() => validateMotTarListing(
    ["site/link"], ["lrwxrwxrwx owner/group 0 2025-05-08 10:00 site/link -> /etc/passwd"]
  ), /tipo de miembro no permitido/u);
  assert.throws(() => validateMotTarListing(
    ["../escape"], ["-rw-r--r-- owner/group 10 2025-05-08 10:00 ../escape"]
  ), /ruta absoluta o traversal/u);
});

test("MOT article admission requires exact article type, exact ISO-639-3 and HTTPS provenance", () => {
  const valid = {
    content_type: "article",
    site_language: "cmn",
    url: "https://www.voachinese.com/a/example/123.html",
    time_published: "2025-05-01T12:00:00Z"
  };
  assert.deepEqual(validateMotArticleMetadata(valid, "cmn"), {
    valid: true,
    sourceUrl: valid.url,
    publishedDatePresent: true
  });
  assert.equal(validateMotArticleMetadata(valid, "kor").reason, "site-language-mismatch");
  assert.equal(validateMotArticleMetadata({ ...valid, content_type: "video" }, "cmn").reason, "not-an-article");
  assert.equal(validateMotArticleMetadata({ ...valid, url: "http://www.voachinese.com/a/1" }, "cmn").reason, "invalid-source-url");
  assert.equal(validateMotArticleMetadata({ ...valid, url: "https://user:pass@www.voachinese.com/a/1" }, "cmn").reason, "invalid-source-url");
  assert.equal(validateMotArticleMetadata({ ...valid, url: "" }, "cmn").reason, "missing-source-url");
});

test("MOT paragraph extraction accepts UTF-8 strings and rejects malformed/short payloads", () => {
  const paragraphs = ["A longer paragraph with meaningful article text. ".repeat(4), "第二段落。".repeat(30)];
  const valid = summarizeMotParagraphs(paragraphs);
  assert.ok(valid);
  assert.equal(valid.paragraphs, 2);
  assert.ok(valid.unicodeCodePoints >= 100);
  assert.equal(summarizeMotParagraphs(["short"]), null);
  assert.equal(summarizeMotParagraphs("not-an-array"), null);
  assert.equal(summarizeMotParagraphs([["ok"], 5]), null);
  assert.equal(summarizeMotParagraphs(["", "   "]), null);
  assert.ok(extractMotTrainingText(paragraphs).length >= 100);
  assert.ok(Array.from(extractMotTrainingText(["x".repeat(9000)], 2000)).length <= 2000);
  assert.equal(extractMotTrainingText(["short"]), null);
});

test("MOT release gate requires exact v1.11 publication and registry asset pins", () => {
  const assets = MOT_V111_ASSETS.map(item => ({
    name: item.asset,
    size: item.sizeBytes,
    browser_download_url: "https://github.com/bltlab/mot/releases/download/v1.11/" + item.asset
  }));
  const source = {
    datasetId: "multilingual-open-text-mot",
    pinnedRelease: "v1.11",
    status: "approved-public-source-sha256-pinned-article-validation-pending",
    license: "CC-BY-4.0",
    trainingEligibility: "conditional-train-only-after-runtime-gates",
    expectedAssets: MOT_V111_ASSETS.map(item => ({
      asset: item.asset,
      siteLanguageCode: item.siteLanguageCode,
      baseLanguage: item.baseLanguage,
      languageTag: item.languageTag,
      sizeBytes: item.sizeBytes,
      sha256: item.sha256
    }))
  };
  assert.equal(validateMotReleaseMetadata({
    tag_name: "v1.11",
    published_at: "2025-05-08T22:28:36Z",
    assets
  }, source), true);
  assert.throws(() => validateMotReleaseMetadata({
    tag_name: "v1.10",
    published_at: "2025-05-08T22:28:36Z",
    assets
  }, source), /release fijada v1.11/u);
  assert.throws(() => validateMotReleaseMetadata({
    tag_name: "v1.11",
    published_at: "2025-05-08T22:28:36Z",
    assets: assets.slice(1)
  }, source), /metadatos públicos/u);
  const wrongPin = structuredClone(source);
  wrongPin.expectedAssets[0].sha256 = "0".repeat(64);
  assert.throws(() => validateMotReleaseMetadata({
    tag_name: "v1.11",
    published_at: "2025-05-08T22:28:36Z",
    assets
  }, wrongPin), /mapeo de idioma\/tamaño/u);
});

test("MOT SHA-256 helper matches a known UTF-8 vector", () => {
  assert.equal(sha256("abc"), "ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad");
  assert.throws(() => sha256(null), /cadena UTF-8/u);
});

test("MOT exact duplicates are removed deterministically across locales while underrepresented locales win", () => {
  const make = (language, variant, documentId, text) => ({
    language, variant, documentId, text, textSha256:sha256(text),
    sourceId:"multilingual-open-text-mot", datasetVersion:"v1.11",
    license:"CC-BY-4.0", split:"train", sourceUrl:"https://example.org/" + documentId
  });
  const input = [
    make("bn","bn","bn-1","the same syndicated article"),
    make("bn","bn","bn-2","unique bengali article text"),
    make("el","el","el-1","the same syndicated article"),
    make("el","el","el-2","unique greek article text"),
    make("el","el","el-3","another unique greek article"),
    make("el","el","el-4","unique greek article text")
  ];
  const result = deduplicateMotTrainingDocuments(input);
  assert.equal(result.duplicatesRejected, 2);
  assert.equal(result.documents.length, 4);
  assert.equal(result.documents.some(item => item.documentId === "bn-1"), true);
  assert.equal(result.documents.some(item => item.documentId === "el-1"), false);
  assert.equal(result.documents.some(item => item.documentId === "el-4"), false);
  assert.deepEqual(result, deduplicateMotTrainingDocuments(input));
});
