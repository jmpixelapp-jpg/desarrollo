import assert from "node:assert/strict";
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
  assert.equal(report.localeFiles.zh_Hant.hasLocalPayload, true);
  assert.equal(report.localeFiles.zh_Hant_HK.hasLocalPayload, true);
  assert.equal(report.localeFiles.no.hasLocalPayload, true);
  assert.equal(report.localeFiles.nb_NO.hasLocalPayload, false);
  assert.equal(report.localeFiles.nn_NO.hasLocalPayload, false);
});
