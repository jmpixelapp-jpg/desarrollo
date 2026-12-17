import test from "node:test";
import assert from "node:assert/strict";
import { createData30NativeSubwordPairedReport } from "../scripts/data30-native-subword-paired-report.mjs";

const languages = Array.from({length:30}, (_, index) => "l" + String(index).padStart(2,"0"));
const variants = Array.from({length:97}, (_, index) => "v" + String(index).padStart(3,"0"));
const OWNED = "AREA2-DATA30-ORIGINAL-WRITTEN-CORPUS";
const EXTERNAL = "tatoeba-cc0";

function fixture(options = {}) {
  const heldOutDocuments = variants.map((variant, index) => ({
    documentId: "heldout-" + index,
    language: languages[index % languages.length],
    variant,
    split: "test",
    text: "Held-out text " + index
  }));
  const trainingDocuments = [
    {documentId:"owned-1",language:"en",variant:"en",split:"train",sourceId:OWNED,text:"owned train text"},
    {documentId:"external-1",language:"en",variant:"en",split:"train",sourceId:EXTERNAL,
      sourceVersion:"2026-12-17",sourceLicense:"cc0-1.0",text:"external train text"}
  ];
  const consumption = () => ({
    samples:100,
    samplesBySource:{[OWNED]:60,[EXTERNAL]:40},
    samplesByLanguageAndSource:{
      ["en|" + OWNED]:30,["es|" + OWNED]:30,
      ["en|" + EXTERNAL]:20,["es|" + EXTERNAL]:20
    },
    completedEpochs:3,resumedFromEpoch:0,checkpointFingerprint:"c".repeat(64)
  });
  const metrics = (keys,bits) => Object.fromEntries(keys.map(key => [key,{
    bitsPerByte:bits,perplexity:Math.exp(bits),samples:10
  }]));
  const mlp = {architecture:"test-mlp-v1",version:"mlp-v1",training:consumption()};
  const transformer = {architecture:"test-transformer-v1",version:"transformer-v1",training:consumption()};
  const input = {
    heldOutDocuments,trainingDocuments,tokenizerVersion:"bpe-test-v1",mlp,transformer,
    mlpEvaluation:{bitsPerByte:5.1,perplexity:Math.exp(5.1),samples:970},
    mlpByLanguage:metrics(languages,5.1),mlpByVariant:metrics(variants,5.1),
    transformerEvaluation:{bitsPerByte:5.3,perplexity:Math.exp(5.3),samples:970},
    transformerByLanguage:metrics(languages,5.3),transformerByVariant:metrics(variants,5.3)
  };
  if (options.mutate) options.mutate(input);
  return input;
}

test("native DATA-30 BPE paired report fingerprints project-owned held-out docs and both optimizers", () => {
  const report = createData30NativeSubwordPairedReport(fixture());
  assert.equal(report.evaluationIdentity.testDocuments,97);
  assert.match(report.evaluationIdentity.testSplitFingerprint,/^[a-f0-9]{64}$/u);
  assert.equal(report.status,"experimental-trained-owned-original-corpus-plus-approved-external-train-only");
  assert.equal(report.externalTrainingData.split,"train-only");
  assert.equal(report.heldOutEvaluation.externalExamplesUsed,0);
  assert.equal(report.optimizerConsumption.mlp.samplesBySource[EXTERNAL],40);
  assert.equal(report.optimizerConsumption.transformer.samplesBySource[EXTERNAL],40);
  assert.equal(report.training.externalDocuments,1);
});

test("native DATA-30 BPE report distinguishes admitted documents that reached neither optimizer", () => {
  const report = createData30NativeSubwordPairedReport(fixture({
    mutate(input) {
      input.trainingDocuments.push({documentId:"optional-1",language:"hi",variant:"hi",split:"train",
        sourceId:"optional-source",sourceVersion:"v1",sourceLicense:"cc-by-4.0",text:"optional"});
    }
  }));
  assert.deepEqual(report.training.notConsumedByEitherOptimizer,[
    {sourceId:"optional-source",trainingDocuments:1}
  ]);
  assert.equal(report.externalTrainingData.sources.length,1);
});

test("native DATA-30 BPE report rejects an external source consumed by only one optimizer", () => {
  assert.throws(() => createData30NativeSubwordPairedReport(fixture({
    mutate(input) {
      delete input.transformer.training.samplesBySource[EXTERNAL];
      delete input.transformer.training.samplesByLanguageAndSource["en|" + EXTERNAL];
      delete input.transformer.training.samplesByLanguageAndSource["es|" + EXTERNAL];
      input.transformer.training.samples=60;
    }
  })),/not consumed by both BPE optimizers/u);
});

test("native DATA-30 BPE report rejects source receipts that do not reconcile", () => {
  assert.throws(() => createData30NativeSubwordPairedReport(fixture({
    mutate(input) { input.mlp.training.samplesByLanguageAndSource["en|" + EXTERNAL]=19; }
  })),/do not reconcile/u);
});

test("native DATA-30 BPE report retains multiple legitimate licenses within one source release", () => {
  const report=createData30NativeSubwordPairedReport(fixture({
    mutate(input) {
      input.trainingDocuments.push({
        documentId:"external-2",language:"de",variant:"de",split:"train",
        sourceId:EXTERNAL,sourceVersion:"2026-12-17",sourceLicense:"cc-by-4.0",text:"second source work"
      });
    }
  }));
  assert.deepEqual(report.externalTrainingData.sources[0].licenses,["cc-by-4.0","cc0-1.0"]);
  assert.equal(report.externalTrainingData.sources[0].license,"cc-by-4.0 + cc0-1.0");
});

test("native DATA-30 BPE report rejects non-train rows and unlicensed external source metadata", () => {
  assert.throws(() => createData30NativeSubwordPairedReport(fixture({
    mutate(input) { input.trainingDocuments[1].split="test"; }
  })),/train-only row/u);
  assert.throws(() => createData30NativeSubwordPairedReport(fixture({
    mutate(input) { delete input.trainingDocuments[1].sourceLicense; }
  })),/complete per-document license receipt/u);
});

test("native DATA-30 BPE report fingerprints text, locale tags and document IDs", () => {
  const baseline=createData30NativeSubwordPairedReport(fixture());
  const candidate=createData30NativeSubwordPairedReport(fixture({
    mutate(input) { input.heldOutDocuments[0].text += " changed"; }
  }));
  assert.notEqual(baseline.evaluationIdentity.testSplitFingerprint,
    candidate.evaluationIdentity.testSplitFingerprint);
});
