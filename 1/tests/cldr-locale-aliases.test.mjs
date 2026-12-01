import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { readFile } from "node:fs/promises";
import { spawnSync } from "node:child_process";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import test from "node:test";

const areaRoot = resolve(dirname(fileURLToPath(import.meta.url)), "..");

test("four CLDR locale aliases resolve without counting identity-only files as regional data", () => {
  const scriptPath = resolve(areaRoot, "scripts/audit-cldr-locale-aliases.mjs");
  const run = spawnSync(process.execPath, [scriptPath], { cwd: areaRoot, encoding: "utf8", timeout: 120_000 });
  assert.equal(run.error, undefined, run.error?.message);
  assert.equal(run.status, 0, run.stderr || run.stdout);
  const report = JSON.parse(run.stdout);
  assert.deepEqual(report.likelyTargets, { zhCN: "zh_Hans_CN", zhTW: "zh_Hant_TW", zhHK: "zh_Hant_HK", noNO: "no_Latn_NO" });
  assert.deepEqual(report.directRegionalContent, { "zh-CN": false, "zh-TW": false, "zh-HK": true, "no-NO": false });
  assert.equal(report.localeFiles.zh_CN.exists, false);
  assert.equal(report.localeFiles.zh_TW.exists, false);
  assert.equal(report.localeFiles.zh_HK.exists, false);
  assert.equal(report.localeFiles.no_NO.exists, false);
  assert.equal(report.localeFiles.zh_Hans.hasLocalPayload, false);
  assert.equal(report.localeFiles.zh_Hans_CN.hasLocalPayload, false);
  assert.equal(report.localeFiles.zh_Hant_TW.hasLocalPayload, false);
  assert.equal(report.localeFiles.zh_Hant.hasLocalPayload, true);
  assert.equal(report.localeFiles.zh_Hant_HK.hasLocalPayload, true);
  assert.equal(report.localeFiles.no.hasLocalPayload, true);
  assert.equal(report.localeFiles.nb_NO.hasLocalPayload, false);
  assert.equal(report.localeFiles.nn_NO.hasLocalPayload, false);
});

test("identity-only CLDR XML files are preserved but never classified as regional content", async () => {
  const root = resolve(areaRoot, "data/reference/cldr/49");
  const manifest = JSON.parse(await readFile(resolve(root, "IDENTITY_ONLY_MANIFEST.json"), "utf8"));
  assert.equal(manifest.datasetId, "REF-CLDR49-IDENTITY-ONLY-05");
  assert.equal(manifest.role, "external-reference-only");
  assert.equal(manifest.runtimeUse, false);
  assert.equal(manifest.summary.countsAsRegionalContentBearingFiles, false);
  assert.equal(manifest.entries.length, 5);
  assert.equal(manifest.summary.totalBytes, manifest.entries.reduce((sum, item) => sum + item.bytes, 0));
  for (const item of manifest.entries) {
    const bytes = await readFile(resolve(root, item.path));
    assert.equal(bytes.byteLength, item.bytes, item.name + " byteLength");
    assert.equal(createHash("sha256").update(bytes).digest("hex"), item.sha256, item.name + " SHA-256");
    const xml = new TextDecoder("utf-8", { fatal: true }).decode(bytes);
    assert.ok(xml.includes("SPDX-License-Identifier: Unicode-3.0"), item.name + " SPDX");
    const remainder = xml.split("</identity>")[1];
    assert.ok(remainder !== undefined, item.name + " identity");
    assert.equal(remainder.replace(/<\\/ldml>\\s*$/, "").trim(), "", item.name + " no locale payload");
  }
});
