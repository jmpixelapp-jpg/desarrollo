#!/usr/bin/env node
/**
 * DATA-30 Wikisource acquisition + native Area 2 subword training.
 * This entrypoint never invokes the legacy Area 3-linked character trainer.
 */
import { lstat, mkdir, readFile, readdir, realpath, stat } from "node:fs/promises";
import { basename, dirname, join, relative, resolve, sep, isAbsolute } from "node:path";
import { homedir } from "node:os";
import { fileURLToPath } from "node:url";
import { spawnSync } from "node:child_process";
import { runWikisourcePinnedPublicSeed, DEFAULT_MANIFEST } from "./run-wikisource-pinned-public-seed.mjs";
import { admitNativeWikisourceTrainingRecords } from "./wikisource-native-training-intake.mjs";
import { loadArea2SourceCorpusTargetCatalog } from "./source-corpus-target-catalog.mjs";
import { PRIVATE_ROOT } from "./prepare-external-training-corpus.mjs";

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

const isWithin = (root, candidate) => {
  const rel = relative(root, candidate);
  return rel === "" || (rel !== ".." && !rel.startsWith(".." + sep) && !isAbsolute(rel));
};

/**
 * Reuse only a Tatoeba feed retrieved on the current UTC date. Older private
 * exports are not silently treated as fresh snapshots.
 */
export async function discoverFreshTatoebaPreparedFeed({
  privateRoot = PRIVATE_ROOT,
  retrievalDate = new Date().toISOString().slice(0, 10)
} = {}) {
  if (typeof retrievalDate !== "string" || !/^\\d{4}-\\d{2}-\\d{2}$/u.test(retrievalDate) ||
      new Date(retrievalDate + "T00:00:00.000Z").toISOString().slice(0, 10) !== retrievalDate) {
    throw new Error("DATA-30 Tatoeba discovery requires a real UTC retrieval date.");
  }
  const rootPath = resolve(privateRoot, "tatoeba-cc0");
  let rootInfo;
  try { rootInfo = await lstat(rootPath); }
  catch (error) { if (error?.code === "ENOENT") return null; throw error; }
  if (!rootInfo.isDirectory() || rootInfo.isSymbolicLink()) {
    throw new Error("DATA-30 Tatoeba private root must be a real directory.");
  }
  const root = await realpath(rootPath);
  const versionDirectory = resolve(root, retrievalDate);
  let versionInfo;
  try { versionInfo = await lstat(versionDirectory); }
  catch (error) { if (error?.code === "ENOENT") return null; throw error; }
  if (!versionInfo.isDirectory() || versionInfo.isSymbolicLink()) {
    throw new Error("DATA-30 Tatoeba version directory must be a real directory.");
  }
  const preparedPath = resolve(versionDirectory, "prepared-training.jsonl");
  let fileInfo;
  try { fileInfo = await lstat(preparedPath); }
  catch (error) { if (error?.code === "ENOENT") return null; throw error; }
  if (!fileInfo.isFile() || fileInfo.isSymbolicLink() || fileInfo.size <= 0) {
    throw new Error("DATA-30 Tatoeba prepared feed must be a non-empty regular file.");
  }
  const actual = await realpath(preparedPath);
  if (!isWithin(root, actual)) throw new Error("DATA-30 Tatoeba prepared feed escaped its private root.");
  return Object.freeze({ path: actual, datasetVersion: retrievalDate });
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

const tatoebaFeed = process.env.DATA30_TATOEBA_PREPARED
  ? Object.freeze({
    path: resolve(process.env.DATA30_TATOEBA_PREPARED),
    datasetVersion: basename(dirname(resolve(process.env.DATA30_TATOEBA_PREPARED)))
  })
  : await discoverFreshTatoebaPreparedFeed();
if (tatoebaFeed && !await exists(tatoebaFeed.path)) {
  throw new Error("DATA-30 Tatoeba prepared feed was explicitly configured but is missing or empty.");
}
const artifactKey = "wikisource-native-" + manifest.datasetVersion +
  (tatoebaFeed ? "-tatoeba-" + tatoebaFeed.datasetVersion : "-no-tatoeba");
const artifactDirectory = resolve(process.env.DATA30_NATIVE_ARTIFACT_DIRECTORY ||
  join(privateRoot, "neural-artifacts", artifactKey));
await mkdir(artifactDirectory, { recursive: true, mode: 0o700 });
const env = {
  ...process.env,
  DATA30_WIKISOURCE_PREPARED: preparedPath,
  DATA30_WIKISOURCE_MANIFEST: manifestPath,
  ...(tatoebaFeed ? { DATA30_TATOEBA_PREPARED: tatoebaFeed.path } : {}),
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
  tatoebaPreparedFeedIncluded: Boolean(tatoebaFeed),
  tatoebaDatasetVersion: tatoebaFeed?.datasetVersion ?? null,
  checkpointDirectoryStableAcrossReruns: true,
  preparationCountsAsTraining: false,
  comprehensionProven: false,
  productionEligible: false
}, null, 2) + "\n");
