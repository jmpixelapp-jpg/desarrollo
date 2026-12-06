#!/usr/bin/env node
import { readFile, writeFile, mkdir } from "node:fs/promises";
import { dirname, resolve, relative, sep } from "node:path";
import { fileURLToPath } from "node:url";
import { evaluateNarrativeNeuralModel, trainNarrativeNeuralModel } from "../dist/narrative-neural-engine.js";

const areaRoot = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const privateRoot = resolve(areaRoot, ".private-training-corpus", "comprehension30");
const inputPath = resolve(process.argv[2] ?? resolve(privateRoot, "training.jsonl"));
const outputPath = resolve(process.argv[3] ?? resolve(privateRoot, "checkpoint.json"));
function insidePrivateRoot(path) {
  const rel = relative(privateRoot, path);
  return rel !== "" && rel !== ".." && !rel.startsWith(".." + sep) && !resolve(path).startsWith(areaRoot + sep);
}
if (!insidePrivateRoot(inputPath) || !insidePrivateRoot(outputPath)) {
  throw new Error("Corpus y checkpoint deben permanecer fuera del repositorio, dentro de 3/.private-training-corpus/comprehension30/.");
}
const source = await readFile(inputPath, "utf8");
const rows = source.split(/\r?\n/u).filter(line => line.trim()).map((line, index) => {
  try { return JSON.parse(line); } catch { throw new Error("JSONL inválido en línea " + (index + 1)); }
});
const trainRows = rows.filter(row => row.split === "train").map(({ split, ...row }) => row);
const validationRows = rows.filter(row => row.split === "validation").map(({ split, ...row }) => row);
if (!trainRows.length || !validationRows.length) throw new Error("Se requieren particiones train y validation explícitas.");
const trainDocs = new Set(trainRows.map(row => row.sourceDocumentId));
const leaked = validationRows.find(row => trainDocs.has(row.sourceDocumentId));
if (leaked) throw new Error("Fuga de partición: sourceDocumentId aparece en train y validation.");
const report = trainNarrativeNeuralModel(trainRows, { requireAllTasks: true });
const metrics = evaluateNarrativeNeuralModel(report.model, validationRows);
await mkdir(dirname(outputPath), { recursive: true, mode: 0o700 });
await writeFile(outputPath, JSON.stringify(report.model), { mode: 0o600 });
process.stdout.write(JSON.stringify({
  engineId: report.model.engineId,
  version: report.model.version,
  examples: report.model.training.exampleCount,
  taskCounts: report.model.training.taskCounts,
  trainingLossByEpoch: report.epochs,
  validation: metrics,
  checkpointPath: outputPath,
  checkpointContainsSourceText: false
}, null, 2) + "\n");
