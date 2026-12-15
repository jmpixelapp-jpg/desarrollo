import test from "node:test";
import assert from "node:assert/strict";
import { buildWikisourceNeuralTrainingPackage, resolveWikisourcePreparedInput, COMPREHENSION30_WIKISOURCE_AREA3_BRIDGE_ENABLED } from "../scripts/build-wikisource-neural-training-package.mjs";
const blocked=/transferencia de texto externo de DATA-30 a COMPRENSIÓN-30 está deshabilitada/u;
test("DATA-30 cannot convert external Wikisource text into a COMPRENSIÓN-30 neural package",async()=>{
 assert.equal(COMPREHENSION30_WIKISOURCE_AREA3_BRIDGE_ENABLED,false);
 assert.throws(()=>buildWikisourceNeuralTrainingPackage([{text:"synthetic placeholder"}]),blocked);
 await assert.rejects(()=>resolveWikisourcePreparedInput("/must-not-read.jsonl"),blocked);
});
