#!/usr/bin/env node
/**
 * Audits downloaded Tatoeba training records without exposing sentence text.
 * Node built-ins only; never adds data to the repository.
 */
import { createHash } from "node:crypto";
import { readdir, readFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { loadSourceRegistry, LICENSE_URLS } from "./acquire-tatoeba-corpus.mjs";
import { assertExternalCorpusOperationDisabled } from "./external-corpus-policy.mjs";

const SCRIPT_DIRECTORY = path.dirname(fileURLToPath(import.meta.url));
const PROJECT_DIRECTORY = path.resolve(SCRIPT_DIRECTORY, "..");
const DEFAULT_INPUT_DIRECTORY = path.join(PROJECT_DIRECTORY, "data", "external-corpus", "acquired", "tatoeba");
const SUMMARY_PATTERN = /^tatoeba-\d{4}-\d{2}-\d{2}\.summary\.json$/u;
const RECORD_SCHEMA = "external-training-record/1.0.0";

const sha256 = (value) => createHash("sha256").update(value).digest("hex");
const issue = (code, file, line, detail) => ({ code, file, ...(line ? { line } : {}), detail });

function validateRecord(record, languageByBase, seenIds, seenHashes, duplicateTextHashes, file, line) {
  const issues = [];
  const add = (code, detail) => issues.push(issue(code, file, line, detail));
  if (!record || typeof record !== "object" || Array.isArray(record)) {
    add("record-not-object", "El registro no es un objeto JSON.");
    return issues;
  }
  if (record.schemaVersion !== RECORD_SCHEMA) add("schema-version", "Versión de registro desconocida.");
  if (record.source !== "tatoeba") add("source", "La fuente no es Tatoeba.");
  if (!Number.isSafeInteger(record.sourceSentenceId) || record.sourceSentenceId < 1) {
    add("sentence-id", "Identificador de oración inválido.");
  }
  const expectedId = Number.isSafeInteger(record.sourceSentenceId) ? "tatoeba:" + record.sourceSentenceId : "";
  if (record.recordId !== expectedId) add("record-id", "recordId no coincide con el identificador de origen.");
  if (expectedId && seenIds.has(expectedId)) add("duplicate-record-id", "Identificador de origen duplicado.");
  if (expectedId) seenIds.add(expectedId);

  const language = languageByBase.get(record.languageBase);
  if (!language) add("language-not-registered", "Idioma base ausente del registro maestro.");
  if (language && record.sourceLanguageCode !== (language.tatoebaCode ?? language.iso639_3)) {
    add("language-code-mismatch", "Código ISO 639-3 no coincide con el registro maestro.");
  }
  if (typeof record.text !== "string" || record.text.trim().length === 0 ||
      record.text.trim() !== record.text || record.text.length > 20000) {
    add("text-invalid", "Texto vacío, con espacios periféricos o fuera del límite de longitud.");
  } else {
    const actualHash = sha256(record.text);
    if (record.textSha256 !== actualHash) add("text-hash-mismatch", "SHA-256 del texto no coincide.");
    // Text equality is meaningful for deduplication only within one language.
    // Short strings, names and loanwords can legitimately occur across languages.
    const languageScopedHash = String(record.languageBase ?? "unknown") + ":" + actualHash;
    if (seenHashes.has(languageScopedHash)) {
      duplicateTextHashes.add(languageScopedHash);
      add("duplicate-text-hash", "Texto idéntico repetido dentro del mismo idioma.");
    }
    seenHashes.add(languageScopedHash);
  }

  if (!Object.hasOwn(LICENSE_URLS, record.license)) {
    add("license-not-allowed", "Licencia fuera de la lista autorizada.");
  } else if (record.licenseUrl !== LICENSE_URLS[record.license]) {
    add("license-url-mismatch", "URL de licencia no coincide con la licencia declarada.");
  }
  if (typeof record.contributor !== "string" || record.contributor.trim().length < 2) {
    add("contributor-missing", "Falta atribución del colaborador.");
  }
  const attributionRequired = record.license === "CC BY 2.0 FR";
  if (record.attributionRequired !== attributionRequired) {
    add("attribution-flag", "El indicador de atribución no coincide con la licencia.");
  }
  if (typeof record.attributionText !== "string" ||
      !record.attributionText.includes(String(record.sourceSentenceId)) ||
      !record.attributionText.includes(String(record.contributor ?? ""))) {
    add("attribution-text", "La atribución no contiene el identificador y colaborador.");
  }

  const sentenceUrl = "https://tatoeba.org/en/sentences/show/" + record.sourceSentenceId;
  if (record.sourceSentenceUrl !== sentenceUrl) add("source-url", "URL de oración de origen inválida.");
  try {
    const query = new URL(record.sourceApiQueryUrl);
    if (query.protocol !== "https:" || query.hostname !== "api.tatoeba.org" || query.pathname !== "/v1/sentences") {
      add("query-url", "URL de consulta no apunta al endpoint oficial.");
    }
  } catch {
    add("query-url", "URL de consulta inválida.");
  }
  if (record.trainingPurpose !== "model-training-only" || record.split !== "train") {
    add("training-purpose", "El registro debe estar marcado exclusivamente para entrenamiento.");
  }
  if (record.reviewStatus !== "external-source-not-human-adjudicated") {
    add("review-status", "No se conserva el estado de revisión externa.");
  }
  if (typeof record.capturedAt !== "string" || !Number.isFinite(Date.parse(record.capturedAt))) {
    add("capture-date", "Fecha de captura inválida.");
  }
  return issues;
}

export function parseAuditOptions(args) {
  const options = { inputDirectory: DEFAULT_INPUT_DIRECTORY, summaryPath: null, help: false };
  const seen = new Set();
  for (const arg of args) {
    if (arg === "--help") {
      if (seen.has("help")) throw new TypeError("Opción repetida: --help");
      seen.add("help");
      options.help = true;
      continue;
    }
    const match = /^--(input-dir|summary)=(.*)$/u.exec(arg);
    if (!match || !match[2].trim()) throw new TypeError("Argumento no reconocido o vacío: " + arg);
    if (seen.has(match[1])) throw new TypeError("Opción repetida: --" + match[1]);
    seen.add(match[1]);
    if (match[1] === "input-dir") options.inputDirectory = path.resolve(match[2]);
    else options.summaryPath = path.resolve(match[2]);
  }
  return Object.freeze(options);
}

export async function auditTatoebaCorpus(options = {}, dependencies = {}) {
  assertExternalCorpusOperationDisabled("audit-tatoeba-corpus.mjs");
  const inputDirectory = path.resolve(options.inputDirectory ?? DEFAULT_INPUT_DIRECTORY);
  const { registry, tatoeba } = await loadSourceRegistry(dependencies.registryPath);
  const languageByBase = new Map(tatoeba.languageCodes.map((item) => [item.base, item]));
  let names;
  try {
    names = await readdir(inputDirectory);
  } catch (error) {
    if (error?.code === "ENOENT") {
      return { schemaVersion: "external-corpus-audit/1.0.0", status: "no-corpus-found", source: "tatoeba", totalRecords: 0, issues: [issue("directory-missing", "", 0, "No existe el directorio privado de adquisición.")], languagesWithDataCount: 0, languageCoveragePercent: 0 };
    }
    throw error;
  }

  const summaryName = options.summaryPath
    ? path.basename(options.summaryPath)
    : names.filter((name) => SUMMARY_PATTERN.test(name)).sort().at(-1);
  if (!summaryName) {
    return { schemaVersion: "external-corpus-audit/1.0.0", status: "no-corpus-found", source: "tatoeba", totalRecords: 0, issues: [issue("summary-missing", "", 0, "No se encontró un resumen de adquisición.")], languagesWithDataCount: 0, languageCoveragePercent: 0 };
  }
  if (path.basename(summaryName) !== summaryName || !SUMMARY_PATTERN.test(summaryName)) {
    throw new TypeError("El nombre del resumen debe ser un archivo Tatoeba de fecha válida.");
  }
  const summaryPath = options.summaryPath ? path.resolve(options.summaryPath) : path.join(inputDirectory, summaryName);
  const summaryRaw = await readFile(summaryPath);
  const summary = JSON.parse(new TextDecoder("utf-8", { fatal: true }).decode(summaryRaw));
  const issues = [];
  if (summary?.schemaVersion !== "external-corpus-acquisition-summary/1.0.0") {
    issues.push(issue("summary-schema", summaryName, 0, "Versión de resumen desconocida."));
  }
  if (summary?.source !== "tatoeba" || summary?.sourceRegistry !== registry.registryId) {
    issues.push(issue("summary-source", summaryName, 0, "La fuente o el registro no coincide."));
  }
  if (summary?.purpose !== "model-training-only" || summary?.split !== "train-only") {
    issues.push(issue("summary-purpose", summaryName, 0, "El resumen no es train-only."));
  }
  const dateMatch = /^tatoeba-(\d{4}-\d{2}-\d{2})\.summary\.json$/u.exec(summaryName);
  const targetDateStamp = dateMatch?.[1] ?? "";
  const orphanedCheckpoints = names.filter((name) =>
    name === "tatoeba-resume-state.json" ||
    (targetDateStamp && name.endsWith("-" + targetDateStamp + ".partial.jsonl"))
  );
  if (orphanedCheckpoints.length > 0) {
    issues.push(issue(
      "incomplete-acquisition",
      summaryName,
      0,
      "Quedan checkpoints privados sin finalizar: " + orphanedCheckpoints.sort().join(", ")
    ));
  }
  if (summary?.status === "partial-with-errors" ||
      (Array.isArray(summary?.partialFiles) && summary.partialFiles.length > 0) ||
      (Number.isInteger(summary?.partialRecords) && summary.partialRecords > 0)) {
    issues.push(issue("incomplete-acquisition", summaryName, 0, "El lote contiene checkpoints parciales y no puede auditarse como corpus completo."));
  }
  if (!Array.isArray(summary.files)) {
    issues.push(issue("summary-files", summaryName, 0, "El resumen no contiene la lista de archivos."));
  }

  const seenIds = new Set();
  const seenHashes = new Set();
  const duplicateTextHashes = new Set();
  const fileResults = [];
  const countsByLanguage = new Map();
  let totalRecords = 0;
  for (const fileEntry of Array.isArray(summary.files) ? summary.files : []) {
    const filename = fileEntry?.file;
    if (typeof filename !== "string" || path.basename(filename) !== filename ||
        !filename.endsWith(".training.jsonl")) {
      issues.push(issue("unsafe-filename", summaryName, 0, "El resumen contiene un nombre de archivo no permitido."));
      continue;
    }
    const filePath = path.join(inputDirectory, filename);
    let raw;
    try {
      raw = await readFile(filePath);
    } catch {
      issues.push(issue("file-missing", filename, 0, "Falta un archivo declarado en el resumen."));
      continue;
    }
    let content;
    try {
      content = new TextDecoder("utf-8", { fatal: true }).decode(raw);
    } catch {
      issues.push(issue("invalid-utf8", filename, 0, "El archivo no es UTF-8 válido."));
      continue;
    }
    const digest = sha256(raw);
    if (fileEntry.fileSha256 !== digest) {
      issues.push(issue("file-hash-mismatch", filename, 0, "SHA-256 del archivo no coincide con el resumen."));
    }
    const lines = content.split("\n");
    if (lines.at(-1) === "") lines.pop();
    let fileRecords = 0;
    let fileIssues = 0;
    const fileLicenses = new Set();
    for (let index = 0; index < lines.length; index++) {
      const lineText = lines[index];
      if (lineText.length === 0) {
        issues.push(issue("blank-line", filename, index + 1, "Línea JSONL vacía."));
        fileIssues++;
        continue;
      }
      let record;
      try {
        record = JSON.parse(lineText);
      } catch {
        issues.push(issue("invalid-json", filename, index + 1, "La línea no contiene JSON válido."));
        fileIssues++;
        continue;
      }
      if (typeof record?.license === "string") fileLicenses.add(record.license);
      const recordIssues = validateRecord(record, languageByBase, seenIds, seenHashes, duplicateTextHashes, filename, index + 1);
      issues.push(...recordIssues);
      fileIssues += recordIssues.length;
      const base = typeof record?.languageBase === "string" ? record.languageBase : "unknown";
      countsByLanguage.set(base, (countsByLanguage.get(base) ?? 0) + 1);
      fileRecords++;
      totalRecords++;
    }
    if (Number.isInteger(fileEntry.recordCount) && fileEntry.recordCount !== fileRecords) {
      issues.push(issue("record-count-mismatch", filename, 0, "El número de líneas difiere del resumen."));
      fileIssues++;
    }
    fileResults.push({
      file: filename,
      languageBase: fileEntry.languageBase,
      sourceLanguageCode: fileEntry.sourceLanguageCode,
      licenses: [...fileLicenses].sort(),
      recordCount: fileRecords,
      fileSha256: digest,
      issueCount: fileIssues
    });
  }

  if (Number.isInteger(summary.totalRecords) && summary.totalRecords !== totalRecords) {
    issues.push(issue("total-count-mismatch", summaryName, 0, "El total de registros difiere del resumen."));
  }
  const languagesWithData = tatoeba.languageCodes.filter((item) => (countsByLanguage.get(item.base) ?? 0) > 0);
  const languagesWithoutData = tatoeba.languageCodes.filter((item) => (countsByLanguage.get(item.base) ?? 0) === 0);
  const languageCoveragePercent = Number(((languagesWithData.length / tatoeba.languageCodes.length) * 100).toFixed(2));
  const status = issues.length > 0 || totalRecords === 0
    ? "blocked"
    : languagesWithoutData.length > 0
      ? "pass-with-coverage-gaps"
      : "pass";

  return {
    schemaVersion: "external-corpus-audit/1.0.0",
    status,
    source: "tatoeba",
    purpose: "model-training-only",
    summaryFile: summaryName,
    totalRecords,
    fileCount: fileResults.length,
    languagesWithDataCount: languagesWithData.length,
    languagesWithoutData: languagesWithoutData.map((item) => item.base),
    languageCoveragePercent,
    recordsByLanguage: Object.fromEntries(tatoeba.languageCodes.map((item) => [item.base, countsByLanguage.get(item.base) ?? 0])),
    duplicateTextHashCount: duplicateTextHashes.size,
    files: fileResults,
    issueCount: issues.length,
    issues
  };
}

export function auditUsageText() {
  return [
    "Auditor de corpus Tatoeba (no imprime texto de oraciones):",
    "  node scripts/audit-tatoeba-corpus.mjs",
    "  node scripts/audit-tatoeba-corpus.mjs --input-dir=RUTA --summary=RUTA",
    "Opciones: --input-dir=RUTA, --summary=ARCHIVO, --help"
  ].join("\n");
}

async function main() {
  const options = parseAuditOptions(process.argv.slice(2));
  if (options.help) {
    process.stdout.write(auditUsageText() + "\n");
    return;
  }
  const report = await auditTatoebaCorpus(options);
  process.stdout.write(JSON.stringify(report, null, 2) + "\n");
  if (report.status !== "pass") process.exitCode = 1;
}

const isMain = process.argv[1] && pathToFileURL(path.resolve(process.argv[1])).href === import.meta.url;
if (isMain) {
  main().catch((error) => {
    process.stderr.write(String(error?.stack ?? error) + "\n");
    process.exitCode = 1;
  });
}
