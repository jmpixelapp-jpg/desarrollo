import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { resolveData30NativeTrainingConfig } from "../scripts/data30-native-training-config.mjs";

const legacyTrainer = await readFile(
  new URL("../scripts/train-neural-character-language-model.mjs", import.meta.url), "utf8"
);
const nativeTrainer = await readFile(
  new URL("../scripts/train-data30-native-wikisource-subword.mjs", import.meta.url), "utf8"
);

function resolveLegacyBpeProfile() {
  return resolveData30NativeTrainingConfig({
    DATA30_NATIVE_EXPERIMENT_ID: "data30-bpe-multisource-v1",
    DATA30_NATIVE_PER_EXTERNAL_LOCALE_SAMPLE_LIMIT: "512"
  }, {
    model: {
      embeddingSize: 8,
      hiddenSize: 16,
      contextLength: 4,
      epochs: 3,
      maxSamples: 48000,
      perDocumentLimit: 64,
      perLocaleSampleLimit: 1600,
      perLanguageSampleLimit: 1600
    },
    tokenizer: {
      maxVocabulary: 4096,
      maxMergeOperations: 256,
      minPairFrequency: 2
    },
    dataSelection: {
      tokenizerDocumentsPerLanguage: 192,
      subwordTrainingDocumentCapPerLanguage: 512
    },
    optimizer: {
      mlpSeed: 30121026,
      transformerSeed: 30121026,
      balanceSourceFamilies: true
    },
    mlpLearningRate: 0.025,
    transformerLearningRate: 0.015,
    transformerGradientClipNorm: 12.5
  });
}

test("native external per-locale quota has a safe default and rejects values above the contract", () => {
  assert.equal(resolveData30NativeTrainingConfig({}, {}).model.perExternalLocaleSampleLimit, 256);
  assert.equal(resolveData30NativeTrainingConfig({
    DATA30_NATIVE_PER_EXTERNAL_LOCALE_SAMPLE_LIMIT: "512"
  }, {}).model.perExternalLocaleSampleLimit, 512);
  assert.throws(() => resolveData30NativeTrainingConfig({
    DATA30_NATIVE_PER_EXTERNAL_LOCALE_SAMPLE_LIMIT: "1001"
  }, {}), /entre 1 y 1000/u);
  assert.throws(() => resolveData30NativeTrainingConfig({
    DATA30_NATIVE_PER_EXTERNAL_LOCALE_SAMPLE_LIMIT: "512.5"
  }, {}), /entre 1 y 1000/u);
});

test("native Transformer clipping has a measured default and a bounded override", () => {
  const defaults = resolveData30NativeTrainingConfig({}, {});
  assert.equal(defaults.transformerGradientClipNorm, 15);
  assert.equal(defaults.profileFingerprint.length, 64);
  assert.equal(resolveData30NativeTrainingConfig({
    DATA30_NATIVE_TRANSFORMER_GRADIENT_CLIP_NORM: "15"
  }, {}).profileFingerprint, defaults.profileFingerprint);
  assert.equal(resolveData30NativeTrainingConfig({
    DATA30_NATIVE_TRANSFORMER_GRADIENT_CLIP_NORM: "12.5"
  }, {}).transformerGradientClipNorm, 12.5);
  assert.throws(() => resolveData30NativeTrainingConfig({
    DATA30_NATIVE_TRANSFORMER_GRADIENT_CLIP_NORM: "0"
  }, {}), /entre 0.000001 y 100/u);
  assert.throws(() => resolveData30NativeTrainingConfig({
    DATA30_NATIVE_TRANSFORMER_GRADIENT_CLIP_NORM: "100.5"
  }, {}), /entre 0.000001 y 100/u);
});

test("real external-feed BPE pipeline fingerprints its complete effective profile", () => {
  const profile = resolveLegacyBpeProfile();
  assert.equal(profile.experimentId, "data30-bpe-multisource-v1");
  assert.deepEqual(profile.model, {
    embeddingSize: 8,
    hiddenSize: 16,
    contextLength: 4,
    epochs: 3,
    maxSamples: 48000,
    perDocumentLimit: 64,
    perLocaleSampleLimit: 1600,
    perExternalLocaleSampleLimit: 512,
    perLanguageSampleLimit: 1600
  });
  assert.deepEqual(profile.tokenizer, {
    maxVocabulary: 4096,
    maxMergeOperations: 256,
    minPairFrequency: 2
  });
  assert.deepEqual(profile.dataSelection, {
    tokenizerDocumentsPerLanguage: 192,
    subwordTrainingDocumentCapPerLanguage: 512
  });
  assert.deepEqual(profile.optimizer, {
    mlpSeed: 30121026,
    transformerSeed: 30121026,
    balanceSourceFamilies: true
  });
  assert.equal(profile.mlpLearningRate, 0.025);
  assert.equal(profile.transformerLearningRate, 0.015);
  assert.equal(profile.transformerGradientClipNorm, 12.5);
  assert.match(profile.profileFingerprint, /^[a-f0-9]{64}$/u);
});

test("the BPE tokenizer, selected train feed and both optimizers consume the same resolved profile", () => {
  const profile = resolveLegacyBpeProfile();
  assert.ok(legacyTrainer.includes("const nativeBpeTrainingConfig = resolveData30NativeTrainingConfig("));
  assert.ok(legacyTrainer.includes("maxPerLanguage: nativeBpeTrainingConfig.dataSelection.tokenizerDocumentsPerLanguage"));
  assert.ok(legacyTrainer.includes("const tokenizerConfig = nativeBpeTrainingConfig.tokenizer;"));
  assert.ok(legacyTrainer.includes("nativeBpeTrainingConfig.dataSelection.subwordTrainingDocumentCapPerLanguage"));
  assert.ok(legacyTrainer.includes("...nativeBpeTrainingConfig.model"));
  assert.ok(legacyTrainer.includes("seed: nativeBpeTrainingConfig.optimizer.mlpSeed"));
  assert.ok(legacyTrainer.includes("seed: nativeBpeTrainingConfig.optimizer.transformerSeed"));
  assert.ok(legacyTrainer.includes("trainingProfile: nativeBpeTrainingConfig"));
  assert.ok(legacyTrainer.includes("data30NativeSubwordPairedRun.trainingProfile?.profileFingerprint"));
  assert.ok(legacyTrainer.includes("nativeBpeTrainingProfileFingerprint: nativeBpeTrainingConfig.profileFingerprint"));
  assert.ok(legacyTrainer.includes("profileFingerprint: nativeBpeTrainingConfig.profileFingerprint"));
  assert.ok(legacyTrainer.includes("checkpointId: subwordCheckpointId"));
  assert.ok(legacyTrainer.includes("checkpointId: transformerCheckpointId"));
  assert.ok(legacyTrainer.includes("bpeProfileCheckpointSuffix"));
  assert.equal(profile.dataSelection.tokenizerDocumentsPerLanguage, 192);
});

test("standalone native runner applies the same profile-controlled document-selection controls", () => {
  assert.ok(nativeTrainer.includes(
    "nativeTrainingConfig.dataSelection.tokenizerDocumentsPerLanguage"
  ));
  assert.ok(nativeTrainer.includes(
    "nativeTrainingConfig.dataSelection.subwordTrainingDocumentCapPerLanguage"
  ));
  assert.ok(nativeTrainer.includes("trainingDocuments: optimizerTrainingDocuments"));
  assert.ok(nativeTrainer.includes("gradientClipNorm: nativeTrainingConfig.transformerGradientClipNorm"));
  assert.ok(legacyTrainer.includes("gradientClipNorm: nativeBpeTrainingConfig.transformerGradientClipNorm"));
  assert.ok(nativeTrainer.includes("trainingProfile: nativeTrainingConfig"));
});
