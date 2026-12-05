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
  "prepare:wikisource-training-corpus",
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

test("unreviewed legacy source adapters remain held until source-specific review is complete", () => {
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

test("the source-specific review hold executes without network access", () => {
  for (const name of guardedOperations) {
    const result = spawnSync(process.execPath, [guardPath, "--operation=" + name], {
      cwd: area2Root,
      encoding: "utf8",
      timeout: 5_000
    });
    assert.equal(result.error, undefined, name + " must execute the local guard");
    assert.equal(result.status, 9, name + " must terminate with the policy exit code");
    assert.match(result.stderr, /SOURCE PIPELINE HELD/u, name + " must explain the policy stop");
    assert.match(result.stderr, /not a blanket prohibition/u, name + " must identify the current policy");
  }
});

const guardedDirectScripts = [
  "prepare-external-training-corpus.mjs",
  "audit-external-training-coverage.mjs",
  "audit-common-voice-locale-intake.mjs",
  "acquire-litteraturbanken-jerusalem-i-private-corpus.mjs",
  "prepare-wikisource-training-corpus.mjs",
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


test("DATA-163 human PD/CC0 acquisition commands are enabled and point to reviewed implementations", () => {
  const expected = {
    "prepare:human-test-workspace": "scripts/prepare-human-test-corpus-workspace.mjs",
    "acquire:human-test-sample": "scripts/acquire-human-pd-cc0-test-corpus.mjs",
    "acquire:human-test-github-sample": "scripts/acquire-human-pd-cc0-github-test-corpus.mjs",
    "audit:human-test-corpus": "scripts/audit-human-test-corpus.mjs"
  };
  for (const [name, implementation] of Object.entries(expected)) {
    assert.ok(packageJson.scripts[name].includes(implementation), name + " must call the active implementation");
    assert.ok(!packageJson.scripts[name].includes("external-corpus-policy-block.mjs"), name + " must not use the legacy hold");
  }
});

test("DATA-163 direct CLIs no longer invoke the blanket external-corpus hard stop", async () => {
  for (const script of [
    "prepare-human-test-corpus-workspace.mjs",
    "audit-human-test-corpus.mjs",
    "acquire-human-pd-cc0-test-corpus.mjs",
    "acquire-human-pd-cc0-github-test-corpus.mjs"
  ]) {
    const source = await readFile(new URL("../scripts/" + script, import.meta.url), "utf8");
    assert.doesNotMatch(source, /assertExternalCorpusOperationDisabled/u, script + " must rely on source-specific rights checks");
  }
});
