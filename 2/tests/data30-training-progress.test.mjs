import test from "node:test";
import assert from "node:assert/strict";
import {
  buildTrainingEpochProgress,
  buildTrainingStageProgress,
  reportTrainingEpoch,
  reportTrainingEpochSafely,
  reportTrainingStage
} from "../scripts/data30-training-progress.mjs";

test("records the first completed epoch only after a valid checkpoint", () => {
  assert.deepEqual(buildTrainingEpochProgress("bpe-mlp", { nextEpoch: 1 }), {
    event: "data30-training-epoch", phase: "bpe-mlp", completedEpoch: 1, checkpointSaved: true
  });
  assert.throws(() => buildTrainingEpochProgress("bpe-mlp", { nextEpoch: 0 }), /checkpoint/u);
  assert.throws(() => buildTrainingEpochProgress("", { nextEpoch: 1 }), /phase/u);
});

test("stage summaries expose non-negative counters and omit malformed values", () => {
  assert.deepEqual(buildTrainingStageProgress("transformer", {
    documents: 12, samples: 0, completedEpochs: 3, privateText: "must-not-leak"
  }), {
    event: "data30-training-stage-complete", phase: "transformer",
    documents: 12, samples: 0, completedEpochs: 3
  });
  assert.deepEqual(buildTrainingStageProgress("transformer", {
    documents: -1, samples: "4", completedEpochs: null, lossByEpoch: [1.2, 0.9]
  }), {
    event: "data30-training-stage-complete", phase: "transformer",
    documents: null, samples: null, completedEpochs: 2
  });
});

test("reporters emit machine-readable JSON and return the same privacy-safe event", () => {
  const original = console.log;
  const lines = [];
  console.log = value => lines.push(value);
  try {
    const epoch = reportTrainingEpoch("bpe-mlp", { nextEpoch: 2 });
    const stage = reportTrainingStage("bpe-mlp", { documents: 2, samples: 10, completedEpochs: 2 });
    assert.deepEqual(JSON.parse(lines[0]), epoch);
    assert.deepEqual(JSON.parse(lines[1]), stage);
    assert.equal(JSON.stringify(stage).includes("privateText"), false);
  } finally {
    console.log = original;
  }
});


test("invalid progress metadata warns safely without aborting the training caller", () => {
  const original = console.log;
  const lines = [];
  console.log = value => lines.push(value);
  try {
    const result = reportTrainingEpochSafely("bpe-mlp", { nextEpoch: 0, secret: "must-not-leak" });
    assert.equal(result, null);
    assert.deepEqual(JSON.parse(lines[0]), {
      event: "data30-training-progress-warning",
      phase: "bpe-mlp",
      reason: "invalid-checkpoint-progress-metadata",
      checkpointSaved: true
    });
    assert.equal(lines[0].includes("must-not-leak"), false);
  } finally {
    console.log = original;
  }
});
