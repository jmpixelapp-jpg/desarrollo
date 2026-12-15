#!/usr/bin/env node
/**
 * DATA-30 native multi-source run: acquire Tatoeba CC0 and pinned Wikisource
 * independently, then train Area 2's own neural models with whichever
 * authorized sources passed. No Area 3 text-package bridge is involved.
 */
import { mkdir, readFile, stat } from "node:fs/promises";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { spawnSync } from "node:child_process";
import { runWikisourcePinnedPublicSeed, DEFAULT_MANIFEST } from "./run-wikisource-pinned-public-seed.mjs";
import { admitNativeWikisourceTrainingRecords } from "./wikisource-native-training-intake.mjs";
import { loadArea2SourceCorpusTargetCatalog } from "./source-corpus-target-catalog.mjs";

const HERE = dirname(fileURLToPath(import.meta.url));
const ROOT = resolve(HERE, "../..");
const PRIVATE_ROOT = resolve(HERE, "../.private-training-corpus");
const datasetVersion = process.env.DATASET_VERSION || new Date().toISOString().slice(0, 10);
if (!/^\d{4}-\d{2}-\d{2}$/u.test(datasetVersion)) {
  throw new Error("DATA-30 requires DATASET_VERSION in YYYY-MM-DD format.");
}
await mkdir(PRIVATE_ROOT, { recursive: true, mode: 0o700 });

function runNode(scriptPath, args, env) {
  const result = spawnSync(process.execPath, [scriptPath, ...args], {
    cwd: ROOT, env, stdio: "inherit"
  });
  if (result.error) throw result.error;
  return result.status ?? 1;
}
async function exists(path) {
  try { const info = await stat(path); return info.isFile() && info.size > 0; }
  catch { return false; }
}

const prepared = {};
const commonEnv = {
  ...process.env,
  AREA2_EXTERNAL_TRAINING_PRIVATE_ROOT: PRIVATE_ROOT
};

// Source 1: official Tatoeba CC0 export. A failure here must not prevent
// independently reviewed Wikisource texts from reaching the optimizer.
const tatoebaDirectory = join(PRIVATE_ROOT, "tatoeba-cc0", datasetVersion);
const tatoebaPrepared = join(tatoebaDirectory, "prepared-training.jsonl");
const tatoebaReport = join(tatoebaDirectory, "preparation-report.json");
let tatoebaStatus = 0;
if (await exists(tatoebaPrepared) && await exists(tatoebaReport)) {
  prepared.tatoeba = { preparedPath: tatoebaPrepared, reportPath: tatoebaReport };
} else {
  tatoebaStatus = runNode(join(HERE, "prepare-external-training-corpus.mjs"), [
    "--mode", "download-tatoeba-cc0", "--dataset-version", datasetVersion, "--skip-profile"
  ], commonEnv);
  if (tatoebaStatus === 0 && await exists(tatoebaPrepared) && await exists(tatoebaReport)) {
    prepared.tatoeba = { preparedPath: tatoebaPrepared, reportPath: tatoebaReport };
  } else {
    process.stderr.write("DATA-30 source warning: Tatoeba CC0 unavailable in this run; continue with independent sources.\n");
  }
}

// Source 2: exact pinned Wikisource pages, reviewed per work and transcription.
const manifestPath = resolve(process.env.DATA30_WIKISOURCE_MANIFEST || DEFAULT_MANIFEST);
const wikisourceReport = join(PRIVATE_ROOT, "wikisource-report-" + datasetVersion + ".json");
try {
  const manifest = JSON.parse(await readFile(manifestPath, "utf8"));
  const wikisourcePrepared = join(PRIVATE_ROOT, "wikimedia-wikisource", manifest.datasetVersion, "prepared-training.jsonl");
  if (!await exists(wikisourcePrepared)) {
    const result = await runWikisourcePinnedPublicSeed({
      manifestPath, reportPath: wikisourceReport,
      progress: event => process.stderr.write("DATA-30 Wikisource: " + JSON.stringify(event) + "\n")
    });
    if (result.report.pagesPrepared <= 0 || !await exists(wikisourcePrepared)) {
      throw new Error("Wikisource did not produce a non-empty prepared corpus.");
    }
  }
  const catalog = await loadArea2SourceCorpusTargetCatalog();
  const targetTagsByLanguage = Object.fromEntries(
    [...catalog.packages].map(([language, item]) => [language, item.targetVariantTags])
  );
  const preparedText = await readFile(wikisourcePrepared, "utf8");
  const admission = admitNativeWikisourceTrainingRecords(preparedText, manifest, { targetTagsByLanguage });
  if (admission.documents.length <= 0) {
    throw new Error("Wikisource prepared corpus contains no unique train-only documents.");
  }
  prepared.wikisource = wikisourcePrepared;
} catch (error) {
  process.stderr.write("DATA-30 source warning: Wikisource unavailable or failed native admission; continue with independent sources. " +
    String(error?.message ?? error) + "\n");
}

if (!prepared.tatoeba && !prepared.wikisource) {
  throw new Error("No authorized external source produced a prepared train-only corpus; optimizer was not started.");
}

const artifactDirectory = join(PRIVATE_ROOT, "neural-artifacts",
  "native-multisource-" + datasetVersion + "-" + process.pid);
await mkdir(dirname(artifactDirectory), { recursive: true, mode: 0o700 });
const trainerEnv = {
  ...commonEnv,
  DATA30_INCLUDE_MOT_TRAINING: process.env.DATA30_INCLUDE_MOT_TRAINING || "0",
  COMPRENSION30_PRIVATE_ARTIFACT_DIR: artifactDirectory
};
delete trainerEnv.COMPRENSION30_TATOEBA_PREPARED;
delete trainerEnv.COMPRENSION30_TATOEBA_REPORT;
delete trainerEnv.DATA30_WIKISOURCE_PREPARED;
if (prepared.tatoeba) {
  trainerEnv.COMPRENSION30_TATOEBA_PREPARED = prepared.tatoeba.preparedPath;
  trainerEnv.COMPRENSION30_TATOEBA_REPORT = prepared.tatoeba.reportPath;
}
if (prepared.wikisource) trainerEnv.DATA30_WIKISOURCE_PREPARED = prepared.wikisource;
delete trainerEnv.COMPRENSION30_EXTERNAL_PACKAGE;

const status = runNode(join(HERE, "train-neural-character-language-model.mjs"), [], trainerEnv);
if (status !== 0) process.exitCode = status;
else process.stdout.write(JSON.stringify({
  status: "native-area2-training-completed",
  datasetVersion,
  preparedSources: Object.keys(prepared),
  sourcePreparationCountsAsTraining: false,
  trainingReceipt: join(artifactDirectory, "comprension30-neural-char-lm-report.json")
}, null, 2) + "\n");
