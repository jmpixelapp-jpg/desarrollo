import test from "node:test";
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const projectRoot=resolve(dirname(fileURLToPath(import.meta.url)),"..");
const runner=join(projectRoot,"scripts/evaluate-narrative-neural-human-gold.mjs");

test("human-gold runner fails closed when private artifacts and gold input are not configured",()=>{
  const env={...process.env,COMPRENSION30_PRIVATE_ARTIFACT_DIR:"",COMPRENSION30_MEMORY_GOLD_JSONL:""};
  const result=spawnSync(process.execPath,[runner],{cwd:projectRoot,env,encoding:"utf8"});
  assert.notEqual(result.status,0);
  assert.match(result.stderr,/COMPRENSION30_PRIVATE_ARTIFACT_DIR/u);
  assert.equal(result.stdout,"");
});
