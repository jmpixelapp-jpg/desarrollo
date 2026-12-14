#!/usr/bin/env node
/**
 * End-to-end DATA-30 flow: acquire anonymous Wikipedia text, validate its
 * private receipt and run the real character/BPE neural training pipeline.
 * Source text and intermediate JSONL are always removed after training.
 */
import { chmod, mkdtemp, rm } from "node:fs/promises";
import { spawnSync } from "node:child_process";
import { join, resolve, dirname } from "node:path";
import { tmpdir } from "node:os";
import { fileURLToPath, pathToFileURL } from "node:url";
import { acquireWikipediaTrainingCorpus } from "./acquire-wikipedia-training-corpus.mjs";

const HERE = dirname(fileURLToPath(import.meta.url));
const REPOSITORY_ROOT = resolve(HERE, "../..");

function fail(message) {
  throw new Error("DATA-30 Wikipedia training: " + message);
}

export async function runWikipediaNeuralTraining({
  maxDocumentsPerLanguage = 30,
  delayMs = 2500,
  datasetVersion = new Date().toISOString().slice(0, 10),
  spawn = spawnSync,
  env = process.env
} = {}) {
  const privateWorkspace = await mkdtemp(join(tmpdir(), "data30-wikipedia-run-"));
  await chmod(privateWorkspace, 0o700);
  let artifactDirectory = env.COMPRENSION30_PRIVATE_ARTIFACT_DIR;
  let createdArtifactDirectory = false;
  if (!artifactDirectory) {
    artifactDirectory = await mkdtemp(join(tmpdir(), "data30-wikipedia-models-"));
    await chmod(artifactDirectory, 0o700);
    createdArtifactDirectory = true;
  }
  const privateRoot = join(privateWorkspace, "source");
  const reportPath = join(privateWorkspace, "preparation-report.json");
  try {
    const acquisition = await acquireWikipediaTrainingCorpus({
      privateRoot,
      reportPath,
      datasetVersion,
      maxDocumentsPerLanguage,
      delayMs
    });
    if (acquisition.report.languageCount !== 30 ||
        acquisition.report.acceptedDocuments < 30 ||
        acquisition.report.trainingOnly !== true ||
        acquisition.report.sourceTextIncludedInReport !== false) {
      fail("la adquisición no produjo un conjunto privado train-only completo 30/30.");
    }
    const result = spawn(process.execPath, [
      join(HERE, "train-neural-character-language-model.mjs")
    ], {
      cwd: REPOSITORY_ROOT,
      env: {
        ...env,
        DATA30_WIKIPEDIA_PREPARED: acquisition.preparedPath,
        DATA30_WIKIPEDIA_REPORT: acquisition.reportPath,
        COMPRENSION30_PRIVATE_ARTIFACT_DIR: resolve(artifactDirectory)
      },
      encoding: "utf8",
      stdio: "inherit",
      maxBuffer: 16 * 1024 * 1024
    });
    if (result.error) throw result.error;
    if (result.status !== 0) {
      fail("el entrenador neuronal terminó con código " + String(result.status ?? 1) +
        "; los artefactos privados no se consideran una entrega válida.");
    }
    return {
      status: "wikipedia-acquired-and-consumed-by-neural-training",
      datasetVersion,
      acquiredDocuments: acquisition.report.acceptedDocuments,
      representedBaseLanguages: acquisition.report.languageCount,
      modelArtifactDirectory: resolve(artifactDirectory),
      sourceTextCleanup: "completed"
    };
  } finally {
    await rm(privateWorkspace, { recursive: true, force: true });
    // Keep checkpoints and aggregate receipts for the user. The private source
    // workspace is always deleted, whether training passes or fails.
    if (createdArtifactDirectory) {
      await chmod(artifactDirectory, 0o700);
    }
  }
}

async function main() {
  const maxDocumentsPerLanguage = process.env.DATA30_WIKIPEDIA_MAX_DOCUMENTS_PER_LANGUAGE === undefined
    ? 30
    : Number(process.env.DATA30_WIKIPEDIA_MAX_DOCUMENTS_PER_LANGUAGE);
  const delayMs = process.env.DATA30_WIKIPEDIA_DELAY_MS === undefined
    ? 2500
    : Number(process.env.DATA30_WIKIPEDIA_DELAY_MS);
  const result = await runWikipediaNeuralTraining({ maxDocumentsPerLanguage, delayMs });
  process.stdout.write(JSON.stringify(result, null, 2) + "\n");
}

if (process.argv[1] && import.meta.url === pathToFileURL(resolve(process.argv[1])).href) {
  main().catch(error => {
    process.stderr.write((error instanceof Error ? error.message : "Error desconocido.") + "\n");
    process.exitCode = 1;
  });
}
