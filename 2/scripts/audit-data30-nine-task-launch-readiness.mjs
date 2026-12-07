#!/usr/bin/env node
/**
 * Fail-closed DATA-30 launch gate for a single, provenance-rich nine-task JSONL.
 * This audits readiness only; it does not train, download, or alter corpus files.
 */
import { lstat, readFile } from "node:fs/promises";
import { resolve } from "node:path";
import { loadArea2SourceCorpusTargetCatalog } from "./source-corpus-target-catalog.mjs";

const TASKS = Object.freeze([
  "language-recognition", "morphology", "syntax", "semantics", "context",
  "comprehension", "generation", "translation", "regional-variant"
]);
const SUPERVISION = Object.freeze({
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

async function main() {
  const input = process.argv.slice(2).find(value => !value.startsWith("--"));
  if (!input || process.argv.includes("--help")) {
    process.stdout.write("Uso: node scripts/audit-data30-nine-task-launch-readiness.mjs <training.jsonl>\nAudita un JSONL privado para las nueve tareas y los 97 tags. No inicia entrenamiento.\n");
    if (!input) process.exitCode = 2;
    return;
  }
  const file = resolve(input);
  const info = await lstat(file);
  if (info.isSymbolicLink() || !info.isFile() || info.size <= 0 || info.size > 256 * 1024 * 1024) fail("El JSONL debe ser archivo regular, no vacío y menor de 256 MiB.");
  const raw = await readFile(file, "utf8");
  const rows = raw.split(/\r?\n/u).filter(Boolean).map((line, index) => {
    try { return JSON.parse(line); } catch { fail("JSONL inválido en línea " + (index + 1) + "."); }
  });
  const catalog = await loadArea2SourceCorpusTargetCatalog();
  const expectedTags = new Set(catalog.targets.map(item => item.languageTag));
  const expectedBaseLanguages = new Set(catalog.packages.keys());
  const baseByTag = new Map(catalog.targets.map(item => [item.languageTag, item.baseLanguage]));
  const sourceBasesByTask = new Map(TASKS.map(task => [task, new Set()]));
  const targetBasesByTask = new Map(TASKS.map(task => [task, new Set()]));
  const regionalSourceTags = new Set();
  const regionalTargetTags = new Set();
  const counts = Object.fromEntries(TASKS.map(task => [task, 0]));
  const documents = new Set();
  const splits = new Map();
  for (let index = 0; index < rows.length; index++) {
    const row = rows[index], line = index + 1;
    if (!row || typeof row !== "object" || Array.isArray(row)) fail("Registro no objeto en línea " + line + ".");
    if (!TASKS.includes(row.task)) fail("Tarea ausente/no admitida en línea " + line + ".");
    const sourceTag = row.sourceLanguageTag ?? row.languageTag;
    const targetTag = row.targetLanguageTag ?? row.languageTag;
    if (!expectedTags.has(sourceTag) || !expectedTags.has(targetTag)) fail("Tag exacto DATA-30 inválido en línea " + line + ".");
    if (typeof row.inputText !== "string" || !row.inputText.trim() || typeof row.targetText !== "string" || !row.targetText.trim()) fail("Entrada/objetivo vacío en línea " + line + ".");
    const p = row.provenance;
    if (!p || typeof p !== "object" || !["public-domain","CC0-1.0"].includes(p.rightsBasis) ||
        typeof p.sourceUrl !== "string" || !p.sourceUrl.startsWith("https://") ||
        typeof p.sourceId !== "string" || !p.sourceId.trim() ||
        typeof p.documentId !== "string" || !p.documentId.trim() ||
        typeof p.sha256 !== "string" || !/^[a-f0-9]{64}$/iu.test(p.sha256) ||
        p.split !== "train") fail("Procedencia/derechos/hash/split de entrenamiento incompletos en línea " + line + ".");
    if (typeof p.rightsEvidence !== "string" || !p.rightsEvidence.trim()) fail("Falta evidencia concreta de dominio público/CC0 en línea " + line + ".");
    const s = row.supervision;
    const allowedReviewStatuses = ["language-recognition","morphology","translation","regional-variant"].includes(row.task)
      ? ["verified","source-annotated"]
      : ["verified","source-annotated","machine-derived"];
    if (!s || s.kind !== SUPERVISION[row.task] || !allowedReviewStatuses.includes(s.reviewStatus) ||
        typeof s.definition !== "string" || !s.definition.trim() ||
        typeof s.annotationSource !== "string" || !s.annotationSource.trim()) {
      fail("Supervisión específica ausente o no admitida para " + row.task + " en línea " + line + ".");
    }
    const docKey = p.sourceId + "::" + p.documentId;
    if (!documents.has(docKey)) documents.add(docKey);
    const splitKey = docKey;
    const prior = splits.get(splitKey);
    if (prior && prior !== p.split) fail("Fuga de documento entre particiones detectada: " + docKey);
    splits.set(splitKey, p.split);
    counts[row.task]++;
    const sourceBase = baseByTag.get(sourceTag), targetBase = baseByTag.get(targetTag);
    if (row.task === "language-recognition" && row.targetText.trim() !== sourceBase) {
      fail("Etiqueta de reconocimiento no coincide con el idioma base en línea " + line + ".");
    }
    if (row.task === "regional-variant" && row.targetText.trim() !== sourceTag) {
      fail("Etiqueta regional no coincide con el tag exacto en línea " + line + ".");
    }
    sourceBasesByTask.get(row.task).add(sourceBase);
    targetBasesByTask.get(row.task).add(targetBase);
    if (row.task === "regional-variant") {
      if (sourceTag !== sourceBase) regionalSourceTags.add(sourceTag);
      if (targetTag !== targetBase) regionalTargetTags.add(targetTag);
    }
  }
  const missingTasks = TASKS.filter(task => counts[task] === 0);
  if (missingTasks.length) fail("Faltan tareas: " + missingTasks.join(", "));
  const missingCoverage = [];
  for (const task of TASKS) {
    const missingSource = [...expectedBaseLanguages].filter(base => !sourceBasesByTask.get(task).has(base));
    const missingTarget = [...expectedBaseLanguages].filter(base => !targetBasesByTask.get(task).has(base));
    if (missingSource.length) missingCoverage.push(task + " source base [" + missingSource.join(", ") + "]");
    if (missingTarget.length) missingCoverage.push(task + " target base [" + missingTarget.join(", ") + "]");
  }
  if (missingCoverage.length) fail("Cobertura 30/30 de idiomas base no alcanzada por tarea: " + missingCoverage.join("; "));
  const requiredRegionalTags = catalog.targets.filter(item => item.languageTag !== item.baseLanguage).map(item => item.languageTag);
  const missingRegionalSource = requiredRegionalTags.filter(tag => !regionalSourceTags.has(tag));
  const missingRegionalTarget = requiredRegionalTags.filter(tag => !regionalTargetTags.has(tag));
  if (missingRegionalSource.length || missingRegionalTarget.length) {
    fail("Cobertura regional 67/67 no alcanzada: source missing [" + missingRegionalSource.join(", ") + "]; target missing [" + missingRegionalTarget.join(", ") + "].");
  }
  const summary = {
    status: "READY_FOR_ENGINE_PREFLIGHT_NOT_TRAINED",
    recordCount: rows.length,
    uniqueSourceDocuments: documents.size,
    taskCounts: counts,
    tasksActive: TASKS,
    baseLanguagesRequiredPerTask: expectedBaseLanguages.size,
    taskBaseLanguageCoverage: Object.fromEntries(TASKS.map(task => [task, {
      source: sourceBasesByTask.get(task).size,
      target: targetBasesByTask.get(task).size
    }])),
    regionalVariantExactTagTarget: requiredRegionalTags.length,
    regionalVariantExactTagCount: { source: regionalSourceTags.size, target: regionalTargetTags.size },
    regionalVariantExactTags: { source: [...regionalSourceTags].sort(), target: [...regionalTargetTags].sort() },
    rightsBasesAccepted: ["public-domain", "CC0-1.0"],
    split: "train-only",
    rawTextIncludedInReport: false
  };
  process.stdout.write(JSON.stringify(summary, null, 2) + "\n");
}
main().catch(error => {
  process.stderr.write("DATA-30 LAUNCH GATE BLOCKED: " + (error?.message ?? String(error)) + "\n");
  process.exitCode = 1;
});
