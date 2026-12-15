import test from "node:test";
import assert from "node:assert/strict";
import { assertProjectOriginalRelationPackage, assertNoRelationCoverage } from "../scripts/train-narrative-neural-relations.mjs";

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

function relationRow(task, language, variant, relationLabel, workId) {
  return {
    task, language, variant, relationLabel,
    provenance: { workId }
  };
}

test("relation package requires positive and no-relation examples from independent works per locale", () => {
  const rows = [
    relationRow("causal", "es", "es", "cause-before", "positive-work-1"),
    relationRow("causal", "es", "es", "cause-before", "positive-work-2"),
    relationRow("causal", "es", "es", "no-relation", "negative-work-1"),
    relationRow("causal", "es", "es", "no-relation", "negative-work-2")
  ];
  assert.equal(assertNoRelationCoverage(rows, "train"), true);
  assert.throws(() => assertNoRelationCoverage(rows.slice(0, 3), "train"),
    /pares positivos y no-relation de al menos 2 obras independientes/u);
});

test("relation package cannot borrow negative support across language variants", () => {
  const rows = [
    relationRow("causal", "es", "es", "cause-before", "es-positive-1"),
    relationRow("causal", "es", "es", "cause-before", "es-positive-2"),
    relationRow("causal", "es", "es", "no-relation", "es-negative-1"),
    relationRow("causal", "es", "es", "no-relation", "es-negative-2"),
    relationRow("causal", "es", "es-MX", "cause-before", "mx-positive-1"),
    relationRow("causal", "es", "es-MX", "cause-before", "mx-positive-2")
  ];
  assert.throws(() => assertNoRelationCoverage(rows, "calibration"),
    /es\/es-MX/u);
});
