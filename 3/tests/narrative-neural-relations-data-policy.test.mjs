import test from "node:test";
import assert from "node:assert/strict";
import { assertProjectOriginalRelationPackage } from "../scripts/train-narrative-neural-relations.mjs";

function row(origin="project-original",licenseId="project-created-internal") {
  return {
    provenance:{
      origin,rightsVerified:true,licenseId,
      sourceId:"AREA2-DATA30-ORIGINAL-WRITTEN-CORPUS",
      workId:"internal-work-1"
    }
  };
}

test("relation pipeline accepts only rights-verified original project material",()=>{
  assert.equal(assertProjectOriginalRelationPackage([row()]),true);
});
test("relation pipeline blocks external corpora even when a rights manifest was reviewed",()=>{
  assert.throws(()=>assertProjectOriginalRelationPackage([row("external-corpus")]),
    /bloquea corpus externos/u);
});
test("relation pipeline blocks synthetic fixtures from training, calibration and evaluation packages",()=>{
  assert.throws(()=>assertProjectOriginalRelationPackage([row("synthetic-test")]),
    /bloquea corpus externos/u);
});
test("relation pipeline rejects unknown or non-project licenses",()=>{
  assert.throws(()=>assertProjectOriginalRelationPackage([row("project-original","unknown")]),
    /bloquea corpus externos/u);
});
test("relation pipeline rejects empty or incomplete provenance",()=>{
  assert.throws(()=>assertProjectOriginalRelationPackage([]),/debe contener/u);
  assert.throws(()=>assertProjectOriginalRelationPackage([{provenance:{...row().provenance,workId:""}}]),
    /bloquea corpus externos/u);
});
