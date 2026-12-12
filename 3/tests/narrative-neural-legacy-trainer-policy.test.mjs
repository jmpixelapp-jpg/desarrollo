import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";

const trainerUrl = new URL("../scripts/train-narrative-neural-multitask.mjs", import.meta.url);

test("legacy DATA-77 trainer is blocked before corpus directory reads", async () => {
  const source = await readFile(fileURLToPath(trainerUrl), "utf8");
  const guard = source.indexOf("throw new Error(");
  const corpusDirectory = source.indexOf('const corpusDir=join(root,"2/data/original-written-corpus-30")');
  const firstCorpusRead = source.indexOf("await readdir(corpusDir)");

  assert.ok(guard >= 0, "the legacy trainer must contain an unconditional eligibility guard");
  assert.ok(corpusDirectory > guard, "the DATA-77 path must be declared after the eligibility guard");
  assert.ok(firstCorpusRead > guard, "no DATA-77 shard enumeration may happen before the guard");
  assert.match(source.slice(guard, source.indexOf("const root=")),
    /DATA-77, material asistido por IA no elegible/u);
});
