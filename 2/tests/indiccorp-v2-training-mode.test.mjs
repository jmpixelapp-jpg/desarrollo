import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { spawnSync } from "node:child_process";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { isIndicCorpV2TrainingRequested } from "../scripts/indiccorp-v2-training-mode.mjs";

const projectRoot = resolve(dirname(fileURLToPath(import.meta.url)), "..");

test("IndicCorpV2 can be requested independently of Tatoeba and Wikisource", () => {
  assert.equal(isIndicCorpV2TrainingRequested({
    DATA30_ENABLE_INDICCORP_V2_TRAINING: "1"
  }), true);
});

test("IndicCorpV2 is included by default without depending on Tatoeba or Wikisource", () => {
  assert.equal(isIndicCorpV2TrainingRequested({}), true);
  assert.equal(isIndicCorpV2TrainingRequested({
    DATA30_ENABLE_INDICCORP_V2_TRAINING: "1"
  }), true);
});

test("IndicCorpV2 can be explicitly disabled without affecting other sources", () => {
  assert.equal(isIndicCorpV2TrainingRequested({
    DATA30_ENABLE_INDICCORP_V2_TRAINING: "0"
  }), false);
  assert.throws(() => isIndicCorpV2TrainingRequested({
    DATA30_ENABLE_INDICCORP_V2_TRAINING: "true"
  }), /debe ser 0 o 1/u);
});

test("combined historical training inputs continue to enable IndicCorpV2", () => {
  assert.equal(isIndicCorpV2TrainingRequested({
    COMPRENSION30_TATOEBA_PREPARED: "/private/tatoeba.jsonl"
  }), true);
  assert.equal(isIndicCorpV2TrainingRequested({
    COMPRENSION30_TATOEBA_REPORT: "/private/tatoeba-report.json"
  }), true);
  assert.equal(isIndicCorpV2TrainingRequested({
    COMPRENSION30_EXTERNAL_PACKAGE: "/private/external.jsonl"
  }), true);
});

test("standalone IndicCorpV2 command is wired and its runner parses", async () => {
  const packageJson = JSON.parse(await readFile(join(projectRoot, "package.json"), "utf8"));
  assert.equal(
    packageJson.scripts["train:indiccorp-v2"],
    "node scripts/train-indiccorp-v2-neural-model.mjs"
  );
  const runnerPath = join(projectRoot, "scripts", "train-indiccorp-v2-neural-model.mjs");
  const runnerSource = await readFile(runnerPath, "utf8");
  assert.match(runnerSource, /report\.indicDatasetVersion !== "cc702752758fc4ee2c62ce0bdd1e7a0acbb8b0eb"/u);
  assert.match(runnerSource, /report\.indicSourceTreeSha !== "ba983aa616ed26c2e59691043ad01b3cdb429e2f"/u);
  assert.match(runnerSource, /family-balanced-external-feed-v1\.1/u);
  assert.match(runnerSource, /round-robin-by-base-language-family-with-available-sample-cap-v6/u);
  assert.match(runnerSource, /family-weighted-external-feed-v1\.2/u);
  assert.match(runnerSource, /round-robin-by-base-language-weighted-source-family-across-variants-v7/u);
  assert.match(runnerSource, /licensedExternalSampleShare !== 0\.2/u);
  assert.match(runnerSource, /weightedQuotaReceiptIsVerified/u);
  assert.match(runnerSource, /family-paired-weighted-external-feed-v1\.3/u);
  assert.match(runnerSource, /round-robin-by-base-language-paired-budget-weighted-source-family-v8/u);
  assert.match(runnerSource, /pairedQuotaReceiptIsVerified/u);
  assert.match(runnerSource, /sameLanguageBudget/u);
  assert.match(runnerSource, /pairedRobustCalibration/u);
  assert.match(runnerSource, /family-targeted-weighted-external-feed-v1\\.4/u);
  assert.match(runnerSource, /licensedExternalSampleShareByLanguage/u);
  assert.match(runnerSource, /targetedQuotaReceiptIsVerified/u);
  assert.match(runnerSource, /targetedSourceFamilyExperiment/u);
  assert.match(runnerSource, /immutable-commit-path-blob-sha1-size-sha256;tree-sha-pinned-provenance/u);
  const syntax = spawnSync(process.execPath, ["--check", runnerPath], {
    cwd: projectRoot,
    encoding: "utf8"
  });
  assert.equal(syntax.status, 0, syntax.stderr || syntax.stdout || "runner syntax check failed");
});
