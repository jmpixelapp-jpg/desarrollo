import test from "node:test";
import assert from "node:assert/strict";
import { auditTargetLocaleCoverage } from "../scripts/train-narrative-neural-relations.mjs";
import { NARRATIVE_NEURAL_RELATION_TASKS } from "../dist/narrative-neural-relation-pair-engine.js";
import { TARGET_CORPUS_VARIANT_TAGS_BY_LANGUAGE } from "../dist/multilingual-corpus-target-variants.js";

function rowsForAllLocales() {
  const rows = [];
  for (const [language, variants] of Object.entries(TARGET_CORPUS_VARIANT_TAGS_BY_LANGUAGE)) {
    for (const variant of variants) for (const task of NARRATIVE_NEURAL_RELATION_TASKS) {
      for (const label of ["present", "absent"]) for (let work = 0; work < 2; work += 1) {
        rows.push({ language, variant, task, relationLabel: label,
          provenance: { workId: language + "-" + variant + "-" + task + "-" + label + "-" + work } });
      }
    }
  }
  return rows;
}

test("requires all 97 exact target locale variants with all eight tasks and two independent works per class", () => {
  const report = auditTargetLocaleCoverage(rowsForAllLocales(), "test");
  assert.equal(report.expectedLocaleVariants, 97);
  assert.equal(report.catalogLocaleVariants, 96);
  assert.equal(report.presentLocaleVariants, 96);
  assert.equal(report.complete, false);
  assert.ok(report.failures.some(failure => failure.includes("contiene 96 variantes")));
  assert.ok(report.failures.some(failure => failure.includes("exige 97")));
});

test("fails closed when even one target locale variant is missing", () => {
  const rows = rowsForAllLocales().filter(row => !(row.language === "ta" && row.variant === "ta-SG"));
  const report = auditTargetLocaleCoverage(rows, "train");
  assert.equal(report.expectedLocaleVariants, 97);
  assert.equal(report.catalogLocaleVariants, 96);
  assert.equal(report.presentLocaleVariants, 95);
  assert.equal(report.complete, false);
  assert.ok(report.failures.some(failure => failure.startsWith("ta/ta-SG: variante ausente")));
});

test("rejects locale-task-class support coming from only one independent work", () => {
  const rows = rowsForAllLocales();
  const index = rows.findIndex(row => row.language === "es" && row.variant === "es-ES" &&
    row.task === "memory" && row.relationLabel === "present" && row.provenance.workId.endsWith("-1"));
  rows.splice(index, 1);
  const report = auditTargetLocaleCoverage(rows, "calibration");
  assert.equal(report.complete, false);
  assert.ok(report.failures.some(failure => failure.startsWith("es/es-ES/memory/present: soporte de 1 obras")));
});
