import test from "node:test";
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const area3Root=resolve(dirname(fileURLToPath(import.meta.url)),"..");
const neuralTrainer=resolve(area3Root,"scripts/train-narrative-neural-multitask.mjs");

test("COMPRENSIÓN-30 neural training orchestrator parses before DATA-77 execution",()=>{
  assert.doesNotThrow(()=>execFileSync(process.execPath,["--check",neuralTrainer],{
    encoding:"utf8",stdio:"pipe"
  }));
});
