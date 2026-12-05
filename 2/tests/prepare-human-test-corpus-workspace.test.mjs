import test from "node:test";
import assert from "node:assert/strict";
import { mkdtemp, readFile, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { spawnSync } from "node:child_process";
import { prepareHumanTestCorpusWorkspace } from "../scripts/prepare-human-test-corpus-workspace.mjs";

test("DATA-163 creates only a private empty workspace and never downloads source text", async t => {
  const root = await mkdtemp(join(tmpdir(), "data163-workspace-"));
  const workspace = join(root, ".private-human-test-corpus");
  t.after(() => rm(root, { recursive: true, force: true }));

  const first = await prepareHumanTestCorpusWorkspace({ workspace });
  assert.equal(first.status, "ready-for-reviewed-input");
  assert.equal(first.documentsCreated, 0);
  assert.equal(first.sourceTextDownloaded, false);
  assert.equal(first.networkRequests, 0);
  assert.equal(first.manifestReadyForAudit, false);
  assert.deepEqual(first.files, {
    "README.md": "created",
    "manifest.template.json": "created"
  });

  const templatePath = join(workspace, "manifest.template.json");
  const originalTemplate = await readFile(templatePath, "utf8");
  const manifest = JSON.parse(originalTemplate);
  assert.equal(manifest.purpose, "internal-tests-only");
  assert.equal(manifest.resources.length, 0);
  assert.equal(manifest.usage.training, false);
  assert.equal(manifest.usage.product, false);
  assert.equal(manifest.usage.gold, false);
  assert.equal(manifest.usage.redistribution, false);

  const second = await prepareHumanTestCorpusWorkspace({ workspace });
  assert.deepEqual(second.files, {
    "README.md": "preserved",
    "manifest.template.json": "preserved"
  });
  assert.equal(await readFile(templatePath, "utf8"), originalTemplate,
    "a second run must never overwrite a user's rights decisions or edits");
});

test("DATA-163 workspace preparer rejects a symbolic-link workspace", async t => {
  const root = await mkdtemp(join(tmpdir(), "data163-symlink-"));
  t.after(() => rm(root, { recursive: true, force: true }));
  const target = join(root, "target");
  const link = join(root, "link");
  const { mkdir, symlink } = await import("node:fs/promises");
  await mkdir(target);
  await symlink(target, link);
  await assert.rejects(
    prepareHumanTestCorpusWorkspace({ workspace: link }),
    /directorio real, no simbólico/u
  );
});

test("DATA-163 setup CLI refuses workspace overrides and exposes its safe command", () => {
  const scriptPath = fileURLToPath(new URL("../scripts/prepare-human-test-corpus-workspace.mjs", import.meta.url));
  const help = spawnSync(process.execPath, [scriptPath, "--help"], { encoding: "utf8", timeout: 10_000 });
  assert.equal(help.error, undefined, help.error?.message);
  assert.equal(help.status, 0, help.stderr);
  assert.match(help.stdout, /npm --prefix 2 run prepare:human-test-workspace/u);

  const override = spawnSync(process.execPath, [scriptPath, "--workspace", tmpdir()], {
    encoding: "utf8", timeout: 10_000
  });
  assert.equal(override.error, undefined, override.error?.message);
  assert.equal(override.status, 1);
  assert.match(override.stderr, /BLOCKED: .*outside the narrow RUNTIME-30 test\/validation grant/u);
});
