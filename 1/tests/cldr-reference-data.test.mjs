import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { readFile } from "node:fs/promises";
import { spawnSync } from "node:child_process";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import test from "node:test";

const areaRoot = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const dataRoot = resolve(areaRoot, "data/reference/cldr/49");
const manifest = JSON.parse(await readFile(resolve(dataRoot, "MANIFEST.json"), "utf8"));

function digest(bytes) {
  return createHash("sha256").update(bytes).digest("hex");
}

test("CLDR reference manifest is pinned, isolated and covers the 30 target base languages", () => {
  assert.equal(manifest.release, "49");
  assert.equal(manifest.source.commit, "96e54b273d2da4ec6fbad350ba19ff23fa24a588");
  assert.equal(manifest.role, "external-reference-only");
  assert.equal(manifest.runtimeUse, false);
  assert.equal(manifest.productDependency, false);
  assert.equal(manifest.localeFiles.length, 30);
  assert.equal(new Set(manifest.localeFiles.map((item) => item.code)).size, 30);
  assert.equal(manifest.acquisitionSummary.baseLocaleFiles, "30/30");
});

test("every locale XML matches its byte length, SHA-256, identity and license notice", async () => {
  for (const file of manifest.localeFiles) {
    const bytes = await readFile(resolve(dataRoot, file.path));
    assert.equal(bytes.byteLength, file.bytes, `${file.code}: byte length`);
    assert.equal(digest(bytes), file.sha256, `${file.code}: SHA-256`);
    const xml = new TextDecoder("utf-8", { fatal: true }).decode(bytes);
    assert.ok(xml.includes(`<language type="${file.code}"/>`), `${file.code}: locale identity`);
    assert.ok(xml.includes("SPDX-License-Identifier: Unicode-3.0"), `${file.code}: SPDX notice`);
  }
});

test("root fallback and complete Unicode license are present and verified", async () => {
  const root = manifest.sharedFiles.find((item) => item.path === "common/main/root.xml");
  assert.ok(root);
  const rootBytes = await readFile(resolve(dataRoot, root.path));
  assert.equal(rootBytes.byteLength, root.bytes);
  assert.equal(digest(rootBytes), root.sha256);
  const rootXml = new TextDecoder("utf-8", { fatal: true }).decode(rootBytes);
  assert.ok(rootXml.includes('<language type="root"/>'));
  assert.ok(rootXml.includes("SPDX-License-Identifier: Unicode-3.0"));

  const licenseBytes = await readFile(resolve(dataRoot, manifest.license.path));
  assert.equal(licenseBytes.byteLength, manifest.license.bytes);
  assert.equal(digest(licenseBytes), manifest.license.sha256);
  const licenseText = new TextDecoder("utf-8", { fatal: true }).decode(licenseBytes);
  assert.ok(licenseText.includes("UNICODE LICENSE V3"));
  assert.ok(licenseText.includes("SPDX-License-Identifier: Unicode-3.0"));
});

test("the local CLDR verifier imports only the project policy module and built-in Node modules", async () => {
  const script = await readFile(resolve(areaRoot, "scripts/acquire-cldr-reference-data.mjs"), "utf8");
  const imports = [...script.matchAll(/from\s+["']([^"']+)["']/g)].map((match) => match[1]);
  assert.deepEqual(
    imports.sort(),
    ["./external-corpus-policy.mjs", "node:crypto", "node:fs/promises", "node:path", "node:url"].sort()
  );
  assert.match(script, /assertExternalCorpusOperationDisabled\("acquire-cldr-reference-data\.mjs"\)/u);
  assert.doesNotMatch(script, /\bfetch\s*\(/u);
});

test("the local-only CLI verifier passes without network access", () => {
  const scriptPath = resolve(areaRoot, "scripts/acquire-cldr-reference-data.mjs");
  const result = spawnSync(process.execPath, [scriptPath, "--check"], {
    cwd: areaRoot,
    encoding: "utf8",
    timeout: 120_000
  });
  assert.equal(result.error, undefined, result.error?.message);
  assert.equal(result.status, 0, result.stderr || result.stdout);
  assert.match(result.stdout, /30\/30 locales/);
  assert.match(result.stdout, /verificación offline local, sin descarga ni escritura/);
});
