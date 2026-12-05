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
    assert.match(result.stderr, /reference consultation only/u, name + " must identify the current policy");
  }
});
