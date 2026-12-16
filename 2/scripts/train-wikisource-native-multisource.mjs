#!/usr/bin/env node
/**
 * DATA-30 resilient public-source intake + native Area 2 subword training.
 * This entrypoint never invokes the legacy Area 3-linked character trainer.
 */
import { mkdir, readFile, stat } from "node:fs/promises";
import { basename, dirname, join, resolve } from "node:path";
import { homedir } from "node:os";
import { fileURLToPath } from "node:url";
import { spawnSync } from "node:child_process";
import { runWikisourcePinnedPublicSeed, DEFAULT_MANIFEST } from "./run-wikisource-pinned-public-seed.mjs";
import { admitNativeWikisourceTrainingRecords } from "./wikisource-native-training-intake.mjs";
import { loadArea2SourceCorpusTargetCatalog } from "./source-corpus-target-catalog.mjs";
import { discoverFreshTatoebaPreparedFeed } from "./tatoeba-prepared-feed-discovery.mjs";
import { resolveWikisourcePrivateOutputRoot } from "./prepare-wikisource-training-corpus.mjs";

const OPTIONAL_WIKISOURCE_TRANSPORT_CODES = new Set([
  "ECONNRESET", "ETIMEDOUT", "EAI_AGAIN", "ENOTFOUND", "ABORT_ERR",
  "UND_ERR_CONNECT_TIMEOUT", "UND_ERR_SOCKET", "UND_ERR_HEADERS_TIMEOUT", "UND_ERR_ABORTED"
]);

/**
 * Only a failed source request may be skipped in a multi-source run.
 * Manifest, pin, license, UTF-8, hash, quality and admission failures remain fatal.
 */
export function isOptionalWikisourceAvailabilityFailure(error) {
  const status = Number(error?.status);
  if (Number.isSafeInteger(status) && status >= 400 && status <= 599) return true;
  const cause = error?.cause;
  const code = cause?.code ?? error?.code;
  return OPTIONAL_WIKISOURCE_TRANSPORT_CODES.has(code) ||
    error?.name === "TimeoutError" || error?.name === "AbortError" ||
    cause?.name === "TimeoutError" || cause?.name === "AbortError";
}

const HERE = dirname(fileURLToPath(import.meta.url));
const ROOT = resolve(HERE, "../..");
const privateRoot = resolveWikisourcePrivateOutputRoot(
  process.env.DATA30_WIKISOURCE_PRIVATE_ROOT || join(homedir(), ".data30-wikisource-native"), ROOT
);
const wikisourceOutputRoot = join(privateRoot, "prepared-corpus");
await mkdir(privateRoot, { recursive: true, mode: 0o700 });

async function exists(path) {
  try { const info = await stat(path); return info.isFile() && info.size > 0; }
  catch { return false; }
}

let manifest = null;
let manifestPath = null;
let preparedPath = null;
let admission = null;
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
      if (!isOptionalWikisourceAvailabilityFailure(error)) throw error;
      process.stderr.write("DATA-30 source warning: Wikisource transport/HTTP availability failure; continuing with other authorized sources: " +
        (error instanceof Error ? error.message : String(error)) + "\n");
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
    process.stderr.write("DATA-30 source warning: no prepared Wikisource feed; continuing with other authorized sources.\n");
  }
} catch (error) {
  process.stderr.write("DATA-30 source warning: Wikisource manifest/intake unavailable; continuing with other authorized sources: " +
    (error instanceof Error ? error.message : String(error)) + "\n");
  manifest = null;
  manifestPath = null;
  preparedPath = null;
  admission = null;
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
const artifactKey = "native-multisource-" + (manifest?.datasetVersion ?? "no-wikisource") +
  (tatoebaFeed ? "-tatoeba-" + tatoebaFeed.datasetVersion : "-no-tatoeba");
const artifactDirectory = resolve(process.env.DATA30_NATIVE_ARTIFACT_DIRECTORY ||
  join(privateRoot, "neural-artifacts", artifactKey));
await mkdir(artifactDirectory, { recursive: true, mode: 0o700 });
const env = {
  ...process.env,
  DATA30_WIKISOURCE_PREPARED: preparedPath ?? "",
  DATA30_WIKISOURCE_MANIFEST: manifestPath ?? "",
  ...(tatoebaFeed ? { DATA30_TATOEBA_PREPARED: tatoebaFeed.path } : {}),
  DATA30_INDICCORP_ARTIFACT_DIR: artifactDirectory
};
const result = spawnSync(process.execPath, [
  join(HERE, "train-data30-native-wikisource-subword.mjs")
], { cwd: ROOT, env, stdio: "inherit" });
if (result.error) throw result.error;
if (result.status !== 0) process.exitCode = result.status ?? 1;
else process.stdout.write(JSON.stringify({
  status: "experimental-native-area2-multisource-subword-trained",
  wikisourceDatasetVersion: manifest?.datasetVersion ?? null,
  wikisourcePreparedDocuments: admission?.metadata.preparedDocuments ?? 0,
  wikisourceAdmittedDocuments: admission?.metadata.admittedDocuments ?? 0,
  wikisourceByLanguage: admission?.metadata.byLanguage ?? {},
  wikisourceByVariant: admission?.metadata.byVariant ?? {},
  wikisourceTextQualityStatus: admission?.metadata.textQualityStatusByAdmittedDocument ?? {},
  wikisourceAllowedTextQualityStatuses: admission?.metadata.allowedTextQualityStatuses ?? [],
  wikisourceExcludedByTextQualityStatus: admission?.metadata.excludedByTextQualityStatus ?? {},
  wikisourceSplit: admission ? "train-only" : null,
  trainingReceiptDirectory: artifactDirectory,
  tatoebaPreparedFeedIncluded: Boolean(tatoebaFeed),
  tatoebaDatasetVersion: tatoebaFeed?.datasetVersion ?? null,
  checkpointDirectoryStableAcrossReruns: true,
  preparationCountsAsTraining: false,
  comprehensionProven: false,
  productionEligible: false
}, null, 2) + "\n");
