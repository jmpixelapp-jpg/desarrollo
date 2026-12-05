import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";

const packageJson = JSON.parse(await readFile(new URL("../package.json", import.meta.url), "utf8"));
const guardedOperations = [
  "audit:owned-written-corpus:acquire",
  "prepare:wikisource-training-corpus",
  "acquire:human-test-sample",
  "acquire:human-test-github-sample",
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
