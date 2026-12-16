#!/usr/bin/env node
/**
 * DATA-30 Wikisource acquisition + native Area 2 subword training.
 * This entrypoint never invokes the legacy Area 3-linked character trainer.
 */
import { mkdir, readFile, stat } from "node:fs/promises";
import { dirname, join, resolve } from "node:path";
import { homedir } from "node:os";
import { fileURLToPath } from "node:url";
import { spawnSync } from "node:child_process";
import { runWikisourcePinnedPublicSeed, DEFAULT_MANIFEST } from "./run-wikisource-pinned-public-seed.mjs";
import { admitNativeWikisourceTrainingRecords } from "./wikisource-native-training-intake.mjs";
import { loadArea2SourceCorpusTargetCatalog } from "./source-corpus-target-catalog.mjs";

const HERE = dirname(fileURLToPath(import.meta.url));
const ROOT = resolve(HERE, "../..");
const manifestPath = resolve(process.env.DATA30_WIKISOURCE_MANIFEST || DEFAULT_MANIFEST);
const manifest = JSON.parse(await readFile(manifestPath, "utf8"));
const privateRoot = resolve(process.env.DATA30_WIKISOURCE_PRIVATE_ROOT ||
  join(homedir(), ".data30-wikisource-native"));
const preparedPath = join(ROOT, "2/.private-training-corpus", "wikimedia-wikisource",
  manifest.datasetVersion, "prepared-training.jsonl");
const reportPath = join(privateRoot, "wikisource-acquisition-" + manifest.datasetVersion + ".json");
await mkdir(privateRoot, { recursive: true, mode: 0o700 });

async function exists(path) {
  try { const info = await stat(path); return info.isFile() && info.size > 0; }
  catch { return false; }
}

if (!await exists(preparedPath)) {
  const acquired = await runWikisourcePinnedPublicSeed({
    manifestPath, reportPath,
    progress: event => process.stderr.write("DATA-30 Wikisource: " + JSON.stringify(event) + "\n")
  });
  if (acquired.report.pagesPrepared <= 0 || !await exists(preparedPath)) {
    throw new Error("Wikisource acquisition did not produce a non-empty prepared corpus.");
  }
}

const catalog = await loadArea2SourceCorpusTargetCatalog();
const targetTagsByLanguage = Object.fromEntries(
  [...catalog.packages].map(([language, item]) => [language, item.targetVariantTags])
);
const admission = admitNativeWikisourceTrainingRecords(
  await readFile(preparedPath, "utf8"), manifest, { targetTagsByLanguage }
);
if (admission.documents.length <= 0) {
  throw new Error("Wikisource prepared corpus contains no unique authorized train-only documents.");
}

const artifactDirectory = join(privateRoot, "neural-artifacts",
  "wikisource-native-" + manifest.datasetVersion + "-" + process.pid);
await mkdir(artifactDirectory, { recursive: true, mode: 0o700 });
const env = {
  ...process.env,
  DATA30_WIKISOURCE_PREPARED: preparedPath,
  DATA30_WIKISOURCE_MANIFEST: manifestPath,
  DATA30_INDICCORP_ARTIFACT_DIR: artifactDirectory
};
const result = spawnSync(process.execPath, [
  join(HERE, "train-data30-native-wikisource-subword.mjs")
], { cwd: ROOT, env, stdio: "inherit" });
if (result.error) throw result.error;
if (result.status !== 0) process.exitCode = result.status ?? 1;
else process.stdout.write(JSON.stringify({
  status: "experimental-native-area2-wikisource-subword-trained",
  datasetVersion: manifest.datasetVersion,
  wikisourcePreparedDocuments: admission.metadata.preparedDocuments,
  wikisourceAdmittedDocuments: admission.metadata.admittedDocuments,
  wikisourceByLanguage: admission.metadata.byLanguage,
  wikisourceByVariant: admission.metadata.byVariant,
  wikisourceTextQualityStatus: admission.metadata.textQualityStatusByAdmittedDocument,
  wikisourceAllowedTextQualityStatuses: admission.metadata.allowedTextQualityStatuses,
  wikisourceExcludedByTextQualityStatus: admission.metadata.excludedByTextQualityStatus,
  wikisourceSplit: "train-only",
  trainingReceiptDirectory: artifactDirectory,
  preparationCountsAsTraining: false,
  comprehensionProven: false,
  productionEligible: false
}, null, 2) + "\n");
