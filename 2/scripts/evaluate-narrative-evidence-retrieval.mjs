#!/usr/bin/env node
import { chmod, mkdir, readFile, rename, rm, writeFile } from "node:fs/promises";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { evaluateNarrativeEvidenceRetrieval } from "../dist/index.js";
import { loadArea2SourceCorpusTargetCatalog } from "./source-corpus-target-catalog.mjs";

function parseArguments(argv) {
  const result = {};
  for (let index = 0; index < argv.length; index += 1) {
    const argument = argv[index];
    if (argument === "--help" || argument === "-h") {
      result.help = true;
      continue;
    }
    if (!["--records", "--report", "--top-k"].includes(argument)) {
      throw new Error("Argumento no reconocido: " + argument);
    }
    const value = argv[index + 1];
    if (!value || value.startsWith("--")) throw new Error("Falta el valor de " + argument + ".");
    result[argument.slice(2)] = value;
    index += 1;
  }
  return result;
}

async function readJsonl(path) {
  const raw = await readFile(resolve(path), "utf8");
  const lines = raw.split(/\r?\n/u);
  if (lines.at(-1) === "") lines.pop();
  if (lines.length === 0 || lines.some(line => line.trim().length === 0)) {
    throw new Error("El JSONL de narraciones está vacío o contiene líneas en blanco.");
  }
  return lines.map((line, index) => {
    try {
      return JSON.parse(line);
    } catch {
      throw new SyntaxError("JSON de narración inválido en la línea " + (index + 1) + ".");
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
    if (process.platform !== "win32") await chmod(temporary, 0o600);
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
    process.stdout.write(
      "Uso: npm run evaluate:narrative-evidence-retrieval -- --records reviewed.jsonl --report metrics.json [--top-k 5]\n"
    );
    return;
  }
  if (!args.records || !args.report) {
    throw new Error("Se requieren --records y --report.");
  }
  const recordsPath = resolve(args.records);
  const reportPath = resolve(args.report);
  if (recordsPath === reportPath) throw new Error("Entrada y reporte deben usar rutas distintas.");
  const topK = args["top-k"] === undefined ? 5 : Number(args["top-k"]);
  if (!Number.isSafeInteger(topK) || topK < 5 || topK > 100) {
    throw new RangeError("--top-k debe estar entre 5 y 100.");
  }
  const [records, targetCatalog] = await Promise.all([
    readJsonl(recordsPath),
    loadArea2SourceCorpusTargetCatalog()
  ]);
  const expectedVariantTags = targetCatalog.targets.map(target => target.languageTag);
  const report = evaluateNarrativeEvidenceRetrieval(records, { split: "test", topK, expectedVariantTags });
  const outputPath = await writePrivateReport(reportPath, report);
  process.stdout.write(JSON.stringify({
    outputPath,
    split: report.split,
    questions: report.questionCount,
    evidenceSpans: report.evidenceCount,
    crossDocumentQuestions: report.crossDocumentQuestionCount,
    crossDocumentRecallAt5: report.crossDocumentRecallAt5,
    completeEvidenceQuestionRecallAt5: report.completeEvidenceQuestionRecallAt5,
    crossDocumentCompleteEvidenceQuestionRecallAt5: report.crossDocumentCompleteEvidenceQuestionRecallAt5,
    targetLanguages: report.targetLanguageCount,
    observedLanguages: report.observedLanguageCount,
    missingLanguages: report.missingLanguages,
    targetVariants: report.targetVariantCount,
    observedVariants: report.observedVariantCount,
    missingVariants: report.missingVariants,
    byDocumentDistance: report.byDocumentDistance,
    limitation: report.limitation
  }) + "\n");
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  main().catch(error => {
    process.stderr.write((error instanceof Error ? error.message : String(error)) + "\n");
    process.exitCode = 1;
  });
}
