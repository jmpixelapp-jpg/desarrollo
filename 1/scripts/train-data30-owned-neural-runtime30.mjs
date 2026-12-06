import { createHash } from "node:crypto";
import { access, lstat, mkdir, readFile, rename, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";
import {
  evaluateRuntime30NeuralModel,
  normalizeUnicodeCanonical,
  resolveLanguageTag,
  serializeRuntime30NeuralCheckpoint,
  trainRuntime30NeuralModel,
} from "../dist/index.js";

const AREA = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const REPOSITORY_ROOT = path.resolve(AREA, "..");
const AREA2_ROOT = path.join(REPOSITORY_ROOT, "2");
const DEFAULT_CORPUS_DIR = path.join(AREA2_ROOT, "data", "original-written-corpus-30");
const DEFAULT_TARGET_REGISTRY = path.join(AREA2_ROOT, "data", "source-corpus-intake", "target-registry.json");
const DEFAULT_OUTPUT = path.join(
  process.env.RUNNER_TEMP ?? tmpdir(),
  "runtime30-data30-owned-neural",
  "runtime30-data30-owned-neural-checkpoint.json",
);
const EXPECTED_BASE_LANGUAGE_COUNT = 30;
const EXPECTED_VARIANT_COUNT = 97;
const EXPECTED_DOCUMENTS_PER_TAG = 20;
const HOLDOUT_DOCUMENTS_PER_TAG = 4;
const MAX_DOCUMENT_CODE_POINTS = 100_000;
const sha256 = value => createHash("sha256").update(value).digest("hex");
const fail = (message, code = "DATA30_NEURAL_TRAINING_FAILED") => {
  throw Object.assign(new Error(message), { code });
};

function isWithin(parent, candidate) {
  const relative = path.relative(path.resolve(parent), path.resolve(candidate));
  return relative === "" || (relative !== ".." && !relative.startsWith(".." + path.sep) && !path.isAbsolute(relative));
}

function parseJson(text, label) {
  try {
    return JSON.parse(text);
  } catch {
    fail("Invalid JSON in " + label + ".", "DATA30_CORPUS_JSON_INVALID");
  }
}

export function flattenData30TargetRegistry(targetRegistry) {
  if (targetRegistry?.registryId !== "AREA2-OWN-SOURCE-CORPUS-TARGETS-30-97" ||
      targetRegistry?.provenance !== "project-owned-target-configuration" ||
      targetRegistry?.thirdPartyContentUsed !== false ||
      targetRegistry?.contentGenerated !== false ||
      targetRegistry?.requiredLanguageCount !== EXPECTED_BASE_LANGUAGE_COUNT ||
      targetRegistry?.requiredVariantCount !== EXPECTED_VARIANT_COUNT ||
      !Array.isArray(targetRegistry.languages) || targetRegistry.languages.length !== EXPECTED_BASE_LANGUAGE_COUNT) {
    fail("The canonical DATA-30 target registry is invalid.", "DATA30_TARGET_REGISTRY_INVALID");
  }
  const baseLanguages = [];
  const baseByTag = new Map();
  const tags = [];
  for (const row of targetRegistry.languages) {
    if (!row || typeof row.baseLanguage !== "string" || !Array.isArray(row.targetVariantTags) ||
        row.targetVariantTags.length === 0 || row.targetVariantTags[0] !== row.baseLanguage) {
      fail("A DATA-30 language row is malformed.", "DATA30_TARGET_REGISTRY_INVALID");
    }
    baseLanguages.push(row.baseLanguage);
    for (const tag of row.targetVariantTags) {
      if (typeof tag !== "string" || baseByTag.has(tag)) {
        fail("The DATA-30 target registry contains an invalid or duplicate tag.", "DATA30_TARGET_REGISTRY_INVALID");
      }
      const resolution = resolveLanguageTag(tag);
      if (resolution.status !== "catalogued" || resolution.canonicalTag !== tag ||
          resolution.baseLanguage !== row.baseLanguage) {
        fail("A target tag is not an exact canonical RUNTIME-30 catalog entry: " + tag, "DATA30_TARGET_TAG_UNSUPPORTED");
      }
      tags.push(tag);
      baseByTag.set(tag, row.baseLanguage);
    }
  }
  if (new Set(baseLanguages).size !== EXPECTED_BASE_LANGUAGE_COUNT ||
      tags.length !== EXPECTED_VARIANT_COUNT || new Set(tags).size !== EXPECTED_VARIANT_COUNT) {
    fail("The DATA-30 target registry must contain exactly 30 base languages and 97 unique tags.", "DATA30_TARGET_COVERAGE_INVALID");
  }
  return Object.freeze({
    baseLanguages: Object.freeze(baseLanguages),
    targetTags: Object.freeze(tags),
    baseByTag,
  });
}

export function validateData30OwnedCorpus({ registry, targetRegistry, documents }) {
  const target = flattenData30TargetRegistry(targetRegistry);
  const provenance = registry?.provenance;
  if (registry?.schemaVersion !== "1.0.0" ||
      registry?.datasetId !== "AREA2-DATA30-ORIGINAL-WRITTEN-CORPUS" ||
      registry?.languageCount !== EXPECTED_BASE_LANGUAGE_COUNT ||
      registry?.documentCount !== EXPECTED_VARIANT_COUNT * EXPECTED_DOCUMENTS_PER_TAG ||
      registry?.variantCount !== EXPECTED_VARIANT_COUNT ||
      registry?.documentsPerTag !== EXPECTED_DOCUMENTS_PER_TAG ||
      registry?.baseLanguageDocumentCount !== 600 ||
      registry?.regionalVariantDocumentCount !== 1340 ||
      registry?.corpusShardCount !== 15 ||
      provenance?.authorshipClass !== "assistant-generated-original-project-writing" ||
      provenance?.origin !== "project-created" ||
      provenance?.humanAuthored !== false ||
      provenance?.thirdPartyContentUsed !== false ||
      provenance?.goldStatus !== "not-gold" ||
      provenance?.productIntakeEligible !== false) {
    fail("The DATA-30 corpus registry or its synthetic provenance does not match the approved training scope.", "DATA30_CORPUS_REGISTRY_INVALID");
  }
  if (!Array.isArray(documents) || documents.length !== registry.documentCount) {
    fail("DATA-30 corpus document count does not match its registry.", "DATA30_DOCUMENT_COUNT_MISMATCH");
  }
  const documentIds = new Set();
  const sourceIds = new Set();
  const texts = new Set();
  const perTag = new Map(target.targetTags.map(tag => [tag, 0]));
  for (const document of documents) {
    if (!document || document.schemaVersion !== "1.0.0" ||
        document.datasetId !== registry.datasetId ||
        typeof document.documentId !== "string" || document.documentId.trim() === "" ||
        typeof document.sourceId !== "string" || document.sourceId.trim() === "" ||
        typeof document.baseLanguage !== "string" ||
        typeof document.variantTag !== "string" ||
        typeof document.text !== "string" || document.text.trim() === "" ||
        document.authorshipClass !== "assistant-generated-original-project-writing" ||
        document.origin !== "project-created" ||
        document.humanAuthored !== false ||
        document.thirdPartyContentUsed !== false ||
        document.goldStatus !== "not-gold" ||
        document.productIntakeEligible !== false ||
        document.translationSource !== null ||
        document.sharedSeedReference !== null) {
      fail("A DATA-30 record is malformed or violates the synthetic-only training boundary.", "DATA30_DOCUMENT_PROVENANCE_INVALID");
    }
    if (documentIds.has(document.documentId) || sourceIds.has(document.sourceId) || texts.has(document.text)) {
      fail("DATA-30 corpus contains duplicate document IDs, source IDs or text.", "DATA30_DOCUMENT_DUPLICATE");
    }
    const expectedBase = target.baseByTag.get(document.variantTag);
    if (expectedBase === undefined || expectedBase !== document.baseLanguage) {
      fail("A DATA-30 record has a tag/base-language mismatch or an unregistered tag.", "DATA30_DOCUMENT_TAG_MISMATCH");
    }
    const codePoints = Array.from(document.text);
    if (codePoints.length === 0 || codePoints.length > MAX_DOCUMENT_CODE_POINTS) {
      fail("A DATA-30 document is empty or exceeds the per-document code-point limit.", "DATA30_DOCUMENT_SIZE_INVALID");
    }
    if (/[\uD800-\uDBFF](?![\uDC00-\uDFFF])|(?<![\uD800-\uDBFF])[\uDC00-\uDFFF]/u.test(document.text)) {
      fail("A DATA-30 document contains an unpaired UTF-16 surrogate.", "DATA30_DOCUMENT_UNICODE_INVALID");
    }
    documentIds.add(document.documentId);
    sourceIds.add(document.sourceId);
    texts.add(document.text);
    perTag.set(document.variantTag, (perTag.get(document.variantTag) ?? 0) + 1);
  }
  const missingTags = target.targetTags.filter(tag => (perTag.get(tag) ?? 0) !== EXPECTED_DOCUMENTS_PER_TAG);
  if (missingTags.length > 0) {
    fail("Every one of the 97 DATA-30 tags must contain exactly 20 records; invalid tags: " + missingTags.join(", "), "DATA30_VARIANT_COVERAGE_INVALID");
  }
  return Object.freeze({
    datasetId: registry.datasetId,
    documentCount: documents.length,
    baseLanguageCount: target.baseLanguages.length,
    variantCount: target.targetTags.length,
    targetTags: target.targetTags,
    baseLanguages: target.baseLanguages,
    perTagDocumentCounts: Object.freeze(Object.fromEntries(perTag)),
    provenanceClass: provenance.authorshipClass,
    humanAuthored: false,
    thirdPartyContentUsed: false,
    goldStatus: "not-gold",
  });
}

export function splitData30OwnedCorpus(documents, targetTags, holdoutPerTag = HOLDOUT_DOCUMENTS_PER_TAG) {
  if (!Number.isInteger(holdoutPerTag) || holdoutPerTag < 1 || holdoutPerTag >= EXPECTED_DOCUMENTS_PER_TAG) {
    fail("holdoutPerTag must be a positive integer smaller than 20.", "DATA30_HOLDOUT_CONFIGURATION_INVALID");
  }
  const groups = new Map(targetTags.map(tag => [tag, []]));
  for (const document of documents) {
    const group = groups.get(document.variantTag);
    if (!group) fail("Cannot split a document with an unknown variant tag.", "DATA30_DOCUMENT_TAG_MISMATCH");
    group.push(document);
  }
  const training = [];
  const holdout = [];
  for (const tag of targetTags) {
    const group = groups.get(tag) ?? [];
    if (group.length !== EXPECTED_DOCUMENTS_PER_TAG) {
      fail("Cannot create a balanced holdout for " + tag + ".", "DATA30_HOLDOUT_COVERAGE_INVALID");
    }
    const ordered = [...group].sort((left, right) => {
      const leftHash = sha256(left.documentId);
      const rightHash = sha256(right.documentId);
      return leftHash < rightHash ? -1 : leftHash > rightHash ? 1 : left.documentId < right.documentId ? -1 : 1;
    });
    training.push(...ordered.slice(0, ordered.length - holdoutPerTag));
    holdout.push(...ordered.slice(ordered.length - holdoutPerTag));
  }
  const trainingIds = new Set(training.map(document => document.documentId));
  if (holdout.some(document => trainingIds.has(document.documentId)) ||
      training.length + holdout.length !== documents.length) {
    fail("The DATA-30 train/holdout split overlaps or loses records.", "DATA30_HOLDOUT_LEAKAGE");
  }
  return Object.freeze({
    training: Object.freeze(training),
    holdout: Object.freeze(holdout),
    trainingDocumentCount: training.length,
    holdoutDocumentCount: holdout.length,
    holdoutPerTag,
    splitMethod: "stable-sha256-document-id-within-each-exact-variant-tag",
  });
}

export async function loadData30OwnedCorpus(options = {}) {
  const area2Root = path.resolve(options.area2Root ?? AREA2_ROOT);
  const corpusDirectory = path.resolve(options.corpusDirectory ?? path.join(area2Root, "data", "original-written-corpus-30"));
  const targetRegistryPath = path.resolve(options.targetRegistryPath ?? path.join(area2Root, "data", "source-corpus-intake", "target-registry.json"));
  if (!isWithin(area2Root, corpusDirectory) || !isWithin(area2Root, targetRegistryPath)) {
    fail("DATA-30 corpus and target registry must remain inside the Area 2 repository folder.", "DATA30_INPUT_PATH_INVALID");
  }
  const registryBytes = await readFile(path.join(corpusDirectory, "registry.json"));
  const targetBytes = await readFile(targetRegistryPath);
  const registry = parseJson(new TextDecoder("utf-8", { fatal: true }).decode(registryBytes), "DATA-30 registry");
  const targetRegistry = parseJson(new TextDecoder("utf-8", { fatal: true }).decode(targetBytes), "DATA-30 target registry");
  if (!Array.isArray(registry.corpusFiles) ||
      registry.corpusFiles.length !== registry.corpusShardCount ||
      registry.corpusFiles.length !== 15) {
    fail("The DATA-30 registry must list exactly its 15 declared corpus shards.", "DATA30_CORPUS_SHARDS_MISSING");
  }
  const documents = [];
  const shardHashes = [];
  const seenPaths = new Set();
  for (const relativePath of registry.corpusFiles) {
    if (typeof relativePath !== "string" ||
        !relativePath.startsWith("data/original-written-corpus-30/") ||
        !relativePath.endsWith(".jsonl") || seenPaths.has(relativePath)) {
      fail("The DATA-30 shard manifest contains an invalid or duplicate path.", "DATA30_CORPUS_SHARD_PATH_INVALID");
    }
    seenPaths.add(relativePath);
    const shardPath = path.resolve(area2Root, relativePath);
    if (!isWithin(corpusDirectory, shardPath)) fail("A DATA-30 shard escapes the canonical DATA-30 corpus directory.", "DATA30_CORPUS_SHARD_PATH_INVALID");
    const bytes = await readFile(shardPath);
    const text = new TextDecoder("utf-8", { fatal: true }).decode(bytes);
    shardHashes.push(Object.freeze({ relativePath, byteLength: bytes.byteLength, sha256: sha256(bytes) }));
    const lines = text.split(/\r?\n/u);
    for (let index = 0; index < lines.length; index++) {
      const line = lines[index];
      if (!line || line.trim() === "") continue;
      documents.push(parseJson(line, relativePath + ":" + (index + 1)));
    }
  }
  const validation = validateData30OwnedCorpus({ registry, targetRegistry, documents });
  const manifest = {
    datasetId: registry.datasetId,
    registrySha256: sha256(registryBytes),
    targetRegistrySha256: sha256(targetBytes),
    shardHashes,
    documentCount: validation.documentCount,
    baseLanguageCount: validation.baseLanguageCount,
    variantCount: validation.variantCount,
    targetTags: validation.targetTags,
    provenanceClass: validation.provenanceClass,
    humanAuthored: validation.humanAuthored,
    thirdPartyContentUsed: validation.thirdPartyContentUsed,
    goldStatus: validation.goldStatus,
  };
  return Object.freeze({
    registry,
    targetRegistry,
    documents: Object.freeze(documents),
    validation,
    shardHashes: Object.freeze(shardHashes),
    registrySha256: manifest.registrySha256,
    targetRegistrySha256: manifest.targetRegistrySha256,
    manifestSha256: sha256(JSON.stringify(manifest)),
  });
}

export function createData30OwnedTrainingPlan(corpus, holdoutPerTag = HOLDOUT_DOCUMENTS_PER_TAG) {
  const split = splitData30OwnedCorpus(corpus.documents, corpus.validation.targetTags, holdoutPerTag);
  return Object.freeze({
    ...split,
    trainingDocuments: Object.freeze(split.training.map(document => Object.freeze({
      sourceId: corpus.registry.datasetId,
      languageTag: document.variantTag,
      text: document.text,
    }))),
    holdoutDocuments: Object.freeze(split.holdout.map(document => Object.freeze({
      sourceId: corpus.registry.datasetId,
      languageTag: document.variantTag,
      text: document.text,
    }))),
  });
}

async function assertPrivateOutputAvailable(target, overwrite) {
  if (isWithin(REPOSITORY_ROOT, target)) {
    fail("Neural checkpoints and reports must be written outside the Git repository.", "DATA30_NEURAL_OUTPUT_PATH_INVALID");
  }
  try {
    await access(target);
    if (!overwrite) fail("Output already exists; pass --overwrite to replace it.", "DATA30_NEURAL_OUTPUT_EXISTS");
  } catch (error) {
    if (error?.code !== "ENOENT") throw error;
  }
}

async function writePrivateFile(target, content, overwrite) {
  if (isWithin(REPOSITORY_ROOT, target)) {
    fail("Neural checkpoints and reports must be written outside the Git repository.", "DATA30_NEURAL_OUTPUT_PATH_INVALID");
  }
  const directory = path.dirname(target);
  await mkdir(directory, { recursive: true, mode: 0o700 });
  const stat = await lstat(directory);
  if (!stat.isDirectory() || stat.isSymbolicLink()) {
    fail("Private output directory must be a real non-symlink directory.", "DATA30_NEURAL_OUTPUT_DIRECTORY_INVALID");
  }
  const temporary = target + ".tmp-" + process.pid;
  try {
    await writeFile(temporary, content, { encoding: "utf8", flag: "wx", mode: 0o600 });
    await rename(temporary, target);
  } catch (error) {
    await rm(temporary, { force: true });
    throw error;
  }
}

/**
 * Context-free per-tag majority-character baseline. It is intentionally
 * weaker than the neural context model and gives a reproducible floor for
 * interpreting next-code-point accuracy without claiming linguistic quality.
 */
export function evaluateData30PerTagFrequencyBaseline(trainingDocuments, holdoutDocuments) {
  if (!Array.isArray(trainingDocuments) || trainingDocuments.length === 0 ||
      !Array.isArray(holdoutDocuments) || holdoutDocuments.length === 0) {
    fail("Frequency baseline requires non-empty train and holdout documents.", "DATA30_BASELINE_INPUT_INVALID");
  }
  const countsByTag = new Map();
  for (const document of trainingDocuments) {
    if (!document || typeof document.languageTag !== "string" || typeof document.text !== "string") {
      fail("Frequency baseline training document is malformed.", "DATA30_BASELINE_INPUT_INVALID");
    }
    const counts = countsByTag.get(document.languageTag) ?? new Map();
    for (const point of Array.from(normalizeUnicodeCanonical(document.text))) {
      counts.set(point, (counts.get(point) ?? 0) + 1);
    }
    countsByTag.set(document.languageTag, counts);
  }
  const predictionByTag = new Map();
  for (const [tag, counts] of countsByTag) {
    const ranked = [...counts.entries()].sort((a, b) => b[1] - a[1] || (a[0] < b[0] ? -1 : a[0] > b[0] ? 1 : 0));
    if (!ranked[0]) fail("Frequency baseline has no character for " + tag, "DATA30_BASELINE_INPUT_INVALID");
    predictionByTag.set(tag, ranked[0][0]);
  }
  const metricsByTag = new Map();
  for (const document of holdoutDocuments) {
    if (!document || typeof document.languageTag !== "string" || typeof document.text !== "string") {
      fail("Frequency baseline holdout document is malformed.", "DATA30_BASELINE_INPUT_INVALID");
    }
    const prediction = predictionByTag.get(document.languageTag);
    if (prediction === undefined) fail("Frequency baseline has no train partition for " + document.languageTag, "DATA30_BASELINE_TAG_MISSING");
    const points = Array.from(normalizeUnicodeCanonical(document.text));
    const row = metricsByTag.get(document.languageTag) ?? { examples: 0, correct: 0 };
    for (let index = 1; index < points.length; index++) {
      row.examples++;
      if (points[index] === prediction) row.correct++;
    }
    metricsByTag.set(document.languageTag, row);
  }
  const perLanguage = [...metricsByTag.entries()].sort((a, b) => a[0].localeCompare(b[0])).map(([languageTag, row]) => ({
    languageTag,
    examples: row.examples,
    nextCodePointTop1Accuracy: row.examples === 0 ? 0 : row.correct / row.examples,
  }));
  const examples = perLanguage.reduce((sum, row) => sum + row.examples, 0);
  const correct = perLanguage.reduce((sum, row) => sum + row.examples * row.nextCodePointTop1Accuracy, 0);
  return Object.freeze({
    kind: "per-tag-unigram-majority-character",
    examples,
    nextCodePointTop1Accuracy: examples === 0 ? 0 : correct / examples,
    macroNextCodePointTop1Accuracy: perLanguage.length === 0 ? 0 :
      perLanguage.reduce((sum, row) => sum + row.nextCodePointTop1Accuracy, 0) / perLanguage.length,
    languagesEvaluated: perLanguage.length,
    perLanguage: Object.freeze(perLanguage),
    interpretation: "Context-free most-frequent training character per exact tag; diagnostic baseline only, not a language-quality metric.",
  });
}

export function parseData30NeuralTrainingArgs(args) {
  const options = {
    outputPath: DEFAULT_OUTPUT,
    epochs: 1,
    learningRate: 0.02,
    embeddingSize: 4,
    maxVocabulary: 512,
    seed: 30_120_626,
    overwrite: false,
    help: false,
  };
  const seen = new Set();
  for (const argument of args) {
    if (argument === "--help") { options.help = true; continue; }
    if (argument === "--overwrite") { options.overwrite = true; continue; }
    const match = /^--(output|epochs|learning-rate|embedding-size|max-vocabulary|seed)=(.*)$/u.exec(argument);
    if (!match || seen.has(match[1])) fail("Unsupported or duplicate option: " + argument, "DATA30_NEURAL_ARGUMENT_INVALID");
    seen.add(match[1]);
    const value = match[2];
    if (match[1] === "output") options.outputPath = path.resolve(value);
    else if (match[1] === "epochs") options.epochs = Number(value);
    else if (match[1] === "learning-rate") options.learningRate = Number(value);
    else if (match[1] === "embedding-size") options.embeddingSize = Number(value);
    else if (match[1] === "max-vocabulary") options.maxVocabulary = Number(value);
    else if (match[1] === "seed") options.seed = Number(value);
  }
  if (!Number.isInteger(options.epochs) || options.epochs < 1 || options.epochs > 20 ||
      !Number.isFinite(options.learningRate) || options.learningRate <= 0 || options.learningRate > 1 ||
      !Number.isInteger(options.embeddingSize) || options.embeddingSize < 2 || options.embeddingSize > 128 ||
      !Number.isInteger(options.maxVocabulary) || options.maxVocabulary < EXPECTED_VARIANT_COUNT + 1 || options.maxVocabulary > 4096 ||
      !Number.isSafeInteger(options.seed)) {
    fail("Neural training hyperparameters are outside their supported limits.", "DATA30_NEURAL_ARGUMENT_INVALID");
  }
  return Object.freeze(options);
}

export async function trainData30OwnedNeuralRuntime30(options = {}) {
  const corpus = await loadData30OwnedCorpus(options);
  const plan = createData30OwnedTrainingPlan(corpus, options.holdoutPerTag ?? HOLDOUT_DOCUMENTS_PER_TAG);
  const authorizedSourceIds = new Set([corpus.registry.datasetId]);
  const checkpoint = trainRuntime30NeuralModel(plan.trainingDocuments, {
    authorizedSourceIds,
    manifestSha256: corpus.manifestSha256,
    seed: options.seed ?? 30_120_626,
    epochs: options.epochs ?? 1,
    learningRate: options.learningRate ?? 0.02,
    embeddingSize: options.embeddingSize ?? 4,
    maxVocabulary: options.maxVocabulary ?? 512,
  });
  const evaluation = evaluateRuntime30NeuralModel(checkpoint, plan.holdoutDocuments);
  const frequencyBaseline = evaluateData30PerTagFrequencyBaseline(plan.trainingDocuments, plan.holdoutDocuments);
  const checkpointJson = serializeRuntime30NeuralCheckpoint(checkpoint) + "\n";
  const checkpointSha256 = sha256(checkpointJson);
  const report = Object.freeze({
    schemaVersion: "1.0.0",
    trainingRunId: "RUNTIME30-DATA30-OWNED-NEURAL-2026-12-06-" + corpus.manifestSha256.slice(0, 12),
    trainedAt: new Date().toISOString(),
    modelId: checkpoint.modelId,
    modelVersion: checkpoint.modelVersion,
    checkpointSchema: checkpoint.schema,
    checkpointSha256,
    checkpointBytes: Buffer.byteLength(checkpointJson, "utf8"),
    manifestSha256: corpus.manifestSha256,
    registrySha256: corpus.registrySha256,
    targetRegistrySha256: corpus.targetRegistrySha256,
    shardHashes: corpus.shardHashes,
    dataClassification: "project-authored-synthetic-original-not-human-gold",
    humanAuthored: false,
    thirdPartyContentUsed: false,
    goldStatus: "not-gold",
    documentCount: corpus.validation.documentCount,
    baseLanguageCount: corpus.validation.baseLanguageCount,
    variantCount: corpus.validation.variantCount,
    trainingDocumentCount: plan.trainingDocumentCount,
    holdoutDocumentCount: plan.holdoutDocumentCount,
    trainingDocumentsByTag: Object.fromEntries(checkpoint.languageTags.map(tag => [
      tag, plan.trainingDocuments.filter(document => document.languageTag === tag).length,
    ])),
    holdoutDocumentsByTag: Object.fromEntries(checkpoint.languageTags.map(tag => [
      tag, plan.holdoutDocuments.filter(document => document.languageTag === tag).length,
    ])),
    hyperparameters: {
      seed: checkpoint.seed,
      epochs: checkpoint.epochs,
      learningRate: checkpoint.learningRate,
      embeddingSize: checkpoint.embeddingSize,
      maxVocabulary: checkpoint.vocabulary.length,
    },
    documentsPerTag: EXPECTED_DOCUMENTS_PER_TAG,
    holdoutPerTag: plan.holdoutPerTag,
    splitMethod: plan.splitMethod,
    languageTags: checkpoint.languageTags,
    training: checkpoint.training,
    evaluation,
    frequencyBaseline,
    comparisonToFrequencyBaseline: {
      top1AccuracyDifference: evaluation.nextCodePointTop1Accuracy - frequencyBaseline.nextCodePointTop1Accuracy,
      macroTop1AccuracyDifference: evaluation.perLanguage.reduce((sum, row) => sum + row.nextCodePointTop1Accuracy, 0) / Math.max(1, evaluation.perLanguage.length) - frequencyBaseline.macroNextCodePointTop1Accuracy,
    },
    interpretation: "Internal evaluation on a disjoint holdout from the same project-authored synthetic dataset; not independent linguistic gold and not evidence of human-authentic coverage.",
  });
  const outputPath = path.resolve(options.outputPath ?? DEFAULT_OUTPUT);
  const reportPath = path.resolve(options.reportPath ?? outputPath.replace(/\.json$/iu, ".report.json"));
  if (outputPath === reportPath) fail("Checkpoint and report paths must be different.", "DATA30_NEURAL_OUTPUT_PATH_COLLISION");
  if (!outputPath.toLowerCase().endsWith(".json") || !reportPath.toLowerCase().endsWith(".json")) {
    fail("Checkpoint and report outputs must use .json paths.", "DATA30_NEURAL_OUTPUT_PATH_INVALID");
  }
  const overwrite = options.overwrite ?? false;
  await assertPrivateOutputAvailable(outputPath, overwrite);
  await assertPrivateOutputAvailable(reportPath, overwrite);
  await writePrivateFile(outputPath, checkpointJson, overwrite);
  await writePrivateFile(reportPath, JSON.stringify(report, null, 2) + "\n", overwrite);
  return Object.freeze({ outputPath, reportPath, report });
}

function main() {
  const options = parseData30NeuralTrainingArgs(process.argv.slice(2));
  if (options.help) {
    process.stdout.write("Usage: node scripts/train-data30-owned-neural-runtime30.mjs [--output=PATH] [--epochs=N] [--learning-rate=N] [--embedding-size=N] [--max-vocabulary=N] [--seed=N] [--overwrite]\n");
    return;
  }
  trainData30OwnedNeuralRuntime30(options).then(result => {
    process.stdout.write(JSON.stringify({
      status: "trained",
      outputPath: result.outputPath,
      reportPath: result.reportPath,
      report: result.report,
    }) + "\n");
  }).catch(error => {
    process.stderr.write(JSON.stringify({ status: "failed", code: error?.code ?? "UNEXPECTED_ERROR", message: error?.message ?? "Unknown error" }) + "\n");
    process.exitCode = 1;
  });
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) main();
