import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";

const runner = await readFile(new URL("../scripts/train-data30-native-wikisource-subword.mjs", import.meta.url), "utf8");
const wrapper = await readFile(new URL("../scripts/train-wikisource-native-multisource.mjs", import.meta.url), "utf8");

test("Wikisource training is routed to the independent Area 2 BPE MLP and Transformer", () => {
  assert.equal(runner.includes("../../3/"), false);
  assert.equal(runner.includes("COMPRENSION30_"), false);
  assert.match(runner, /admitNativeWikisourceTrainingRecords/u);
  assert.match(runner, /DATA30_WIKISOURCE_PREPARED/u);
  assert.match(runner, /DATA30_WIKISOURCE_MANIFEST/u);
  assert.match(runner, /trainNeuralSubwordLanguageModel/u);
  assert.match(runner, /trainNeuralSubwordTransformer/u);
  assert.match(runner, /samplesBySource\?\.\["wikimedia-wikisource"\]/u);
  assert.match(runner, /textQualityStatusByAdmittedDocument: wikisourceAdmission\.metadata\.textQualityStatusByAdmittedDocument/u);
  assert.match(runner, /excludedByTextQualityStatus: wikisourceAdmission\.metadata\.excludedByTextQualityStatus/u);
  assert.match(runner, /allowedTextQualityStatuses: wikisourceAdmission\.metadata\.allowedTextQualityStatuses/u);
  assert.match(runner, /if \(!wikisourcePreparedPath\) throw error/u);
  assert.match(runner, /externalTrain = \[\]/u);
  assert.match(runner, /externalTrain\.length \+ wikisourceTrain\.length > 0/u);
});

test("Wikisource records preserve revision/license provenance and stay train-only", () => {
  assert.match(runner, /row\.sourceVersion === manifest\.datasetVersion/u);
  assert.match(runner, /row\.sourceLicense\)/u);
  assert.match(runner, /wikisourceAdmission\?\.documents/u);
  assert.match(runner, /split === "train"/u);
  assert.match(runner, /project-owned-test-split-only/u);
  assert.match(runner, /externalExamplesUsed: 0/u);\n  assert.match(runner, /project-owned-test-split-only/u);
  assert.match(runner, /comprehensionProven: false/u);
  assert.match(runner, /productionEligible: false/u);
});

test("Wikisource entrypoint invokes only the native DATA-30 subword trainer", () => {
  assert.match(wrapper, /train-data30-native-wikisource-subword\.mjs/u);
  assert.equal(wrapper.includes("train-neural-character-language-model.mjs"), false);
  assert.equal(wrapper.includes("COMPRENSION30_"), false);
});
