#!/usr/bin/env node
/** Audits Common Voice transcript outputs without printing source text. */
import { createHash } from "node:crypto";
import { readdir, readFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { loadSourceRegistry } from "./acquire-tatoeba-corpus.mjs";
import { assertExternalCorpusOperationDisabled } from "./external-corpus-policy.mjs";

const SCRIPT_DIRECTORY = path.dirname(fileURLToPath(import.meta.url));
const PROJECT_DIRECTORY = path.resolve(SCRIPT_DIRECTORY, "..");
const DEFAULT_INPUT_DIRECTORY = path.join(PROJECT_DIRECTORY, "data", "external-corpus", "acquired", "common-voice");
const SUMMARY_PATTERN = /^common-voice-[a-z]{2,3}-27\.0-\d{4}-\d{2}-\d{2}\.summary\.json$/u;
const LICENSE_URL = "https://creativecommons.org/publicdomain/zero/1.0/";
const EMAIL_OR_URL = /(?:[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}|https?:\/\/\S+|www\.\S+)/iu;
const SHA256 = /^[a-f0-9]{64}$/u;
const FORBIDDEN_KEYS = new Set(["client_id", "speakerId", "speaker_id", "path", "clipPath", "age", "gender", "accents", "accent", "demographics", "audio"]);

const sha256 = (value) => createHash("sha256").update(value).digest("hex");
const issue = (code, file, line, detail) => ({ code, file, ...(line ? { line } : {}), detail });

export function parseAuditOptions(args) {
  const options = { inputDirectory: DEFAULT_INPUT_DIRECTORY, help: false };
  for (const arg of args) {
    if (arg === "--help") {
      options.help = true;
      continue;
    }
    const match = /^--input-dir=(.*)$/u.exec(arg);
    if (!match) throw new TypeError("Argumento no reconocido: " + arg);
    options.inputDirectory = path.resolve(match[1]);
  }
  return Object.freeze(options);
}

export async function auditCommonVoiceCorpus(options = {}) {
  assertExternalCorpusOperationDisabled("audit-common-voice-corpus.mjs");
  const inputDirectory = path.resolve(options.inputDirectory ?? DEFAULT_INPUT_DIRECTORY);
  const issues = [];
  let files;
  try {
    files = await readdir(inputDirectory);
  } catch (error) {
    if (error?.code === "ENOENT") {
      return {
        schemaVersion: "common-voice-corpus-audit/1.0.0",
        status: "no-corpus-found",
        totalRecords: 0,
        summaryCount: 0,
        languagesWithDataCount: 0,
        languageCoveragePercent: 0,
        issues: [issue("directory-missing", "", 0, "No existe el directorio privado Common Voice.")]
      };
    }
    throw error;
  }

  const summaryNames = files.filter((name) => SUMMARY_PATTERN.test(name)).sort();
  if (summaryNames.length === 0) {
    return {
      schemaVersion: "common-voice-corpus-audit/1.0.0",
      status: "no-corpus-found",
      totalRecords: 0,
      summaryCount: 0,
      languagesWithDataCount: 0,
      languageCoveragePercent: 0,
      issues: [issue("summary-missing", "", 0, "No se encontraron manifiestos de adquisición Common Voice.")]
    };
  }

  const { tatoeba } = await loadSourceRegistry();
  const registeredLanguages = new Set(tatoeba.languageCodes.map((item) => item.base));
  const officialCatalog = JSON.parse(await readFile(
    path.join(PROJECT_DIRECTORY, "data", "external-corpus", "common-voice-v27-availability.json"),
    "utf8"
  ));
  if (!officialCatalog || officialCatalog.schemaVersion !== "common-voice-package-availability/1.0.0" ||
      officialCatalog.release !== "27.0" || officialCatalog.license !== "CC0-1.0" ||
      !Array.isArray(officialCatalog.packages) ||
      officialCatalog.verifiedPackageMatchCount !== officialCatalog.packages.length) {
    throw new Error("El catálogo local Common Voice no cumple el contrato oficial.");
  }
  const officialPackages = new Map();
  for (const item of officialCatalog.packages) {
    if (!item || typeof item.languageBase !== "string" || !/^[a-z]{2,3}$/u.test(item.languageBase) ||
        item.locale !== item.languageBase || !/^[a-z0-9]{25}$/u.test(item.datasetId ?? "") ||
        item.datasetUrl !== "https://mozilladatacollective.com/datasets/" + item.datasetId ||
        officialPackages.has(item.languageBase)) {
      throw new Error("El catálogo local Common Voice contiene un paquete base inválido o duplicado.");
    }
    officialPackages.set(item.languageBase, item);
  }
  const seenTextHashes = new Set();
  const recordsByLanguage = new Map();
  const summaries = [];
  let totalRecords = 0;
  let outputBytes = 0;

  for (const summaryName of summaryNames) {
    let summary;
    try {
      summary = JSON.parse(await readFile(path.join(inputDirectory, summaryName), "utf8"));
    } catch {
      issues.push(issue("summary-invalid-json", summaryName, 0, "Manifiesto no legible o JSON inválido."));
      continue;
    }
    const base = summary?.languageBase;
    const outputFile = summary?.outputFile;
    const approvedPackage = officialPackages.get(base);
    if (summary?.schemaVersion !== "external-corpus-acquisition-summary/1.0.0" ||
        summary?.source !== "mozilla-common-voice" ||
        summary?.sourceDataset !== "Common Voice Scripted Speech" ||
        summary?.sourceRelease !== "27.0" ||
        typeof base !== "string" || !/^[a-z]{2,3}$/u.test(base) ||
        !registeredLanguages.has(base) ||
        summary?.sourceLocale !== base ||
        typeof summary?.sourceDatasetId !== "string" ||
        !/^[a-z0-9]{25}$/u.test(summary.sourceDatasetId) ||
        summary?.sourceDatasetUrl !== "https://mozilladatacollective.com/datasets/" + summary.sourceDatasetId ||
        !approvedPackage || approvedPackage.locale !== base ||
        approvedPackage.datasetId !== summary.sourceDatasetId ||
        summary?.license !== "CC0-1.0" ||
        summary?.licenseUrl !== LICENSE_URL ||
        summary?.purpose !== "model-training-only" ||
        summary?.split !== "train-only" ||
        summary?.mediaImported !== false ||
        summary?.demographicsImported !== false ||
        summary?.speakerIdentifiersRetained !== false ||
        summary?.inputFileName !== "train.tsv" && summary?.inputFileName !== "train.tsv.gz" ||
        typeof summary?.sourceLanguageCode !== "string" || !/^[a-z]{3}$/u.test(summary.sourceLanguageCode) ||
        summary?.acceptedRecords < 1 ||
        typeof outputFile !== "string" ||
        path.basename(outputFile) !== outputFile ||
        !outputFile.endsWith(".training.jsonl")) {
      issues.push(issue("summary-contract", summaryName, 0, "El manifiesto no cumple los límites de fuente, licencia, idioma o privacidad."));
      continue;
    }
    let output;
    try {
      output = await readFile(path.join(inputDirectory, outputFile));
    } catch {
      issues.push(issue("output-missing", outputFile, 0, "Falta el archivo JSONL declarado."));
      continue;
    }
    const outputText = new TextDecoder("utf-8", { fatal: true }).decode(output);
    const outputDigest = sha256(output);
    if (summary.outputFileSha256 !== outputDigest ||
        summary.outputBytes !== output.byteLength) {
      issues.push(issue("output-integrity", outputFile, 0, "El hash o tamaño del JSONL no coincide con el manifiesto."));
    }
    const lines = outputText.split("\n");
    if (lines.at(-1) === "") lines.pop();
    if (lines.length !== summary.acceptedRecords) {
      issues.push(issue("record-count", outputFile, 0, "El número de registros difiere del manifiesto."));
    }
    let validRecords = 0;
    for (let index = 0; index < lines.length; index++) {
      let record;
      try {
        record = JSON.parse(lines[index]);
      } catch {
        issues.push(issue("record-invalid-json", outputFile, index + 1, "La línea no contiene JSON válido."));
        continue;
      }
      if (!record || typeof record !== "object" || Array.isArray(record)) {
        issues.push(issue("record-not-object", outputFile, index + 1, "El registro no es un objeto."));
        continue;
      }
      const forbidden = Object.keys(record).filter((key) => FORBIDDEN_KEYS.has(key));
      const invalid = record.schemaVersion !== "external-training-record/1.0.0" ||
        record.source !== "mozilla-common-voice" ||
        record.sourceDataset !== "Common Voice Scripted Speech" ||
        record.sourceDatasetId !== summary.sourceDatasetId ||
        record.sourceDatasetUrl !== summary.sourceDatasetUrl ||
        record.sourceRelease !== "27.0" ||
        record.languageBase !== base ||
        record.sourceLocale !== summary.sourceLocale ||
        record.sourceLanguageCode !== summary.sourceLanguageCode ||
        record.license !== "CC0-1.0" ||
        record.licenseUrl !== LICENSE_URL ||
        record.trainingPurpose !== "model-training-only" ||
        record.split !== "train" ||
        record.sourceFileSha256 !== summary.inputFileSha256 ||
        !Number.isSafeInteger(record.sourceRowNumber) || record.sourceRowNumber < 2 ||
        typeof record.text !== "string" || record.text.trim() !== record.text ||
        record.text.length === 0 || record.text.length > 10000 ||
        EMAIL_OR_URL.test(record.text) ||
        record.textSha256 !== sha256(record.text) ||
        !SHA256.test(record.textSha256) ||
        typeof record.recordId !== "string" ||
        forbidden.length > 0;
      if (invalid) {
        issues.push(issue("record-contract", outputFile, index + 1, "Registro inválido, texto no seguro, hash incorrecto o dato personal prohibido."));
        continue;
      }
      const dedupeKey = base + ":" + record.textSha256;
      if (seenTextHashes.has(dedupeKey)) {
        issues.push(issue("duplicate-text", outputFile, index + 1, "Texto duplicado en los lotes Common Voice auditados para este idioma."));
      }
      seenTextHashes.add(dedupeKey);
      validRecords++;
    }
    recordsByLanguage.set(base, (recordsByLanguage.get(base) ?? 0) + validRecords);
    totalRecords += validRecords;
    outputBytes += output.byteLength;
    summaries.push({
      summaryFile: summaryName,
      outputFile,
      languageBase: base,
      sourceLanguageCode: summary.sourceLanguageCode,
      sourceDatasetId: summary.sourceDatasetId,
      sourceDatasetUrl: summary.sourceDatasetUrl,
      locale: summary.sourceLocale,
      release: summary.sourceRelease,
      license: summary.license,
      recordCount: validRecords,
      inputFileSha256: summary.inputFileSha256,
      outputFileSha256: outputDigest
    });
  }

  const languagesWithData = [...recordsByLanguage.entries()].filter(([, count]) => count > 0).map(([base]) => base);
  const languagesWithoutData = [...registeredLanguages].filter((base) => !languagesWithData.includes(base)).sort();
  const languageCoveragePercent = Number(((languagesWithData.length / registeredLanguages.size) * 100).toFixed(2));
  const status = issues.length > 0 || totalRecords === 0
    ? "blocked"
    : languagesWithoutData.length > 0
      ? "pass-with-coverage-gaps"
      : "pass";

  return {
    schemaVersion: "common-voice-corpus-audit/1.0.0",
    status,
    source: "mozilla-common-voice",
    release: "Scripted Speech 27.0",
    license: "CC0-1.0",
    purpose: "model-training-only",
    split: "train-only",
    totalRecords,
    totalOutputBytes: outputBytes,
    summaryCount: summaries.length,
    languagesWithDataCount: languagesWithData.length,
    languagesWithData: languagesWithData.sort(),
    languagesWithoutData,
    languageCoveragePercent,
    recordsByLanguage: Object.fromEntries([...recordsByLanguage.entries()].sort(([a], [b]) => a.localeCompare(b))),
    files: summaries,
    issueCount: issues.length,
    issues
  };
}

export function auditUsageText() {
  return [
    "Auditor Common Voice (no imprime transcripciones):",
    "  node scripts/audit-common-voice-corpus.mjs",
    "  node scripts/audit-common-voice-corpus.mjs --input-dir=RUTA",
    "Opciones: --input-dir=RUTA, --help"
  ].join("\n");
}

async function main() {
  const options = parseAuditOptions(process.argv.slice(2));
  if (options.help) {
    process.stdout.write(auditUsageText() + "\n");
    return;
  }
  const report = await auditCommonVoiceCorpus(options);
  process.stdout.write(JSON.stringify(report, null, 2) + "\n");
  if (!["pass", "pass-with-coverage-gaps"].includes(report.status)) process.exitCode = 1;
}

const isMain = process.argv[1] && pathToFileURL(path.resolve(process.argv[1])).href === import.meta.url;
if (isMain) {
  main().catch((error) => {
    process.stderr.write(String(error?.stack ?? error) + "\n");
    process.exitCode = 1;
  });
}
