import assert from "node:assert/strict";
import test from "node:test";
import { readFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import {
  createData30OwnedTrainingPlan,
  evaluateData30PerTagFrequencyBaseline,
  flattenData30TargetRegistry,
  loadData30OwnedCorpus,
  parseData30NeuralTrainingArgs,
  splitData30OwnedCorpus,
  validateData30OwnedCorpus,
} from "../scripts/train-data30-owned-neural-runtime30.mjs";

const TEST_DIR = path.dirname(fileURLToPath(import.meta.url));
const REPOSITORY_ROOT = path.resolve(TEST_DIR, "../..");
const targetRegistry = JSON.parse(await readFile(
  path.join(REPOSITORY_ROOT, "2", "data", "source-corpus-intake", "target-registry.json"),
  "utf8",
));
const target = flattenData30TargetRegistry(targetRegistry);
const registry = {
  schemaVersion: "1.0.0",
  datasetId: "AREA2-DATA30-ORIGINAL-WRITTEN-CORPUS",
  languageCount: 30,
  documentCount: 97 * 20,
  variantCount: 97,
  documentsPerTag: 20,
  baseLanguageDocumentCount: 600,
  regionalVariantDocumentCount: 1340,
  corpusShardCount: 15,
  provenance: {
    authorshipClass: "assistant-generated-original-project-writing",
    origin: "project-created",
    humanAuthored: false,
    thirdPartyContentUsed: false,
    goldStatus: "not-gold",
    productIntakeEligible: false,
  },
};

function createFixtureDocuments() {
  const documents = [];
  for (const tag of target.targetTags) {
    const baseLanguage = target.baseByTag.get(tag);
    for (let index = 0; index < 20; index++) {
      documents.push({
        schemaVersion: "1.0.0",
        datasetId: registry.datasetId,
        documentId: "fixture-" + tag + "-" + String(index).padStart(2, "0"),
        sourceId: "fixture-source-" + tag + "-" + String(index).padStart(2, "0"),
        baseLanguage,
        variantTag: tag,
        text: "Original project-authored sample " + tag + " " + index + ". Unique record " + tag + "-" + index + ".",
        authorshipClass: "assistant-generated-original-project-writing",
        creatorReference: "assistant:project-test",
        origin: "project-created",
        humanAuthored: false,
        thirdPartyContentUsed: false,
        translationSource: null,
        sharedSeedReference: null,
        goldStatus: "not-gold",
        productIntakeEligible: false,
      });
    }
  }
  return documents;
}

test("per-tag frequency baseline is deterministic and reports global and macro holdout accuracy", () => {
  const result = evaluateData30PerTagFrequencyBaseline(
    [
      { sourceId: "train-en", languageTag: "en", text: "aaaa" },
      { sourceId: "train-es", languageTag: "es", text: "bbbb" },
    ],
    [
      { sourceId: "holdout-en", languageTag: "en", text: "aaaa" },
      { sourceId: "holdout-es", languageTag: "es", text: "bbbb" },
    ],
  );
  assert.equal(result.kind, "per-tag-unigram-majority-character");
  assert.equal(result.examples, 6);
  assert.equal(result.nextCodePointTop1Accuracy, 1);
  assert.equal(result.macroNextCodePointTop1Accuracy, 1);
  assert.equal(result.languagesEvaluated, 2);
  assert.deepEqual(result.perLanguage.map(row => row.languageTag), ["en", "es"]);
  assert.throws(() => evaluateData30PerTagFrequencyBaseline([], []), { code: "DATA30_BASELINE_INPUT_INVALID" });
  assert.throws(() => evaluateData30PerTagFrequencyBaseline(
    [{ sourceId: "train-en", languageTag: "en", text: "aaaa" }],
    [{ sourceId: "holdout-es", languageTag: "es", text: "bbbb" }],
  ), { code: "DATA30_BASELINE_TAG_MISSING" });
});

test("loads the committed DATA-30 corpus with exact 30-language and 97-variant coverage", async () => {
  const corpus = await loadData30OwnedCorpus();
  assert.equal(corpus.validation.documentCount, 1940);
  assert.equal(corpus.validation.baseLanguageCount, 30);
  assert.equal(corpus.validation.variantCount, 97);
  assert.equal(corpus.documents.length, 1940);
  assert.equal(corpus.shardHashes.length, 15);
  assert.match(corpus.manifestSha256, /^[a-f0-9]{64}$/u);
  assert.ok(corpus.validation.targetTags.every(tag => corpus.validation.perTagDocumentCounts[tag] === 20));
  assert.equal(corpus.validation.humanAuthored, false);
  assert.equal(corpus.validation.thirdPartyContentUsed, false);
  assert.equal(corpus.validation.goldStatus, "not-gold");
});

test("validates synthetic-only provenance and exact target-tag coverage", () => {
  const documents = createFixtureDocuments();
  const result = validateData30OwnedCorpus({ registry, targetRegistry, documents });
  assert.equal(result.documentCount, 1940);
  assert.equal(result.baseLanguageCount, 30);
  assert.equal(result.variantCount, 97);
  assert.equal(Object.keys(result.perTagDocumentCounts).length, 97);
  assert.throws(() => validateData30OwnedCorpus({
    registry,
    targetRegistry,
    documents: documents.map((document, index) => index === 0 ? { ...document, humanAuthored: true } : document),
  }), /synthetic-only training boundary/);
  assert.throws(() => validateData30OwnedCorpus({
    registry,
    targetRegistry,
    documents: documents.map((document, index) => index === 0 ? { ...document, thirdPartyContentUsed: true } : document),
  }), /synthetic-only training boundary/);
});

test("splits 16 train and 4 holdout documents independently for every exact variant", () => {
  const documents = createFixtureDocuments();
  const first = splitData30OwnedCorpus(documents, target.targetTags);
  const second = splitData30OwnedCorpus([...documents].reverse(), target.targetTags);
  assert.equal(first.trainingDocumentCount, 97 * 16);
  assert.equal(first.holdoutDocumentCount, 97 * 4);
  assert.deepEqual(first.training.map(item => item.documentId), second.training.map(item => item.documentId));
  assert.deepEqual(first.holdout.map(item => item.documentId), second.holdout.map(item => item.documentId));
  const trainingIds = new Set(first.training.map(item => item.documentId));
  assert.ok(first.holdout.every(item => !trainingIds.has(item.documentId)));
  for (const tag of target.targetTags) {
    assert.equal(first.training.filter(item => item.variantTag === tag).length, 16);
    assert.equal(first.holdout.filter(item => item.variantTag === tag).length, 4);
  }
});

test("builds a training plan that binds both train and holdout to the corpus manifest identity", () => {
  const documents = createFixtureDocuments();
  const validation = validateData30OwnedCorpus({ registry, targetRegistry, documents });
  const plan = createData30OwnedTrainingPlan({
    registry,
    documents,
    validation,
  });
  assert.equal(plan.trainingDocuments.length, 1552);
  assert.equal(plan.holdoutDocuments.length, 388);
  assert.ok(plan.trainingDocuments.every(document => document.sourceId === registry.datasetId));
  assert.ok(plan.holdoutDocuments.every(document => document.sourceId === registry.datasetId));
  assert.equal(new Set(plan.trainingDocuments.map(document => document.languageTag)).size, 97);
});

test("rejects duplicate records, tag/base mismatches and incomplete per-tag coverage", () => {
  const documents = createFixtureDocuments();
  assert.throws(() => validateData30OwnedCorpus({
    registry,
    targetRegistry,
    documents: [...documents.slice(0, -1), documents[0]],
  }), /duplicate document IDs/);
  assert.throws(() => validateData30OwnedCorpus({
    registry,
    targetRegistry,
    documents: documents.map((document, index) => index === 0 ? { ...document, baseLanguage: "fr" } : document),
  }), /tag\/base-language mismatch/);
  assert.throws(() => validateData30OwnedCorpus({
    registry,
    targetRegistry,
    documents: documents.slice(0, -1),
  }), /document count does not match/);
});

test("parses bounded and deterministic training arguments", () => {
  const defaults = parseData30NeuralTrainingArgs([]);
  assert.equal(defaults.epochs, 1);
  assert.equal(defaults.embeddingSize, 4);
  assert.equal(defaults.maxVocabulary, 512);
  assert.equal(parseData30NeuralTrainingArgs(["--seed=7"]).seed, 7);
  assert.throws(() => parseData30NeuralTrainingArgs(["--epochs=21"]), /outside their supported limits/);
  assert.throws(() => parseData30NeuralTrainingArgs(["--max-vocabulary=7"]), /outside their supported limits/);
  assert.throws(() => parseData30NeuralTrainingArgs(["--max-vocabulary=97"]), /outside their supported limits/);
  assert.throws(() => parseData30NeuralTrainingArgs(["--seed=1.2"]), /outside their supported limits/);
  assert.throws(() => parseData30NeuralTrainingArgs(["--epochs=1", "--epochs=2"]), /duplicate option/);
});
