#!/usr/bin/env node
/**
 * Fail-closed DATA-30 training readiness gate.
 * Strict mode requires 30/30 base languages per task.
 * Experimental partial mode is explicitly non-final: it still requires all
 * nine tasks, exact catalog tags, PD/CC0 rights, complete provenance and
 * task-specific supervision, but reports missing language/tag coverage.
 */
import { lstat, readFile } from "node:fs/promises";
import { resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { loadArea2SourceCorpusTargetCatalog } from "./source-corpus-target-catalog.mjs";

export const TASKS = Object.freeze([
  "language-recognition", "morphology", "syntax", "semantics", "context",
  "comprehension", "generation", "translation", "regional-variant"
]);
export const SUPERVISION = Object.freeze({
  "language-recognition": "language-label",
  morphology: "morphological-analysis",
  syntax: "syntactic-analysis",
  semantics: "semantic-relation",
  context: "discourse-context",
  comprehension: "evidence-grounded-qa",
  generation: "continuation",
  translation: "parallel-translation",
  "regional-variant": "regional-attestation"
});
const fail = message => { throw new Error(message); };

export function evaluateTrainingReadiness(rows, catalog, options = {}) {
  if (!Array.isArray(rows) || !rows.length) fail("El conjunto de entrenamiento está vacío.");
  if (!catalog || !Array.isArray(catalog.targets) || !catalog.targets.length) fail("Catálogo DATA-30 inválido.");
  const partialExperimental = options.allowPartialExperimental === true;
  const minimum = options.minExamplesPerTask ?? 25;
  if (!Number.isInteger(minimum) || minimum < 1) fail("minExamplesPerTask debe ser un entero positivo.");
  const expectedTags = new Set(catalog.targets.map(item => item.languageTag));
  const expectedBaseLanguages = new Set(catalog.targets.map(item => item.baseLanguage));
  const baseByTag = new Map(catalog.targets.map(item => [item.languageTag, item.baseLanguage]));
  if (expectedTags.size !== catalog.targets.length) fail("El catálogo contiene tags exactos duplicados.");
  if (expectedBaseLanguages.size !== 30 || expectedTags.size !== 97) {
    fail("El catálogo de producción debe declarar exactamente 30 idiomas base y 97 tags.");
  }
  const sourceTagsByTask = new Map(TASKS.map(task => [task, new Set()]));
  const targetTagsByTask = new Map(TASKS.map(task => [task, new Set()]));
  const regionalTags = new Set();
  const counts = Object.fromEntries(TASKS.map(task => [task, 0]));
  const statuses = {};
  const documentSplits = new Map();
  for (let index = 0; index < rows.length; index++) {
    const row = rows[index], line = index + 1;
    if (!row || typeof row !== "object" || Array.isArray(row)) fail("Registro no objeto en línea " + line + ".");
    if (!TASKS.includes(row.task)) fail("Tarea ausente/no admitida en línea " + line + ".");
    const sourceTag = row.sourceLanguageTag ?? row.languageTag;
    const targetTag = row.targetLanguageTag ?? row.languageTag;
    if (!expectedTags.has(sourceTag) || !expectedTags.has(targetTag)) fail("Tag exacto DATA-30 inválido en línea " + line + ".");
    if (typeof row.inputText !== "string" || !row.inputText.trim() ||
        typeof row.targetText !== "string" || !row.targetText.trim()) {
      fail("Entrada/objetivo vacío en línea " + line + ".");
    }
    const provenance = row.provenance;
    if (!provenance || typeof provenance !== "object" ||
        !["public-domain", "CC0-1.0"].includes(provenance.rightsBasis) ||
        typeof provenance.sourceUrl !== "string" || !provenance.sourceUrl.startsWith("https://") ||
        typeof provenance.sourceId !== "string" || !provenance.sourceId.trim() ||
        typeof provenance.documentId !== "string" || !provenance.documentId.trim() ||
        typeof provenance.sha256 !== "string" || !/^[a-f0-9]{64}$/iu.test(provenance.sha256) ||
        provenance.split !== "train") {
      fail("Procedencia/derechos/hash/split de entrenamiento incompletos en línea " + line + ".");
    }
    if (typeof provenance.rightsEvidence !== "string" || !provenance.rightsEvidence.trim()) {
      fail("Falta evidencia concreta de dominio público/CC0 en línea " + line + ".");
    }
    const supervision = row.supervision;
    const allowedReviewStatuses = partialExperimental
      ? ["verified", "source-annotated", "machine-derived"]
      : (["language-recognition", "morphology", "translation", "regional-variant"].includes(row.task)
        ? ["verified", "source-annotated"]
        : ["verified", "source-annotated", "machine-derived"]);
    if (!supervision || supervision.kind !== SUPERVISION[row.task] ||
        !allowedReviewStatuses.includes(supervision.reviewStatus) ||
        typeof supervision.definition !== "string" || !supervision.definition.trim() ||
        typeof supervision.annotationSource !== "string" || !supervision.annotationSource.trim()) {
      fail("Supervisión específica ausente/no admitida para " + row.task + " en línea " + line + ".");
    }
    const documentKey = provenance.sourceId + "::" + provenance.documentId;
    const priorSplit = documentSplits.get(documentKey);
    if (priorSplit && priorSplit !== provenance.split) fail("Fuga de documento entre particiones: " + documentKey);
    documentSplits.set(documentKey, provenance.split);
    counts[row.task]++;
    statuses[supervision.reviewStatus] = (statuses[supervision.reviewStatus] ?? 0) + 1;
    sourceTagsByTask.get(row.task).add(sourceTag);
    targetTagsByTask.get(row.task).add(targetTag);
    if (row.task === "regional-variant") {
      if (sourceTag !== baseByTag.get(sourceTag)) regionalTags.add(sourceTag);
      if (targetTag !== baseByTag.get(targetTag)) regionalTags.add(targetTag);
    }
  }
  const missingTasks = TASKS.filter(task => counts[task] === 0);
  if (missingTasks.length) fail("Faltan tareas: " + missingTasks.join(", "));
  const lowCountTasks = TASKS.filter(task => counts[task] < minimum);
  if (partialExperimental && lowCountTasks.length) {
    fail("Preentrenamiento parcial bloqueado: tareas por debajo del mínimo " + minimum + ": " +
      lowCountTasks.map(task => task + "=" + counts[task]).join(", "));
  }
  const taskCoverage = {};
  const missingBaseLanguages = {};
  const missingExactTags = {};
  let fullBaseLanguageCoverage = true;
  for (const task of TASKS) {
    const sourceBases = new Set([...sourceTagsByTask.get(task)].map(tag => baseByTag.get(tag)));
    const targetBases = new Set([...targetTagsByTask.get(task)].map(tag => baseByTag.get(tag)));
    const missingSourceBase = [...expectedBaseLanguages].filter(base => !sourceBases.has(base)).sort();
    const missingTargetBase = [...expectedBaseLanguages].filter(base => !targetBases.has(base)).sort();
    const missingSourceTags = [...expectedTags].filter(tag => !sourceTagsByTask.get(task).has(tag)).sort();
    const missingTargetTags = [...expectedTags].filter(tag => !targetTagsByTask.get(task).has(tag)).sort();
    missingBaseLanguages[task] = { source: missingSourceBase, target: missingTargetBase };
    missingExactTags[task] = { source: missingSourceTags, target: missingTargetTags };
    taskCoverage[task] = {
      examples: counts[task],
      sourceBaseLanguages: sourceBases.size,
      targetBaseLanguages: targetBases.size,
      sourceExactTags: sourceTagsByTask.get(task).size,
      targetExactTags: targetTagsByTask.get(task).size
    };
    if (missingSourceBase.length || missingTargetBase.length) fullBaseLanguageCoverage = false;
  }
  if (!regionalTags.size) fail("regional-variant requiere al menos un tag regional exacto respaldado por fuente.");
  if (!partialExperimental && !fullBaseLanguageCoverage) {
    const details = TASKS.filter(task => task !== "regional-variant").map(task => {
      const miss = missingBaseLanguages[task];
      return task + " source [" + miss.source.join(",") + "] target [" + miss.target.join(",") + "]";
    }).filter(value => !value.endsWith("source [] target []"));
    fail("Cobertura 30/30 de idiomas base no alcanzada por tarea: " + details.join("; "));
  }
  return {
    status: partialExperimental
      ? "READY_FOR_EXPERIMENTAL_PARTIAL_TRAINING_NOT_FINAL"
      : "READY_FOR_ENGINE_PREFLIGHT_NOT_TRAINED",
    mode: partialExperimental ? "experimental-partial" : "strict-final-coverage",
    recordCount: rows.length,
    uniqueSourceDocuments: documentSplits.size,
    taskCounts: counts,
    tasksActive: TASKS,
    taskMinimum: partialExperimental ? minimum : null,
    taskBaseLanguageCoverage: taskCoverage,
    missingBaseLanguages,
    baseLanguageCoverageCompletePerTask: fullBaseLanguageCoverage,
    exactTagCoverageCompletePerTask: TASKS.every(task => !missingExactTags[task].source.length && !missingExactTags[task].target.length),
    missingExactTags,
    regionalVariantExactTagCount: regionalTags.size,
    regionalVariantExactTags: [...regionalTags].sort(),
    supervisionStatusCounts: statuses,
    rightsBasesAccepted: ["public-domain", "CC0-1.0"],
    split: "train-only",
    finalCompletion: false,
    goldCompetence: "not established",
    limitations: partialExperimental ? [
      "This is an explicitly partial experimental pretraining gate, not DATA-30 completion.",
      "Missing base languages and exact tags are listed per task; no coverage is inferred.",
      "Machine-derived supervision is retained as such and is not gold evaluation.",
      "No comprehension, reasoning, fluency or regional naturalness claim is established."
    ] : ["Passing the launch gate is not by itself evidence of linguistic competence."]
  };
}

async function main() {
  const args = process.argv.slice(2);
  const input = args.find(value => !value.startsWith("--"));
  const allowPartialExperimental = args.includes("--allow-partial-experimental");
  const minArg = args.find(value => value.startsWith("--min-examples-per-task="));
  const minExamplesPerTask = minArg ? Number(minArg.slice("--min-examples-per-task=".length)) : 25;
  if (!input || args.includes("--help")) {
    process.stdout.write("Uso: node scripts/audit-data30-nine-task-launch-readiness.mjs <training.jsonl> [--allow-partial-experimental] [--min-examples-per-task=25]\nEl modo estricto requiere 30/30 idiomas base; el modo parcial informa cobertura faltante y nunca declara finalización.\n");
    if (!input) process.exitCode = 2;
    return;
  }
  const file = resolve(input), info = await lstat(file);
  if (info.isSymbolicLink() || !info.isFile() || info.size <= 0 || info.size > 256 * 1024 * 1024) {
    fail("El JSONL debe ser archivo regular, no vacío y menor de 256 MiB.");
  }
  const raw = await readFile(file, "utf8");
  const rows = raw.split(/\r?\n/u).filter(Boolean).map((line, index) => {
    try { return JSON.parse(line); } catch { fail("JSONL inválido en línea " + (index + 1) + "."); }
  });
  const catalog = await loadArea2SourceCorpusTargetCatalog();
  const summary = evaluateTrainingReadiness(rows, catalog, { allowPartialExperimental, minExamplesPerTask });
  process.stdout.write(JSON.stringify(summary, null, 2) + "\n");
}
if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  main().catch(error => {
    process.stderr.write("DATA-30 LAUNCH GATE BLOCKED: " + (error?.message ?? String(error)) + "\n");
    process.exitCode = 1;
  });
}
