import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { evaluateTrainingReadiness, TASKS, SUPERVISION } from "../audit-data30-nine-task-launch-readiness.mjs";

const projectRoot = resolve(dirname(fileURLToPath(import.meta.url)), "../..");
const registry = JSON.parse(await readFile(resolve(projectRoot, "data/source-corpus-intake/target-registry.json"), "utf8"));
const catalog = {
  targets: registry.languages.flatMap(language =>
    language.targetVariantTags.map(languageTag => ({ languageTag, baseLanguage: language.baseLanguage }))
  )
};
const baseTag = base => catalog.targets.find(target =>
  target.baseLanguage === base && target.languageTag === base
)?.languageTag ?? catalog.targets.find(target => target.baseLanguage === base)?.languageTag;
const enTag = baseTag("en");
const esTag = baseTag("es");
const regionalTag = catalog.targets.find(target =>
  target.baseLanguage === "es" && target.languageTag !== "es"
)?.languageTag;
if (!enTag || !esTag || !regionalTag) throw new Error("El catálogo DATA-30 real no tiene tags base/regionales requeridos para el fixture.");

function fixtureRows() {
  return TASKS.flatMap((task, index) => [0, 1].map((languageIndex) => {
    const sourceLanguageTag = task === "regional-variant"
      ? regionalTag
      : (languageIndex === 0 ? enTag : esTag);
    const targetLanguageTag = task === "regional-variant"
      ? regionalTag
      : (languageIndex === 0 ? enTag : esTag);
    const id = index * 2 + languageIndex;
    return {
      task, sourceLanguageTag, targetLanguageTag,
      inputText: "Entrada de fixture separada por objetivo " + id,
      targetText: "Objetivo supervisado de fixture " + id,
      provenance: {
        rightsBasis: "CC0-1.0", sourceUrl: "https://example.org/source",
        sourceId: "source-" + id, documentId: "document-" + id,
        sha256: String(id + 1).padStart(64, "0"), rightsEvidence: "CC0 manifest",
        split: "train"
      },
      supervision: {
        kind: SUPERVISION[task],
        reviewStatus: task === "regional-variant" ? "machine-derived" : "source-annotated",
        definition: "Explicit task definition",
        annotationSource: "Pinned source manifest"
      }
    };
  }));
}

test("partial experimental mode requires all nine tasks and reports exact missing base/tag coverage", () => {
  const result = evaluateTrainingReadiness(fixtureRows(), catalog, {
    allowPartialExperimental: true, minExamplesPerTask: 1
  });
  assert.equal(result.status, "READY_FOR_EXPERIMENTAL_PARTIAL_TRAINING_NOT_FINAL");
  assert.equal(result.finalCompletion, false);
  assert.equal(result.taskCounts["language-recognition"], 2);
  assert.equal(result.missingBaseLanguages["language-recognition"].source.length, 28);
  assert.ok(result.missingExactTags["language-recognition"].source.includes(regionalTag));
  assert.equal(result.regionalVariantExactTagCount, 1);
  assert.equal(result.supervisionStatusCounts["machine-derived"], 2);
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
