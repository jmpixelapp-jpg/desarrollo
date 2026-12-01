import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { spawnSync } from "node:child_process";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { validateLanguageDataPackageManifest } from "../dist/language-data-package.js";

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
    assert.equal(manifest.resources.length, 0);
  }
});

test("las 30 plantillas pasan el esquema, pero ninguna se promueve a paquete adquirido", async () => {
  for (const entry of registry.packages) {
    const manifest = JSON.parse(await readFile(resolve(dataRoot, entry.manifestPath), "utf8"));
    const result = validateLanguageDataPackageManifest(manifest);
    assert.equal(result.status, "valid", entry.baseLanguage);
    assert.equal(result.completeness.status, "pending", entry.baseLanguage);
    assert.equal(result.completeness.resourceCount, 0, entry.baseLanguage);
    assert.equal(result.completeness.structurallyComplete, false, entry.baseLanguage);
  }
});

test("el auditor no confunde las plantillas vacías con datos adquiridos y bloquea G-DATA-30", () => {
  const script = resolve(areaRoot, "scripts/audit-own-language-packages.mjs");
  const result = spawnSync(process.execPath, [script], {
    cwd: areaRoot,
    encoding: "utf8",
    timeout: 120_000
  });
  assert.equal(result.error, undefined, result.error?.message);
  assert.equal(result.status, 0, result.stderr || result.stdout);
  const report = JSON.parse(result.stdout);
  assert.equal(report.packageCount, 30);
  assert.equal(report.readyOffline, 0);
  assert.equal(report.pending, 30);
  assert.equal(report.blocked, 0);
  assert.equal(report.gateGData30, "BLOCKED");
});
