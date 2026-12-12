#!/usr/bin/env node
/**
 * Run the DATA-30 autoregressive + BPE training pipeline with only the pinned
 * IndicCorpV2 CC0 subset added as external text. Tatoeba, Wikisource packages
 * and optional MOT are deliberately excluded from this isolated run.
 *
 * Model checkpoints and detailed reports are written to a mode-0700 temporary
 * directory outside the repository and deleted after an aggregate receipt is
 * emitted. No raw external text or per-document identifiers are published.
 */
import { chmod, mkdtemp, rm } from "node:fs/promises";
import { spawnSync } from "node:child_process";
import { tmpdir } from "node:os";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const area2Root = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const repositoryRoot = resolve(area2Root, "..");
const trainerPath = join(area2Root, "scripts", "train-neural-character-language-model.mjs");
const privateDirectory = await mkdtemp(join(tmpdir(), "data30-indiccorp-v2-"));
await chmod(privateDirectory, 0o700);

function fail(message, code = 1) {
  process.stderr.write(message.endsWith("\n") ? message : message + "\n");
  process.exitCode = code;
}

try {
  const environment = {
    ...process.env,
    DATA30_ENABLE_INDICCORP_V2_TRAINING: "1",
    DATA30_INCLUDE_MOT_TRAINING: "false",
    COMPRENSION30_PRIVATE_ARTIFACT_DIR: privateDirectory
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
      if (model?.sourceFamilyBalancing !== true ||
          model.samplingStrategy !== expectedStrategy ||
          !(model.trainingSamplesBySourceFamily?.["licensed-external"] > 0) ||
          !(model.trainingSamplesBySource?.[sourceId] > 0)) return false;
      return requiredLanguages.every(language =>
        (model.trainingSamplesByLocaleAndSource?.[language + "/" + language + "|" + sourceId] ?? 0) > 0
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
    const weightedCandidate = [
      ...(report.candidateModels ?? []),
      ...(report.externalFeedCandidateModels ?? [])
    ].find(item => item.candidateId === "family-weighted-external-feed-v1.2");
    const weightedHeldOut = (report.heldOutCandidateResults ?? []).find(
      item => item.candidateId === "family-weighted-external-feed-v1.2"
    );
    const pairedCandidate = [
      ...(report.candidateModels ?? []),
      ...(report.externalFeedCandidateModels ?? [])
    ].find(item => item.candidateId === "family-paired-weighted-external-feed-v1.3");
    const pairedHeldOut = (report.heldOutCandidateResults ?? []).find(
      item => item.candidateId === "family-paired-weighted-external-feed-v1.3"
    );
    const pairedReference = [
      ...(report.candidateModels ?? []),
      ...(report.externalFeedCandidateModels ?? [])
    ].find(item => item.candidateId === "expanded-external-feed-v0.5");
    const sameLanguageBudget = (left, right) =>
      JSON.stringify(Object.fromEntries(Object.entries(left ?? {}).sort(([a], [b]) => a.localeCompare(b)))) ===
      JSON.stringify(Object.fromEntries(Object.entries(right ?? {}).sort(([a], [b]) => a.localeCompare(b))));
    const pairedQuotas = pairedCandidate?.sourceFamilySampleQuotasByLanguage ?? {};
    const pairedQuotaReceiptIsVerified = Boolean(pairedCandidate && pairedReference &&
      pairedCandidate.pairedTrainingDistributionVerified === true &&
      pairedCandidate.pairedWithCandidateId === "expanded-external-feed-v0.5" &&
      pairedCandidate.config?.samplingStrategy ===
        "round-robin-by-base-language-paired-budget-weighted-source-family-v8" &&
      pairedCandidate.config?.licensedExternalSampleShare === 0.2 &&
      pairedCandidate.trainingSamples === pairedReference.trainingSamples &&
      sameLanguageBudget(pairedCandidate.trainingSamplesByLanguage, pairedReference.trainingSamplesByLanguage) &&
      sameLanguageBudget(pairedCandidate.trainingSamplesByLocale, pairedReference.trainingSamplesByLocale) &&
      sameLanguageBudget(pairedCandidate.config?.perLanguageSampleQuotasByLanguage, pairedReference.trainingSamplesByLanguage) &&
      sameLanguageBudget(pairedCandidate.config?.perLocaleSampleQuotasByLocale, pairedReference.trainingSamplesByLocale)
    ) && (() => {
      const languages = Object.keys(pairedReference.trainingSamplesByLanguage ?? {}).sort();
      if (languages.length !== 30 ||
          !requiredLanguages.every(language => languages.includes(language))) return false;
      for (const language of languages) {
        const expectedCount = pairedReference.trainingSamplesByLanguage[language];
        const quota = pairedQuotas[language];
        if (!quota) return false;
        let observedProject = 0;
        let observedExternal = 0;
        for (const [key, count] of Object.entries(pairedCandidate.trainingSamplesByLocaleAndSource ?? {})) {
          const separator = key.indexOf("|");
          if (separator < 0) continue;
          const locale = key.slice(0, separator);
          const sampleLanguage = locale.slice(0, locale.indexOf("/"));
          if (sampleLanguage !== language) continue;
          const sampledSource = key.slice(separator + 1);
          if (sampledSource === sourceId) observedExternal += count;
          else if (sampledSource.startsWith("AREA2-")) observedProject += count;
        }
        const total = observedProject + observedExternal;
        if (observedProject !== quota["project-original"] ||
            observedExternal !== quota["licensed-external"] ||
            total !== expectedCount ||
            pairedCandidate.trainingSamplesByLanguage[language] !== expectedCount ||
            observedExternal / Math.max(1, total) > 0.2 + 1 / Math.max(1, total)) return false;
        if (requiredLanguages.includes(language) && observedExternal <= 0) return false;
      }
      return pairedCandidate.trainingSamples ===
        Object.values(pairedReference.trainingSamplesByLanguage).reduce((sum, count) => sum + count, 0);
    })();
    const targetedCandidate = [
      ...(report.candidateModels ?? []),
      ...(report.externalFeedCandidateModels ?? [])
    ].find(item => item.candidateId === "family-targeted-weighted-external-feed-v1.4");
    const targetedHeldOut = (report.heldOutCandidateResults ?? []).find(
      item => item.candidateId === "family-targeted-weighted-external-feed-v1.4"
    );
    const targetedQuotas = targetedCandidate?.sourceFamilySampleQuotasByLanguage ?? {};
    const targetedReferenceShareMap = Object.fromEntries(
      Object.keys(pairedReference?.trainingSamplesByLanguage ?? {}).sort().map(language => [
        language, language === "bn" || language === "ta" ? 0.2 : 0
      ])
    );
    const targetedQuotaReceiptIsVerified = Boolean(targetedCandidate && pairedReference &&
      targetedCandidate.pairedTrainingDistributionVerified === true &&
      targetedCandidate.pairedWithCandidateId === "expanded-external-feed-v0.5" &&
      targetedCandidate.config?.samplingStrategy ===
        "round-robin-by-base-language-paired-budget-weighted-source-family-v8" &&
      targetedCandidate.config?.licensedExternalSampleShare === 0.2 &&
      sameLanguageBudget(targetedCandidate.config?.licensedExternalSampleShareByLanguage, targetedReferenceShareMap) &&
      targetedCandidate.trainingSamples === pairedReference.trainingSamples &&
      sameLanguageBudget(targetedCandidate.trainingSamplesByLanguage, pairedReference.trainingSamplesByLanguage) &&
      sameLanguageBudget(targetedCandidate.trainingSamplesByLocale, pairedReference.trainingSamplesByLocale) &&
      sameLanguageBudget(targetedCandidate.config?.perLanguageSampleQuotasByLanguage, pairedReference.trainingSamplesByLanguage) &&
      sameLanguageBudget(targetedCandidate.config?.perLocaleSampleQuotasByLocale, pairedReference.trainingSamplesByLocale)
    ) && (() => {
      const languages = Object.keys(pairedReference.trainingSamplesByLanguage ?? {}).sort();
      if (languages.length !== 30 || !["bn", "hi", "ta", "ur"].every(language => languages.includes(language))) {
        return false;
      }
      for (const language of languages) {
        const expectedCount = pairedReference.trainingSamplesByLanguage[language];
        const expectedShare = targetedReferenceShareMap[language];
        const quota = targetedQuotas[language];
        if (!quota) return false;
        let observedProject = 0;
        let observedExternal = 0;
        let observedIndic = 0;
        for (const [key, count] of Object.entries(targetedCandidate.trainingSamplesByLocaleAndSource ?? {})) {
          const separator = key.indexOf("|");
          if (separator < 0) continue;
          const locale = key.slice(0, separator);
          const sampleLanguage = locale.slice(0, locale.indexOf("/"));
          if (sampleLanguage !== language) continue;
          const sampledSource = key.slice(separator + 1);
          if (sampledSource === sourceId) observedIndic += count;
          if (sampledSource === sourceId || sampledSource.startsWith("AREA2-")) {
            if (sampledSource === sourceId) observedExternal += count;
            else observedProject += count;
          }
        }
        const total = observedProject + observedExternal;
        if (observedProject !== quota["project-original"] ||
            observedExternal !== quota["licensed-external"] ||
            total !== expectedCount ||
            targetedCandidate.trainingSamplesByLanguage[language] !== expectedCount ||
            observedExternal / Math.max(1, total) > expectedShare + (expectedShare > 0 ? 1 / Math.max(1, total) : 0)) {
          return false;
        }
        if ((language === "bn" || language === "ta") ? observedIndic <= 0 : observedIndic !== 0) {
          return false;
        }
      }
      return targetedCandidate.trainingSamples ===
        Object.values(pairedReference.trainingSamplesByLanguage).reduce((sum, count) => sum + count, 0) &&
        (targetedCandidate.trainingSamplesBySource?.[sourceId] ?? 0) > 0;
    })();
    const weightedQuotas = weightedCandidate?.sourceFamilySampleQuotasByLanguage ?? {};
    const weightedQuotaReceiptIsVerified = requiredLanguages.every(language => {
      const quota = weightedQuotas[language];
      if (!quota || !(quota["project-original"] > 0) || !(quota["licensed-external"] > 0)) return false;
      let observedProject = 0;
      let observedExternal = 0;
      for (const [key, count] of Object.entries(weightedCandidate.trainingSamplesByLocaleAndSource ?? {})) {
        const separator = key.indexOf("|");
        if (separator < 0) continue;
        const locale = key.slice(0, separator);
        const sampleLanguage = locale.slice(0, locale.indexOf("/"));
        if (sampleLanguage !== language) continue;
        const sampledSource = key.slice(separator + 1);
        if (sampledSource === sourceId) observedExternal += count;
        else if (sampledSource.startsWith("AREA2-")) observedProject += count;
      }
      const total = observedProject + observedExternal;
      const share = observedExternal / Math.max(1, total);
      return observedProject === quota["project-original"] &&
        observedExternal === quota["licensed-external"] &&
        share <= 0.2 + 1 / Math.max(1, total);
    });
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
        !weightedCandidate ||
        weightedCandidate.config?.samplingStrategy !==
          "round-robin-by-base-language-weighted-source-family-across-variants-v7" ||
        weightedCandidate.config?.licensedExternalSampleShare !== 0.2 ||
        !(weightedCandidate.trainingSamplesBySource?.[sourceId] > 0) ||
        weightedCandidate.sourceFamilyCoverage?.verified !== true ||
        !weightedQuotaReceiptIsVerified ||
        !weightedHeldOut || weightedHeldOut.overall?.samples !== 5000 ||
        !Number.isFinite(weightedHeldOut.overall?.crossEntropy) ||
        !Number.isFinite(weightedHeldOut.overall?.bitsPerByte) ||
        !pairedCandidate ||
        !pairedHeldOut || pairedHeldOut.overall?.samples !== 5000 ||
        !Number.isFinite(pairedHeldOut.overall?.crossEntropy) ||
        !Number.isFinite(pairedHeldOut.overall?.bitsPerByte) ||
        pairedCandidate.sourceFamilyCoverage?.verified !== true ||
        !pairedCandidate.trainingSamplesBySource?.[sourceId] ||
        !pairedCandidate.pairedRobustCalibration ||
        pairedCandidate.pairedRobustCalibration.variantsCompared !== 97 ||
        !pairedQuotaReceiptIsVerified ||
        !targetedCandidate ||
        !targetedHeldOut || targetedHeldOut.overall?.samples !== 5000 ||
        !Number.isFinite(targetedHeldOut.overall?.crossEntropy) ||
        !Number.isFinite(targetedHeldOut.overall?.bitsPerByte) ||
        targetedCandidate.sourceFamilyCoverage?.verified !== true ||
        !(targetedCandidate.trainingSamplesBySource?.[sourceId] > 0) ||
        !targetedCandidate.pairedRobustCalibration ||
        targetedCandidate.pairedRobustCalibration.variantsCompared !== 97 ||
        !targetedQuotaReceiptIsVerified ||
        !bpeFamilyReceiptIsVerified ||
        !ablation ||
        ablation.testUsedForHyperparameterSelection !== false ||
        ablation.variantsEvaluated !== 97) {
      throw new Error("IndicCorpV2 receipt failed document, optimizer-consumption, source-family or ablation checks.");
    }

    const receipt = {
      status: "indiccorp-v2-trained-consumed-and-ablated",
      sourceId,
      datasetVersion: report.indicDatasetVersion,
      sourceTreeSha: report.indicSourceTreeSha,
      integrityVerification: report.indicIntegrityVerification,
      license: report.indicLicense,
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
          samplesBySource: report.subwordNeuralModel.trainingSamplesBySource
        },
        transformer: {
          strategy: report.subwordTransformer.samplingStrategy,
          samplesBySourceFamily: report.subwordTransformer.trainingSamplesBySourceFamily,
          samplesBySource: report.subwordTransformer.trainingSamplesBySource
        }
      },
      selectedSamplingStrategy: report.samplingStrategy,
      candidateComparisons: [
        ...(report.candidateModels ?? []),
        ...(report.externalFeedCandidateModels ?? [])
      ].map(item => ({
        candidateId: item.candidateId,
        trainingSamples: item.trainingSamples,
        trainingSamplesBySource: item.trainingSamplesBySource,
        trainingSamplesBySourceFamily: item.trainingSamplesBySourceFamily,
        sourceFamilyCoverage: item.sourceFamilyCoverage,
        sourceFamilySampleQuotasByLanguage: item.sourceFamilySampleQuotasByLanguage ?? {},
        trainingSamplesByLanguage: item.trainingSamplesByLanguage,
        trainingSamplesByLocale: item.trainingSamplesByLocale,
        pairedTrainingDistributionVerified: item.pairedTrainingDistributionVerified ?? null,
        pairedWithCandidateId: item.pairedWithCandidateId ?? null,
        pairedRobustCalibration: item.pairedRobustCalibration ?? null,
        calibrationScore: item.calibrationScore,
        robustCalibration: item.robustCalibration
      })),
      heldOutCandidateComparisons: (report.heldOutCandidateResults ?? []).map(item => ({
        candidateId: item.candidateId,
        overall: item.overall,
        macroByLanguage: item.macroByLanguage,
        macroByVariant: item.macroByVariant
      })),
      weightedSourceFamilyExperiment: {
        candidateId: weightedCandidate.candidateId,
        configuredExternalShare: weightedCandidate.config.licensedExternalSampleShare,
        samplingStrategy: weightedCandidate.config.samplingStrategy,
        trainingSamples: weightedCandidate.trainingSamples,
        samplesBySource: weightedCandidate.trainingSamplesBySource,
        samplesBySourceFamily: weightedCandidate.trainingSamplesBySourceFamily,
        quotasByTargetLanguage: Object.fromEntries(requiredLanguages.map(language => [
          language, weightedQuotas[language]
        ])),
        quotasVerifiedAgainstOptimizerReceipts: weightedQuotaReceiptIsVerified,
        calibrationScore: weightedCandidate.calibrationScore,
        robustCalibration: weightedCandidate.robustCalibration,
        heldOut: {
          overall: weightedHeldOut.overall,
          macroByLanguage: weightedHeldOut.macroByLanguage,
          macroByVariant: weightedHeldOut.macroByVariant
        }
      },
      pairedSourceFamilyExperiment: {
        candidateId: pairedCandidate.candidateId,
        pairedReferenceCandidateId: "expanded-external-feed-v0.5",
        pairedTrainingDistributionVerified: pairedCandidate.pairedTrainingDistributionVerified,
        languageBudgetsMatchReference: sameLanguageBudget(
          pairedCandidate.trainingSamplesByLanguage, pairedReference.trainingSamplesByLanguage
        ),
        trainingSamples: pairedCandidate.trainingSamples,
        referenceTrainingSamples: pairedReference.trainingSamples,
        trainingSamplesByLanguage: pairedCandidate.trainingSamplesByLanguage,
        trainingSamplesByLocale: pairedCandidate.trainingSamplesByLocale,
        trainingSamplesBySource: pairedCandidate.trainingSamplesBySource,
        trainingSamplesBySourceFamily: pairedCandidate.trainingSamplesBySourceFamily,
        quotasByLanguage: pairedQuotas,
        quotasVerifiedAgainstOptimizerReceipts: pairedQuotaReceiptIsVerified,
        calibrationScore: pairedCandidate.calibrationScore,
        robustCalibrationVsBaseBaseline: pairedCandidate.robustCalibration,
        pairedRobustCalibration: pairedCandidate.pairedRobustCalibration,
        heldOut: {
          overall: pairedHeldOut.overall,
          macroByLanguage: pairedHeldOut.macroByLanguage,
          macroByVariant: pairedHeldOut.macroByVariant
        }
      },
      targetedSourceFamilyExperiment: {
        candidateId: targetedCandidate.candidateId,
        pairedReferenceCandidateId: "expanded-external-feed-v0.5",
        pairedTrainingDistributionVerified: targetedCandidate.pairedTrainingDistributionVerified,
        languageBudgetsMatchReference: sameLanguageBudget(
          targetedCandidate.trainingSamplesByLanguage, pairedReference.trainingSamplesByLanguage
        ),
        exactVariantBudgetsMatchReference: sameLanguageBudget(
          targetedCandidate.trainingSamplesByLocale, pairedReference.trainingSamplesByLocale
        ),
        trainingSamples: targetedCandidate.trainingSamples,
        trainingSamplesByLanguage: targetedCandidate.trainingSamplesByLanguage,
        trainingSamplesByLocale: targetedCandidate.trainingSamplesByLocale,
        trainingSamplesBySource: targetedCandidate.trainingSamplesBySource,
        trainingSamplesBySourceFamily: targetedCandidate.trainingSamplesBySourceFamily,
        configuredExternalShareByLanguage: targetedReferenceShareMap,
        actualSourceFamilyQuotasByLanguage: targetedQuotas,
        quotasVerifiedAgainstOptimizerReceipts: targetedQuotaReceiptIsVerified,
        calibrationScore: targetedCandidate.calibrationScore,
        robustCalibrationVsBaseBaseline: targetedCandidate.robustCalibration,
        pairedRobustCalibration: targetedCandidate.pairedRobustCalibration,
        heldOut: {
          overall: targetedHeldOut.overall,
          macroByLanguage: targetedHeldOut.macroByLanguage,
          macroByVariant: targetedHeldOut.macroByVariant
        }
      },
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
  await rm(privateDirectory, { recursive: true, force: true });
}
