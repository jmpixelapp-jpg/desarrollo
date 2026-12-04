#!/usr/bin/env node
/**
 * Privacy-preserving diagnostics for an already verified external corpus.
 * Reads text only in memory through the verified streaming reader and writes
 * aggregate language/source/license/script/length statistics only.
 */
import { createHash, randomUUID } from "node:crypto";
import { link, mkdir, realpath, rename, rm, writeFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { consumeExternalTrainingRecords } from "./read-external-training-manifest.mjs";
import { assertExternalCorpusOperationDisabled } from "./external-corpus-policy.mjs";

const SCRIPT_DIRECTORY = path.dirname(fileURLToPath(import.meta.url));
const PROJECT_DIRECTORY = path.resolve(SCRIPT_DIRECTORY, "..");
const REPOSITORY_ROOT = path.resolve(PROJECT_DIRECTORY, "..");
const ACQUIRED_ROOT = path.join(PROJECT_DIRECTORY, "data", "external-corpus", "acquired");
const REPORT_SCHEMA = "external-corpus-quality-report/1.0.0";
const SCRIPT_TESTS = Object.freeze([
  ["Latin", /\p{Script=Latin}/u],
  ["Cyrillic", /\p{Script=Cyrillic}/u],
  ["Greek", /\p{Script=Greek}/u],
  ["Arabic", /\p{Script=Arabic}/u],
  ["Hebrew", /\p{Script=Hebrew}/u],
  ["Devanagari", /\p{Script=Devanagari}/u],
  ["Bengali", /\p{Script=Bengali}/u],
  ["Tamil", /\p{Script=Tamil}/u],
  ["Thai", /\p{Script=Thai}/u],
  ["Han", /\p{Script=Han}/u],
  ["Hiragana", /\p{Script=Hiragana}/u],
  ["Katakana", /\p{Script=Katakana}/u],
  ["Hangul", /\p{Script=Hangul}/u]
]);
const LENGTH_BUCKETS = Object.freeze([
  ["1-5", (n) => n >= 1 && n <= 5],
  ["6-15", (n) => n >= 6 && n <= 15],
  ["16-30", (n) => n >= 16 && n <= 30],
  ["31-60", (n) => n >= 31 && n <= 60],
  ["61-120", (n) => n >= 61 && n <= 120],
  ["121+", (n) => n >= 121]
]);

function sha256(value) {
  return createHash("sha256").update(value, "utf8").digest("hex");
}

function isWithin(parent, candidate) {
  const relative = path.relative(path.resolve(parent), path.resolve(candidate));
  return relative === "" ||
    (relative !== ".." && !relative.startsWith(".." + path.sep) && !path.isAbsolute(relative));
}

async function assertQualityOutputDirectoryPhysical(candidatePath) {
  const resolved = path.resolve(candidatePath);
  if (isWithin(REPOSITORY_ROOT, resolved) && !isWithin(ACQUIRED_ROOT, resolved)) {
    throw new TypeError(
      "Por privacidad, el destino del informe solo puede estar bajo data/external-corpus/acquired/ o fuera del repositorio."
    );
  }

  let cursor = resolved;
  const missingSegments = [];
  while (true) {
    try {
      const physicalAncestor = await realpath(cursor);
      const physicalCandidate = path.resolve(physicalAncestor, ...missingSegments.reverse());
      if (isWithin(REPOSITORY_ROOT, physicalCandidate) &&
          !isWithin(ACQUIRED_ROOT, physicalCandidate)) {
        throw new TypeError(
          "El destino físico del informe apunta a una carpeta versionada; use data/external-corpus/acquired/ o una ruta privada externa."
        );
      }
      return resolved;
    } catch (error) {
      if (error?.code !== "ENOENT") throw error;
      const parent = path.dirname(cursor);
      if (parent === cursor) throw error;
      missingSegments.push(path.basename(cursor));
      cursor = parent;
    }
  }
}

function sortedCounts(map) {
  return Object.fromEntries([...map.entries()].sort(([a], [b]) => a.localeCompare(b)));
}

function defaultOutputPath(manifestPath) {
  const match = /external-training-input-(\d{4}-\d{2}-\d{2})\.manifest\.json$/u
    .exec(path.basename(manifestPath));
  const date = match?.[1] ?? "undated";
  return path.resolve(
    path.dirname(manifestPath),
    "..",
    "quality-reports",
    "external-corpus-quality-" + date + ".json"
  );
}

export function classifyUnicodeCharacter(character) {
  if (typeof character !== "string" || Array.from(character).length !== 1) {
    throw new TypeError("Se esperaba exactamente un punto de código Unicode.");
  }
  if (/\p{M}/u.test(character)) return "combining-mark";
  if (/\p{L}/u.test(character)) {
    const script = SCRIPT_TESTS.find(([, expression]) => expression.test(character))?.[0] ?? "Other";
    return "letter:" + script;
  }
  if (/\p{N}/u.test(character)) return "number";
  if (/\p{P}/u.test(character)) return "punctuation";
  if (/\s/u.test(character) || /\p{Z}/u.test(character)) return "whitespace";
  if (/\p{S}/u.test(character)) return "symbol";
  return "other";
}

export function parseExternalCorpusQualityOptions(args) {
  const values = new Map();
  const flags = new Set();
  for (const arg of args) {
    if (arg === "--help" || arg === "--overwrite") {
      if (flags.has(arg)) throw new TypeError("Opción repetida: " + arg);
      flags.add(arg);
      continue;
    }
    const match = /^--(manifest|output)=(.*)$/u.exec(arg);
    if (!match || values.has(match[1]) || !match[2].trim()) {
      throw new TypeError("Opción inválida o repetida: " + arg);
    }
    values.set(match[1], match[2]);
  }

  if (!flags.has("--help") && !values.has("manifest")) {
    throw new TypeError("Debe indicar --manifest=RUTA.");
  }

  const manifestPath = values.has("manifest") ? path.resolve(values.get("manifest")) : null;
  const outputPath = values.has("output")
    ? path.resolve(values.get("output"))
    : manifestPath
      ? defaultOutputPath(manifestPath)
      : null;

  if (manifestPath && outputPath === manifestPath) {
    throw new Error("El informe no puede sobrescribir el manifiesto de entrada.");
  }
  if (outputPath &&
      isWithin(REPOSITORY_ROOT, outputPath) &&
      !isWithin(ACQUIRED_ROOT, outputPath)) {
    throw new Error(
      "Por privacidad, el informe solo puede guardarse bajo data/external-corpus/acquired/ " +
      "o fuera del repositorio."
    );
  }
  if (outputPath && path.extname(outputPath).toLowerCase() !== ".json") {
    throw new TypeError("La salida del informe debe ser un archivo .json.");
  }

  return Object.freeze({
    manifestPath,
    outputPath,
    overwrite: flags.has("--overwrite"),
    help: flags.has("--help")
  });
}

function createLanguageBucket(languageBase) {
  return {
    languageBase,
    sourceLanguageCodes: new Set(),
    sources: new Map(),
    licenses: new Map(),
    recordCount: 0,
    uniqueTextHashes: new Set(),
    distinctCharacters: new Set(),
    totalCodePoints: 0,
    minCodePoints: Number.POSITIVE_INFINITY,
    maxCodePoints: 0,
    spaceDelimitedUnits: 0,
    lengthBuckets: new Map(LENGTH_BUCKETS.map(([label]) => [label, 0])),
    characterCategories: new Map(),
    letterScripts: new Map()
  };
}

export function createExternalCorpusQualityAccumulator() {
  return {
    totalRecords: 0,
    languages: new Map(),
    sources: new Map(),
    licenses: new Map()
  };
}

function increment(map, key, amount = 1) {
  map.set(key, (map.get(key) ?? 0) + amount);
}

export function addExternalCorpusQualityRecord(accumulator, record) {
  if (!accumulator || !(accumulator.languages instanceof Map) ||
      !record || typeof record !== "object" ||
      typeof record.languageBase !== "string" || !/^[a-z]{2,3}$/u.test(record.languageBase) ||
      typeof record.sourceLanguageCode !== "string" || !/^[a-z]{3,4}$/u.test(record.sourceLanguageCode) ||
      typeof record.text !== "string" || record.text.length === 0 ||
      record.text.trim() !== record.text) {
    throw new TypeError("Registro externo no válido para el informe de calidad.");
  }

  const bucket = accumulator.languages.get(record.languageBase) ??
    createLanguageBucket(record.languageBase);
  const characters = Array.from(record.text);
  const codePointLength = characters.length;
  const source = typeof record.source === "string" ? record.source : "unreported";
  const license = typeof record.license === "string" ? record.license : "unreported";
  const textHash = sha256(record.text);

  bucket.recordCount++;
  bucket.totalCodePoints += codePointLength;
  bucket.minCodePoints = Math.min(bucket.minCodePoints, codePointLength);
  bucket.maxCodePoints = Math.max(bucket.maxCodePoints, codePointLength);
  bucket.spaceDelimitedUnits += record.text.split(/\s+/u).filter(Boolean).length;
  bucket.sourceLanguageCodes.add(record.sourceLanguageCode);
  increment(bucket.sources, source);
  increment(bucket.licenses, license);
  increment(accumulator.sources, source);
  increment(accumulator.licenses, license);

  if (bucket.uniqueTextHashes.has(textHash)) {
    bucket.duplicateTextRecords = (bucket.duplicateTextRecords ?? 0) + 1;
  } else {
    bucket.uniqueTextHashes.add(textHash);
  }

  for (const character of characters) {
    bucket.distinctCharacters.add(character);
    const category = classifyUnicodeCharacter(character);
    increment(bucket.characterCategories, category);
    if (category.startsWith("letter:")) {
      increment(bucket.letterScripts, category.slice("letter:".length));
    }
  }

  for (const [label, matches] of LENGTH_BUCKETS) {
    if (matches(codePointLength)) {
      increment(bucket.lengthBuckets, label);
      break;
    }
  }

  accumulator.languages.set(record.languageBase, bucket);
  accumulator.totalRecords++;
  return accumulator;
}

export function finalizeExternalCorpusQualityReport(accumulator, options = {}) {
  if (!accumulator || !(accumulator.languages instanceof Map) || accumulator.totalRecords < 1) {
    throw new Error("No hay registros verificados para analizar.");
  }
  if (typeof options.manifestSha256 !== "string" || !/^[a-f0-9]{64}$/u.test(options.manifestSha256)) {
    throw new TypeError("El SHA-256 del manifiesto no es válido.");
  }

  const languages = [...accumulator.languages.values()]
    .sort((left, right) => left.languageBase.localeCompare(right.languageBase))
    .map((bucket) => {
      const uniqueTextRecords = bucket.uniqueTextHashes.size;
      return {
        languageBase: bucket.languageBase,
        sourceLanguageCodes: [...bucket.sourceLanguageCodes].sort(),
        recordCount: bucket.recordCount,
        uniqueTextRecords,
        duplicateTextRecords: bucket.recordCount - uniqueTextRecords,
        sources: sortedCounts(bucket.sources),
        licenses: sortedCounts(bucket.licenses),
        textLengthCodePoints: {
          min: bucket.minCodePoints,
          max: bucket.maxCodePoints,
          average: Math.round((bucket.totalCodePoints / bucket.recordCount) * 100) / 100
        },
        lengthBuckets: sortedCounts(bucket.lengthBuckets),
        spaceDelimitedUnits: {
          total: bucket.spaceDelimitedUnits,
          averagePerRecord: Math.round((bucket.spaceDelimitedUnits / bucket.recordCount) * 100) / 100,
          interpretation: "separaciones por espacios; no equivale a tokenización ni a recuento de palabras en todas las escrituras"
        },
        distinctCharacterCount: bucket.distinctCharacters.size,
        characterCategories: sortedCounts(bucket.characterCategories),
        letterScripts: sortedCounts(bucket.letterScripts)
      };
    });

  const uniqueTextRecords = languages.reduce((sum, language) => sum + language.uniqueTextRecords, 0);
  const duplicateTextRecords = accumulator.totalRecords - uniqueTextRecords;
  return Object.freeze({
    schemaVersion: REPORT_SCHEMA,
    status: "analyzed",
    analysisScope: "descriptive-only; no linguistic acceptance or gold evaluation",
    generatedAt: options.generatedAt ?? new Date().toISOString(),
    manifestSha256: options.manifestSha256,
    totals: {
      recordsAnalyzed: accumulator.totalRecords,
      languageCount: languages.length,
      uniqueTextRecords,
      duplicateTextRecords,
      sources: sortedCounts(accumulator.sources),
      licenses: sortedCounts(accumulator.licenses)
    },
    languages,
    privacy: {
      rawTextStored: false,
      rawTextPrinted: false,
      perRecordTextHashesStored: false,
      sourceSentenceIdsStored: false,
      commonVoiceSpeakerIdentifiersStored: false,
      audioOrClipPathsStored: false,
      uniqueCharacterLiteralsStored: false
    },
    limitations: [
      "Script counts are descriptive signals; mixed scripts, loans, names and numerals are not automatic errors.",
      "Space-delimited units are not word tokenization, especially for scripts that commonly omit spaces.",
      "Length and character diversity do not establish fluency, grammatical correctness, cultural suitability or literary coverage.",
      "Duplicate text counts are scoped to the same base language; hashes exist only in memory during this analysis.",
      "This report does not create train, validation or test partitions and does not train model parameters."
    ]
  });
}

async function writeReportAtomically(targetPath, serialized, overwrite) {
  const outputDirectory = path.dirname(targetPath);
  await assertQualityOutputDirectoryPhysical(outputDirectory);
  await mkdir(outputDirectory, { recursive: true });
  await assertQualityOutputDirectoryPhysical(outputDirectory);

  const nonce = process.pid + "-" + randomUUID();
  const temporaryPath = targetPath + ".tmp-" + nonce;
  const backupPath = targetPath + ".backup-" + nonce;
  await writeFile(temporaryPath, serialized, {
    encoding: "utf8",
    flag: "wx",
    mode: 0o600
  });

  if (!overwrite) {
    // A same-directory hard link publishes the complete file atomically and
    // fails with EEXIST instead of replacing a report created by another run.
    try {
      await assertQualityOutputDirectoryPhysical(outputDirectory);
      await link(temporaryPath, targetPath);
    } catch (error) {
      if (error?.code === "EEXIST") {
        throw new Error("El informe ya existe; usa --overwrite para reemplazarlo.", { cause: error });
      }
      throw error;
    } finally {
      await rm(temporaryPath, { force: true });
    }
    return;
  }

  try {
    await assertQualityOutputDirectoryPhysical(outputDirectory);
    await rename(temporaryPath, targetPath);
  } catch (error) {
    if (!["EEXIST", "EPERM", "ENOTEMPTY"].includes(error?.code)) {
      await rm(temporaryPath, { force: true });
      throw error;
    }
    let movedExisting = false;
    try {
      await assertQualityOutputDirectoryPhysical(outputDirectory);
      await rename(targetPath, backupPath);
      movedExisting = true;
      await assertQualityOutputDirectoryPhysical(outputDirectory);
      await rename(temporaryPath, targetPath);
      await rm(backupPath, { force: true });
    } catch (replacementError) {
      if (movedExisting) await rename(backupPath, targetPath).catch(() => {});
      await rm(temporaryPath, { force: true });
      throw replacementError;
    }
  }
}

export async function auditExternalCorpusQuality(options, dependencies = {}) {
  assertExternalCorpusOperationDisabled("audit-external-corpus-quality.mjs");
  if (!options?.manifestPath || !options?.outputPath) {
    throw new TypeError("Las opciones deben proceder de parseExternalCorpusQualityOptions().");
  }

  // Reject physical symlink escapes before opening or consuming the private manifest.
  await assertQualityOutputDirectoryPhysical(path.dirname(options.outputPath));

  const consume = dependencies.consumeExternalTrainingRecords ?? consumeExternalTrainingRecords;
  const accumulator = createExternalCorpusQualityAccumulator();
  const reader = await consume(
    { manifestPath: options.manifestPath },
    async (record) => addExternalCorpusQualityRecord(accumulator, record),
    { registryPath: dependencies.registryPath }
  );

  if (reader.status !== "consumed" ||
      reader.recordCount !== accumulator.totalRecords ||
      typeof reader.manifestSha256 !== "string" ||
      !/^[a-f0-9]{64}$/u.test(reader.manifestSha256)) {
    throw new Error("El lector no confirmó todos los registros y el hash del manifiesto.");
  }

  const report = finalizeExternalCorpusQualityReport(accumulator, {
    manifestSha256: reader.manifestSha256,
    generatedAt: dependencies.generatedAt
  });
  const serialized = JSON.stringify(report, null, 2) + "\n";
  await writeReportAtomically(options.outputPath, serialized, options.overwrite);

  return Object.freeze({
    status: "analyzed",
    outputPath: options.outputPath,
    manifestSha256: reader.manifestSha256,
    recordsAnalyzed: report.totals.recordsAnalyzed,
    languageCount: report.totals.languageCount,
    duplicateTextRecords: report.totals.duplicateTextRecords,
    fileCountVerified: reader.fileCount,
    verifiedBytes: reader.totalVerifiedBytes,
    rawTextStored: false,
    rawTextPrinted: false,
    trainingExecuted: false
  });
}

export function externalCorpusQualityUsage() {
  return [
    "Informe descriptivo de calidad para corpus externos ya verificados:",
    "  npm run audit:external-corpus-quality -- --manifest=RUTA/manifest.json",
    "Opciones: --output=RUTA.json, --overwrite, --help",
    "Salida predeterminada: quality-reports/ junto al directorio de manifiestos.",
    "Usa el lector streaming verificado; guarda solo agregados, nunca frases."
  ].join("\n");
}

async function main() {
  const options = parseExternalCorpusQualityOptions(process.argv.slice(2));
  if (options.help) {
    process.stdout.write(externalCorpusQualityUsage() + "\n");
    return;
  }
  const result = await auditExternalCorpusQuality(options);
  process.stdout.write(JSON.stringify(result, null, 2) + "\n");
}

const isMain = process.argv[1] &&
  pathToFileURL(path.resolve(process.argv[1])).href === import.meta.url;

if (isMain) {
  main().catch((error) => {
    process.stderr.write(JSON.stringify({
      code: error?.code ?? "external-corpus-quality-audit-error",
      message: String(error?.message ?? error)
    }) + "\n");
    process.exitCode = 1;
  });
}
