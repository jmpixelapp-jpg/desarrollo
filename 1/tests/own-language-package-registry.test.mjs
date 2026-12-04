import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { spawnSync } from "node:child_process";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import {
  LANGUAGE_DATA_PACKAGE_REQUIRED_FAMILIES,
  validateLanguageDataPackageManifest
} from "../dist/language-data-package.js";

const areaRoot = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const dataRoot = resolve(areaRoot, "data/own-language-packs");
const registry = JSON.parse(await readFile(resolve(dataRoot, "registry.json"), "utf8"));

test("el registro contiene los 30 idiomas, sin duplicados, y cada ruta de paquete existe", async () => {
  assert.equal(registry.requiredLanguageCount, 30);
  assert.equal(registry.packages.length, 30);
  const codes = registry.packages.map((item) => item.baseLanguage);
  assert.equal(new Set(codes).size, 30);
  for (const entry of registry.packages) {
    const path = resolve(dataRoot, entry.manifestPath);
    const manifest = JSON.parse(await readFile(path, "utf8"));
    assert.equal(manifest.baseLanguage, entry.baseLanguage);
    assert.ok(Array.isArray(manifest.targetVariantTags));
    assert.ok(manifest.targetVariantTags.includes(entry.baseLanguage));
    assert.equal(new Set(manifest.targetVariantTags).size, manifest.targetVariantTags.length);
    assert.ok(Array.isArray(manifest.resources));
  }
});

test("los 30 paquetes conservan el esquema y calculan brechas sobre todas sus variantes y familias", async () => {
  for (const entry of registry.packages) {
    const manifest = JSON.parse(await readFile(resolve(dataRoot, entry.manifestPath), "utf8"));
    const result = validateLanguageDataPackageManifest(manifest);
    assert.equal(result.status, "valid", entry.baseLanguage);
    assert.equal(result.completeness.targetVariantCount, manifest.targetVariantTags.length, entry.baseLanguage);
    assert.equal(
      result.completeness.requiredFamilyVariantCount,
      manifest.targetVariantTags.length * LANGUAGE_DATA_PACKAGE_REQUIRED_FAMILIES.length,
      entry.baseLanguage
    );
    assert.equal(
      result.completeness.coveredFamilyVariantCount + result.completeness.missingFamilyVariantPairs.length,
      result.completeness.requiredFamilyVariantCount,
      entry.baseLanguage
    );
    assert.equal(
      result.completeness.resourceCount,
      manifest.resources.length,
      entry.baseLanguage
    );
    assert.equal(
      result.completeness.structurallyComplete,
      result.completeness.missingFamilyVariantPairs.length === 0 &&
        result.completeness.pendingReviewResourceIds.length === 0 &&
        result.completeness.rejectedReviewResourceIds.length === 0 &&
        manifest.resources.length > 0,
      entry.baseLanguage
    );
  }
});

test("el informe de auditoría detalla los 97 tags y cada par familia × variante sin inventar cobertura", async () => {
  const script = resolve(areaRoot, "scripts/audit-own-language-packages.mjs");
  const result = spawnSync(process.execPath, [script], {
    cwd: areaRoot,
    encoding: "utf8",
    timeout: 120_000,
    maxBuffer: 8 * 1024 * 1024
  });
  assert.equal(result.error, undefined, result.error?.message);
  assert.equal(result.status, 0, result.stderr || result.stdout);
  const report = JSON.parse(result.stdout);

  assert.equal(report.schemaVersion, "1.1.0");
  assert.equal(report.packageCount, 30);
  assert.equal(report.scopedPackageCount, 30);
  assert.equal(report.unscopedPackageCount, 0);
  assert.equal(report.manifestCoverageScopeComplete, true);
  assert.equal(report.targetVariantCount, 97);
  assert.equal(report.requiredFamilyCountPerVariant, LANGUAGE_DATA_PACKAGE_REQUIRED_FAMILIES.length);
  assert.equal(report.requiredFamilyVariantPairCount, 97 * LANGUAGE_DATA_PACKAGE_REQUIRED_FAMILIES.length);
  assert.equal(
    report.declaredFamilyVariantPairCount + report.missingFamilyVariantPairCount,
    report.requiredFamilyVariantPairCount
  );
  assert.equal(
    report.integrityVerifiedFamilyVariantPairCount + report.unverifiedFamilyVariantPairCount,
    report.requiredFamilyVariantPairCount
  );
  assert.equal(
    report.reviewApprovedFamilyVariantPairCount + report.unapprovedFamilyVariantPairCount,
    report.requiredFamilyVariantPairCount
  );
  assert.equal(report.missingFamilyVariantPairs.length, report.missingFamilyVariantPairCount);
  assert.equal(report.unverifiedFamilyVariantPairs.length, report.unverifiedFamilyVariantPairCount);
  assert.equal(report.unapprovedFamilyVariantPairs.length, report.unapprovedFamilyVariantPairCount);
  assert.equal(report.packages.length, 30);
  assert.equal(
    report.readyOffline + report.partial + report.pending + report.blocked,
    30
  );
  assert.equal(report.gateGData30, report.readyOffline === 30 ? "READY" : "BLOCKED");

  const manifests = new Map();
  for (const entry of registry.packages) {
    const manifest = JSON.parse(await readFile(resolve(dataRoot, entry.manifestPath), "utf8"));
    manifests.set(entry.baseLanguage, manifest);
  }
  const norwegian = report.packages.find((item) => item.baseLanguage === "no");
  assert.ok(norwegian);
  assert.deepEqual(norwegian.targetVariantTags, ["no", "no-NO", "nb", "nb-NO", "nn", "nn-NO"]);
  assert.equal(norwegian.variantCoverage.length, 6);
  assert.deepEqual(
    norwegian.variantCoverage.map((item) => item.variantTag),
    ["no", "no-NO", "nb", "nb-NO", "nn", "nn-NO"]
  );

  for (const packageReport of report.packages) {
    const manifest = manifests.get(packageReport.baseLanguage);
    assert.ok(manifest, packageReport.baseLanguage);
    assert.deepEqual(packageReport.targetVariantTags, manifest.targetVariantTags);
    assert.equal(packageReport.variantCoverage.length, manifest.targetVariantTags.length);
    for (const variant of packageReport.variantCoverage) {
      assert.equal(variant.requiredFamilyCount, LANGUAGE_DATA_PACKAGE_REQUIRED_FAMILIES.length);
      assert.equal(
        variant.declaredFamilyCount + variant.missingFamilyCount,
        variant.requiredFamilyCount,
        packageReport.baseLanguage + "/" + variant.variantTag
      );
      assert.equal(
        variant.integrityVerifiedFamilyCount + variant.unverifiedFamilyCount,
        variant.requiredFamilyCount,
        packageReport.baseLanguage + "/" + variant.variantTag
      );
      assert.equal(
        variant.reviewApprovedFamilyCount + variant.unapprovedFamilyCount,
        variant.requiredFamilyCount,
        packageReport.baseLanguage + "/" + variant.variantTag
      );
      assert.deepEqual(
        [...variant.declaredFamilies, ...variant.missingFamilies].sort(),
        [...LANGUAGE_DATA_PACKAGE_REQUIRED_FAMILIES].sort()
      );
      assert.deepEqual(
        [...variant.integrityVerifiedFamilies, ...variant.unverifiedFamilies].sort(),
        [...LANGUAGE_DATA_PACKAGE_REQUIRED_FAMILIES].sort()
      );
      assert.deepEqual(
        [...variant.reviewApprovedFamilies, ...variant.unapprovedFamilies].sort(),
        [...LANGUAGE_DATA_PACKAGE_REQUIRED_FAMILIES].sort()
      );
    }
  }

  for (const pair of report.missingFamilyVariantPairs) {
    const manifest = manifests.get(pair.baseLanguage);
    assert.ok(manifest, pair.pair);
    assert.ok(manifest.targetVariantTags.includes(pair.variantTag), pair.pair);
    assert.ok(LANGUAGE_DATA_PACKAGE_REQUIRED_FAMILIES.includes(pair.family), pair.pair);
    assert.equal(pair.pair, pair.family + "@" + pair.variantTag);
  }
});
