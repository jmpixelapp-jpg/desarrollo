#!/usr/bin/env node
/**
 * Auditor de residuos de segmentación CJK sobre los escritos originales de Área 2.
 * Agrupa estructura Unicode, offsets y recurrencia sin publicar superficies ni IDs.
 */
import { createHash } from "node:crypto";
import { lstat, readFile, readdir, realpath, mkdir, writeFile } from "node:fs/promises";
import { dirname, isAbsolute, relative, resolve, sep } from "node:path";
import { fileURLToPath } from "node:url";
import { observeNarrativeTextUnits } from "../dist/index.js";
import { loadArea2SourceCorpusTargetCatalog } from "./source-corpus-target-catalog.mjs";

const HERE = dirname(fileURLToPath(import.meta.url));
export const DEFAULT_CJK_RESIDUAL_REPORT = resolve(HERE, "../reports/cjk-residual-pattern-audit.json");
export const CJK_RESIDUAL_LANGUAGES = Object.freeze(["zh", "ja", "th"]);
const GRAPHEME_SEGMENTER = new Intl.Segmenter("und", { granularity: "grapheme" });
const SCRIPT_TESTS = Object.freeze([
  ["Han", /\p{Script=Han}/u],
  ["Hiragana", /\p{Script=Hiragana}/u],
  ["Katakana", /\p{Script=Katakana}/u],
  ["Thai", /\p{Script=Thai}/u],
  ["Hangul", /\p{Script=Hangul}/u],
  ["Latin", /\p{Script=Latin}/u]
]);

function fail(message) {
  throw new Error("Auditor de residuos CJK: " + message);
}

function isWithin(root, candidate) {
  const value = relative(root, candidate);
  return value === "" || (value !== ".." && !value.startsWith(".." + sep) && !isAbsolute(value));
}

function isPlainRecord(value) {
  if (typeof value !== "object" || value === null || Array.isArray(value)) return false;
  const prototype = Object.getPrototypeOf(value);
  return prototype === Object.prototype || prototype === null;
}

function classifyGrapheme(surface) {
  const codePoints = Array.from(surface);
  const hasLetter = codePoints.some(value => /\p{L}/u.test(value));
  const hasMark = codePoints.some(value => /\p{M}/u.test(value));
  const hasNumber = codePoints.some(value => /\p{N}/u.test(value));
  const hasFormatControl = codePoints.some(value => /\p{Cf}/u.test(value));
  const script = SCRIPT_TESTS.find(([, pattern]) => codePoints.some(value => pattern.test(value)))?.[0] ?? "Other";
  const category = hasLetter ? "Letter" : hasMark ? "Mark" : hasNumber ? "Number" : "Other";
  return { category, script, hasMark, hasFormatControl, nfcChanged: surface.normalize("NFC") !== surface };
}

function runLengthBin(length) {
  if (length === 1) return "1";
  if (length === 2) return "2";
  if (length <= 4) return "3-4";
  if (length <= 8) return "5-8";
  if (length <= 16) return "9-16";
  return "17+";
}

function emptyLanguageStats(language) {
  return {
    language,
    documents: 0,
    completeDocuments: 0,
    partialDocuments: 0,
    codePoints: 0,
    graphemes: 0,
    unresolvedRuns: 0,
    unresolvedGraphemes: 0,
    unresolvedCodePoints: 0,
    unresolvedPer1000Graphemes: 0,
    maxRunGraphemes: 0,
    runsByGraphemeLength: { "1": 0, "2": 0, "3-4": 0, "5-8": 0, "9-16": 0, "17+": 0 },
    graphemeCategories: { Letter: 0, Mark: 0, Number: 0, Other: 0 },
    scripts: { Han: 0, Hiragana: 0, Katakana: 0, Thai: 0, Hangul: 0, Latin: 0, Other: 0 },
    unicode: { graphemesWithCombiningMarks: 0, graphemesChangedByNfc: 0, formatControlCodePoints: 0 },
    wordBoundaryAlignment: { startAlignedRuns: 0, endAlignedRuns: 0, exactWordRuns: 0, bothBoundaryRuns: 0, neitherBoundaryRuns: 0 },
    icuWordTiling: { candidateSegments: 0, fullyTiledRuns: 0, multiWordTiledRuns: 0, partiallyTiledRuns: 0, uncoveredRuns: 0, coveredUtf16Units: 0 },
    sourceOffsets: { checkedRuns: 0, exactMatches: 0, mismatches: 0 }
  };
}

function emptyTagStats(tag) {
  const stats = emptyLanguageStats(tag);
  delete stats.language;
  return { tag, ...stats };
}

function createWordBoundaryIndex(wordSegments) {
  const starts = new Set();
  const ends = new Set();
  const exact = new Set();
  let previousEnd = 0;
  for (const item of wordSegments) {
    if (!Number.isSafeInteger(item.start) || !Number.isSafeInteger(item.end) ||
        item.start < previousEnd || item.end <= item.start) {
      fail("Intl.Segmenter devolvió segmentos desordenados o con spans inválidos.");
    }
    starts.add(item.start);
    ends.add(item.end);
    exact.add(item.start + ":" + item.end);
    previousEnd = item.end;
  }
  return Object.freeze({ segments: wordSegments, starts, ends, exact });
}

function firstWordSegmentEndingAfter(segments, offset) {
  let low = 0;
  let high = segments.length;
  while (low < high) {
    const middle = low + Math.floor((high - low) / 2);
    if (segments[middle].end <= offset) low = middle + 1;
    else high = middle;
  }
  return low;
}

function aggregateWordBoundaryMetrics(statsTargets, run, index) {
  const startsAtWord = index.starts.has(run.start);
  const endsAtWord = index.ends.has(run.end);
  for (const stats of statsTargets) {
    if (startsAtWord) stats.wordBoundaryAlignment.startAlignedRuns += 1;
    if (endsAtWord) stats.wordBoundaryAlignment.endAlignedRuns += 1;
    if (startsAtWord && endsAtWord) stats.wordBoundaryAlignment.bothBoundaryRuns += 1;
    if (!startsAtWord && !endsAtWord) stats.wordBoundaryAlignment.neitherBoundaryRuns += 1;
    if (index.exact.has(run.start + ":" + run.end)) stats.wordBoundaryAlignment.exactWordRuns += 1;
  }

  const segments = index.segments;
  const first = firstWordSegmentEndingAfter(segments, run.start);
  let overlappingCount = 0;
  let containedCount = 0;
  let containedCoveredUnits = 0;
  let cursor = run.start;
  let contiguous = true;
  for (let position = first; position < segments.length; position += 1) {
    const segment = segments[position];
    if (segment.start >= run.end) break;
    if (segment.end <= run.start) continue;
    overlappingCount += 1;
    if (segment.start >= run.start && segment.end <= run.end) {
      containedCount += 1;
      containedCoveredUnits += segment.end - segment.start;
      if (segment.start !== cursor) contiguous = false;
      else cursor = segment.end;
    }
  }

  const fullyTiled = containedCount > 0 && contiguous && cursor === run.end;
  for (const stats of statsTargets) {
    stats.icuWordTiling.candidateSegments += containedCount;
    if (fullyTiled) {
      stats.icuWordTiling.fullyTiledRuns += 1;
      stats.icuWordTiling.coveredUtf16Units += run.end - run.start;
      if (containedCount > 1) stats.icuWordTiling.multiWordTiledRuns += 1;
    } else if (overlappingCount > 0) {
      stats.icuWordTiling.partiallyTiledRuns += 1;
      stats.icuWordTiling.coveredUtf16Units += containedCoveredUnits;
    } else {
      stats.icuWordTiling.uncoveredRuns += 1;
    }
  }
}

async function discoverJsonlFiles(dataRoot) {
  const root = await realpath(resolve(dataRoot));
  const entries = await readdir(root, { withFileTypes: true });
  const corpusDirectories = entries
    .filter(entry => entry.name.startsWith("original-written-"))
    .sort((a, b) => a.name.localeCompare(b.name));
  if (corpusDirectories.some(entry => entry.isSymbolicLink())) {
    fail("no se admiten directorios de corpus que sean enlaces simbólicos.");
  }
  const files = [];
  async function walk(directory) {
    const children = await readdir(directory, { withFileTypes: true });
    for (const child of children.sort((a, b) => a.name.localeCompare(b.name))) {
      const absolute = resolve(directory, child.name);
      const info = await lstat(absolute);
      if (info.isSymbolicLink()) fail("no se admiten enlaces simbólicos dentro del corpus.");
      if (child.isDirectory()) {
        await walk(absolute);
      } else if (child.isFile() && child.name.endsWith(".jsonl")) {
        const actual = await realpath(absolute);
        if (!isWithin(root, actual)) fail("un JSONL resuelve fuera de data/.");
        files.push(actual);
      }
    }
  }
  for (const directory of corpusDirectories) {
    if (!directory.isDirectory()) continue;
    const absolute = resolve(root, directory.name);
    const actual = await realpath(absolute);
    if (!isWithin(root, actual)) fail("un directorio de corpus resuelve fuera de data/.");
    await walk(actual);
  }
  return { root, files: files.sort() };
}

async function readJsonl(filePath, dataRoot) {
  const info = await lstat(filePath);
  if (info.isSymbolicLink() || !info.isFile() || info.size <= 0 || info.size > 32 * 1024 * 1024) {
    fail("cada JSONL debe ser regular, no vacío y de hasta 32 MiB.");
  }
  const bytes = await readFile(filePath);
  let content;
  try {
    content = new TextDecoder("utf-8", { fatal: true }).decode(bytes);
  } catch {
    fail("un JSONL contiene bytes UTF-8 inválidos.");
  }
  if (content.startsWith("\uFEFF")) fail("no se admite BOM UTF-8.");
  const lines = content.split(/\r?\n/u);
  if (lines.at(-1) === "") lines.pop();
  if (lines.length === 0 || lines.some(line => !line.trim())) {
    fail("un JSONL contiene líneas vacías.");
  }
  const records = lines.map((line, index) => {
    let value;
    try {
      value = JSON.parse(line);
    } catch {
      fail("JSON inválido en " + relative(dataRoot, filePath).split(sep).join("/") + ":" + (index + 1));
    }
    if (!isPlainRecord(value)) fail("registro JSON no plano en línea " + (index + 1));
    return value;
  });
  return {
    records,
    relativePath: relative(dataRoot, filePath).split(sep).join("/"),
    bytes: bytes.byteLength
  };
}

function aggregateRun(language, text, run, stats, shapeIndex) {
  if (!Number.isSafeInteger(run.start) || !Number.isSafeInteger(run.end) ||
      run.start < 0 || run.end < run.start || run.end > text.length ||
      typeof run.surface !== "string") {
    fail("un tramo no resuelto contiene offsets inválidos.");
  }
  stats.sourceOffsets.checkedRuns += 1;
  if (text.slice(run.start, run.end) === run.surface) stats.sourceOffsets.exactMatches += 1;
  else stats.sourceOffsets.mismatches += 1;

  const graphemes = [...GRAPHEME_SEGMENTER.segment(run.surface)];
  const runLength = graphemes.length;
  stats.unresolvedRuns += 1;
  stats.unresolvedGraphemes += runLength;
  stats.unresolvedCodePoints += Array.from(run.surface).length;
  stats.maxRunGraphemes = Math.max(stats.maxRunGraphemes, runLength);
  stats.runsByGraphemeLength[runLengthBin(runLength)] += 1;

  const shape = createHash("sha256").update(language + "\u0000" + run.surface.normalize("NFC"), "utf8").digest("hex");
  const previous = shapeIndex.get(shape) ?? { occurrences: 0, documents: new Set() };
  previous.occurrences += 1;
  previous.documents.add(run.documentId);
  shapeIndex.set(shape, previous);

  for (const item of graphemes) {
    const classification = classifyGrapheme(item.segment);
    stats.graphemeCategories[classification.category] += 1;
    stats.scripts[classification.script] += 1;
    if (classification.hasMark) stats.unicode.graphemesWithCombiningMarks += 1;
    if (classification.nfcChanged) stats.unicode.graphemesChangedByNfc += 1;
    for (const value of item.segment) {
      if (/\p{Cf}/u.test(value)) stats.unicode.formatControlCodePoints += 1;
    }
  }
}

export async function auditCjkResidualPatterns({
  dataRoot = resolve(HERE, "../data"),
  reportPath = DEFAULT_CJK_RESIDUAL_REPORT,
  writeReport = false,
  observe = observeNarrativeTextUnits
} = {}) {
  const discovered = await discoverJsonlFiles(dataRoot);
  if (discovered.files.length === 0) fail("no se encontraron JSONL en data/original-written-*.");
  const targetCatalog = await loadArea2SourceCorpusTargetCatalog();
  const cjkTargets = targetCatalog.targets.filter(item => CJK_RESIDUAL_LANGUAGES.includes(item.baseLanguage));
  const targetByTag = new Map(cjkTargets.map(item => [item.languageTag, item]));
  const statsByLanguage = new Map(CJK_RESIDUAL_LANGUAGES.map(language => [language, emptyLanguageStats(language)]));
  const shapeIndexes = new Map(CJK_RESIDUAL_LANGUAGES.map(language => [language, new Map()]));
  const statsByTag = new Map(cjkTargets.map(item => [item.languageTag, emptyTagStats(item.languageTag)]));
  const shapeIndexesByTag = new Map(cjkTargets.map(item => [item.languageTag, new Map()]));
  const seenDocumentIds = new Set();
  const fileSummaries = [];
  let sourceDocuments = 0;
  let cjkDocuments = 0;
  let totalSourceBytes = 0;

  for (const filePath of discovered.files) {
    const file = await readJsonl(filePath, discovered.root);
    totalSourceBytes += file.bytes;
    let fileCjkDocuments = 0;
    for (const record of file.records) {
      if (!CJK_RESIDUAL_LANGUAGES.includes(record.baseLanguage)) continue;
      if (typeof record.documentId !== "string" || !record.documentId.trim() || seenDocumentIds.has(record.documentId)) {
        fail("documentId CJK ausente o duplicado entre archivos.");
      }
      if (typeof record.text !== "string" || !record.text) fail("texto CJK ausente.");
      seenDocumentIds.add(record.documentId);
      sourceDocuments += 1;
      cjkDocuments += 1;
      fileCjkDocuments += 1;
      const language = record.baseLanguage;
      const stats = statsByLanguage.get(language);
      const tag = record.variantTag;
      const target = typeof tag === "string" ? targetByTag.get(tag) : null;
      if (!target || target.baseLanguage !== language) {
        fail("un documento CJK contiene un tag ausente o no registrado para su idioma.");
      }
      const tagStats = statsByTag.get(tag);
      if (!tagStats) fail("no existe una fila CJK para el tag " + tag + ".");
      stats.documents += 1;
      tagStats.documents += 1;
      const codePoints = Array.from(record.text).length;
      const graphemes = [...GRAPHEME_SEGMENTER.segment(record.text)].length;
      stats.codePoints += codePoints;
      tagStats.codePoints += codePoints;
      stats.graphemes += graphemes;
      tagStats.graphemes += graphemes;

      const observation = observe({
        projectId: "AREA2-CJK-RESIDUAL-PATTERN-AUDIT",
        documentId: record.documentId,
        revision: Number.isSafeInteger(record.revision) && record.revision >= 0 ? record.revision : 0,
        language,
        text: record.text
      });
      if (!observation || !Array.isArray(observation.unresolvedRuns)) {
        fail("el observador no devolvió unresolvedRuns para un documento CJK.");
      }
      if (observation.status === "complete") {
        stats.completeDocuments += 1;
        tagStats.completeDocuments += 1;
      } else {
        stats.partialDocuments += 1;
        tagStats.partialDocuments += 1;
      }

      const wordSegments = Array.isArray(observation.icuWordSegments)
        ? observation.icuWordSegments.map(item => ({ start: item.start, end: item.end }))
        : [...new Intl.Segmenter(language, { granularity: "word" }).segment(record.text)]
          .filter(item => item.isWordLike)
          .map(item => ({ start: item.index, end: item.index + item.segment.length }));
      const wordBoundaryIndex = createWordBoundaryIndex(wordSegments);
      for (const run of observation.unresolvedRuns) {
        aggregateWordBoundaryMetrics([stats, tagStats], run, wordBoundaryIndex);
        aggregateRun(language, record.text, { ...run, documentId: record.documentId }, stats, shapeIndexes.get(language));
        aggregateRun(language, record.text, { ...run, documentId: record.documentId }, tagStats, shapeIndexesByTag.get(tag));
      }
    }
    if (fileCjkDocuments > 0) {
      fileSummaries.push({ path: file.relativePath, records: file.records.length, cjkDocuments: fileCjkDocuments });
    }
  }

  if (cjkDocuments === 0) fail("no se encontraron documentos zh/ja/th.");
  const languages = [...statsByLanguage.values()].map(stats => {
    stats.unresolvedPer1000Graphemes = stats.graphemes
      ? Number((stats.unresolvedGraphemes * 1000 / stats.graphemes).toFixed(2))
      : 0;
    const shapes = [...shapeIndexes.get(stats.language).values()];
    const repeated = shapes.filter(item => item.documents.size >= 2);
    stats.repeatedResidualShapes = repeated.length;
    stats.repeatedResidualOccurrences = repeated.reduce((sum, item) => sum + item.occurrences, 0);
    stats.uniqueResidualShapes = shapes.length;
    delete stats._internal;
    return stats;
  });

  const byTag = [...statsByTag.values()].map(stats => {
    stats.unresolvedPer1000Graphemes = stats.graphemes
      ? Number((stats.unresolvedGraphemes * 1000 / stats.graphemes).toFixed(2))
      : 0;
    const shapes = [...shapeIndexesByTag.get(stats.tag).values()];
    const repeated = shapes.filter(item => item.documents.size >= 2);
    stats.repeatedResidualShapes = repeated.length;
    stats.repeatedResidualOccurrences = repeated.reduce((sum, item) => sum + item.occurrences, 0);
    stats.uniqueResidualShapes = shapes.length;
    delete stats._internal;
    return stats;
  }).sort((left, right) => left.tag.localeCompare(right.tag));

  const report = {
    schemaVersion: "1.0.0",
    reportId: "AREA2-CJK-RESIDUAL-PATTERN-AUDIT",
    generatedAt: new Date().toISOString(),
    algorithm: "source-text-units-v0.7.0-plus-acquisition-icu-advisory-spans-and-unicode-shape-audit",
    sourceFileCount: discovered.files.length,
    sourceDocumentCount: sourceDocuments,
    cjkDocumentCount: cjkDocuments,
    totalSourceBytes: totalSourceBytes,
    languages,
    byTag,
    files: fileSummaries.sort((a, b) => a.path.localeCompare(b.path)),
    privacy: {
      sourceTextIncluded: false,
      unresolvedSurfacesIncluded: false,
      documentIdsIncluded: false,
      sourceIdsIncluded: false,
      residualShapeHashesIncluded: false
    },
    interpretation: "not-started",
    gateEffect: "none"
  };

  if (writeReport) {
    await mkdir(dirname(resolve(reportPath)), { recursive: true });
    await writeFile(resolve(reportPath), JSON.stringify(report, null, 2) + "\n", { flag: "w" });
  }
  return report;
}

function parseArguments(argv) {
  const options = { writeReport: true, reportPath: DEFAULT_CJK_RESIDUAL_REPORT };
  for (let index = 0; index < argv.length; index += 1) {
    const token = argv[index];
    if (token === "--no-report") options.writeReport = false;
    else if (token === "--output") {
      const value = argv[index + 1];
      if (!value || value.startsWith("--")) throw new Error("Falta el valor para --output.");
      options.reportPath = resolve(value);
      index += 1;
    } else if (token === "--help") options.help = true;
    else throw new Error("Opción no admitida: " + token);
  }
  return options;
}

export async function runCjkResidualAuditCli(argv = process.argv.slice(2), io = process) {
  const options = parseArguments(argv);
  if (options.help) {
    io.stdout.write(
      "Auditor de patrones residuales CJK — Área 2\n" +
      "Uso: node scripts/audit-cjk-residual-patterns.mjs [--output PATH] [--no-report]\n\n" +
      "Recorre todos los JSONL original-written-*, procesa zh/ja/th y agrupa longitudes,\n" +
      "categorías Unicode, scripts, límites de palabra, offsets y formas recurrentes.\n" +
      "No incluye superficies fuente, IDs ni hashes en el informe.\n"
    );
    return 0;
  }
  const report = await auditCjkResidualPatterns(options);
  io.stdout.write(JSON.stringify(report, null, 2) + "\n");
  return report.languages.every(item =>
    item.partialDocuments === 0 &&
    item.sourceOffsets.mismatches === 0
  ) ? 0 : 2;
}

const invokedPath = process.argv[1] ? resolve(process.argv[1]) : "";
if (invokedPath === fileURLToPath(import.meta.url)) {
  runCjkResidualAuditCli().then(code => { process.exitCode = code; }).catch(error => {
    const message = error instanceof Error ? error.message : "Error de auditoría CJK desconocido.";
    process.stderr.write(JSON.stringify({ error: message }) + "\n");
    process.exitCode = 2;
  });
}
