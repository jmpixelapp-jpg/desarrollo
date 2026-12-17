#!/usr/bin/env node
import { mkdir, readFile, rename, rm, writeFile } from "node:fs/promises";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { createNarrativeSupervisionTrainingFeed } from "../dist/index.js";
import { loadArea2SourceCorpusTargetCatalog } from "./source-corpus-target-catalog.mjs";

function readArguments(argv) {
  const result = {};
  for (let index = 0; index < argv.length; index += 1) {
    const argument = argv[index];
    if (argument === "--help" || argument === "-h") {
      result.help = true;
      continue;
    }
    if (!["--input", "--output", "--report"].includes(argument)) {
      throw new Error("Argumento no reconocido: " + argument);
    }
    const value = argv[index + 1];
    if (!value || value.startsWith("--")) throw new Error("Falta el valor de " + argument + ".");
    result[argument.slice(2)] = value;
    index += 1;
  }
  return result;
}

async function writeAtomically(targetPath, content) {
  const absolutePath = resolve(targetPath);
  await mkdir(dirname(absolutePath), { recursive: true });
  const temporaryPath = absolutePath + ".tmp-" + process.pid;
  try {
    await writeFile(temporaryPath, content, { encoding: "utf8", mode: 0o600, flag: "wx" });
    await rename(temporaryPath, absolutePath);
  } catch (error) {
    await rm(temporaryPath, { force: true }).catch(() => {});
    throw error;
  }
  return absolutePath;
}

async function main() {
  const args = readArguments(process.argv.slice(2));
  if (args.help) {
    process.stdout.write("Uso: npm run prepare:narrative-supervision-feed -- --input records.jsonl --output train.jsonl [--report report.json]\n");
    return;
  }
  if (!args.input || !args.output) {
    throw new Error("Se requieren --input y --output.");
  }
  const inputPath = resolve(args.input);
  const outputPath = resolve(args.output);
  const reportPath = args.report ? resolve(args.report) : null;
  if (inputPath === outputPath || (reportPath && (reportPath === inputPath || reportPath === outputPath))) {
    throw new Error("Entrada, salida y reporte deben usar rutas distintas.");
  }

  const raw = await readFile(inputPath, "utf8");
  const lines = raw.split(/\r?\n/u);
  if (lines.at(-1) === "") lines.pop();
  if (lines.length === 0 || lines.some(line => line.trim().length === 0)) {
    throw new Error("El JSONL de supervisión está vacío o contiene líneas en blanco.");
  }
  const records = lines.map((line, index) => {
    try {
      return JSON.parse(line);
    } catch {
      throw new SyntaxError("JSON inválido en la línea " + (index + 1) + ".");
    }
  });

  const targetCatalog = await loadArea2SourceCorpusTargetCatalog();
  const expectedVariantTags = targetCatalog.targets.map(target => target.languageTag);
  const feed = createNarrativeSupervisionTrainingFeed(records, { expectedVariantTags });
  const jsonl = feed.examples.map(example => JSON.stringify(example)).join("\n") +
    (feed.examples.length ? "\n" : "");
  const report = {
    schemaVersion: feed.schemaVersion,
    inputRecords: feed.datasetAudit.recordCount,
    inputStories: feed.datasetAudit.storyCount,
    inputDocuments: feed.datasetAudit.documentCount,
    inputQuestions: feed.datasetAudit.questionCount,
    trainRecords: feed.trainRecordCount,
    excludedCalibrationRecords: feed.excludedCalibrationRecordCount,
    excludedTestRecords: feed.excludedTestRecordCount,
    trainingExamples: feed.exampleCount,
    recordsBySplit: feed.datasetAudit.recordsBySplit,
    targetLanguageCount: feed.targetLanguageCount,
    observedLanguageCount: feed.observedLanguageCount,
    languageCoverage: feed.languageCoverage,
    missingLanguages: feed.missingLanguages,
    targetVariantCount: feed.targetVariantCount,
    observedVariantCount: feed.observedVariantCount,
    variantCoverage: feed.variantCoverage,
    missingVariants: feed.missingVariants,
    examplesByLanguage: feed.examplesByLanguage,
    examplesByVariant: feed.examplesByVariant,
    examplesByTask: feed.examplesByTask
  };

  await writeAtomically(outputPath, jsonl);
  if (reportPath) await writeAtomically(reportPath, JSON.stringify(report, null, 2) + "\n");
  process.stdout.write(JSON.stringify({ outputPath, reportPath, ...report }) + "\n");
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  main().catch(error => {
    process.stderr.write((error instanceof Error ? error.message : String(error)) + "\n");
    process.exitCode = 1;
  });
}
