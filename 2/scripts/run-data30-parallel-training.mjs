#!/usr/bin/env node
/**
 * DATA-30: launch independent, authorized corpus pipelines concurrently.
 * MASSIVE trains the auxiliary intent neural head; Tatoeba CC0 trains
 * surface-language profiles. They remain separate tasks and private outputs.
 * No API keys, credentials, speaker data, or raw corpus publication.
 */
import { spawn } from "node:child_process";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const AREA2 = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const SAFE_VERSION = /^20\d{2}-\d{2}-\d{2}$/u;

export function createParallelTaskPlan(datasetVersion) {
  const parsedDate = typeof datasetVersion === "string" && SAFE_VERSION.test(datasetVersion)
    ? new Date(datasetVersion + "T00:00:00.000Z") : null;
  if (!parsedDate || Number.isNaN(parsedDate.getTime()) || parsedDate.toISOString().slice(0, 10) !== datasetVersion) {
    throw new TypeError("datasetVersion debe ser una fecha real con formato YYYY-MM-DD.");
  }
  return [
    {
      id: "massive-neural",
      steps: [
        ["scripts/acquire-massive-1.1-auxiliary.mjs"],
        ["scripts/train-massive-intent-neural-head.mjs", "--locale-weighting=hierarchical-shrinkage", "--locale-variant-exponent=0.25"]
      ]
    },
    {
      id: "tatoeba-cc0",
      steps: [
        ["scripts/prepare-external-training-corpus.mjs", "--mode", "download-tatoeba-cc0", "--dataset-version", datasetVersion]
      ]
    },
    {
      id: "wikisource-neural-subword",
      steps: [
        ["scripts/run-wikisource-pinned-public-seed.mjs", "--report", ".private-training-corpus/wikisource-report.json"],
        ["scripts/train-wikisource-neural-subword-seed.mjs"]
      ]
    }
  ];
}

function runNode(args, taskId, env) {
  return new Promise((resolvePromise, reject) => {
    const child = spawn(process.execPath, args, {
      cwd: AREA2,
      env,
      stdio: "inherit",
      windowsHide: true
    });
    child.once("error", reject);
    child.once("close", code => {
      if (code === 0) resolvePromise();
      else reject(new Error(taskId + " terminó con código " + code));
    });
  });
}

export async function runParallelTraining({ datasetVersion, env = process.env } = {}) {
  const plan = createParallelTaskPlan(datasetVersion);
  const results = await Promise.allSettled(plan.map(async task => {
    for (const step of task.steps) {
      await runNode(step, task.id, env);
    }
    return { taskId: task.id, status: "success" };
  }));
  const summary = results.map((result, index) => result.status === "fulfilled"
    ? result.value
    : { taskId: plan[index].id, status: "failed", error: result.reason?.message || "unknown-error" });
  return { status: summary.every(item => item.status === "success") ? "success" : "partial-failure", tasks: summary };
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const index = process.argv.indexOf("--dataset-version");
  const datasetVersion = index >= 0 ? process.argv[index + 1] : new Date().toISOString().slice(0, 10);
  runParallelTraining({ datasetVersion }).then(summary => {
    process.stdout.write(JSON.stringify(summary, null, 2) + "\n");
    if (summary.status !== "success") process.exitCode = 1;
  }).catch(error => {
    process.stderr.write(JSON.stringify({ status: "failed", error: error.message }) + "\n");
    process.exitCode = 2;
  });
}
