#!/usr/bin/env node
/**
 * DATA-30: reproducible, no-secret Tatoeba CC0 acquisition + neural training.
 * Raw/prepared corpus and model artifacts stay outside the repository.
 */
import { access, mkdir } from "node:fs/promises";
import { spawnSync } from "node:child_process";
import { tmpdir } from "node:os";
import { dirname, isAbsolute, join, relative, resolve, sep } from "node:path";
import { fileURLToPath } from "node:url";

const HERE = dirname(fileURLToPath(import.meta.url));
const AREA2_ROOT = resolve(HERE, "..");
const REPOSITORY_ROOT = resolve(AREA2_ROOT, "..");
export const DATASET_VERSION = "2026-12-08";

function invariant(value, message) {
  if (!value) throw new TypeError("DATA-30 external training: " + message);
}
function isInside(parent, candidate) {
  const rel = relative(parent, candidate);
  return rel === "" || (rel !== ".." && !rel.startsWith(".." + sep) && !isAbsolute(rel));
}
function safeId(value) {
  return typeof value === "string" && /^[a-z0-9][a-z0-9._-]{0,60}$/u.test(value);
}
export function classifyPreparedCorpusState(preparedExists, receiptExists) {
  if (preparedExists && receiptExists) return "complete";
  if (!preparedExists && !receiptExists) return "missing";
  throw new Error("El corpus Tatoeba está incompleto: existe solo el JSONL o solo el recibo. Aísla o elimina manualmente el directorio privado parcial antes de reintentar; no se sobrescribe evidencia automáticamente.");
}
async function exists(path) {
  try { await access(path); return true; } catch (error) {
    if (error?.code === "ENOENT") return false;
    throw error;
  }
}
export function buildData30ExternalTrainingPlan({ runId = "cc0-" + DATASET_VERSION.replaceAll("-", ""), privateRoot, artifactRoot } = {}) {
  invariant(safeId(runId), "runId inválido.");
  invariant(typeof privateRoot === "string" && privateRoot.length > 0, "privateRoot obligatorio.");
  invariant(typeof artifactRoot === "string" && artifactRoot.length > 0, "artifactRoot obligatorio.");
  const datasetRoot = resolve(privateRoot, "tatoeba-cc0", DATASET_VERSION);
  const preparedPath = join(datasetRoot, "prepared-training.jsonl");
  const reportPath = join(datasetRoot, "preparation-report.json");
  const artifactDirectory = resolve(artifactRoot, "data30-neural-" + runId);
  return {
    runId, datasetVersion: DATASET_VERSION, datasetRoot, preparedPath, reportPath, artifactDirectory,
    acquisition: {
      executable: process.execPath,
      args: [join(AREA2_ROOT, "scripts/prepare-external-training-corpus.mjs"),
        "--mode", "download-tatoeba-cc0", "--dataset-version", DATASET_VERSION,
        "--skip-profile", "--run-id", runId]
    },
    training: {
      executable: process.execPath,
      args: [join(AREA2_ROOT, "scripts/train-neural-character-language-model.mjs")],
      environment: {
        COMPRENSION30_TATOEBA_PREPARED: preparedPath,
        COMPRENSION30_TATOEBA_REPORT: reportPath,
        COMPRENSION30_PRIVATE_ARTIFACT_DIR: artifactDirectory
      }
    }
  };
}
function run(command, cwd, env, label) {
  const result = spawnSync(command.executable, command.args, {
    cwd, env, stdio: "inherit", windowsHide: true
  });
  if (result.error) throw new Error(label + " no pudo iniciarse: " + result.error.message);
  invariant(result.status === 0, label + " terminó con código " + String(result.status) +
    (result.signal ? " (señal " + result.signal + ")" : "") + ".");
}
function parseArgs(argv) {
  const args = { runId: "cc0-" + DATASET_VERSION.replaceAll("-", ""), plan: false };
  for (let index = 0; index < argv.length; index += 1) {
    if (argv[index] === "--plan") args.plan = true;
    else if (argv[index] === "--run-id" && argv[index + 1]) args.runId = argv[++index];
    else throw new TypeError("Argumento no reconocido: " + argv[index]);
  }
  invariant(safeId(args.runId), "runId inválido.");
  return args;
}
export async function main(argv = process.argv.slice(2)) {
  const args = parseArgs(argv);
  const privateRoot = resolve(process.env.AREA2_EXTERNAL_TRAINING_PRIVATE_ROOT ||
    join(tmpdir(), "data30-external-training-" + args.runId));
  const artifactRoot = resolve(process.env.DATA30_PRIVATE_ARTIFACT_ROOT || tmpdir());
  invariant(!isInside(REPOSITORY_ROOT, privateRoot), "el corpus privado debe quedar fuera del repositorio.");
  invariant(!isInside(REPOSITORY_ROOT, artifactRoot), "los artefactos privados deben quedar fuera del repositorio.");
  const plan = buildData30ExternalTrainingPlan({ runId: args.runId, privateRoot, artifactRoot });
  if (args.plan) {
    process.stdout.write(JSON.stringify({
      dataset: "Tatoeba CC0", license: "CC0-1.0", datasetVersion: DATASET_VERSION,
      acquisition: plan.acquisition.args, training: plan.training.args,
      preparedPath: plan.preparedPath, reportPath: plan.reportPath,
      artifactDirectory: plan.artifactDirectory, requiresSecrets: false
    }, null, 2) + "\n");
    return 0;
  }
  await mkdir(privateRoot, { recursive: true, mode: 0o700 });
  await mkdir(artifactRoot, { recursive: true, mode: 0o700 });
  const corpusState = classifyPreparedCorpusState(
    await exists(plan.preparedPath),
    await exists(plan.reportPath)
  );
  if (corpusState === "missing") {
    run(plan.acquisition, REPOSITORY_ROOT, { ...process.env, AREA2_EXTERNAL_TRAINING_PRIVATE_ROOT: privateRoot }, "Adquisición Tatoeba CC0");
  }
  const trainingEnv = {
    ...process.env,
    ...plan.training.environment
  };
  run(plan.training, REPOSITORY_ROOT, trainingEnv, "Entrenamiento neuronal DATA-30");
  process.stdout.write(JSON.stringify({
    status: "acquisition-and-training-completed",
    dataset: "tatoeba-cc0@" + DATASET_VERSION,
    license: "CC0-1.0",
    preparedPath: plan.preparedPath,
    aggregateReceiptPath: plan.reportPath,
    privateArtifacts: plan.artifactDirectory,
    requiresSecrets: false,
    note: "El entrenador valida el hash y el número de registros fijados; si la exportación oficial cambió, se detiene sin aceptar datos distintos."
  }, null, 2) + "\n");
  return 0;
}
if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  main().then(code => { process.exitCode = code; }).catch(error => {
    process.stderr.write(String(error?.stack ?? error) + "\n");
    process.exitCode = 1;
  });
}
