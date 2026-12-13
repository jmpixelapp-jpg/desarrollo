import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import {
  DEFAULT_UNION_REGISTRY,
  DEFAULT_UNION_REPORT,
  summarizeExternalCorpusUnionCoverage
} from "../scripts/audit-external-corpus-union-coverage.mjs";

async function loadInputs() {
  const [registryText, reportText] = await Promise.all([
    readFile(DEFAULT_UNION_REGISTRY, "utf8"),
    readFile(DEFAULT_UNION_REPORT, "utf8")
  ]);
  return { registry: JSON.parse(registryText), report: JSON.parse(reportText) };
}

test("validates the real MASSIVE + Tatoeba union across all 30 base languages without claiming 97 variants", async () => {
  const inputs = await loadInputs();
  const summary = summarizeExternalCorpusUnionCoverage(inputs);
  assert.equal(summary.targetBaseLanguageCount, 30);
  assert.equal(summary.representedBaseLanguageCount, 30);
  assert.deepEqual(summary.missingBaseLanguages, []);
  assert.equal(summary.massiveIntentBaseLanguageCount, 28);
  assert.equal(summary.massiveExactLocaleCount, 29);
  assert.equal(summary.massiveSlotHeadTypeCount, 55);
  assert.ok(summary.massiveSlotHeadTestMicroF1 > 0);
  assert.equal(summary.massiveSlotHeadSupervisionLocalesBySplit.train, 29);
  assert.equal(summary.massiveSlotHeadSupervisionLocalesBySplit.validation, 29);
  assert.equal(summary.massiveSlotHeadSupervisionLocalesBySplit.test, 29);
  assert.equal(summary.tatoebaRepresentedBaseLanguageCount, 20);
  assert.equal(summary.targetVariantCount, 97);
  assert.equal(summary.variantCoverage97Proven, false);
  assert.equal(summary.narrativeTrainingCoverageProven, false);
});

test("rejects a MASSIVE locale with zero real examples", async () => {
  const inputs = await loadInputs();
  const broken = structuredClone(inputs.registry);
  const source = broken.sources.find(item => item.datasetId === "amazon-massive");
  source.lastImport.recordsByLocale["id-ID"] = 0;
  assert.throws(
    () => summarizeExternalCorpusUnionCoverage({ ...inputs, registry: broken }),
    /locales MASSIVE carecen de ejemplos reales/u
  );
});

test("rejects a report that turns base-language presence into 97-variant coverage", async () => {
  const inputs = await loadInputs();
  const broken = structuredClone(inputs.report);
  broken.interpretation.variantCoverage97Proven = true;
  assert.throws(
    () => summarizeExternalCorpusUnionCoverage({ ...inputs, report: broken }),
    /separar explícitamente la cobertura de 97 variantes/u
  );
});

test("rejects a MASSIVE slot head without held-out 29-locale supervision evidence", async () => {
  const inputs = await loadInputs();
  const broken = structuredClone(inputs.registry);
  const source = broken.sources.find(item => item.datasetId === "amazon-massive");
  source.lastImport.neuralTraining.slotHead.supervisionLocalesBySplit.test = 28;
  assert.throws(
    () => summarizeExternalCorpusUnionCoverage(inputs = { ...inputs, registry: broken }),
    /evidencia completa en train\/validation\/test para los 29 locales/u
  );
});

test("rejects a MASSIVE slot head whose test set was used for optimization", async () => {
  const inputs = await loadInputs();
  const broken = structuredClone(inputs.registry);
  const source = broken.sources.find(item => item.datasetId === "amazon-massive");
  source.lastImport.neuralTraining.slotHead.testSetUsedForOptimization = true;
  assert.throws(
    () => summarizeExternalCorpusUnionCoverage({ ...inputs, registry: broken }),
    /evidencia completa en train\/validation\/test para los 29 locales/u
  );
});

test("rejects a registry that claims the slot head was not trained", async () => {
  const inputs = await loadInputs();
  const broken = structuredClone(inputs.registry);
  const source = broken.sources.find(item => item.datasetId === "amazon-massive");
  source.lastImport.neuralTraining.slotHeadTrained = false;
  assert.throws(
    () => summarizeExternalCorpusUnionCoverage({ ...inputs, registry: broken }),
    /salvaguardas de entrenamiento/u
  );
});
