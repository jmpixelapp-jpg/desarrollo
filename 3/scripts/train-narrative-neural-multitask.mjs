import { readFile, readdir, mkdir, writeFile } from "node:fs/promises";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { NarrativeNeuralEngine } from "../dist/narrative-neural-engine.js";
import { annotateArea2OriginalWriting } from "../dist/narrative-neural-corpus-supervision.js";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "../..");
const corpusDir = join(root, "2/data/original-written-corpus-30");
const artifactDir = join(root, "3/artifacts");
const shards = (await readdir(corpusDir))
  .filter(name => /^written-corpus-30(?:-data\d+)?\.jsonl$/u.test(name)).sort();
if (shards.length !== 15) throw new Error("Se requieren los 15 shards versionados del corpus original DATA-77.");

const docs = [];
for (const shard of shards) {
  const raw = await readFile(join(corpusDir, shard), "utf8");
  for (const line of raw.split(/\r?\n/u)) if (line.trim()) docs.push(JSON.parse(line));
}
if (docs.length !== 1940 || new Set(docs.map(d => d.documentId)).size !== 1940) {
  throw new Error("DATA-77 debe contener exactamente 1.940 escritos únicos; no se inicia el entrenamiento.");
}

const examples = docs.flatMap(annotateArea2OriginalWriting);
const training = examples.filter(x => x.provenance.split === "train");
const calibration = examples.filter(x => x.provenance.split === "calibration");
const evaluation = examples.filter(x => x.provenance.split === "test");
const tasks = ["character", "memory", "event", "dialogue", "reference", "temporal", "causal", "coherence"];

for (const task of tasks) {
  const trainLabels = new Set(training.filter(x => x.task === task).map(x => x.label));
  const calibrationExamples = calibration.filter(x => x.task === task);
  const calibrationLabels = new Set(calibrationExamples.map(x => x.label));
  const testLabels = new Set(evaluation.filter(x => x.task === task).map(x => x.label));
  if (trainLabels.size < 2 || calibrationExamples.length === 0 || testLabels.size < 1 ||
      [...calibrationLabels, ...testLabels].some(label => !trainLabels.has(label))) {
    throw new Error("Cobertura de clases train/calibration/test insuficiente para " + task + "; no se emite checkpoint.");
  }
}
const languages = new Set(docs.map(d => d.baseLanguage));
const variants = new Set(docs.map(d => d.variantTag));
const trainingLanguages = new Set(training.map(x => x.language));
const trainingVariants = new Set(training.map(x => x.variant));
const calibrationLanguages = new Set(calibration.map(x => x.language));
const calibrationVariants = new Set(calibration.map(x => x.variant));
if (languages.size !== 30 || variants.size !== 97 ||
    trainingLanguages.size !== 30 || trainingVariants.size < 30 ||
    calibrationLanguages.size !== 30 || calibrationVariants.size !== 97) {
  throw new Error("DATA-77 no acredita la cobertura requerida de entrenamiento/calibración para 30 idiomas y 97 tags.");
}

const configs = [
  { inputSize: 128, hiddenSize: 32, epochs: 4, learningRate: 0.04, seed: 3012026 },
  { inputSize: 128, hiddenSize: 32, epochs: 8, learningRate: 0.04, seed: 3012026 },
  { inputSize: 128, hiddenSize: 32, epochs: 12, learningRate: 0.04, seed: 3012026 }
];
const candidates = [];
let selected;
for (const config of configs) {
  const candidate = NarrativeNeuralEngine.train(training, config);
  const metrics = candidate.evaluate(calibration);
  const result = { config, metrics };
  candidates.push(result);
  if (!selected || metrics.accuracy > selected.metrics.accuracy) {
    selected = { engine: candidate, metrics, config };
  }
}
if (!selected) throw new Error("No se pudo seleccionar un checkpoint con la partición calibration.");

const engine = selected.engine;
const calibrationMetrics = selected.metrics;
const metrics = engine.evaluate(evaluation);
for (const task of tasks) {
  if (!metrics.byTask[task] || metrics.byTask[task].examples === 0) {
    throw new Error("Evaluación vacía para " + task);
  }
}
if (Object.keys(metrics.byLanguage).length !== 30 || Object.keys(metrics.byVariant).length !== 97) {
  throw new Error("El test no cubre exactamente 30 idiomas y 97 tags; no se acepta el checkpoint.");
}

const model = engine.exportArtifact();
const report = {
  schemaVersion: "1.1.0",
  model: model.architecture,
  modelVersion: model.version,
  sourceDataset: "AREA2-DATA30-ORIGINAL-WRITTEN-CORPUS",
  sourceRelease: "DATA-77-1940",
  documentsRead: docs.length,
  trainingDocuments: new Set(training.map(x => x.provenance.workId)).size,
  calibrationDocuments: new Set(calibration.map(x => x.provenance.workId)).size,
  evaluationDocuments: new Set(evaluation.map(x => x.provenance.workId)).size,
  trainingExamples: training.length,
  calibrationExamples: calibration.length,
  evaluationExamples: evaluation.length,
  taskCounts: model.training.taskCounts,
  trainingLoss: model.training.finalTrainingLoss,
  trainingAccuracyWeakLabels: model.training.trainingAccuracy,
  trainingAccuracyByTaskWeakLabels: model.training.trainingAccuracyByTask,
  selectedHyperparameters: selected.config,
  hyperparameterCandidates: candidates.map(x => ({
    config: x.config,
    calibrationAccuracyWeakLabels: x.metrics.accuracy,
    calibrationByTaskWeakLabels: x.metrics.byTask
  })),
  calibrationAccuracyWeakLabels: calibrationMetrics.accuracy,
  calibrationByTaskWeakLabels: calibrationMetrics.byTask,
  evaluationAccuracyWeakLabels: metrics.accuracy,
  evaluationByTaskWeakLabels: metrics.byTask,
  evaluationByLanguageWeakLabels: metrics.byLanguage,
  evaluationByVariantWeakLabels: metrics.byVariant,
  trainingCoverage: { languages: trainingLanguages.size, variants: trainingVariants.size, variantTags: [...trainingVariants].sort() },
  calibrationCoverage: { languages: calibrationLanguages.size, variants: calibrationVariants.size },
  evaluationCoverage: { languages: Object.keys(metrics.byLanguage).length, variants: Object.keys(metrics.byVariant).length },
  provenance: "project-created AI-assisted original writing; weak labels generated by versioned lexical rules",
  humanAuthored: false,
  goldEvaluation: false,
  productionEligible: false,
  limitations: [
    "Las etiquetas son weak supervision léxica/estructural, no anotación humana ni gold.",
    "La partición validation se utiliza exclusivamente para seleccionar hiperparámetros; no entra al entrenamiento.",
    "El test queda separado hasta la evaluación final y no se utiliza para seleccionar el modelo.",
    "La evaluación mide concordancia con reglas en escritos originales asistidos por IA, no comprensión humana generalizable.",
    "Los resultados no habilitan promoción a producción ni certifican competencia dialectal."
  ]
};
await mkdir(artifactDir, { recursive: true });
await writeFile(join(artifactDir, "comprension30-neural-model.json"), JSON.stringify(model, null, 2) + "\n");
await writeFile(join(artifactDir, "comprension30-neural-training-report.json"), JSON.stringify(report, null, 2) + "\n");
console.log(JSON.stringify({
  status: "trained-calibrated-and-evaluated",
  documents: docs.length,
  trainingExamples: training.length,
  calibrationExamples: calibration.length,
  evaluationExamples: evaluation.length,
  selectedHyperparameters: report.selectedHyperparameters,
  trainingLoss: report.trainingLoss,
  trainingAccuracyWeakLabels: report.trainingAccuracyWeakLabels,
  trainingAccuracyByTaskWeakLabels: report.trainingAccuracyByTaskWeakLabels,
  calibrationAccuracyWeakLabels: report.calibrationAccuracyWeakLabels,
  evaluationAccuracyWeakLabels: report.evaluationAccuracyWeakLabels,
  evaluationCoverage: report.evaluationCoverage,
  evaluationByTaskWeakLabels: report.evaluationByTaskWeakLabels
}, null, 2));
