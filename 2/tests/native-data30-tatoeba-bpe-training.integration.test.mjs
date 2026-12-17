import test from "node:test";
import assert from "node:assert/strict";
import { mkdtemp, readFile, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import {
  parseTatoebaCc0Tsv,
  prepareExternalTrainingRecords
} from "../scripts/prepare-external-training-corpus.mjs";
import { loadArea2SourceCorpusTargetCatalog } from "../scripts/source-corpus-target-catalog.mjs";
import { runData30NativeWikisourceTraining } from "../scripts/train-data30-native-wikisource-subword.mjs";
import { createNeuralTrainingCheckpointStore } from "../scripts/neural-training-checkpoint-store.mjs";
import { validateRightsReview } from "../scripts/prepare-wikisource-training-corpus.mjs";

test("native DATA-30 BPE trainer consumes a prepared Tatoeba feed in both optimizers offline", async () => {
  const catalog = await loadArea2SourceCorpusTargetCatalog();
  const version = "2026-12-16";
  const languageRows = [
    ["eng", index => "A distinct English training sentence number " + index + " describes a useful everyday observation."],
    ["cmn", index => "这是用于多语言模型训练的中文句子，编号为" + index + "，描述日常观察。"],
    ["ben", index => "এটি বহুভাষিক মডেল প্রশিক্ষণের জন্য একটি স্বতন্ত্র বাংলা বাক্য, নম্বর " + index + "।"],
    ["tam", index => "இது பன்மொழி மாதிரி பயிற்சிக்கான தனித்துவமான தமிழ் வாக்கியம் எண் " + index + " ஆகும்."]
  ];
  const tsv = languageRows.flatMap(([language, makeText], languageIndex) =>
    Array.from({ length: 48 }, (_, index) =>
      (310000 + languageIndex * 1000 + index) + "\t" + language + "\t" +
      makeText(index + 1) + "\t2026-12-15"
    )
  ).join("\n");
  const parsed = parseTatoebaCc0Tsv(tsv, { datasetVersion: version });
  const prepared = prepareExternalTrainingRecords(parsed, {
    datasetId: "tatoeba-cc0", datasetVersion: version, allowAttribution: false, catalog
  });
  assert.equal(prepared.rejected.length, 0);
  assert.equal(prepared.duplicates.length, 0);
  assert.equal(prepared.accepted.length, 192);

  const tempRoot = await mkdtemp(join(tmpdir(), "data30-native-bpe-ci-"));
  const feedPath = join(tempRoot, "tatoeba-prepared.jsonl");
  const outputDirectory = join(tempRoot, "private-artifacts");
  try {
    await writeFile(feedPath, prepared.accepted.map(row => JSON.stringify(row)).join("\n") + "\n", { mode: 0o600 });
    const result = await runData30NativeWikisourceTraining({
      outputDirectory,
      tatoebaPreparedPath: feedPath,
      wikisourcePreparedPath: null,
      wikisourceManifestPath: null,
      indicCorpFetchImpl: async () => { throw Object.assign(new Error("network disabled by deterministic CI fixture"), { code: "ECONNRESET" }); },
      trainingOptions: {
        tokenizer: { maxVocabulary: 512, maxMergeOperations: 64, minPairFrequency: 2 },
        model: { epochs: 1, maxSamples: 1200, perDocumentLimit: 12,
          perLocaleSampleLimit: 48, perLanguageSampleLimit: 120 }
      }
    });
    const report = result.report;
    assert.equal(report.source, null);
    assert.equal(report.additionalSources[0].datasetId, "tatoeba-cc0");
    assert.equal(report.additionalSources[0].admittedDocuments, 192);
    assert.equal(report.additionalSources[0].baseLanguageTagsOnly, true);
    assert.ok(report.optimizerConsumption.mlp.samplesBySource["tatoeba-cc0"] > 0);
    assert.ok(report.optimizerConsumption.transformer.samplesBySource["tatoeba-cc0"] > 0);
    assert.equal(report.ownedCorpus.supplementalOriginalWriting.preparedDocuments, 1136);
    assert.ok(report.ownedCorpus.supplementalOriginalWriting.trainingDocuments >= 1000);
    assert.ok(report.ownedCorpus.supplementalOriginalWriting.optimizerConsumption.mlp.optimizerSamples > 0);
    assert.ok(report.ownedCorpus.supplementalOriginalWriting.optimizerConsumption.transformer.optimizerSamples > 0);
    for (const optimizer of ["mlp", "transformer"]) {
      const supplementSamples = Object.entries(report.optimizerConsumption[optimizer].samplesBySource)
        .filter(([sourceId]) => sourceId.startsWith("AREA2-DATA") &&
          sourceId !== "AREA2-DATA30-ORIGINAL-WRITTEN-CORPUS")
        .reduce((sum, [, count]) => sum + count, 0);
      assert.ok(supplementSamples > 0,
        optimizer + " must consume project-owned supplement samples in the real optimizer");
      assert.equal(report.optimizerConsumption[optimizer].coverage.baseLanguagesConsumed, 30);
      assert.equal(report.optimizerConsumption[optimizer].coverage.targetLocalesConsumed, 97);
      assert.equal(Object.keys(report.optimizerConsumption[optimizer].samplesByLocale).length, 97);
      const consumedTatoebaLanguages = Object.keys(
        report.optimizerConsumption[optimizer].samplesByLocaleAndSource
      ).filter(key => key.endsWith("|tatoeba-cc0")).map(key => key.split("/", 1)[0]);
      assert.deepEqual([...new Set(consumedTatoebaLanguages)].sort(), ["bn", "ta", "zh", "en"].sort());
    }
    assert.equal(report.heldOutEvaluation.source, "project-owned-test-split-only");
    assert.equal(report.heldOutEvaluation.externalExamplesUsed, 0);
    assert.equal(Object.keys(report.heldOutEvaluation.transformerByLanguage).length, 30);
    assert.equal(Object.keys(report.heldOutEvaluation.transformerByVariant).length, 97);
    assert.equal(report.comprehensionProven, false);
    assert.equal(report.productionEligible, false);
    const persisted = JSON.parse(await readFile(join(outputDirectory, "report.json"), "utf8"));
    assert.deepEqual(persisted.optimizerConsumption, report.optimizerConsumption);
    const checkpointStore = createNeuralTrainingCheckpointStore(outputDirectory);
    const mlpEpochCheckpoint = checkpointStore.load("data30-native-multisource-subword-mlp-epochs-owned-supplements-v1");
    const transformerEpochCheckpoint = checkpointStore.load("data30-native-multisource-subword-transformer-epochs-owned-supplements-v1");
    assert.equal(mlpEpochCheckpoint.nextEpoch, 1);
    assert.equal(transformerEpochCheckpoint.nextEpoch, 1);
    assert.equal(mlpEpochCheckpoint.trainingFingerprint.length, 64);
    assert.equal(transformerEpochCheckpoint.trainingFingerprint.length, 64);
    assert.equal(report.optimizerTraining.mlp.resumedFromEpoch, 0);
    assert.equal(report.optimizerTraining.transformer.resumedFromEpoch, 0);
    assert.equal(report.optimizerTraining.mlp.completedEpochs, 1);
    assert.equal(report.optimizerTraining.transformer.completedEpochs, 1);
  } finally {
    await rm(tempRoot, { recursive: true, force: true });
  }

});

test("native DATA-30 BPE trainer resumes both optimizers after a persisted epoch interruption", async () => {
  const catalog = await loadArea2SourceCorpusTargetCatalog();
  const version = "2026-12-16";
  const rows = Array.from({ length: 48 }, (_, index) => ({
    language: "eng",
    text: "A recoverable English training sentence " + index + " describes a distinct observation.",
    license: "CC0-1.0",
    sourceUrl: "https://tatoeba.org/en/sentences/show/" + (510000 + index),
    sourceRecordId: String(510000 + index),
    sourceDateModified: "2026-12-15"
  }));
  const tempRoot = await mkdtemp(join(tmpdir(), "data30-native-resume-ci-"));
  const feedPath = join(tempRoot, "tatoeba-prepared.jsonl");
  const outputDirectory = join(tempRoot, "private-artifacts");
  const options = {
    outputDirectory, tatoebaPreparedPath: feedPath,
    wikisourcePreparedPath: null, wikisourceManifestPath: null,
    indicCorpFetchImpl: async () => { throw Object.assign(new Error("network disabled by deterministic CI fixture"), { code: "ECONNRESET" }); },
    trainingOptions: {
      tokenizer: { maxVocabulary: 512, maxMergeOperations: 64, minPairFrequency: 2 },
      model: { epochs: 2, maxSamples: 800, perDocumentLimit: 8,
        perLocaleSampleLimit: 48, perLanguageSampleLimit: 120 }
    }
  };
  try {
    const catalogued = prepareExternalTrainingRecords(rows, {
      datasetId: "tatoeba-cc0", datasetVersion: version, allowAttribution: false, catalog
    });
    assert.equal(catalogued.accepted.length, 48);
    assert.equal(catalogued.rejected.length, 0);
    await writeFile(feedPath, catalogued.accepted.map(row => JSON.stringify(row)).join("\n") + "\n", { mode: 0o600 });
    const interruptions = [];
    await assert.rejects(runData30NativeWikisourceTraining({
      ...options,
      onEpochCheckpoint: ({ modelType, nextEpoch, trainingFingerprint }) => {
        interruptions.push({ modelType, nextEpoch });
        assert.equal(trainingFingerprint.length, 64);
        if (modelType === "transformer" && nextEpoch === 1) {
          throw new Error("simulated process interruption after durable transformer epoch checkpoint");
        }
      }
    }), /simulated process interruption/u);
    assert.deepEqual(interruptions, [
      { modelType: "mlp", nextEpoch: 1 },
      { modelType: "mlp", nextEpoch: 2 },
      { modelType: "transformer", nextEpoch: 1 }
    ]);
    const resumed = await runData30NativeWikisourceTraining(options);
    assert.equal(resumed.report.optimizerTraining.mlp.resumedFromEpoch, 2);
    assert.equal(resumed.report.optimizerTraining.mlp.completedEpochs, 2);
    assert.equal(resumed.report.optimizerTraining.transformer.resumedFromEpoch, 1);
    assert.equal(resumed.report.optimizerTraining.transformer.completedEpochs, 2);
    assert.equal(resumed.report.optimizerTraining.mlp.checkpointingEnabled, true);
    assert.equal(resumed.report.optimizerTraining.transformer.checkpointingEnabled, true);
    assert.equal(resumed.report.optimizerTraining.mlp.checkpointFingerprint.length, 64);
    assert.equal(resumed.report.optimizerTraining.transformer.checkpointFingerprint.length, 64);
  } finally {
    await rm(tempRoot, { recursive: true, force: true });
  }
});

test("native DATA-30 BPE trainer consumes Wikisource and Tatoeba together in both optimizers", async () => {
  const { createHash } = await import("node:crypto");
  const catalog = await loadArea2SourceCorpusTargetCatalog();
  const version = "2026-12-16";
  const languageRows = [
    ["eng", index => "A distinct English training sentence number " + index + " describes a useful everyday observation."],
    ["cmn", index => "这是用于多语言模型训练的中文句子，编号为" + index + "，描述日常观察。"],
    ["ben", index => "এটি বহুভাষিক মডেল প্রশিক্ষণের জন্য একটি স্বতন্ত্র বাংলা বাক্য, নম্বর " + index + "।"],
    ["tam", index => "இது பன்மொழி மாதிரி பயிற்சிக்கான தனித்துவமான தமிழ் வாக்கியம் எண் " + index + " ஆகும்."]
  ];
  const tsv = languageRows.flatMap(([language, makeText], languageIndex) =>
    Array.from({ length: 48 }, (_, index) =>
      (410000 + languageIndex * 1000 + index) + "\t" + language + "\t" +
      makeText(index + 1) + "\t2026-12-15"
    )
  ).join("\n");
  const tatoeba = prepareExternalTrainingRecords(
    parseTatoebaCc0Tsv(tsv, { datasetVersion: version }),
    { datasetId: "tatoeba-cc0", datasetVersion: version, allowAttribution: false, catalog }
  );
  assert.equal(tatoeba.accepted.length, 192);

  const pageTitle = "DATA30 native dual-source integration fixture";
  const rightsReview = {
    status: "approved",
    reviewMethod: "assistant-ai-evidence-review",
    reviewerReference: "assistant-ai",
    jurisdiction: "Czech Republic",
    reviewBasis: "Deterministic fixture-only reasoning for pipeline contract validation. ".repeat(2),
    reviewedAt: "2026-12-16",
    evidenceUrl: "https://www.planalto.gov.br/ccivil_03/leis/l9610.htm",
    evidenceReference: "Fixture-only rights evidence reference for deterministic pipeline testing; this is not a real source review.",
    confidence: "high"
  };
  const page = {
    baseLanguage: "cs",
    languageTag: "cs",
    sourceEdition: "cs",
    pageTitle,
    title: pageTitle,
    creator: "DATA-30 integration fixture",
    workLicense: "public-domain",
    workLicenseEvidenceUrl: "https://cs.wikisource.org/wiki/Babi%C4%8Dka",
    rightsReview,
    expectedPageId: 987654,
    expectedRevisionId: 1234567,
    expectedTranscriptionLicenseId: "cc-by-sa-4.0"
  };
  const manifest = {
    schemaVersion: "1.0.0",
    datasetId: "wikimedia-wikisource",
    datasetVersion: "fixture-wikisource-2026-12-16",
    reviewPolicy: "assistant-ai-evidence-review",
    reviewAssurance: "assistant-ai-reviewed-not-human-or-legal-certification",
    pages: [page]
  };
  const text = ("Tento český text slouží jako deterministický test trénovacího toku. " +
    "Obsahuje dostatek znaků pro tokenizaci, ověření původu, normalizaci Unicode a spotřebu optimalizátorem. ").repeat(3);
  const textSha256 = createHash("sha256").update(text, "utf8").digest("hex");
  const preparedWikisource = [{
    schemaVersion: "1.0.0",
    datasetId: "wikimedia-wikisource",
    datasetVersion: manifest.datasetVersion,
    documentId: "wikimedia-wikisource-fixture-cs-987654-1234567",
    textType: "document",
    baseLanguage: "cs",
    languageTag: "cs",
    languageTagWasExplicit: true,
    sourceUrl: "https://cs.wikisource.org/wiki/" + encodeURIComponent(pageTitle.replace(/ /gu, "_")),
    license: "cc-by-sa-4.0",
    text,
    textSha256,
    audioIncluded: false,
    speakerMetadataIncluded: false,
    wikisource: {
      sourceEdition: "cs",
      pageId: page.expectedPageId,
      revisionId: page.expectedRevisionId,
      canonicalTitle: pageTitle,
      reviewedSourcePin: {
        status: "exact-match",
        expectedPageId: page.expectedPageId,
        expectedRevisionId: page.expectedRevisionId,
        expectedTranscriptionLicenseId: page.expectedTranscriptionLicenseId
      },
      workLicense: "public-domain",
      workLicenseEvidenceUrl: page.workLicenseEvidenceUrl,
      transcriptionLicense: "cc-by-sa-4.0",
      transcriptionLicenseEvidenceUrl: "https://creativecommons.org/licenses/by-sa/4.0/",
      rightsReview: validateRightsReview(rightsReview, 1)
    }
  }];

  const tempRoot = await mkdtemp(join(tmpdir(), "data30-native-dual-source-ci-"));
  const tatoebaPath = join(tempRoot, "tatoeba-prepared.jsonl");
  const wikisourcePath = join(tempRoot, "wikisource-prepared.jsonl");
  const manifestPath = join(tempRoot, "wikisource-manifest.json");
  const outputDirectory = join(tempRoot, "private-artifacts");
  try {
    await writeFile(tatoebaPath, tatoeba.accepted.map(row => JSON.stringify(row)).join("\n") + "\n", { mode: 0o600 });
    await writeFile(wikisourcePath, preparedWikisource.map(row => JSON.stringify(row)).join("\n") + "\n", { mode: 0o600 });
    await writeFile(manifestPath, JSON.stringify(manifest), { mode: 0o600 });
    const result = await runData30NativeWikisourceTraining({
      outputDirectory,
      tatoebaPreparedPath: tatoebaPath,
      wikisourcePreparedPath: wikisourcePath,
      wikisourceManifestPath: manifestPath,
      indicCorpFetchImpl: async () => { throw Object.assign(new Error("network disabled by deterministic CI fixture"), { code: "ECONNRESET" }); },
      trainingOptions: {
        tokenizer: { maxVocabulary: 512, maxMergeOperations: 64, minPairFrequency: 2 },
        model: { epochs: 1, maxSamples: 1200, perDocumentLimit: 12,
          perLocaleSampleLimit: 48, perLanguageSampleLimit: 120 }
      }
    });
    const report = result.report;
    assert.equal(report.source, null);
    assert.deepEqual(
      report.additionalSources.map(source => source.datasetId).sort(),
      ["tatoeba-cc0", "wikimedia-wikisource"]
    );
    assert.ok(report.optimizerConsumption.mlp.samplesBySource["tatoeba-cc0"] > 0);
    assert.ok(report.optimizerConsumption.mlp.samplesBySource["wikimedia-wikisource"] > 0);
    assert.ok(report.optimizerConsumption.transformer.samplesBySource["tatoeba-cc0"] > 0);
    assert.ok(report.optimizerConsumption.transformer.samplesBySource["wikimedia-wikisource"] > 0);
    for (const optimizer of ["mlp", "transformer"]) {
      assert.ok(report.optimizerConsumption[optimizer].samplesByLocaleAndSource["cs/cs|wikimedia-wikisource"] > 0);
      for (const language of ["en", "zh", "bn", "ta"]) {
        assert.ok(report.optimizerConsumption[optimizer].samplesByLocaleAndSource[language + "/" + language + "|tatoeba-cc0"] > 0);
      }
    }
    assert.equal(report.heldOutEvaluation.source, "project-owned-test-split-only");
    assert.equal(report.heldOutEvaluation.externalExamplesUsed, 0);
    assert.equal(Object.keys(report.heldOutEvaluation.transformerByLanguage).length, 30);
    assert.equal(Object.keys(report.heldOutEvaluation.transformerByVariant).length, 97);
    assert.equal(report.comprehensionProven, false);
    assert.equal(report.productionEligible, false);
    const persisted = JSON.parse(await readFile(join(outputDirectory, "report.json"), "utf8"));
    assert.deepEqual(persisted.optimizerConsumption, report.optimizerConsumption);
  } finally {
    await rm(tempRoot, { recursive: true, force: true });
  }
});
