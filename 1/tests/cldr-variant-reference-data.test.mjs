import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { spawnSync } from "node:child_process";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import test from "node:test";

const areaRoot = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const datasetRoot = resolve(areaRoot, "data/reference/cldr/49");
const manifest = JSON.parse(await readFile(resolve(datasetRoot, "VARIANT_MANIFEST.json"), "utf8"));

test("regional CLDR manifest is pinned and explicitly reference-only", () => {
  assert.equal(manifest.datasetId, "REF-CLDR49-REGIONAL-LOCALES-29");
  assert.equal(manifest.release, "49");
  assert.equal(manifest.source.commit, "96e54b273d2da4ec6fbad350ba19ff23fa24a588");
  assert.equal(manifest.role, "external-reference-only");
  assert.equal(manifest.runtimeUse, false);
  assert.equal(manifest.productDependency, false);
  assert.equal(manifest.license.identifier, "Unicode-3.0");
  assert.equal(manifest.variantFiles.length, 29);
  assert.equal(new Set(manifest.variantFiles.map((item) => item.tag)).size, 29);
  assert.equal(new Set(manifest.variantFiles.map((item) => item.path)).size, 29);
  assert.equal(manifest.summary.acquiredVariantFiles, 29);
  assert.equal(manifest.summary.baseLanguageGroupsCovered, 18);
  assert.equal(
    manifest.summary.totalBytes,
    manifest.variantFiles.reduce((sum, item) => sum + item.bytes, 0)
  );
});

test("every regional CLDR source descriptor is safe, licensed and hash-addressed", () => {
  for (const item of manifest.variantFiles) {
    assert.match(item.tag, /^[a-z]{2,3}(?:-[A-Za-z0-9]{2,8})*$/);
    assert.match(item.path, /^common\/main\/[A-Za-z0-9_]+\.xml$/);
    assert.ok(Number.isSafeInteger(item.bytes) && item.bytes > 0);
    assert.match(item.sha256, /^[a-f0-9]{64}$/);
    assert.equal(item.license, "Unicode-3.0");
  }
  assert.equal(manifest.exclusions.identityOnlyFiles, 34);
  assert.equal(manifest.exclusions.missingDirectFiles, 4);
});

test("all 29 acquired locale files pass byte length, SHA-256, SPDX and XML identity checks", () => {
  const scriptPath = resolve(areaRoot, "scripts/verify-cldr-variant-reference-data.mjs");
  const result = spawnSync(process.execPath, [scriptPath], {
    cwd: areaRoot,
    encoding: "utf8",
    timeout: 120_000
  });
  assert.equal(result.error, undefined, result.error?.message);
  assert.equal(result.status, 0, result.stderr || result.stdout);
  assert.match(result.stdout, /29\/29 locales verificados/);
  assert.match(result.stdout, /referencia externa, no runtime/);
});
