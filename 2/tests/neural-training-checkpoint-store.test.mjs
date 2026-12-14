import test from "node:test";
import assert from "node:assert/strict";
import {
  chmodSync, lstatSync, mkdtempSync, readFileSync, rmSync,
  symlinkSync, writeFileSync
} from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { createNeuralTrainingCheckpointStore } from "../scripts/neural-training-checkpoint-store.mjs";

function workspace(t) {
  const root = mkdtempSync(join(tmpdir(), "data30-neural-checkpoints-"));
  chmodSync(root, 0o700);
  t.after(() => rmSync(root, { recursive: true, force: true }));
  return root;
}

test("neural checkpoint store writes private, atomic, replaceable JSON checkpoints", t => {
  const store = createNeuralTrainingCheckpointStore(join(workspace(t), "checkpoints"));
  const first = {
    schemaVersion: "data30-neural-epoch-checkpoint/1.0.0",
    nextEpoch: 1,
    model: { weights: [0.25, -0.5], lossByEpoch: [1.25] }
  };
  const created = store.save("candidate-v1", first);
  assert.equal(created.replaced, false);
  assert.equal(created.bytes, Buffer.byteLength(readFileSync(join(store.directory, "candidate-v1.json"))));
  assert.match(created.sha256, /^[a-f0-9]{64}$/u);
  assert.deepEqual(store.load("candidate-v1"), first);

  const second = structuredClone(first);
  second.nextEpoch = 2;
  second.model.weights = [0.1, -0.2];
  const replaced = store.save("candidate-v1", second);
  assert.equal(replaced.replaced, true);
  assert.deepEqual(store.load("candidate-v1"), second);

  store.save("tampered", first);
  const tamperedPath = join(store.directory, "tampered.json");
  const envelope = JSON.parse(readFileSync(tamperedPath, "utf8"));
  envelope.payload.model.weights[0] = 999;
  writeFileSync(tamperedPath, JSON.stringify(envelope) + "\n", { mode: 0o600 });
  assert.throws(() => store.load("tampered"), /payload integrity verification failed/u);

  const info = lstatSync(join(store.directory, "candidate-v1.json"));
  if (process.platform !== "win32") {
    assert.ok((info.mode & 0o077) === 0, "checkpoint file permissions must be private");
  }
  assert.equal(store.load("missing-candidate"), null);
});

test("neural checkpoint store rejects traversal and unsafe checkpoint identifiers", t => {
  const store = createNeuralTrainingCheckpointStore(join(workspace(t), "checkpoints"));
  for (const id of ["../outside", "/tmp/checkpoint", "a/b", "", "bad name"]) {
    assert.throws(() => store.load(id), /checkpointId/u);
    assert.throws(() => store.save(id, { nextEpoch: 1 }), /checkpointId/u);
  }
});

test("neural checkpoint store refuses symlink targets on read and write", { skip: process.platform === "win32" }, t => {
  const root = workspace(t);
  const store = createNeuralTrainingCheckpointStore(join(root, "checkpoints"));
  const outside = join(root, "outside.json");
  writeFileSync(outside, JSON.stringify({ private: false }), { mode: 0o600 });
  symlinkSync(outside, join(store.directory, "candidate.json"));
  assert.throws(() => store.load("candidate"), /symlink/u);
  assert.throws(() => store.save("candidate", { nextEpoch: 1 }), /symlink/u);
});

test("neural checkpoint store rejects malformed or oversized checkpoint files", t => {
  const root = join(workspace(t), "checkpoints");
  const store = createNeuralTrainingCheckpointStore(root, { maxBytes: 1024 });
  writeFileSync(join(root, "broken.json"), "{not-json", { mode: 0o600 });
  assert.throws(() => store.load("broken"), /JSON is invalid/u);

  writeFileSync(join(root, "large.json"), JSON.stringify({ value: "x".repeat(2048) }), { mode: 0o600 });
  assert.throws(() => store.load("large"), /size limit/u);
  assert.throws(() => store.save("new-large", { value: "x".repeat(2048) }), /size limit/u);
});
