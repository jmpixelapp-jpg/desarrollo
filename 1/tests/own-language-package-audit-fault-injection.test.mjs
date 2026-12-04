import test from "node:test";
import assert from "node:assert/strict";
import { cp, mkdir, mkdtemp, readFile, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { dirname, join, resolve } from "node:path";
import { spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";

const areaRoot = resolve(dirname(fileURLToPath(import.meta.url)), "..");

test("OWN-DATA audit preserves all manifest scope when an asset is missing", async () => {
  const temporaryRoot = await mkdtemp(join(tmpdir(), "motor-literario-own-data-audit-"));
  const copiedAreaRoot = join(temporaryRoot, "area1");
  try {
    await mkdir(join(copiedAreaRoot, "scripts"), { recursive: true });
    await mkdir(join(copiedAreaRoot, "data"), { recursive: true });
    await Promise.all([
      cp(resolve(areaRoot, "dist"), join(copiedAreaRoot, "dist"), { recursive: true }),
      cp(resolve(areaRoot, "data/own-language-packs"), join(copiedAreaRoot, "data/own-language-packs"), { recursive: true }),
      cp(resolve(areaRoot, "scripts/audit-own-language-packages.mjs"),
        join(copiedAreaRoot, "scripts/audit-own-language-packages.mjs"))
    ]);

    const registryPath = join(copiedAreaRoot, "data/own-language-packs/registry.json");
    const registry = JSON.parse(await readFile(registryPath, "utf8"));
    const english = registry.packages.find(item => item.baseLanguage === "en");
    assert.ok(english, "English package exists in the copied registry");
    const manifestPath = join(copiedAreaRoot, "data/own-language-packs", english.manifestPath);
    const manifest = JSON.parse(await readFile(manifestPath, "utf8"));
    const lexicon = manifest.resources.find(item => item.family === "lexicon");
    assert.ok(lexicon, "English package has a lexicon asset");
    const assetPath = resolve(dirname(manifestPath), lexicon.relativePath);

    await rm(assetPath);

    const result = spawnSync(process.execPath, [
      join(copiedAreaRoot, "scripts/audit-own-language-packages.mjs")
    ], {
      cwd: copiedAreaRoot,
      encoding: "utf8",
      timeout: 120_000,
      maxBuffer: 8 * 1024 * 1024
    });

    assert.equal(result.error, undefined, result.error?.message);
    assert.equal(result.status, 1, "a missing package asset must fail the audit");
    const report = JSON.parse(result.stdout);

    assert.equal(report.packageCount, 30);
    assert.equal(report.scopedPackageCount, 30,
      "a valid manifest keeps its variant scope even when one asset is missing");
    assert.equal(report.unscopedPackageCount, 0);
    assert.equal(report.manifestCoverageScopeComplete, true);
    assert.equal(report.targetVariantCount, 97);
    assert.equal(report.requiredFamilyVariantPairCount, 97 * 14);
    assert.equal(report.declaredFamilyVariantPairCount + report.missingFamilyVariantPairCount,
      report.requiredFamilyVariantPairCount);

    const blocked = report.packages.find(item => item.baseLanguage === "en");
    assert.ok(blocked);
    assert.equal(blocked.status, "BLOCKED");
    assert.equal(blocked.integrityStatus, "blocked");
    assert.equal(blocked.targetVariantCount, manifest.targetVariantTags.length);
    assert.equal(blocked.unverifiedFamilyVariantPairCount, blocked.requiredFamilyVariantPairCount);
  } finally {
    await rm(temporaryRoot, { recursive: true, force: true });
  }
});
