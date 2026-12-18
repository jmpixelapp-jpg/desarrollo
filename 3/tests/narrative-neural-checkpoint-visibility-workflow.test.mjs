import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const workflowPath = resolve(dirname(fileURLToPath(import.meta.url)),
  "../../.github/workflows/comprension30-neural-training.yml");
const workflow = await readFile(workflowPath, "utf8");

test("COMPRENSIÓN-30 permits ephemeral public training but blocks public checkpoint restore and publication", () => {
  const privacy = workflow.indexOf("Determine repository privacy");
  const restore = workflow.indexOf("Configure encrypted checkpoint persistence and restore prior weights");
  const training = workflow.indexOf("Train, calibrate and evaluate the original eight-head RNN on DATA-77");
  const publish = workflow.indexOf("Publish encrypted neural checkpoint");

  assert.notEqual(privacy, -1, "repository privacy must be checked");
  assert.notEqual(restore, -1, "checkpoint restoration must remain explicit");
  assert.notEqual(training, -1, "training must remain explicit");
  assert.notEqual(publish, -1, "checkpoint publication must remain explicit");
  assert.ok(privacy < restore && restore < training && training < publish);
  const privacyStep = workflow.slice(privacy, restore);
  assert.match(privacyStep, /private=false/u);
  assert.doesNotMatch(privacyStep, /COMPRENSION30_CHECKPOINT_KEY/u,
    "public jobs must not receive the checkpoint secret");
  assert.match(workflow, /if: \$\{\{ steps\.repository-privacy\.outputs\.private == 'true' \}\}/u);
  assert.match(workflow, /if: \$\{\{ steps\.restore-checkpoint\.outputs\.enabled == 'true' \}\}/u);
  assert.match(workflow, /Public repository: this run is restricted to ephemeral training and aggregate reports/u);
  assert.match(workflow, /Remove private model checkpoint and report[\s\S]*?if: \$\{\{ always\(\) \}\}/u);
});
