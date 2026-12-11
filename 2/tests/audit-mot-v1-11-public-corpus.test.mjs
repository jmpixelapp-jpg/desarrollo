import { mkdtemp, mkdir, writeFile, rm } from "node:fs/promises";
import { join } from "node:path";
import { tmpdir } from "node:os";
import test from "node:test";
import assert from "node:assert/strict";
import {
  MOT_V111_ASSETS,
  validateMotReleaseMetadata,
  validateSafeMotTarMember,
  validateMotTarListing,
  validateMotArticleMetadata,
  summarizeMotParagraphs,
  extractMotTrainingText,
  sha256,
  indexMotAssetArchiveHashes,
  auditMotArticleDirectory,
  isAllowedMotSourceUrl,
  MOT_V111_SITE_HOSTS
} from "../scripts/audit-mot-v1-11-public-corpus.mjs";

test("MOT SHA-256 is available for deterministic source IDs and archive integrity", () => {
  assert.equal(
    sha256("abc"),
    "ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad"
  );
  assert.throws(() => sha256(null), /SHA-256 requiere una cadena UTF-8/u);
});

test("MOT training archive hash index validates each pinned asset before record admission", () => {
  const hashes = indexMotAssetArchiveHashes([
    { asset: "ben_voabangla.tgz", archiveSha256: "a".repeat(64) },
    { asset: "fas_ir_voanews.tgz", archiveSha256: "b".repeat(64) }
  ]);
  assert.deepEqual(hashes, {
    "ben_voabangla.tgz": "a".repeat(64),
    "fas_ir_voanews.tgz": "b".repeat(64)
  });
  assert.throws(() => indexMotAssetArchiveHashes([
    { asset: "bad.tgz", archiveSha256: "not-a-hash" }
  ]), /SHA-256 de archivo válido/u);
  assert.throws(() => indexMotAssetArchiveHashes([
    { asset: "same.tgz", archiveSha256: "a".repeat(64) },
    { asset: "same.tgz", archiveSha256: "b".repeat(64) }
  ]), /asset MOT duplicado/u);
});

test("MOT directory audit excludes non-article records and fails closed on invalid article metadata", async () => {
  const root = await mkdtemp(join(tmpdir(), "data30-mot-article-audit-"));
  try {
    const articleDir = join(root, "article");
    await mkdir(articleDir, { recursive: true });
    const validText = "A substantial article paragraph containing enough source text for a training sample. ".repeat(3);
    const valid = {
      content_type: "article",
      site_language: "ben",
      url: "http://www.voabangla.com/a/example/123.html",
      paragraphs: [validText],
      time_published: "2025-05-01T12:00:00Z"
    };
    await writeFile(join(articleDir, "valid.json"), JSON.stringify(valid));
    await writeFile(join(articleDir, "video.json"), JSON.stringify({
      content_type: "video",
      site_language: "ben",
      url: "http://www.voabangla.com/a/video/123.html"
    }));
    const accepted = [];
    const counts = await auditMotArticleDirectory(articleDir, "ben", row => accepted.push(row));
    assert.equal(counts.articleFiles, 2);
    assert.equal(counts.nonArticleDocumentsExcluded, 1);
    assert.equal(counts.validArticleDocuments, 1);
    assert.equal(counts.invalidArticleDocuments, 0);
    assert.equal(counts.validSourceUrls, 1);
    assert.equal(counts.httpSourceUrls, 1);
    assert.equal(counts.httpsSourceUrls, 0);
    assert.equal(accepted.length, 1);

    await writeFile(join(articleDir, "invalid-article.json"), JSON.stringify({
      content_type: "article",
      site_language: "ben",
      url: "https://example.org/a/example/456.html",
      paragraphs: [validText]
    }));
    await assert.rejects(
      auditMotArticleDirectory(articleDir, "ben"),
      /se rechazaron artículos MOT por formato, idioma o procedencia/u
    );
  } finally {
    await rm(root, { recursive: true, force: true });
  }
});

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

test("MOT article provenance accepts original HTTP/HTTPS only on the exact official site for its language", () => {
  const validHttps = {
    content_type: "article",
    site_language: "cmn",
    url: "https://www.voachinese.com/a/example/123.html",
    time_published: "2025-05-01T12:00:00Z"
  };
  const validHttp = { ...validHttps, url: "http://www.voachinese.com/a/example/123.html" };
  assert.deepEqual(validateMotArticleMetadata(validHttps, "cmn"), {
    valid: true,
    sourceUrl: validHttps.url,
    sourceUrlProtocol: "https",
    sourceHost: "www.voachinese.com",
    publishedDatePresent: true
  });
  assert.equal(validateMotArticleMetadata(validHttp, "cmn").valid, true);
  assert.equal(validateMotArticleMetadata(validHttp, "cmn").sourceUrl, validHttp.url);
  assert.equal(validateMotArticleMetadata(validHttp, "kor").reason, "site-language-mismatch");
  assert.equal(validateMotArticleMetadata({ ...validHttps, content_type: "video" }, "cmn").reason, "not-an-article");
  assert.equal(validateMotArticleMetadata({ ...validHttps, url: "https://example.org/a/1" }, "cmn").reason, "invalid-source-url");
  assert.equal(validateMotArticleMetadata({ ...validHttps, url: "http://user:pass@www.voachinese.com/a/1" }, "cmn").reason, "invalid-source-url");
  assert.equal(validateMotArticleMetadata({ ...validHttps, url: "ftp://www.voachinese.com/a/1" }, "cmn").reason, "invalid-source-url");
  assert.equal(validateMotArticleMetadata({ ...validHttps, url: "" }, "cmn").reason, "missing-source-url");
  for (const [language, hostname] of Object.entries(MOT_V111_SITE_HOSTS)) {
    assert.equal(isAllowedMotSourceUrl("http://" + hostname + "/a/1", language), true, language);
    assert.equal(isAllowedMotSourceUrl("https://www." + hostname + "/a/1", language), true, language);
  }
  assert.equal(isAllowedMotSourceUrl("http://notvoabangla.com/a/1", "ben"), false);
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
