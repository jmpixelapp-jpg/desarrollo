import test from "node:test";
import assert from "node:assert/strict";
import { mkdir, mkdtemp, readFile, rm, writeFile } from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";
import {
  importCommonVoiceBatch,
  parseBatchOptions
} from "../scripts/import-common-voice-batch.mjs";
import {
  parsePreparationOptions,
  preparePrivateExternalTrainingData
} from "../scripts/prepare-private-external-training-data.mjs";
import {
  prepareAndTrainExternalCorpusProfiles
} from "../scripts/prepare-and-train-external-corpus-profiles.mjs";

const AREA_ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const REPOSITORY_ROOT = path.resolve(AREA_ROOT, "..");
const CATALOG_PATH = path.join(
  AREA_ROOT, "data", "external-corpus", "common-voice-v27-availability.json"
);
const CAPTURED_AT = "2026-12-03T15:00:00.000Z";
const TSV_HEADER = "client_id\tpath\tsentence\tup_votes\tdown_votes\tage\tgender\taccents\tlocale";

async function createTsv(root, language, sentence) {
  const inputDirectory = path.join(root, language);
  await mkdir(inputDirectory, { recursive: true });
  const inputPath = path.join(inputDirectory, "train.tsv");
  const row = [
    "speaker-private-" + language,
    "clips/private-" + language + ".mp3",
    JSON.stringify(sentence),
    "2", "0", "thirties", "private", "private", language
  ].join("\t");
  await writeFile(inputPath, TSV_HEADER + "\n" + row + "\n", "utf8");
  return inputPath;
}

test("integra importación Common Voice por lote con manifiesto combinado y entrenamiento privado", async () => {
  const outputRoot = await mkdtemp(path.join(os.tmpdir(), "common-voice-batch-training-"));
  const commonVoiceSentences = [
    { language: "ta", text: "இன்று காலை மழை மெதுவாக பெய்தது." },
    { language: "ur", text: "آج صبح ہلکی بارش ہوئی۔" }
  ];
  let sentenceId = 996000;
  let tatoebaRequests = 0;

  const initialOptions = parsePreparationOptions([
    "--output-root=" + outputRoot,
    "--languages=all",
    "--max-per-language=1",
    "--page-size=10",
    "--delay-ms=0",
    "--cc0-only"
  ]);

  try {
    // Build a private, audited local Tatoeba base for all 30 target languages.
    const initial = await preparePrivateExternalTrainingData(initialOptions, {
      capturedAt: CAPTURED_AT,
      fetchImpl: async (input) => {
        tatoebaRequests++;
        const language = new URL(input).searchParams.get("lang");
        const id = sentenceId++;
        return {
          ok: true,
          json: async () => ({
            data: [{
              id,
              text: "Private Tatoeba batch integration fixture " + language + " " + id + ".",
              lang: language,
              license: "CC0 1.0",
              owner: "batch-integration-fixture",
              is_unapproved: false
            }],
            paging: { has_next: false }
          })
        };
      }
    });
    assert.equal(initial.status, "prepared-and-reader-verified");
    assert.equal(initial.acquisition.languagesWithData, 30);
    assert.equal(initial.acquisition.totalRecords, 30);
    assert.equal(initial.audit.issueCount, 0);
    assert.equal(tatoebaRequests, 30);

    const taInput = await createTsv(outputRoot, "ta", commonVoiceSentences[0].text);
    const urInput = await createTsv(outputRoot, "ur", commonVoiceSentences[1].text);
    const intakeManifestPath = path.join(outputRoot, "common-voice-intake.json");
    const intakeManifest = {
      schemaVersion: "common-voice-v27-intake-manifest/1.0.0",
      release: "27.0",
      license: "CC0-1.0",
      datasets: [
        {
          languageBase: "ta",
          locale: "ta",
          datasetId: "cmu5x7cbc00dqo1071wdidlpf",
          trainTsvPath: path.relative(outputRoot, taInput)
        },
        {
          languageBase: "ur",
          locale: "ur",
          datasetId: "cmu5x1w3400cyo107st8cgsoq",
          trainTsvPath: path.relative(outputRoot, urInput)
        }
      ]
    };
    await writeFile(intakeManifestPath, JSON.stringify(intakeManifest, null, 2) + "\n", "utf8");

    const batch = await importCommonVoiceBatch(
      parseBatchOptions([
        "--manifest=" + intakeManifestPath,
        "--output-dir=" + initialOptions.commonVoiceDirectory,
        "--max-records=100",
        "--captured-at=" + CAPTURED_AT
      ]),
      { catalogPath: CATALOG_PATH }
    );
    assert.equal(batch.status, "acquired");
    assert.equal(batch.packageCountImported, 2);
    assert.equal(batch.acceptedRecords, 2);

    const reuseOptions = parsePreparationOptions([
      "--output-root=" + outputRoot,
      "--languages=all",
      "--max-per-language=1",
      "--page-size=10",
      "--delay-ms=0",
      "--reuse-existing-tatoeba"
    ]);
    const result = await prepareAndTrainExternalCorpusProfiles(reuseOptions, {
      capturedAt: CAPTURED_AT,
      preparePrivateExternalTrainingData: (options, dependencies) =>
        preparePrivateExternalTrainingData(options, {
          ...dependencies,
          runAcquisition: async () => {
            throw new Error("Tatoeba reutilizado no debe solicitarse otra vez.");
          }
        })
    });

    assert.equal(tatoebaRequests, 30);
    assert.equal(result.status, "prepared-and-trained");
    assert.equal(result.trainingExecuted, true);
    assert.equal(result.neuralModelTrained, false);
    assert.equal(result.preparation.acquisition.reusedExistingTatoeba, true);
    assert.equal(result.preparation.audit.status, "pass");
    assert.equal(result.preparation.audit.issueCount, 0);
    assert.equal(result.preparation.manifest.status, "ready");
    assert.equal(result.preparation.manifest.totalRecords, 32);
    assert.equal(result.preparation.reader.recordsRead, 32);
    assert.equal(result.quality.status, "analyzed");
    assert.equal(result.quality.recordsAnalyzed, 32);

    assert.equal(result.training.readerRecordsVerified, 32);
    assert.equal(result.training.recordsUsedForTraining, 32);
    assert.deepEqual(result.training.recordsBySource, {
      "mozilla-common-voice": 2,
      tatoeba: 30
    });
    assert.equal(result.training.recordsByLanguage.ta, 2);
    assert.equal(result.training.recordsByLanguage.ur, 2);

    const manifestText = await readFile(result.preparation.manifest.path, "utf8");
    const manifest = JSON.parse(manifestText);
    const commonVoiceFiles = manifest.files.filter((item) => item.source === "mozilla-common-voice");
    assert.equal(commonVoiceFiles.length, 2);
    assert.deepEqual(
      commonVoiceFiles.map((item) => item.sourceDatasetId).sort(),
      ["cmu5x1w3400cyo107st8cgsoq", "cmu5x7cbc00dqo1071wdidlpf"].sort()
    );
    for (const item of commonVoiceSentences) {
      assert.equal(manifestText.includes(item.text), false);
    }

    const modelText = await readFile(result.training.outputPath, "utf8");
    const model = JSON.parse(modelText);
    assert.equal(model.totalRecords, 32);
    assert.equal(model.languageCount, 30);
    assert.equal(modelText.includes("Private Tatoeba batch integration fixture"), false);
    for (const item of commonVoiceSentences) {
      assert.equal(modelText.includes(item.text), false);
    }
    assert.match(result.training.modelSha256, /^[a-f0-9]{64}$/u);
  } finally {
    await rm(outputRoot, { recursive: true, force: true });
  }
});
