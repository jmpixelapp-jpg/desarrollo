import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { spawnSync } from "node:child_process";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const testDirectory = dirname(fileURLToPath(import.meta.url));
const area2Root = resolve(testDirectory, "..");
const guardPath = resolve(area2Root, "../1/scripts/external-corpus-policy-block.mjs");
const packageJson = JSON.parse(await readFile(new URL("../package.json", import.meta.url), "utf8"));
const guardedOperations = [
  "audit:owned-written-corpus:acquire",
  "acquire:human-test-sample",
  "acquire:human-test-github-sample",
  "audit:human-test-corpus",
  "prepare:human-test-workspace",
  "acquire:pleias-common-corpus",
  "audit:litbank-source",
  "verify:litbank-source",
  "audit:storysparkqa-sample",
  "verify:storysparkqa-sample",
  "verify:pleias-common-corpus",
  "inspect:pleias-layout",
  "inspect:pleias-shard-footer",
  "inspect:pleias-shard-metadata"
];

test("DATA-30 package entrypoints cannot acquire, inspect, or evaluate quarantined external corpora", () => {
  for (const name of guardedOperations) {
    const command = packageJson.scripts[name];
    assert.equal(typeof command, "string", name + " must remain defined");
    assert.ok(command.includes("external-corpus-policy-block.mjs"), name + " must use the shared hard stop");
    assert.ok(command.includes("--operation="), name + " must identify the blocked operation");
    assert.ok(!command.includes("scripts/acquire-") && !command.includes("scripts/prepare-") &&
      !command.includes("scripts/audit-") && !command.includes("scripts/verify-") &&
      !command.includes("scripts/inspect-"), name + " must not invoke an external-data implementation directly");
  }
});

test("the shared hard stop executes for every quarantined package entrypoint without network access", () => {
  for (const name of guardedOperations) {
    const result = spawnSync(process.execPath, [guardPath, "--operation=" + name], {
      cwd: area2Root,
      encoding: "utf8",
      timeout: 5_000
    });
    assert.equal(result.error, undefined, name + " must execute the local guard");
    assert.equal(result.status, 9, name + " must terminate with the policy exit code");
    assert.match(result.stderr, /EXTERNAL CORPUS OPERATION BLOCKED/u, name + " must explain the policy stop");
    assert.match(result.stderr, /reference consultation only/iu, name + " must identify the current policy");
  }
});

const guardedDirectScripts = [
  "audit-external-training-coverage.mjs",
  "audit-common-voice-locale-intake.mjs",
  "audit-human-test-corpus.mjs",
  "prepare-human-test-corpus-workspace.mjs",
  "acquire-human-pd-cc0-test-corpus.mjs",
  "acquire-human-pd-cc0-github-test-corpus.mjs",
  "acquire-litteraturbanken-jerusalem-i-private-corpus.mjs",
  "audit-storysparkqa-sample.mjs",
  "audit-litbank-source.mjs",
  "acquire-pleias-common-corpus.mjs",
  "inspect-pleias-common-corpus-layout.mjs",
  "inspect-pleias-pinned-parquet-shard.mjs"
];

test("direct CLI entrypoints for quarantined external corpora stop before reading files or making network requests", () => {
  for (const script of guardedDirectScripts) {
    const result = spawnSync(process.execPath, [resolve(area2Root, "scripts", script)], {
      cwd: area2Root,
      encoding: "utf8",
      timeout: 5_000
    });
    assert.equal(result.error, undefined, script + " must execute the local policy guard");
    assert.notEqual(result.status, 0, script + " must refuse direct execution");
    assert.match(result.stderr, /BLOCKED: .*reference-only external-resource policy/u, script + " must identify the owner policy");
    assert.doesNotMatch(result.stdout, /downloaded|acquired|audit completed/iu, script + " must not report work");
  }
});


test("Wikisource DATA-30 intake uses its source-specific authorization instead of the RUNTIME-30 reference-only hard stop", () => {
  const command = packageJson.scripts["prepare:wikisource-training-corpus"];
  assert.equal(command, "npm run build && node scripts/prepare-wikisource-training-corpus.mjs");
  const source = spawnSync(process.execPath, [resolve(area2Root, "scripts", "prepare-wikisource-training-corpus.mjs")], {
    cwd: area2Root, encoding: "utf8", timeout: 5_000
  });
  assert.equal(source.error, undefined);
  assert.notEqual(source.status, 0, "missing reviewed manifest must fail closed");
  assert.match(source.stderr, /--manifest y --dataset-version son obligatorios/u);
  assert.doesNotMatch(source.stderr, /EXTERNAL CORPUS OPERATION BLOCKED|reference-only external-resource policy/u);
});


test("DATA-30 enables only source-registered CC0 acquisition and training entrypoints", async () => {
  const scripts = packageJson.scripts;
  assert.equal(scripts["prepare:external-training-corpus"], "node scripts/prepare-external-training-corpus.mjs");
  assert.equal(scripts["train:external-language-profiles"], "node scripts/prepare-external-training-corpus.mjs --mode train");
  assert.equal(scripts["download:tatoeba-cc0-training"], "node scripts/prepare-external-training-corpus.mjs --mode download-tatoeba-cc0");
  assert.equal(scripts["prepare:common-voice-30"], "node scripts/prepare-external-training-corpus.mjs --mode prepare-common-voice-directory");
  const policy = await import("../scripts/prepare-external-training-corpus.mjs");
  const registry = JSON.parse(await readFile(new URL("../data/external-training-sources/registry.json", import.meta.url), "utf8"));
  assert.equal(policy.validateExternalTrainingSourceAuthorization(registry, "tatoeba-cc0").license, "CC0-1.0");
  assert.throws(() => policy.validateExternalTrainingSourceAuthorization(registry, "mozilla-common-voice"), /no tiene autorización DATA-30 vigente/u);
  assert.throws(() => policy.validateExternalTrainingSourceAuthorization(registry, "pleias-common-corpus"), /no tiene autorización DATA-30 vigente/u);
});
