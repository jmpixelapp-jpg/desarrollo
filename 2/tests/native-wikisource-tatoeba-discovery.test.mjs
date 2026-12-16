import test from "node:test";
import assert from "node:assert/strict";
import { mkdir, mkdtemp, readFile, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { discoverFreshTatoebaPreparedFeed } from "../scripts/train-wikisource-native-multisource.mjs";

test("native Wikisource entrypoint discovers only today's private Tatoeba feed", async () => {
  const privateRoot = await mkdtemp(join(tmpdir(), "data30-tatoeba-discovery-"));
  try {
    assert.equal(await discoverFreshTatoebaPreparedFeed({
      privateRoot, retrievalDate: "2026-12-16"
    }), null);
    const staleDirectory = join(privateRoot, "tatoeba-cc0", "2026-12-15");
    await mkdir(staleDirectory, { recursive: true });
    await writeFile(join(staleDirectory, "prepared-training.jsonl"), '{"stale":true}\n');
    assert.equal(await discoverFreshTatoebaPreparedFeed({
      privateRoot, retrievalDate: "2026-12-16"
    }), null);
    const currentDirectory = join(privateRoot, "tatoeba-cc0", "2026-12-16");
    await mkdir(currentDirectory, { recursive: true });
    const expectedPath = join(currentDirectory, "prepared-training.jsonl");
    await writeFile(expectedPath, '{"schemaVersion":"1.0.0"}\n', { mode: 0o600 });
    const result = await discoverFreshTatoebaPreparedFeed({
      privateRoot, retrievalDate: "2026-12-16"
    });
    assert.equal(result.datasetVersion, "2026-12-16");
    assert.equal(result.path, expectedPath);
    assert.equal((await readFile(result.path, "utf8")).includes("schemaVersion"), true);
  } finally {
    await rm(privateRoot, { recursive: true, force: true });
  }
});

test("native Wikisource entrypoint rejects invalid Tatoeba retrieval dates", async () => {
  await assert.rejects(discoverFreshTatoebaPreparedFeed({
    privateRoot: tmpdir(), retrievalDate: "2026-02-30"
  }), /real UTC retrieval date/u);
});
