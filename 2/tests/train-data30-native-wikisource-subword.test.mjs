import test from "node:test";
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { MOT_V111_ASSETS } from "../scripts/audit-mot-v1-11-public-corpus.mjs";
import { readFile } from "node:fs/promises";
import { spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import { compareData30NativeHeldOutGroups, createData30NativeEvaluationIdentity, assertData30NativeOptimizerCoverage, assertData30NativeOptimizerReceiptIntegrity, assertData30NativeTrainingInputCoverage, assertData30NativeEvaluationCoverage, prepareOptionalData30IndicCorpFeed, createData30SourceAcquisitionReceipt, admitData30MotTrainingRecords, isRetryableData30MotAcquisitionFailure, hasData30NativeExternalFallbackSource } from "../scripts/train-data30-native-wikisource-subword.mjs";
import { selectBalancedTokenizerDocuments, trainMultilingualSubwordTokenizer } from "../scripts/multilingual-subword-tokenizer.mjs";
import { trainNeuralSubwordLanguageModel, trainNeuralSubwordTransformer } from "../scripts/neural-subword-language-model.mjs";
import { resolveData30NativeTrainingConfig } from "../scripts/data30-native-training-config.mjs";

const runner = await readFile(new URL("../scripts/train-data30-native-wikisource-subword.mjs", import.meta.url), "utf8");
const wrapper = await readFile(new URL("../scripts/train-wikisource-native-multisource.mjs", import.meta.url), "utf8");
const packageJson = JSON.parse(await readFile(new URL("../package.json", import.meta.url), "utf8"));
const externalPreparer = await readFile(new URL("../scripts/prepare-external-training-corpus.mjs", import.meta.url), "utf8");
const nativeWorkflow = await readFile(new URL("../../.github/workflows/data30-native-multisource-training.yml", import.meta.url), "utf8");

test("native multisource CI explicitly enables MOT and fails closed unless all nine languages reach both optimizers", () => {
  assert.match(nativeWorkflow, /DATA30_ENABLE_MOT_V111_TRAINING: "1"/u);
  assert.match(nativeWorkflow, /DATA30_MOT_MAX_DOCUMENTS_PER_LANGUAGE: "128"/u);
  assert.match(nativeWorkflow, /"multilingual-open-text-mot"/u);
  assert.match(nativeWorkflow, /samplesByLanguageAndSource/u);
  for (const language of MOT_TEST_LANGUAGES) {
    assert.ok(nativeWorkflow.includes('languageSourceCounts[language + "|multilingual-open-text-mot"] > 0'));
  }
  for (const language of ["id", "ro", "tr"]) {
    assert.ok(nativeWorkflow.includes('languageSourceCounts[language + "|wikimedia-wikisource"] > 0'));
  }
  assert.match(nativeWorkflow, /2\/tests\/audit-mot-v1-11-public-corpus\.test\.mjs/u);
});

test("full-budget Wikisource run does not implicitly enable the optional MOT v1.11 source", () => {
  assert.ok(wrapper.includes('if (enableMotV111) process.env.DATA30_ENABLE_MOT_V111_TRAINING = "1";'));
  assert.ok(!wrapper.includes('if (enableMotV111 || enableFullBudget) {\n  process.env.DATA30_ENABLE_MOT_V111_TRAINING = "1";'));
  assert.ok(wrapper.includes('const enableMotV111 = process.argv.includes("--with-mot-v111")'));
});

test("full-budget native wrapper exposes a separate reproducible 48k training mode", () => {
  assert.ok(wrapper.includes('process.argv.includes("--full-budget")'));
  assert.ok(wrapper.includes('wikisource-native-full-v1'));
  assert.ok(wrapper.includes('DATA30_NATIVE_MAX_SAMPLES ??= "48000"'));
  assert.ok(wrapper.includes('DATA30_NATIVE_EPOCHS ??= "3"'));
  assert.ok(wrapper.includes('DATA30_NATIVE_PER_DOCUMENT_LIMIT ??= "64"'));
  assert.ok(wrapper.includes('DATA30_NATIVE_PER_LOCALE_SAMPLE_LIMIT ??= "1600"'));
  assert.ok(wrapper.includes('DATA30_NATIVE_PER_LANGUAGE_SAMPLE_LIMIT ??= "1600"'));
  assert.ok(wrapper.includes('DATA30_NATIVE_TOKENIZER_MAX_VOCABULARY ??= "4096"'));
  assert.ok(wrapper.includes('DATA30_NATIVE_TOKENIZER_MAX_MERGE_OPERATIONS ??= "256"'));
  assert.ok(wrapper.includes('DATA30_NATIVE_TOKENIZER_DOCUMENTS_PER_LANGUAGE ??= "192"'));
  assert.ok(packageJson.scripts["train:wikisource-native:full"].includes("--full-budget"));
});

test("native training profile resolves conservative defaults and a stable fingerprint", () => {
  const first = resolveData30NativeTrainingConfig({});
  const second = resolveData30NativeTrainingConfig({});
  assert.deepEqual(first.model, {
    embeddingSize: 8, hiddenSize: 16, contextLength: 4, epochs: 2,
    maxSamples: 2400, perDocumentLimit: 20, perLocaleSampleLimit: 48,
    perExternalLocaleSampleLimit: 256, perLanguageSampleLimit: 120
  });
  assert.equal(first.mlpLearningRate, 0.025);
  assert.equal(first.transformerLearningRate, 0.015);
  assert.equal(first.experimentId, "default");
  assert.deepEqual(first.tokenizer, {
    maxVocabulary: 768, maxMergeOperations: 128, minPairFrequency: 2
  });
  assert.deepEqual(first.dataSelection, {
    tokenizerDocumentsPerLanguage: 48, subwordTrainingDocumentCapPerLanguage: 0
  });
  assert.deepEqual(first.optimizer, {
    mlpSeed: 30121511, transformerSeed: 30121512, balanceSourceFamilies: true
  });
  assert.match(first.profileFingerprint, /^[a-f0-9]{64}$/u);
  assert.equal(first.profileFingerprint, second.profileFingerprint);
});

test("native training profile fingerprints tokenizer document-selection budgets", () => {
  const baseline = resolveData30NativeTrainingConfig({});
  const candidate = resolveData30NativeTrainingConfig({
    DATA30_NATIVE_TOKENIZER_DOCUMENTS_PER_LANGUAGE: "64"
  });
  assert.equal(candidate.dataSelection.tokenizerDocumentsPerLanguage, 64);
  assert.notEqual(baseline.profileFingerprint, candidate.profileFingerprint);
});

test("native training profile fingerprint changes when tokenizer settings change", () => {
  const baseline = resolveData30NativeTrainingConfig({});
  const candidate = resolveData30NativeTrainingConfig({
    DATA30_NATIVE_TOKENIZER_MAX_VOCABULARY: "512"
  });
  assert.notEqual(baseline.profileFingerprint, candidate.profileFingerprint);
  assert.equal(candidate.tokenizer.maxVocabulary, 512);
});

test("native training profile exposes a larger reproducible 30-language experiment", () => {
  const config = resolveData30NativeTrainingConfig({
    DATA30_NATIVE_MAX_SAMPLES: "48000",
    DATA30_NATIVE_EPOCHS: "3",
    DATA30_NATIVE_CONTEXT_LENGTH: "8",
    DATA30_NATIVE_PER_DOCUMENT_LIMIT: "64",
    DATA30_NATIVE_PER_LOCALE_SAMPLE_LIMIT: "1600",
    DATA30_NATIVE_PER_LANGUAGE_SAMPLE_LIMIT: "1600",
    DATA30_NATIVE_EXPERIMENT_ID: "balanced-48k-context8"
  });
  assert.equal(config.model.maxSamples, 48000);
  assert.equal(config.model.epochs, 3);
  assert.equal(config.model.contextLength, 8);
  assert.equal(config.model.perDocumentLimit, 64);
  assert.equal(config.model.perLocaleSampleLimit, 1600);
  assert.equal(config.model.perLanguageSampleLimit, 1600);
  assert.equal(config.experimentId, "balanced-48k-context8");
  assert.notEqual(config.profileFingerprint,
    resolveData30NativeTrainingConfig({}).profileFingerprint);
});

test("native training profile validates all numeric settings and experiment identifiers", () => {
  for (const [name, value] of [
    ["DATA30_NATIVE_EMBEDDING_SIZE", "3"],
    ["DATA30_NATIVE_HIDDEN_SIZE", "65"],
    ["DATA30_NATIVE_CONTEXT_LENGTH", "9"],
    ["DATA30_NATIVE_EPOCHS", "0"],
    ["DATA30_NATIVE_MAX_SAMPLES", "99"],
    ["DATA30_NATIVE_PER_DOCUMENT_LIMIT", "1.5"],
    ["DATA30_NATIVE_PER_LOCALE_SAMPLE_LIMIT", "-1"],
    ["DATA30_NATIVE_PER_LANGUAGE_SAMPLE_LIMIT", "100001"],
    ["DATA30_NATIVE_MLP_LEARNING_RATE", "NaN"],
    ["DATA30_NATIVE_TRANSFORMER_LEARNING_RATE", "0.2"],
    ["DATA30_NATIVE_TOKENIZER_MAX_VOCABULARY", "299"],
    ["DATA30_NATIVE_TOKENIZER_MAX_MERGE_OPERATIONS", "8001"],
    ["DATA30_NATIVE_TOKENIZER_MIN_PAIR_FREQUENCY", "1"],
    ["DATA30_NATIVE_SUBWORD_TRAINING_DOCUMENT_CAP_PER_LANGUAGE", "-1"],
    ["DATA30_NATIVE_SUBWORD_TRAINING_DOCUMENT_CAP_PER_LANGUAGE", "100001"],
    ["DATA30_NATIVE_EXPERIMENT_ID", "../unsafe"]
  ]) {
    assert.throws(() => resolveData30NativeTrainingConfig({ [name]: value }), /DATA30_NATIVE_|EXPERIMENT_ID/u, name);
  }
  assert.throws(() => resolveData30NativeTrainingConfig({}, { model: { contextLength: 9 } }), /contextLength/u);
  assert.throws(() => resolveData30NativeTrainingConfig({}, { mlpLearningRate: 0 }), /mlpLearningRate/u);
  assert.throws(() => resolveData30NativeTrainingConfig({}, { model: { untrackedSetting: 1 } }), /sin huella de configuración/u);
  assert.throws(() => resolveData30NativeTrainingConfig({}, { tokenizer: { untrackedSetting: 1 } }), /sin huella de configuración/u);
  assert.throws(() => resolveData30NativeTrainingConfig({}, { optimizerSeed: 9 }), /sin huella de configuración/u);
  assert.throws(() => resolveData30NativeTrainingConfig({}, { dataSelection: { untrackedSetting: 5 } }), /sin huella de configuración/u);
});

test("native training profile supports validated API overrides used by deterministic integration tests", () => {
  const config = resolveData30NativeTrainingConfig({}, {
    model: { maxSamples: 120, epochs: 1, perLanguageSampleLimit: 4 },
    tokenizer: { maxVocabulary: 512, maxMergeOperations: 64, minPairFrequency: 3 },
    dataSelection: {
      tokenizerDocumentsPerLanguage: 80,
      subwordTrainingDocumentCapPerLanguage: 512
    },
    mlpLearningRate: 0.01
  });
  assert.equal(config.model.maxSamples, 120);
  assert.equal(config.model.epochs, 1);
  assert.equal(config.model.perLanguageSampleLimit, 4);
  assert.deepEqual(config.tokenizer, { maxVocabulary: 512, maxMergeOperations: 64, minPairFrequency: 3 });
  assert.deepEqual(config.dataSelection, {
    tokenizerDocumentsPerLanguage: 80, subwordTrainingDocumentCapPerLanguage: 512
  });
  assert.equal(config.mlpLearningRate, 0.01);
  assert.equal(config.optimizer.mlpSeed, 30121511);
  assert.equal(config.optimizer.transformerSeed, 30121512);
  assert.equal(config.optimizer.balanceSourceFamilies, true);
  const seeded = resolveData30NativeTrainingConfig({}, {
    optimizer: { mlpSeed: 101, transformerSeed: 202, balanceSourceFamilies: false }
  });
  assert.deepEqual(seeded.optimizer, { mlpSeed: 101, transformerSeed: 202, balanceSourceFamilies: false });
  assert.notEqual(seeded.profileFingerprint, resolveData30NativeTrainingConfig({}).profileFingerprint);
  assert.throws(() => resolveData30NativeTrainingConfig({}, {
    optimizer: { mlpSeed: 0 }
  }), /mlpSeed/u);
  assert.throws(() => resolveData30NativeTrainingConfig({}, {
    optimizer: { balanceSourceFamilies: "true" }
  }), /balanceSourceFamilies/u);
});




const MOT_TEST_LANGUAGES = ["bn", "el", "fa", "ko", "pt", "th", "ur", "vi", "zh"];
const MOT_TEST_ATTRIBUTION = "MOT v1.11 deterministic integration fixture";
function createMotFixture(language, index, text) {
  const asset = MOT_V111_ASSETS.find(item => item.baseLanguage === language);
  const documentId = "mot-" + language + "-" + index;
  const normalizedText = (text ?? ("MOT article " + language + " " + index + " describes a distinct public article paragraph. ").repeat(4)).normalize("NFC");
  return {
    schemaVersion: "1.0.0",
    datasetId: "multilingual-open-text-mot",
    sourceId: "multilingual-open-text-mot",
    datasetVersion: "v1.11",
    license: "CC-BY-4.0",
    attribution: MOT_TEST_ATTRIBUTION,
    sourceUrl: "https://example.org/mot/" + language + "/" + index,
    sourceArchiveSha256: asset.sha256,
    sourceAsset: asset.asset,
    sourceRecordId: documentId,
    documentId,
    title: "MOT fixture article " + language + " " + index,
    authors: ["DATA-30 test fixture"],
    timePublished: null,
    language,
    variant: language,
    split: "train",
    sampleLimit: 24,
    text: normalizedText,
    textSha256: createHash("sha256").update(normalizedText, "utf8").digest("hex")
  };
}

test("MOT native admission checks nine pinned base languages and retains train-only attribution", () => {
  const rows = MOT_TEST_LANGUAGES.flatMap(language =>
    Array.from({ length: 32 }, (_, index) => createMotFixture(language, index)));
  const result = admitData30MotTrainingRecords(
    rows.map(row => JSON.stringify(row)).join("\n") + "\n",
    { expectedAttribution: MOT_TEST_ATTRIBUTION }
  );
  assert.equal(result.admittedDocuments, 288);
  assert.deepEqual(Object.keys(result.admittedByLanguage), MOT_TEST_LANGUAGES);
  assert.ok(Object.values(result.admittedByLanguage).every(count => count === 32));
  assert.ok(Object.values(result.preparedDocumentsByLanguage).every(count => count === 32));
  assert.ok(Object.values(result.duplicateTextsWithinSourceByLanguage).every(count => count === 0));
  assert.ok(Object.values(result.duplicateTextsAgainstExistingTrainByLanguage).every(count => count === 0));
  assert.ok(Object.values(result.heldOutOverlapsByLanguage).every(count => count === 0));
  assert.ok(result.documents.every(row => row.split === "train" &&
    row.sourceId === "multilingual-open-text-mot" &&
    row.sourceVersion === "v1.11" && row.sourceLicense === "CC-BY-4.0" &&
    row.variant === row.language && row.sourceAttribution === MOT_TEST_ATTRIBUTION &&
    Array.isArray(row.sourceAuthors) && row.sourceAuthors.length === 1 &&
    row.sourceUrl.startsWith("https://")));
});

test("MOT native admission excludes held-out overlap and cross-source duplicates", () => {
  const rows = MOT_TEST_LANGUAGES.flatMap(language =>
    Array.from({ length: 34 }, (_, index) => createMotFixture(language, index)));
  const result = admitData30MotTrainingRecords(
    rows.map(row => JSON.stringify(row)).join("\n") + "\n",
    {
      heldOutDocuments: [{ documentId: "held-out-mot", language: rows[0].language, text: rows[0].text }],
      ownedTrainingDocuments: [{ documentId: "owned-train-mot", language: rows[1].language, text: rows[1].text }],
      expectedAttribution: MOT_TEST_ATTRIBUTION
    }
  );
  assert.equal(result.heldOutOverlapRejected, 1);
  assert.equal(result.duplicateTextsRejected, 1);
  assert.equal(result.duplicateTextsAgainstExistingTrain, 1);
  assert.equal(result.duplicateTextsWithinSource, 0);
  assert.equal(result.preparedDocumentsByLanguage.bn, 34);
  assert.equal(result.admittedByLanguage.bn, 32);
  assert.equal(result.heldOutOverlapsByLanguage.bn, 1);
  assert.equal(result.duplicateTextsAgainstExistingTrainByLanguage.bn, 1);
  assert.equal(result.admittedDocuments, 304);
  assert.ok(MOT_TEST_LANGUAGES.every(language => result.admittedByLanguage[language] >= 32));
});

test("MOT native admission fails closed for bad pins, attribution, URLs and insufficient post-dedup coverage", () => {
  const rows = MOT_TEST_LANGUAGES.flatMap(language =>
    Array.from({ length: 32 }, (_, index) => createMotFixture(language, index)));
  const alteredPin = rows.map(row => ({ ...row }));
  alteredPin[0].sourceArchiveSha256 = "0".repeat(64);
  assert.throws(() => admitData30MotTrainingRecords(
    alteredPin.map(row => JSON.stringify(row)).join("\n") + "\n",
    { expectedAttribution: MOT_TEST_ATTRIBUTION }
  ), /immutable asset SHA-256 pin/u);
  const alteredAttribution = rows.map(row => ({ ...row, attribution: "unapproved" }));
  assert.throws(() => admitData30MotTrainingRecords(
    alteredAttribution.map(row => JSON.stringify(row)).join("\n") + "\n",
    { expectedAttribution: MOT_TEST_ATTRIBUTION }
  ), /unapproved schema, source, release, license, attribution or split/u);
  const unsafeUrl = rows.map(row => ({ ...row }));
  unsafeUrl[0].sourceUrl = "http://example.org/mot/unsafe";
  assert.throws(() => admitData30MotTrainingRecords(
    unsafeUrl.map(row => JSON.stringify(row)).join("\n") + "\n",
    { expectedAttribution: MOT_TEST_ATTRIBUTION }
  ), /must be HTTPS/u);
  assert.throws(() => admitData30MotTrainingRecords(
    rows.map(row => JSON.stringify(row)).join("\n") + "\n",
    {
      heldOutDocuments: [{ documentId: "held-out-only", language: rows[0].language, text: rows[0].text }],
      expectedAttribution: MOT_TEST_ATTRIBUTION
    }
  ), error => {
    assert.equal(error.motStage, "train-only-admission");
    assert.equal(error.motFailureMetrics.preparedDocumentsByLanguage.bn, 32);
    assert.equal(error.motFailureMetrics.admittedDocumentsByLanguage.bn, 31);
    assert.equal(error.motFailureMetrics.calibrationOrTestOverlapRejectedByLanguage.bn, 1);
    assert.deepEqual(error.motFailureMetrics.underfilledLanguages, ["bn"]);
    return true;
  });
});

test("native MOT defaults to the audit's 512 documents per language within the bounded override", () => {
  assert.ok(runner.includes("DATA30_MOT_MAX_DOCUMENTS_PER_LANGUAGE ?? 512"));
  assert.match(runner, /configuredMaximum >= 32/u);
  assert.match(runner, /configuredMaximum <= 2048/u);
});

test("optional MOT fallback is allowed only for transport failures and retryable HTTP statuses", () => {
  assert.equal(isRetryableData30MotAcquisitionFailure(
    Object.assign(new Error("network reset"), { code: "ECONNRESET" })), true);
  assert.equal(isRetryableData30MotAcquisitionFailure(
    Object.assign(new Error("server error"), { status: 503 })), true);
  assert.equal(isRetryableData30MotAcquisitionFailure(
    new Error("API pública de GitHub respondió HTTP 429.")), true);
  assert.equal(isRetryableData30MotAcquisitionFailure(
    Object.assign(new Error("missing asset"), { status: 404 })), false);
  assert.equal(isRetryableData30MotAcquisitionFailure(
    new Error("SHA-256 del asset no coincide con el pin.")), false);
  assert.equal(isRetryableData30MotAcquisitionFailure(
    new Error("licencia CC BY 4.0 incompleta.")), false);
  assert.equal(isRetryableData30MotAcquisitionFailure(
    new Error("el archivo comprimido contiene traversal.")), false);
  assert.equal(isRetryableData30MotAcquisitionFailure(
    new Error("MOT no aportó al menos 32 documentos.")), false);
});

test("source acquisition receipt distinguishes admitted feeds from skipped feeds", () => {
  const admitted = createData30SourceAcquisitionReceipt({
    documents: [{ documentId: "doc-1" }],
    report: { integrityVerification: "passed" },
    warning: null
  });
  assert.deepEqual(admitted, {
    status: "admitted-for-training", preparedDocuments: 1, admittedDocuments: 1, warning: null
  });
  assert.equal(Object.isFrozen(admitted), true);

  const skipped = createData30SourceAcquisitionReceipt({
    documents: [], report: null, warning: "IndicCorpV2 unavailable; Tatoeba fallback used."
  });
  assert.deepEqual(skipped, {
    status: "skipped-after-warning", preparedDocuments: 0, admittedDocuments: 0,
    warning: "IndicCorpV2 unavailable; Tatoeba fallback used."
  });

  assert.throws(() => createData30SourceAcquisitionReceipt({
    documents: [], report: { integrityVerification: "passed" }, warning: null
  }), /fuente admitida debe aportar documentos/u);
  assert.throws(() => createData30SourceAcquisitionReceipt({
    documents: [{ documentId: "unexpected" }], report: null, warning: "failed"
  }), /fuente omitida no puede aportar documentos/u);
  assert.throws(() => createData30SourceAcquisitionReceipt({
    documents: [], report: null, warning: null
  }), /debe conservar la advertencia/u);
  assert.throws(() => createData30SourceAcquisitionReceipt({
    documents: [{ documentId: "doc-1" }],
    report: { admittedDocuments: 2, preparedDocuments: 2 },
    warning: null
  }), /no concilia con el feed entregado/u);
  assert.throws(() => createData30SourceAcquisitionReceipt({
    documents: [{ documentId: "doc-1" }, { documentId: "doc-2" }],
    report: { admittedDocuments: 2, preparedDocuments: 1 },
    warning: null
  }), /no puede superar los documentos preparados/u);

  const partiallyFiltered = createData30SourceAcquisitionReceipt({
    documents: [{ documentId: "doc-1" }],
    report: { preparedDocuments: 4, admittedDocuments: 1 },
    warning: null
  });
  assert.equal(partiallyFiltered.preparedDocuments, 4);
  assert.equal(partiallyFiltered.admittedDocuments, 1);

  const indicCorp = createData30SourceAcquisitionReceipt({
    documents: [{ documentId: "bn-1" }, { documentId: "hi-1" }, { documentId: "ta-1" }, { documentId: "ur-1" }],
    report: {
      trainingDocumentsPrepared: 4,
      trainingDocumentsPreparedByLanguage: { bn: 1, hi: 1, ta: 1, ur: 1 }
    },
    warning: null
  });
  assert.equal(indicCorp.preparedDocuments, 4);
  assert.equal(indicCorp.admittedDocuments, 4);

  assert.throws(() => createData30SourceAcquisitionReceipt({
    documents: [{ documentId: "bn-1" }, { documentId: "hi-1" }],
    report: {
      trainingDocumentsPrepared: 3,
      trainingDocumentsPreparedByLanguage: { bn: 1, hi: 1, ta: 2 }
    },
    warning: null
  }), /subtotales IndicCorpV2 por idioma no concilian/u);

  assert.throws(() => createData30SourceAcquisitionReceipt({
    documents: [{ documentId: "doc-1" }],
    report: { preparedDocuments: 2, trainingDocumentsPrepared: 3 },
    warning: null
  }), /campos de documentos preparados del informe no concilian/u);
});

test("MOT-only native runs count as an external fallback for optional IndicCorp acquisition", () => {
  assert.equal(hasData30NativeExternalFallbackSource({ motTrainingEnabled: true }), true);
  assert.equal(hasData30NativeExternalFallbackSource({ motTrainingEnabled: false }), false);
  assert.equal(hasData30NativeExternalFallbackSource({ tatoebaPreparedPath: "/private/tatoeba.jsonl" }), true);
  assert.equal(hasData30NativeExternalFallbackSource({ wikisourcePreparedPath: "/private/wikisource.jsonl" }), true);
  assert.equal(hasData30NativeExternalFallbackSource({
    motTrainingEnabled: false,
    tatoebaPreparedPath: null,
    wikisourcePreparedPath: null
  }), false);
  assert.throws(() => hasData30NativeExternalFallbackSource({ motTrainingEnabled: "1" }),
    /motTrainingEnabled debe ser booleano/u);
});

test("optional IndicCorp intake only falls back when another admitted feed exists", async () => {
  const sourceFailure = Object.assign(new Error("pinned source unavailable"), { code: "ECONNRESET" });
  const warnings = [];
  const skipped = await prepareOptionalData30IndicCorpFeed({
    hasFallbackSource: true,
    prepare: async () => { throw sourceFailure; },
    warn: message => warnings.push(message)
  });
  assert.deepEqual(skipped.documents, []);
  assert.equal(skipped.report, null);
  assert.match(skipped.warning, /IndicCorpV2 unavailable/u);
  assert.equal(warnings.length, 1);
  assert.match(warnings[0], /pinned source unavailable/u);

  await assert.rejects(() => prepareOptionalData30IndicCorpFeed({
    hasFallbackSource: false,
    prepare: async () => { throw sourceFailure; }
  }), error => error === sourceFailure);

  const admitted = await prepareOptionalData30IndicCorpFeed({
    hasFallbackSource: false,
    prepare: async () => ({ documents: [{ language: "hi", text: "नमस्ते" }], report: { license: "cc0-1.0" } })
  });
  assert.equal(admitted.documents.length, 1);
  assert.equal(admitted.report.license, "cc0-1.0");
  assert.equal(admitted.warning, null);

  const malformedWarnings = [];
  await assert.rejects(() => prepareOptionalData30IndicCorpFeed({
    hasFallbackSource: true,
    prepare: async () => ({ documents: [], report: null }),
    warn: message => malformedWarnings.push(message)
  }), /debe devolver documentos y un informe/u);
  assert.deepEqual(malformedWarnings, [],
    "una respuesta malformada no debe convertirse en fallback silencioso.");

  const integrityFailure = new Error("SHA-256 del manifiesto IndicCorpV2 no coincide con el pin.");
  await assert.rejects(() => prepareOptionalData30IndicCorpFeed({
    hasFallbackSource: true,
    prepare: async () => { throw integrityFailure; }
  }), error => error === integrityFailure);

  const licenseFailure = new Error("licencia o revisión de derechos IndicCorpV2 no aprobada.");
  await assert.rejects(() => prepareOptionalData30IndicCorpFeed({
    hasFallbackSource: true,
    prepare: async () => { throw licenseFailure; }
  }), error => error === licenseFailure);
});

test("native held-out evaluation requires exact 30/97 locale coverage", () => {
  const targets = {
    packages: new Map([["en", {}], ["zh", {}]]),
    targets: [
      { baseLanguage: "en", languageTag: "en" },
      { baseLanguage: "en", languageTag: "en-GB" },
      { baseLanguage: "zh", languageTag: "zh" }
    ]
  };
  const rows = [
    { language: "en", variant: "en", text: "Held out English.", split: "test" },
    { language: "en", variant: "en-GB", text: "Held out British English.", split: "test" },
    { language: "zh", variant: "zh", text: "中文保留测试。", split: "test" }
  ];
  const receipt = assertData30NativeEvaluationCoverage(rows, targets);
  assert.equal(receipt.targetLocalesPresent, 3);
  assert.equal(receipt.documentsByLocale["zh/zh"], 1);
  assert.throws(() => assertData30NativeEvaluationCoverage(rows.slice(0, 2), targets),
    /held-out no cubre exactamente los locales.*zh\/zh/u);
  assert.throws(() => assertData30NativeEvaluationCoverage([
    ...rows, { language: "en", variant: "en-AU", text: "Unexpected held out.", split: "test" }
  ], targets), /inesperados: en\/en-AU/u);
  assert.throws(() => assertData30NativeEvaluationCoverage([
    ...rows, { language: "en", variant: "en", text: "Wrong split.", split: "train" }
  ], targets), /partición test válida/u);
});

test("native training input preflight rejects missing and unexpected locales before optimization", () => {
  const targets = {
    packages: new Map([["en", {}], ["zh", {}]]),
    targets: [
      { baseLanguage: "en", languageTag: "en" },
      { baseLanguage: "en", languageTag: "en-GB" },
      { baseLanguage: "zh", languageTag: "zh" }
    ]
  };
  const rows = [
    { language: "en", variant: "en", text: "English training text.", split: "train" },
    { language: "en", variant: "en-GB", text: "British English training text.", split: "train" },
    { language: "zh", variant: "zh", text: "中文训练文本。", split: "train" }
  ];
  const receipt = assertData30NativeTrainingInputCoverage(rows, targets);
  assert.equal(receipt.baseLanguagesPresent, 2);
  assert.equal(receipt.targetLocalesPresent, 3);
  assert.equal(receipt.documentsByLocale["en/en-GB"], 1);
  assert.throws(() => assertData30NativeTrainingInputCoverage(rows.slice(0, 2), targets),
    /no cubre exactamente los locales.*zh\/zh/u);
  assert.throws(() => assertData30NativeTrainingInputCoverage([
    ...rows, { language: "en", variant: "en-AU", text: "Unexpected locale.", split: "train" }
  ], targets), /inesperados: en\/en-AU/u);
  assert.throws(() => assertData30NativeTrainingInputCoverage([
    ...rows, { language: "en", variant: "en", text: "Not train.", split: "test" }
  ], targets), /partición train válida/u);
});


test("held-out comparison reports locale winners and rejects mismatched evaluation groups", () => {
  const mlp = {
    "en": { samples: 20, crossEntropy: 1.2 },
    "zh": { samples: 20, crossEntropy: 2.1 }
  };
  const transformer = {
    "en": { samples: 20, crossEntropy: 1.4 },
    "zh": { samples: 20, crossEntropy: 1.9 }
  };
  const result = compareData30NativeHeldOutGroups(mlp, transformer, 2, "idioma");
  assert.equal(result.comparedGroups, 2);
  assert.equal(result.mlpWins, 1);
  assert.equal(result.transformerWins, 1);
  assert.equal(result.ties, 0);
  assert.equal(result.groups.en.winner, "mlp");
  assert.equal(result.groups.zh.winner, "transformer");
  assert.ok(Math.abs(result.meanMlpMinusTransformerCrossEntropy) < 1e-12);
  assert.throws(() => compareData30NativeHeldOutGroups(mlp, { en: transformer.en }, 2, "idioma"),
    /cobertura idéntica/u);
  assert.throws(() => compareData30NativeHeldOutGroups(mlp,
    { ...transformer, zh: { samples: 19, crossEntropy: 1.9 } }, 2, "idioma"),
  /métricas held-out incompatibles/iu);
});

test("balanced tokenizer intake preserves all 30 languages and 97 variants within equal language budgets", () => {
  const targets = [];
  const languages = Array.from({ length: 30 }, (_, index) => "l" + String(index).padStart(2, "0"));
  for (let index = 0; index < languages.length; index += 1) {
    const count = index < 7 ? 4 : 3;
    for (let variantIndex = 0; variantIndex < count; variantIndex += 1) {
      targets.push({
        language: languages[index],
        variant: languages[index] + (variantIndex === 0 ? "" : "-V" + variantIndex)
      });
    }
  }
  assert.equal(targets.length, 97);

  const documents = [];
  for (const target of targets) {
    for (let index = 0; index < 60; index += 1) {
      documents.push({
        language: target.language,
        variant: target.variant,
        split: "train",
        documentId: target.variant + "-" + index,
        sourceId: index % 2 === 0 ? "AREA2-DATA30-ORIGINAL-WRITTEN-CORPUS" : "tatoeba-cc0",
        text: target.variant + " sample " + index
      });
    }
  }

  const selected = selectBalancedTokenizerDocuments(documents, { maxPerLanguage: 48 });
  const repeated = selectBalancedTokenizerDocuments(documents, { maxPerLanguage: 48 });
  assert.deepEqual(selected, repeated, "tokenizer selection must be deterministic");
  assert.equal(selected.length, 30 * 48);

  const byLanguage = new Map();
  const byLocale = new Map();
  const byLocaleFamily = new Map();
  for (const row of selected) {
    byLanguage.set(row.language, (byLanguage.get(row.language) ?? 0) + 1);
    byLocale.set(row.language + "/" + row.variant,
      (byLocale.get(row.language + "/" + row.variant) ?? 0) + 1);
    const family = row.sourceId === "tatoeba-cc0" ? "licensed-external" : "project-original";
    const key = row.language + "/" + row.variant + "|" + family;
    byLocaleFamily.set(key, (byLocaleFamily.get(key) ?? 0) + 1);
  }

  assert.deepEqual([...byLanguage.keys()].sort(), languages);
  assert.ok([...byLanguage.values()].every(count => count === 48));
  assert.deepEqual([...byLocale.keys()].sort(), targets.map(row => row.language + "/" + row.variant).sort());
  assert.equal(byLocale.size, 97);
  for (const target of targets) {
    const locale = target.language + "/" + target.variant;
    assert.ok(byLocale.get(locale) > 0, "missing tokenizer variant " + locale);
    assert.ok(byLocaleFamily.get(locale + "|licensed-external") > 0,
      "licensed external family was excluded for " + locale);
    assert.ok(byLocaleFamily.get(locale + "|project-original") > 0,
      "project-original family was excluded for " + locale);
  }
});

test("native runner fits BPE on the balanced tokenizer subset and trains on the independently selected optimizer rows", () => {
  const selection = runner.indexOf("const tokenizerTrainingDocuments = selectBalancedTokenizerDocuments(train,");
  const tokenizerFit = runner.indexOf("const tokenizer = trainMultilingualSubwordTokenizer(");
  const optimizer = runner.indexOf("trainNeuralSubwordLanguageModel(tokenizer, optimizerTrainingDocuments,");
  const transformer = runner.indexOf("trainNeuralSubwordTransformer(tokenizer, optimizerTrainingDocuments,");
  const receipt = runner.indexOf("tokenizerTraining: {");
  assert.ok(selection >= 0 && tokenizerFit > selection && optimizer > tokenizerFit && transformer > optimizer);
  assert.match(runner, /nativeTrainingConfig\.dataSelection\.tokenizerDocumentsPerLanguage/u);
  assert.match(runner, /nativeTrainingConfig\.dataSelection\.subwordTrainingDocumentCapPerLanguage/u);
  assert.ok(receipt > transformer);
  assert.match(runner, /tokenizerTrainingCoverage,/u);
  assert.match(runner, /documentsByLanguage: tokenizerTrainingDocumentsByLanguage/u);
  assert.match(runner, /documentsByVariant: tokenizerTrainingDocumentsByVariant/u);
  assert.match(runner, /documentsBySourceFamily: tokenizerTrainingDocumentsBySourceFamily/u);
  assert.match(runner, /documentsByLocaleAndSourceFamily: tokenizerTrainingDocumentsByLocaleAndSourceFamily/u);
  assert.match(runner, /tokenizer\.training\.observedVariants\.length === targets\.targets\.length/u);
});

test("native runner encodes each DATA-30 partition once and shares the tokenizer-identity-bound cache", () => {
  assert.ok(runner.includes('import { selectBalancedTokenizerDocuments, trainMultilingualSubwordTokenizer } from "./multilingual-subword-tokenizer.mjs";'));
  assert.match(runner, /encodeNeuralSubwordDocuments,\s*summarizeNeuralSubwordEncodingCoverage,\s*trainNeuralSubwordLanguageModel/u);
  assert.match(runner, /const tokenizerEncodingCoverage = summarizeNeuralSubwordEncodingCoverage\(\s*tokenizer, optimizerTrainingDocuments, encodedTrain\s*\)/u);
  assert.match(runner, /const tokenizerHeldOutEncodingCoverage = summarizeNeuralSubwordEncodingCoverage\(\s*tokenizer, ownedTest, encodedOwnedTest\s*\)/u);
  assert.equal(runner.split("encodeNeuralSubwordDocuments(tokenizer, optimizerTrainingDocuments)").length - 1, 1);
  assert.equal(runner.split("encodeNeuralSubwordDocuments(tokenizer, ownedTest)").length - 1, 1);
  assert.equal(runner.split("encodedDocuments: encodedTrain").length - 1, 2,
    "MLP and Transformer must receive the same pre-encoded training partition");
  assert.equal(runner.split("encodedDocuments: encodedOwnedTest").length - 1, 6,
    "both overall evaluations and all four language/variant group evaluations must reuse the same holdout encoding");
  assert.ok(runner.includes("const encodedTrain = encodeNeuralSubwordDocuments(tokenizer, optimizerTrainingDocuments)"));
  assert.ok(runner.includes("const encodedOwnedTest = encodeNeuralSubwordDocuments(tokenizer, ownedTest)"));
});

test("native runner records explicit admitted-or-skipped receipts for every optional external feed", () => {
  assert.match(runner, /tatoebaCc0: tatoebaAcquisitionReceipt/u);
  assert.match(runner, /wikimediaWikisource: wikisourceAcquisitionReceipt/u);
  assert.match(runner, /status: admitted \? "admitted-for-training" : "skipped-after-warning"/u);
  assert.match(runner, /DATA30_TATOEBA_ACQUISITION_WARNING/u);
  assert.match(runner, /DATA30_WIKISOURCE_ACQUISITION_WARNING/u);
  assert.match(wrapper, /const nativeReport = JSON\.parse\(await readFile\(join\(artifactDirectory, "report\.json"\)/u);
  assert.match(wrapper, /sourceAcquisition: nativeReport\.sourceAcquisition/u);
});

test("native runner reports per-language and per-variant held-out metrics for both BPE candidates", () => {
  assert.ok(runner.includes("evaluateNeuralSubwordLanguageModelGroups(tokenizer, mlp, ownedTest,"));
  assert.ok(runner.includes("evaluateNeuralSubwordTransformerGroups(tokenizer, transformer, ownedTest,"));
  assert.ok(runner.includes("mlpByLanguage, mlpByVariant"));
  assert.ok(runner.includes("transformerByLanguage, transformerByVariant"));
  assert.ok(runner.includes('["MLP", mlpByLanguage, mlpByVariant]'));
  assert.ok(runner.includes('["Transformer", transformerByLanguage, transformerByVariant]'));
});

test("native runner validates all held-out locales before fingerprinting and reports the receipt", () => {
  const heldOutGate = runner.indexOf("assertData30NativeEvaluationCoverage(ownedTest, targets)");
  const fingerprint = runner.indexOf("createData30NativeEvaluationIdentity(ownedTest)");
  const reportReceipt = runner.indexOf("heldOutEvaluationCoverage: ownedEvaluationCoverage");
  assert.ok(heldOutGate >= 0 && fingerprint > heldOutGate,
    "held-out coverage must be validated before evaluation identity is created");
  assert.ok(reportReceipt > fingerprint,
    "the aggregate report must retain the held-out coverage receipt");
  for (const model of ["mlp", "transformer"]) {
    assert.ok(runner.includes("availableSamplesByLanguage: " + model + ".training.availableSamplesByLanguage"));
    assert.ok(runner.includes("selectedSamplesByLanguage: " + model + ".training.selectedSamplesByLanguage"));
    assert.ok(runner.includes("perLanguageSampleQuotas: " + model + ".training.perLanguageSampleQuotas"));
    assert.ok(runner.includes("unusedSampleBudget: " + model + ".training.unusedSampleBudget"));
  }
});

test("native runner requires the owned project corpus to cover all 97 locales independently", () => {
  const ownedGate = runner.indexOf("assertData30NativeTrainingInputCoverage(ownedTrain, targets)");
  const ownedSupplementUnion = runner.indexOf("const ownedCombinedTrainingDocuments = [...ownedTrain, ...ownedSupplementTrainingDocuments]");
  const externalUnion = runner.indexOf("const train = [...ownedCombinedTrainingDocuments, ...externalTrain, ...tatoebaTrain, ...wikisourceTrain, ...motTrain]");
  assert.ok(ownedGate >= 0, "el corpus base propio debe tener una puerta de cobertura independiente");
  assert.ok(ownedSupplementUnion > ownedGate, "los suplementos deben agregarse solo después de validar el corpus base");
  assert.ok(externalUnion > ownedSupplementUnion, "las fuentes externas no deben sustituir los documentos propios ni ocultar locales ausentes");
  assert.match(runner, /ownedTrainingInputCoverage,/u);
});

test("native optimizer coverage requires consumed samples for every catalog language and locale", () => {
  const targets = {
    packages: new Map([["en", {}], ["zh", {}]]),
    targets: [
      { baseLanguage: "en", languageTag: "en" },
      { baseLanguage: "en", languageTag: "en-GB" },
      { baseLanguage: "zh", languageTag: "zh" }
    ]
  };
  const complete = { config: { maxSamples: 10 }, training: {
    samples: 6,
    samplesByLanguage: { en: 4, zh: 2 },
    samplesByLocale: { "en/en": 2, "en/en-GB": 2, "zh/zh": 2 },
    availableSamplesByLanguage: { en: 4, zh: 2 },
    selectedSamplesByLanguage: { en: 4, zh: 2 },
    perLanguageSampleQuotas: { en: 4, zh: 2 },
    configuredPerLanguageSampleLimit: 8, globalLanguageSampleBudget: 5,
    unusedSampleBudget: 4
  } };
  assert.deepEqual(assertData30NativeOptimizerCoverage(complete, targets, "fixture"), {
    baseLanguagesConsumed: 2, targetLocalesConsumed: 3,
    expectedBaseLanguages: 2, expectedTargetLocales: 3
  });
  const forgedQuota = structuredClone(complete);
  forgedQuota.training.perLanguageSampleQuotas.en = 7;
  assert.throws(() => assertData30NativeOptimizerCoverage(forgedQuota, targets, "fixture"),
    /cuota o selección incoherente para en/u);
  const forgedSelection = structuredClone(complete);
  forgedSelection.training.selectedSamplesByLanguage.zh = 3;
  assert.throws(() => assertData30NativeOptimizerCoverage(forgedSelection, targets, "fixture"),
    /cuota o selección incoherente para zh/u);
  const forgedUnusedBudget = structuredClone(complete);
  forgedUnusedBudget.training.unusedSampleBudget = 3;
  assert.throws(() => assertData30NativeOptimizerCoverage(forgedUnusedBudget, targets, "fixture"),
    /presupuesto de muestras no utilizado/u);
  const missingLocale = { training: {
    samples: 6,
    samplesByLanguage: { en: 4, zh: 2 },
    samplesByLocale: { "en/en": 4, "zh/zh": 2 }
  } };
  assert.throws(() => assertData30NativeOptimizerCoverage(missingLocale, targets, "fixture"),
    /no consumió muestras de todas las variantes del catálogo \(3\).*en-GB/u);
  const unexpectedLocale = { training: {
    samples: 7,
    samplesByLanguage: { en: 5, zh: 2 },
    samplesByLocale: { "en/en": 2, "en/en-GB": 2, "zh/zh": 2, "en/en-AU": 1 }
  } };
  assert.throws(() => assertData30NativeOptimizerCoverage(unexpectedLocale, targets, "fixture"),
    /variantes.*inesperadas: en\/en-AU/u);
  const zeroUnexpectedLocale = { training: {
    samplesByLanguage: { en: 4, zh: 2 },
    samplesByLocale: { "en/en": 2, "en/en-GB": 2, "zh/zh": 2, "en/en-AU": 0 }
  } };
  assert.throws(() => assertData30NativeOptimizerCoverage(zeroUnexpectedLocale, targets, "fixture"),
    /conteos no positivos o inválidos en samplesByLocale/u);
  const invalidLanguageCount = { training: {
    samplesByLanguage: { en: 4, zh: 0 },
    samplesByLocale: { "en/en": 2, "en/en-GB": 2, "zh/zh": 2 }
  } };
  assert.throws(() => assertData30NativeOptimizerCoverage(invalidLanguageCount, targets, "fixture"),
    /conteos no positivos o inválidos en samplesByLanguage/u);
  const invalidLocaleMap = { training: {
    samplesByLanguage: { en: 4, zh: 2 },
    samplesByLocale: ["en/en", "en/en-GB", "zh/zh"]
  } };
  assert.throws(() => assertData30NativeOptimizerCoverage(invalidLocaleMap, targets, "fixture"),
    /samplesByLocale como mapa válido/u);
  const languageTotalMismatch = { training: {
    samples: 6,
    samplesByLanguage: { en: 5, zh: 2 },
    samplesByLocale: { "en/en": 2, "en/en-GB": 2, "zh/zh": 2 }
  } };
  assert.throws(() => assertData30NativeOptimizerCoverage(languageTotalMismatch, targets, "fixture"),
    /samplesByLanguage que no concilia/u);
  const localeTotalMismatch = { training: {
    samples: 7,
    samplesByLanguage: { en: 4, zh: 2 },
    samplesByLocale: { "en/en": 2, "en/en-GB": 2, "zh/zh": 2 }
  } };
  assert.throws(() => assertData30NativeOptimizerCoverage(localeTotalMismatch, targets, "fixture"),
    /samples que no concilia con el total por locale/u);
});

test("native optimizer receipt reconciles source, locale and locale-source sample totals", () => {
  const rows = [
    { language: "en", variant: "en", sourceId: "owned", text: "English owned", split: "train" },
    { language: "en", variant: "en", sourceId: "tatoeba-cc0", text: "English public", split: "train" },
    { language: "zh", variant: "zh", sourceId: "owned", text: "中文自有", split: "train" }
  ];
  const model = { training: {
    samples: 7, samplesBySource: { owned: 5, "tatoeba-cc0": 2 },
    samplesByLocale: { "en/en": 4, "zh/zh": 3 },
    samplesByLocaleAndSource: { "en/en|owned": 2, "en/en|tatoeba-cc0": 2, "zh/zh|owned": 3 },
    samplesByLanguageAndSource: { "en|owned": 2, "en|tatoeba-cc0": 2, "zh|owned": 3 }
  } };
  assert.deepEqual(assertData30NativeOptimizerReceiptIntegrity(model, rows, "fixture"), {
    samples: 7, sourcesConsumed: 2, localesConsumed: 2, localeSourcePairsConsumed: 3
  });
  assert.throws(() => assertData30NativeOptimizerReceiptIntegrity({
    training: { ...model.training, samplesBySource: { owned: 4, "tatoeba-cc0": 2 } }
  }, rows, "fixture"), /samplesBySource que no concilia/u);
  assert.throws(() => assertData30NativeOptimizerReceiptIntegrity({
    training: { ...model.training, samples: 8 }
  }, rows, "fixture"), /total de muestras que no concilia/u);
  assert.throws(() => assertData30NativeOptimizerReceiptIntegrity({
    training: { ...model.training, samplesByLanguageAndSource: { ...model.training.samplesByLanguageAndSource, "en|owned": 3 } }
  }, rows, "fixture"), /samplesByLanguageAndSource que no concilia/u);
  assert.throws(() => assertData30NativeOptimizerReceiptIntegrity({
    training: { ...model.training, samplesByLanguageAndSource: { "en|owned": 2, "en|tatoeba-cc0": 2, "fr|owned": 3 } }
  }, rows, "fixture"), /par idioma\/fuente ausente/u);

  assert.throws(() => assertData30NativeOptimizerReceiptIntegrity({
    training: { ...model.training, samplesByLocaleAndSource: { ...model.training.samplesByLocaleAndSource, "fr/fr|unknown-source": 1 } }
  }, rows, "fixture"), /par locale.*fuente ausente en las entradas/u);
  assert.throws(() => assertData30NativeOptimizerReceiptIntegrity({
    training: { ...model.training, samplesBySource: { owned: 5 } }
  }, rows, "fixture"), /faltan: tatoeba-cc0/u);
});
test("receipt integrity validates counters emitted by a real BPE MLP optimizer run", () => {
  const rows = [];
  for (const [language, variant, sourceId, text] of [
    ["en", "en", "owned", "English project-authored language modeling sample with enough context and repeated words. "],
    ["en", "en", "tatoeba-cc0", "English public-domain parallel sentence sample with enough context and repeated words. "],
    ["zh", "zh", "owned", "中文项目原创语言模型训练样本，包含足够的上下文和重复词语。"],
    ["zh", "zh", "tatoeba-cc0", "中文公开许可平行句子训练样本，包含足够的上下文和重复词语。"]
  ]) {
    for (let index = 0; index < 8; index += 1) rows.push({
      language, variant, sourceId, split: "train", documentId: sourceId + "-" + language + "-" + index,
      text: (text + " ").repeat(12)
    });
  }
  const tokenizer = trainMultilingualSubwordTokenizer(rows, { maxVocabulary: 300, maxMergeOperations: 0 });
  const model = trainNeuralSubwordLanguageModel(tokenizer, rows, {
    maxSamples: 1000, perDocumentLimit: 12, perLocaleSampleLimit: 64,
    perLanguageSampleLimit: 1000, epochs: 1, contextLength: 4, seed: 30121616
  });
  const receipt = assertData30NativeOptimizerReceiptIntegrity(model, rows, "MLP fixture");
  assert.equal(receipt.samples, model.training.samples);
  assert.equal(receipt.sourcesConsumed, 2);
  assert.equal(receipt.localesConsumed, 2);
  assert.ok(model.training.samplesBySource["owned"] > 0);
  assert.ok(model.training.samplesBySource["tatoeba-cc0"] > 0);
});
test("receipt integrity validates counters emitted by a real BPE Transformer optimizer run", () => {
  const rows = [];
  for (const [language, variant, sourceId, text] of [
    ["en", "en", "AREA2-original-written-corpus", "English project-authored language modeling sample with enough context and repeated words. "],
    ["en", "en", "tatoeba-cc0", "English public-domain parallel sentence sample with enough context and repeated words. "],
    ["zh", "zh", "AREA2-original-written-corpus", "中文项目原创语言模型训练样本，包含足够的上下文和重复词语。"],
    ["zh", "zh", "tatoeba-cc0", "中文公开许可平行句子训练样本，包含足够的上下文和重复词语。"]
  ]) {
    for (let index = 0; index < 8; index += 1) rows.push({
      language, variant, sourceId, split: "train", documentId: sourceId + "-" + language + "-" + index,
      text: (text + " ").repeat(12)
    });
  }
  const tokenizer = trainMultilingualSubwordTokenizer(rows, { maxVocabulary: 300, maxMergeOperations: 0 });
  const model = trainNeuralSubwordTransformer(tokenizer, rows, {
    maxSamples: 1000, perDocumentLimit: 12, perLocaleSampleLimit: 64,
    perLanguageSampleLimit: 1000, epochs: 1, contextLength: 4, seed: 30121617,
    balanceSourceFamilies: true
  });
  const receipt = assertData30NativeOptimizerReceiptIntegrity(model, rows, "Transformer fixture", { requireSourceFamilyReceipt: true });
  assert.equal(receipt.samples, model.training.samples);
  assert.equal(receipt.sourcesConsumed, 2);
  assert.equal(receipt.localesConsumed, 2);
  assert.ok(model.training.samplesBySource["AREA2-original-written-corpus"] > 0);
  assert.ok(model.training.samplesBySource["tatoeba-cc0"] > 0);
  assert.equal(Object.values(model.training.samplesByLocaleAndSource).reduce((sum, count) => sum + count, 0),
    model.training.samples);
  assert.ok(model.training.samplesBySourceFamily["project-original"] > 0);
  assert.ok(model.training.samplesBySourceFamily["licensed-external"] > 0);
  assert.throws(() => assertData30NativeOptimizerReceiptIntegrity({
    ...model, training: { ...model.training, samplesBySourceFamily: {
      ...model.training.samplesBySourceFamily, "project-original": model.training.samplesBySourceFamily["project-original"] + 1
    } }
  }, rows, "Transformer family fixture"), /samplesBySourceFamily que no concilia/u);
  assert.throws(() => assertData30NativeOptimizerReceiptIntegrity({
    ...model, training: { ...model.training, samplesByLocaleAndSourceFamily: {
      ...model.training.samplesByLocaleAndSourceFamily, "en/en|licensed-external": 1
    } }
  }, rows, "Transformer locale-family fixture"), /samplesByLocaleAndSourceFamily que no concilia/u);
  assert.throws(() => assertData30NativeOptimizerReceiptIntegrity({
    ...model, training: { ...model.training, samplesBySourceFamily: undefined }
  }, rows, "Transformer incomplete-family fixture"), /recibo de familias de fuente incompleto/u);
  assert.throws(() => assertData30NativeOptimizerReceiptIntegrity({
    ...model, training: { ...model.training, samplesBySourceFamily: undefined,
      samplesByLocaleAndSourceFamily: undefined }
  }, rows, "Transformer missing-family fixture", { requireSourceFamilyReceipt: true }),
  /requiere un recibo de familias de fuente/u);
});
test("Wikisource and Tatoeba training use the independent Area 2 BPE MLP and Transformer", () => {
  assert.match(runner, /motTrainingEnabled: process\.env\.DATA30_ENABLE_MOT_V111_TRAINING === "1"/u);
  assert.equal(runner.includes("../../3/"), false);
  assert.equal(runner.includes("COMPRENSION30_"), false);
  assert.match(runner, /admitNativeWikisourceTrainingRecords/u);
  assert.match(runner, /DATA30_WIKISOURCE_PREPARED/u);
  assert.match(runner, /DATA30_WIKISOURCE_MANIFEST/u);
  assert.match(runner, /admitTatoebaCc0TrainingRecords/u);
  assert.match(runner, /DATA30_TATOEBA_PREPARED/u);
  assert.match(runner, /assertArea2ExternalDatasetAllowed\("tatoeba-cc0", "training"/u);
  assert.match(runner, /prepareExternalTrainingRecords/u);
  assert.match(runner, /trainNeuralSubwordLanguageModel/u);
  assert.match(runner, /trainNeuralSubwordTransformer/u);
  assert.match(runner, /\["wikimedia-wikisource", wikisourceTrain\]/u);
  assert.match(runner, /samplesBySource\?\.\[sourceId\]/u);
  assert.match(runner, /textQualityStatusByAdmittedDocument: wikisourceAdmission\.metadata\.textQualityStatusByAdmittedDocument/u);
  assert.match(runner, /excludedByTextQualityStatus: wikisourceAdmission\.metadata\.excludedByTextQualityStatus/u);
  assert.match(runner, /allowedTextQualityStatuses: wikisourceAdmission\.metadata\.allowedTextQualityStatuses/u);
  assert.match(runner, /prepareOptionalData30IndicCorpFeed/u);
  assert.match(runner, /hasFallbackSource: hasData30NativeExternalFallbackSource\(/u);
  assert.ok(runner.includes('motTrainingEnabled: process.env.DATA30_ENABLE_MOT_V111_TRAINING === "1"'));
  assert.match(runner, /externalTrain\.length \+ tatoebaTrain\.length \+ wikisourceTrain\.length \+ motTrain\.length > 0/u);
});

test("external sources remain train-only and held-out evaluation uses owned data only", () => {
  assert.match(runner, /row\.sourceVersion === manifest\.datasetVersion/u);
  assert.match(runner, /row\.sourceLicense\)/u);
  assert.match(runner, /split: "train"/u);
  assert.match(runner, /project-owned-test-split-only/u);
  assert.match(runner, /externalExamplesUsed: 0/u);
  assert.match(runner, /comprehensionProven: false/u);
  assert.match(runner, /productionEligible: false/u);
  assert.match(runner, /const evaluationIdentity = createData30NativeEvaluationIdentity\(ownedTest\)/u);
  assert.match(runner, /evaluationIdentity,/u);
  assert.match(runner, /method: "sha256 of sorted held-out document IDs, exact locale tags and normalized text hashes"/u);
  assert.match(runner, /externalTrainingData: \{/u);
  assert.match(runner, /testByLanguage: transformerByLanguage/u);
  assert.match(runner, /testByVariant: transformerByVariant/u);
});

test("Wikisource entrypoint invokes only the native DATA-30 subword trainer", () => {
  assert.match(wrapper, /train-data30-native-wikisource-subword\.mjs/u);
  assert.equal(wrapper.includes("train-neural-character-language-model.mjs"), false);
  assert.equal(wrapper.includes("COMPRENSION30_"), false);
});

test("native wrapper acquires a fresh official Tatoeba CC0 snapshot when no current feed exists", () => {
  assert.match(wrapper, /const retrievalDate = new Date\(\)\.toISOString\(\)\.slice\(0, 10\)/u);
  assert.match(wrapper, /discoverFreshTatoebaPreparedFeed\(\{\s*privateRoot: tatoebaPrivateRoot, retrievalDate/u);
  assert.match(wrapper, /prepare-external-training-corpus\.mjs/u);
  assert.match(wrapper, /"--mode", "download-tatoeba-cc0"/u);
  assert.match(wrapper, /"--dataset-version", retrievalDate/u);
  assert.match(wrapper, /"--skip-profile"/u);
  assert.match(wrapper, /AREA2_EXTERNAL_TRAINING_PRIVATE_ROOT: tatoebaPrivateRoot/u);
  assert.match(wrapper, /chmod\(privateRoot, 0o700\)/u);
  assert.match(wrapper, /chmod\(tatoebaPrivateRoot, 0o700\)/u);
  assert.match(wrapper, /DATA30_TATOEBA_ACQUISITION_WARNING/u);
  assert.match(wrapper, /DATA30_WIKISOURCE_ACQUISITION_WARNING/u);
  assert.match(wrapper, /10 \* 60 \* 1000/u);
  assert.match(wrapper, /native trainer fails closed/u);
});

test("native multisource wrapper is valid JavaScript syntax", () => {
  const wrapperPath = fileURLToPath(new URL("../scripts/train-wikisource-native-multisource.mjs", import.meta.url));
  const checked = spawnSync(process.execPath, ["--check", wrapperPath], { encoding: "utf8" });
  assert.equal(checked.status, 0, checked.stderr || checked.stdout || "native wrapper syntax check failed");
});

test("native wrapper clears an unresolved Wikisource path before handing off to other sources", () => {
  const clearedPath = wrapper.indexOf("preparedPath = null;");
  const noFeedWarning = wrapper.indexOf("no prepared Wikisource feed");
  assert.ok(clearedPath >= 0 && noFeedWarning > clearedPath);
  assert.ok(wrapper.includes('DATA30_WIKISOURCE_PREPARED: preparedPath ?? ""'));
});

test("native public-source wrapper permits only transient-transport fallbacks", () => {
  assert.match(wrapper, /if \(!isRetryableData30TransportFailure\(error\)\) throw error;/u);
  assert.ok(wrapper.split("if (!isRetryableData30TransportFailure(error)) throw error;").length - 1 >= 3,
    "Wikisource inner/outer intake and Tatoeba must all use the same fail-closed transport policy");
  assert.match(wrapper, /acquisition\.status === DATA30_RETRYABLE_TRANSPORT_EXIT_CODE/u);
  assert.match(externalPreparer, /data30AcquisitionExitCode\(error\)/u);
  assert.match(wrapper, /DATA30_RETRYABLE_TRANSPORT_EXIT_CODE/u);

});

test("native BPE applies document-selection limits from the fingerprinted profile", () => {
  const configPosition = runner.indexOf("const nativeTrainingConfig = resolveData30NativeTrainingConfig(process.env, trainingOptions)");
  const tokenizerBudgetPosition = runner.indexOf("nativeTrainingConfig.dataSelection.tokenizerDocumentsPerLanguage");
  const optimizerBudgetPosition = runner.indexOf("nativeTrainingConfig.dataSelection.subwordTrainingDocumentCapPerLanguage");
  const tokenizerSelectionPosition = runner.indexOf("selectBalancedTokenizerDocuments(train, {");
  const optimizerSelectionPosition = runner.indexOf("selectBalancedTokenizerDocuments(train, { maxPerLanguage: subwordTrainingDocumentCapPerLanguage })");
  assert.ok(configPosition >= 0 && tokenizerBudgetPosition > configPosition);
  assert.ok(optimizerBudgetPosition > configPosition);
  assert.ok(tokenizerSelectionPosition > tokenizerBudgetPosition);
  assert.ok(optimizerSelectionPosition > optimizerBudgetPosition);
  assert.match(runner, /trainingDocuments: optimizerTrainingDocuments/u);
  assert.match(runner, /trainingProfile: nativeTrainingConfig/u);
  assert.match(runner, /transformerGradientClipNorm: nativeTrainingConfig\.transformerGradientClipNorm/u,
    "the top-level run receipt must expose the effective Transformer clipping threshold");
});

test("native wrapper resolves explicit MOT/full high-budget profiles before fingerprinting and public acquisition", () => {
  const budgetProfilePosition = wrapper.indexOf("if (enableMotV111 || enableFullBudget) {");
  const sampleBudgetPosition = wrapper.indexOf('process.env.DATA30_NATIVE_MAX_SAMPLES ??= "48000"');
  const epochPosition = wrapper.indexOf('process.env.DATA30_NATIVE_EPOCHS ??= "3"');
  const localeBudgetPosition = wrapper.indexOf('process.env.DATA30_NATIVE_PER_LANGUAGE_SAMPLE_LIMIT ??= "1600"');
  const profilePosition = wrapper.indexOf("const nativeTrainingConfig = resolveData30NativeTrainingConfig(process.env)");
  const acquisitionPosition = wrapper.indexOf("runWikisourcePinnedPublicSeed({");
  for (const position of [budgetProfilePosition, sampleBudgetPosition, epochPosition, localeBudgetPosition,
    profilePosition, acquisitionPosition]) assert.ok(position >= 0);
  assert.ok(budgetProfilePosition < sampleBudgetPosition && sampleBudgetPosition < profilePosition);
  assert.ok(epochPosition < profilePosition && localeBudgetPosition < profilePosition);
  assert.ok(profilePosition < acquisitionPosition);
  assert.ok(wrapper.includes('DATA30_NATIVE_PER_DOCUMENT_LIMIT ??= "64"'));
  assert.ok(wrapper.includes('DATA30_NATIVE_PER_LOCALE_SAMPLE_LIMIT ??= "1600"'));
});

test("native wrapper routes stable private artifact storage into the actual trainer", () => {
  assert.match(wrapper, /DATA30_NATIVE_ARTIFACT_DIRECTORY \|\|\s*join\(privateRoot, "neural-artifacts", artifactKey\)/u);
  assert.match(wrapper, /const artifactKey = "native-multisource-"/u);
  assert.match(wrapper, /DATA30_INDICCORP_ARTIFACT_DIR: artifactDirectory/u);
  assert.match(wrapper, /cwd: ROOT, env, stdio: "inherit"/u);
  assert.match(runner, /process\.env\.DATA30_INDICCORP_ARTIFACT_DIR/u);
  assert.match(runner, /invariant\(!within\(ROOT, actual\)/u);
  assert.match(runner, /mode: 0o700/u);
});


test("strict native command refuses to train when Wikisource was not admitted", () => {
  assert.ok(wrapper.includes('const requireWikisource = process.argv.includes("--require-wikisource")'));
  assert.ok(wrapper.includes("if (requireWikisource && (!admission || admission.documents.length <= 0))"));
  assert.ok(wrapper.includes("at least one authorized Wikisource document admitted to train-only"));
  assert.equal(packageJson.scripts["train:wikisource-native:strict"],
    "node scripts/train-wikisource-native-multisource.mjs --require-wikisource");
  assert.equal(packageJson.scripts["train:wikisource-native"],
    "node scripts/train-wikisource-native-multisource.mjs");
});
test("native held-out fingerprint is stable, order-independent and sensitive to text or locale changes", () => {
  const rows = Array.from({ length: 97 }, (_, index) => ({
    documentId: "heldout-" + String(index).padStart(3, "0"),
    language: "lang-" + String(index % 30).padStart(2, "0"),
    variant: "variant-" + String(index % 97).padStart(3, "0"),
    text: "Café held-out sample " + index + "。"
  }));
  const first = createData30NativeEvaluationIdentity(rows);
  const reversed = createData30NativeEvaluationIdentity([...rows].reverse());
  assert.deepEqual(first, reversed);
  const canonicalEquivalent = rows.map(row => ({ ...row, text: row.text.replace("é", "e\u0301") }));
  assert.deepEqual(createData30NativeEvaluationIdentity(canonicalEquivalent), first,
    "la huella debe tratar como idénticos los textos Unicode canónicamente equivalentes (NFC).");
  assert.match(first.testSplitFingerprint, /^[a-f0-9]{64}$/u);
  assert.equal(first.testDocuments, 97);
  const changedText = rows.map(row => ({ ...row }));
  changedText[0].text += " changed";
  assert.notEqual(createData30NativeEvaluationIdentity(changedText).testSplitFingerprint,
    first.testSplitFingerprint);
  const changedLocale = rows.map(row => ({ ...row }));
  changedLocale[0].variant += "-changed";
  assert.notEqual(createData30NativeEvaluationIdentity(changedLocale).testSplitFingerprint,
    first.testSplitFingerprint);
  assert.throws(() => createData30NativeEvaluationIdentity([...rows, rows[0]]), /IDs de documento duplicados/u);
  assert.throws(() => createData30NativeEvaluationIdentity(rows.slice(0, 96)), /al menos 97 documentos/u);
});
