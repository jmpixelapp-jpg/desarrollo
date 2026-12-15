import test from "node:test";
import assert from "node:assert/strict";
import { buildNarrativeExternalExamplesFromReviewedFragments, runReviewedFragmentsPreparation, COMPREHENSION30_EXTERNAL_TEXT_PIPELINE_ENABLED } from "../scripts/prepare-narrative-neural-reviewed-fragments.mjs";
const blocked=/bloquea la lectura, adaptación y procesamiento de fragmentos de corpus externos/u;
test("reviewed-fragment external adapter is disabled before reading or writing data",async()=>{
 assert.equal(COMPREHENSION30_EXTERNAL_TEXT_PIPELINE_ENABLED,false);
 assert.throws(()=>buildNarrativeExternalExamplesFromReviewedFragments([{text:"synthetic placeholder"}],{}),blocked);
 await assert.rejects(()=>runReviewedFragmentsPreparation({inputPath:"/must-not-read",sequenceManifestPath:"/must-not-read",outputPath:"/must-not-write",reportPath:"/must-not-write-report"}),blocked);
});
