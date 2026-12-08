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
import { TARGET_CORPUS_VARIANT_TAGS_BY_LANGUAGE } from "../dist/multilingual-corpus-target-variants.js";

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
function classWorkSupport(rows, scopeOf = () => "global") {
  const scopes = new Map();
  for (const row of rows) {
    const scope = scopeOf(row);
    const tasks = scopes.get(scope) ?? new Map();
    const labels = tasks.get(row.task) ?? new Map();
    const works = labels.get(row.relationLabel) ?? new Set();
    works.add(row.provenance.workId);
    labels.set(row.relationLabel, works);
    tasks.set(row.task, labels);
    scopes.set(scope, tasks);
  }
  return Object.fromEntries([...scopes.entries()].map(([scope, tasks]) => [
    scope, Object.fromEntries([...tasks.entries()].map(([task, labels]) => [
      task, Object.fromEntries([...labels.entries()].map(([label, works]) => [label, works.size]))
    ]))
  ]));
}
function assertSplitIsolation(splits) {
  const workSplit = new Map();
  const ids = new Set();
  for (const [split, rows] of Object.entries(splits)) for (const row of rows) {
    invariant(typeof row.id === "string" && row.id.trim().length > 0 && !ids.has(row.id),
      "ID de par vacío o duplicado entre particiones.");
    ids.add(row.id);
    invariant(typeof row.provenance?.workId === "string" && row.provenance.workId.trim().length > 0,
      "Cada par requiere un ID privado de obra para particionar por historia completa.");
    const prior = workSplit.get(row.provenance.workId);
    invariant(prior === undefined || prior === split,
      "Fuga de obra entre particiones " + prior + "/" + split + ": " + row.provenance.workId);
    workSplit.set(row.provenance.workId, split);
  }
}
function assertClassWorkSupport(rows, split, minimumWorks = 2) {
  const support = classWorkSupport(rows).global ?? {};
  for (const task of NARRATIVE_NEURAL_RELATION_TASKS) {
    const labels = support[task] ?? {};
    invariant(Object.keys(labels).length >= 2, "La partición " + split + " necesita al menos dos clases en " + task + ".");
    for (const [label, works] of Object.entries(labels)) {
      invariant(works >= minimumWorks,
        "La clase " + task + "/" + label + " requiere al menos " + minimumWorks + " obras independientes en " + split + ".");
    }
  }
}
function assertMatchingClasses(training, rows, split) {
  for (const task of NARRATIVE_NEURAL_RELATION_TASKS) {
    const expected = [...new Set(training.filter(row => row.task === task).map(row => row.relationLabel))].sort();
    const actual = [...new Set(rows.filter(row => row.task === task).map(row => row.relationLabel))].sort();
    invariant(JSON.stringify(actual) === JSON.stringify(expected),
      "La partición " + split + " no cubre exactamente las clases de " + task + ".");
  }
}

/**
 * Audita el catálogo completo, no solo las variantes que casualmente aparecen
 * en el paquete. Cada tarea/clase necesita evidencia de dos obras distintas
 * en cada variante y partición; una variante ausente nunca se cuenta como OK.
 */
export function auditTargetLocaleCoverage(rows, split, minimumWorks = 2) {
  invariant(Array.isArray(rows) && Number.isSafeInteger(minimumWorks) && minimumWorks >= 2,
    "Filas o soporte mínimo de cobertura inválidos.");
  const expected = Object.entries(TARGET_CORPUS_VARIANT_TAGS_BY_LANGUAGE)
    .flatMap(([language, variants]) => variants.map(variant => language + "/" + variant));
  const present = new Set(rows.map(row => row.language + "/" + row.variant));
  const failures = [];
  // The approved project target is 97. The current checked-in snapshot is
  // independently counted; never silently redefine the target to match it.
  if (expected.length !== 97) {
    failures.push("El catálogo de Área 3 contiene " + expected.length +
      " variantes, pero el objetivo aprobado exige 97; reconciliar manifiesto antes de entrenar.");
  }
  for (const locale of expected) {
    const [language, variant] = locale.split("/");
    const localeRows = rows.filter(row => row.language === language && row.variant === variant);
    if (localeRows.length === 0) {
      failures.push(locale + ": variante ausente en " + split);
      continue;
    }
    for (const task of NARRATIVE_NEURAL_RELATION_TASKS) {
      const taskRows = localeRows.filter(row => row.task === task);
      const labels = new Map();
      for (const row of taskRows) {
        const works = labels.get(row.relationLabel) ?? new Set();
        works.add(row.provenance.workId);
        labels.set(row.relationLabel, works);
      }
      if (labels.size < 2) {
        failures.push(locale + "/" + task + ": faltan clases en " + split);
        continue;
      }
      for (const [label, works] of labels) {
        if (works.size < minimumWorks) {
          failures.push(locale + "/" + task + "/" + label +
            ": soporte de " + works.size + " obras; se requieren " + minimumWorks + " en " + split);
        }
      }
    }
  }
  return Object.freeze({
    expectedLocaleVariants: 97,
    catalogLocaleVariants: expected.length,
    presentLocaleVariants: expected.filter(locale => present.has(locale)).length,
    complete: failures.length === 0,
    failures: Object.freeze(failures)
  });
}
function qualityGate(metrics, byLanguageVariant, workSupportByLanguageVariant, minimumClassRecall = 0.5) {
  invariant(Number.isFinite(minimumClassRecall) && minimumClassRecall > 0 && minimumClassRecall <= 1,
    "El recall mínimo por clase debe estar entre 0 y 1.");
  const failures = [];
  const scopes = [["global", metrics, workSupportByLanguageVariant.global ?? {}],
    ...Object.entries(byLanguageVariant).map(([scope, value]) =>
      [scope, value, workSupportByLanguageVariant[scope] ?? {}])];
  for (const [scope, taskMetrics, workSupport] of scopes) for (const [task, result] of Object.entries(taskMetrics)) {
    const majority = Math.max(...Object.values(result.byLabel).map(value => value.support)) /
      Math.max(1, result.examples);
    if (result.accuracy <= majority) failures.push(scope + "/" + task + ": no supera baseline de clase mayoritaria");
    for (const [label, value] of Object.entries(result.byLabel)) {
      const independentWorks = workSupport[task]?.[label] ?? 0;
      if (value.support < 2 || independentWorks < 2) {
        failures.push(scope + "/" + task + "/" + label + ": soporte insuficiente; se requieren dos ejemplos de dos obras independientes");
      }
      if (value.support > 0 && value.recall < minimumClassRecall) {
        failures.push(scope + "/" + task + "/" + label + ": recall " +
          value.recall.toFixed(4) + " inferior al mínimo " + minimumClassRecall);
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
  config = {},
  requireCompleteTargetLocaleCoverage = true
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
  assertSplitIsolation({ train: training, calibration, test: evaluation });
  assertClassWorkSupport(training, "train");
  assertClassWorkSupport(calibration, "calibration");
  assertClassWorkSupport(evaluation, "test");
  assertMatchingClasses(training, calibration, "calibration");
  assertMatchingClasses(training, evaluation, "test");
  const targetLocaleCoverage = {
    train: auditTargetLocaleCoverage(training, "train"),
    calibration: auditTargetLocaleCoverage(calibration, "calibration"),
    test: auditTargetLocaleCoverage(evaluation, "test")
  };
  if (requireCompleteTargetLocaleCoverage) {
    for (const [split, coverage] of Object.entries(targetLocaleCoverage)) {
      invariant(coverage.complete,
        "Cobertura objetivo incompleta en " + split + " (" + coverage.presentLocaleVariants +
        "/" + coverage.expectedLocaleVariants + " variantes): " + coverage.failures.slice(0, 12).join("; "));
    }
  }
  const output = await preparePrivateNarrativeArtifactDirectory(outputDirectory, root);
  const engine = NarrativeNeuralRelationPairEngine.train(training, config);
  const calibrationMetrics = engine.evaluate(calibration, "calibration");
  const evaluationMetrics = engine.evaluate(evaluation, "evaluation");
  const calibrationByLanguageVariant = engine.evaluateByLanguageVariant(calibration, "calibration");
  const evaluationByLanguageVariant = engine.evaluateByLanguageVariant(evaluation, "evaluation");
  const evaluationWorkSupportByLanguageVariant = classWorkSupport(
    evaluation, row => row.language + "/" + row.variant
  );
  const minimumClassRecall = 0.5;
  const gate = qualityGate(evaluationMetrics, evaluationByLanguageVariant, {
    global: classWorkSupport(evaluation).global ?? {},
    ...evaluationWorkSupportByLanguageVariant
  }, minimumClassRecall);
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
    targetLocaleCoverage,
    trainingProvenance: countBy(training, row => row.provenance.origin + ":" + row.provenance.sourceId),
    calibrationByTask: calibrationMetrics,
    evaluationByTask: evaluationMetrics,
    calibrationByLanguageVariant,
    evaluationByLanguageVariant,
    evaluationWorkSupportByLanguageVariant,
    qualityGate: gate,
    qualityGateMinimumClassRecall: minimumClassRecall,
    rawTextPublished: false,
    checkpointPublic: false,
    limitations: [
      "El informe contiene métricas agregadas; no contiene textos, IDs de obra ni anotaciones fuente.",
      "Un resultado de pares no demuestra comprensión de narraciones completas.",
      "El gate exige dos ejemplos de al menos dos obras independientes por clase en evaluación global y por idioma/variante, recall positivo no nulo y superar el baseline mayoritario.",
      "Train, calibration y test deben estar aislados por obra completa; cada clase debe aparecer en al menos dos obras por partición.",
      "La competencia 30/97 exige soporte de dos obras independientes por clase, tarea y variante en train, calibration y test; variantes ausentes bloquean el entrenamiento evaluable.",
      "La cobertura de catálogo no acredita competencia: cada una de las 97 variantes debe superar por separado el gate de las ocho tareas."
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
