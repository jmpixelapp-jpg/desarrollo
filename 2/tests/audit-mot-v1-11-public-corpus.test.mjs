import test from "node:test";
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { mkdtemp, mkdir, writeFile, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import {
  MOT_V111_ASSETS,
  mapMotAssetsWithConcurrency,
  validateMotReleaseMetadata,
  validateSafeMotTarMember,
  validateMotTarListing,
  parseMotTarVerboseListingLine,
  validateMotTarArchiveListing,
  validateMotArticleMetadata,
  auditMotArticleDirectory,
  isMotNonArticleRecord,
  validateMotDeclaredContentLength,
  summarizeMotParagraphs,
  extractMotTrainingText,
  sha256MotValue,
  buildMotAssetSha256Index,
  withMotAuditStage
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

test("MOT optimizer admission receives a complete verified asset-hash index", () => {
  const receipt = {
    assets: MOT_V111_ASSETS.map(item => ({
      asset: item.asset,
      siteLanguageCode: item.siteLanguageCode,
      baseLanguage: item.baseLanguage,
      languageTag: item.languageTag,
      compressedBytes: item.sizeBytes,
      archiveSha256: item.sha256,
      license: "CC-BY-4.0"
    }))
  };
  const index = buildMotAssetSha256Index(receipt);
  assert.equal(Object.keys(index).length, 9);
  for (const item of MOT_V111_ASSETS) assert.equal(index[item.asset], item.sha256);
  assert.throws(() => buildMotAssetSha256Index({ assets: receipt.assets.slice(1) }), /nueve assets/u);
  const wrongHash = structuredClone(receipt);
  wrongHash.assets[0].archiveSha256 = "0".repeat(64);
  assert.throws(() => buildMotAssetSha256Index(wrongHash), /pin de integridad/u);
  const wrongSize = structuredClone(receipt);
  wrongSize.assets[0].compressedBytes += 1;
  assert.throws(() => buildMotAssetSha256Index(wrongSize), /pin de integridad/u);
  const duplicate = structuredClone(receipt);
  duplicate.assets[1].asset = duplicate.assets[0].asset;
  assert.throws(() => buildMotAssetSha256Index(duplicate), /duplicado/u);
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
  const nonArticle = validateMotArticleMetadata({ ...valid, content_type: "video" }, "cmn");
  assert.equal(nonArticle.reason, "not-an-article");
  assert.equal(isMotNonArticleRecord(nonArticle), true);
  assert.equal(isMotNonArticleRecord(validateMotArticleMetadata(valid, "kor")), false);
  assert.equal(isMotNonArticleRecord(validateMotArticleMetadata({ ...valid, url: "" }, "cmn")), false);
  assert.equal(validateMotArticleMetadata({ ...valid, url: "http://www.voachinese.com/a/1" }, "cmn").reason, "invalid-source-url");
  assert.equal(validateMotArticleMetadata({ ...valid, url: "https://user:pass@www.voachinese.com/a/1" }, "cmn").reason, "invalid-source-url");
  assert.equal(validateMotArticleMetadata({ ...valid, url: "" }, "cmn").reason, "missing-source-url");
});


test("MOT directory audit excludes non-article JSON but counts and admits valid articles", async () => {
  const root = await mkdtemp(join(tmpdir(), "data30-mot-article-filter-"));
  const paragraphs = ["A sufficiently long public-domain article paragraph. ".repeat(4)];
  const valid = {
    content_type: "article",
    site_language: "tha",
    url: "https://www.voathai.com/a/example/123.html",
    time_published: "2025-05-01T12:00:00Z",
    paragraphs
  };
  try {
    await writeFile(join(root, "valid.json"), JSON.stringify(valid), "utf8");
    await writeFile(join(root, "video.json"), JSON.stringify({
      content_type: "video",
      site_language: "wrong",
      url: "not-a-training-url"
    }), "utf8");
    const admitted = [];
    const result = await auditMotArticleDirectory(root, "tha", item => admitted.push(item.url));
    assert.equal(result.articleFiles, 2);
    assert.equal(result.validArticleDocuments, 1);
    assert.equal(result.nonArticleJsonDocuments, 1);
    assert.equal(result.invalidArticleDocuments, 0);
    assert.equal(result.validHttpsSourceUrls, 1);
    assert.deepEqual(admitted, [valid.url]);
  } finally {
    await rm(root, { recursive: true, force: true });
  }
});

test("MOT directory audit quarantines invalid records and admits only exact-language HTTPS articles", async () => {
  const root = await mkdtemp(join(tmpdir(), "data30-mot-article-quarantine-"));
  const valid = {
    content_type: "article",
    site_language: "cmn",
    url: "https://www.voachinese.com/a/example/123.html",
    paragraphs: ["A sufficiently long article paragraph. ".repeat(5)]
  };
  try {
    await writeFile(join(root, "valid.json"), JSON.stringify(valid), "utf8");
    await writeFile(join(root, "wrong-language.json"), JSON.stringify({
      ...valid,
      site_language: "kor",
      url: "https://www.voakorea.com/a/example/123.html"
    }), "utf8");
    await writeFile(join(root, "malformed.json"), "{not-json", "utf8");
    await writeFile(join(root, "non-https.json"), JSON.stringify({
      ...valid,
      url: "http://www.voachinese.com/a/example/456.html"
    }), "utf8");
    const admitted = [];
    const result = await auditMotArticleDirectory(root, "cmn", item => admitted.push(item.url));
    assert.equal(result.articleFiles, 4);
    assert.equal(result.validArticleDocuments, 1);
    assert.equal(result.invalidArticleDocuments, 3);
    assert.equal(result.invalidJsonDocuments, 1);
    assert.equal(result.siteLanguageMismatches, 1);
    assert.equal(result.invalidSourceUrls, 1);
    assert.equal(result.validHttpsSourceUrls, 1);
    assert.deepEqual(admitted, [valid.url]);
  } finally {
    await rm(root, { recursive: true, force: true });
  }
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

test("MOT stage diagnostics emit safe progress events and attach only pinned failure context", async () => {
  const originalWrite = process.stderr.write;
  const emitted = [];
  process.stderr.write = chunk => { emitted.push(String(chunk)); return true; };
  try {
    await assert.rejects(withMotAuditStage("ben_voabangla.tgz", "tar-listing", async () => {
      const error = new Error("private article text must not be logged");
      error.code = "TAR_INVALID";
      throw error;
    }), error => {
      assert.equal(error.motAsset, "ben_voabangla.tgz");
      assert.equal(error.motStage, "tar-listing");
      assert.equal(error.code, "TAR_INVALID");
      return true;
    });
    assert.equal(await withMotAuditStage("ben_voabangla.tgz", "download", async () => 42), 42);
    const events = emitted.map(line => JSON.parse(line));
    assert.deepEqual(events.map(item => item.event), [
      "mot-stage-started", "mot-stage-failed", "mot-stage-started", "mot-stage-completed"
    ]);
    assert.ok(events.every(item => item.sourceId === "multilingual-open-text-mot"));
    assert.ok(events.every(item => !JSON.stringify(item).includes("private article text")));
  } finally {
    process.stderr.write = originalWrite;
  }
  await assert.rejects(withMotAuditStage("unknown.tgz", "download", async () => 42), /diagnóstico MOT inválido/u);
  await assert.rejects(withMotAuditStage("ben_voabangla.tgz", "not-a-stage", async () => 42), /diagnóstico MOT inválido/u);
});
  
test("MOT downloads preserve manifest order while respecting a bounded concurrency limit", async () => {
  const input = Array.from({ length: 9 }, (_, index) => ({ id: index }));
  let active = 0;
  let maximumActive = 0;
  const results = await mapMotAssetsWithConcurrency(input, 2, async item => {
    active += 1;
    maximumActive = Math.max(maximumActive, active);
    await new Promise(resolve => setTimeout(resolve, (8 - item.id) % 3));
    active -= 1;
    return "receipt-" + item.id;
  });
  assert.equal(maximumActive, 2);
  assert.equal(active, 0);
  assert.deepEqual(results, input.map(item => "receipt-" + item.id));
});

test("MOT bounded acquisition stops scheduling after a failure and waits for active downloads", async () => {
  const started = [];
  let active = 0;
  const marker = new Error("pinned download failed");
  await assert.rejects(mapMotAssetsWithConcurrency(
    [0, 1, 2, 3, 4],
    2,
    async item => {
      started.push(item);
      active += 1;
      try {
        if (item === 0) throw marker;
        await new Promise(resolve => setTimeout(resolve, 10));
        return item;
      } finally {
        active -= 1;
      }
    }
  ), error => error === marker);
  assert.deepEqual(started.sort((a,b)=>a-b), [0, 1]);
  assert.equal(active, 0);
});

test("MOT bounded acquisition rejects unsafe concurrency and invalid mappers", async () => {
  await assert.rejects(mapMotAssetsWithConcurrency([], 0, async x => x), RangeError);
  await assert.rejects(mapMotAssetsWithConcurrency([], 5, async x => x), RangeError);
  await assert.rejects(mapMotAssetsWithConcurrency([], 1, null), RangeError);
});
