#!/usr/bin/env node
import { readFile, writeFile, mkdir } from "node:fs/promises";
import { dirname, resolve, relative, sep } from "node:path";
import { fileURLToPath } from "node:url";
import { NarrativeNeuralEngine } from "../dist/narrative-neural-engine.js";
import { TARGET_CORPUS_VARIANT_TAGS_BY_LANGUAGE } from "../dist/multilingual-corpus-target-variants.js";

const areaRoot = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const privateRoot = resolve(areaRoot, ".private-training-corpus", "comprehension30");
const args = process.argv.slice(2);
const positional = args.filter(value => !value.startsWith("--"));
const inputPath = resolve(positional[0] ?? resolve(privateRoot, "training.jsonl"));
const outputPath = resolve(positional[1] ?? resolve(privateRoot, "checkpoint.json"));
const requireAll97 = args.includes("--require-all-97");
function insidePrivateRoot(path) {
  const rel = relative(privateRoot, path);
  return rel !== "" && rel !== ".." && !rel.startsWith(".." + sep);
}
if (!insidePrivateRoot(inputPath) || !insidePrivateRoot(outputPath)) {
  throw new Error("Corpus y checkpoint deben permanecer en 3/.private-training-corpus/comprehension30/.");
}
const source = await readFile(inputPath, "utf8");
const examples = source.split(/\r?\n/u).filter(line => line.trim()).map((line, index) => {
  try { return JSON.parse(line); } catch { throw new Error("JSONL inválido en línea " + (index + 1)); }
});
const trainRows = examples.filter(row => row.provenance?.split === "train");
const testRows = examples.filter(row => row.provenance?.split === "test");
const requiredTasks = ["character", "memory", "event", "dialogue", "reference", "temporal", "causal", "coherence"];
if (!trainRows.length || !testRows.length) throw new Error("Se requieren particiones provenance.split=train y test.");
for (const task of requiredTasks) {
  if (!trainRows.some(row => row.task === task)) {
    throw new Error("Falta la tarea obligatoria " + task + " en train; no se inicia entrenamiento parcial.");
  }
  if (!testRows.some(row => row.task === task)) {
    throw new Error("Falta la tarea obligatoria " + task + " en test; no se acepta evaluación incompleta.");
  }
}
if (examples.some(row => row.provenance?.origin === "synthetic-test")) {
  throw new Error("El entrenamiento real rechaza fixtures sintéticos; solo se admiten external-corpus o project-original.");
}
for (const row of examples) {
  if (!row.documentId || !row.sourceDocumentId || !row.provenance?.workId) throw new Error("Cada ejemplo requiere documentId, sourceDocumentId y provenance.workId.");
}
const trainWorks = new Set(trainRows.map(row => row.provenance.workId));
const leaked = testRows.find(row => trainWorks.has(row.provenance.workId));
if (leaked) throw new Error("Fuga de partición: workId aparece en train y test.");
const allVariants = Object.values(TARGET_CORPUS_VARIANT_TAGS_BY_LANGUAGE).flat();
const model = NarrativeNeuralEngine.train(trainRows, {
  requireAllTasks: true,
  ...(requireAll97 ? { requiredVariants: allVariants, requireAllTasksPerVariant: true } : {})
});
const evaluation = model.evaluate(testRows);
const trainedArtifact = model.exportArtifact();
for (const row of testRows) {
  if (!trainedArtifact.heads[row.task]?.labels.includes(row.label)) {
    throw new Error("Etiqueta de test no aprendida en train para la tarea " + row.task + "; revisar particiones y anotaciones.");
  }
}
const artifact = model.exportArtifact();
await mkdir(dirname(outputPath), { recursive: true, mode: 0o700 });
await writeFile(outputPath, JSON.stringify(artifact), { mode: 0o600 });
process.stdout.write(JSON.stringify({
  engine: artifact.architecture,
  version: artifact.version,
  examplesSeen: artifact.training.examplesSeen,
  tasks: artifact.training.taskCounts,
  languages: artifact.training.languages,
  variants: artifact.training.variants,
  trainingLoss: artifact.training.finalTrainingLoss,
  trainingAccuracyDiagnosticOnly: artifact.training.trainingAccuracy,
  provenanceSummary: artifact.training.provenanceSummary,
  evaluation,
  requireAll97,
  checkpointPath: outputPath,
  checkpointContainsSourceText: false
}, null, 2) + "\n");
