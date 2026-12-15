import test from "node:test";
import assert from "node:assert/strict";
import { createWikisourceSequenceManifest, runCreateWikisourceSequenceManifest, COMPREHENSION30_EXTERNAL_TEXT_PIPELINE_ENABLED } from "../scripts/create-wikisource-sequence-manifest.mjs";
const blocked=/bloquea la lectura, preparación y procesamiento de corpus externos/u;
test("Wikisource sequence manifest processing is disabled before reading source text",async()=>{
 assert.equal(COMPREHENSION30_EXTERNAL_TEXT_PIPELINE_ENABLED,false);
 assert.throws(()=>createWikisourceSequenceManifest([{text:"synthetic placeholder"}]),blocked);
 await assert.rejects(()=>runCreateWikisourceSequenceManifest({inputPath:"/must-not-read.jsonl",outputPath:"/must-not-write.json",reportPath:"/must-not-write-report.json"}),blocked);
});
