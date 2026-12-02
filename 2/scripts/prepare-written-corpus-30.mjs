#!/usr/bin/env node
/**
 * DATA-30/DATA-64/DATA-65/DATA-66/DATA-67/DATA-68/DATA-69/DATA-70/DATA-71/DATA-72/DATA-73/DATA-74/DATA-75/DATA-76/DATA-77: validates 1940 original writings across 97 tags and runs every one through Area 2 acquisition.
 * The report stores metrics and hashes only; it never copies manuscript text or spans.
 */
import { createHash } from "node:crypto";
import { readFile, writeFile, mkdir } from "node:fs/promises";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { acquireSourceText } from "./observe-source-text.mjs";
import { loadArea2SourceCorpusTargetCatalog } from "./source-corpus-target-catalog.mjs";

const HERE = dirname(fileURLToPath(import.meta.url));
const DATA_FILES = Object.freeze([resolve(HERE, "../data/original-written-corpus-30/written-corpus-30.jsonl"), resolve(HERE, "../data/original-written-corpus-30/written-corpus-30-data64.jsonl"), resolve(HERE, "../data/original-written-corpus-30/written-corpus-30-data65.jsonl"), resolve(HERE, "../data/original-written-corpus-30/written-corpus-30-data66.jsonl"), resolve(HERE, "../data/original-written-corpus-30/written-corpus-30-data67.jsonl"), resolve(HERE, "../data/original-written-corpus-30/written-corpus-30-data68.jsonl"), resolve(HERE, "../data/original-written-corpus-30/written-corpus-30-data69.jsonl"), resolve(HERE, "../data/original-written-corpus-30/written-corpus-30-data70.jsonl"), resolve(HERE, "../data/original-written-corpus-30/written-corpus-30-data71.jsonl"), resolve(HERE, "../data/original-written-corpus-30/written-corpus-30-data72.jsonl"), resolve(HERE, "../data/original-written-corpus-30/written-corpus-30-data73.jsonl"), resolve(HERE, "../data/original-written-corpus-30/written-corpus-30-data74.jsonl"), resolve(HERE, "../data/original-written-corpus-30/written-corpus-30-data75.jsonl"), resolve(HERE, "../data/original-written-corpus-30/written-corpus-30-data76.jsonl"), resolve(HERE, "../data/original-written-corpus-30/written-corpus-30-data77.jsonl")]);
const DEFAULT_REPORT = resolve(HERE, "../reports/data30-written-corpus-acquisition.json");
export const DATA30_LANGUAGES = Object.freeze(["en","zh","es","fr","de","ru","ja","pt","it","ar","ko","nl","hi","bn","ur","tr","pl","sv","fa","id","vi","el","he","uk","ro","cs","th","da","no","ta"]);
export const DATA30_BASE_DOCUMENT_COUNT = 600;
export const DATA30_REGIONAL_VARIANT_DOCUMENT_COUNT = 1340;
export const DATA30_DOCUMENT_COUNT = 1940;
const GENRE_FAMILY = Object.freeze({
  "original-short-prose": "literary-corpus",
  "original-short-prose-2": "literary-corpus",
  "original-short-prose-3": "literary-corpus",
  "original-dialogue": "dialogue-corpus",
  "original-dialogue-2": "dialogue-corpus",
  "original-dialogue-3": "dialogue-corpus",
  "original-description": "literary-corpus",
  "original-description-2": "literary-corpus",
  "original-description-3": "literary-corpus",
  "original-letter": "literary-corpus",
  "original-letter-2": "literary-corpus",
  "original-letter-3": "literary-corpus",
  "original-incident-report": "structured-report-corpus",
  "original-meeting-minutes": "meeting-minutes-corpus",
  "original-public-notice": "public-notice-corpus",
  "original-variant-public-notice": "public-notice-corpus",
  "original-field-note": "literary-corpus",
  "original-diary-entry": "literary-corpus",
  "original-diary-entry-2": "literary-corpus",
  "original-long-form": "literary-corpus",
  "original-long-form-2": "literary-corpus",
  "original-variant-long-form-2": "literary-corpus",
  "original-variant-scene": "literary-corpus",
  "original-variant-short-prose-2": "literary-corpus",
  "original-variant-short-prose-3": "literary-corpus",
  "original-variant-dialogue": "dialogue-corpus",
  "original-variant-dialogue-2": "dialogue-corpus",
  "original-variant-dialogue-3": "dialogue-corpus",
  "original-variant-description": "literary-corpus",
  "original-variant-description-2": "literary-corpus",
  "original-variant-description-3": "literary-corpus",
  "original-variant-letter": "literary-corpus",
  "original-variant-letter-2": "literary-corpus",
  "original-variant-letter-3": "literary-corpus",
  "original-variant-incident-report": "structured-report-corpus",
  "original-variant-meeting-minutes": "meeting-minutes-corpus",
  "original-variant-field-note": "literary-corpus",
  "original-variant-diary-entry": "literary-corpus",
  "original-variant-diary-entry-2": "literary-corpus",
  "original-variant-long-form": "literary-corpus"
});
const BASE_GENRES = Object.freeze(["original-short-prose","original-short-prose-2","original-short-prose-3","original-dialogue","original-dialogue-2","original-dialogue-3","original-description","original-description-2","original-description-3","original-letter","original-letter-2","original-letter-3","original-field-note","original-long-form","original-long-form-2","original-diary-entry","original-diary-entry-2","original-incident-report","original-meeting-minutes","original-public-notice"]);
const SUPPORTED_GENRES = Object.freeze(Object.keys(GENRE_FAMILY));
const digest = value => createHash("sha256").update(value).digest("hex");
const fail = message => { throw new Error("DATA-30: " + message); };

export async function prepareWrittenCorpus30({ writeReport = true, reportPath = DEFAULT_REPORT } = {}) {
  const chunks = await Promise.all(DATA_FILES.map(path => readFile(path)));
  let decodedChunks;
  try { decodedChunks = chunks.map(chunk => new TextDecoder("utf-8", { fatal: true }).decode(chunk)); }
  catch { fail("uno de los shards no es UTF-8 válido."); }
  if (decodedChunks.some(chunk => chunk.startsWith("\uFEFF"))) fail("los shards no admiten BOM UTF-8.");
  const source = decodedChunks.map(chunk => chunk.replace(/\n+$/, "")).join("\n") + "\n";
  const bytes = Buffer.from(source, "utf8");
  if (bytes.byteLength === 0 || bytes.byteLength > 4 * 1024 * 1024) fail("JSONL vacío o superior a 4 MiB.");
  const lines = source.split("\n");
  if (lines.at(-1) === "") lines.pop();
  if (lines.some(line => line.trim() === "")) fail("hay una línea JSONL vacía.");
  const records = lines.map((line, index) => {
    try { return JSON.parse(line); }
    catch { fail("JSON inválido en la línea " + (index + 1) + "."); }
  });
  if (records.length !== DATA30_DOCUMENT_COUNT) fail("se esperaban exactamente 1940 escritos.");
  const targetCatalog = await loadArea2SourceCorpusTargetCatalog();

  const allowedLanguages = new Set(DATA30_LANGUAGES);
  const documentIds = new Set();
  const sourceIds = new Set();
  const textHashes = new Set();
  const coverage = new Map(DATA30_LANGUAGES.map(language => [language, Object.fromEntries(BASE_GENRES.map(genre => [genre, 0]))]));
  const variantCoverage = new Map(targetCatalog.targets.map(target => [target.languageTag, 0]));

  for (const record of records) {
    if (!record || typeof record !== "object" || Array.isArray(record)) fail("registro JSONL no plano.");
    if (record.schemaVersion !== "1.0.0" || record.datasetId !== "AREA2-DATA30-ORIGINAL-WRITTEN-CORPUS") fail("esquema/dataset incorrecto.");
    const languagePackage = allowedLanguages.has(record.baseLanguage) ? targetCatalog.packages.get(record.baseLanguage) : null;
    if (!languagePackage || !languagePackage.targetVariantTags.includes(record.variantTag)) fail("idioma/tag de variante incorrecto: " + String(record.variantTag));
    if (!Object.hasOwn(GENRE_FAMILY, record.genre) || GENRE_FAMILY[record.genre] !== record.family ||
        typeof record.text !== "string" || record.text.trim() !== record.text || Array.from(record.text).length < 16) {
      fail("familia, género o texto no válido en " + String(record.documentId));
    }
    if (typeof record.documentId !== "string" || documentIds.has(record.documentId) ||
        typeof record.sourceId !== "string" || sourceIds.has(record.sourceId)) fail("ID de documento/fuente ausente o duplicado.");
    documentIds.add(record.documentId);
    sourceIds.add(record.sourceId);

    if (record.genre === "original-incident-report" || record.genre === "original-variant-incident-report") {
      const reportParagraphs = record.text.split(/\r?\n\s*\r?\n/).filter(paragraph => paragraph.trim().length > 0);
      if (reportParagraphs.length !== 2) fail("un parte de incidencia debe contener exactamente dos párrafos: " + record.documentId);
    }

    if (record.genre === "original-public-notice" || record.genre === "original-variant-public-notice") {
      const noticeParagraphs = record.text.split(/\r?\n\s*\r?\n/).filter(paragraph => paragraph.trim().length > 0);
      if (noticeParagraphs.length !== 2) fail("un aviso público debe contener exactamente dos párrafos: " + record.documentId);
      if (Array.from(record.text).length < 100) fail("un aviso público requiere al menos 100 puntos de código: " + record.documentId);
    }

    if (record.genre === "original-meeting-minutes" || record.genre === "original-variant-meeting-minutes") {
      const minutesParagraphs = record.text.split(/\r?\n\s*\r?\n/).filter(paragraph => paragraph.trim().length > 0);
      if (minutesParagraphs.length !== 2) fail("un acta debe contener exactamente dos párrafos: " + record.documentId);
    }

    if (record.authorshipClass !== "assistant-generated-original-project-writing" ||
        record.creatorReference !== "assistant:openai-gpt-6" ||
        record.origin !== "project-created" || record.humanAuthored !== false ||
        record.thirdPartyContentUsed !== false || record.translationSource !== null ||
        record.sharedSeedReference !== null || record.goldStatus !== "not-gold" ||
        record.productIntakeEligible !== false) fail("procedencia alterada en " + record.documentId);

    const textHash = digest(Buffer.from(record.text, "utf8"));
    if (textHashes.has(textHash)) fail("se detectó un texto duplicado entre documentos.");
    textHashes.add(textHash);
    const counts = coverage.get(record.baseLanguage);
    if (record.variantTag === record.baseLanguage) {
      if (!BASE_GENRES.includes(record.genre)) fail("género regional no permitido en código base: " + record.documentId);
      counts[record.genre] += 1;
    } else if (!["original-variant-scene","original-variant-short-prose-2","original-variant-short-prose-3","original-variant-dialogue","original-variant-dialogue-2","original-variant-dialogue-3","original-variant-description","original-variant-description-2","original-variant-description-3","original-variant-letter","original-variant-letter-2","original-variant-letter-3","original-variant-field-note","original-variant-long-form","original-variant-long-form-2","original-variant-diary-entry","original-variant-diary-entry-2","original-variant-incident-report","original-variant-meeting-minutes","original-variant-public-notice"].includes(record.genre)) {
      fail("el tag regional requiere diecinueve escritos originales, incluidos tres relatos cortos, tres descripciones, tres diálogos, tres cartas, una nota de campo, dos entradas de diario, dos narraciones extensas y un parte de incidencia: " + record.documentId);
    }
    variantCoverage.set(record.variantTag, (variantCoverage.get(record.variantTag) ?? 0) + 1);
  }

  for (const [language, counts] of coverage) {
    for (const genre of BASE_GENRES) {
      if (counts[genre] !== 1) fail("se requiere exactamente un escrito de género " + genre + " en " + language);
    }
  }

  for (const [tag, count] of variantCoverage) {
    const target = targetCatalog.targets.find(item => item.languageTag === tag);
    const expected = 20;
    if (count !== expected) fail("cobertura de variante " + tag + ": se esperaban " + expected + " documentos (veinte escritos), encontrados " + count);
  }

  const documents = [];
  for (const record of records) {
    const observation = await acquireSourceText({
      language: record.baseLanguage,
      variantTag: record.variantTag,
      projectId: "AREA2-DATA30-WRITTEN-CORPUS",
      documentId: record.documentId,
      revision: record.revision,
      text: record.text,
      includeSpans: false
    });
    if (observation.sourceTextIncluded !== false) fail("el informe expuso texto fuente.");
    documents.push({
      documentId: record.documentId,
      sourceId: record.sourceId,
      language: record.baseLanguage,
      variant: record.variantTag,
      family: record.family,
      genre: record.genre,
      paragraphCount: record.text.split(/\r?\n\s*\r?\n/).filter(paragraph => paragraph.trim().length > 0).length,
      status: observation.status,
      processedTextUnits: observation.processedTextUnits,
      sha256: observation.sourceFingerprintSha256,
      utf8Bytes: Buffer.byteLength(record.text, "utf8"),
      utf16Units: record.text.length,
      codePoints: observation.signals.source.codePoints,
      malformedSurrogates: observation.signals.source.malformedSurrogates,
      scripts: observation.signals.source.scripts,
      categories: observation.signals.source.categories,
      strongDirections: observation.signals.source.strongDirections,
      languageFit: observation.languageFit.status,
      scriptFit: observation.languageFit.scriptStatus,
      directionFit: observation.languageFit.directionStatus,
      graphemes: observation.signals.graphemes,
      structure: observation.signals.structure,
      textUnits: observation.signals.textUnits,
      quotes: observation.signals.quotes,
      numbers: observation.signals.numbers,
      punctuation: observation.signals.punctuation,
      warningCount: observation.warnings.length,
      omissionCount: observation.omissions.length
    });
  }

  const sumMetric = (items, select) => items.reduce((total, item) => {
    const value = select(item);
    return total + (typeof value === "number" && Number.isFinite(value) ? value : 0);
  }, 0);
  const sumMetricMap = (items, select) => {
    const totals = new Map();
    for (const item of items) {
      const values = select(item);
      if (!values || typeof values !== "object" || Array.isArray(values)) continue;
      for (const [key, value] of Object.entries(values)) {
        if (typeof value !== "number" || !Number.isFinite(value)) continue;
        totals.set(key, (totals.get(key) ?? 0) + value);
      }
    }
    return Object.fromEntries([...totals.entries()].sort(([left], [right]) => left.localeCompare(right)));
  };
  const countByStatus = (items, select) => ({
    completeDocuments: items.filter(item => select(item) === "complete").length,
    partialDocuments: items.filter(item => select(item) === "partial").length
  });
  const aggregateAcquisitionSignals = items => {
    const graphemeClusters = sumMetric(items, item => item.graphemes?.clusterCount);
    const unresolvedRuns = sumMetric(items, item => item.textUnits?.unresolvedRuns);
    const unresolvedGraphemes = sumMetric(items, item => item.textUnits?.unresolvedGraphemeCount);
    const unresolvedCodePoints = sumMetric(items, item => item.textUnits?.unresolvedCodePointCount);
    return ({
    documents: items.length,
    completeDocuments: items.filter(item => item.status === "complete").length,
    partialDocuments: items.filter(item => item.status === "partial").length,
    warnings: sumMetric(items, item => item.warningCount),
    omissions: sumMetric(items, item => item.omissionCount),
    source: {
      codePoints: sumMetric(items, item => item.codePoints),
      utf16Units: sumMetric(items, item => item.utf16Units),
      malformedSurrogates: sumMetric(items, item => item.malformedSurrogates),
      scripts: sumMetricMap(items, item => item.scripts),
      categories: sumMetricMap(items, item => item.categories),
      strongDirections: sumMetricMap(items, item => item.strongDirections)
    },
    graphemes: {
      ...countByStatus(items, item => item.graphemes?.status),
      clusters: graphemeClusters,
      processedCodePoints: sumMetric(items, item => item.graphemes?.processedCodePointCount)
    },
    structure: {
      ...countByStatus(items, item => item.structure?.status),
      lines: sumMetric(items, item => item.structure?.lines),
      paragraphs: sumMetric(items, item => item.structure?.paragraphs),
      sentenceCandidates: sumMetric(items, item => item.structure?.sentenceCandidates),
      sectionBoundaries: sumMetric(items, item => item.structure?.sectionBoundaries),
      terminalPunctuationCandidates: sumMetric(items, item => item.structure?.terminalPunctuationCandidates),
      unterminatedTailCandidates: sumMetric(items, item => item.structure?.unterminatedTailCandidates),
      lineBreaks: sumMetric(items, item => item.structure?.lineBreaks),
      blankLines: sumMetric(items, item => item.structure?.blankLines),
      whitespaceGaps: sumMetric(items, item => item.structure?.whitespaceGaps)
    },
    textUnits: {
      ...countByStatus(items, item => item.textUnits?.status),
      units: sumMetric(items, item => item.textUnits?.units),
      wordCandidates: sumMetric(items, item => item.textUnits?.wordCandidates),
      eojeolCandidates: sumMetric(items, item => item.textUnits?.eojeolCandidates),
      unresolvedRuns,
      unresolvedRunsPer1000Graphemes: graphemeClusters
        ? Number((unresolvedRuns * 1000 / graphemeClusters).toFixed(2))
        : 0,
      unresolvedGraphemes,
      unresolvedCodePoints,
      unresolvedGraphemesPer1000Graphemes: graphemeClusters
        ? Number((unresolvedGraphemes * 1000 / graphemeClusters).toFixed(2))
        : 0,
      punctuation: sumMetric(items, item => item.textUnits?.punctuation),
      whitespace: sumMetric(items, item => item.textUnits?.whitespace),
      strategies: Object.fromEntries([...items.reduce((counts, item) => {
        const strategy = item.textUnits?.strategy;
        if (typeof strategy === "string") counts.set(strategy, (counts.get(strategy) ?? 0) + 1);
        return counts;
      }, new Map())].sort(([left], [right]) => left.localeCompare(right))),
      algorithmCoverage: Object.fromEntries([...items.reduce((counts, item) => {
        const coverage = item.textUnits?.algorithmCoverage;
        if (typeof coverage === "string") counts.set(coverage, (counts.get(coverage) ?? 0) + 1);
        return counts;
      }, new Map())].sort(([left], [right]) => left.localeCompare(right)))
    },
    quotes: {
      ...countByStatus(items, item => item.quotes?.status),
      quotedSpans: sumMetric(items, item => item.quotes?.quotedSpanCount),
      openCandidates: sumMetric(items, item => item.quotes?.openCandidateCount),
      delimiters: sumMetric(items, item => item.quotes?.delimiterCount),
      unmatchedClosings: sumMetric(items, item => item.quotes?.unmatchedClosingCount),
      maximumNestingDepth: Math.max(0, ...items.map(item => item.quotes?.maximumNestingDepth ?? 0))
    },
    numbers: {
      ...countByStatus(items, item => item.numbers?.status),
      digits: sumMetric(items, item => item.numbers?.digitCount),
      ideographicNumerals: sumMetric(items, item => item.numbers?.ideographicNumeralCount),
      numericSymbols: sumMetric(items, item => item.numbers?.numericSymbolCount),
      candidates: sumMetric(items, item => item.numbers?.candidateCount),
      systems: sumMetricMap(items, item => item.numbers?.countsByNumericSystem)
    },
    punctuation: {
      ...countByStatus(items, item => item.punctuation?.status),
      marks: sumMetric(items, item => item.punctuation?.markCount)
    }
    });
  };

  const languages = DATA30_LANGUAGES.map(language => {
    const items = documents.filter(item => item.language === language);
    return {
      language,
      documents: items.length,
      genres: Object.fromEntries(SUPPORTED_GENRES.map(genre => [genre, items.filter(item => item.genre === genre).length])),
      literary: items.filter(item => item.family === "literary-corpus").length,
      publicNotices: items.filter(item => item.family === "public-notice-corpus").length,
      dialogue: items.filter(item => item.family === "dialogue-corpus").length,
      processedTextUnits: items.reduce((sum, item) => sum + item.processedTextUnits, 0),
      complete: items.filter(item => item.status === "complete").length,
      partial: items.filter(item => item.status === "partial").length,
      acquisitionSignals: aggregateAcquisitionSignals(items),
      languageFit: items.map(item => item.languageFit),
      scriptFit: items.map(item => item.scriptFit),
      directionFit: items.map(item => item.directionFit)
    };
  });

  const letterDocuments = documents.filter(item => ["original-letter","original-letter-2","original-letter-3","original-variant-letter","original-variant-letter-2","original-variant-letter-3"].includes(item.genre));
  const letterCountsByTag = targetCatalog.targets.map(target => ({ language: target.baseLanguage, variant: target.languageTag, count: letterDocuments.filter(item => item.variant === target.languageTag).length }));
  const fieldNoteDocuments = documents.filter(item => item.genre === "original-field-note" || item.genre === "original-variant-field-note");
  const fieldNoteCountsByTag = targetCatalog.targets.map(target => ({ language: target.baseLanguage, variant: target.languageTag, count: fieldNoteDocuments.filter(item => item.variant === target.languageTag).length }));
  const descriptionDocuments = documents.filter(item => ["original-description","original-description-2","original-description-3","original-variant-description","original-variant-description-2","original-variant-description-3"].includes(item.genre));
  const descriptionCountsByTag = targetCatalog.targets.map(target => ({ language: target.baseLanguage, variant: target.languageTag, count: descriptionDocuments.filter(item => item.variant === target.languageTag).length }));
  const shortProseDocuments = documents.filter(item => ["original-short-prose","original-short-prose-2","original-short-prose-3","original-variant-scene","original-variant-short-prose-2","original-variant-short-prose-3"].includes(item.genre));
  const shortProseCountsByTag = targetCatalog.targets.map(target => ({ language: target.baseLanguage, variant: target.languageTag, count: shortProseDocuments.filter(item => item.variant === target.languageTag).length }));
  const longFormDocuments = documents.filter(item => ["original-long-form","original-variant-long-form","original-long-form-2","original-variant-long-form-2"].includes(item.genre));
  const longFormParagraphCounts = longFormDocuments.map(item => item.paragraphCount);
  const longFormCountsByTag = targetCatalog.targets.map(target => ({ language: target.baseLanguage, variant: target.languageTag, count: longFormDocuments.filter(item => item.variant === target.languageTag).length }));
  const diaryEntryDocuments = documents.filter(item => ["original-diary-entry","original-variant-diary-entry","original-diary-entry-2","original-variant-diary-entry-2"].includes(item.genre));
  const diaryEntryCountsByTag = targetCatalog.targets.map(target => ({ language: target.baseLanguage, variant: target.languageTag, count: diaryEntryDocuments.filter(item => item.variant === target.languageTag).length }));
  const structuredReportDocuments = documents.filter(item => item.family === "structured-report-corpus");
  const structuredReportCountsByTag = targetCatalog.targets.map(target => ({
    language: target.baseLanguage,
    variant: target.languageTag,
    count: structuredReportDocuments.filter(item => item.variant === target.languageTag).length
  }));
  const meetingMinutesDocuments = documents.filter(item => item.family === "meeting-minutes-corpus");
  const publicNoticeDocuments = documents.filter(item => item.family === "public-notice-corpus");
  const publicNoticeCountsByTag = targetCatalog.targets.map(target => ({ language: target.baseLanguage, variant: target.languageTag, count: publicNoticeDocuments.filter(item => item.variant === target.languageTag).length }));
  const meetingMinutesCountsByTag = targetCatalog.targets.map(target => ({
    language: target.baseLanguage,
    variant: target.languageTag,
    count: meetingMinutesDocuments.filter(item => item.variant === target.languageTag).length
  }));
  const dialogueDocuments = documents.filter(item => item.family === "dialogue-corpus");
  const dialogueCountsByTag = targetCatalog.targets.map(target => ({
    language: target.baseLanguage,
    variant: target.languageTag,
    count: dialogueDocuments.filter(item => item.variant === target.languageTag).length
  }));
  const report = {
    schemaVersion: "1.0.0",
    reportId: "AREA2-DATA30-WRITTEN-CORPUS-ACQUISITION",
    datasetId: "AREA2-DATA30-ORIGINAL-WRITTEN-CORPUS",
    datasetSha256: digest(bytes),
    datasetBytes: bytes.byteLength,
    languageCount: 30,
    variantCount: targetCatalog.targetVariantCount,
    baseDocumentCount: documents.filter(item => item.variant === item.language).length,
    regionalVariantDocumentCount: documents.filter(item => item.variant !== item.language).length,
    documentCount: documents.length,
    uniqueTextCount: textHashes.size,
    literaryCount: documents.filter(item => item.family === "literary-corpus").length,
    dialogueCount: documents.filter(item => item.family === "dialogue-corpus").length,
    structuredReportCount: structuredReportDocuments.length,
    meetingMinutesCount: meetingMinutesDocuments.length,
    publicNoticeCount: publicNoticeDocuments.length,
    publicNoticeStructure: {
      documentCount: publicNoticeDocuments.length,
      minimumPerTag: Math.min(...publicNoticeCountsByTag.map(item => item.count)),
      maximumPerTag: Math.max(...publicNoticeCountsByTag.map(item => item.count)),
      averagePerTag: publicNoticeCountsByTag.reduce((sum, item) => sum + item.count, 0) / publicNoticeCountsByTag.length,
      tagsWithOneDocument: publicNoticeCountsByTag.filter(item => item.count === 1).length
    },
    meetingMinutesStructure: {
      documentCount: meetingMinutesDocuments.length,
      minimumPerTag: Math.min(...meetingMinutesCountsByTag.map(item => item.count)),
      maximumPerTag: Math.max(...meetingMinutesCountsByTag.map(item => item.count)),
      averagePerTag: meetingMinutesCountsByTag.reduce((sum, item) => sum + item.count, 0) / meetingMinutesCountsByTag.length,
      tagsWithOneDocument: meetingMinutesCountsByTag.filter(item => item.count === 1).length
    },
    structuredReportStructure: {
      documentCount: structuredReportDocuments.length,
      minimumPerTag: Math.min(...structuredReportCountsByTag.map(item => item.count)),
      maximumPerTag: Math.max(...structuredReportCountsByTag.map(item => item.count)),
      averagePerTag: structuredReportCountsByTag.reduce((sum, item) => sum + item.count, 0) / structuredReportCountsByTag.length,
      tagsWithOneDocument: structuredReportCountsByTag.filter(item => item.count === 1).length
    },
    genreCounts: Object.fromEntries(SUPPORTED_GENRES.map(genre => [genre, documents.filter(item => item.genre === genre).length])),
    letterStructure: { documentCount: letterDocuments.length, minimumPerTag: Math.min(...letterCountsByTag.map(item => item.count)), maximumPerTag: Math.max(...letterCountsByTag.map(item => item.count)), averagePerTag: letterCountsByTag.reduce((sum, item) => sum + item.count, 0) / letterCountsByTag.length, tagsWithThreeDocuments: letterCountsByTag.filter(item => item.count === 3).length },
    fieldNoteStructure: { documentCount: fieldNoteDocuments.length, minimumPerTag: Math.min(...fieldNoteCountsByTag.map(item => item.count)), maximumPerTag: Math.max(...fieldNoteCountsByTag.map(item => item.count)), averagePerTag: fieldNoteCountsByTag.reduce((sum, item) => sum + item.count, 0) / fieldNoteCountsByTag.length, tagsWithOneDocument: fieldNoteCountsByTag.filter(item => item.count === 1).length },
    diaryEntryStructure: { documentCount: diaryEntryDocuments.length, minimumPerTag: Math.min(...diaryEntryCountsByTag.map(item => item.count)), maximumPerTag: Math.max(...diaryEntryCountsByTag.map(item => item.count)), averagePerTag: diaryEntryCountsByTag.reduce((sum, item) => sum + item.count, 0) / diaryEntryCountsByTag.length, tagsWithTwoDocuments: diaryEntryCountsByTag.filter(item => item.count === 2).length },
    descriptionStructure: { documentCount: descriptionDocuments.length, minimumPerTag: Math.min(...descriptionCountsByTag.map(item => item.count)), maximumPerTag: Math.max(...descriptionCountsByTag.map(item => item.count)), averagePerTag: descriptionCountsByTag.reduce((sum, item) => sum + item.count, 0) / descriptionCountsByTag.length, tagsWithThreeDocuments: descriptionCountsByTag.filter(item => item.count === 3).length },
    shortProseStructure: { documentCount: shortProseDocuments.length, minimumPerTag: Math.min(...shortProseCountsByTag.map(item => item.count)), maximumPerTag: Math.max(...shortProseCountsByTag.map(item => item.count)), averagePerTag: shortProseCountsByTag.reduce((sum, item) => sum + item.count, 0) / shortProseCountsByTag.length, tagsWithThreeDocuments: shortProseCountsByTag.filter(item => item.count === 3).length },
    longFormStructure: {
      documentCount: longFormDocuments.length,
      minimumPerTag: Math.min(...longFormCountsByTag.map(item => item.count)),
      maximumPerTag: Math.max(...longFormCountsByTag.map(item => item.count)),
      averagePerTag: longFormCountsByTag.reduce((sum, item) => sum + item.count, 0) / longFormCountsByTag.length,
      tagsWithTwoDocuments: longFormCountsByTag.filter(item => item.count === 2).length,
      minimumParagraphCount: Math.min(...longFormParagraphCounts),
      maximumParagraphCount: Math.max(...longFormParagraphCounts),
      averageParagraphCount: longFormParagraphCounts.reduce((sum, count) => sum + count, 0) / longFormParagraphCounts.length
    },
    dialogueStructure: {
      documentCount: dialogueDocuments.length,
      minimumPerTag: Math.min(...dialogueCountsByTag.map(item => item.count)),
      maximumPerTag: Math.max(...dialogueCountsByTag.map(item => item.count)),
      averagePerTag: dialogueCountsByTag.reduce((sum, item) => sum + item.count, 0) / dialogueCountsByTag.length,
      tagsWithThreeDocuments: dialogueCountsByTag.filter(item => item.count === 3).length
    },
    variantCoverage: targetCatalog.targets.map(target => {
      const items = documents.filter(item => item.variant === target.languageTag);
      return {
        language: target.baseLanguage,
        variant: target.languageTag,
        documentCount: variantCoverage.get(target.languageTag),
        status: "sample-present-not-dialect-certified",
        acquisitionSignals: aggregateAcquisitionSignals(items)
      };
    }),
    acquisitionSignals: aggregateAcquisitionSignals(documents),
    completeDocuments: documents.filter(item => item.status === "complete").length,
    partialDocuments: documents.filter(item => item.status === "partial").length,
    languages,
    documents,
    provenance: {
      authorshipClass: "assistant-generated-original-project-writing",
      humanAuthored: false,
      thirdPartyContentUsed: false,
      goldStatus: "not-gold",
      productIntakeEligible: false
    },
    privacy: { sourceTextIncluded: false, sourceSurfacesIncluded: false },
    gateEffect: "none",
    interpretation: "not-started"
  };

  if (writeReport) {
    await mkdir(dirname(resolve(reportPath)), { recursive: true });
    await writeFile(resolve(reportPath), JSON.stringify(report, null, 2) + "\n", "utf8");
  }
  return report;
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  prepareWrittenCorpus30().then(report => {
    process.stdout.write(JSON.stringify({
      status: "processed",
      languages: report.languageCount,
      documents: report.documentCount,
      uniqueTexts: report.uniqueTextCount,
      variants: report.variantCount,
      baseDocuments: report.baseDocumentCount,
      regionalVariantDocuments: report.regionalVariantDocumentCount,
      genres: report.genreCounts,
      complete: report.completeDocuments,
      partial: report.partialDocuments,
      datasetSha256: report.datasetSha256,
      report: DEFAULT_REPORT,
      gateEffect: "none"
    }) + "\n");
  }).catch(error => {
    process.stderr.write(JSON.stringify({ error: error instanceof Error ? error.message : String(error) }) + "\n");
    process.exitCode = 2;
  });
}
