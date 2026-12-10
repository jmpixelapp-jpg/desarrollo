import test from "node:test";
import assert from "node:assert/strict";
import { assessNarrativeHumanGoldLocaleCoverage } from "../dist/narrative-neural-human-gold-coverage.js";

const tasks = ["character", "memory", "event", "dialogue", "reference", "temporal", "causal", "coherence"];
const locales = ["es/es", "pt/pt-BR"];
function rowsFor(locale) {
  return tasks.flatMap(task => [
    { language: locale.split("/")[0], variant: locale.split("/")[1], task, label: "signal-present" },
    { language: locale.split("/")[0], variant: locale.split("/")[1], task, label: "signal-absent" }
  ]);
}

test("requires both classes for every task in every exact target locale", () => {
  const report = assessNarrativeHumanGoldLocaleCoverage(
    [...rowsFor("es/es"), ...rowsFor("pt/pt-BR")], locales, tasks
  );
  assert.equal(report.complete, true);
  assert.equal(report.coveredLocaleCount, 2);
  assert.deepEqual(report.missingLocales, []);
  assert.deepEqual(report.missingLocaleTaskClasses, []);
});

test("does not let global task support hide a locale with missing positive examples", () => {
  const rows = [...rowsFor("es/es"), ...rowsFor("pt/pt-BR")]
    .filter(row => !(row.language === "pt" && row.task === "causal" && row.label === "signal-present"));
  const report = assessNarrativeHumanGoldLocaleCoverage(rows, locales, tasks);
  assert.equal(report.complete, false);
  assert.equal(report.coveredLocaleCount, 1);
  assert.deepEqual(report.missingLocales, ["pt/pt-BR"]);
  assert.ok(report.missingLocaleTaskClasses.includes("pt/pt-BR|causal"));
});

test("rejects gold examples outside the exact target locale catalog", () => {
  assert.throws(() => assessNarrativeHumanGoldLocaleCoverage(
    [{ language: "es", variant: "es-MX", task: "character", label: "signal-present" }],
    locales, tasks
  ), /outside the exact target catalog/);
});
