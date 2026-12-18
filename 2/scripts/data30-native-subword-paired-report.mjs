import { createHash } from "node:crypto";

const fail = message => { throw new TypeError("DATA-30 native BPE paired report: " + message); };
const isObject = value => value !== null && typeof value === "object" && !Array.isArray(value);
const isPositiveInteger = value => Number.isSafeInteger(value) && value > 0;
const normalizeComparisonText = text => text.normalize("NFKC")
  .replace(/\r\n?/gu, "\n")
  .toLowerCase()
  .replace(/\s+/gu, " ")
  .trim();
const hashComparisonText = text => createHash("sha256")
  .update(normalizeComparisonText(text), "utf8").digest("hex");
const isMetric = value => isObject(value) && Number.isFinite(value.bitsPerByte) &&
  value.bitsPerByte > 0 && Number.isFinite(value.perplexity) && value.perplexity > 0 &&
  isPositiveInteger(value.samples);

function validateMetricGroups(overall, byLanguage, byVariant, heldOutDocuments, label) {
  if (!isMetric(overall)) fail(label + " overall held-out metric is incomplete.");
  for (const [group, rows, field, expected] of [
    ["language", byLanguage, "language", 30],
    ["variant", byVariant, "variant", 97]
  ]) {
    if (!isObject(rows) || Object.keys(rows).length !== expected) {
      fail(label + " " + group + " metrics must contain exactly " + expected + " groups.");
    }
    const expectedDocuments = new Map();
    for (const row of heldOutDocuments) {
      const key = row[field];
      expectedDocuments.set(key, (expectedDocuments.get(key) ?? 0) + 1);
    }
    if (expectedDocuments.size !== expected ||
        Object.keys(rows).some(key => !expectedDocuments.has(key)) ||
        [...expectedDocuments.keys()].some(key => !Object.hasOwn(rows, key))) {
      fail(label + " " + group + " metric keys do not match the exact held-out split.");
    }
    for (const [key, metric] of Object.entries(rows)) {
      if (!key || !isMetric(metric)) fail(label + " has an invalid " + group + " metric: " + key);
      const documentCount = expectedDocuments.get(key);
      if (!isPositiveInteger(metric.documents) || metric.documents !== documentCount ||
          !isPositiveInteger(metric.sampleLimit) ||
          !Number.isFinite(metric.samplesPerDocument) || metric.samplesPerDocument < 0 ||
          Math.abs(metric.samplesPerDocument - metric.samples / metric.documents) > 1e-9) {
        fail(label + " " + group + " metric has an invalid document-depth receipt: " + key);
      }
    }
  }
}

function createEvaluationIdentity(documents) {
  if (!Array.isArray(documents) || documents.length < 97) {
    fail("the project-owned held-out split must contain at least 97 documents.");
  }
  const seen = new Set();
  const seenComparisonTexts = new Set();
  const rows = documents.map((row, index) => {
    if (!isObject(row) || row.split !== "test" ||
        typeof row.documentId !== "string" || !row.documentId ||
        typeof row.language !== "string" || !row.language ||
        typeof row.variant !== "string" || !row.variant ||
        typeof row.text !== "string" || !row.text.length) {
      fail("held-out document " + (index + 1) + " is missing its test partition, identity, locale or text.");
    }
    if (seen.has(row.documentId)) fail("held-out document IDs must be unique.");
    seen.add(row.documentId);
    const normalizedTextHash = hashComparisonText(row.text);
    if (normalizedTextHash === hashComparisonText("")) {
      fail("held-out documents must contain non-whitespace comparison text.");
    }
    const comparisonTextSha256 = row.language + "|" + normalizedTextHash;
    if (seenComparisonTexts.has(comparisonTextSha256)) {
      fail("held-out split must not contain duplicate normalized document text.");
    }
    seenComparisonTexts.add(comparisonTextSha256);
    const textSha256 = createHash("sha256")
      .update(row.text.normalize("NFC"), "utf8").digest("hex");
    return {
      documentId: row.documentId,
      language: row.language,
      variant: row.variant,
      textSha256
    };
  }).sort((left, right) => left.documentId.localeCompare(right.documentId));
  const languages = new Set(rows.map(row => row.language));
  const variants = new Set(rows.map(row => row.variant));
  if (languages.size !== 30 || variants.size !== 97) {
    fail("held-out documents must cover exactly 30 base languages and 97 exact variants.");
  }
  return {
    testSplitFingerprint: createHash("sha256").update(JSON.stringify(rows), "utf8").digest("hex"),
    method: "sha256 of sorted held-out document IDs, exact locale tags and normalized text hashes",
    testDocuments: rows.length
  };
}

const NATIVE_PROFILE_MODEL_RANGES = Object.freeze({
  embeddingSize: [4, 32],
  hiddenSize: [8, 64],
  contextLength: [2, 8],
  epochs: [1, 100],
  maxSamples: [100, 250000],
  perDocumentLimit: [1, 100000],
  perLocaleSampleLimit: [1, 100000],
  perExternalLocaleSampleLimit: [1, 1000],
  perLanguageSampleLimit: [1, 100000]
});
const NATIVE_PROFILE_TOKENIZER_RANGES = Object.freeze({
  maxVocabulary: [300, 8192],
  maxMergeOperations: [0, 8000],
  minPairFrequency: [2, 1000000]
});
const NATIVE_PROFILE_DATA_SELECTION_RANGES = Object.freeze({
  tokenizerDocumentsPerLanguage: [1, 8192],
  subwordTrainingDocumentCapPerLanguage: [0, 100000]
});

function validateTrainingProfile(profile) {
  if (profile === undefined || profile === null) return null;
  if (!isObject(profile) || typeof profile.experimentId !== "string" ||
      !/^[a-z0-9][a-z0-9._-]{0,47}$/iu.test(profile.experimentId) ||
      !isObject(profile.model) || !isObject(profile.tokenizer) ||
      !isObject(profile.dataSelection) || !isObject(profile.optimizer) ||
      Object.keys(profile).length !== 9) {
    fail("training profile is missing its bounded experiment identity, model, tokenizer, data-selection or optimizer settings.");
  }
  const model = {};
  for (const [key, [minimum, maximum]] of Object.entries(NATIVE_PROFILE_MODEL_RANGES)) {
    if (!Number.isSafeInteger(profile.model[key]) ||
        profile.model[key] < minimum || profile.model[key] > maximum) {
      fail("training profile has an invalid model setting: " + key);
    }
    model[key] = profile.model[key];
  }
  if (Object.keys(profile.model).length !== Object.keys(NATIVE_PROFILE_MODEL_RANGES).length) {
    fail("training profile contains unsupported model settings.");
  }
  const tokenizer = {};
  for (const [key, [minimum, maximum]] of Object.entries(NATIVE_PROFILE_TOKENIZER_RANGES)) {
    if (!Number.isSafeInteger(profile.tokenizer[key]) ||
        profile.tokenizer[key] < minimum || profile.tokenizer[key] > maximum) {
      fail("training profile has an invalid tokenizer setting: " + key);
    }
    tokenizer[key] = profile.tokenizer[key];
  }
  if (Object.keys(profile.tokenizer).length !== Object.keys(NATIVE_PROFILE_TOKENIZER_RANGES).length) {
    fail("training profile contains unsupported tokenizer settings.");
  }
  const dataSelection = {};
  for (const [key, [minimum, maximum]] of Object.entries(NATIVE_PROFILE_DATA_SELECTION_RANGES)) {
    if (!Number.isSafeInteger(profile.dataSelection[key]) ||
        profile.dataSelection[key] < minimum || profile.dataSelection[key] > maximum) {
      fail("training profile has an invalid data-selection setting: " + key);
    }
    dataSelection[key] = profile.dataSelection[key];
  }
  if (Object.keys(profile.dataSelection).length !== Object.keys(NATIVE_PROFILE_DATA_SELECTION_RANGES).length) {
    fail("training profile contains unsupported data-selection settings.");
  }
  const optimizer = {};
  for (const key of ["mlpSeed", "transformerSeed"]) {
    if (!Number.isSafeInteger(profile.optimizer[key]) || profile.optimizer[key] < 1 ||
        profile.optimizer[key] > 0xffffffff) {
      fail("training profile has an invalid optimizer seed: " + key);
    }
    optimizer[key] = profile.optimizer[key];
  }
  if (typeof profile.optimizer.balanceSourceFamilies !== "boolean" ||
      Object.keys(profile.optimizer).length !== 3 ||
      !Number.isFinite(profile.mlpLearningRate) || profile.mlpLearningRate < 0.000001 ||
      profile.mlpLearningRate > 0.1 || !Number.isFinite(profile.transformerLearningRate) ||
      profile.transformerLearningRate < 0.000001 || profile.transformerLearningRate > 0.1 ||
      !Number.isFinite(profile.transformerGradientClipNorm) ||
      profile.transformerGradientClipNorm < 0.000001 ||
      profile.transformerGradientClipNorm > 100) {
    fail("training profile contains unsupported settings or learning rates.");
  }
  // The producer fingerprints the exact JSON property order it emits.
  // Validate every field above, then hash the original payload minus its digest;
  // rebuilding nested objects can reorder keys and invalidate equivalent profiles.
  const fingerprintedProfile = { ...profile };
  delete fingerprintedProfile.profileFingerprint;
  const fingerprint = createHash("sha256")
    .update(JSON.stringify(fingerprintedProfile), "utf8").digest("hex");
  const canonical = {
    experimentId: profile.experimentId,
    model,
    tokenizer,
    dataSelection,
    optimizer: { ...optimizer, balanceSourceFamilies: profile.optimizer.balanceSourceFamilies },
    mlpLearningRate: profile.mlpLearningRate,
    transformerLearningRate: profile.transformerLearningRate,
    transformerGradientClipNorm: profile.transformerGradientClipNorm
  };
  if (profile.profileFingerprint !== fingerprint) {
    fail("training profile fingerprint does not match its effective configuration.");
  }
  return Object.freeze({ ...canonical, profileFingerprint: fingerprint });
}

function validateOptimizerReceipt(model, label) {
  const training = model?.training;
  if (!isObject(training) || !isPositiveInteger(training.samples) ||
      !isObject(training.samplesBySource) || !isObject(training.samplesByLanguageAndSource)) {
    fail(label + " has no complete optimizer source-consumption receipt.");
  }
  const bySource = Object.fromEntries(Object.entries(training.samplesBySource)
    .sort(([left], [right]) => left.localeCompare(right)));
  const byLanguageAndSource = Object.fromEntries(Object.entries(training.samplesByLanguageAndSource)
    .sort(([left], [right]) => left.localeCompare(right)));
  const sourceTotals = new Map();
  let languageSourceTotal = 0;
  for (const [sourceId, count] of Object.entries(bySource)) {
    if (!sourceId || !isPositiveInteger(count)) fail(label + " has an invalid source sample count.");
    sourceTotals.set(sourceId, 0);
  }
  for (const [pair, count] of Object.entries(byLanguageAndSource)) {
    const separator = pair.lastIndexOf("|");
    if (separator < 1 || separator === pair.length - 1 || !isPositiveInteger(count)) {
      fail(label + " has an invalid language-source sample receipt.");
    }
    const sourceId = pair.slice(separator + 1);
    if (!sourceTotals.has(sourceId)) fail(label + " language-source receipt refers to an unknown source.");
    sourceTotals.set(sourceId, sourceTotals.get(sourceId) + count);
    languageSourceTotal += count;
    if (!Number.isSafeInteger(languageSourceTotal)) fail(label + " language-source sample total overflows.");
  }
  const sourceTotal = Object.values(bySource).reduce((sum, count) => {
    const next = sum + count;
    if (!Number.isSafeInteger(next)) fail(label + " source sample total overflows.");
    return next;
  }, 0);
  if (sourceTotal !== training.samples || languageSourceTotal !== training.samples ||
      [...sourceTotals].some(([sourceId, count]) => bySource[sourceId] !== count)) {
    fail(label + " source and language-source receipts do not reconcile with optimizer samples.");
  }
  return {
    samples: training.samples,
    samplesBySource: bySource,
    samplesByLanguageAndSource: byLanguageAndSource,
    completedEpochs: training.completedEpochs ?? training.epochs ?? null,
    resumedFromEpoch: training.resumedFromEpoch ?? 0,
    checkpointFingerprint: training.checkpointFingerprint ?? null
  };
}

/**
 * Build a compact, privacy-safe paired-run envelope for the native BPE MLP and
 * Transformer already trained by the DATA-30 autoregressive training job.
 * Source counts are taken from the exact subword training feed; optimizer
 * samples are reported separately and must reconcile independently.
 */
export function createData30NativeSubwordPairedReport({
  heldOutDocuments,
  trainingDocuments,
  tokenizerVersion,
  mlp,
  transformer,
  mlpEvaluation,
  mlpByLanguage,
  mlpByVariant,
  transformerEvaluation,
  transformerByLanguage,
  transformerByVariant,
  trainingProfile
}) {
  const evaluationIdentity = createEvaluationIdentity(heldOutDocuments);
  const resolvedTrainingProfile = validateTrainingProfile(trainingProfile);
  if (!Array.isArray(trainingDocuments) || trainingDocuments.length < 1) {
    fail("the exact BPE training feed must contain training documents.");
  }
  const heldOutDocumentIds = new Set(heldOutDocuments.map(row => row.documentId));
  const heldOutTextHashes = new Set(heldOutDocuments.map(row => row.language + "|" + hashComparisonText(row.text)));
  const documentIds = new Set();
  const trainingTextHashes = new Set();
  const documentsBySource = new Map();
  for (const [index, row] of trainingDocuments.entries()) {
    if (!isObject(row) || row.split !== "train" ||
        typeof row.documentId !== "string" || !row.documentId ||
        typeof row.sourceId !== "string" || !row.sourceId ||
        typeof row.language !== "string" || !row.language ||
        typeof row.variant !== "string" || !row.variant ||
        typeof row.text !== "string" || !row.text.length) {
      fail("BPE training document " + (index + 1) + " is not a provenance-labelled train-only row.");
    }
    if (documentIds.has(row.documentId)) fail("BPE training document IDs must be unique.");
    if (heldOutDocumentIds.has(row.documentId)) {
      fail("BPE training document IDs must be disjoint from the held-out test split.");
    }
    documentIds.add(row.documentId);
    const normalizedTextHash = hashComparisonText(row.text);
    if (normalizedTextHash === hashComparisonText("")) {
      fail("BPE training documents must contain non-whitespace comparison text.");
    }
    const textHash = row.language + "|" + normalizedTextHash;
    if (heldOutTextHashes.has(textHash)) {
      fail("BPE training text must be content-disjoint from the held-out test split after NFKC, case and whitespace normalization.");
    }
    if (trainingTextHashes.has(textHash)) {
      fail("BPE training feed contains duplicate NFC-normalized document text or NFKC/case/whitespace-equivalent text.");
    }
    trainingTextHashes.add(textHash);
    if (!documentsBySource.has(row.sourceId)) documentsBySource.set(row.sourceId, []);
    documentsBySource.get(row.sourceId).push(row);
  }

  const mlpReceipt = validateOptimizerReceipt(mlp, "BPE MLP");
  const transformerReceipt = validateOptimizerReceipt(transformer, "BPE Transformer");
  for (const [label, receipt] of [["BPE MLP", mlpReceipt], ["BPE Transformer", transformerReceipt]]) {
    for (const sourceId of Object.keys(receipt.samplesBySource)) {
      if (!documentsBySource.has(sourceId)) fail(label + " consumed samples from a source absent from its declared training feed.");
    }
  }

  const externalSources = [];
  const notConsumedByEitherOptimizer = [];
  for (const [sourceId, rows] of [...documentsBySource].sort(([left], [right]) => left.localeCompare(right))) {
    if (sourceId.startsWith("AREA2-DATA")) continue;
    const mlpSamples = mlpReceipt.samplesBySource[sourceId] ?? 0;
    const transformerSamples = transformerReceipt.samplesBySource[sourceId] ?? 0;
    if (mlpSamples === 0 && transformerSamples === 0) {
      notConsumedByEitherOptimizer.push({ sourceId, trainingDocuments: rows.length });
      continue;
    }
    if (mlpSamples === 0 || transformerSamples === 0) {
      fail("external source " + sourceId + " was not consumed by both BPE optimizers.");
    }
    const versions = [...new Set(rows.map(row => row.sourceVersion))];
    const licenses = [...new Set(rows.map(row => row.sourceLicense))]
      .filter(value => typeof value === "string" && value.length > 0)
      .sort((left, right) => left.localeCompare(right));
    if (versions.length !== 1 || typeof versions[0] !== "string" || !versions[0] ||
        licenses.length === 0 || rows.some(row => typeof row.sourceLicense !== "string" || !row.sourceLicense)) {
      fail("external source " + sourceId + " lacks a consistent release or complete per-document license receipt.");
    }
    externalSources.push({
      sourceId,
      documents: rows.length,
      // Wikisource can legitimately combine PD, CC-BY and CC-BY-SA works in
      // the same manifest release. Preserve the full sorted license set.
      license: licenses.length === 1 ? licenses[0] : licenses.join(" + "),
      licenses,
      release: versions[0]
    });
  }

  const externalTrainingDocuments = externalSources.reduce((sum, source) => sum + source.documents, 0);
  const externalSourceIds = externalSources.map(source => source.sourceId);
  validateMetricGroups(mlpEvaluation, mlpByLanguage, mlpByVariant, heldOutDocuments, "BPE MLP");
  validateMetricGroups(transformerEvaluation, transformerByLanguage, transformerByVariant, heldOutDocuments, "BPE Transformer");
  return {
    schemaVersion: "1.0.0",
    status: externalSources.length
      ? "experimental-trained-owned-original-corpus-plus-approved-external-train-only"
      : "experimental-trained-owned-original-corpus-only",
    evaluationIdentity,
    tokenizerVersion: typeof tokenizerVersion === "string" ? tokenizerVersion : null,
    ...(resolvedTrainingProfile ? { trainingProfile: resolvedTrainingProfile } : {}),
    models: {
      subwordMlp: {
        architecture: mlp.architecture,
        version: mlp.version,
        test: mlpEvaluation,
        testByLanguage: mlpByLanguage,
        testByVariant: mlpByVariant
      },
      subwordTransformer: {
        architecture: transformer.architecture,
        version: transformer.version,
        test: transformerEvaluation,
        testByLanguage: transformerByLanguage,
        testByVariant: transformerByVariant
      }
    },
    heldOutEvaluation: {
      source: "project-owned-test-split-only",
      externalExamplesUsed: 0,
      mlp: mlpEvaluation,
      mlpByLanguage,
      mlpByVariant
    },
    optimizerConsumption: {
      mlp: mlpReceipt,
      transformer: transformerReceipt
    },
    training: {
      documents: trainingDocuments.length,
      projectOwnedDocuments: trainingDocuments.filter(row => row.sourceId.startsWith("AREA2-DATA")).length,
      externalDocuments: externalTrainingDocuments,
      notConsumedByEitherOptimizer,
      split: "train-only",
      tokenizerVersion
    },
    trainingFingerprints: {
      mlp: mlpReceipt.checkpointFingerprint,
      transformer: transformerReceipt.checkpointFingerprint
    },
    trainingPolicy: externalSources.length ? {
      externalSourcesUsed: externalSourceIds,
      externalTrainingDocuments
    } : null,
    externalTrainingData: externalSources.length ? {
      enabled: true,
      documents: externalTrainingDocuments,
      split: "train-only",
      evaluationUse: false,
      regionalVariantInference: false,
      sources: externalSources
    } : null,
    humanGold: false,
    comprehensionProven: false,
    productionEligible: false,
    rawTextPublished: false
  };
}
