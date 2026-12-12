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

test("IndicCorpV2 remains disabled by default when no source is explicitly selected", () => {
  assert.equal(isIndicCorpV2TrainingRequested({}), false);
  assert.equal(isIndicCorpV2TrainingRequested({
    DATA30_ENABLE_INDICCORP_V2_TRAINING: "true"
  }), false);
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
  const syntax = spawnSync(process.execPath, ["--check", runnerPath], {
    cwd: projectRoot,
    encoding: "utf8"
  });
  assert.equal(syntax.status, 0, syntax.stderr || syntax.stdout || "runner syntax check failed");
});
