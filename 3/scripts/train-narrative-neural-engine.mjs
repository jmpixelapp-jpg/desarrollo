import { chmod, readFile, writeFile } from "node:fs/promises";
import { dirname, isAbsolute, relative, resolve, sep } from "node:path";
import { fileURLToPath } from "node:url";
import { NarrativeNeuralEngine } from "../dist/narrative-neural-engine.js";

function usage() {
  throw new Error("Uso: node scripts/train-narrative-neural-engine.mjs <train.jsonl> <test.jsonl> <checkpoint-privado.json> [epochs]");
}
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
  if (insideRepository) {
    throw new Error("El checkpoint debe guardarse fuera de todo el repositorio para evitar versionar pesos privados.");
  }
  if (isAbsolute(path) && !absolute.startsWith("/tmp/") && !absolute.startsWith("/var/tmp/")) {
    throw new Error("Para una ruta absoluta, use un directorio temporal privado (/tmp o /var/tmp).");
  }
  return absolute;
}
async function main() {
  const [, , trainPath, testPath, outputPath, epochsArg] = process.argv;
  if (!trainPath || !testPath || !outputPath) usage();
  const epochs = epochsArg === undefined ? 24 : Number(epochsArg);
  if (!Number.isSafeInteger(epochs) || epochs < 1 || epochs > 500) {
    throw new Error("epochs debe ser un entero entre 1 y 500.");
  }
  const checkpointPath = assertPrivateOutput(outputPath);
  const [trainText, testText] = await Promise.all([
    readFile(resolve(trainPath), "utf8"), readFile(resolve(testPath), "utf8")
  ]);
  const training = parseJsonl(trainText, "train.jsonl");
  const testing = parseJsonl(testText, "test.jsonl");
  const requiredTasks = ["character", "memory", "event", "dialogue", "reference", "temporal", "causal", "coherence"];
  for (const task of requiredTasks) {
    const taskExamples = training.filter(example => example.task === task);
    if (new Set(taskExamples.map(example => example.label)).size < 2) {
      throw new Error("Entrenamiento multitarea incompleto: " + task + " necesita al menos dos etiquetas.");
    }
    if (!testing.some(example => example.task === task)) {
      throw new Error("Holdout incompleto: falta evaluación para " + task + ".");
    }
  }
  const trainingIds = new Set(training.map(example => example.id));
  const trainingWorks = new Set(training.map(example => example.provenance?.workId));
  for (const example of testing) {
    if (trainingIds.has(example.id)) throw new Error("Fuga de evaluación: ID de ejemplo repetido entre train y test.");
    if (trainingWorks.has(example.provenance?.workId)) {
      throw new Error("Fuga de evaluación: una misma obra aparece en train y test; separar por workId.");
    }
  }
  // Do not print or persist source text; only model weights and aggregate metrics leave memory.
  const engine = NarrativeNeuralEngine.train(training, { epochs });
  const evaluation = engine.evaluate(testing);
  const artifact = JSON.stringify(engine.exportArtifact());
  await writeFile(checkpointPath, artifact, { encoding: "utf8", mode: 0o600, flag: "wx" });
  await chmod(checkpointPath, 0o600);
  const metricsPath = checkpointPath.replace(/\.json$/u, "") + ".metrics.json";
  const metrics = {
    architecture: engine.exportArtifact().architecture,
    modelVersion: engine.exportArtifact().version,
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
