import test from "node:test";
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { createData30NativeSubwordPairedReport } from "../scripts/data30-native-subword-paired-report.mjs";

const languages = Array.from({length:30}, (_, index) => "l" + String(index).padStart(2,"0"));
const variants = Array.from({length:97}, (_, index) => "v" + String(index).padStart(3,"0"));
const OWNED = "AREA2-DATA30-ORIGINAL-WRITTEN-CORPUS";
const EXTERNAL = "tatoeba-cc0";

function createTrainingProfile() {
  const profile = {
    experimentId: "native-paired-test",
    model: {
      embeddingSize: 8,
      hiddenSize: 16,
      contextLength: 4,
      epochs: 3,
      maxSamples: 1000,
      perDocumentLimit: 20,
      perLocaleSampleLimit: 48,
      perExternalLocaleSampleLimit: 256,
      perLanguageSampleLimit: 120
    },
    tokenizer: { maxVocabulary: 768, maxMergeOperations: 128, minPairFrequency: 2 },
    dataSelection: { tokenizerDocumentsPerLanguage: 48, subwordTrainingDocumentCapPerLanguage: 0 },
    optimizer: { mlpSeed: 30121511, transformerSeed: 30121512, balanceSourceFamilies: true },
    mlpLearningRate: 0.025,
    transformerLearningRate: 0.015,
    transformerGradientClipNorm: 15
  };
  return {
    ...profile,
    profileFingerprint: createHash("sha256").update(JSON.stringify(profile), "utf8").digest("hex")
  };
}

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
  const metrics = (keys,bits,field) => Object.fromEntries(keys.map(key => {
    const documents = heldOutDocuments.filter(row => row[field] === key).length;
    return [key,{
      bitsPerByte:bits,perplexity:Math.exp(bits),samples:10,
      documents,samplesPerDocument:10/documents,sampleLimit:128
    }];
  }));
  const mlp = {architecture:"test-mlp-v1",version:"mlp-v1",training:consumption()};
  const transformer = {architecture:"test-transformer-v1",version:"transformer-v1",training:consumption()};
  const input = {
    heldOutDocuments,trainingDocuments,tokenizerVersion:"bpe-test-v1",trainingProfile:createTrainingProfile(),mlp,transformer,
    mlpEvaluation:{bitsPerByte:5.1,perplexity:Math.exp(5.1),samples:970},
    mlpByLanguage:metrics(languages,5.1,"language"),mlpByVariant:metrics(variants,5.1,"variant"),
    transformerEvaluation:{bitsPerByte:5.3,perplexity:Math.exp(5.3),samples:970},
    transformerByLanguage:metrics(languages,5.3,"language"),transformerByVariant:metrics(variants,5.3,"variant")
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

test("native DATA-30 BPE paired report fingerprints the complete effective training profile", () => {
  const report = createData30NativeSubwordPairedReport(fixture());
  assert.equal(report.trainingProfile.experimentId, "native-paired-test");
  assert.match(report.trainingProfile.profileFingerprint, /^[a-f0-9]{64}$/u);
  assert.equal(report.trainingProfile.model.maxSamples, 1000);
  assert.equal(report.trainingProfile.model.perExternalLocaleSampleLimit, 256);
  assert.equal(report.trainingProfile.tokenizer.maxVocabulary, 768);
  assert.equal(report.trainingProfile.optimizer.mlpSeed, 30121511);
  assert.equal(report.trainingProfile.mlpLearningRate, 0.025);
  assert.equal(report.trainingProfile.transformerLearningRate, 0.015);
  assert.equal(report.trainingProfile.transformerGradientClipNorm, 15);
});

test("native DATA-30 BPE paired report rejects a training-profile fingerprint that does not match its settings", () => {
  assert.throws(() => createData30NativeSubwordPairedReport(fixture({
    mutate(input) { input.trainingProfile.profileFingerprint = "0".repeat(64); }
  })), /training profile fingerprint does not match/u);
});

test("native DATA-30 BPE paired report rejects unsupported tokenizer settings", () => {
  assert.throws(() => createData30NativeSubwordPairedReport(fixture({
    mutate(input) { input.trainingProfile.tokenizer.maxVocabulary = 12000; }
  })), /invalid tokenizer setting: maxVocabulary/u);
});

test("native DATA-30 BPE paired report rejects changed optimizer seeds or family policy", () => {
  assert.throws(() => createData30NativeSubwordPairedReport(fixture({
    mutate(input) { input.trainingProfile.optimizer.mlpSeed += 1; }
  })), /training profile fingerprint does not match/u);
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

test("native DATA-30 BPE paired report rejects inconsistent grouped evaluation depth receipts", () => {
  assert.throws(() => createData30NativeSubwordPairedReport(fixture({
    mutate(input) {
      input.transformerByLanguage[languages[0]].samplesPerDocument = 999;
    }
  })), /invalid document-depth receipt/u);
  assert.throws(() => createData30NativeSubwordPairedReport(fixture({
    mutate(input) {
      delete input.mlpByVariant[variants[0]].documents;
    }
  })), /invalid document-depth receipt/u);
});

test("native DATA-30 BPE paired report binds locale groups and document counts to held-out identity", () => {
  assert.throws(() => createData30NativeSubwordPairedReport(fixture({
    mutate(input) {
      input.mlpByLanguage[languages[0]].documents += 1;
      input.mlpByLanguage[languages[0]].samplesPerDocument =
        input.mlpByLanguage[languages[0]].samples / input.mlpByLanguage[languages[0]].documents;
    }
  })), /invalid document-depth receipt/u);
  assert.throws(() => createData30NativeSubwordPairedReport(fixture({
    mutate(input) {
      const original = input.transformerByVariant[variants[0]];
      delete input.transformerByVariant[variants[0]];
      input.transformerByVariant["wrong-locale-tag"] = original;
    }
  })), /metric keys do not match the exact held-out split/u);
});

test("native DATA-30 BPE paired report rejects training document IDs reused by the held-out split", () => {
  assert.throws(() => createData30NativeSubwordPairedReport(fixture({
    mutate(input) { input.trainingDocuments[0].documentId = input.heldOutDocuments[0].documentId; }
  })), /document IDs must be disjoint from the held-out test split/u);
});

test("native DATA-30 BPE paired report rejects normalized train/test text leakage", () => {
  assert.throws(() => createData30NativeSubwordPairedReport(fixture({
    mutate(input) {
      input.heldOutDocuments[0].text = "Café — texto retenido";
      input.trainingDocuments[0].language = input.heldOutDocuments[0].language;
      input.trainingDocuments[0].variant = input.heldOutDocuments[0].variant;
      input.trainingDocuments[0].text = "Cafe\u0301 — texto retenido";
    }
  })), /content-disjoint from the held-out test split/u);
});

test("native DATA-30 BPE paired report permits identical normalized text across different base languages", () => {
  const report = createData30NativeSubwordPairedReport(fixture({
    mutate(input) {
      input.trainingDocuments[1].language = "fr";
      input.trainingDocuments[1].variant = "fr";
      input.trainingDocuments[1].text = input.trainingDocuments[0].text;
      input.heldOutDocuments[1].text = input.heldOutDocuments[0].text;
    }
  }));
  assert.equal(report.training.documents, 2);
  assert.equal(report.evaluationIdentity.testDocuments, 97);
});

test("native DATA-30 BPE paired report rejects duplicate normalized documents in its training feed", () => {
  assert.throws(() => createData30NativeSubwordPairedReport(fixture({
    mutate(input) {
      input.trainingDocuments.push({
        ...input.trainingDocuments[0],
        documentId: "owned-duplicate",
        text: input.trainingDocuments[0].text.normalize("NFD")
      });
    }
  })), /duplicate NFC-normalized document text/u);
});

test("native DATA-30 BPE paired report rejects NFKC, case and whitespace-equivalent train/test text", () => {
  assert.throws(() => createData30NativeSubwordPairedReport(fixture({
    mutate(input) {
      input.heldOutDocuments[0].text = "ＡＢＣ   Café\r\n  texto retenido";
      input.trainingDocuments[0].language = input.heldOutDocuments[0].language;
      input.trainingDocuments[0].variant = input.heldOutDocuments[0].variant;
      input.trainingDocuments[0].text = "abc café texto retenido";
    }
  })), /after NFKC, case and whitespace normalization/u);
});

test("native DATA-30 BPE paired report rejects duplicate normalized text inside held-out evaluation", () => {
  assert.throws(() => createData30NativeSubwordPairedReport(fixture({
    mutate(input) {
      input.heldOutDocuments[1].language = input.heldOutDocuments[0].language;
      input.heldOutDocuments[1].text = input.heldOutDocuments[0].text.normalize("NFKC").toUpperCase();
    }
  })), /held-out split must not contain duplicate normalized document text/u);
});

test("native DATA-30 BPE paired report rejects whitespace-only train and held-out text", () => {
  assert.throws(() => createData30NativeSubwordPairedReport(fixture({
    mutate(input) { input.trainingDocuments[0].text = "  \n  "; }
  })), /training documents must contain non-whitespace comparison text/u);
  assert.throws(() => createData30NativeSubwordPairedReport(fixture({
    mutate(input) { input.heldOutDocuments[0].text = "  \t "; }
  })), /non-whitespace comparison text/u);
});

function refreshTrainingProfileFingerprint(profile) {
  const { profileFingerprint: _previousFingerprint, ...settings } = profile;
  profile.profileFingerprint = createHash("sha256")
    .update(JSON.stringify(settings), "utf8")
    .digest("hex");
}

test("native DATA-30 BPE paired report fingerprints and bounds Transformer gradient clipping", () => {
  for (const clipNorm of [12.5, 15, 16]) {
    const report = createData30NativeSubwordPairedReport(fixture({
      mutate(input) {
        input.trainingProfile.transformerGradientClipNorm = clipNorm;
        refreshTrainingProfileFingerprint(input.trainingProfile);
      }
    }));
    assert.equal(report.trainingProfile.transformerGradientClipNorm, clipNorm);
  }
  for (const invalidClipNorm of [0, 100.01, "15"]) {
    assert.throws(() => createData30NativeSubwordPairedReport(fixture({
      mutate(input) {
        input.trainingProfile.transformerGradientClipNorm = invalidClipNorm;
        refreshTrainingProfileFingerprint(input.trainingProfile);
      }
    })), /unsupported settings or learning rates/u);
  }
});

test("native DATA-30 BPE paired report accepts both external locale sample-limit boundaries", () => {
  for (const limit of [1, 1000]) {
    const report = createData30NativeSubwordPairedReport(fixture({
      mutate(input) {
        input.trainingProfile.model.perExternalLocaleSampleLimit = limit;
        refreshTrainingProfileFingerprint(input.trainingProfile);
      }
    }));
    assert.equal(report.trainingProfile.model.perExternalLocaleSampleLimit, limit);
  }
});

test("native DATA-30 BPE paired report rejects out-of-range and non-integer external locale sample limits", () => {
  for (const invalidLimit of [0, 1001, 1.5, "256"]) {
    assert.throws(() => createData30NativeSubwordPairedReport(fixture({
      mutate(input) {
        input.trainingProfile.model.perExternalLocaleSampleLimit = invalidLimit;
        refreshTrainingProfileFingerprint(input.trainingProfile);
      }
    })), /invalid model setting: perExternalLocaleSampleLimit/u);
  }
});
