import test from "node:test";
import assert from "node:assert/strict";
import { summarizeNarrativeWeakSupervisionCoverage } from "../scripts/narrative-neural-supervision-coverage.mjs";

function example(task, language, variant, label, split) {
  return {
    task, language, variant, label,
    provenance: { origin: "project-original", split }
  };
}

test("reports evaluation-positive locale pairs without independent training support", () => {
  const report = summarizeNarrativeWeakSupervisionCoverage({
    training: [
      example("memory", "en", "en", "signal-present", "train"),
      example("memory", "en", "en", "signal-absent", "train")
    ],
    calibration: [
      example("memory", "en", "en", "signal-present", "calibration")
    ],
    evaluation: [
      example("memory", "en", "en", "signal-present", "test"),
      example("memory", "fr", "fr-CA", "signal-present", "test"),
      example("memory", "fr", "fr-FR", "signal-present", "test")
    ]
  });
  assert.equal(report.scope, "independent-project-original-source-examples");
  assert.equal(report.derivedWindowsIncluded, false);
  assert.deepEqual(report.byTask.memory.evaluationPositivePairsWithoutTrainingPositiveSupport,
    ["fr/fr-CA", "fr/fr-FR"]);
  assert.equal(report.byTask.memory.evaluationPositiveExamplesWithoutTrainingPositiveSupport, 2);
  assert.equal(report.byTask.memory.trainingPositiveExamples, 1);
});

test("rejects examples whose provenance split or origin is not DATA-77 project-original", () => {
  assert.throws(() => summarizeNarrativeWeakSupervisionCoverage({
    training: [example("causal", "en", "en", "signal-present", "calibration")],
    calibration: [example("causal", "en", "en", "signal-present", "calibration")],
    evaluation: [example("causal", "en", "en", "signal-present", "test")]
  }), /partición y etiqueta válidas/u);
  const invalid = example("memory", "en", "en", "signal-present", "train");
  invalid.provenance.origin = "external-corpus";
  assert.throws(() => summarizeNarrativeWeakSupervisionCoverage({
    training: [invalid], calibration: [example("memory", "en", "en", "signal-present", "calibration")],
    evaluation: [example("memory", "en", "en", "signal-present", "test")]
  }), /partición y etiqueta válidas/u);
});
