import test from "node:test";
import assert from "node:assert/strict";
import { assertProjectOriginalRelationExamples } from "../scripts/train-narrative-neural-relations.mjs";

function row(origin="project-original",licenseId="project-created-internal") {
  return {
    provenance:{
      origin,rightsVerified:true,sourceId:"project-original-source",
      workId:"work-1",licenseId,release:"internal-1"
    }
  };
}

test("accepts only rights-verified project-original relation packages",()=>{
  assert.equal(assertProjectOriginalRelationExamples([row()]),true);
});
test("rejects external corpora even when their supplied rights metadata claims review",()=>{
  assert.throws(()=>assertProjectOriginalRelationExamples([row("external-corpus")]),
    /bloquea corpus externos/u);
});
test("rejects synthetic data as a training, calibration or evaluation corpus",()=>{
  assert.throws(()=>assertProjectOriginalRelationExamples([row("synthetic-test")]),
    /bloquea corpus externos y datos sintéticos/u);
});
test("rejects missing or unknown internal licenses",()=>{
  assert.throws(()=>assertProjectOriginalRelationExamples([row("project-original","unknown")]),
    /bloquea corpus externos/u);
});
