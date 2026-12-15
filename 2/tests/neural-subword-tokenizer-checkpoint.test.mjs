import test from "node:test";
import assert from "node:assert/strict";
import { chmodSync, mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { trainMultilingualSubwordTokenizer } from "../scripts/multilingual-subword-tokenizer.mjs";
import { createNeuralTrainingCheckpointStore } from "../scripts/neural-training-checkpoint-store.mjs";
import {
  createMultilingualTokenizerCheckpoint,
  restoreMultilingualTokenizerCheckpoint
} from "../scripts/neural-subword-tokenizer-checkpoint.mjs";

const config = Object.freeze({
  maxVocabulary: 400,
  maxMergeOperations: 8,
  minPairFrequency: 2
});

function fixture() {
  return [
    {
      text: "The archivist opened the box and found a letter about the old bridge. ".repeat(60),
      documentId: "gv-test-en-1", language: "en", variant: "en",
      split: "train", sourceId: "AREA2-TEST-OWNED"
    },
    {
      text: "La archivista abrió la caja y encontró una carta sobre el puente antiguo. ".repeat(60),
      documentId: "gv-test-es-1", language: "es", variant: "es",
      split: "train", sourceId: "AREA2-TEST-OWNED"
    },
    {
      text: "档案员打开盒子，发现一封描述古桥的信。".repeat(60),
      documentId: "gv-test-zh-1", language: "zh", variant: "zh",
      split: "train", sourceId: "AREA2-TEST-OWNED"
    }
  ];
}

test("BPE tokenizer cache restores the same validated vocabulary and merges", () => {
  const documents = fixture();
  const tokenizer = trainMultilingualSubwordTokenizer(documents, config);
  const checkpoint = createMultilingualTokenizerCheckpoint(tokenizer, documents, config);
  const restored = restoreMultilingualTokenizerCheckpoint(checkpoint, documents, config);

  assert.equal(checkpoint.schemaVersion, "data30-multilingual-tokenizer-checkpoint/1.0.0");
  assert.match(checkpoint.trainingFingerprint, /^[a-f0-9]{64}$/u);
  assert.match(checkpoint.tokenizerSha256, /^[a-f0-9]{64}$/u);
  assert.deepEqual(restored.vocabulary, tokenizer.vocabulary);
  assert.deepEqual(restored.merges, tokenizer.merges);
  assert.deepEqual(restored.tokenText, tokenizer.tokenText);
  assert.deepEqual(restored.training, tokenizer.training);
});

test("BPE tokenizer cache rejects changed text, document provenance, and configuration", () => {
  const documents = fixture();
  const tokenizer = trainMultilingualSubwordTokenizer(documents, config);
  const checkpoint = createMultilingualTokenizerCheckpoint(tokenizer, documents, config);

  const changedText = documents.map((row, index) => index === 0
    ? { ...row, text: row.text + " changed" } : row);
  const changedProvenance = documents.map((row, index) => index === 1
    ? { ...row, sourceId: "different-source", sourceLicense: "CC-BY-3.0" } : row);

  assert.throws(() => restoreMultilingualTokenizerCheckpoint(checkpoint, changedText, config),
    /no coincide/u);
  assert.throws(() => restoreMultilingualTokenizerCheckpoint(checkpoint, changedProvenance, config),
    /no coincide/u);
  assert.throws(() => restoreMultilingualTokenizerCheckpoint(checkpoint, documents, {
    ...config, maxMergeOperations: 7
  }), /no coincide/u);
});

test("BPE tokenizer cache rejects tampered vocabulary/merges with a stale SHA-256", () => {
  const documents = fixture();
  const tokenizer = trainMultilingualSubwordTokenizer(documents, config);
  const checkpoint = createMultilingualTokenizerCheckpoint(tokenizer, documents, config);
  const tampered = structuredClone(checkpoint);
  const token = Object.keys(tampered.tokenizer.tokenText)[0];
  tampered.tokenizer.tokenText[token] += "tampered";
  assert.throws(() => restoreMultilingualTokenizerCheckpoint(tampered, documents, config),
    /SHA-256/u);
});

test("BPE tokenizer cache rejects malformed tokenizer artifacts", () => {
  const documents = fixture();
  const tokenizer = trainMultilingualSubwordTokenizer(documents, config);
  const checkpoint = createMultilingualTokenizerCheckpoint(tokenizer, documents, config);
  const malformed = structuredClone(checkpoint);
  malformed.tokenizer.vocabulary = ["duplicate", "duplicate"];
  assert.throws(() => restoreMultilingualTokenizerCheckpoint(malformed, documents, config),
    /vocabulario/u);
  assert.equal(restoreMultilingualTokenizerCheckpoint(null, documents, config), null);
});


test("BPE tokenizer cache survives a private atomic store save/read cycle", t => {
  const root = mkdtempSync(join(tmpdir(), "data30-tokenizer-cache-"));
  chmodSync(root, 0o700);
  t.after(() => rmSync(root, { recursive: true, force: true }));
  const store = createNeuralTrainingCheckpointStore(join(root, "checkpoints"));
  const documents = fixture();
  const tokenizer = trainMultilingualSubwordTokenizer(documents, config);
  const checkpoint = createMultilingualTokenizerCheckpoint(tokenizer, documents, config);

  const saved = store.save("multilingual-bpe-tokenizer-v0-3", checkpoint);
  assert.equal(saved.replaced, false);
  const loaded = store.load("multilingual-bpe-tokenizer-v0-3");
  const restored = restoreMultilingualTokenizerCheckpoint(loaded, documents, config);

  assert.deepEqual(restored.vocabulary, tokenizer.vocabulary);
  assert.deepEqual(restored.merges, tokenizer.merges);
  assert.deepEqual(restored.tokenText, tokenizer.tokenText);
});
