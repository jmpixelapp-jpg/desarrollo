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
      indicCorpFetchImpl: async () => { throw new Error("network disabled by deterministic CI fixture"); },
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
    for (const optimizer of ["mlp", "transformer"]) {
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
  } finally {
    await rm(tempRoot, { recursive: true, force: true });
  }
});
