#!/usr/bin/env node
/**
 * Entrada directa de texto original para el recorrido integrado DATA-30.
 * Lee UTF-8 local o stdin; no modifica ni persiste el manuscrito.
 */
import { open } from "node:fs/promises";
import { resolve } from "node:path";
import { fileURLToPath } from "node:url";
import {
  observeNarrativeSourceSurface,
  getSourceLanguageAcquisitionProfile,
  SOURCE_SURFACE_OBSERVATIONS_VERSION,
  sha256Utf8
} from "../dist/index.js";
import { loadArea2SourceCorpusTargetCatalog } from "./source-corpus-target-catalog.mjs";
import { assessSourceLanguageVariant, resolveSourceLanguageVariantProfile } from "../dist/index.js";

export const SOURCE_TEXT_ACQUISITION_CLI_VERSION = "0.1.0";
export const MAX_SOURCE_TEXT_INPUT_BYTES = 8 * 1024 * 1024;

const HELP = [
  "Adquisición directa de señales de texto — Área 2",
  "",
  "Uso:",
  "  node scripts/observe-source-text.mjs --language es --variant es-MX --project-id P --document-id D --input ./capitulo.txt",
  "  cat capitulo.txt | node scripts/observe-source-text.mjs --language ja --variant ja-JP --project-id P --document-id D --input -",
  "",
  "Obligatorios:",
  "  --language CODE       Uno de los 30 códigos base.",
  "  --variant TAG         Uno de los 97 tags del catálogo local de Área 2.",
  "  --project-id ID       Identificador local del proyecto.",
  "  --document-id ID      Identificador local del documento.",
  "  --input PATH|-        Archivo UTF-8 local o stdin (-).",
  "",
  "Opcionales:",
  "  --revision N              Revisión entera no negativa (por defecto 0).",
  "  --max-code-points N       Límite de puntos de código por capa.",
  "  --max-numeric-candidates N",
  "  --max-punctuation-marks N",
  "  --include-spans            Incluye superficies literales en el JSON de salida.",
  "  --pretty                  Indenta el JSON.",
  "  --help                    Muestra esta ayuda.",
  "",
  "El informe predeterminado no incluye fragmentos del manuscrito. No detecta el idioma:",
  "el código y la variante deben declararse. Las reglas se seleccionan por idioma base;",
  "la variante queda validada y registrada, pero todavía no tiene reglas regionales propias."
].join("\n");

const VALUE_OPTIONS = new Set([
  "--language", "--variant", "--project-id", "--document-id", "--input",
  "--revision", "--max-code-points", "--max-numeric-candidates",
  "--max-punctuation-marks"
]);
const BOOLEAN_OPTIONS = new Set(["--include-spans", "--pretty", "--help"]);

export function parseSourceTextCliArguments(argv) {
  const values = Object.create(null);
  const flags = new Set();
  for (let index = 0; index < argv.length; index += 1) {
    const token = argv[index];
    if (BOOLEAN_OPTIONS.has(token)) {
      if (flags.has(token)) throw new Error("Opción repetida: " + token);
      flags.add(token);
      continue;
    }
    if (!VALUE_OPTIONS.has(token)) throw new Error("Opción desconocida: " + token);
    if (Object.hasOwn(values, token)) throw new Error("Opción repetida: " + token);
    const value = argv[index + 1];
    if (typeof value !== "string" || (value.startsWith("--") && value !== "-")) {
      throw new Error("Falta el valor para " + token + ".");
    }
    values[token] = value;
    index += 1;
  }
  if (flags.has("--help")) return Object.freeze({ help: true });
  for (const required of ["--language", "--variant", "--project-id", "--document-id", "--input"]) {
    if (!Object.hasOwn(values, required)) throw new Error("Falta la opción obligatoria " + required + ".");
  }
  const revision = Object.hasOwn(values, "--revision") ? parseInteger(values["--revision"], "--revision", 0) : 0;
  const options = {};
  const numericOptions = [
    ["--max-code-points", "maxCodePoints"],
    ["--max-numeric-candidates", "maxNumericCandidates"],
    ["--max-punctuation-marks", "maxPunctuationMarks"]
  ];
  for (const [flag, key] of numericOptions) {
    if (Object.hasOwn(values, flag)) options[key] = parseInteger(values[flag], flag, 1);
  }
  return Object.freeze({
    help: false,
    language: values["--language"],
    variantTag: values["--variant"],
    projectId: values["--project-id"],
    documentId: values["--document-id"],
    input: values["--input"],
    revision,
    options: Object.freeze(options),
    includeSpans: flags.has("--include-spans"),
    pretty: flags.has("--pretty")
  });
}

function parseInteger(value, label, minimum) {
  if (!/^(0|[1-9][0-9]*)$/u.test(value)) throw new Error(label + " debe ser un entero decimal no negativo.");
  const parsed = Number(value);
  if (!Number.isSafeInteger(parsed) || parsed < minimum) {
    throw new Error(label + " está fuera del rango permitido.");
  }
  return parsed;
}

export function resolveDeclaredSourceVariant(catalog, language, variantTag) {
  if (typeof language !== "string" || !catalog.packages.has(language)) {
    throw new TypeError("El idioma declarado no pertenece al catálogo de 30 idiomas.");
  }
  if (typeof variantTag !== "string" || variantTag.trim() !== variantTag || variantTag.length === 0) {
    throw new TypeError("La variante declarada no es válida.");
  }
  const languagePackage = catalog.packages.get(language);
  const canonicalTag = languagePackage.targetVariantTags.find(tag =>
    tag.toLowerCase() === variantTag.toLowerCase()
  );
  if (!canonicalTag) {
    throw new Error("La variante " + variantTag + " no está registrada para el idioma " + language + ".");
  }
  const variantProfile = resolveSourceLanguageVariantProfile(language, canonicalTag);
  return Object.freeze({
    baseLanguage: language,
    variantTag: canonicalTag,
    variantCatalogVersion: "1.0.0",
    variantProfileStatus: variantProfile.ruleCoverage,
    variantProfile
  });
}

function summarizeObservation(observation) {
  const textUnits = observation.textUnits;
  const structure = observation.sourceStructure;
  const quotes = observation.quoteBoundaries;
  const numbers = observation.numericSequences;
  const punctuation = observation.punctuation;
  const graphemes = observation.graphemeSegmentation;
  let unresolvedGraphemeCount = 0;
  let unresolvedRunIndex = 0;
  for (const cluster of graphemes.clusters) {
    while (unresolvedRunIndex < textUnits.unresolvedRuns.length &&
      textUnits.unresolvedRuns[unresolvedRunIndex].end <= cluster.start) {
      unresolvedRunIndex += 1;
    }
    const unresolvedRun = textUnits.unresolvedRuns[unresolvedRunIndex];
    if (unresolvedRun && cluster.start >= unresolvedRun.start && cluster.end <= unresolvedRun.end) {
      unresolvedGraphemeCount += 1;
    }
  }
  const unresolvedCodePointCount = textUnits.unresolvedRuns.reduce(
    (sum, item) => sum + Array.from(item.surface).length, 0
  );
  return Object.freeze({
    source: Object.freeze({
      codePoints: observation.counts.codePoints,
      utf16Units: observation.counts.utf16Units,
      malformedSurrogates: observation.counts.malformedSurrogates,
      scripts: observation.counts.scripts,
      categories: observation.counts.categories,
      strongDirections: observation.counts.strongDirections
    }),
    orthographicEvidence: Object.freeze({
      processingStatus: observation.orthographicEvidence.processingStatus,
      processedTextUnits: observation.orthographicEvidence.processedTextUnits,
      assessment: observation.orthographicEvidence.assessment
    }),
    graphemes: Object.freeze({
      status: graphemes.status,
      clusterCount: graphemes.clusters.length,
      processedCodePointCount: graphemes.processedCodePointCount,
      unprocessedRange: graphemes.unprocessedRange
    }),
    structure: Object.freeze({
      status: structure.status,
      ...structure.counts,
      unprocessedRange: structure.unprocessedRange
    }),
    textUnits: Object.freeze({
      status: textUnits.status,
      strategy: textUnits.strategy,
      algorithmCoverage: textUnits.algorithmCoverage,
      ...textUnits.counts,
      unresolvedRuns: textUnits.unresolvedRuns.length,
      icuSegmentation: Object.freeze({
        status: textUnits.icuWordSegmentationStatus,
        locale: textUnits.icuWordSegmenterLocale,
        wordLikeSegments: textUnits.icuWordSegments.length,
        unresolvedRunCandidates: textUnits.icuWordCandidates.length
      }),
      unresolvedGraphemeCount,
      unresolvedCodePointCount,
      unprocessedRange: textUnits.unprocessedRange
    }),
    quotes: Object.freeze({
      status: quotes.status,
      quotedSpanCount: quotes.quotedSpans.length,
      openCandidateCount: quotes.openCandidates.length,
      delimiterCount: quotes.delimiters.length,
      unmatchedClosingCount: quotes.unmatchedClosingCount,
      maximumNestingDepth: quotes.maximumNestingDepth,
      unprocessedRange: quotes.unprocessedRange
    }),
    numbers: Object.freeze({
      status: numbers.status,
      digitCount: numbers.digitCount,
      ideographicNumeralCount: numbers.ideographicNumeralCount,
      numericSymbolCount: numbers.numericSymbolCount,
      candidateCount: numbers.candidates.length,
      countsByNumericSystem: numbers.countsByNumericSystem,
      unprocessedRange: numbers.unprocessedRange
    }),
    punctuation: Object.freeze({
      status: punctuation.status,
      markCount: punctuation.markCount,
      unprocessedRange: punctuation.unprocessedRange
    }),
    rtlOrthographicMarks: Object.freeze({
      status: observation.rtlOrthographicMarks.status,
      version: observation.rtlOrthographicMarks.version,
      processedTextUnits: observation.rtlOrthographicMarks.processedTextUnits,
      markCount: observation.rtlOrthographicMarks.markCount,
      clusterCount: observation.rtlOrthographicMarks.clusterCount,
      attachedMarkCount: observation.rtlOrthographicMarks.attachedMarkCount,
      unattachedMarkCount: observation.rtlOrthographicMarks.unattachedMarkCount,
      familyCounts: observation.rtlOrthographicMarks.familyCounts,
      unprocessedRange: observation.rtlOrthographicMarks.unprocessedRange
    }),
    indicOrthographicMarks: Object.freeze({
      status: observation.indicOrthographicMarks.status,
      version: observation.indicOrthographicMarks.version,
      processedTextUnits: observation.indicOrthographicMarks.processedTextUnits,
      markCount: observation.indicOrthographicMarks.markCount,
      clusterCount: observation.indicOrthographicMarks.clusterCount,
      attachedMarkCount: observation.indicOrthographicMarks.attachedMarkCount,
      unattachedMarkCount: observation.indicOrthographicMarks.unattachedMarkCount,
      familyCounts: observation.indicOrthographicMarks.familyCounts,
      unprocessedRange: observation.indicOrthographicMarks.unprocessedRange
    })
  });
}

export async function acquireSourceText({
  language,
  variantTag,
  projectId,
  documentId,
  revision = 0,
  text,
  options = {},
  includeSpans = false,
  catalog = null
}) {
  if (typeof text !== "string") throw new TypeError("El texto fuente debe ser una cadena UTF-8 decodificada.");
  if (typeof projectId !== "string" || !projectId.trim() || projectId.length > 256) {
    throw new TypeError("projectId debe ser una cadena no vacía de hasta 256 caracteres.");
  }
  if (typeof documentId !== "string" || !documentId.trim() || documentId.length > 256) {
    throw new TypeError("documentId debe ser una cadena no vacía de hasta 256 caracteres.");
  }
  if (!Number.isSafeInteger(revision) || revision < 0) {
    throw new RangeError("revision debe ser un entero seguro no negativo.");
  }
  const targetCatalog = catalog ?? await loadArea2SourceCorpusTargetCatalog();
  const declaredVariant = resolveDeclaredSourceVariant(targetCatalog, language, variantTag);
  const profile = getSourceLanguageAcquisitionProfile(language);
  const snapshot = Object.freeze({
    projectId,
    documentId,
    revision,
    language,
    text,
    sourceFormat: "txt"
  });
  const observation = observeNarrativeSourceSurface(snapshot, options);
  const report = {
    schemaVersion: "1.0.0",
    tool: "area2-direct-source-text-acquisition",
    toolVersion: SOURCE_TEXT_ACQUISITION_CLI_VERSION,
    extractorVersion: SOURCE_SURFACE_OBSERVATIONS_VERSION,
    sourceFingerprintSha256: sha256Utf8(text),
    sourceTextIncluded: false,
    sourceSurfacesIncluded: includeSpans,
    privacyMode: includeSpans ? "surfaces-explicitly-included" : "aggregate-only",
    projectId,
    documentId,
    revision,
    declaredLanguage: language,
    declaredVariant: declaredVariant.variantTag,
    variantCatalogVersion: declaredVariant.variantCatalogVersion,
    variantAssessment: assessSourceLanguageVariant(language, declaredVariant.variantTag, text),
    variantProfileStatus: declaredVariant.variantProfileStatus,
    languageProfileId: profile.profileId,
    languageProfileVersion: observation.languageProfileVersion,
    declaredDirection: observation.declaredDirection,
    languageFit: observation.languageFit,
    status: observation.status,
    processedTextUnits: observation.processedTextUnits,
    signals: summarizeObservation(observation),
    unprocessedRange: observation.unprocessedRange,
    warnings: observation.warnings,
    omissions: observation.omissions,
    ...(includeSpans ? { observation } : {})
  };
  return Object.freeze(report);
}

async function readInputBytes(inputPath) {
  if (inputPath === "-") {
    const chunks = [];
    let total = 0;
    for await (const chunk of process.stdin) {
      const bytes = Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk);
      total += bytes.byteLength;
      if (total > MAX_SOURCE_TEXT_INPUT_BYTES) {
        throw new RangeError("La entrada supera el límite de 8 MiB del CLI.");
      }
      chunks.push(bytes);
    }
    return Buffer.concat(chunks, total);
  }
  const absolutePath = resolve(inputPath);
  const handle = await open(absolutePath, "r");
  try {
    const info = await handle.stat();
    if (!info.isFile()) throw new Error("--input debe apuntar a un archivo regular o a stdin (-).");
    if (info.size > MAX_SOURCE_TEXT_INPUT_BYTES) {
      throw new RangeError("El archivo supera el límite de 8 MiB del CLI.");
    }
    return await handle.readFile();
  } finally {
    await handle.close();
  }
}

export function decodeSourceTextUtf8(bytes) {
  if (!(bytes instanceof Uint8Array)) throw new TypeError("La entrada binaria debe ser Uint8Array.");
  if (bytes.byteLength > MAX_SOURCE_TEXT_INPUT_BYTES) {
    throw new RangeError("La entrada supera el límite de 8 MiB del CLI.");
  }
  let text;
  try {
    text = new TextDecoder("utf-8", { fatal: true, ignoreBOM: true }).decode(bytes);
  } catch {
    throw new TypeError("El texto fuente no contiene UTF-8 válido; no se sustituirán bytes silenciosamente.");
  }
  if (text.startsWith("\uFEFF")) throw new TypeError("El texto fuente no admite BOM UTF-8; no se normaliza la entrada.");
  return text;
}

export async function runSourceTextCli(argv = process.argv.slice(2), io = process) {
  const args = parseSourceTextCliArguments(argv);
  if (args.help) {
    io.stdout.write(HELP + "\n");
    return 0;
  }
  const bytes = await readInputBytes(args.input);
  const text = decodeSourceTextUtf8(bytes);
  const report = await acquireSourceText({
    language: args.language,
    variantTag: args.variantTag,
    projectId: args.projectId,
    documentId: args.documentId,
    revision: args.revision,
    text,
    options: args.options,
    includeSpans: args.includeSpans
  });
  io.stdout.write(JSON.stringify(report, null, args.pretty ? 2 : 0) + "\n");
  return 0;
}

const invokedPath = process.argv[1] ? resolve(process.argv[1]) : "";
const modulePath = fileURLToPath(import.meta.url);
if (invokedPath !== "" && invokedPath === modulePath) {
  runSourceTextCli().then(code => {
    process.exitCode = code;
  }).catch(error => {
    const message = error instanceof Error ? error.message : "Error desconocido de adquisición.";
    process.stderr.write(JSON.stringify({ error: message }) + "\n");
    process.exitCode = 2;
  });
}
