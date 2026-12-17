#!/usr/bin/env node
import { mkdir, readFile, rename, rm, writeFile } from "node:fs/promises";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { evaluateNarrativeSupervisionPredictions } from "../dist/index.js";
import { loadArea2SourceCorpusTargetCatalog } from "./source-corpus-target-catalog.mjs";

function parseArguments(argv) {
  const result = {};
  for (let index = 0; index < argv.length; index += 1) {
    const argument = argv[index];
    if (argument === "--help" || argument === "-h") {
      result.help = true;
      continue;
    }
    if (!["--records", "--predictions", "--report"].includes(argument)) {
      throw new Error("Argumento no reconocido: " + argument);
    }
    const value = argv[index + 1];
    if (!value || value.startsWith("--")) throw new Error("Falta el valor de " + argument + ".");
    result[argument.slice(2)] = value;
    index += 1;
  }
  return result;
}

async function readJsonl(path, label) {
  const raw = await readFile(resolve(path), "utf8");
  const lines = raw.split(/\r?\n/u);
  if (lines.at(-1) === "") lines.pop();
  if (lines.length === 0 || lines.some(line => line.trim().length === 0)) {
    throw new Error(label + " JSONL está vacío o contiene líneas en blanco.");
  }
  return lines.map((line, index) => {
    try {
      return JSON.parse(line);
    } catch {
      throw new SyntaxError(label + " JSON inválido en la línea " + (index + 1) + ".");
    }
  });
}

async function writePrivateReport(path, report) {
  const target = resolve(path);
  await mkdir(dirname(target), { recursive: true });
  const temporary = target + ".tmp-" + process.pid;
  try {
    await writeFile(temporary, JSON.stringify(report, null, 2) + "\n", {
      encoding: "utf8", mode: 0o600, flag: "wx"
    });
    await rename(temporary, target);
  } catch (error) {
    await rm(temporary, { force: true }).catch(() => {});
    throw error;
  }
  return target;
}

async function main() {
  const args = parseArguments(process.argv.slice(2));
  if (args.help) {
    process.stdout.write("Uso: npm run evaluate:narrative-supervision -- --records test.jsonl --predictions predictions.jsonl --report metrics.json\n");
    return;
  }
  if (!args.records || !args.predictions || !args.report) {
    throw new Error("Se requieren --records, --predictions y --report.");
  }
  const recordsPath = resolve(args.records);
  const predictionsPath = resolve(args.predictions);
  const reportPath = resolve(args.report);
  if (new Set([recordsPath, predictionsPath, reportPath]).size !== 3) {
    throw new Error("Los archivos de entrada y salida deben usar rutas distintas.");
  }
  const records = await readJsonl(recordsPath, "Records");
  const predictions = await readJsonl(predictionsPath, "Predictions");
  const targetCatalog = await loadArea2SourceCorpusTargetCatalog();
  const expectedVariantTags = targetCatalog.targets.map(target => target.languageTag);
  const report = evaluateNarrativeSupervisionPredictions(records, predictions, { expectedVariantTags });
  const outputPath = await writePrivateReport(reportPath, report);
  process.stdout.write(JSON.stringify({
    outputPath,
    evaluationSplit: report.evaluationSplit,
    storyCount: report.storyCount,
    documentCount: report.documentCount,
    questionCount: report.questionCount,
    targetLanguageCount: report.targetLanguageCount,
    observedLanguageCount: report.observedLanguageCount,
    languageCoverage: report.languageCoverage,
    missingLanguages: report.missingLanguages,
    targetVariantCount: report.targetVariantCount,
    observedVariantCount: report.observedVariantCount,
    variantCoverage: report.variantCoverage,
    missingVariants: report.missingVariants,
    metrics: report.metrics,
    languages: Object.keys(report.byLanguage).length,
    variants: Object.keys(report.byVariant).length,
    tasks: Object.keys(report.byTask).length
  }) + "\n");
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  main().catch(error => {
    process.stderr.write((error instanceof Error ? error.message : String(error)) + "\n");
    process.exitCode = 1;
  });
}
