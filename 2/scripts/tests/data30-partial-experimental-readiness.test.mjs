import test from "node:test";
import assert from "node:assert/strict";
import { evaluateTrainingReadiness, TASKS, SUPERVISION } from "../audit-data30-nine-task-launch-readiness.mjs";

const catalog = { targets: [
  { languageTag: "en", baseLanguage: "en" },
  { languageTag: "es", baseLanguage: "es" },
  { languageTag: "es-MX", baseLanguage: "es" }
]};
function fixtureRows() {
  return TASKS.map((task, index) => ({
    task,
    sourceLanguageTag: task === "regional-variant" ? "es-MX" : (index % 2 ? "en" : "es"),
    targetLanguageTag: task === "regional-variant" ? "es-MX" : (index % 2 ? "en" : "es"),
    inputText: "Entrada real representada " + index,
    targetText: "Objetivo supervisado " + index,
    provenance: {
      rightsBasis: "CC0-1.0", sourceUrl: "https://example.org/source",
      sourceId: "source-" + index, documentId: "document-" + index,
      sha256: String(index + 1).padStart(64, "0"), rightsEvidence: "CC0 manifest",
      split: "train"
    },
    supervision: {
      kind: SUPERVISION[task], reviewStatus: task === "regional-variant" ? "machine-derived" : "source-annotated",
      definition: "Explicit task definition", annotationSource: "Pinned source manifest"
    }
  }));
}

test("partial experimental mode requires all nine tasks and reports exact missing base/variant coverage", () => {
  const result = evaluateTrainingReadiness(fixtureRows(), catalog, {
    allowPartialExperimental: true, minExamplesPerTask: 1
  });
  assert.equal(result.status, "READY_FOR_EXPERIMENTAL_PARTIAL_TRAINING_NOT_FINAL");
  assert.equal(result.finalCompletion, false);
  assert.equal(result.taskCounts["language-recognition"], 1);
  assert.deepEqual(result.missingBaseLanguages["language-recognition"].source.sort(), ["en"]);
  assert.ok(result.missingExactTags["language-recognition"].source.includes("es-MX"));
  assert.equal(result.regionalVariantExactTagCount, 1);
  assert.equal(result.supervisionStatusCounts["machine-derived"], 1);
});

test("strict mode rejects the same incomplete 30-language coverage", () => {
  assert.throws(
    () => evaluateTrainingReadiness(fixtureRows(), catalog),
    /30 idiomas base no alcanzada/u
  );
});

test("partial mode fails closed if any one of the nine task objectives is missing", () => {
  const rows = fixtureRows().filter(row => row.task !== "semantics");
  assert.throws(
    () => evaluateTrainingReadiness(rows, catalog, { allowPartialExperimental: true, minExamplesPerTask: 1 }),
    /Faltan tareas: semantics/u
  );
});

test("partial mode enforces a minimum amount of training data per objective", () => {
  assert.throws(
    () => evaluateTrainingReadiness(fixtureRows(), catalog, { allowPartialExperimental: true, minExamplesPerTask: 25 }),
    /por debajo del mínimo/u
  );
});

test("rights, exact tags and task-specific supervision remain mandatory in partial mode", () => {
  const badRights = fixtureRows();
  badRights[0].provenance.rightsBasis = "CC-BY-4.0";
  assert.throws(() => evaluateTrainingReadiness(badRights, catalog, {
    allowPartialExperimental: true, minExamplesPerTask: 1
  }), /Procedencia\/derechos\/hash\/split/u);
  const badKind = fixtureRows();
  badKind[0].supervision.kind = "generic";
  assert.throws(() => evaluateTrainingReadiness(badKind, catalog, {
    allowPartialExperimental: true, minExamplesPerTask: 1
  }), /Supervisión específica/u);
});
