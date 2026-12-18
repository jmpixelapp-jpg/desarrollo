import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const workflowPath = resolve(dirname(fileURLToPath(import.meta.url)),
  "../../.github/workflows/comprension30-neural-training.yml");
const workflow = await readFile(workflowPath, "utf8");

test("COMPRENSIÓN-30 blocks checkpoint artifact publication from public repositories", () => {
  const visibilityGuard = workflow.indexOf("Require private repository for neural checkpoint artifacts");
  const restore = workflow.indexOf("Restore previous encrypted neural checkpoint");
  const training = workflow.indexOf("Train, calibrate and evaluate the original eight-head RNN on DATA-77");
  const publish = workflow.indexOf("Publish encrypted neural checkpoint");

  assert.notEqual(visibilityGuard, -1, "the private-repository guard must exist");
  assert.notEqual(restore, -1, "checkpoint restoration must remain explicit");
  assert.notEqual(training, -1, "training must remain explicit");
  assert.notEqual(publish, -1, "checkpoint publication must remain explicit");
  assert.ok(visibilityGuard < restore, "visibility must be checked before restoring checkpoint artifacts");
  assert.ok(visibilityGuard < training, "visibility must be checked before any neural weight updates");
  assert.ok(visibilityGuard < publish, "visibility must be checked before checkpoint publication");
  assert.match(workflow, /visibility="\$\(gh api "repos\/\$GITHUB_REPOSITORY" --jq '\.private'\)"/u);
  assert.match(workflow, /if \[ "\$visibility" != "true" \]; then/u);
  assert.match(workflow, /cannot be uploaded as GitHub Actions artifacts from a public repository/u);
});
