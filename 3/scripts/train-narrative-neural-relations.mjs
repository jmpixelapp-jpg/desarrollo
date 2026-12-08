import { createHash } from "node:crypto";
import { chmod, readFile, writeFile } from "node:fs/promises";
import { dirname, resolve } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import {
  NarrativeNeuralRelationPairEngine,
  NARRATIVE_NEURAL_RELATION_TASKS
} from "../dist/narrative-neural-relation-pair-engine.js";
import {
  resolvePrivateNarrativeCorpusFile,
  preparePrivateNarrativeArtifactDirectory
} from "./narrative-neural-private-storage.mjs";

const repositoryRoot = resolve(dirname(fileURLToPath(import.meta.url)), "../..");
const MAX_PACKAGE_BYTES = 512 * 1024 * 1024;
function invariant(condition, message) {
  if (!condition) throw new TypeError(message);
}
function countBy(rows, selector) {
  return rows.reduce((result, row) => {
    const key = selector(row);
    result[key] = (result[key] ?? 0) + 1;
    return result;
  }, {});
}
function workCount(rows) {
  return new Set(rows.map(row => row.provenance.workId)).size;
}
function qualityGate(metrics, byLanguageVariant) {
  const failures = [];
  const scopes = [["global", metrics], ...Object.entries(byLanguageVariant)];
  for (const [scope, taskMetrics] of scopes) for (const [task, result] of Object.entries(taskMetrics)) {
    const majority = Math.max(...Object.values(result.byLabel).map(value => value.support)) /
      Math.max(1, result.examples);
    if (result.accuracy <= majority) failures.push(scope + "/" + task + ": no supera baseline de clase mayoritaria");
    for (const [label, value] of Object.entries(result.byLabel)) {
      if (value.support > 0 && value.truePositive === 0) {
        failures.push(scope + "/" + task + "/" + label + ": recall positivo cero");
      }
    }
  }
  return Object.freeze({ passed: failures.length === 0, failures: Object.freeze(failures) });
}

/**
 * Train/evaluate a directed relation model from an Area 2 private JSONL package.
 * Raw examples and model weights remain outside the repository.
 */
export async function trainNarrativeRelationsFromPrivatePackage({
  inputPath,
  outputDirectory,
  root = repositoryRoot,
  config = {}
}) {
  const canonicalInput = await resolvePrivateNarrativeCorpusFile(inputPath, root, MAX_PACKAGE_BYTES);
  const bytes = await readFile(canonicalInput);
  const raw = new TextDecoder("utf-8", { fatal: true }).decode(bytes);
  const lines = raw.split(/\r?\n/u);
  if (lines.at(-1) === "") lines.pop();
  invariant(lines.length > 0 && lines.length <= 100_000 && lines.every(line => line.trim().length > 0),
    "El paquete de pares está vacío, supera 100.000 filas o contiene líneas vacías.");
  const rows = lines.map((line, index) => {
    try { return JSON.parse(line); }
    catch { throw new SyntaxError("JSONL de pares inválido en la línea " + (index + 1) + "."); }
  });
  const training = rows.filter(row => row.provenance?.split === "train");
  const calibration = rows.filter(row => row.provenance?.split === "calibration");
  const evaluation = rows.filter(row => row.provenance?.split === "test");
  invariant(training.length > 0 && calibration.length > 0 && evaluation.length > 0,
    "El paquete debe incluir train, calibration y test por obra.");
  for (const task of NARRATIVE_NEURAL_RELATION_TASKS) {
    invariant(training.some(row => row.task === task) &&
      calibration.some(row => row.task === task) && evaluation.some(row => row.task === task),
      "Falta cobertura de " + task + " en una de las tres particiones.");
  }
  const output = await preparePrivateNarrativeArtifactDirectory(outputDirectory, root);
  const engine = NarrativeNeuralRelationPairEngine.train(training, config);
  const calibrationMetrics = engine.evaluate(calibration, "calibration");
  const evaluationMetrics = engine.evaluate(evaluation, "evaluation");
  const calibrationByLanguageVariant = engine.evaluateByLanguageVariant(calibration, "calibration");
  const evaluationByLanguageVariant = engine.evaluateByLanguageVariant(evaluation, "evaluation");
  const gate = qualityGate(evaluationMetrics, evaluationByLanguageVariant);
  const report = {
    schemaVersion: "1.0.0",
    modelVersion: engine.exportArtifact().version,
    inputSha256: createHash("sha256").update(bytes).digest("hex"),
    examples: rows.length,
    examplesBySplit: {
      train: training.length, calibration: calibration.length, test: evaluation.length
    },
    worksBySplit: {
      train: workCount(training), calibration: workCount(calibration), test: workCount(evaluation)
    },
    examplesByTask: countBy(rows, row => row.task),
    examplesByLanguageVariant: countBy(rows, row => row.language + "/" + row.variant),
    trainingProvenance: countBy(training, row => row.provenance.origin + ":" + row.provenance.sourceId),
    calibrationByTask: calibrationMetrics,
    evaluationByTask: evaluationMetrics,
    calibrationByLanguageVariant,
    evaluationByLanguageVariant,
    qualityGate: gate,
    rawTextPublished: false,
    checkpointPublic: false,
    limitations: [
      "El informe contiene métricas agregadas; no contiene textos, IDs de obra ni anotaciones fuente.",
      "Un resultado de pares no demuestra comprensión de narraciones completas.",
      "El gate requiere recall positivo no nulo para cada clase observada y superar el baseline mayoritario por tarea.",
      "La competencia 30/97 exige soporte y evaluación independiente en cada par idioma/variante."
    ]
  };
  const checkpointPath = resolve(output, "comprension30-relation-pair-checkpoint.json");
  const reportPath = resolve(output, "comprension30-relation-pair-report.json");
  await writeFile(checkpointPath, JSON.stringify(engine.exportArtifact()), { mode: 0o600, flag: "wx" });
  await writeFile(reportPath, JSON.stringify(report, null, 2), { mode: 0o600, flag: "wx" });
  await chmod(checkpointPath, 0o600);
  await chmod(reportPath, 0o600);
  return Object.freeze({
    status: gate.passed ? "trained-quality-gate-passed" : "trained-quality-gate-failed",
    checkpointPath, reportPath, report
  });
}

if (process.argv[1] && import.meta.url === pathToFileURL(resolve(process.argv[1])).href) {
  const result = await trainNarrativeRelationsFromPrivatePackage({
    inputPath: process.env.COMPRENSION30_RELATION_PAIR_PACKAGE,
    outputDirectory: process.env.COMPRENSION30_PRIVATE_ARTIFACT_DIR
  });
  process.stdout.write(JSON.stringify({
    status: result.status,
    checkpointPath: result.checkpointPath,
    reportPath: result.reportPath,
    qualityGate: result.report.qualityGate
  }) + "\n");
  if (!result.report.qualityGate.passed) process.exitCode = 2;
}
