import test from "node:test";
import assert from "node:assert/strict";
import { createNeuralTrainingEpochEvent } from "../scripts/neural-training-progress.mjs";

test("DATA-30 epoch telemetry accepts the first completed epoch checkpoint", () => {
  assert.deepEqual(createNeuralTrainingEpochEvent("bpe-mlp", {
    nextEpoch: 1,
    checkpointId: "bpe-mlp-selected",
    modelType: "data30-neural-subword-language-model"
  }), {
    event: "data30-training-epoch",
    phase: "bpe-mlp",
    completedEpoch: 1,
    nextEpoch: 2,
    checkpointSaved: true,
    checkpointId: "bpe-mlp-selected",
    modelType: "data30-neural-subword-language-model"
  });
});

test("DATA-30 epoch telemetry reports subsequent completed epochs", () => {
  const event = createNeuralTrainingEpochEvent("character-baseline", { nextEpoch: 3 });
  assert.equal(event.completedEpoch, 3);
  assert.equal(event.nextEpoch, 4);
  assert.equal(event.checkpointSaved, true);
});

test("DATA-30 epoch telemetry rejects invalid checkpoints and unsafe phase identifiers", () => {
  for (const checkpoint of [null, {}, { nextEpoch: 0 }, { nextEpoch: -1 }, { nextEpoch: 1.5 }, { nextEpoch: Number.MAX_SAFE_INTEGER + 1 }]) {
    assert.throws(() => createNeuralTrainingEpochEvent("bpe-mlp", checkpoint), /completed epoch checkpoint/u);
  }
  assert.throws(() => createNeuralTrainingEpochEvent("../outside", { nextEpoch: 1 }), /safe phase identifier/u);
  assert.throws(() => createNeuralTrainingEpochEvent("bpe-mlp", { nextEpoch: 1, checkpointId: "../outside" }), /invalid checkpoint identifier/u);
});
