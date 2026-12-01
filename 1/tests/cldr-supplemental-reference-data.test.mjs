import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { spawnSync } from "node:child_process";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import test from "node:test";

const areaRoot = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const datasetRoot = resolve(areaRoot, "data/reference/cldr/49");
const manifest = JSON.parse(await readFile(resolve(datasetRoot, "SUPPLEMENTAL_MANIFEST.json"), "utf8"));

test("CLDR supplemental manifest is pinned and reference-only", () => {
  assert.equal(manifest.datasetId, "REF-CLDR49-SUPPLEMENTAL-20");
  assert.equal(manifest.release, "49");
  assert.equal(manifest.source.commit, "96e54b273d2da4ec6fbad350ba19ff23fa24a588");
  assert.equal(manifest.role, "external-reference-only");
  assert.equal(manifest.runtimeUse, false);
  assert.equal(manifest.productDependency, false);
  assert.equal(manifest.license.identifier, "Unicode-3.0");
  assert.equal(manifest.license.noticePath, "LICENSE");
  assert.equal(manifest.files.length, 20);
  assert.equal(new Set(manifest.files.map((item) => item.name)).size, 20);
  assert.equal(new Set(manifest.files.map((item) => item.path)).size, 20);
  assert.equal(manifest.summary.fileCount, 20);
  assert.equal(manifest.summary.totalBytes, manifest.files.reduce((sum, item) => sum + item.bytes, 0));
});

test("supplemental resources have safe paths, sizes and SHA-256 descriptors", () => {
  for (const item of manifest.files) {
    assert.match(item.name, /^[A-Za-z]+\.xml$/);
    assert.equal(item.path, "common/supplemental/" + item.name);
    assert.ok(Number.isSafeInteger(item.bytes) && item.bytes > 0);
    assert.match(item.sha256, /^[a-f0-9]{64}$/);
    assert.equal(typeof item.spdxInFile, "boolean");
  }
});

test("all supplemental XML files pass local hash, byte, root and license verification", () => {
  const scriptPath = resolve(areaRoot, "scripts/verify-cldr-supplemental-reference-data.mjs");
  const result = spawnSync(process.execPath, [scriptPath], {
    cwd: areaRoot,
    encoding: "utf8",
    timeout: 120_000
  });
  assert.equal(result.error, undefined, result.error?.message);
  assert.equal(result.status, 0, result.stderr || result.stdout);
  assert.match(result.stdout, /20\/20 archivos verificados/);
  assert.match(result.stdout, /Unicode-3\.0 confirmado/);
});
