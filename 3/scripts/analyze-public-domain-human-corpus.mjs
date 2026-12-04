import { createHash } from "node:crypto";
import { readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { understandMultilingualDocument } from "../dist/multilingual-document-understanding.js";

const AREA_ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
function extractMarkdownBody(content, recordId) {
  const separator = content.indexOf("\n---", 4);
  if (!content.startsWith("---\n") || separator < 0) throw new Error(recordId + ": frontmatter Markdown inválido.");
  const body = content.slice(separator + 4).trim();
  if (!body) throw new Error(recordId + ": texto fuente vacío.");
  return body;
}
function truncateAtCodePointBoundary(text, maxUnits) {
  if (maxUnits === undefined || maxUnits === null || text.length <= maxUnits) return text;
  let end = maxUnits;
  const last = text.charCodeAt(end - 1);
  const next = text.charCodeAt(end);
  if (last >= 0xd800 && last <= 0xdbff && next >= 0xdc00 && next <= 0xdfff) end -= 1;
  return text.slice(0, end);
}
function parseArgs(args) {
  let outputPath;
  let maxTextUnitsPerDocument;
  for (let index = 0; index < args.length; index += 1) {
    const arg = args[index];
    if (arg === "--help" || arg === "-h") return { help: true };
    if (arg === "--output" && args[index + 1]) { outputPath = path.resolve(args[++index]); continue; }
    if (arg === "--max-text-units-per-document" && args[index + 1]) {
      const value = Number(args[++index]);
      if (!Number.isSafeInteger(value) || value < 500 || value > 2_000_000) {
        throw new RangeError("--max-text-units-per-document debe estar entre 500 y 2.000.000.");
      }
      maxTextUnitsPerDocument = value;
      continue;
    }
    throw new TypeError("Argumento no reconocido: " + arg);
  }
  if (!outputPath) throw new TypeError("--output es obligatorio para guardar el informe.");
  return { help: false, outputPath, maxTextUnitsPerDocument };
}

export async function analyzePublicDomainHumanCorpus({
  assertExternalCorpusOperationDisabled("analyze-public-domain-human-corpus.mjs");
  root = AREA_ROOT,
  maxTextUnitsPerDocument = null
} = {}) {
  if (maxTextUnitsPerDocument !== null &&
      (!Number.isSafeInteger(maxTextUnitsPerDocument) || maxTextUnitsPerDocument < 500 ||
       maxTextUnitsPerDocument > 2_000_000)) {
    throw new RangeError("maxTextUnitsPerDocument fuera del límite permitido.");
  }
  const manifestPath = path.join(root, "corpus", "human", "manifest.json");
  const manifestBytes = await readFile(manifestPath);
  const manifest = JSON.parse(new TextDecoder("utf-8", { fatal: true }).decode(manifestBytes));
  if (manifest.schemaVersion !== "public-domain-human-corpus-manifest-1.0.0" ||
      !Array.isArray(manifest.records) || manifest.records.length === 0) {
    throw new TypeError("Manifiesto del corpus humano público inválido.");
  }
  const reports = [];
  const failures = [];
  for (const record of manifest.records) {
    try {
      const relativePath = record.targetFile;
      if (typeof relativePath !== "string" || relativePath.startsWith("/") ||
          relativePath.split("/").includes("..") || relativePath.includes("\\")) {
        throw new Error("Ruta de muestra insegura.");
      }
      const filePath = path.resolve(root, relativePath);
      const corpusRoot = path.resolve(root, "corpus", "human") + path.sep;
      if (!filePath.startsWith(corpusRoot)) throw new Error("Muestra fuera del directorio de corpus.");
      const bytes = await readFile(filePath);
      const content = new TextDecoder("utf-8", { fatal: true }).decode(bytes);
      const fullText = extractMarkdownBody(content, record.recordId);
      const analyzedText = truncateAtCodePointBoundary(fullText, maxTextUnitsPerDocument);
      const snapshot = {
        projectId: "comprension-30-public-domain-corpus",
        documentId: record.recordId,
        revision: 1,
        language: record.language,
        title: record.title,
        text: analyzedText,
        sourceFormat: "md"
      };
      const result = understandMultilingualDocument(snapshot);
      reports.push({
        recordId: record.recordId,
        language: record.language,
        locale: record.locale,
        title: record.title,
        author: record.author,
        publicationYear: record.publicationYear,
        sourceUrl: record.sourceUrl,
        sourceFile: relativePath,
        sourceFileSha256: createHash("sha256").update(bytes).digest("hex"),
        analyzedTextSha256: createHash("sha256").update(analyzedText, "utf8").digest("hex"),
        sourceTextUtf16Units: fullText.length,
        analyzedTextUtf16Units: analyzedText.length,
        analysisWindow: analyzedText.length === fullText.length ? "full-document" : "bounded-prefix",
        counts: result.counts,
        integrityFindingCounts: result.integrity.findingCounts,
        integrityNormalizationWouldChangeText: result.integrity.normalization.changed,
        integrityNewlineStyles: result.integrity.newlineStyles,
        interpretationStatus: result.interpretationStatus,
        limitations: result.limitations
      });
    } catch (error) {
      failures.push({ recordId: record.recordId, language: record.language, error: String(error?.message ?? error) });
    }
  }
  const byLanguage = Object.fromEntries(reports.map(row => [row.language, {
    recordId: row.recordId,
    locale: row.locale,
    title: row.title,
    analysisWindow: row.analysisWindow,
    utf16Units: row.counts.utf16Units,
    sentences: row.counts.sentences,
    clauseBoundaryHypotheses: row.counts.clauseBoundaryHypotheses,
    connectiveCandidates: row.counts.connectiveCandidates,
    negationCandidates: row.counts.negationCandidates,
    modalityCandidates: row.counts.modalityCandidates,
    verbalFormCandidates: row.counts.verbalFormCandidates,
    quotedDialogueCandidates: row.counts.quotedDialogueCandidates,
    pronounReferenceCandidates: row.counts.pronounReferenceCandidates,
    narrativeSignals: row.counts.narrativeSignals,
    narrativeEventCandidates: row.counts.narrativeEventCandidates,
    temporalRelationCandidates: row.counts.temporalRelationCandidates,
    causalFragmentCandidates: row.counts.causalFragmentCandidates,
    integrityFindings: row.counts.integrityFindings,
    integrityFindingCounts: row.integrityFindingCounts,
    integrityNormalizationWouldChangeText: row.integrityNormalizationWouldChangeText
  }]));
  const total = reports.reduce((sum, row) => {
    for (const key of Object.keys(row.counts)) sum[key] = (sum[key] ?? 0) + row.counts[key];
    return sum;
  }, {});
  return Object.freeze({
    schemaVersion: "public-domain-human-corpus-analysis-0.1.0",
    generatedAt: new Date().toISOString(),
    sourceManifestSha256: createHash("sha256").update(manifestBytes).digest("hex"),
    classification: {
      sourceText: "human_authored_public_domain",
      syntheticTextIncluded: false,
      humanGoldValidated: false,
      countsAsHumanGold: false,
      analysisIsSemanticValidation: false
    },
    analysisMode: maxTextUnitsPerDocument === null ? "full-document" : "bounded-prefix-smoke-analysis",
    summary: {
      targetLanguageCount: manifest.summary.targetLanguageCount,
      acquiredLanguageCount: manifest.records.length,
      analyzedLanguageCount: reports.length,
      failedLanguageCount: failures.length,
      missingLanguages: manifest.summary.missingLanguages,
      analyzedDocuments: reports.length,
      total
    },
    byLanguage,
    reports,
    failures,
    interpretation: "Los conteos son candidatos de superficie emitidos por el motor para cada texto fuente. No son exactitud, comprensión semántica, precisión/recall ni gold; requieren anotaciones independientes por hablantes competentes.",
    limitations: [
      "Una obra literaria por idioma no representa todas las variantes, registros, géneros ni conversación contemporánea.",
      "Las diferencias de longitud y género impiden comparar conteos brutos como si fueran puntuaciones de calidad.",
      "Los candidatos del motor no se convierten en hechos semánticos ni anotaciones gold.",
      "La auditoría legal/territorial y de calidad de cada edición permanece pendiente."
    ]
  });
}

if (process.argv[1] && import.meta.url === pathToFileURL(path.resolve(process.argv[1])).href) {
  try {
    const options = parseArgs(process.argv.slice(2));
    if (options.help) {
      process.stdout.write("Uso: node scripts/analyze-public-domain-human-corpus.mjs --output <informe.json> [--max-text-units-per-document 500..2000000]\n");
    } else {
      const report = await analyzePublicDomainHumanCorpus({
        maxTextUnitsPerDocument: options.maxTextUnitsPerDocument ?? null
      });
      await writeFile(options.outputPath, JSON.stringify(report, null, 2) + "\n", { encoding: "utf8", flag: "wx" });
      process.stdout.write(JSON.stringify({
        status: report.failures.length ? "partial-analysis" : "surface-analysis-complete",
        outputPath: options.outputPath,
        analysisMode: report.analysisMode,
        analyzedLanguageCount: report.summary.analyzedLanguageCount,
        failedLanguageCount: report.summary.failedLanguageCount,
        humanGoldValidated: false,
        countsAsHumanGold: false
      }, null, 2) + "\n");
      if (report.failures.length) process.exitCode = 1;
    }
  } catch (error) {
    process.stderr.write(String(error?.message ?? error) + "\n");
    process.exitCode = 2;
  }
}
