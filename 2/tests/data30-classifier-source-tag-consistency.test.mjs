import test from "node:test";
import assert from "node:assert/strict";
import { TASKS, validateTrainingExamples } from "../scripts/data30-multitask-neural-engine.mjs";

const catalog = {
  packages: new Map([["es", {}], ["en", {}]]),
  targets: [
    { baseLanguage: "es", languageTag: "es" },
    { baseLanguage: "en", languageTag: "en" },
    { baseLanguage: "es", languageTag: "es-MX" }
  ]
};

function allTasks() {
  return TASKS.map((task, index) => ({
    task,
    sourceLanguageTag: "es",
    targetLanguageTag: "es",
    inputText: "texto de origen " + index,
    targetText: task === "language-recognition" || task === "regional-variant" ? "es" : "texto objetivo"
  }));
}

test("classification tasks reject a target locale different from the source locale", () => {
  for (const task of ["language-recognition", "regional-variant"]) {
    const examples = allTasks().map(row => row.task === task ? { ...row, targetLanguageTag: "en" } : row);
    assert.throws(
      () => validateTrainingExamples(examples, catalog),
      /tareas clasificadoras deben conservar el tag de origen/
    );
  }
});

test("classification tasks accept exact source tags, including regional variants", () => {
  const examples = allTasks().map(row => row.task === "regional-variant"
    ? { ...row, sourceLanguageTag: "es-MX", targetLanguageTag: "es-MX", targetText: "es-MX" }
    : row);
  assert.equal(validateTrainingExamples(examples, catalog).taskCount, 9);
});
