#!/usr/bin/env node
/**
 * DATA-30: secretless, reproducible MASSIVE 1.1 acquisition + auxiliary neural training.
 * Uses only the exact 29 source locales and keeps corpus/model artifacts outside checkout.
 */
import { spawnSync } from "node:child_process";
import { tmpdir } from "node:os";
import { dirname, isAbsolute, join, relative, resolve, sep } from "node:path";
import { fileURLToPath } from "node:url";

const HERE = dirname(fileURLToPath(import.meta.url));
const AREA2_ROOT = resolve(HERE, "..");
const REPOSITORY_ROOT = resolve(AREA2_ROOT, "..");
const SAFE_ID = /^[a-z0-9][a-z0-9._-]{0,60}$/u;

function invariant(value, message) {
  if (!value) throw new TypeError("DATA-30 MASSIVE: " + message);
}
function isInside(parent, candidate) {
  const rel = relative(parent, candidate);
  return rel === "" || (rel !== ".." && !rel.startsWith(".." + sep) && !isAbsolute(rel));
}
export function buildMassiveTrainingPlan({ runId, privateRoot } = {}) {
  invariant(typeof runId === "string" && SAFE_ID.test(runId), "runId inválido.");
  invariant(typeof privateRoot === "string" && privateRoot.length > 0, "privateRoot obligatorio.");
  const root = resolve(privateRoot, "massive-1.1", runId);
  return {
    privateRoot: root,
    acquisition: join(AREA2_ROOT, "scripts/acquire-massive-1.1-auxiliary.mjs"),
    training: join(AREA2_ROOT, "scripts/train-massive-intent-neural-head.mjs"),
    inputPath: join(root, "prepared-intent-slot-training.jsonl"),
    acquisitionReportPath: join(root, "massive-1.1-acquisition-report.json"),
    trainingReportPath: join(root, "massive-1.1-intent-neural-training-report.json"),
    modelPath: join(root, "massive-1.1-intent-neural-model.json")
  };
}
function parseArgs(argv) {
  const args = { runId: "run-" + new Date().toISOString().replace(/[-:.TZ]/gu, ""), plan: false };
  for (let i = 0; i < argv.length; i += 1) {
    if (argv[i] === "--plan") args.plan = true;
    else if (argv[i] === "--run-id" && argv[i + 1]) args.runId = argv[++i];
    else throw new TypeError("Argumento no reconocido: " + argv[i]);
  }
  invariant(SAFE_ID.test(args.runId), "runId inválido.");
  return args;
}
function run(script, env, label) {
  const result = spawnSync(process.execPath, [script], {
    cwd: REPOSITORY_ROOT, env, stdio: "inherit", windowsHide: true
  });
  if (result.error) throw new Error(label + " no pudo iniciarse: " + result.error.message);
  invariant(result.status === 0, label + " terminó con código " + String(result.status) +
    (result.signal ? " (señal " + result.signal + ")" : "") + ".");
}
export async function main(argv = process.argv.slice(2)) {
  const args = parseArgs(argv);
  const defaultRoot = join(tmpdir(), "data30-massive-runs");
  const baseRoot = resolve(process.env.DATA30_MASSIVE_PRIVATE_ROOT || defaultRoot);
  invariant(!isInside(REPOSITORY_ROOT, baseRoot), "los datos y artefactos privados deben quedar fuera del repositorio.");
  const plan = buildMassiveTrainingPlan({ runId: args.runId, privateRoot: baseRoot });
  if (args.plan) {
    process.stdout.write(JSON.stringify({
      dataset: "Amazon MASSIVE 1.1", license: "CC-BY-4.0",
      attribution: "FitzGerald et al. (2023), MASSIVE, ACL 2023; Amazon.com Inc. or its affiliates.",
      expectedExactLocales: 29, unsupportedBaseLanguages: ["cs", "uk"],
      acquisition: plan.acquisition, training: plan.training,
      inputPath: plan.inputPath, acquisitionReportPath: plan.acquisitionReportPath,
      trainingReportPath: plan.trainingReportPath, modelPath: plan.modelPath,
      requiresSecrets: false
    }, null, 2) + "\n");
    return 0;
  }
  const env = { ...process.env, AREA2_MASSIVE_PRIVATE_ROOT: plan.privateRoot };
  run(plan.acquisition, env, "Adquisición MASSIVE 1.1");
  run(plan.training, env, "Entrenamiento neuronal auxiliar MASSIVE");
  process.stdout.write(JSON.stringify({
    status: "acquisition-and-neural-training-completed",
    dataset: "amazon-massive@1.1", license: "CC-BY-4.0",
    attribution: "FitzGerald et al. (2023), MASSIVE, ACL 2023; Amazon.com Inc. or its affiliates.",
    exactLocaleCount: 29, privateRoot: plan.privateRoot,
    acquisitionReportPath: plan.acquisitionReportPath,
    trainingReportPath: plan.trainingReportPath, modelPath: plan.modelPath,
    evaluation: "validation and held-out test, with per-locale and per-base-language metrics",
    limitations: ["auxiliary intent classification only", "not a narrative comprehension model"],
    requiresSecrets: false
  }, null, 2) + "\n");
  return 0;
}
if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  main().then(code => { process.exitCode = code; }).catch(error => {
    process.stderr.write(String(error?.stack ?? error) + "\n");
    process.exitCode = 1;
  });
}
