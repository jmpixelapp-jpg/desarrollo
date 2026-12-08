import test from "node:test";
import assert from "node:assert/strict";
import { mkdtemp, readFile, rm } from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import {
  prepareLitBankNeuralPackage
} from "../scripts/prepare-litbank-neural-package.mjs";
import { validateNarrativeNeuralRightsReviewedExternalPackage } from "../dist/index.js";

test("blocks excluded LitBank before reading or preparing any text",async()=>{
  const directory=await mkdtemp(path.join(os.tmpdir(),"comprension30-litbank-blocked-"));
  try {
    const output=path.join(directory,"litbank-training.jsonl");
    await assert.rejects(prepareLitBankNeuralPackage(output),/LitBank está excluido/u);
    await assert.rejects(stat(output));
  } finally { await rm(directory,{recursive:true,force:true}); }
});
