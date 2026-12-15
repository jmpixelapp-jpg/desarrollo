import test from "node:test";
import assert from "node:assert/strict";
import { resolveTranscriptionLicenseEvidence, capExternalExamplesByWorkTask, extractNarrativeSpans, buildNarrativeExternalExamplesFromArea2Wikisource, runArea2WikisourceNarrativePackagePreparation, COMPREHENSION30_EXTERNAL_TEXT_PIPELINE_ENABLED } from "../scripts/prepare-narrative-neural-external-package.mjs";
const blocked=/bloquea la lectura, preparación y procesamiento de corpus externos/u;
test("external narrative package preparation fails closed for every exported entry point",async()=>{
 assert.equal(COMPREHENSION30_EXTERNAL_TEXT_PIPELINE_ENABLED,false);
 for(const fn of [resolveTranscriptionLicenseEvidence,capExternalExamplesByWorkTask,extractNarrativeSpans,buildNarrativeExternalExamplesFromArea2Wikisource]) assert.throws(()=>fn({text:"synthetic placeholder"}),blocked);
 await assert.rejects(()=>runArea2WikisourceNarrativePackagePreparation({inputPath:"/must-not-read",outputPath:"/must-not-write"}),blocked);
});
