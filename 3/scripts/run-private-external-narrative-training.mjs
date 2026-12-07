#!/usr/bin/env node
import { mkdir, mkdtemp, realpath, stat, chmod, rm, readFile, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { preparePrivateWeakPackage } from "./prepare-narrative-neural-weak-external-package.mjs";
import { runNarrativeExternalSequenceTraining } from "./train-narrative-neural-sequence-from-external-package.mjs";
import { validateNarrativeNeuralRightsReviewedExternalPackage } from "../dist/index.js";

const REPO_ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../..");
const MAX_PRIVATE_FRAGMENT_BYTES = 512 * 1024 * 1024;

async function assertOutsideRepository(filename, label) {
  const absolute = path.resolve(filename);
  const repositoryRealPath = await realpath(REPO_ROOT);
  let ancestor = path.dirname(absolute);
  let canonicalTarget;
  while (true) {
    try {
      const realAncestor = await realpath(ancestor);
      canonicalTarget = path.resolve(realAncestor, path.relative(ancestor, absolute));
      break;
    } catch (error) {
      if (error?.code !== "ENOENT") throw error;
      const parent = path.dirname(ancestor);
      if (parent === ancestor) throw error;
      ancestor = parent;
    }
  }
  const relative = path.relative(repositoryRealPath, canonicalTarget);
  const inside = relative === "" || (relative !== ".." &&
    !relative.startsWith(".." + path.sep) && !path.isAbsolute(relative));
  if (inside) throw new TypeError(label + " debe permanecer fuera del repositorio público.");
  return absolute;
}

function overlaps(left, right) {
  const relative = path.relative(left, right);
  const reverse = path.relative(right, left);
  const leftContainsRight = relative === "" || (relative !== ".." &&
    !relative.startsWith(".." + path.sep) && !path.isAbsolute(relative));
  const rightContainsLeft = reverse === "" || (reverse !== ".." &&
    !reverse.startsWith(".." + path.sep) && !path.isAbsolute(reverse));
  return leftContainsRight || rightContainsLeft;
}

const REQUIRED_TASKS = ["character", "memory", "event", "dialogue", "reference", "temporal", "causal", "coherence"];

async function validateHumanReviewedExternalExamples(inputPath) {
  const raw = await readFile(inputPath, "utf8");
  const lines = raw.split(/\r?\n/u).filter(line => line.trim());
  if (lines.length < 1 || lines.length > 100_000) {
    throw new RangeError("examples.jsonl debe contener entre 1 y 100.000 ejemplos.");
  }
  const rows = lines.map((line, index) => {
    try { return JSON.parse(line); }
    catch { throw new SyntaxError("JSONL de ejemplos revisados inválido en línea " + (index + 1) + "."); }
  });
  const examples = validateNarrativeNeuralRightsReviewedExternalPackage(rows);
  const workSplits = new Map();
  const workSequences = new Map();
  const worksBySplit = { train: new Set(), calibration: new Set(), test: new Set() };
  const annotationCounts = {
    train: { weak: 0, sourceAnnotation: 0 },
    calibration: { weak: 0, sourceAnnotation: 0 },
    test: { weak: 0, sourceAnnotation: 0 }
  };
  for (const example of examples) {
    const { split, workId } = example.provenance;
    const previous = workSplits.get(workId);
    if (previous && previous !== split) {
      throw new TypeError("Una misma obra no puede aparecer en particiones distintas: " + workId + ".");
    }
    workSplits.set(workId, split);
    worksBySplit[split].add(workId);
    const sequences = workSequences.get(workId) ?? new Set();
    sequences.add(example.continuity.sequenceIndex);
    workSequences.set(workId, sequences);
    const status = example.annotationProvenance.status;
    if (status === "weak") annotationCounts[split].weak += 1;
    else annotationCounts[split].sourceAnnotation += 1;
  }
  for (const [workId, sequences] of workSequences) {
    if (sequences.size < 2) {
      throw new TypeError("Cada obra del paquete revisado requiere al menos dos capítulos ordenados: " + workId + ".");
    }
  }
  if (worksBySplit.train.size < 8 || worksBySplit.calibration.size < 2 || worksBySplit.test.size < 2) {
    throw new RangeError("El paquete revisado requiere 8 obras train, 2 calibration y 2 test.");
  }
  for (const split of ["calibration", "test"]) {
    const subset = examples.filter(example => example.provenance.split === split);
    if (subset.length === 0 || subset.some(example => example.annotationProvenance.status !== "source-annotation")) {
      throw new TypeError(split + " debe contener exclusivamente anotaciones humanas/source-annotation.");
    }
    for (const task of REQUIRED_TASKS) {
      if (!subset.some(example => example.task === task)) {
        throw new TypeError(split + " carece de anotaciones revisadas para la tarea " + task + ".");
      }
    }
  }
  const sourceFragments = new Set(examples.map(example =>
    JSON.stringify([example.provenance.sourceId, example.provenance.workId, example.continuity.sequenceIndex, example.continuity.sequenceOffset ?? null])
  )).size;
  return Object.freeze({
    examples,
    report: Object.freeze({
      status: "human-reviewed-calibration-test",
      examples: examples.length,
      sourceFragments,
      workCount: workSplits.size,
      worksBySplit: Object.freeze({
        train: worksBySplit.train.size, calibration: worksBySplit.calibration.size, test: worksBySplit.test.size
      }),
      annotationCounts: Object.freeze({
        train: Object.freeze(annotationCounts.train),
        calibration: Object.freeze(annotationCounts.calibration),
        test: Object.freeze(annotationCounts.test)
      }),
      goldCalibrationExamples: annotationCounts.calibration.sourceAnnotation,
      goldTestExamples: annotationCounts.test.sourceAnnotation,
      weakTrainExamples: annotationCounts.train.weak,
      rawTextPersistedByReport: false
    })
  });
}

export async function runPrivateExternalNarrativeTraining({
  corpusDir, outputDir, runId, generatedAt, config = {}, inputKind = "weak-fragments"
}) {
  if (![corpusDir, outputDir].every(value => typeof value === "string" && value.trim())) {
    throw new TypeError("Se requieren los montajes privados COMPRENSION30_PRIVATE_CORPUS_DIR y COMPRENSION30_PRIVATE_OUTPUT_DIR.");
  }
  const corpusMount = await assertOutsideRepository(corpusDir, "El montaje de corpus");
  const outputMount = await assertOutsideRepository(outputDir, "El montaje de resultados");
  await mkdir(outputMount, { recursive: true, mode: 0o700 });
  await chmod(outputMount, 0o700);
  const privateCorpusDir = await assertOutsideRepository(await realpath(corpusMount), "El montaje real de corpus");
  const privateOutputDir = await assertOutsideRepository(await realpath(outputMount), "El montaje real de resultados");
  if (overlaps(privateCorpusDir, privateOutputDir)) {
    throw new TypeError("Los montajes privados de entrada y salida no pueden coincidir ni contenerse entre sí.");
  }

  if (inputKind !== "weak-fragments" && inputKind !== "reviewed-examples") {
    throw new TypeError("inputKind debe ser weak-fragments o reviewed-examples.");
  }
  const inputFileName = inputKind === "reviewed-examples" ? "examples.jsonl" : "fragments.jsonl";
  const inputPath = await assertOutsideRepository(
    await realpath(path.join(privateCorpusDir, inputFileName)), "El paquete real de entrada"
  );
  const inputRelative = path.relative(privateCorpusDir, inputPath);
  if (inputRelative === ".." || inputRelative.startsWith(".." + path.sep) || path.isAbsolute(inputRelative)) {
    throw new TypeError(inputFileName + " debe resolverse dentro del montaje privado de corpus.");
  }
  const inputStat = await stat(inputPath);
  if (!inputStat.isFile() || inputStat.size < 2 || inputStat.size > MAX_PRIVATE_FRAGMENT_BYTES) {
    throw new RangeError(inputFileName + " debe ser un archivo privado de hasta 512 MiB.");
  }
  if ((inputStat.mode & 0o077) !== 0) {
    throw new TypeError(inputFileName + " debe tener permisos privados (sin acceso para grupo u otros).");
  }

  const id = runId ?? ("run-" + new Date().toISOString().replace(/[:.]/gu, "-"));
  if (typeof id !== "string" || !/^[A-Za-z0-9][A-Za-z0-9._-]{0,79}$/u.test(id)) {
    throw new TypeError("runId contiene caracteres no admitidos.");
  }
  const date = generatedAt ?? new Date().toISOString().slice(0, 10);
  const prefix = "comprension30-" + id;
  const checkpointPath = path.join(privateOutputDir, prefix + "-sequence-model.json");
  const trainingReportPath = path.join(privateOutputDir, prefix + "-sequence-training-report.json");
  if (inputKind === "reviewed-examples") {
    const reviewed = await validateHumanReviewedExternalExamples(inputPath);
    const reviewedReportPath = path.join(privateOutputDir, prefix + "-human-review-report.json");
    await writeFile(reviewedReportPath, JSON.stringify(reviewed.report, null, 2) + "\n", {
      encoding: "utf8", mode: 0o600, flag: "wx"
    });
    const trained = await runNarrativeExternalSequenceTraining({
      inputPath, checkpointPath, reportPath: trainingReportPath, config
    });
    return Object.freeze({
      status: "private-external-narrative-training-completed",
      runId: id,
      sourceFragments: reviewed.report.sourceFragments,
      examples: reviewed.report.examples,
      sourceCount: trained.sourceCount,
      workCount: trained.workCount,
      languages: trained.languages ?? [],
      variants: trained.variants ?? [],
      labelQuality: "human-source-annotations-in-calibration-and-test",
      goldCalibrationExamples: reviewed.report.goldCalibrationExamples,
      goldTestExamples: reviewed.report.goldTestExamples,
      weakTrainExamples: reviewed.report.weakTrainExamples,
      productionEligible: false,
      weakPackagePersisted: false,
      files: Object.freeze({
        weakPackage: "not-generated",
        labelReport: path.basename(reviewedReportPath),
        weakReport: path.basename(reviewedReportPath),
        checkpoint: path.basename(checkpointPath),
        trainingReport: path.basename(trainingReportPath)
      })
    });
  }
  const temporaryWeakDir = await mkdtemp(path.join(tmpdir(), "comprension30-weak-" + id + "-"));
  await chmod(temporaryWeakDir, 0o700);
  try {
    const privateWeakDir = await assertOutsideRepository(await realpath(temporaryWeakDir), "El paquete débil temporal");
    if (overlaps(privateCorpusDir, privateWeakDir) || overlaps(privateOutputDir, privateWeakDir)) {
      throw new TypeError("El paquete débil temporal debe permanecer separado de corpus y resultados.");
    }
    const weakPackagePath = path.join(privateWeakDir, prefix + "-weak-examples.jsonl");
    const weakReportPath = path.join(privateOutputDir, prefix + "-weak-report.json");
    const weak = await preparePrivateWeakPackage(inputPath, weakPackagePath, weakReportPath, date);
    const trained = await runNarrativeExternalSequenceTraining({
      inputPath: weakPackagePath,
      checkpointPath,
      reportPath: trainingReportPath,
      config
    });
    return Object.freeze({
      status: "private-external-narrative-training-completed",
      runId: id,
      sourceFragments: weak.sourceFragments,
      examples: weak.examples,
      sourceCount: trained.sourceCount,
      workCount: trained.workCount,
      languages: trained.languages ?? [],
      variants: trained.variants ?? [],
      labelQuality: weak.labelQuality,
      productionEligible: false,
      weakPackagePersisted: false,
      files: Object.freeze({
        weakPackage: "deleted-after-training",
        labelReport: path.basename(weakReportPath),
        weakReport: path.basename(weakReportPath),
        checkpoint: path.basename(checkpointPath),
        trainingReport: path.basename(trainingReportPath)
      })
    });
  } finally {
    await rm(temporaryWeakDir, { recursive: true, force: true });
  }
}

const invoked = process.argv[1] ? pathToFileURL(path.resolve(process.argv[1])).href : "";
if (invoked && import.meta.url === invoked) {
  try {
    const config = process.env.COMPRENSION30_NEURAL_CONFIG
      ? JSON.parse(process.env.COMPRENSION30_NEURAL_CONFIG)
      : { tokenSize: 24, hiddenSize: 16, maxTokens: 64, epochs: 4, learningRate: 0.025 };
    const result = await runPrivateExternalNarrativeTraining({
      corpusDir: process.env.COMPRENSION30_PRIVATE_CORPUS_DIR,
      outputDir: process.env.COMPRENSION30_PRIVATE_OUTPUT_DIR,
      runId: process.env.COMPRENSION30_PRIVATE_RUN_ID,
      generatedAt: process.env.COMPRENSION30_GENERATED_AT,
      inputKind: process.env.COMPRENSION30_PRIVATE_INPUT_KIND ?? "weak-fragments",
      config
    });
    process.stdout.write(JSON.stringify(result) + "\n");
  } catch (error) {
    process.stderr.write(String(error?.message ?? error) + "\n");
    process.exitCode = 1;
  }
}
