import test from "node:test";
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { mkdtemp, mkdir, writeFile, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import {
  MOT_V111_ASSETS,
  validateMotReleaseMetadata,
  validateSafeMotTarMember,
  validateMotTarListing,
  parseMotTarVerboseListingLine,
  validateMotTarArchiveListing,
  validateMotArticleMetadata,
  validateMotDeclaredContentLength,
  summarizeMotParagraphs,
  extractMotTrainingText,
  sha256MotValue,
  buildMotAssetSha256Index,
  classifyMotAssetFailure,
  selectMotTrainingReadyAssets
} from "../scripts/audit-mot-v1-11-public-corpus.mjs";

test("MOT SHA-256 helper produces deterministic UTF-8 digests for article selection and integrity", () => {
  assert.equal(
    sha256MotValue("abc"),
    "ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad"
  );
  assert.match(sha256MotValue("https://example.org/article"), /^[a-f0-9]{64}$/u);
  assert.equal(sha256MotValue("https://example.org/article"),
    sha256MotValue("https://example.org/article"));
  assert.throws(() => sha256MotValue(null), /cadena UTF-8/u);
});

test("MOT optimizer admission requires all nine global archive pins and allows a verified training subset", () => {
  const verifiedArchiveAssets = MOT_V111_ASSETS.map(item => ({
    asset: item.asset,
    siteLanguageCode: item.siteLanguageCode,
    baseLanguage: item.baseLanguage,
    languageTag: item.languageTag,
    compressedBytes: item.sizeBytes,
    archiveSha256: item.sha256,
    license: "CC-BY-4.0"
  }));
  const receipt = {
    verifiedArchiveAssets,
    assets: verifiedArchiveAssets.map(item => ({...item}))
  };
  const index = buildMotAssetSha256Index(receipt);
  assert.equal(Object.keys(index).length, 9);
  for (const item of MOT_V111_ASSETS) assert.equal(index[item.asset], item.sha256);

  const partialIndex = buildMotAssetSha256Index({
    verifiedArchiveAssets: receipt.verifiedArchiveAssets,
    assets: receipt.assets.slice(1)
  });
  assert.equal(Object.keys(partialIndex).length, MOT_V111_ASSETS.length - 1);
  assert.ok(Object.values(partialIndex).every(hash => /^[a-f0-9]{64}$/u.test(hash)));

  const wrongGlobalHash = structuredClone(receipt);
  wrongGlobalHash.verifiedArchiveAssets[0].archiveSha256 = "0".repeat(64);
  assert.throws(() => buildMotAssetSha256Index(wrongGlobalHash), /nueve pins globales/u);
  const wrongAdmittedHash = structuredClone(receipt);
  wrongAdmittedHash.assets[0].archiveSha256 = "0".repeat(64);
  assert.throws(() => buildMotAssetSha256Index(wrongAdmittedHash), /preflight global/u);
  const wrongLocale = structuredClone(receipt);
  wrongLocale.assets[0].languageTag = "xx";
  assert.throws(() => buildMotAssetSha256Index(wrongLocale), /preflight global/u);
  const wrongLicense = structuredClone(receipt);
  wrongLicense.assets[0].license = "CC0-1.0";
  assert.throws(() => buildMotAssetSha256Index(wrongLicense), /preflight global/u);
  const wrongSize = structuredClone(receipt);
  wrongSize.verifiedArchiveAssets[0].compressedBytes += 1;
  assert.throws(() => buildMotAssetSha256Index(wrongSize), /nueve pins globales/u);
  const duplicate = structuredClone(receipt);
  duplicate.verifiedArchiveAssets[1].asset = duplicate.verifiedArchiveAssets[0].asset;
  assert.throws(() => buildMotAssetSha256Index(duplicate), /duplicado/u);
  assert.throws(() => buildMotAssetSha256Index({
    verifiedArchiveAssets: verifiedArchiveAssets.slice(1),
    assets: receipt.assets
  }), /nueve hashes globales/u);
});

test("MOT accepts only a post-preflight subset whose asset hashes match the nine global receipts", () => {
  const verifiedArchiveAssets = MOT_V111_ASSETS.map(item => ({
    asset: item.asset,
    siteLanguageCode: item.siteLanguageCode,
    baseLanguage: item.baseLanguage,
    languageTag: item.languageTag,
    compressedBytes: item.sizeBytes,
    archiveSha256: item.sha256,
    license: "CC-BY-4.0"
  }));
  const receipt = {
    verifiedArchiveAssets,
    assets: verifiedArchiveAssets.filter(item =>
      ["cmn_voachinese.tgz","tha_voathai.tgz"].includes(item.asset)).map(item => ({...item}))
  };
  const hashes = buildMotAssetSha256Index(receipt);
  assert.deepEqual(Object.keys(hashes).sort(), ["cmn_voachinese.tgz","tha_voathai.tgz"]);

  const tamperedTrainingSubset = structuredClone(receipt);
  tamperedTrainingSubset.assets[0].archiveSha256 = "0".repeat(64);
  assert.throws(() => buildMotAssetSha256Index(tamperedTrainingSubset),
    /nueve archivos cuyo SHA-256/u);
  assert.throws(() => buildMotAssetSha256Index({verifiedArchiveAssets:[],assets:[]}),
    /nueve hashes globales/u);
  assert.throws(() => buildMotAssetSha256Index({
    verifiedArchiveAssets:verifiedArchiveAssets.slice(1), assets:receipt.assets
  }), /nueve hashes globales/u);
});

test("MOT training keeps languages above the quality floor and excludes only underfilled assets", () => {
  const assets = MOT_V111_ASSETS.filter(item => ["ben_voabangla.tgz","cmn_voachinese.tgz","tha_voathai.tgz"].includes(item.asset))
    .map(item => ({
      asset:item.asset,baseLanguage:item.baseLanguage,languageTag:item.languageTag
    }));
  const result = selectMotTrainingReadyAssets(assets,{bn:64,zh:31,th:32},32);
  assert.deepEqual(result.readyAssets.map(item=>item.baseLanguage),["bn","th"]);
  assert.deepEqual(result.insufficientAssets.map(item=>({
    baseLanguage:item.baseLanguage,
    stage:item.stage,
    failureClass:item.failureClass,
    preparedDocuments:item.preparedDocuments,
    requiredDocuments:item.requiredDocuments
  })),[{
    baseLanguage:"zh",stage:"training-sample",
    failureClass:"insufficient-training-documents",
    preparedDocuments:31,requiredDocuments:32
  }]);
  assert.throws(()=>selectMotTrainingReadyAssets(assets,{bn:-1},32),/recuento preparado/u);
});

test("MOT asset failures are recorded by sanitized stage class without leaking source paths or text", () => {
  const stages = {
    download: "source-download-failed",
    "private-staging": "private-staging-failed",
    "archive-listing": "archive-structure-validation-failed",
    extraction: "archive-extraction-failed",
    "article-discovery": "article-layout-not-found",
    "article-validation": "article-content-validation-failed"
  };
  for (const [code, expected] of Object.entries(stages)) {
    const result = classifyMotAssetFailure({code, message:"/private/source/text must not be exposed"});
    assert.equal(result, expected);
    assert.equal(result.includes("/private"), false);
  }
  assert.equal(classifyMotAssetFailure({code:"unknown"}), "unclassified-asset-failure");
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

test("MOT verbose tar lines expose and validate the exact member path, type and size", () => {
  assert.deepEqual(parseMotTarVerboseListingLine(
    "-rw-r--r-- owner/group 120 2025-05-08 10:00 site/article/a file.json"
  ), { name: "site/article/a file.json", size: 120, type: "file" });
  assert.deepEqual(parseMotTarVerboseListingLine(
    "drwxr-xr-x owner/group 0 2025-05-08 10:00 site/article/"
  ), { name: "site/article/", size: 0, type: "directory" });
  assert.throws(() => parseMotTarVerboseListingLine(
    "lrwxrwxrwx owner/group 0 2025-05-08 10:00 site/link -> /etc/passwd"
  ), /tipo de miembro no permitido/u);
  assert.throws(() => parseMotTarVerboseListingLine(
    "-rw-r--r-- owner/group 10 2025-05-08 10:00 ../escape"
  ), /ruta absoluta o traversal/u);
  assert.throws(() => parseMotTarVerboseListingLine(
    "-rw-r--r-- owner/group 10 2025-05-08 site/a.json"
  ), /no se pudo verificar/u);
});

test("MOT streams a real gzip tar listing and accepts only its safe root directory entry", async () => {
  const root = await mkdtemp(join(tmpdir(), "data30-mot-streaming-tar-"));
  const input = join(root, "source");
  const articleDir = join(input, "site", "article");
  const archive = join(root, "fixture.tgz");
  try {
    await mkdir(articleDir, { recursive: true });
    await writeFile(join(articleDir, "first article.json"), "first", "utf8");
    await writeFile(join(articleDir, "second.json"), "second", "utf8");
    const created = spawnSync("tar", ["-czf", archive, "-C", input, "."], { encoding: "utf8" });
    assert.equal(created.status, 0, created.stderr);
    const summary = await validateMotTarArchiveListing(archive);
    assert.deepEqual(summary, {
      archiveEntries: 5,
      regularFiles: 2,
      directories: 3,
      uncompressedBytes: 11
    });
  } finally {
    await rm(root, { recursive: true, force: true });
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
  assert.throws(() => validateMotTarListing(
    ["site/a.json"], ["-rw-r--r-- owner/group 10 2025-05-08 10:00 site/b.json"]
  ), /no coinciden en la ruta/u);
});

test("MOT accepts absent Content-Length but reconciles a declared size with the pinned asset", () => {
  const expected = 106095407;
  assert.equal(validateMotDeclaredContentLength(null, expected), null);
  assert.equal(validateMotDeclaredContentLength(undefined, expected), null);
  assert.equal(validateMotDeclaredContentLength("", expected), null);
  assert.equal(validateMotDeclaredContentLength(String(expected), expected), expected);
  assert.throws(() => validateMotDeclaredContentLength(String(expected - 1), expected), /Content-Length/u);
  assert.throws(() => validateMotDeclaredContentLength("chunked", expected), /Content-Length/u);
  assert.throws(() => validateMotDeclaredContentLength("0", expected), /Content-Length/u);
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
