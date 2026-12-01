import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { spawnSync } from "node:child_process";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import test from "node:test";

const areaRoot = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const datasetRoot = resolve(areaRoot, "data/reference/ucd/18.0.0");
const manifest = JSON.parse(await readFile(resolve(datasetRoot, "MANIFEST.json"), "utf8"));

test("UCD 18.0.0 manifest is pinned and reference-only", () => {
  assert.equal(manifest.datasetId, "REF-UCD-18.0.0-28");
  assert.equal(manifest.release, "18.0.0");
  assert.equal(manifest.releaseDate, "2026-09-16");
  assert.equal(manifest.source.commit, "013a5971c6dd7b2129a4048a58a0db38d289f2dd");
  assert.equal(manifest.role, "external-reference-only");
  assert.equal(manifest.runtimeUse, false);
  assert.equal(manifest.productDependency, false);
  assert.equal(manifest.license.identifier, "Unicode License V3");
  assert.equal(manifest.license.path, "LICENSE");
  assert.equal(manifest.files.length, 29);
  assert.equal(new Set(manifest.files.map((item) => item.path)).size, 29);
  assert.equal(new Set(manifest.files.map((item) => item.name)).size, 29);
  assert.equal(manifest.summary.fileCount, 29);
  assert.equal(manifest.summary.totalBytes, 13_392_795);
  assert.equal(manifest.summary.totalBytes, manifest.files.reduce((sum, item) => sum + item.bytes, 0));
});

test("UCD descriptors contain safe paths, source Git blob IDs, SHA-256 and families", () => {
  for (const item of manifest.files) {
    assert.equal(item.path, item.name);
    assert.equal(item.sourcePath, manifest.source.pathPrefix + item.path);
    assert.match(item.sourceBlobSha, /^[a-f0-9]{40}$/);
    assert.match(item.sha256, /^[a-f0-9]{64}$/);
    assert.ok(Number.isSafeInteger(item.bytes) && item.bytes > 0);
    assert.equal(item.license, "Unicode License V3");
    assert.ok(typeof item.family === "string" && item.family.length > 0);
  }
  assert.ok(manifest.files.some((item) => item.name === "UnicodeData.txt"));
  assert.ok(manifest.files.some((item) => item.name === "NormalizationTest.txt"));
  assert.ok(manifest.files.some((item) => item.name === "auxiliary/GraphemeBreakTest.txt"));
  assert.ok(manifest.files.some((item) => item.name === "auxiliary/LineBreakTest.txt"));
  assert.ok(manifest.files.some((item) => item.name === "auxiliary/WordBreakTest.txt"));
  assert.ok(manifest.files.some((item) => item.name === "auxiliary/SentenceBreakTest.txt"));
});

test("all UCD files pass local byte length, SHA-256, Git blob and official license checks", () => {
  const scriptPath = resolve(areaRoot, "scripts/verify-ucd-reference-data.mjs");
  const result = spawnSync(process.execPath, [scriptPath], {
    cwd: areaRoot,
    encoding: "utf8",
    timeout: 120_000,
    maxBuffer: 8 * 1024 * 1024
  });
  assert.equal(result.error, undefined, result.error?.message);
  assert.equal(result.status, 0, result.stderr || result.stdout);
  assert.match(result.stdout, /29\/29 archivos verificados/);
  assert.match(result.stdout, /13392795 bytes/);
  assert.match(result.stdout, /referencia externa, no runtime/);
});
