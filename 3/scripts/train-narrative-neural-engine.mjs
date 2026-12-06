import { chmod, readFile, writeFile } from "node:fs/promises";
import { dirname, isAbsolute, relative, resolve, sep } from "node:path";
import { fileURLToPath } from "node:url";
import { NarrativeNeuralEngine } from "../dist/narrative-neural-engine.js";

const REQUIRED_TASKS = ["character", "memory", "event", "dialogue", "reference", "temporal", "causal", "coherence"];

function parseJsonl(content, label) {
  const rows = content.split(/\r?\n/u).filter(line => line.trim().length > 0);
  if (rows.length === 0) throw new Error(label + " no contiene ejemplos.");
  return rows.map((line, index) => {
    try { return JSON.parse(line); }
    catch { throw new Error(label + " contiene JSON inválido en la línea " + (index + 1) + "."); }
  });
}
function assertPrivateOutput(path) {
  const absolute = resolve(path);
  const repositoryRoot = resolve(dirname(fileURLToPath(import.meta.url)), "../..");
  const rel = relative(repositoryRoot, absolute);
  const insideRepository = rel === "" || (!rel.startsWith(".." + sep) && rel !== ".." && !isAbsolute(rel));
  if (insideRepository) throw new Error("El checkpoint debe guardarse fuera de todo el repositorio.");
  if (isAbsolute(path) && !absolute.startsWith("/tmp/") && !absolute.startsWith("/var/tmp/")) {
    throw new Error("Para una ruta absoluta, use un directorio privado /tmp o /var/tmp.");
  }
  return absolute;
}
function validateCoverage(training, testing) {
  for (const task of REQUIRED_TASKS) {
    const rows = training.filter(example => example.task === task);
    if (new Set(rows.map(example => example.label)).size < 2) {
      throw new Error("Entrenamiento multitarea incompleto: " + task + " necesita al menos dos etiquetas reales.");
    }
    if (!testing.some(example => example.task === task)) {
      throw new Error("Holdout incompleto: falta evaluación para " + task + ".");
    }
  }
  const trainingIds = new Set(training.map(example => example.id));
  const trainingWorks = new Set(training.map(example => example.provenance?.workId));
  if (trainingWorks.has(undefined) || trainingIds.has(undefined)) {
    throw new Error("Cada ejemplo necesita ID y provenance.workId.");
  }
  for (const example of testing) {
    if (trainingIds.has(example.id)) throw new Error("Fuga de evaluación: ID repetido entre train y test.");
    if (!example.provenance?.workId || trainingWorks.has(example.provenance.workId)) {
      throw new Error("Fuga de evaluación: separar las obras por workId.");
    }
  }
}
async function main() {
  const [, , trainPath, testPath, outputPath, epochsArg] = process.argv;
  if (!trainPath || !testPath || !outputPath) {
    throw new Error("Uso: npm run neural:train -- <train.jsonl> <test.jsonl> </tmp/checkpoint.json> [epochs]");
  }
  const epochs = epochsArg === undefined ? 24 : Number(epochsArg);
  if (!Number.isSafeInteger(epochs) || epochs < 1 || epochs > 500) throw new Error("epochs debe estar entre 1 y 500.");
  const checkpointPath = assertPrivateOutput(outputPath);
  const [trainText, testText] = await Promise.all([readFile(resolve(trainPath), "utf8"), readFile(resolve(testPath), "utf8")]);
  const training = parseJsonl(trainText, "train.jsonl");
  const testing = parseJsonl(testText, "test.jsonl");
  validateCoverage(training, testing);
  const engine = NarrativeNeuralEngine.train(training, { epochs });
  const evaluation = engine.evaluate(testing);
  const artifact = JSON.stringify(engine.exportArtifact());
  await writeFile(checkpointPath, artifact, { encoding: "utf8", mode: 0o600, flag: "wx" });
  await chmod(checkpointPath, 0o600);
  const metricsPath = checkpointPath.replace(/\.json$/u, "") + ".metrics.json";
  const metrics = {
    architecture: engine.exportArtifact().architecture,
    modelVersion: engine.exportArtifact().version,
    tasks: REQUIRED_TASKS,
    examplesSeen: training.length,
    testExamples: evaluation.examples,
    testAccuracy: evaluation.accuracy,
    testCorrect: evaluation.correct,
    byTask: evaluation.byTask,
    byLanguage: evaluation.byLanguage,
    byVariant: evaluation.byVariant,
    byLanguageVariant: evaluation.byLanguageVariant,
    trainingLanguages: engine.exportArtifact().training.languages,
    trainingVariants: engine.exportArtifact().training.variants,
    trainingProvenanceCounts: engine.exportArtifact().training.provenanceCounts,
    checkpointFile: checkpointPath,
    checkpointContainsSourceText: false
  };
  await writeFile(metricsPath, JSON.stringify(metrics, null, 2), { encoding: "utf8", mode: 0o600, flag: "wx" });
  await chmod(metricsPath, 0o600);
  process.stdout.write(JSON.stringify(metrics) + "\n");
}
main().catch(error => {
  process.stderr.write((error instanceof Error ? error.message : "Error de entrenamiento") + "\n");
  process.exitCode = 1;
});
