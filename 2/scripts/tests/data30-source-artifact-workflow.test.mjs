import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const projectRoot = resolve(dirname(fileURLToPath(import.meta.url)), "../../..");

test("DATA-30 scripture artifact workflows use evaluated expressions and upload actual output directories", async () => {
  for (const [file, directory] of [
    [".github/workflows/data30-acquire-pd-bible-corpus.yml", "bible"],
    [".github/workflows/data30-acquire-midvash-pd-bible.yml", "midvash-bible"]
  ]) {
    const yaml = await readFile(resolve(projectRoot, file), "utf8");
    assert.equal(yaml.includes("\\${{"), false, file + " must not escape GitHub expressions");
    assert.ok(yaml.includes("path: ${{ runner.temp }}/data30/" + directory + "/"), file + " must upload the actual output directory");
    assert.ok(yaml.includes("${{ github.run_id }}"), file + " must evaluate the artifact run ID");
    assert.ok(yaml.includes("group: data30-"), file + " must have a concurrency group");
  }
});
