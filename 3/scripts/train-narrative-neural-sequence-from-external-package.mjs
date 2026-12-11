import { readFile, writeFile, mkdir, realpath, chmod } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import {
  NarrativeNeuralSequenceEngine,
  NARRATIVE_NEURAL_SEQUENCE_TASKS,
  validateNarrativeNeuralRightsReviewedExternalPackage
} from "../dist/index.js";

const REPO_ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../..");

async function assertOutsideRepository(filename, label) {
  const absolute = path.resolve(filename);
  const repositoryRealPath = await realpath(REPO_ROOT);
  let canonicalTarget;
  try {
    // Resolve an existing file itself, not only its parent, so a symlinked
    // input cannot point back into the repository and bypass the private-path gate.
    canonicalTarget = await realpath(absolute);
  } catch (error) {
    if (error?.code !== "ENOENT") throw error;
    let ancestor = path.dirname(absolute);
    while (true) {
      try {
        const realAncestor = await realpath(ancestor);
        canonicalTarget = path.resolve(realAncestor, path.relative(ancestor, absolute));
        break;
      } catch (ancestorError) {
        if (ancestorError?.code !== "ENOENT") throw ancestorError;
        const parent = path.dirname(ancestor);
        if (parent === ancestor) throw ancestorError;
        ancestor = parent;
      }
    }
  }
  const relative = path.relative(repositoryRealPath, canonicalTarget);
  const insideRepository = relative === "" || (relative !== ".." &&
    !relative.startsWith(".." + path.sep) && !path.isAbsolute(relative));
  if (insideRepository) {
    throw new TypeError(label + " debe quedar fuera del repositorio, incluso a través de enlaces simbólicos.");
  }
  return absolute;
}

export function parseNarrativeExternalPackageJsonl(source) {
  if (typeof source !== "string" || source.length === 0) throw new TypeError("El paquete JSONL está vacío.");
  const lines = source.split(/\r?\n/u);
  if (lines.at(-1) === "") lines.pop();
  const rows = [];
  for (let index = 0; index < lines.length; index += 1) {
    if (!lines[index].trim()) throw new TypeError("Línea vacía en el paquete externo: " + (index + 1) + ".");
    try {
      rows.push(JSON.parse(lines[index]));
    } catch {
      throw new TypeError("JSON inválido en la línea " + (index + 1) + " del paquete externo.");
    }
  }
  return rows;
}

function countTasks(examples, split) {
  const counts = Object.fromEntries(NARRATIVE_NEURAL_SEQUENCE_TASKS.map(task => [task, 0]));
  for (const example of examples) {
    if (example.provenance.split !== split) continue;
    counts[example.task] += 1;
  }
  return counts;
}

function assertAllTasks(counts, split) {
  const missing = NARRATIVE_NEURAL_SEQUENCE_TASKS.filter(task => counts[task] === 0);
  if (missing.length) throw new RangeError("La partición " + split + " no cubre las ocho tareas: " + missing.join(", ") + ".");
}

function assertNarrativeSequences(examples, split) {
  const chaptersByWork = new Map();
  for (const example of examples) {
    const workId = example.provenance.workId;
    const chapters = chaptersByWork.get(workId) ?? new Set();
    chapters.add(example.continuity.sequenceIndex);
    chaptersByWork.set(workId, chapters);
  }
  const incomplete = [...chaptersByWork.entries()]
    .filter(([, chapters]) => chapters.size < 2)
    .map(([workId]) => workId);
  if (incomplete.length) {
    throw new RangeError("La partición " + split + " requiere al menos dos fragmentos ordenados por obra: " + incomplete.join(", ") + ".");
  }
}

function assertTrainingWorkDiversity(examples) {
  const works = new Set(examples.map(example => example.provenance.workId));
  if (works.size < 8) {
    throw new RangeError("El entrenamiento externo requiere al menos ocho obras narrativas distintas.");
  }
  for (const task of NARRATIVE_NEURAL_SEQUENCE_TASKS) {
    const taskWorks = new Set(examples
      .filter(example => example.task === task)
      .map(example => example.provenance.workId));
    if (taskWorks.size < 2) {
      throw new RangeError("La tarea " + task + " requiere ejemplos de al menos dos obras distintas en train.");
    }
  }
}

function assertTrainingClassWorkDiversity(examples) {
  for (const task of NARRATIVE_NEURAL_SEQUENCE_TASKS) {
    const taskRows = examples.filter(example => example.task === task);
    const labels = new Set(taskRows.map(example => example.label));
    for (const label of labels) {
      const works = new Set(taskRows.filter(example => example.label === label)
        .map(example => example.provenance.workId));
      if (works.size < 2) {
        throw new RangeError("La clase " + label + " de " + task +
          " requiere ejemplos de al menos dos obras distintas en train.");
      }
    }
  }
}

function assertEvaluationClassCoverage(examples, training, split) {
  for (const task of NARRATIVE_NEURAL_SEQUENCE_TASKS) {
    const expected = new Set(training.filter(example => example.task === task).map(example => example.label));
    const actualRows = examples.filter(example => example.task === task);
    const actual = new Set(actualRows.map(example => example.label));
    const missing = [...expected].filter(label => !actual.has(label));
    const unexpected = [...actual].filter(label => !expected.has(label));
    if (missing.length || unexpected.length) {
      throw new RangeError("La partición " + split + " no cubre exactamente las clases de " + task +
        "; faltan: " + missing.join(", ") + "; inesperadas: " + unexpected.join(", ") + ".");
    }
  }
}

function assertNoWorkOverlap(left, right, label) {
  const leftWorks = new Set(left.map(example => example.provenance.workId));
  const overlap = [...new Set(right.map(example => example.provenance.workId))]
    .filter(workId => leftWorks.has(workId));
  if (overlap.length) throw new RangeError("Fuga " + label + " por obra: " + overlap.join(", ") + ".");
}

export function trainNarrativeSequenceFromExternalPackage(rows, config = {}) {
  const accepted = validateNarrativeNeuralRightsReviewedExternalPackage(rows);
  const training = accepted.filter(example => example.provenance.split === "train");
  const calibration = accepted.filter(example => example.provenance.split === "calibration");
  const holdout = accepted.filter(example => example.provenance.split === "test");
  if (training.length < 16 || training.length > 25000) {
    throw new RangeError("Se requieren entre 16 y 25.000 ejemplos externos de entrenamiento.");
  }
  if (calibration.length === 0 || calibration.length > 25000) {
    throw new RangeError("Se requiere una partición de calibración independiente de entre 1 y 25.000 ejemplos.");
  }
  if (holdout.length === 0 || holdout.length > 25000) {
    throw new RangeError("Se requiere un holdout externo independiente de entre 1 y 25.000 ejemplos.");
  }
  assertAllTasks(countTasks(training, "train"), "train");
  assertAllTasks(countTasks(calibration, "calibration"), "calibration");
  assertAllTasks(countTasks(holdout, "test"), "test");
  assertEvaluationClassCoverage(calibration, training, "calibration");
  assertEvaluationClassCoverage(holdout, training, "test");
  assertNoWorkOverlap(training, calibration, "train/calibration");
  assertNoWorkOverlap(training, holdout, "train/test");
  assertNoWorkOverlap(calibration, holdout, "calibration/test");
  assertNarrativeSequences(training, "train");
  assertTrainingWorkDiversity(training);
  assertTrainingClassWorkDiversity(training);
  assertNarrativeSequences(calibration, "calibration");
  assertNarrativeSequences(holdout, "test");

  const trainedModel = NarrativeNeuralSequenceEngine.train(training, config);
  const preThresholdCalibrationMetrics = trainedModel.evaluate(calibration, "calibration");
  // Thresholds are meaningful only for the project's explicit signal-present /
  // signal-absent label contract. Generic binary labels must not silently be
  // reinterpreted as positive/negative decisions.
  const supportsSignalThresholdCalibration = NARRATIVE_NEURAL_SEQUENCE_TASKS.every(task => {
    const labels = trainedModel.exportArtifact().heads[task]?.labels ?? [];
    return labels.length === 2 && labels.includes("signal-present") && labels.includes("signal-absent");
  });
  const model = supportsSignalThresholdCalibration
    ? trainedModel.calibrateDecisionThresholds(calibration)
    : trainedModel;
  const calibrationMetrics = model.evaluate(calibration, "calibration");
  const evaluation = model.evaluate(holdout, "test");
  const sourceSummaries = new Map();
  for (const example of accepted) {
    const manifest = example.rightsManifest;
    const key = [example.provenance.sourceId, manifest.provider, manifest.title, manifest.release,
      manifest.textLicenseId, manifest.annotationLicenseId, manifest.jurisdiction].join("|");
    const item = sourceSummaries.get(key) ?? {
      sourceId: example.provenance.sourceId,
      provider: manifest.provider,
      title: manifest.title,
      authorOrRightsholder: manifest.authorOrRightsholder,
      sourceUrl: manifest.sourceUrl,
      rightsEvidenceUrl: example.provenance.rightsEvidenceUrl,
      release: manifest.release,
      retrievedAt: manifest.retrievedAt,
      checksumSha256: manifest.checksumSha256,
      textLicenseId: manifest.textLicenseId,
      annotationLicenseId: manifest.annotationLicenseId,
      annotationMethod: example.annotationProvenance.method,
      annotationReviewerReference: example.annotationProvenance.reviewerReference,
      annotationReviewedAt: example.annotationProvenance.reviewedAt,
      jurisdiction: manifest.jurisdiction,
      permissions: manifest.permissions,
      rightsLayers: manifest.rightsLayers,
      privacyReview: manifest.privacyReview,
      retention: manifest.retention,
      accessControl: manifest.accessControl,
      attributionRequired: manifest.attributionRequired,
      ...(manifest.attributionText ? { attributionText: manifest.attributionText } : {}),
      languages: new Set(),
      variants: new Set(),
      trainExamples: 0,
      calibrationExamples: 0,
      testExamples: 0
    };
    item.languages.add(example.language);
    item.variants.add(example.variant);
    if (example.provenance.split === "train") item.trainExamples += 1;
    if (example.provenance.split === "calibration") item.calibrationExamples += 1;
    if (example.provenance.split === "test") item.testExamples += 1;
    sourceSummaries.set(key, item);
  }
  const sources = [...sourceSummaries.values()].map(item => ({
    ...item,
    languages: [...item.languages].sort(),
    variants: [...item.variants].sort()
  })).sort((a, b) => a.provider < b.provider ? -1 : a.provider > b.provider ? 1 : a.title < b.title ? -1 : 1);

  const report = Object.freeze({
    schemaVersion: "comprension30-external-sequence-training-report-0.1.1",
    architecture: model.exportArtifact().architecture,
    modelVersion: model.exportArtifact().version,
    examples: { total: accepted.length, train: training.length, calibration: calibration.length, test: holdout.length },
    tasks: {
      train: countTasks(training, "train"),
      calibration: countTasks(calibration, "calibration"),
      test: countTasks(holdout, "test")
    },
    languages: [...new Set(accepted.map(item => item.language))].sort(),
    variants: [...new Set(accepted.map(item => item.variant))].sort(),
    sourceCount: sources.length,
    sources,
    training: model.exportArtifact().training,
    calibration: calibrationMetrics,
    preThresholdCalibration: preThresholdCalibrationMetrics,
    decisionThresholdCalibration: {
      applied: supportsSignalThresholdCalibration,
      split: "calibration-only",
      objective: "macro-F1 + balanced accuracy + positive-class F2",
      thresholds: model.exportArtifact().decisionThresholds ?? null,
      metricsAreInSample: true,
      limitation: supportsSignalThresholdCalibration
        ? "El umbral se ajustó con calibración weak/source-annotation; no equivale a gold humano."
        : "No aplicado: las etiquetas no cumplen el contrato signal-present/signal-absent."
    },
    evaluation,
    labelQuality: "external-weak-or-source-annotation-not-project-gold",
    productionEligible: false,
    privacy: {
      rawTextWritten: false,
      checkpointContainsSourceText: false,
      reportContainsSourceText: false,
      corpusFilesCopied: false
    },
    limitations: [
      "Los textos se leen en memoria; el script no copia ni imprime corpus bruto.",
      "Las etiquetas weak/source-annotation no son gold adjudicado del proyecto.",
      "Los umbrales signal-present/signal-absent se ajustan solo con calibración; sus métricas son in-sample y no son evidencia gold.",
      "Las métricas describen exclusivamente las obras y anotaciones del paquete validado.",
      "La cobertura reportada no certifica competencia lingüística de todas las variantes objetivo.",
      "El checkpoint permanece privado y no es elegible para producción sin auditoría adicional."
    ]
  });
  return Object.freeze({ model, report });
}

export async function runNarrativeExternalSequenceTraining({
  inputPath, checkpointPath, reportPath, config = {}
}) {
  if (!inputPath || !checkpointPath || !reportPath) {
    throw new TypeError("Se requieren rutas de entrada JSONL, checkpoint privado e informe privado.");
  }
  const input = await assertOutsideRepository(inputPath, "El paquete externo");
  const checkpoint = await assertOutsideRepository(checkpointPath, "El checkpoint");
  const reportFile = await assertOutsideRepository(reportPath, "El informe");
  if (new Set([input, checkpoint, reportFile]).size !== 3) {
    throw new TypeError("El paquete, checkpoint e informe deben usar rutas distintas.");
  }
  const bytes = await readFile(input);
  const source = new TextDecoder("utf-8", { fatal: true }).decode(bytes);
  const rows = parseNarrativeExternalPackageJsonl(source);
  const trained = trainNarrativeSequenceFromExternalPackage(rows, config);
  const artifactJson = JSON.stringify(trained.model.exportArtifact()) + "\n";
  const reportJson = JSON.stringify(trained.report, null, 2) + "\n";
  await mkdir(path.dirname(checkpoint), { recursive: true, mode: 0o700 });
  await mkdir(path.dirname(reportFile), { recursive: true, mode: 0o700 });
  await chmod(path.dirname(checkpoint), 0o700);
  await chmod(path.dirname(reportFile), 0o700);
  await writeFile(checkpoint, artifactJson, { encoding: "utf8", flag: "wx", mode: 0o600 });
  await writeFile(reportFile, reportJson, { encoding: "utf8", flag: "wx", mode: 0o600 });
  return Object.freeze({
    status: "external-sequence-training-completed",
    checkpointPath: checkpoint,
    reportPath: reportFile,
    examples: trained.report.examples,
    sourceCount: trained.report.sourceCount,
    productionEligible: false
  });
}

const invoked = process.argv[1] ? pathToFileURL(path.resolve(process.argv[1])).href : "";
if (invoked && import.meta.url === invoked) {
  const [inputPath, checkpointPath, reportPath] = process.argv.slice(2);
  if (!inputPath || !checkpointPath || !reportPath) {
    process.stderr.write("Uso: node scripts/train-narrative-neural-sequence-from-external-package.mjs <external-package.jsonl> <private-checkpoint.json> <private-report.json>\n");
    process.exitCode = 2;
  } else {
    try {
      const result = await runNarrativeExternalSequenceTraining({ inputPath, checkpointPath, reportPath });
      process.stdout.write(JSON.stringify(result) + "\n");
    } catch (error) {
      process.stderr.write(String(error?.message ?? error) + "\n");
      process.exitCode = 1;
    }
  }
}
