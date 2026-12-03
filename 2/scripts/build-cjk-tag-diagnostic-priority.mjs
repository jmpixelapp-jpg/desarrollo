#!/usr/bin/env node
/**
 * Une métricas agregadas DATA-113 y elegibilidad regional DATA-114 para
 * ordenar una cola de revisión técnica CJK. No consume ni publica texto fuente.
 */
import { lstat, mkdir, readFile, realpath, writeFile } from "node:fs/promises";
import { dirname, isAbsolute, relative, resolve, sep } from "node:path";
import { fileURLToPath } from "node:url";

const HERE = dirname(fileURLToPath(import.meta.url));
const AREA2_ROOT = resolve(HERE, "..");
const DEFAULT_RESIDUAL_REPORT = resolve(AREA2_ROOT, "reports/data113-variant-and-cjk-by-tag-ci.json");
const DEFAULT_CANDIDATE_REPORT = resolve(AREA2_ROOT, "reports/data114-cjk-candidate-review-by-tag-ci.json");
const DEFAULT_OUTPUT = resolve(AREA2_ROOT, "reports/cjk-tag-diagnostic-priority.json");
const BASE_LANGUAGES = Object.freeze(["zh", "ja", "th"]);
const EXPECTED_TAG_COUNT = 13;
const EXPECTED_DOCUMENT_COUNT = 415;

function fail(message) {
  throw new Error("DATA-115 CJK tag diagnostic priority: " + message);
}

function isPlainRecord(value) {
  if (typeof value !== "object" || value === null || Array.isArray(value)) return false;
  const prototype = Object.getPrototypeOf(value);
  return prototype === Object.prototype || prototype === null;
}

function count(value, label) {
  if (!Number.isSafeInteger(value) || value < 0) fail(label + " debe ser un entero no negativo.");
  return value;
}

function finiteRate(value, label) {
  if (typeof value !== "number" || !Number.isFinite(value) || value < 0) {
    fail(label + " debe ser una densidad finita no negativa.");
  }
  return value;
}

function within(root, candidate) {
  const value = relative(root, candidate);
  return value === "" || (value !== ".." && !value.startsWith(".." + sep) && !isAbsolute(value));
}

function validateLanguageTag(tag, baseLanguage) {
  if (typeof tag !== "string" || !tag.trim() || !BASE_LANGUAGES.includes(baseLanguage) ||
      (tag !== baseLanguage && !tag.startsWith(baseLanguage + "-"))) {
    fail("tag o idioma base ausente/inconsistente.");
  }
}

function validateReportEnvelope(report, expectedId, label) {
  if (!isPlainRecord(report) || report.schemaVersion !== "1.0.0" || report.reportId !== expectedId) {
    fail(label + " tiene un esquema o reportId no admitido.");
  }
}

function validatePerTagInputs(residualReport, candidateReport) {
  validateReportEnvelope(residualReport, "AREA2-DATA113-VARIANT-AND-CJK-BY-TAG-CI", "DATA-113");
  validateReportEnvelope(candidateReport, "AREA2-DATA114-CJK-CANDIDATE-REVIEW-BY-TAG-CI", "DATA-114");
  const residual = residualReport.cjkResiduals;
  const source = candidateReport.sourceCjkCohort;
  if (!isPlainRecord(residual) || !isPlainRecord(source)) fail("faltan bloques CJK de los informes de entrada.");
  if (count(residual.documents, "DATA-113.documents") !== EXPECTED_DOCUMENT_COUNT ||
      count(source.documentCount, "DATA-114.documentCount") !== EXPECTED_DOCUMENT_COUNT) {
    fail("los informes de entrada no corresponden a la cohorte de 415 documentos.");
  }
  if (!Array.isArray(residual.byTag) || !Array.isArray(source.byTag) ||
      residual.byTag.length !== EXPECTED_TAG_COUNT || source.byTag.length !== EXPECTED_TAG_COUNT) {
    fail("ambos informes deben contener exactamente 13 tags CJK.");
  }
  const residualByTag = new Map();
  for (const row of residual.byTag) {
    if (!isPlainRecord(row) || typeof row.tag !== "string" || residualByTag.has(row.tag)) {
      fail("DATA-113 contiene tags ausentes o duplicados.");
    }
    residualByTag.set(row.tag, row);
  }
  const candidateByTag = new Map();
  for (const row of source.byTag) {
    if (!isPlainRecord(row) || typeof row.tag !== "string" || candidateByTag.has(row.tag)) {
      fail("DATA-114 contiene tags ausentes o duplicados.");
    }
    validateLanguageTag(row.tag, row.baseLanguage);
    candidateByTag.set(row.tag, row);
  }
  const rows = [];
  for (const [tag, residualRow] of residualByTag) {
    const candidateRow = candidateByTag.get(tag);
    if (!candidateRow) fail("DATA-114 no contiene el tag " + tag + ".");
    if (count(residualRow.documents, tag + ".residual.documents") !==
        count(candidateRow.documents, tag + ".candidate.documents")) {
      fail("los documentos de residuos y candidatos no coinciden para " + tag + ".");
    }
    const documents = count(candidateRow.documents, tag + ".documents");
    const trainDocuments = count(candidateRow.trainDocuments, tag + ".trainDocuments");
    const holdoutDocuments = count(candidateRow.holdoutDocuments, tag + ".holdoutDocuments");
    const partialDocuments = count(candidateRow.partialDocuments, tag + ".partialDocuments");
    if (trainDocuments + holdoutDocuments + partialDocuments !== documents) {
      fail("el reparto train/holdout/partial no concilia para " + tag + ".");
    }
    const eligibleExactBoundaryNgrams = count(
      candidateRow.eligibleExactBoundaryNgrams, tag + ".eligibleExactBoundaryNgrams"
    );
    const eligibleIcuWholeWords = count(
      candidateRow.eligibleIcuWholeWords, tag + ".eligibleIcuWholeWords"
    );
    const eligibleCandidateMentions = eligibleExactBoundaryNgrams + eligibleIcuWholeWords;
    const unresolvedGraphemes = count(residualRow.unresolvedGraphemes, tag + ".unresolvedGraphemes");
    const unresolvedRuns = count(residualRow.unresolvedRuns, tag + ".unresolvedRuns");
    const repeatedResidualShapes = count(residualRow.repeatedResidualShapes, tag + ".repeatedResidualShapes");
    const unresolvedPer1000Graphemes = finiteRate(
      residualRow.unresolvedPer1000Graphemes, tag + ".unresolvedPer1000Graphemes"
    );
    rows.push({
      tag,
      baseLanguage: candidateRow.baseLanguage,
      documents,
      trainDocuments,
      holdoutDocuments,
      partialDocuments,
      unresolvedRuns,
      unresolvedGraphemes,
      unresolvedPer1000Graphemes,
      repeatedResidualShapes,
      eligibleExactBoundaryNgrams,
      eligibleIcuWholeWords,
      eligibleCandidateMentions,
      eligibleCandidateChannels: Number(eligibleExactBoundaryNgrams > 0) + Number(eligibleIcuWholeWords > 0),
      residualWithoutEligibleLocaleCandidate: eligibleCandidateMentions === 0
    });
  }
  const totals = {
    documents: rows.reduce((sum, row) => sum + row.documents, 0),
    trainDocuments: rows.reduce((sum, row) => sum + row.trainDocuments, 0),
    holdoutDocuments: rows.reduce((sum, row) => sum + row.holdoutDocuments, 0),
    partialDocuments: rows.reduce((sum, row) => sum + row.partialDocuments, 0),
    unresolvedGraphemes: rows.reduce((sum, row) => sum + row.unresolvedGraphemes, 0)
  };
  const expectedByLanguage = { zh: 283, ja: 66, th: 66 };
  for (const language of BASE_LANGUAGES) {
    const actual = rows.filter(row => row.baseLanguage === language)
      .reduce((sum, row) => sum + row.documents, 0);
    if (actual !== expectedByLanguage[language]) fail("los tags no concilian con " + language + ".");
  }
  if (totals.documents !== EXPECTED_DOCUMENT_COUNT || totals.trainDocuments !== 337 ||
      totals.holdoutDocuments !== 78 || totals.partialDocuments !== 0) {
    fail("el agregado por tag no concilia con 415 documentos / 337 train / 78 holdout.");
  }
  return { rows, totals };
}

/**
 * Ordena únicamente por señales observadas: mayor densidad residual primero;
 * a igualdad de densidad, menor número de menciones elegibles por tag primero.
 * No produce una puntuación de calidad o de error lingüístico.
 */
export function buildCjkTagDiagnosticPriority({ residualReport, candidateReport } = {}) {
  const { rows, totals } = validatePerTagInputs(residualReport, candidateReport);
  const ordered = [...rows].sort((a, b) =>
    b.unresolvedPer1000Graphemes - a.unresolvedPer1000Graphemes ||
    a.eligibleCandidateMentions - b.eligibleCandidateMentions ||
    a.tag.localeCompare(b.tag)
  ).map((row, index) => ({ priorityOrder: index + 1, ...row }));
  return {
    schemaVersion: "1.0.0",
    reportId: "AREA2-DATA115-CJK-TAG-DIAGNOSTIC-PRIORITY",
    createdAt: new Date().toISOString(),
    sourceReports: {
      residualDiagnostics: residualReport.reportId,
      regionalCandidateEvidence: candidateReport.reportId
    },
    priorityBasis: [
      "unresolvedPer1000Graphemes descending",
      "eligibleCandidateMentions ascending",
      "tag ascending"
    ],
    cohort: { tagCount: ordered.length, ...totals },
    summary: {
      tagsWithoutEligibleLocaleCandidate: ordered.filter(row => row.residualWithoutEligibleLocaleCandidate).length,
      eligibleExactBoundaryNgramMentions: ordered.reduce((sum, row) => sum + row.eligibleExactBoundaryNgrams, 0),
      eligibleIcuWholeWordMentions: ordered.reduce((sum, row) => sum + row.eligibleIcuWholeWords, 0)
    },
    byTag: ordered,
    interpretationLimits: {
      priorityIsDiagnosticOnly: true,
      unresolvedGraphemesAreNotProvenLinguisticErrors: true,
      candidateEligibilityIsNotLexicalApproval: true,
      nativeLinguisticReviewRequired: true,
      automaticLexiconInsertion: false,
      gateEffect: "none"
    },
    privacy: {
      sourceTextIncluded: false,
      residualSurfacesIncluded: false,
      documentIdsIncluded: false,
      sourceIdsIncluded: false,
      sourcePathsIncluded: false,
      sourceTextHashesIncluded: false
    }
  };
}

async function readJsonFile(path, label) {
  const absolute = resolve(path);
  if (!within(AREA2_ROOT, absolute)) fail(label + " debe permanecer dentro de 2/.");
  const info = await lstat(absolute);
  if (info.isSymbolicLink() || !info.isFile() || info.size <= 0 || info.size > 16 * 1024 * 1024) {
    fail(label + " debe ser un archivo regular no vacío de hasta 16 MiB.");
  }
  const actual = await realpath(absolute);
  if (!within(AREA2_ROOT, actual)) fail(label + " resuelve fuera de 2/.");
  let text;
  try {
    text = new TextDecoder("utf-8", { fatal: true }).decode(await readFile(actual));
  } catch {
    fail(label + " no contiene UTF-8 válido.");
  }
  if (text.startsWith("\uFEFF")) fail(label + " no admite BOM UTF-8.");
  try {
    return JSON.parse(text);
  } catch {
    fail(label + " no contiene JSON válido.");
  }
}

function parseArguments(argv) {
  const options = {
    residualReport: DEFAULT_RESIDUAL_REPORT,
    candidateReport: DEFAULT_CANDIDATE_REPORT,
    output: DEFAULT_OUTPUT,
    write: true
  };
  for (let index = 0; index < argv.length; index += 1) {
    const token = argv[index];
    if (token === "--no-write") options.write = false;
    else if (token === "--residual-report" || token === "--candidate-report" || token === "--output") {
      const value = argv[index + 1];
      if (!value || value.startsWith("--")) throw new Error("Falta el valor para " + token + ".");
      const key = token === "--residual-report" ? "residualReport"
        : token === "--candidate-report" ? "candidateReport" : "output";
      options[key] = resolve(value);
      index += 1;
    } else if (token === "--help") options.help = true;
    else throw new Error("Opción no admitida: " + token);
  }
  return options;
}

export async function runCjkTagDiagnosticPriorityCli(argv = process.argv.slice(2), io = process) {
  const options = parseArguments(argv);
  if (options.help) {
    io.stdout.write(
      "DATA-115 — prioridad diagnóstica CJK por tag\n" +
      "--residual-report PATH --candidate-report PATH --output PATH --no-write\n"
    );
    return 0;
  }
  const [residualReport, candidateReport] = await Promise.all([
    readJsonFile(options.residualReport, "DATA-113 residual report"),
    readJsonFile(options.candidateReport, "DATA-114 candidate report")
  ]);
  const report = buildCjkTagDiagnosticPriority({ residualReport, candidateReport });
  if (options.write) {
    if (!within(AREA2_ROOT, options.output)) fail("el destino debe permanecer dentro de 2/.");
    const outputDir = dirname(options.output);
    await mkdir(outputDir, { recursive: true });
    await writeFile(options.output, JSON.stringify(report, null, 2) + "\n", { flag: "w", mode: 0o600 });
  }
  io.stdout.write(JSON.stringify(report, null, 2) + "\n");
  return 0;
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  runCjkTagDiagnosticPriorityCli().then(code => { process.exitCode = code; }).catch(error => {
    process.stderr.write((error instanceof Error ? error.message : String(error)) + "\n");
    process.exitCode = 2;
  });
}
