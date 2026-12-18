import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import { dirname, resolve } from "node:path";

const workflowPath = resolve(dirname(fileURLToPath(import.meta.url)),
  "../../.github/workflows/comprension30-neural-training.yml");
const workflow = await readFile(workflowPath, "utf8");

test("public repositories may train ephemerally without exposing checkpoint secrets", () => {
  const privacyStart = workflow.indexOf("name: Determine repository privacy");
  const privacyEnd = workflow.indexOf("name: Configure encrypted checkpoint persistence", privacyStart);
  const privacyStep = workflow.slice(privacyStart, privacyEnd);
  assert.match(privacyStep, /private=false/u);
  assert.doesNotMatch(privacyStep, /COMPRENSION30_CHECKPOINT_KEY/u);
  assert.match(workflow, /if: \\$\\{\\{ steps\\.repository-privacy\\.outputs\\.private == 'true' \\}\\}/u);
  assert.match(workflow, /if \[ -z "\\$\\{COMPRENSION30_CHECKPOINT_KEY:-\\}" \]; then[\\s\\S]*?mode=ephemeral-no-checkpoint-key[\\s\\S]*?exit 0/u);
  assert.match(workflow, /COMPRENSION30_CHECKPOINT_KEY: \\$\\{\\{ steps\\.restore-checkpoint\\.outputs\\.enabled == 'true' && secrets\\.COMPRENSION30_CHECKPOINT_KEY \\|\\| '' \\}\\}/gu);
  assert.equal((workflow.match(/COMPRENSION30_CHECKPOINT_KEY: \\$\\{\\{ steps\\.restore-checkpoint\\.outputs\\.enabled == 'true'/gu) ?? []).length, 2,
    "The trainer and report verifier must receive the key only after private persistence is enabled.");
});

test("encrypted checkpoint restore and upload require the private persistence gate", () => {
  assert.match(workflow, /id: restore-checkpoint/u);
  assert.match(workflow, /- name: Publish encrypted neural checkpoint\n        if: \$\{\{ steps\.restore-checkpoint\.outputs\.enabled == 'true' \}\}[\s\S]*?name: comprension30-neural-checkpoint-encrypted/u);
  assert.match(workflow, /name: comprension30-data77-neural-training-report[\s\S]*?path: \$\{\{ runner\.temp \/comprension30-private\/comprension30-neural-training-report\.json \}\}/u);
  assert.match(workflow, /name: Remove private model checkpoint and report[\s\S]*?if: \$\{\{ always\(\) \}\}[\s\S]*?rm -rf -- "\$RUNNER_TEMP\/comprension30-private"/u);
});

test("public workflow publishes only aggregate reports, never model or memory weight files", () => {
  const reportUpload = workflow.slice(workflow.indexOf("name: Publish aggregate report only"));
  assert.match(reportUpload, /path: \$\{\{ runner\.temp \/comprension30-private\/comprension30-neural-training-report\.json \}\}/u);
  assert.doesNotMatch(reportUpload, /path:.*comprension30-neural-model\.json/u);
  assert.doesNotMatch(reportUpload, /path:.*comprension30-neural-memory-(?:encoder|retriever)\.json/u);
  assert.match(reportUpload, /name: comprension30-neural-checkpoint-encrypted[\s\S]*?if: \$\{\{ steps\.restore-checkpoint\.outputs\.enabled == 'true' \}\}/u);
});
