import test from "node:test";
import assert from "node:assert/strict";
import { buildNarrativeExternalExamplesFromArea2Wikisource, runArea2WikisourceNarrativePackagePreparation, COMPREHENSION30_EXTERNAL_TEXT_PIPELINE_ENABLED } from "../scripts/prepare-narrative-neural-external-package.mjs";
const blocked=/bloquea la lectura, preparación y procesamiento de corpus externos/u;
test("Area 2 external-text adapter cannot import or transform a package into Area 3",async()=>{
 assert.equal(COMPREHENSION30_EXTERNAL_TEXT_PIPELINE_ENABLED,false);
 assert.throws(()=>buildNarrativeExternalExamplesFromArea2Wikisource([{text:"synthetic placeholder"}],{}),blocked);
 await assert.rejects(()=>runArea2WikisourceNarrativePackagePreparation({inputPath:"/must-not-read"}),blocked);
});
