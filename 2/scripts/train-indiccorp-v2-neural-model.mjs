#!/usr/bin/env node
/**
 * Run the DATA-30 autoregressive + BPE training pipeline with only the pinned
 * IndicCorpV2 CC0 subset added as external text. Tatoeba, Wikisource packages
 * and optional MOT are deliberately excluded from this isolated run.
 *
 * By default, model checkpoints and detailed reports use a private temporary
 * directory and are deleted after an aggregate receipt. Set
 * DATA30_INDICCORP_ARTIFACT_DIR to retain checkpoints between executions.
 * Increase DATA30_INDICCORP_BPE_EPOCHS (for example, from 3 to 6) to continue
 * from retained BPE checkpoints and perform additional optimizer epochs.
 */
import { chmod, lstat, mkdir, mkdtemp, rm } from "node:fs/promises";
import { spawnSync } from "node:child_process";
import { tmpdir } from "node:os";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const area2Root = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const repositoryRoot = resolve(area2Root, "..");
const trainerPath = join(area2Root, "scripts", "train-neural-character-language-model.mjs");
const retainedDirectory = process.env.DATA30_INDICCORP_ARTIFACT_DIR?.trim();
const targetBpeEpochs = Number(process.env.DATA30_INDICCORP_BPE_EPOCHS ?? 3);
if (!Number.isSafeInteger(targetBpeEpochs) || targetBpeEpochs < 1 || targetBpeEpochs > 100) {
  throw new Error("DATA30_INDICCORP_BPE_EPOCHS must be an integer between 1 and 100.");
}
const privateDirectory = retainedDirectory
  ? resolve(retainedDirectory)
  : await mkdtemp(join(tmpdir(), "data30-indiccorp-v2-"));
if (retainedDirectory) {
  await mkdir(privateDirectory, { recursive: true, mode: 0o700 });
  const metadata = await lstat(privateDirectory);
  if (metadata.isSymbolicLink() || !metadata.isDirectory()) {
    throw new Error("DATA30_INDICCORP_ARTIFACT_DIR must be a real directory, not a symlink.");
  }
}
await chmod(privateDirectory, 0o700);
const checkpointDirectory = join(privateDirectory, "checkpoints");

function fail(message, code = 1) {
  process.stderr.write(message.endsWith("\n") ? message : message + "\n");
  process.exitCode = code;
}

try {
  const environment = {
    ...process.env,
    DATA30_ENABLE_INDICCORP_V2_TRAINING: "1",
    DATA30_INCLUDE_MOT_TRAINING: "false",
    COMPRENSION30_PRIVATE_ARTIFACT_DIR: privateDirectory,
    DATA30_NEURAL_CHECKPOINT_DIR: checkpointDirectory,
    DATA30_INDICCORP_BPE_EPOCHS: String(targetBpeEpochs)
  };
  // Guarantee this run is independent of any stale combined-corpus variables.
  delete environment.COMPRENSION30_TATOEBA_PREPARED;
  delete environment.COMPRENSION30_TATOEBA_REPORT;
  delete environment.COMPRENSION30_EXTERNAL_PACKAGE;

  const result = spawnSync(process.execPath, [trainerPath], {
    cwd: repositoryRoot,
    env: environment,
    encoding: "utf8",
    maxBuffer: 64 * 1024 * 1024
  });
  if (result.error) throw result.error;
  if (result.stderr) process.stderr.write(result.stderr);
  if (result.status !== 0) {
    fail("DATA-30 IndicCorpV2 training failed; exit status " + String(result.status) + ".");
    process.exitCode = result.status ?? 1;
  } else {
    const outputLines = String(result.stdout ?? "").trim().split(/\r?\n/u);
    const report = JSON.parse(outputLines.at(-1));
    const sourceId = "ai4bharat-indiccorp-v2-5k";
    const sourceSamples = report.indicModelSamplesByLanguage ?? {};
    const requiredLanguages = ["bn", "hi", "ta", "ur"];
    const modelSampleTotals = report.indicModelSamplesBySource ?? {};
    const modelSamplesArePositive = ["characterLm", "subwordMlp", "transformer"].every(
      model => Number.isSafeInteger(modelSampleTotals[model]) && modelSampleTotals[model] > 0
    );
    const perLanguageSamplesArePositive = requiredLanguages.every(language => {
      const row = sourceSamples[language];
      return row && ["characterLm", "subwordMlp", "transformer"].every(
        model => Number.isSafeInteger(row[model]) && row[model] > 0
      );
    });
    const bpeFamilyReceiptIsVerified = ["subwordNeuralModel", "subwordTransformer"].every(key => {
      const model = report[key];
      const expectedStrategy = key === "subwordNeuralModel"
        ? "round-robin-by-base-language-source-family-across-variants-tokenized-bpe-v4"
        : "round-robin-by-base-language-source-family-across-variants-tokenized-bpe-transformer-v4";
      const training = model?.training;
      if (model?.sourceFamilyBalancing !== true ||
          model.samplingStrategy !== expectedStrategy ||
          !(model.trainingSamplesBySourceFamily?.["licensed-external"] > 0) ||
          !(model.trainingSamplesBySource?.[sourceId] > 0) ||
          !training?.checkpointingEnabled ||
          !Number.isSafeInteger(training.completedEpochs) || training.completedEpochs !== targetBpeEpochs ||
          !Number.isSafeInteger(training.resumedFromEpoch) ||
          training.resumedFromEpoch < 0 || training.resumedFromEpoch >= training.completedEpochs ||
          !/^[a-f0-9]{64}$/u.test(training.checkpointFingerprint ?? "") ||
          !training.samplesByLanguageAndSource ||
          Object.values(training.samplesByLanguageAndSource).some(count =>
            !Number.isSafeInteger(count) || count <= 0)) return false;
      return requiredLanguages.every(language =>
        (model.trainingSamplesByLocaleAndSource?.[language + "/" + language + "|" + sourceId] ?? 0) > 0 &&
        (training.samplesByLanguageAndSource[language + "|" + sourceId] ?? 0) > 0
      );
    });
    const ablation = report.indicSourceAblation;
    const familyCandidate = [
      ...(report.candidateModels ?? []),
      ...(report.externalFeedCandidateModels ?? [])
    ].find(item => item.candidateId === "family-balanced-external-feed-v1.1");
    const familyHeldOut = (report.heldOutCandidateResults ?? []).find(
      item => item.candidateId === "family-balanced-external-feed-v1.1"
    );
    if (report.indicDatasetVersion !== "cc702752758fc4ee2c62ce0bdd1e7a0acbb8b0eb" ||
        report.indicSourceTreeSha !== "ba983aa616ed26c2e59691043ad01b3cdb429e2f" ||
        report.indicIntegrityVerification !==
          "immutable-commit-path-blob-sha1-size-sha256;tree-sha-pinned-provenance" ||
        report.indicLicense !== "cc0-1.0" ||
        report.indicTrainingDocuments < 512 ||
        report.indicLanguageCount !== 4 ||
        !modelSamplesArePositive ||
        !perLanguageSamplesArePositive ||
        !familyCandidate ||
        familyCandidate.config?.samplingStrategy !==
          "round-robin-by-base-language-family-with-available-sample-cap-v6" ||
        !(familyCandidate.trainingSamplesBySource?.[sourceId] > 0) ||
        !requiredLanguages.every(language =>
          (familyCandidate.trainingSamplesByLocaleAndSource?.[
            language + "/" + language + "|" + sourceId
          ] ?? 0) > 0) ||
        !(familyCandidate.trainingSamplesBySourceFamily?.["licensed-external"] > 0) ||
        familyCandidate.sourceFamilyCoverage?.verified !== true ||
        !familyHeldOut ||
        !bpeFamilyReceiptIsVerified ||
        !ablation ||
        ablation.testUsedForHyperparameterSelection !== false ||
        ablation.variantsEvaluated !== 97) {
      throw new Error("IndicCorpV2 receipt failed document, optimizer-consumption, source-family or ablation checks.");
    }

    const receipt = {
      status: "indiccorp-v2-trained-consumed-and-ablated",
      artifactsRetained: Boolean(retainedDirectory),
      checkpointsWrittenDuringRun: true,
      checkpointsRetainedForResume: Boolean(retainedDirectory),
      sourceId,
      datasetVersion: report.indicDatasetVersion,
      sourceTreeSha: report.indicSourceTreeSha,
      integrityVerification: report.indicIntegrityVerification,
      license: report.indicLicense,
      targetBpeEpochs,
      trainingDocuments: report.indicTrainingDocuments,
      trainingDocumentsByLanguage: report.indicTrainingDocumentsByLanguage,
      tokenizerDocumentsSelected: report.indicTokenizerDocumentsSelected,
      subwordTrainingDocumentsSelected: report.indicSubwordTrainingDocumentsSelected,
      optimizerSamplesByModel: modelSampleTotals,
      optimizerSamplesByLanguage: sourceSamples,
      bpeSourceFamilyReceipt: {
        mlp: {
          strategy: report.subwordNeuralModel.samplingStrategy,
          samplesBySourceFamily: report.subwordNeuralModel.trainingSamplesBySourceFamily,
          samplesBySource: report.subwordNeuralModel.trainingSamplesBySource,
          samplesByLanguageAndSource: report.subwordNeuralModel.training.samplesByLanguageAndSource,
          completedEpochs: report.subwordNeuralModel.training.completedEpochs,
          resumedFromEpoch: report.subwordNeuralModel.training.resumedFromEpoch,
          epochsTrainedThisRun: report.subwordNeuralModel.training.completedEpochs -
            report.subwordNeuralModel.training.resumedFromEpoch,
          checkpointFingerprint: report.subwordNeuralModel.training.checkpointFingerprint
        },
        transformer: {
          strategy: report.subwordTransformer.samplingStrategy,
          samplesBySourceFamily: report.subwordTransformer.trainingSamplesBySourceFamily,
          samplesBySource: report.subwordTransformer.trainingSamplesBySource,
          samplesByLanguageAndSource: report.subwordTransformer.training.samplesByLanguageAndSource,
          completedEpochs: report.subwordTransformer.training.completedEpochs,
          resumedFromEpoch: report.subwordTransformer.training.resumedFromEpoch,
          epochsTrainedThisRun: report.subwordTransformer.training.completedEpochs -
            report.subwordTransformer.training.resumedFromEpoch,
          checkpointFingerprint: report.subwordTransformer.training.checkpointFingerprint
        }
      },
      selectedSamplingStrategy: report.samplingStrategy,
      candidateComparisons: (report.candidateModels ?? []).map(item => ({
        candidateId: item.candidateId,
        trainingSamples: item.trainingSamples,
        trainingSamplesBySource: item.trainingSamplesBySource,
        trainingSamplesBySourceFamily: item.trainingSamplesBySourceFamily,
        sourceFamilyCoverage: item.sourceFamilyCoverage,
        calibrationScore: item.calibrationScore,
        robustCalibration: item.robustCalibration
      })),
      heldOutCandidateComparisons: (report.heldOutCandidateResults ?? []).map(item => ({
        candidateId: item.candidateId,
        overall: item.overall,
        macroByLanguage: item.macroByLanguage,
        macroByVariant: item.macroByVariant
      })),
      totalTrainingDocuments: report.trainingDocuments,
      totalTrainingSamples: report.trainingSamples,
      totalTrainingSamplesBySource: report.trainingSamplesBySource,
      heldOut: report.evaluation,
      heldOutByTargetLanguage: Object.fromEntries(requiredLanguages.map(language => [
        language,
        report.evaluationByLanguage[language]
      ])),
      sourceAblation: {
        status: ablation.status,
        excludedTrainingDocuments: ablation.excludedTrainingDocuments,
        withIndicTrainingDocuments: ablation.withIndicTrainingDocuments,
        withoutIndicTrainingDocuments: ablation.withoutIndicTrainingDocuments,
        withIndicTrainingSamples: ablation.withIndicTrainingSamples,
        withoutIndicTrainingSamples: ablation.withoutIndicTrainingSamples,
        heldOutSamples: ablation.heldOutSamples,
        globalCrossEntropyImprovement: ablation.globalCrossEntropyImprovement,
        globalBitsPerByteImprovement: ablation.globalBitsPerByteImprovement,
        macroLanguageCrossEntropyImprovement: ablation.macroLanguageCrossEntropyImprovement,
        targetLanguageMacroCrossEntropyImprovement: ablation.targetLanguageMacroCrossEntropyImprovement,
        targetLanguageDeltas: ablation.targetLanguageDeltas,
        targetLanguagesImproved: ablation.targetLanguagesImproved,
        targetLanguagesRegressed: ablation.targetLanguagesRegressed,
        variantsEvaluated: ablation.variantsEvaluated,
        variantsImproved: ablation.variantsImproved,
        variantsRegressed: ablation.variantsRegressed,
        testUsedForHyperparameterSelection: ablation.testUsedForHyperparameterSelection,
        selectedForProduction: ablation.selectedForProduction
      },
      productionEligible: report.productionEligible,
      rawTextPublished: report.rawTextPublished
    };
    process.stdout.write(JSON.stringify(receipt, null, 2) + "\n");
  }
} catch (error) {
  fail("DATA-30 IndicCorpV2 runner error: " + (error instanceof Error ? error.message : String(error)));
} finally {
  if (!retainedDirectory) {
    await rm(privateDirectory, { recursive: true, force: true });
  }
}
