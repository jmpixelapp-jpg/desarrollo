import test from "node:test";
import assert from "node:assert/strict";
import {
  MOT_V111_ASSETS,
  validateMotReleaseMetadata,
  validateSafeMotTarMember,
  validateMotTarListing,
  summarizeMotParagraphs,
  extractMotTrainingText,
  classifyMotArticleDocument,
  sha256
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

test("MOT SHA-256 helper hashes UTF-8 inputs deterministically", () => {
  assert.equal(
    sha256("abc"),
    "ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad"
  );
  assert.throws(() => sha256(null), /cadena UTF-8/u);
});

test("MOT excludes invalid article rows individually without discarding clean documents", () => {
  const paragraphs = ["Verified source text. ".repeat(8), "第二段落。".repeat(24)];
  const valid = {
    content_type: "article",
    site_language: "por",
    url: "https://example.org/article/1",
    paragraphs
  };
  assert.equal(classifyMotArticleDocument(valid, "por").status, "accepted");
  assert.equal(classifyMotArticleDocument({...valid, content_type:"photo"}, "por").status, "non-article");
  assert.equal(classifyMotArticleDocument({...valid, site_language:"spa"}, "por").status, "site-language-mismatch");
  assert.equal(classifyMotArticleDocument({...valid, url:""}, "por").status, "missing-source-url");
  assert.equal(classifyMotArticleDocument({...valid, url:"http://example.org/a"}, "por").status, "invalid-source-url");
  assert.equal(classifyMotArticleDocument({...valid, url:"https://user:pass@example.org/a"}, "por").status, "invalid-source-url");
  assert.equal(classifyMotArticleDocument({...valid, paragraphs:["too short"]}, "por").status, "short-or-empty");
  assert.equal(classifyMotArticleDocument(null, "por").status, "invalid-record");
});
