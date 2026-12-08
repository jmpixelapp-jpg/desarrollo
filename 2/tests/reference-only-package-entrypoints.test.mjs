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

const coverageAuditSource = await readFile(new URL("../scripts/audit-external-training-coverage.mjs", import.meta.url), "utf8");
const overlapAuditSource = await readFile(new URL("../scripts/audit-cross-source-owned-overlap.mjs", import.meta.url), "utf8");

test("DATA-159 read-only coverage and overlap audits use Area 2 source-specific validation", () => {
  assert.match(packageJson.scripts["audit:external-training-coverage"], /scripts\/audit-external-training-coverage\.mjs/u);
  assert.match(packageJson.scripts["audit:cross-source-owned-overlap"], /scripts\/audit-cross-source-owned-overlap\.mjs/u);
  assert.doesNotMatch(coverageAuditSource, /assertExternalCorpusOperationDisabled/u);
  assert.doesNotMatch(overlapAuditSource, /assertExternalCorpusOperationDisabled/u);
  assert.match(coverageAuditSource, /verifyWikisource|verifyCommonVoice|verifyTatoeba/u);
  assert.match(overlapAuditSource, /validateExternalRecord/u);
});

const guardedDirectScripts = [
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
    assert.match(result.stderr, /BLOCKED: .*RUNTIME-30 owner grant/u, script + " must identify the owner policy");
    assert.doesNotMatch(result.stdout, /downloaded|acquired|audit completed/iu, script + " must not report work");
  }
});

 
test("approved Common Voice and Wikisource entrypoints use their source-specific guards, not the RUNTIME-30 reference-only hard stop", () => {
  assert.match(packageJson.scripts["prepare:external-training-corpus"], /scripts\/prepare-external-training-corpus\.mjs/u);
  assert.match(packageJson.scripts["prepare:common-voice-30"], /--mode prepare-common-voice-directory/u);
  assert.match(packageJson.scripts["train:external-language-profiles"], /--mode train/u);
  assert.match(packageJson.scripts["prepare:wikisource-training-corpus"], /scripts\/prepare-wikisource-training-corpus\.mjs/u);
  for (const script of ["prepare-external-training-corpus.mjs","audit-common-voice-locale-intake.mjs","prepare-wikisource-training-corpus.mjs"]) {
    const result=spawnSync(process.execPath,[resolve(area2Root,"scripts",script),"--help"],{
      cwd:area2Root,encoding:"utf8",timeout:5000
    });
    assert.equal(result.error,undefined,script+" help must be available");
    assert.equal(result.status,0,script+" help must not hit the retired global guard");
  }
});
