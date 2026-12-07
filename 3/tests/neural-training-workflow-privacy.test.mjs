import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const workflow = readFileSync(
  new URL("../../.github/workflows/comprension30-neural-training.yml", import.meta.url),
  "utf8"
);

test("public COMPRENSIÓN-30 CI never uploads neural checkpoints or detailed reports", () => {
  assert.doesNotMatch(workflow, /uses:\\s*actions\\/upload-artifact@/);
  assert.match(workflow, /Keep neural checkpoint and detailed report runner-local/);
  assert.match(workflow, /if:\\s*always\\(\\)/);
  assert.match(workflow, /rm -f 3\\/artifacts\\/comprension30-neural-model\\.json/);
  assert.match(workflow, /comprension30-neural-training-report\\.json/);
});
