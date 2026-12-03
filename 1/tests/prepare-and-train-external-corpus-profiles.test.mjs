import test from "node:test";
import assert from "node:assert/strict";
import { mkdir, mkdtemp, readFile, rm, writeFile } from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import {
  parsePreparationOptions,
  preparePrivateExternalTrainingData
} from "../scripts/prepare-private-external-training-data.mjs";
import {
  prepareAndTrainExternalCorpusProfiles
} from "../scripts/prepare-and-train-external-corpus-profiles.mjs";
import { importCommonVoice, parseOptions as parseCommonVoiceOptions } from "../scripts/import-common-voice-transcripts.mjs";

test("adquiere, audita, verifica y entrena perfiles de los 30 idiomas sin guardar frases en el modelo", async () => {
  const outputRoot = await mkdtemp(path.join(os.tmpdir(), "external-profile-pipeline-"));
  let sentenceId = 990000;
  const languageStarts = [];
  const options = parsePreparationOptions([
    "--output-root=" + outputRoot,
    "--languages=all",
    "--max-per-language=1",
    "--page-size=10",
    "--delay-ms=0",
    "--cc0-only"
  ]);
  try {
    const result = await prepareAndTrainExternalCorpusProfiles(options, {
      capturedAt: "2026-12-02T13:00:00.000Z",
      onLanguageStart: (progress) => languageStarts.push(progress),
      fetchImpl: async (input) => {
        const language = new URL(input).searchParams.get("lang");
        return {
          ok: true,
          json: async () => ({
            data: [{
              id: sentenceId++,
              text: "A private training fixture for " + language + ".",
              lang: language,
              license: "CC0 1.0",
              owner: "pipeline-fixture",
              is_unapproved: false
            }],
            paging: { has_next: false }
          })
        };
      }
    });

    assert.equal(result.status, "prepared-and-trained");
    assert.equal(languageStarts.length, 30);
    assert.deepEqual(languageStarts.map(item => item.languagesStarted), Array.from({ length: 30 }, (_, index) => index + 1));
    assert.ok(languageStarts.every(item => item.event === "tatoeba-language-started"));
    assert.ok(languageStarts.every(item => item.targetLanguages === 30));
    assert.ok(languageStarts.every(item => item.targetRecordsPerLanguage === 1));
    assert.equal(languageStarts.some(item => JSON.stringify(item).includes("A private training fixture")), false);
    assert.equal(result.trainingExecuted, true);
    assert.equal(result.neuralModelTrained, false);
    assert.equal(result.modelKind, "statistical-character-ngram-profile");
    assert.equal(result.coverage.languagesTrained, 30);
    assert.equal(result.coverage.recordVolume.minimumPerLanguage, 1);
    assert.equal(result.coverage.recordVolume.medianPerLanguage, 1);
    assert.equal(result.coverage.recordVolume.maximumPerLanguage, 1);
    assert.equal(result.coverage.recordVolume.averagePerLanguage, 1);
    assert.equal(result.coverage.recordVolume.languagesAtLeast100, 0);
    assert.equal(result.coverage.recordVolume.languagesAtLeast4000, 0);
    assert.equal(result.quality.status, "analyzed");
    assert.equal(result.quality.recordsAnalyzed, 30);
    assert.equal(result.quality.manifestSha256, result.preparation.manifest.sha256);
    assert.equal(result.preparation.reader.recordsRead, 30);
    assert.equal(result.training.readerRecordsVerified, 30);
    assert.equal(result.training.recordsUsedForTraining, 30);
    assert.equal(result.training.manifestSha256, result.preparation.manifest.sha256);
    assert.match(result.training.modelSha256, /^[a-f0-9]{64}$/u);
    assert.equal(result.training.rawSentencesStored, false);
    assert.equal(result.training.ngramStringsStored, false);
    assert.equal(Object.keys(result.training.recordsByLanguage).length, 30);
    assert.equal(JSON.stringify(result).includes("A private training fixture"), false);

    const serialized = await readFile(result.training.outputPath, "utf8");
    assert.equal(serialized.includes("A private training fixture"), false);
    const model = JSON.parse(serialized);
    assert.equal(model.languageCount, 30);
    assert.equal(model.totalRecords, 30);
    assert.equal(model.manifestSha256, result.preparation.manifest.sha256);
    assert.equal(model.languages.find((item) => item.languageBase === "fa").recordCount, 1);
  } finally {
    await rm(outputRoot, { recursive: true, force: true });
  }
});

test("informa la cobertura de una selección parcial sin llamarla cobertura 30/30", async () => {
  const root = await mkdtemp(path.join(os.tmpdir(), "external-profile-partial-"));
  let sentenceId = 992000;
  const options = parsePreparationOptions([
    "--output-root=" + root,
    "--languages=en,es",
    "--max-per-language=1",
    "--page-size=10",
    "--delay-ms=0",
    "--cc0-only"
  ]);
  try {
    const result = await prepareAndTrainExternalCorpusProfiles(options, {
      capturedAt: "2026-12-02T14:00:00.000Z",
      fetchImpl: async (input) => {
        const language = new URL(input).searchParams.get("lang");
        return {
          ok: true,
          json: async () => ({
            data: [{
              id: sentenceId++,
              text: "A partial training fixture for " + language + ".",
              lang: language,
              license: "CC0 1.0",
              owner: "pipeline-fixture",
              is_unapproved: false
            }],
            paging: { has_next: false }
          })
        };
      }
    });
    assert.equal(result.status, "prepared-and-trained-requested-languages");
    assert.equal(result.coverage.targetLanguages, 2);
    assert.equal(result.coverage.languagesTrained, 2);
    assert.equal(result.coverage.requestedCoverageComplete, true);
    assert.equal(result.coverage.full30LanguageCoverage, false);
    assert.equal(result.coverage.recordVolume.minimumPerLanguage, 1);
    assert.equal(result.coverage.recordVolume.maximumPerLanguage, 1);
    assert.equal(result.coverage.recordVolume.languagesAtLeast100, 0);
    assert.equal(result.quality.status, "analyzed");
    assert.equal(result.quality.recordsAnalyzed, 2);
  } finally {
    await rm(root, { recursive: true, force: true });
  }
});

test("no entrena cuando la preparación o auditoría no supera sus puertas", async () => {
  const root = await mkdtemp(path.join(os.tmpdir(), "external-profile-blocked-"));
  let trainingCalls = 0;
  const options = parsePreparationOptions(["--output-root=" + root, "--languages=en"]);
  try {
    const result = await prepareAndTrainExternalCorpusProfiles(options, {
      preparePrivateExternalTrainingData: async () => ({
        status: "blocked-audit",
        manifest: null,
        reader: null
      }),
      trainCharacterNgramProfiles: async () => {
        trainingCalls++;
        throw new Error("no debe entrenar");
      }
    });
    assert.equal(result.status, "blocked-before-training");
    assert.equal(result.trainingExecuted, false);
    assert.equal(trainingCalls, 0);
  } finally {
    await rm(root, { recursive: true, force: true });
  }
});


test("bloquea el entrenamiento si la auditoría de calidad no confirma el manifiesto completo", async () => {
  const root = await mkdtemp(path.join(os.tmpdir(), "external-profile-quality-blocked-"));
  let trainingCalls = 0;
  const options = parsePreparationOptions([
    "--output-root=" + root,
    "--languages=en",
    "--max-per-language=1",
    "--page-size=10",
    "--delay-ms=0",
    "--cc0-only"
  ]);
  try {
    const result = await prepareAndTrainExternalCorpusProfiles(options, {
      preparePrivateExternalTrainingData: async () => ({
        status: "prepared-and-reader-verified",
        manifest: { path: path.join(root, "manifest.json"), totalRecords: 1, sha256: "a".repeat(64) },
        reader: { recordsRead: 1, sha256: "a".repeat(64) },
        acquisition: { targetLanguages: 1 }
      }),
      auditExternalCorpusQuality: async () => ({
        status: "analyzed",
        recordsAnalyzed: 0,
        manifestSha256: "a".repeat(64)
      }),
      trainCharacterNgramProfiles: async () => {
        trainingCalls++;
        throw new Error("no debe entrenar con auditoría incompleta");
      }
    });
    assert.equal(result.status, "blocked-before-training");
    assert.equal(result.quality.recordsAnalyzed, 0);
    assert.equal(result.training, null);
    assert.equal(result.trainingExecuted, false);
    assert.equal(trainingCalls, 0);
  } finally {
    await rm(root, { recursive: true, force: true });
  }
});

test("el modo dry-run no crea ni entrena perfiles", async () => {
  const root = path.join(os.tmpdir(), "external-profile-dry-run-" + process.pid);
  let trainingCalls = 0;
  const options = parsePreparationOptions([
    "--output-root=" + root,
    "--languages=all",
    "--dry-run"
  ]);
  const result = await prepareAndTrainExternalCorpusProfiles(options, {
    trainCharacterNgramProfiles: async () => {
      trainingCalls++;
      throw new Error("dry-run no debe entrenar");
    }
  });
  assert.equal(result.status, "dry-run");
  assert.equal(result.trainingExecuted, false);
  assert.equal(result.quality, null);
  assert.equal(trainingCalls, 0);
});

test("reutiliza Tatoeba local 30/30 y añade Common Voice Tamil/Urdu al perfil sin volver a descargar", async () => {
  const outputRoot = await mkdtemp(path.join(os.tmpdir(), "external-profile-tatoeba-common-voice-reuse-"));
  const capturedAt = "2026-12-03T15:00:00.000Z";
  const baseArguments = [
    "--output-root=" + outputRoot,
    "--languages=all",
    "--max-per-language=1",
    "--page-size=10",
    "--delay-ms=0",
    "--cc0-only"
  ];
  const initialOptions = parsePreparationOptions(baseArguments);
  const commonVoiceRows = [
    {
      language: "ta",
      datasetId: "cmu5x7cbc00dqo1071wdidlpf",
      sentence: "இன்று காலை காற்று மெதுவாக வீசியது."
    },
    {
      language: "ur",
      datasetId: "cmu5x1w3400cyo107st8cgsoq",
      sentence: "آج صبح ہوا آہستہ آہستہ چل رہی تھی۔"
    }
  ];
  let sentenceId = 995000;
  let acquisitionCalls = 0;

  try {
    const initial = await preparePrivateExternalTrainingData(initialOptions, {
      capturedAt,
      fetchImpl: async (input) => {
        acquisitionCalls++;
        const language = new URL(input).searchParams.get("lang");
        const id = sentenceId++;
        return {
          ok: true,
          json: async () => ({
            data: [{
              id,
              text: "Tatoeba reusable fixture " + language + " " + id + ".",
              lang: language,
              license: "CC0 1.0",
              owner: "pipeline-fixture",
              is_unapproved: false
            }],
            paging: { has_next: false }
          })
        };
      }
    });
    assert.equal(initial.status, "prepared-and-reader-verified");
    assert.equal(initial.acquisition.totalRecords, 30);
    assert.equal(acquisitionCalls, 30);

    for (const item of commonVoiceRows) {
      const input = path.join(outputRoot, item.language, "train.tsv");
      await mkdir(path.dirname(input), { recursive: true });
      const header = "client_id\tpath\tsentence\tup_votes\tdown_votes\tage\tgender\taccents\tlocale";
      const row = [
        "private-speaker-" + item.language,
        "clips/private-" + item.language + ".mp3",
        item.sentence,
        "3", "0", "twenties", "female", "regional-accent", item.language
      ].join("\t");
      await writeFile(input, header + "\n" + row + "\n", "utf8");
      const importOptions = parseCommonVoiceOptions([
        "--input=" + input,
        "--language=" + item.language,
        "--dataset-id=" + item.datasetId,
        "--locale=" + item.language,
        "--release=27.0",
        "--license=CC0-1.0",
        "--captured-at=" + capturedAt,
        "--max-records=10",
        "--output-dir=" + initialOptions.commonVoiceDirectory
      ]);
      await importCommonVoice(importOptions);
    }

    const reuseOptions = parsePreparationOptions([
      ...baseArguments.filter((argument) => argument !== "--cc0-only"),
      "--reuse-existing-tatoeba"
    ]);
    assert.equal(reuseOptions.reuseExistingTatoeba, true);
    const result = await prepareAndTrainExternalCorpusProfiles(reuseOptions, {
      capturedAt,
      preparePrivateExternalTrainingData: (options, dependencies) =>
        preparePrivateExternalTrainingData(options, {
          ...dependencies,
          runAcquisition: async () => {
            throw new Error("reutilizar Tatoeba no debe llamar otra vez a la API");
          }
        })
    });

    assert.equal(acquisitionCalls, 30);
    assert.equal(result.status, "prepared-and-trained");
    assert.equal(result.preparation.acquisition.reusedExistingTatoeba, true);
    assert.equal(result.preparation.acquisition.totalRecords, 30);
    assert.equal(result.preparation.audit.status, "pass");
    assert.equal(result.preparation.audit.issueCount, 0);
    assert.equal(result.preparation.manifest.status, "ready");
    assert.equal(result.preparation.manifest.totalRecords, 32);
    assert.equal(result.preparation.reader.recordsRead, 32);
    assert.equal(result.quality.status, "analyzed");
    assert.equal(result.quality.recordsAnalyzed, 32);
    assert.equal(result.coverage.full30LanguageCoverage, true);

    assert.equal(result.training.readerRecordsVerified, 32);
    assert.equal(result.training.recordsUsedForTraining, 32);
    assert.deepEqual(result.training.recordsBySource, {
      "mozilla-common-voice": 2,
      tatoeba: 30
    });
    assert.equal(result.training.recordsByLanguage.ta, 2);
    assert.equal(result.training.recordsByLanguage.ur, 2);
    assert.equal(result.training.modelSha256.length, 64);

    const modelText = await readFile(result.training.outputPath, "utf8");
    const model = JSON.parse(modelText);
    assert.equal(model.totalRecords, 32);
    assert.equal(model.languageCount, 30);
    assert.deepEqual(
      model.languages.find((item) => item.languageBase === "ta").sources,
      ["mozilla-common-voice", "tatoeba"]
    );
    assert.deepEqual(
      model.languages.find((item) => item.languageBase === "ur").sources,
      ["mozilla-common-voice", "tatoeba"]
    );
    assert.equal(modelText.includes(commonVoiceRows[0].sentence), false);
    assert.equal(modelText.includes(commonVoiceRows[1].sentence), false);
    assert.equal(modelText.includes("Tatoeba reusable fixture"), false);

    const manifestText = await readFile(result.preparation.manifest.path, "utf8");
    assert.equal(manifestText.includes(commonVoiceRows[0].sentence), false);
    assert.equal(manifestText.includes(commonVoiceRows[1].sentence), false);
  } finally {
    await rm(outputRoot, { recursive: true, force: true });
  }
});test("reutiliza Tatoeba local 30/30 y añade Common Voice Tamil/Urdu al perfil sin volver a descargar", async () => {
  const outputRoot = await mkdtemp(path.join(os.tmpdir(), "external-profile-tatoeba-common-voice-reuse-"));
  const capturedAt = "2026-12-03T15:00:00.000Z";
  const baseArguments = [
    "--output-root=" + outputRoot,
    "--languages=all",
    "--max-per-language=1",
    "--page-size=10",
    "--delay-ms=0",
    "--cc0-only"
  ];
  const initialOptions = parsePreparationOptions(baseArguments);
  const commonVoiceRows = [
    {
      language: "ta",
      datasetId: "cmu5x7cbc00dqo1071wdidlpf",
      sentence: "இன்று காலை காற்று மெதுவாக வீசியது."
    },
    {
      language: "ur",
      datasetId: "cmu5x1w3400cyo107st8cgsoq",
      sentence: "آج صبح ہوا آہستہ آہستہ چل رہی تھی۔"
    }
  ];
  let sentenceId = 995000;
  let acquisitionCalls = 0;

  try {
    const initial = await preparePrivateExternalTrainingData(initialOptions, {
      capturedAt,
      fetchImpl: async (input) => {
        acquisitionCalls++;
        const language = new URL(input).searchParams.get("lang");
        const id = sentenceId++;
        return {
          ok: true,
          json: async () => ({
            data: [{
              id,
              text: "Tatoeba reusable fixture " + language + " " + id + ".",
              lang: language,
              license: "CC0 1.0",
              owner: "pipeline-fixture",
              is_unapproved: false
            }],
            paging: { has_next: false }
          })
        };
      }
    });
    assert.equal(initial.status, "prepared-and-reader-verified");
    assert.equal(initial.acquisition.totalRecords, 30);
    assert.equal(acquisitionCalls, 30);

    for (const item of commonVoiceRows) {
      const input = path.join(outputRoot, item.language, "train.tsv");
      await mkdir(path.dirname(input), { recursive: true });
      const header = "client_id\tpath\tsentence\tup_votes\tdown_votes\tage\tgender\taccents\tlocale";
      const row = [
        "private-speaker-" + item.language,
        "clips/private-" + item.language + ".mp3",
        item.sentence,
        "3", "0", "twenties", "female", "regional-accent", item.language
      ].join("\t");
      await writeFile(input, header + "\n" + row + "\n", "utf8");
      const importOptions = parseCommonVoiceOptions([
        "--input=" + input,
        "--language=" + item.language,
        "--dataset-id=" + item.datasetId,
        "--locale=" + item.language,
        "--release=27.0",
        "--license=CC0-1.0",
        "--captured-at=" + capturedAt,
        "--max-records=10",
        "--output-dir=" + initialOptions.commonVoiceDirectory
      ]);
      await importCommonVoice(importOptions);
    }

    const reuseOptions = parsePreparationOptions([
      ...baseArguments.filter((argument) => argument !== "--cc0-only"),
      "--reuse-existing-tatoeba"
    ]);
    assert.equal(reuseOptions.reuseExistingTatoeba, true);
    const result = await prepareAndTrainExternalCorpusProfiles(reuseOptions, {
      capturedAt,
      preparePrivateExternalTrainingData: (options, dependencies) =>
        preparePrivateExternalTrainingData(options, {
          ...dependencies,
          runAcquisition: async () => {
            throw new Error("reutilizar Tatoeba no debe llamar otra vez a la API");
          }
        })
    });

    assert.equal(acquisitionCalls, 30);
    assert.equal(result.status, "prepared-and-trained");
    assert.equal(result.preparation.acquisition.reusedExistingTatoeba, true);
    assert.equal(result.preparation.acquisition.totalRecords, 30);
    assert.equal(result.preparation.audit.status, "pass");
    assert.equal(result.preparation.audit.issueCount, 0);
    assert.equal(result.preparation.manifest.status, "ready");
    assert.equal(result.preparation.manifest.totalRecords, 32);
    assert.equal(result.preparation.reader.recordsRead, 32);
    assert.equal(result.quality.status, "analyzed");
    assert.equal(result.quality.recordsAnalyzed, 32);
    assert.equal(result.coverage.full30LanguageCoverage, true);

    assert.equal(result.training.readerRecordsVerified, 32);
    assert.equal(result.training.recordsUsedForTraining, 32);
    assert.deepEqual(result.training.recordsBySource, {
      "mozilla-common-voice": 2,
      tatoeba: 30
    });
    assert.equal(result.training.recordsByLanguage.ta, 2);
    assert.equal(result.training.recordsByLanguage.ur, 2);
    assert.equal(result.training.modelSha256.length, 64);

    const modelText = await readFile(result.training.outputPath, "utf8");
    const model = JSON.parse(modelText);
    assert.equal(model.totalRecords, 32);
    assert.equal(model.languageCount, 30);
    assert.deepEqual(
      model.languages.find((item) => item.languageBase === "ta").sources,
      ["mozilla-common-voice", "tatoeba"]
    );
    assert.deepEqual(
      model.languages.find((item) => item.languageBase === "ur").sources,
      ["mozilla-common-voice", "tatoeba"]
    );
    assert.equal(modelText.includes(commonVoiceRows[0].sentence), false);
    assert.equal(modelText.includes(commonVoiceRows[1].sentence), false);
    assert.equal(modelText.includes("Tatoeba reusable fixture"), false);

    const manifestText = await readFile(result.preparation.manifest.path, "utf8");
    assert.equal(manifestText.includes(commonVoiceRows[0].sentence), false);
    assert.equal(manifestText.includes(commonVoiceRows[1].sentence), false);
  } finally {
    await rm(outputRoot, { recursive: true, force: true });
  }
});

test("adquiere, audita, verifica y entrena perfiles de los 30 idiomas sin guardar frases en el modelo", async () => {
  const outputRoot = await mkdtemp(path.join(os.tmpdir(), "external-profile-pipeline-"));
  let sentenceId = 990000;
  const languageStarts = [];
  const options = parsePreparationOptions([
    "--output-root=" + outputRoot,
    "--languages=all",
    "--max-per-language=1",
    "--page-size=10",
    "--delay-ms=0",
    "--cc0-only"
  ]);
  try {
    const result = await prepareAndTrainExternalCorpusProfiles(options, {
      capturedAt: "2026-12-02T13:00:00.000Z",
      onLanguageStart: (progress) => languageStarts.push(progress),
      fetchImpl: async (input) => {
        const language = new URL(input).searchParams.get("lang");
        return {
          ok: true,
          json: async () => ({
            data: [{
              id: sentenceId++,
              text: "A private training fixture for " + language + ".",
              lang: language,
              license: "CC0 1.0",
              owner: "pipeline-fixture",
              is_unapproved: false
            }],
            paging: { has_next: false }
          })
        };
      }
    });

    assert.equal(result.status, "prepared-and-trained");
    assert.equal(languageStarts.length, 30);
    assert.deepEqual(languageStarts.map(item => item.languagesStarted), Array.from({ length: 30 }, (_, index) => index + 1));
    assert.ok(languageStarts.every(item => item.event === "tatoeba-language-started"));
    assert.ok(languageStarts.every(item => item.targetLanguages === 30));
    assert.ok(languageStarts.every(item => item.targetRecordsPerLanguage === 1));
    assert.equal(languageStarts.some(item => JSON.stringify(item).includes("A private training fixture")), false);
    assert.equal(result.trainingExecuted, true);
    assert.equal(result.neuralModelTrained, false);
    assert.equal(result.modelKind, "statistical-character-ngram-profile");
    assert.equal(result.coverage.languagesTrained, 30);
    assert.equal(result.coverage.recordVolume.minimumPerLanguage, 1);
    assert.equal(result.coverage.recordVolume.medianPerLanguage, 1);
    assert.equal(result.coverage.recordVolume.maximumPerLanguage, 1);
    assert.equal(result.coverage.recordVolume.averagePerLanguage, 1);
    assert.equal(result.coverage.recordVolume.languagesAtLeast100, 0);
    assert.equal(result.coverage.recordVolume.languagesAtLeast4000, 0);
    assert.equal(result.quality.status, "analyzed");
    assert.equal(result.quality.recordsAnalyzed, 30);
    assert.equal(result.quality.manifestSha256, result.preparation.manifest.sha256);
    assert.equal(result.preparation.reader.recordsRead, 30);
    assert.equal(result.training.readerRecordsVerified, 30);
    assert.equal(result.training.recordsUsedForTraining, 30);
    assert.equal(result.training.manifestSha256, result.preparation.manifest.sha256);
    assert.match(result.training.modelSha256, /^[a-f0-9]{64}$/u);
    assert.equal(result.training.rawSentencesStored, false);
    assert.equal(result.training.ngramStringsStored, false);
    assert.equal(Object.keys(result.training.recordsByLanguage).length, 30);
    assert.equal(JSON.stringify(result).includes("A private training fixture"), false);

    const serialized = await readFile(result.training.outputPath, "utf8");
    assert.equal(serialized.includes("A private training fixture"), false);
    const model = JSON.parse(serialized);
    assert.equal(model.languageCount, 30);
    assert.equal(model.totalRecords, 30);
    assert.equal(model.manifestSha256, result.preparation.manifest.sha256);
    assert.equal(model.languages.find((item) => item.languageBase === "fa").recordCount, 1);
  } finally {
    await rm(outputRoot, { recursive: true, force: true });
  }
});

test("informa la cobertura de una selección parcial sin llamarla cobertura 30/30", async () => {
  const root = await mkdtemp(path.join(os.tmpdir(), "external-profile-partial-"));
  let sentenceId = 992000;
  const options = parsePreparationOptions([
    "--output-root=" + root,
    "--languages=en,es",
    "--max-per-language=1",
    "--page-size=10",
    "--delay-ms=0",
    "--cc0-only"
  ]);
  try {
    const result = await prepareAndTrainExternalCorpusProfiles(options, {
      capturedAt: "2026-12-02T14:00:00.000Z",
      fetchImpl: async (input) => {
        const language = new URL(input).searchParams.get("lang");
        return {
          ok: true,
          json: async () => ({
            data: [{
              id: sentenceId++,
              text: "A partial training fixture for " + language + ".",
              lang: language,
              license: "CC0 1.0",
              owner: "pipeline-fixture",
              is_unapproved: false
            }],
            paging: { has_next: false }
          })
        };
      }
    });
    assert.equal(result.status, "prepared-and-trained-requested-languages");
    assert.equal(result.coverage.targetLanguages, 2);
    assert.equal(result.coverage.languagesTrained, 2);
    assert.equal(result.coverage.requestedCoverageComplete, true);
    assert.equal(result.coverage.full30LanguageCoverage, false);
    assert.equal(result.coverage.recordVolume.minimumPerLanguage, 1);
    assert.equal(result.coverage.recordVolume.maximumPerLanguage, 1);
    assert.equal(result.coverage.recordVolume.languagesAtLeast100, 0);
    assert.equal(result.quality.status, "analyzed");
    assert.equal(result.quality.recordsAnalyzed, 2);
  } finally {
    await rm(root, { recursive: true, force: true });
  }
});

test("no entrena cuando la preparación o auditoría no supera sus puertas", async () => {
  const root = await mkdtemp(path.join(os.tmpdir(), "external-profile-blocked-"));
  let trainingCalls = 0;
  const options = parsePreparationOptions(["--output-root=" + root, "--languages=en"]);
  try {
    const result = await prepareAndTrainExternalCorpusProfiles(options, {
      preparePrivateExternalTrainingData: async () => ({
        status: "blocked-audit",
        manifest: null,
        reader: null
      }),
      trainCharacterNgramProfiles: async () => {
        trainingCalls++;
        throw new Error("no debe entrenar");
      }
    });
    assert.equal(result.status, "blocked-before-training");
    assert.equal(result.trainingExecuted, false);
    assert.equal(trainingCalls, 0);
  } finally {
    await rm(root, { recursive: true, force: true });
  }
});


test("bloquea el entrenamiento si la auditoría de calidad no confirma el manifiesto completo", async () => {
  const root = await mkdtemp(path.join(os.tmpdir(), "external-profile-quality-blocked-"));
  let trainingCalls = 0;
  const options = parsePreparationOptions([
    "--output-root=" + root,
    "--languages=en",
    "--max-per-language=1",
    "--page-size=10",
    "--delay-ms=0",
    "--cc0-only"
  ]);
  try {
    const result = await prepareAndTrainExternalCorpusProfiles(options, {
      preparePrivateExternalTrainingData: async () => ({
        status: "prepared-and-reader-verified",
        manifest: { path: path.join(root, "manifest.json"), totalRecords: 1, sha256: "a".repeat(64) },
        reader: { recordsRead: 1, sha256: "a".repeat(64) },
        acquisition: { targetLanguages: 1 }
      }),
      auditExternalCorpusQuality: async () => ({
        status: "analyzed",
        recordsAnalyzed: 0,
        manifestSha256: "a".repeat(64)
      }),
      trainCharacterNgramProfiles: async () => {
        trainingCalls++;
        throw new Error("no debe entrenar con auditoría incompleta");
      }
    });
    assert.equal(result.status, "blocked-before-training");
    assert.equal(result.quality.recordsAnalyzed, 0);
    assert.equal(result.training, null);
    assert.equal(result.trainingExecuted, false);
    assert.equal(trainingCalls, 0);
  } finally {
    await rm(root, { recursive: true, force: true });
  }
});

test("el modo dry-run no crea ni entrena perfiles", async () => {
  const root = path.join(os.tmpdir(), "external-profile-dry-run-" + process.pid);
  let trainingCalls = 0;
  const options = parsePreparationOptions([
    "--output-root=" + root,
    "--languages=all",
    "--dry-run"
  ]);
  const result = await prepareAndTrainExternalCorpusProfiles(options, {
    trainCharacterNgramProfiles: async () => {
      trainingCalls++;
      throw new Error("dry-run no debe entrenar");
    }
  });
  assert.equal(result.status, "dry-run");
  assert.equal(result.trainingExecuted, false);
  assert.equal(result.quality, null);
  assert.equal(trainingCalls, 0);
});

test("reutiliza Tatoeba local 30/30 y añade Common Voice Tamil/Urdu al perfil sin volver a descargar", async () => {
  const outputRoot = await mkdtemp(path.join(os.tmpdir(), "external-profile-tatoeba-common-voice-reuse-"));
  const capturedAt = "2026-12-03T15:00:00.000Z";
  const baseArguments = [
    "--output-root=" + outputRoot,
    "--languages=all",
    "--max-per-language=1",
    "--page-size=10",
    "--delay-ms=0",
    "--cc0-only"
  ];
  const initialOptions = parsePreparationOptions(baseArguments);
  const commonVoiceRows = [
    {
      language: "ta",
      datasetId: "cmu5x7cbc00dqo1071wdidlpf",
      sentence: "இன்று காலை காற்று மெதுவாக வீசியது."
    },
    {
      language: "ur",
      datasetId: "cmu5x1w3400cyo107st8cgsoq",
      sentence: "آج صبح ہوا آہستہ آہستہ چل رہی تھی۔"
    }
  ];
  let sentenceId = 995000;
  let acquisitionCalls = 0;

  try {
    const initial = await preparePrivateExternalTrainingData(initialOptions, {
      capturedAt,
      fetchImpl: async (input) => {
        acquisitionCalls++;
        const language = new URL(input).searchParams.get("lang");
        const id = sentenceId++;
        return {
          ok: true,
          json: async () => ({
            data: [{
              id,
              text: "Tatoeba reusable fixture " + language + " " + id + ".",
              lang: language,
              license: "CC0 1.0",
              owner: "pipeline-fixture",
              is_unapproved: false
            }],
            paging: { has_next: false }
          })
        };
      }
    });
    assert.equal(initial.status, "prepared-and-reader-verified");
    assert.equal(initial.acquisition.totalRecords, 30);
    assert.equal(acquisitionCalls, 30);

    for (const item of commonVoiceRows) {
      const input = path.join(outputRoot, item.language, "train.tsv");
      await mkdir(path.dirname(input), { recursive: true });
      const header = "client_id\tpath\tsentence\tup_votes\tdown_votes\tage\tgender\taccents\tlocale";
      const row = [
        "private-speaker-" + item.language,
        "clips/private-" + item.language + ".mp3",
        item.sentence,
        "3", "0", "twenties", "female", "regional-accent", item.language
      ].join("\t");
      await writeFile(input, header + "\n" + row + "\n", "utf8");
      const importOptions = parseCommonVoiceOptions([
        "--input=" + input,
        "--language=" + item.language,
        "--dataset-id=" + item.datasetId,
        "--locale=" + item.language,
        "--release=27.0",
        "--license=CC0-1.0",
        "--captured-at=" + capturedAt,
        "--max-records=10",
        "--output-dir=" + initialOptions.commonVoiceDirectory
      ]);
      await importCommonVoice(importOptions);
    }

    const reuseOptions = parsePreparationOptions([
      ...baseArguments.filter((argument) => argument !== "--cc0-only"),
      "--reuse-existing-tatoeba"
    ]);
    assert.equal(reuseOptions.reuseExistingTatoeba, true);
    const result = await prepareAndTrainExternalCorpusProfiles(reuseOptions, {
      capturedAt,
      preparePrivateExternalTrainingData: (options, dependencies) =>
        preparePrivateExternalTrainingData(options, {
          ...dependencies,
          runAcquisition: async () => {
            throw new Error("reutilizar Tatoeba no debe llamar otra vez a la API");
          }
        })
    });

    assert.equal(acquisitionCalls, 30);
    assert.equal(result.status, "prepared-and-trained");
    assert.equal(result.preparation.acquisition.reusedExistingTatoeba, true);
    assert.equal(result.preparation.acquisition.totalRecords, 30);
    assert.equal(result.preparation.audit.status, "pass");
    assert.equal(result.preparation.audit.issueCount, 0);
    assert.equal(result.preparation.manifest.status, "ready");
    assert.equal(result.preparation.manifest.totalRecords, 32);
    assert.equal(result.preparation.reader.recordsRead, 32);
    assert.equal(result.quality.status, "analyzed");
    assert.equal(result.quality.recordsAnalyzed, 32);
    assert.equal(result.coverage.full30LanguageCoverage, true);

    assert.equal(result.training.readerRecordsVerified, 32);
    assert.equal(result.training.recordsUsedForTraining, 32);
    assert.deepEqual(result.training.recordsBySource, {
      "mozilla-common-voice": 2,
      tatoeba: 30
    });
    assert.equal(result.training.recordsByLanguage.ta, 2);
    assert.equal(result.training.recordsByLanguage.ur, 2);
    assert.equal(result.training.modelSha256.length, 64);

    const modelText = await readFile(result.training.outputPath, "utf8");
    const model = JSON.parse(modelText);
    assert.equal(model.totalRecords, 32);
    assert.equal(model.languageCount, 30);
    assert.deepEqual(
      model.languages.find((item) => item.languageBase === "ta").sources,
      ["mozilla-common-voice", "tatoeba"]
    );
    assert.deepEqual(
      model.languages.find((item) => item.languageBase === "ur").sources,
      ["mozilla-common-voice", "tatoeba"]
    );
    assert.equal(modelText.includes(commonVoiceRows[0].sentence), false);
    assert.equal(modelText.includes(commonVoiceRows[1].sentence), false);
    assert.equal(modelText.includes("Tatoeba reusable fixture"), false);

    const manifestText = await readFile(result.preparation.manifest.path, "utf8");
    assert.equal(manifestText.includes(commonVoiceRows[0].sentence), false);
    assert.equal(manifestText.includes(commonVoiceRows[1].sentence), false);
  } finally {
    await rm(outputRoot, { recursive: true, force: true });
  }
});
