import test from "node:test";
import assert from "node:assert/strict";
import { chmod, copyFile, mkdir, mkdtemp, readFile, readdir, rm, stat, writeFile } from "node:fs/promises";
import { join } from "node:path";
import { tmpdir } from "node:os";
import {
  loadLatestPrivateNeuralCheckpoint,
  savePrivateNeuralCheckpoint
} from "../scripts/narrative-neural-checkpoint-store.mjs";
import { fingerprintNarrativeNeuralModelArtifact } from "../scripts/narrative-neural-checkpoint-compatibility.mjs";

const KEY = "0123456789abcdef".repeat(4);
const model = (revision = "0.7.0", version = "0.7.0") => ({
  format: "comprension30-sequence-neural-model",
  version,
  revision,
  architecture: "locale-segmented-unicode-token-elman-rnn-bptt-multitask-v2",
  tokenSize: 16,
  hiddenSize: 8,
  maxTokens: 8,
  seed: 301214,
  trainingWorkHashes: ["1234abcd"],
  inputWeights: Array.from({ length: 8 }, () => Array(16).fill(0)),
  recurrentWeights: Array.from({ length: 8 }, () => Array(8).fill(0)),
  recurrentBias: Array(8).fill(0),
  heads: Object.fromEntries(["character", "memory", "event", "dialogue", "reference", "temporal", "causal", "coherence"].map(task => [task, {
    labels: ["signal-absent", "signal-present"],
    weights: Array.from({ length: 2 }, () => Array(8).fill(0)),
    bias: [0, 0]
  }])),
  training: { languages: ["en"], variants: ["narrative"], languageVariants: ["en/narrative"] },
  marker: "PRIVATE-NEURAL-WEIGHTS-MUST-NOT-APPEAR-IN-PLAINTEXT"
});
const bundle = (revision = "0.7.0") => {
  const artifact = model(revision);
  return {
    schemaVersion: "1.0.0",
    model: artifact,
    memoryEncoder: null,
    memoryRetriever: null,
    metadata: { calibrationScore: { macroTaskBalancedF1: 0.5 }, sourceDataset: "DATA-77",
      modelSha256: fingerprintNarrativeNeuralModelArtifact(artifact) }
  };
};

async function fixture(t) {
  const root = await mkdtemp(join(tmpdir(), "comprension30-checkpoint-repo-"));
  const outside = await mkdtemp(join(tmpdir(), "comprension30-checkpoint-private-"));
  const store = join(outside, "store");
  t.after(async () => {
    await rm(root, { recursive: true, force: true });
    await rm(outside, { recursive: true, force: true });
  });
  return { root, store };
}

test("encrypts and restores a complete checkpoint without exposing weights", async t => {
  const { root, store } = await fixture(t);
  const saved = await savePrivateNeuralCheckpoint(store, bundle(), KEY, root);
  assert.equal(saved.retainedVersions, 1);
  const files = await readdir(store);
  const encrypted = files.find(file => file.endsWith(".enc"));
  assert.ok(encrypted);
  const raw = await readFile(join(store, encrypted), "utf8");
  assert.equal(raw.includes("PRIVATE-NEURAL-WEIGHTS-MUST-NOT-APPEAR-IN-PLAINTEXT"), false);
  assert.equal(raw.includes("comprension30-sequence-neural-model"), false);
  const restored = await loadLatestPrivateNeuralCheckpoint(store, KEY, root);
  assert.equal(restored.bundle.model.version, "0.7.0");
  assert.equal(restored.bundle.metadata.sourceDataset, "DATA-77");
  assert.equal((await stat(store)).mode & 0o077, 0);
  const indexMetadata = await stat(join(store, "latest.json"));
  assert.equal(indexMetadata.mode & 0o077, 0,
    "The committed checkpoint index must remain private.");
  for (const file of (await readdir(store)).filter(name => name.endsWith(".enc"))) {
    assert.equal((await stat(join(store, file))).mode & 0o077, 0,
      "Every retained encrypted checkpoint must remain private.");
  }
});

test("rejects an incorrect key and authenticated ciphertext tampering", async t => {
  const { root, store } = await fixture(t);
  await savePrivateNeuralCheckpoint(store, bundle(), KEY, root);
  await assert.rejects(loadLatestPrivateNeuralCheckpoint(store, "f".repeat(64), root), /clave|checkpoint|recuperable/iu);
  const encrypted = (await readdir(store)).find(file => file.endsWith(".enc"));
  const path = join(store, encrypted);
  const envelope = JSON.parse(await readFile(path, "utf8"));
  envelope.ciphertext = Buffer.from("tampered").toString("base64");
  await writeFile(path, JSON.stringify(envelope), { mode: 0o600 });
  await chmod(path, 0o600);
  await assert.rejects(loadLatestPrivateNeuralCheckpoint(store, KEY, root), /SHA-256|recuperable/iu);
});

test("falls back to the previous valid checkpoint when the newest is damaged", async t => {
  const { root, store } = await fixture(t);
  await savePrivateNeuralCheckpoint(store, bundle("0.7.0"), KEY, root);
  await savePrivateNeuralCheckpoint(store, bundle("0.7.1"), KEY, root);
  const manifest = JSON.parse(await readFile(join(store, "latest.json"), "utf8"));
  const newest = join(store, manifest.checkpoints[0].file);
  const envelope = JSON.parse(await readFile(newest, "utf8"));
  envelope.ciphertext = Buffer.from("damaged").toString("base64");
  await writeFile(newest, JSON.stringify(envelope), { mode: 0o600 });
  await chmod(newest, 0o600);
  const restored = await loadLatestPrivateNeuralCheckpoint(store, KEY, root);
  assert.equal(restored.bundle.model.revision, "0.7.0");
});

test("refuses storage inside the repository and invalid bundle schemas", async t => {
  const { root } = await fixture(t);
  await assert.rejects(savePrivateNeuralCheckpoint(join(root, "checkpoints"), bundle(), KEY, root), /fuera del repositorio|privado/iu);
  await assert.rejects(savePrivateNeuralCheckpoint(join(root, "bad"), { ...bundle(), schemaVersion: "99" }, KEY, root), /esquema|incompatible/iu);
});

test("returns null when no previous checkpoint exists", async t => {
  const { root, store } = await fixture(t);
  assert.equal(await loadLatestPrivateNeuralCheckpoint(store, KEY, root), null);
});


test("retains only the five newest indexed checkpoint versions",async t=>{
  const {root,store}=await fixture(t);
  for(let index=0;index<7;index+=1){
    await savePrivateNeuralCheckpoint(store,bundle("0.7."+index),KEY,root);
  }
  const manifest=JSON.parse(await readFile(join(store,"latest.json"),"utf8"));
  const encrypted=(await readdir(store)).filter(file=>file.endsWith(".enc"));
  assert.equal(manifest.checkpoints.length,5);
  assert.equal(encrypted.length,5);
  const latest=await loadLatestPrivateNeuralCheckpoint(store,KEY,root);
  assert.equal(latest.bundle.model.revision,"0.7.6");
});


test("rebuilds a damaged index from authenticated backups before saving a new version", async t => {
  const { root, store } = await fixture(t);
  await savePrivateNeuralCheckpoint(store, bundle("0.7.0"), KEY, root);
  await savePrivateNeuralCheckpoint(store, bundle("0.7.1"), KEY, root);
  await writeFile(join(store, "latest.json"), "{damaged-index", { mode: 0o600 });
  const saved = await savePrivateNeuralCheckpoint(store, bundle("0.7.2"), KEY, root);
  assert.equal(saved.retainedVersions, 3);
  const manifest = JSON.parse(await readFile(join(store, "latest.json"), "utf8"));
  assert.equal(manifest.checkpoints.length, 3);
  assert.ok(manifest.checkpoints.every(item => item.modelVersion === "0.7.0"));
  const newest = join(store, manifest.checkpoints[0].file);
  const envelope = JSON.parse(await readFile(newest, "utf8"));
  envelope.ciphertext = Buffer.from("damaged-newest").toString("base64");
  await writeFile(newest, JSON.stringify(envelope), { mode: 0o600 });
  await chmod(newest, 0o600);
  const restored = await loadLatestPrivateNeuralCheckpoint(store, KEY, root);
  assert.equal(restored.bundle.model.revision, "0.7.1");
});

test("finds an authenticated backup omitted from an otherwise valid index", async t => {
  const { root, store } = await fixture(t);
  await savePrivateNeuralCheckpoint(store, bundle("0.7.0"), KEY, root);
  await savePrivateNeuralCheckpoint(store, bundle("0.7.1"), KEY, root);
  const manifest = JSON.parse(await readFile(join(store, "latest.json"), "utf8"));
  manifest.checkpoints = manifest.checkpoints.slice(0, 1);
  await writeFile(join(store, "latest.json"), JSON.stringify(manifest), { mode: 0o600 });
  const newest = join(store, manifest.checkpoints[0].file);
  const envelope = JSON.parse(await readFile(newest, "utf8"));
  envelope.ciphertext = Buffer.from("damaged-newest").toString("base64");
  await writeFile(newest, JSON.stringify(envelope), { mode: 0o600 });
  await chmod(newest, 0o600);
  const restored = await loadLatestPrivateNeuralCheckpoint(store, KEY, root);
  assert.equal(restored.bundle.model.revision, "0.7.0");
});


test("recovers an authenticated disk checkpoint when a valid-shaped manifest is filled with stale entries", async t => {
  const { root, store } = await fixture(t);
  await savePrivateNeuralCheckpoint(store, bundle("0.7.0"), KEY, root);
  const manifest = JSON.parse(await readFile(join(store, "latest.json"), "utf8"));
  manifest.checkpoints = Array.from({ length: 5 }, (_, index) => ({
    file: "checkpoint-zz-stale-" + index + ".enc"
  }));
  await writeFile(join(store, "latest.json"), JSON.stringify(manifest), { mode: 0o600 });
  const restored = await loadLatestPrivateNeuralCheckpoint(store, KEY, root);
  assert.equal(restored.bundle.model.revision, "0.7.0");
});


test("preserves authenticated disk backups when a valid-shaped manifest contains only stale entries", async t => {
  const { root, store } = await fixture(t);
  await savePrivateNeuralCheckpoint(store, bundle("0.7.0"), KEY, root);
  const manifest = JSON.parse(await readFile(join(store, "latest.json"), "utf8"));
  manifest.checkpoints = Array.from({ length: 5 }, (_, index) => ({
    file: "checkpoint-zz-stale-" + index + ".enc"
  }));
  await writeFile(join(store, "latest.json"), JSON.stringify(manifest), { mode: 0o600 });
  await savePrivateNeuralCheckpoint(store, bundle("0.7.1"), KEY, root);
  const rebuilt = JSON.parse(await readFile(join(store, "latest.json"), "utf8"));
  assert.equal(rebuilt.checkpoints.length, 2);
  assert.ok(rebuilt.checkpoints.every(item => item.modelVersion === "0.7.0"));
  const newest = join(store, rebuilt.checkpoints[0].file);
  const envelope = JSON.parse(await readFile(newest, "utf8"));
  envelope.ciphertext = Buffer.from("damaged-newest").toString("base64");
  await writeFile(newest, JSON.stringify(envelope), { mode: 0o600 });
  await chmod(newest, 0o600);
  const restored = await loadLatestPrivateNeuralCheckpoint(store, KEY, root);
  assert.equal(restored.bundle.model.revision, "0.7.0");
});


test("refuses checkpoint key rotation without deleting backups encrypted by the previous key", async t => {
  const { root, store } = await fixture(t);
  await savePrivateNeuralCheckpoint(store, bundle("0.7.0"), KEY, root);
  const filesBefore = (await readdir(store)).filter(file => file.endsWith(".enc"));
  await assert.rejects(
    savePrivateNeuralCheckpoint(store, bundle("0.8.0"), "f".repeat(64), root),
    /rotación exige migración explícita/iu
  );
  const filesAfter = (await readdir(store)).filter(file => file.endsWith(".enc"));
  assert.deepEqual(filesAfter, filesBefore);
  const restored = await loadLatestPrivateNeuralCheckpoint(store, KEY, root);
  assert.equal(restored.bundle.model.revision, "0.7.0");
});


test("does not delete valid backups outside the bounded retention scan", async t => {
  const { root, store } = await fixture(t);
  await savePrivateNeuralCheckpoint(store, bundle("0.7.0"), KEY, root);
  const prior = JSON.parse(await readFile(join(store, "latest.json"), "utf8"));
  const backupFile = prior.checkpoints[0].file;
  prior.checkpoints = [];
  await writeFile(join(store, "latest.json"), JSON.stringify(prior), { mode: 0o600 });
  for (let index = 0; index < 100; index += 1) {
    await writeFile(join(store, "checkpoint-zz" + String(index).padStart(3, "0") + ".enc"), "stale", { mode: 0o600 });
  }
  await savePrivateNeuralCheckpoint(store, bundle("0.7.1"), KEY, root);
  assert.ok((await readdir(store)).includes(backupFile));
  const latest = JSON.parse(await readFile(join(store, "latest.json"), "utf8"));
  const newestPath = join(store, latest.checkpoints[0].file);
  const envelope = JSON.parse(await readFile(newestPath, "utf8"));
  envelope.ciphertext = Buffer.from("damaged-newest").toString("base64");
  await writeFile(newestPath, JSON.stringify(envelope), { mode: 0o600 });
  await chmod(newestPath, 0o600);
  const restored = await loadLatestPrivateNeuralCheckpoint(store, KEY, root);
  assert.equal(restored.bundle.model.version, "0.7.0");
});


test("fails closed instead of treating an unsafe-only checkpoint directory as a fresh install", async t => {
  const { root, store } = await fixture(t);
  await mkdir(store, { recursive: true, mode: 0o700 });
  await writeFile(join(store, "checkpoint-corrupt.enc"), "truncated", { mode: 0o600 });
  await assert.rejects(
    loadLatestPrivateNeuralCheckpoint(store, KEY, root),
    /No existe un checkpoint recuperable/iu
  );
});


test("cleans failed atomic manifest writes and keeps the previous encrypted checkpoint recoverable", async t => {
  const { root, store } = await fixture(t);
  await savePrivateNeuralCheckpoint(store, bundle("0.7.0"), KEY, root);
  const before = JSON.parse(await readFile(join(store, "latest.json"), "utf8"));
  const previousFile = before.checkpoints[0].file;

  // Force the manifest rename to fail after the new encrypted checkpoint is
  // durably written: a directory occupies the manifest target path.
  await rm(join(store, "latest.json"));
  await mkdir(join(store, "latest.json"));
  await assert.rejects(
    savePrivateNeuralCheckpoint(store, bundle("0.7.1"), KEY, root),
    /EISDIR|EPERM|EEXIST|directory/iu
  );
  assert.ok((await readdir(store)).includes(previousFile),
    "A failed index replacement must not remove the previous encrypted checkpoint.");
  assert.equal((await readdir(store)).some(file => file.endsWith(".tmp")), false,
    "A failed atomic write must remove its temporary file.");

  // The complete new checkpoint is an orphan because the manifest could not
  // be replaced. Corrupt it and prove recovery still falls back to the old one.
  const orphan = (await readdir(store)).find(file => file.endsWith(".enc") && file !== previousFile);
  assert.ok(orphan);
  await writeFile(join(store, orphan), "corrupt-orphan", { mode: 0o600 });
  await chmod(join(store, orphan), 0o600);
  const restored = await loadLatestPrivateNeuralCheckpoint(store, KEY, root);
  assert.equal(restored.bundle.model.revision, "0.7.0");
});


test("rejects incomplete and dimensionally incompatible memory checkpoint pairs", async t => {
  const { root, store } = await fixture(t);
  await mkdir(store, { mode: 0o700 });
  const encoder = model("0.7.0");
  const retriever = {
    format: "comprension30-joint-narrative-memory",
    encoderModelVersion: "0.7.0@memory-model-v1",
    weights: Array(8).fill(0.1),
    bias: 0,
    noAnswerThreshold: 0.5,
    pairScorer: "joint-retrieval-bptt"
  };
  await assert.rejects(
    savePrivateNeuralCheckpoint(store, { ...bundle(), memoryEncoder: encoder }, KEY, root),
    /conjuntamente/u
  );
  await assert.rejects(
    savePrivateNeuralCheckpoint(store, { ...bundle(), memoryEncoder: encoder,
      memoryRetriever: { ...retriever, encoderModelVersion: "0.6.0@stale" } }, KEY, root),
    /dimensiones o parámetros incompatibles/u
  );
  await assert.rejects(
    savePrivateNeuralCheckpoint(store, { ...bundle(), memoryEncoder: encoder,
      memoryRetriever: { ...retriever, weights: Array(7).fill(0.1) } }, KEY, root),
    /dimensiones o parámetros incompatibles/u
  );
  await assert.rejects(
    savePrivateNeuralCheckpoint(store, { ...bundle(), memoryEncoder: encoder,
      memoryRetriever: { ...retriever, noAnswerThreshold: 1.5 } }, KEY, root),
    /dimensiones o parámetros incompatibles/u
  );
  assert.deepEqual(await readdir(store), [],
    "Invalid memory bundles must be rejected before any checkpoint or manifest is written.");
});

test("an oversized stale manifest cannot hide a newer authenticated disk checkpoint", async t => {
  const { root, store } = await fixture(t);
  await savePrivateNeuralCheckpoint(store, bundle("0.7.0"), KEY, root);
  const firstManifest = JSON.parse(await readFile(join(store, "latest.json"), "utf8"));
  const oldCheckpoint = join(store, firstManifest.checkpoints[0].file);
  await savePrivateNeuralCheckpoint(store, bundle("0.7.1"), KEY, root);

  // Simulate a valid-shaped but stale index with more entries than the
  // bounded scan can inspect. Every indexed file is a valid old checkpoint.
  const staleFiles = [];
  for (let index = 0; index < 100; index += 1) {
    const filename = "checkpoint-2025-01-01T00-00-" +
      String(index).padStart(2, "0") + "-000Z-" + String(index).padStart(4, "0") + ".enc";
    await copyFile(oldCheckpoint, join(store, filename));
    staleFiles.push(filename);
  }
  await writeFile(join(store, "latest.json"), JSON.stringify({
    format: "comprension30-checkpoint-index",
    schemaVersion: "1.0.0",
    checkpoints: staleFiles.map(file => ({ file }))
  }), { mode: 0o600 });
  await chmod(join(store, "latest.json"), 0o600);

  const restored = await loadLatestPrivateNeuralCheckpoint(store, KEY, root);
  assert.equal(restored.bundle.model.revision, "0.7.1",
    "A stale manifest must not starve a newer authenticated checkpoint on disk.");
});

test("rejects malformed persisted query-answerability heads before writing", async t => {
  const { root, store } = await fixture(t);
  await mkdir(store, { mode: 0o700 });
  const encoder = model("0.7.0");
  const retriever = {
    format: "comprension30-joint-narrative-memory",
    encoderModelVersion: "0.7.0@memory-model-v1",
    weights: Array(8).fill(0.1),
    bias: 0,
    noAnswerThreshold: 0.5,
    pairScorer: "joint-retrieval-bptt",
    queryAnswerability: {
      featureVersion: "max-second-margin-mean-v1",
      means: [0, 0, 0, 0],
      scales: [1, 1, 1, 0],
      weights: [0, 0, 0, 0],
      bias: 0,
      training: {
        examples: 10, epochs: 10, learningRate: 0.08,
        l2: 0.02, loss: 0.5, supervision: "train-only"
      }
    }
  };
  await assert.rejects(
    savePrivateNeuralCheckpoint(store, {
      ...bundle(), memoryEncoder: encoder, memoryRetriever: retriever
    }, KEY, root),
    /dimensiones o parámetros incompatibles/u
  );
  assert.deepEqual(await readdir(store), [],
    "Invalid nested memory heads must be rejected before checkpoint publication.");
});

test("rejects sequence checkpoints without all eight dimensionally valid neural heads", async t => {
  const { root, store } = await fixture(t);
  await mkdir(store, { mode: 0o700 });
  const invalid = model();
  invalid.heads = { character: invalid.heads.character };
  await assert.rejects(
    savePrivateNeuralCheckpoint(store, { ...bundle(), model: invalid }, KEY, root),
    /modelo principal neuronal incompleto o incompatible/u
  );
  const wrongMatrix = model();
  wrongMatrix.inputWeights = Array.from({ length: 8 }, () => Array(15).fill(0));
  await assert.rejects(
    savePrivateNeuralCheckpoint(store, { ...bundle(), model: wrongMatrix }, KEY, root),
    /modelo principal neuronal incompleto o incompatible/u
  );
  assert.deepEqual(await readdir(store), [],
    "Structurally invalid neural weights must never be encrypted or published.");
});

test("rejects a neural artifact version that the runtime cannot restore", async t => {
  const { root, store } = await fixture(t);
  await mkdir(store, { mode: 0o700 });
  await assert.rejects(
    savePrivateNeuralCheckpoint(store, { ...bundle(), model: model("unsupported", "0.8.0") }, KEY, root),
    /modelo principal neuronal incompleto o incompatible/u
  );
  assert.deepEqual(await readdir(store), [],
    "A checkpoint version unsupported by the current runtime must not be published.");
});


test("refuses to persist model weights when the SHA-256 identity is missing or stale", async t => {
  const { root, store } = await fixture(t);
  await mkdir(store, { recursive: true, mode: 0o700 });
  const missing = bundle();
  delete missing.metadata.modelSha256;
  await assert.rejects(savePrivateNeuralCheckpoint(store, missing, KEY, root), /huella SHA-256/u);
  const stale = bundle();
  stale.model.recurrentBias[0] = 0.25;
  await assert.rejects(savePrivateNeuralCheckpoint(store, stale, KEY, root), /huella SHA-256/u);
  assert.equal((await readdir(store)).length, 0,
    "No encrypted checkpoint should be committed for an artifact with an invalid identity.");
});
