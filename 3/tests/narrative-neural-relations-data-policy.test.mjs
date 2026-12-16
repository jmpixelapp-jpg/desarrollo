import test from "node:test";
import assert from "node:assert/strict";
import {
  assertComprehension30TrainingDataPolicy,
  assertNoRelationCoverage
} from "../scripts/train-narrative-neural-relations.mjs";

function row(origin = "project-original", licenseId = "project-created-internal", workId = "work-1") {
  return { provenance: {
    origin, rightsVerified: true, licenseId,
    sourceId: "AREA2-DATA30-ORIGINAL-WRITTEN-CORPUS",
    workId, release: "1"
  }};
}
test("relation pipeline accepts only rights-verified project-original material", () => {
  assert.doesNotThrow(() => assertComprehension30TrainingDataPolicy([row()]));
});
test("relation pipeline blocks external and synthetic sources", () => {
  assert.throws(() => assertComprehension30TrainingDataPolicy([row("external-corpus")]),
    /bloquea entrenamiento/u);
  assert.throws(() => assertComprehension30TrainingDataPolicy([row("synthetic-test")]),
    /bloquea entrenamiento/u);
});
test("relation pipeline requires exact internal license and complete provenance", () => {
  assert.throws(() => assertComprehension30TrainingDataPolicy([row("project-original", "")]),
    /licencia identificable/u);
  assert.throws(() => assertComprehension30TrainingDataPolicy([row("project-original", "project-created-internal", "")]),
    /procedencia completa/u);
  assert.throws(() => assertComprehension30TrainingDataPolicy([]), /debe contener filas/u);
});
function relationRow(task, language, variant, relationLabel, workId, sourceId="source-a", release="1") {
  return { task, language, variant, relationLabel,
    provenance: { sourceId, workId, release } };
}
test("relation package requires positive and no-relation support from independent works per locale", () => {
  const rows = [
    relationRow("causal", "es", "es", "cause-before", "p-1"),
    relationRow("causal", "es", "es", "cause-before", "p-2"),
    relationRow("causal", "es", "es", "no-relation", "n-1"),
    relationRow("causal", "es", "es", "no-relation", "n-2")
  ];
  assert.equal(assertNoRelationCoverage(rows, "train"), true);
  assert.throws(() => assertNoRelationCoverage(rows.slice(0, 3), "train"),
    /pares positivos y no-relation de al menos 2 obras independientes/u);
});
test("independent work support is scoped by source catalog and release",()=>{
  const rows=[
    relationRow("causal","es","es","cause-before","shared-id","source-a","1"),
    relationRow("causal","es","es","cause-before","shared-id","source-b","1"),
    relationRow("causal","es","es","no-relation","negative-1","source-a","1"),
    relationRow("causal","es","es","no-relation","negative-2","source-a","1")
  ];
  assert.equal(assertNoRelationCoverage(rows,"train"),true);
});

test("negative support cannot be borrowed across language variants", () => {
  const rows = [
    relationRow("causal", "es", "es", "cause-before", "p-1"),
    relationRow("causal", "es", "es", "cause-before", "p-2"),
    relationRow("causal", "es", "es", "no-relation", "n-1"),
    relationRow("causal", "es", "es", "no-relation", "n-2"),
    relationRow("causal", "es", "es-MX", "cause-before", "mx-p-1"),
    relationRow("causal", "es", "es-MX", "cause-before", "mx-p-2")
  ];
  assert.throws(() => assertNoRelationCoverage(rows, "calibration"), /es\/es-MX/u);
});
