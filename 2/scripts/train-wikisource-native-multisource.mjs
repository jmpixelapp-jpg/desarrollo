#!/usr/bin/env node
/**
 * DATA-30 resilient public-source intake + native Area 2 subword training.
 * This entrypoint never invokes the legacy Area 3-linked character trainer.
 */
import { chmod, mkdir, readFile, stat } from "node:fs/promises";
import { basename, dirname, join, resolve } from "node:path";
import { homedir } from "node:os";
import { fileURLToPath } from "node:url";
import { spawnSync } from "node:child_process";
import { runWikisourcePinnedPublicSeed, DEFAULT_MANIFEST } from "./run-wikisource-pinned-public-seed.mjs";
import { admitNativeWikisourceTrainingRecords } from "./wikisource-native-training-intake.mjs";
import { loadArea2SourceCorpusTargetCatalog } from "./source-corpus-target-catalog.mjs";
import { discoverFreshTatoebaPreparedFeed } from "./tatoeba-prepared-feed-discovery.mjs";
import { resolveWikisourcePrivateOutputRoot } from "./prepare-wikisource-training-corpus.mjs";
import { resolveData30NativeTrainingConfig } from "./data30-native-training-config.mjs";
import { DATA30_RETRYABLE_TRANSPORT_EXIT_CODE, isRetryableData30TransportFailure } from "./data30-transport-failure-policy.mjs";

const HERE = dirname(fileURLToPath(import.meta.url));
const ROOT = resolve(HERE, "../..");
const requireWikisource = process.argv.includes("--require-wikisource");
const enableMotV111 = process.argv.includes("--with-mot-v111") || process.env.DATA30_ENABLE_MOT_V111_TRAINING === "1";
const enableFullBudget = process.argv.includes("--full-budget");
if (enableMotV111 || enableFullBudget) {
  if (enableMotV111) process.env.DATA30_ENABLE_MOT_V111_TRAINING = "1";
  // MOT's dedicated run starts at the already measured larger BPE data budget.
  // Explicit operator settings always win; the resolved profile fingerprint
  // is computed only after these defaults have been applied.
  process.env.DATA30_NATIVE_EXPERIMENT_ID ??= enableMotV111 ? "mot-v111-native-v1" : "wikisource-native-full-v1";
  process.env.DATA30_NATIVE_MAX_SAMPLES ??= "48000";
  process.env.DATA30_NATIVE_EPOCHS ??= "3";
  process.env.DATA30_NATIVE_PER_DOCUMENT_LIMIT ??= "64";
  process.env.DATA30_NATIVE_PER_LOCALE_SAMPLE_LIMIT ??= "1600";
  process.env.DATA30_NATIVE_PER_LANGUAGE_SAMPLE_LIMIT ??= "1600";
  process.env.DATA30_NATIVE_TOKENIZER_MAX_VOCABULARY ??= "4096";
  process.env.DATA30_NATIVE_TOKENIZER_MAX_MERGE_OPERATIONS ??= "256";
  process.env.DATA30_NATIVE_TOKENIZER_DOCUMENTS_PER_LANGUAGE ??= "192";
}
const nativeTrainingConfig = resolveData30NativeTrainingConfig(process.env);
const privateRoot = resolveWikisourcePrivateOutputRoot(
  process.env.DATA30_WIKISOURCE_PRIVATE_ROOT || join(homedir(), ".data30-wikisource-native"), ROOT
);
const wikisourceOutputRoot = join(privateRoot, "prepared-corpus");
const tatoebaPrivateRoot = join(privateRoot, "external-training");
await mkdir(privateRoot, { recursive: true, mode: 0o700 });
await chmod(privateRoot, 0o700);
await mkdir(tatoebaPrivateRoot, { recursive: true, mode: 0o700 });
await chmod(tatoebaPrivateRoot, 0o700);

function boundedWarning(prefix, error) {
  const detail = String(error instanceof Error ? error.message : error ?? "unknown error")
    .replace(/[\r\n\t]+/gu, " ").slice(0, 500);
  return prefix + detail;
}

async function exists(path) {
  try { const info = await stat(path); return info.isFile() && info.size > 0; }
  catch { return false; }
}

let manifest = null;
let manifestPath = null;
let preparedPath = null;
let admission = null;
let wikisourceAcquisitionWarning = null;
try {
  manifestPath = resolve(process.env.DATA30_WIKISOURCE_MANIFEST || DEFAULT_MANIFEST);
  manifest = JSON.parse(await readFile(manifestPath, "utf8"));
  if (!manifest || typeof manifest.datasetVersion !== "string" ||
      !/^[a-z0-9][a-z0-9._-]{0,127}$/iu.test(manifest.datasetVersion)) {
    throw new Error("Wikisource manifest datasetVersion is missing or unsafe.");
  }
  preparedPath = join(wikisourceOutputRoot, "wikimedia-wikisource",
    manifest.datasetVersion, "prepared-training.jsonl");
  const reportPath = join(privateRoot, "wikisource-acquisition-" + manifest.datasetVersion + ".json");
  if (!await exists(preparedPath)) {
    try {
      const acquired = await runWikisourcePinnedPublicSeed({
        manifestPath, reportPath, outputRoot: wikisourceOutputRoot,
        progress: event => process.stderr.write("DATA-30 Wikisource: " + JSON.stringify(event) + "\n")
      });
      if (acquired.report.pagesPrepared <= 0 || !await exists(preparedPath)) {
        throw new Error("Wikisource acquisition did not produce a non-empty prepared corpus.");
      }
    } catch (error) {
      if (!isRetryableData30TransportFailure(error)) throw error;
      wikisourceAcquisitionWarning = boundedWarning(
        "Wikisource pinned acquisition unavailable after transient transport failure: ", error
      );
      process.stderr.write("DATA-30 source warning: " + wikisourceAcquisitionWarning + "\n");
    }
  }
  if (await exists(preparedPath)) {
    const catalog = await loadArea2SourceCorpusTargetCatalog();
    const targetTagsByLanguage = Object.fromEntries(
      [...catalog.packages].map(([language, item]) => [language, item.targetVariantTags])
    );
    admission = admitNativeWikisourceTrainingRecords(
      await readFile(preparedPath, "utf8"), manifest, { targetTagsByLanguage }
    );
    if (admission.documents.length <= 0) {
      throw new Error("Wikisource prepared corpus contains no unique authorized train-only documents.");
    }
  } else {
    preparedPath = null;
    process.stderr.write("DATA-30 source warning: no prepared Wikisource feed; continuing with other authorized sources.\n");
  }
} catch (error) {
  if (!isRetryableData30TransportFailure(error)) throw error;
  wikisourceAcquisitionWarning = boundedWarning(
    "Wikisource intake unavailable after transient transport failure: ", error
  );
  process.stderr.write("DATA-30 source warning: " + wikisourceAcquisitionWarning + "\n");
  manifest = null;
  manifestPath = null;
  preparedPath = null;
  admission = null;
}

if (requireWikisource && (!admission || admission.documents.length <= 0)) {
  throw new Error("DATA-30 strict native run requires at least one authorized Wikisource document admitted to train-only.");
}

let tatoebaFeed = null;
let tatoebaAcquisitionWarning = null;
if (process.env.DATA30_TATOEBA_PREPARED) {
  tatoebaFeed = Object.freeze({
    path: resolve(process.env.DATA30_TATOEBA_PREPARED),
    datasetVersion: basename(dirname(resolve(process.env.DATA30_TATOEBA_PREPARED)))
  });
  if (!await exists(tatoebaFeed.path)) {
    throw new Error("DATA-30 Tatoeba prepared feed was explicitly configured but is missing or empty.");
  }
} else {
  const retrievalDate = new Date().toISOString().slice(0, 10);
  tatoebaFeed = await discoverFreshTatoebaPreparedFeed({
    privateRoot: tatoebaPrivateRoot, retrievalDate
  });
  if (!tatoebaFeed) {
    try {
      process.stderr.write("DATA-30 Tatoeba: downloading today's official CC0 export (" +
        retrievalDate + ") into private staging.\n");
      const acquisition = spawnSync(process.execPath, [
        join(HERE, "prepare-external-training-corpus.mjs"),
        "--mode", "download-tatoeba-cc0",
        "--dataset-version", retrievalDate,
        "--skip-profile"
      ], {
        cwd: ROOT,
        env: {
          ...process.env,
          AREA2_EXTERNAL_TRAINING_PRIVATE_ROOT: tatoebaPrivateRoot
        },
        stdio: "inherit",
        timeout: 10 * 60 * 1000
      });
      if (acquisition.error) throw acquisition.error;
      if (acquisition.status !== 0) {
        const failure = new Error("Tatoeba download/preparation exited with status " +
          String(acquisition.status ?? "unknown") + ".");
        if (acquisition.status === DATA30_RETRYABLE_TRANSPORT_EXIT_CODE) failure.code = "ECONNRESET";
        throw failure;
      }
      tatoebaFeed = await discoverFreshTatoebaPreparedFeed({
        privateRoot: tatoebaPrivateRoot, retrievalDate
      });
      if (!tatoebaFeed) {
        throw new Error("the downloader completed but no fresh prepared CC0 feed was discovered.");
      }
      process.stderr.write("DATA-30 Tatoeba: today's CC0 feed is prepared for train-only use.\n");
    } catch (error) {
      if (!isRetryableData30TransportFailure(error)) throw error;
      tatoebaAcquisitionWarning = boundedWarning(
        "Tatoeba CC0 acquisition unavailable after transient transport failure: ", error
      );
      process.stderr.write("DATA-30 source warning: " + tatoebaAcquisitionWarning + "\n");
      // Continue with Wikisource or IndicCorpV2; the native trainer fails closed
      // if no authorized external source remains available.
    }
  }
}
const artifactKey = "native-multisource-" + (manifest?.datasetVersion ?? "no-wikisource") +
  (tatoebaFeed ? "-tatoeba-" + tatoebaFeed.datasetVersion : "-no-tatoeba") +
  (enableMotV111 ? "-mot-v111" : "") +
  (enableFullBudget && !enableMotV111 ? "-full-budget" : "") +
  "-profile-" + nativeTrainingConfig.profileFingerprint.slice(0, 12);
const artifactDirectory = resolve(process.env.DATA30_NATIVE_ARTIFACT_DIRECTORY ||
  join(privateRoot, "neural-artifacts", artifactKey));
await mkdir(artifactDirectory, { recursive: true, mode: 0o700 });
const env = {
  ...process.env,
  DATA30_WIKISOURCE_PREPARED: preparedPath ?? "",
  DATA30_WIKISOURCE_MANIFEST: manifestPath ?? "",
  ...(tatoebaFeed ? { DATA30_TATOEBA_PREPARED: tatoebaFeed.path } : {}),
  ...(tatoebaAcquisitionWarning ? { DATA30_TATOEBA_ACQUISITION_WARNING: tatoebaAcquisitionWarning } : {}),
  ...(wikisourceAcquisitionWarning ? { DATA30_WIKISOURCE_ACQUISITION_WARNING: wikisourceAcquisitionWarning } : {}),
  DATA30_INDICCORP_ARTIFACT_DIR: artifactDirectory
};
const result = spawnSync(process.execPath, [
  join(HERE, "train-data30-native-wikisource-subword.mjs")
], { cwd: ROOT, env, stdio: "inherit" });
if (result.error) throw result.error;
if (result.status !== 0) process.exitCode = result.status ?? 1;
else {
  const nativeReport = JSON.parse(await readFile(join(artifactDirectory, "report.json"), "utf8"));
  process.stdout.write(JSON.stringify({
  status: "experimental-native-area2-multisource-subword-trained",
  wikisourceDatasetVersion: manifest?.datasetVersion ?? null,
  wikisourcePreparedDocuments: admission?.metadata.preparedDocuments ?? 0,
  wikisourceAdmittedDocuments: admission?.metadata.admittedDocuments ?? 0,
  wikisourceByLanguage: admission?.metadata.byLanguage ?? {},
  wikisourceByVariant: admission?.metadata.byVariant ?? {},
  wikisourceTextQualityStatus: admission?.metadata.textQualityStatusByAdmittedDocument ?? {},
  wikisourceAutomatedTextScreening: admission?.metadata.automatedTextScreening ?? null,
  wikisourceAllowedTextQualityStatuses: admission?.metadata.allowedTextQualityStatuses ?? [],
  wikisourceExcludedByTextQualityStatus: admission?.metadata.excludedByTextQualityStatus ?? {},
  wikisourceSplit: admission ? "train-only" : null,
  sourceAcquisition: nativeReport.sourceAcquisition,
  trainingReceiptDirectory: artifactDirectory,
  tatoebaPreparedFeedIncluded: Boolean(tatoebaFeed),
  tatoebaDatasetVersion: tatoebaFeed?.datasetVersion ?? null,
  checkpointDirectoryStableAcrossReruns: true,
  preparationCountsAsTraining: false,
  comprehensionProven: false,
  productionEligible: false
}, null, 2) + "\n");
}
