import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { DATA30_LANGUAGES, DATA30_BASE_DOCUMENT_COUNT, DATA30_REGIONAL_VARIANT_DOCUMENT_COUNT, DATA30_DOCUMENT_COUNT, prepareWrittenCorpus30 } from "../scripts/prepare-written-corpus-30.mjs";
import { acquireSourceText } from "../scripts/observe-source-text.mjs";
import { loadArea2SourceCorpusTargetCatalog } from "../scripts/source-corpus-target-catalog.mjs";
import {
  segmentNarrativeGraphemes,
  observeNarrativeTextUnits,
  observeNarrativeSourceStructure,
  observeNarrativeQuoteBoundaries,
  observeNarrativeNumericSequences,
  observeNarrativePunctuation
} from "../dist/index.js";

const DIR = dirname(fileURLToPath(import.meta.url));
const CORPUS = resolve(DIR, "../data/original-written-corpus-30/written-corpus-30.jsonl");
const DATA64_CORPUS = resolve(DIR, "../data/original-written-corpus-30/written-corpus-30-data64.jsonl");
const DATA65_CORPUS = resolve(DIR, "../data/original-written-corpus-30/written-corpus-30-data65.jsonl");
const DATA66_CORPUS = resolve(DIR, "../data/original-written-corpus-30/written-corpus-30-data66.jsonl");
const DATA67_CORPUS = resolve(DIR, "../data/original-written-corpus-30/written-corpus-30-data67.jsonl");
const DATA68_CORPUS = resolve(DIR, "../data/original-written-corpus-30/written-corpus-30-data68.jsonl");
const DATA69_CORPUS = resolve(DIR, "../data/original-written-corpus-30/written-corpus-30-data69.jsonl");
const DATA70_CORPUS = resolve(DIR, "../data/original-written-corpus-30/written-corpus-30-data70.jsonl");
const DATA71_CORPUS = resolve(DIR, "../data/original-written-corpus-30/written-corpus-30-data71.jsonl");
const DATA72_CORPUS = resolve(DIR, "../data/original-written-corpus-30/written-corpus-30-data72.jsonl");
const DATA73_CORPUS = resolve(DIR, "../data/original-written-corpus-30/written-corpus-30-data73.jsonl");
const DATA74_CORPUS = resolve(DIR, "../data/original-written-corpus-30/written-corpus-30-data74.jsonl");
const DATA75_CORPUS = resolve(DIR, "../data/original-written-corpus-30/written-corpus-30-data75.jsonl");
const DATA76_CORPUS = resolve(DIR, "../data/original-written-corpus-30/written-corpus-30-data76.jsonl");
const DATA77_CORPUS = resolve(DIR, "../data/original-written-corpus-30/written-corpus-30-data77.jsonl");
async function readCorpusRecords() {
  const [base, data64, data65, data66, data67, data68, data69, data70, data71, data72, data73, data74, data75, data76, data77] = await Promise.all([readFile(CORPUS, "utf8"), readFile(DATA64_CORPUS, "utf8"), readFile(DATA65_CORPUS, "utf8"), readFile(DATA66_CORPUS, "utf8"), readFile(DATA67_CORPUS, "utf8"), readFile(DATA68_CORPUS, "utf8"), readFile(DATA69_CORPUS, "utf8"), readFile(DATA70_CORPUS, "utf8"), readFile(DATA71_CORPUS, "utf8"), readFile(DATA72_CORPUS, "utf8"), readFile(DATA73_CORPUS, "utf8"), readFile(DATA74_CORPUS, "utf8"), readFile(DATA75_CORPUS, "utf8"), readFile(DATA76_CORPUS, "utf8"), readFile(DATA77_CORPUS, "utf8")]);
  return [...base.trimEnd().split("\n"), ...data64.trimEnd().split("\n"), ...data65.trimEnd().split("\n"), ...data66.trimEnd().split("\n"), ...data67.trimEnd().split("\n"), ...data68.trimEnd().split("\n"), ...data69.trimEnd().split("\n"), ...data70.trimEnd().split("\n"), ...data71.trimEnd().split("\n"), ...data72.trimEnd().split("\n"), ...data73.trimEnd().split("\n"), ...data74.trimEnd().split("\n"), ...data75.trimEnd().split("\n"), ...data76.trimEnd().split("\n"), ...data77.trimEnd().split("\n")].map(line => JSON.parse(line));
}
const TARGET_CATALOG = resolve(DIR, "../data/source-corpus-intake/target-registry.json");

test("DATA-77 contiene veinte escritos por tag e incorpora un aviso público", async () => {
  const records = await readCorpusRecords();
  const catalog = JSON.parse(await readFile(TARGET_CATALOG, "utf8"));
  assert.equal(records.length, DATA30_DOCUMENT_COUNT);
  assert.equal(records.filter(item => item.variantTag === item.baseLanguage).length, DATA30_BASE_DOCUMENT_COUNT);
  assert.equal(records.filter(item => item.variantTag !== item.baseLanguage).length, DATA30_REGIONAL_VARIANT_DOCUMENT_COUNT);
  assert.deepEqual([...new Set(records.map(item => item.baseLanguage))], DATA30_LANGUAGES);
  assert.equal(new Set(records.map(item => item.documentId)).size, 1940);
  assert.equal(new Set(records.map(item => item.sourceId)).size, 1940);
  assert.equal(new Set(records.map(item => item.text)).size, 1940);
  const longFormRecords = records.filter(item => ["original-long-form","original-variant-long-form","original-long-form-2","original-variant-long-form-2"].includes(item.genre));
  assert.equal(longFormRecords.length, 194);
  assert.equal(new Set(longFormRecords.map(item => item.variantTag)).size, 97);
  const secondLongForms = records.filter(item => item.genre === "original-long-form-2" || item.genre === "original-variant-long-form-2");
  assert.equal(secondLongForms.length, 97);
  assert.equal(new Set(secondLongForms.map(item => item.variantTag)).size, 97);
  const secondDialogues = records.filter(item => item.genre === "original-dialogue-2" || item.genre === "original-variant-dialogue-2");
  assert.equal(secondDialogues.length, 97);
  assert.equal(new Set(secondDialogues.map(item => item.variantTag)).size, 97);
  assert.ok(longFormRecords.every(item => item.text.split(/\r?\n\s*\r?\n/).filter(part => part.trim()).length === 3));
  for (const code of DATA30_LANGUAGES) {
    const group = records.filter(item => item.baseLanguage === code);
    const baseDocs = group.filter(item => item.variantTag === code);
    assert.equal(baseDocs.length, 20, code);
    for (const genre of ["original-short-prose","original-short-prose-2","original-short-prose-3","original-dialogue","original-dialogue-2","original-dialogue-3","original-description","original-description-2","original-description-3","original-letter","original-letter-2","original-letter-3","original-field-note","original-long-form","original-long-form-2","original-diary-entry","original-diary-entry-2","original-incident-report","original-meeting-minutes","original-public-notice"]) {
      assert.equal(baseDocs.filter(item => item.genre === genre).length, 1, code + " " + genre);
    }
    const target = catalog.languages.find(item => item.baseLanguage === code);
    assert.ok(target, code);
    const regionalTags = target.targetVariantTags.filter(tag => tag !== code);
    assert.equal(group.filter(item => item.variantTag !== code).length, regionalTags.length * 20, code);
    for (const tag of regionalTags) {
      const regional = group.filter(item => item.variantTag === tag);
      assert.equal(regional.length, 20, code + " " + tag);
      for (const genre of ["original-variant-scene","original-variant-short-prose-2","original-variant-short-prose-3","original-variant-dialogue","original-variant-dialogue-2","original-variant-dialogue-3","original-variant-description","original-variant-description-2","original-variant-description-3","original-variant-letter","original-variant-letter-2","original-variant-letter-3","original-variant-field-note","original-variant-long-form","original-variant-long-form-2","original-variant-diary-entry","original-variant-diary-entry-2","original-variant-incident-report","original-variant-meeting-minutes","original-variant-public-notice"]) {
        assert.equal(regional.filter(item => item.genre === genre).length, 1, code + " " + tag + " " + genre);
      }
    }
    assert.equal(group.filter(item => item.family === "dialogue-corpus").length, (regionalTags.length + 1) * 3, code);
  }
  assert.ok(records.every(item => item.humanAuthored === false));
  assert.ok(records.every(item => item.thirdPartyContentUsed === false));
  assert.ok(records.every(item => item.goldStatus === "not-gold"));
  assert.ok(records.every(item => item.productIntakeEligible === false));
});

test("los 1940 escritos atraviesan el observador integrado sin filtrar el texto fuente", async () => {
  const report = await prepareWrittenCorpus30({ writeReport: false });
  const variantBreakdown = report.variantCoverage.map(item => {
    const signals = item.acquisitionSignals;
    const textUnits = signals.textUnits;
    const graphemes = signals.graphemes.clusters;
    const tagDocuments = report.documents.filter(document => document.variant === item.variant);
    return {
      language: item.language,
      variant: item.variant,
      documents: item.documentCount,
      completeDocuments: signals.completeDocuments,
      partialDocuments: signals.partialDocuments,
      codePoints: signals.source.codePoints,
      graphemes,
      textUnits: textUnits.units,
      unresolvedRuns: textUnits.unresolvedRuns,
      unresolvedRunsPer1000Graphemes: textUnits.unresolvedRunsPer1000Graphemes,
      unresolvedGraphemes: textUnits.unresolvedGraphemes,
      unresolvedGraphemesPer1000Graphemes: textUnits.unresolvedGraphemesPer1000Graphemes,
      unresolvedCodePoints: textUnits.unresolvedCodePoints,
      sentenceCandidates: signals.structure.sentenceCandidates,
      scriptMismatches: tagDocuments.filter(document => document.scriptFit === "mismatch").length,
      directionMismatches: tagDocuments.filter(document => document.directionFit === "mismatch").length
    };
  });
  console.log("DATA-30_ACQUISITION_SUMMARY " + JSON.stringify({
    languages: report.languageCount,
    variants: report.variantCount,
    baseDocuments: report.baseDocumentCount,
    regionalVariantDocuments: report.regionalVariantDocumentCount,
    documents: report.documentCount,
    secondDialogues: report.documents.filter(item => item.genre === "original-dialogue-2" || item.genre === "original-variant-dialogue-2").length,
    thirdDialogues: report.documents.filter(item => item.genre === "original-dialogue-3" || item.genre === "original-variant-dialogue-3").length,
    thirdShortNarratives: report.documents.filter(item => item.genre === "original-short-prose-3" || item.genre === "original-variant-short-prose-3").length,
    thirdDescriptions: report.documents.filter(item => item.genre === "original-description-3" || item.genre === "original-variant-description-3").length,
    fieldNotes: report.documents.filter(item => item.genre === "original-field-note" || item.genre === "original-variant-field-note").length,
    secondLongForms: report.documents.filter(item => item.genre === "original-long-form-2" || item.genre === "original-variant-long-form-2").length,
    diaryEntries: report.documents.filter(item => ["original-diary-entry","original-variant-diary-entry","original-diary-entry-2","original-variant-diary-entry-2"].includes(item.genre)).length,
    secondDiaryEntries: report.documents.filter(item => item.genre === "original-diary-entry-2" || item.genre === "original-variant-diary-entry-2").length,
    thirdLetters: report.documents.filter(item => item.genre === "original-letter-3" || item.genre === "original-variant-letter-3").length,
    diaryEntryStructure: report.diaryEntryStructure,
    uniqueTexts: report.uniqueTextCount,
    shortProse: report.shortProseStructure,
    description: report.descriptionStructure,
    letter: report.letterStructure,
    dialogue: report.dialogueStructure,
    structuredReports: report.structuredReportCount,
    meetingMinutes: report.meetingMinutesCount,
    meetingMinutesStructure: report.meetingMinutesStructure,
    structuredReportStructure: report.structuredReportStructure,
    literary: report.literaryCount,
    dialogues: report.dialogueCount,
    genres: report.genreCounts,
    completeDocuments: report.completeDocuments,
    partialDocuments: report.partialDocuments,
    processedTextUnits: report.documents.reduce((sum, item) => sum + item.processedTextUnits, 0),
    acquisitionSignals: {
      codePoints: report.acquisitionSignals.source.codePoints,
      utf16Units: report.acquisitionSignals.source.utf16Units,
      graphemeClusters: report.acquisitionSignals.graphemes.clusters,
      paragraphs: report.acquisitionSignals.structure.paragraphs,
      sentenceCandidates: report.acquisitionSignals.structure.sentenceCandidates,
      textUnits: report.acquisitionSignals.textUnits.units,
      unresolvedRuns: report.acquisitionSignals.textUnits.unresolvedRuns,
      unresolvedGraphemes: report.acquisitionSignals.textUnits.unresolvedGraphemes,
      unresolvedGraphemesPer1000Graphemes: report.acquisitionSignals.textUnits.unresolvedGraphemesPer1000Graphemes,
      quotedSpans: report.acquisitionSignals.quotes.quotedSpans,
      numericCandidates: report.acquisitionSignals.numbers.candidates,
      punctuationMarks: report.acquisitionSignals.punctuation.marks,
      scripts: report.acquisitionSignals.source.scripts,
      strongDirections: report.acquisitionSignals.source.strongDirections
    },
    languageBreakdown: report.languages.map(item => ({
      language: item.language,
      documents: item.documents,
      codePoints: item.acquisitionSignals.source.codePoints,
      graphemes: item.acquisitionSignals.graphemes.clusters,
      textUnits: item.acquisitionSignals.textUnits.units,
      unresolvedRuns: item.acquisitionSignals.textUnits.unresolvedRuns,
      unresolvedRunsPer1000Graphemes: item.acquisitionSignals.textUnits.unresolvedRunsPer1000Graphemes,
      unresolvedGraphemes: item.acquisitionSignals.textUnits.unresolvedGraphemes,
      unresolvedGraphemesPer1000Graphemes: item.acquisitionSignals.textUnits.unresolvedGraphemesPer1000Graphemes,
      unresolvedCodePoints: item.acquisitionSignals.textUnits.unresolvedCodePoints,
      sentenceCandidates: item.acquisitionSignals.structure.sentenceCandidates,
      scriptMismatches: item.scriptFit.filter(value => value === "mismatch").length,
      directionMismatches: item.directionFit.filter(value => value === "mismatch").length
    })),
    variantBreakdown,
    topVariantUnresolvedRates: report.variantCoverage.map(item => ({
      language: item.language,
      variant: item.variant,
      graphemes: item.acquisitionSignals.graphemes.clusters,
      unresolvedRuns: item.acquisitionSignals.textUnits.unresolvedRuns,
      unresolvedRunsPer1000Graphemes: item.acquisitionSignals.textUnits.unresolvedRunsPer1000Graphemes,
      unresolvedGraphemes: item.acquisitionSignals.textUnits.unresolvedGraphemes,
      unresolvedGraphemesPer1000Graphemes: item.acquisitionSignals.textUnits.unresolvedGraphemesPer1000Graphemes
    })).sort((left, right) =>
      right.unresolvedGraphemesPer1000Graphemes - left.unresolvedGraphemesPer1000Graphemes ||
      left.variant.localeCompare(right.variant)).slice(0, 10),
    scriptMismatches: report.documents.filter(item => item.scriptFit === "mismatch").length,
    directionMismatches: report.documents.filter(item => item.directionFit === "mismatch").length
  }));
  assert.equal(report.languageCount, 30);
  assert.equal(report.variantCount, 97);
  assert.equal(report.baseDocumentCount, DATA30_BASE_DOCUMENT_COUNT);
  assert.equal(report.regionalVariantDocumentCount, DATA30_REGIONAL_VARIANT_DOCUMENT_COUNT);
  assert.equal(report.documentCount, DATA30_DOCUMENT_COUNT);
  assert.deepEqual(report.dialogueStructure, { documentCount: 291, minimumPerTag: 3, maximumPerTag: 3, averagePerTag: 3, tagsWithThreeDocuments: 97 });
  assert.deepEqual(report.letterStructure, { documentCount: 291, minimumPerTag: 3, maximumPerTag: 3, averagePerTag: 3, tagsWithThreeDocuments: 97 });
  assert.deepEqual(report.fieldNoteStructure, { documentCount: 97, minimumPerTag: 1, maximumPerTag: 1, averagePerTag: 1, tagsWithOneDocument: 97 });
  assert.deepEqual(report.diaryEntryStructure, { documentCount: 194, minimumPerTag: 2, maximumPerTag: 2, averagePerTag: 2, tagsWithTwoDocuments: 97 });
  assert.deepEqual(report.descriptionStructure, { documentCount: 291, minimumPerTag: 3, maximumPerTag: 3, averagePerTag: 3, tagsWithThreeDocuments: 97 });
  assert.deepEqual(report.shortProseStructure, { documentCount: 291, minimumPerTag: 3, maximumPerTag: 3, averagePerTag: 3, tagsWithThreeDocuments: 97 });
  assert.deepEqual(report.longFormStructure, { documentCount: 194, minimumPerTag: 2, maximumPerTag: 2, averagePerTag: 2, tagsWithTwoDocuments: 97, minimumParagraphCount: 3, maximumParagraphCount: 3, averageParagraphCount: 3 });
  assert.ok(report.documents.every(item => item.paragraphCount >= 1));
  assert.equal(report.uniqueTextCount, 1940);
  const acquisition = report.acquisitionSignals;
  assert.equal(acquisition.documents, 1940);
  assert.equal(acquisition.completeDocuments, 1940);
  assert.equal(acquisition.partialDocuments, 0);
  assert.equal(acquisition.source.codePoints,
    report.documents.reduce((sum, item) => sum + item.codePoints, 0));
  assert.equal(acquisition.source.utf16Units,
    report.documents.reduce((sum, item) => sum + item.utf16Units, 0));
  assert.equal(acquisition.source.malformedSurrogates,
    report.documents.reduce((sum, item) => sum + item.malformedSurrogates, 0));
  assert.equal(acquisition.graphemes.clusters,
    report.documents.reduce((sum, item) => sum + item.graphemes.clusterCount, 0));
  assert.equal(acquisition.structure.paragraphs,
    report.documents.reduce((sum, item) => sum + item.structure.paragraphs, 0));
  assert.equal(acquisition.textUnits.unresolvedRuns,
    report.documents.reduce((sum, item) => sum + item.textUnits.unresolvedRuns, 0));
  assert.equal(acquisition.textUnits.unresolvedGraphemes,
    report.documents.reduce((sum, item) => sum + item.textUnits.unresolvedGraphemeCount, 0));
  assert.equal(acquisition.textUnits.unresolvedCodePoints,
    report.documents.reduce((sum, item) => sum + item.textUnits.unresolvedCodePointCount, 0));
  assert.equal(acquisition.textUnits.unresolvedRunsPer1000Graphemes,
    Number((acquisition.textUnits.unresolvedRuns * 1000 / acquisition.graphemes.clusters).toFixed(2)));
  assert.equal(acquisition.textUnits.unresolvedGraphemesPer1000Graphemes,
    Number((acquisition.textUnits.unresolvedGraphemes * 1000 / acquisition.graphemes.clusters).toFixed(2)));
  assert.equal(acquisition.quotes.delimiters,
    report.documents.reduce((sum, item) => sum + item.quotes.delimiterCount, 0));
  assert.equal(acquisition.numbers.candidates,
    report.documents.reduce((sum, item) => sum + item.numbers.candidateCount, 0));
  assert.equal(acquisition.punctuation.marks,
    report.documents.reduce((sum, item) => sum + item.punctuation.markCount, 0));
  for (const layer of ["graphemes", "structure", "textUnits", "quotes", "numbers", "punctuation"]) {
    assert.equal(acquisition[layer].completeDocuments + acquisition[layer].partialDocuments, 1940, layer);
    assert.equal(acquisition[layer].partialDocuments, 0, layer);
  }
  assert.equal(Object.values(acquisition.textUnits.strategies).reduce((a, b) => a + b, 0), 1940);
  assert.equal(Object.values(acquisition.textUnits.algorithmCoverage).reduce((a, b) => a + b, 0), 1940);
  for (const language of report.languages) {
    assert.equal(language.acquisitionSignals.documents, language.documents, language.language);
    assert.equal(language.acquisitionSignals.completeDocuments, language.documents, language.language);
    assert.equal(language.acquisitionSignals.partialDocuments, 0, language.language);
    const textUnits = language.acquisitionSignals.textUnits;
    const graphemes = language.acquisitionSignals.graphemes.clusters;
    assert.equal(textUnits.unresolvedRunsPer1000Graphemes,
      graphemes ? Number((textUnits.unresolvedRuns * 1000 / graphemes).toFixed(2)) : 0,
      language.language);
    assert.equal(textUnits.unresolvedGraphemesPer1000Graphemes,
      graphemes ? Number((textUnits.unresolvedGraphemes * 1000 / graphemes).toFixed(2)) : 0,
      language.language);
  }
  assert.equal(report.languages.reduce((sum, item) => sum + item.acquisitionSignals.source.codePoints, 0),
    acquisition.source.codePoints);
  assert.equal(report.variantCoverage.length, 97);
  assert.equal(variantBreakdown.length, 97);
  assert.equal(new Set(variantBreakdown.map(item => item.variant)).size, 97);
  assert.deepEqual(variantBreakdown.map(item => item.variant), report.variantCoverage.map(item => item.variant));
  assert.ok(variantBreakdown.every(item =>
    item.documents === 20 &&
    item.completeDocuments === 20 &&
    item.partialDocuments === 0 &&
    item.scriptMismatches === 0 &&
    item.directionMismatches === 0 &&
    item.unresolvedRunsPer1000Graphemes ===
      (item.graphemes ? Number((item.unresolvedRuns * 1000 / item.graphemes).toFixed(2)) : 0) &&
    item.unresolvedGraphemesPer1000Graphemes ===
      (item.graphemes ? Number((item.unresolvedGraphemes * 1000 / item.graphemes).toFixed(2)) : 0)
  ));
  assert.equal(variantBreakdown.reduce((sum, item) => sum + item.documents, 0), 1940);
  assert.equal(variantBreakdown.reduce((sum, item) => sum + item.completeDocuments, 0), 1940);
  assert.equal(variantBreakdown.reduce((sum, item) => sum + item.partialDocuments, 0), 0);
  assert.equal(variantBreakdown.reduce((sum, item) => sum + item.codePoints, 0), acquisition.source.codePoints);
  assert.equal(variantBreakdown.reduce((sum, item) => sum + item.graphemes, 0), acquisition.graphemes.clusters);
  assert.equal(variantBreakdown.reduce((sum, item) => sum + item.unresolvedRuns, 0), acquisition.textUnits.unresolvedRuns);
  assert.equal(variantBreakdown.reduce((sum, item) => sum + item.unresolvedGraphemes, 0), acquisition.textUnits.unresolvedGraphemes);
  assert.equal(variantBreakdown.reduce((sum, item) => sum + item.unresolvedCodePoints, 0), acquisition.textUnits.unresolvedCodePoints);
  assert.ok(report.variantCoverage.every(item => {
    const signals = item.acquisitionSignals;
    const textUnits = signals.textUnits;
    const graphemes = signals.graphemes.clusters;
    return signals.documents === 20 &&
      signals.completeDocuments === 20 &&
      signals.partialDocuments === 0 &&
      textUnits.unresolvedRunsPer1000Graphemes ===
        (graphemes ? Number((textUnits.unresolvedRuns * 1000 / graphemes).toFixed(2)) : 0) &&
      textUnits.unresolvedGraphemesPer1000Graphemes ===
        (graphemes ? Number((textUnits.unresolvedGraphemes * 1000 / graphemes).toFixed(2)) : 0);
  }));
  assert.equal(report.variantCoverage.reduce((sum, item) =>
    sum + item.acquisitionSignals.graphemes.clusters, 0), acquisition.graphemes.clusters);
  const serializedAcquisition = JSON.stringify(acquisition);
  assert.equal(serializedAcquisition.includes('"documentId"'), false);
  assert.equal(serializedAcquisition.includes('"surface"'), false);
  assert.equal(serializedAcquisition.includes('"sourceText"'), false);
  assert.equal(serializedAcquisition.includes('"text"'), false);
  assert.equal(report.literaryCount, 1358);
  assert.equal(report.dialogueCount, 291);
  assert.equal(report.structuredReportCount, 97);
  assert.equal(report.meetingMinutesCount, 97);
  assert.equal(report.publicNoticeCount, 97);
  assert.deepEqual(report.publicNoticeStructure, { documentCount: 97, minimumPerTag: 1, maximumPerTag: 1, averagePerTag: 1, tagsWithOneDocument: 97 });
  assert.deepEqual(report.meetingMinutesStructure, { documentCount: 97, minimumPerTag: 1, maximumPerTag: 1, averagePerTag: 1, tagsWithOneDocument: 97 });
  assert.deepEqual(report.structuredReportStructure, { documentCount: 97, minimumPerTag: 1, maximumPerTag: 1, averagePerTag: 1, tagsWithOneDocument: 97 });
  assert.equal(report.documents.length, 1940);
  assert.ok(report.documents.every(item => item.sha256.length === 64 && item.utf8Bytes > 0 && item.codePoints > 0));
  assert.ok(report.documents.every(item => item.status === "complete"));
  assert.ok(report.documents.every(item => item.scriptFit !== "mismatch"));
  assert.ok(report.documents.every(item => item.directionFit !== "mismatch"));
  assert.deepEqual(report.genreCounts, {
    "original-short-prose": 30,
    "original-short-prose-2": 30,
    "original-short-prose-3": 30,
    "original-variant-short-prose-2": 67,
    "original-variant-short-prose-3": 67,
    "original-dialogue": 30,
    "original-dialogue-2": 30,
    "original-dialogue-3": 30,
    "original-variant-dialogue-3": 67,
    "original-description": 30,
    "original-description-2": 30,
    "original-description-3": 30,
    "original-variant-description-2": 67,
    "original-variant-description-3": 67,
    "original-letter": 30,
    "original-letter-2": 30,
    "original-letter-3": 30,
    "original-field-note": 30,
    "original-diary-entry": 30,
    "original-diary-entry-2": 30,
    "original-variant-letter-2": 67,
    "original-variant-letter-3": 67,
    "original-variant-field-note": 67,
    "original-variant-diary-entry": 67,
    "original-variant-diary-entry-2": 67,
    "original-variant-scene": 67,
    "original-variant-dialogue": 67,
    "original-variant-dialogue-2": 67,
    "original-variant-description": 67,
    "original-variant-letter": 67,
    "original-long-form": 30,
    "original-variant-long-form": 67,
    "original-long-form-2": 30,
    "original-variant-long-form-2": 67,
    "original-incident-report": 30,
    "original-variant-incident-report": 67,
    "original-meeting-minutes": 30,
    "original-variant-meeting-minutes": 67,
    "original-public-notice": 30,
    "original-variant-public-notice": 67
  });
  assert.equal(report.variantCoverage.length, 97);
  assert.ok(report.variantCoverage.every(item => item.status === "sample-present-not-dialect-certified" && item.documentCount === 20));
  assert.equal(report.variantCoverage.filter(item => item.language === item.variant && item.documentCount === 20).length, 30);
  assert.equal(report.variantCoverage.filter(item => item.language !== item.variant && item.documentCount === 20).length, 67);
  assert.ok(report.languages.every(item => item.documents >= 20 && item.literary >= 14 && item.dialogue >= 3));
  assert.equal(report.privacy.sourceTextIncluded, false);
  assert.equal(report.privacy.sourceSurfacesIncluded, false);
  assert.equal(report.gateEffect, "none");
});



test("DATA-64 añade una segunda narración corta independiente para los 97 tags", async () => {
  const records = await readCorpusRecords();
  const samples = records.filter(item => item.genre === "original-short-prose-2" || item.genre === "original-variant-short-prose-2");
  const catalog = await loadArea2SourceCorpusTargetCatalog();
  assert.equal(samples.length, 97);
  assert.equal(new Set(samples.map(item => item.variantTag)).size, 97);
  assert.equal(new Set(samples.map(item => item.documentId)).size, 97);
  assert.equal(new Set(samples.map(item => item.sourceId)).size, 97);
  assert.equal(new Set(samples.map(item => item.text)).size, 97);
  for (const item of samples) {
    const target = catalog.targets.find(entry => entry.languageTag === item.variantTag);
    assert.ok(target, item.variantTag);
    assert.equal(item.baseLanguage, target.baseLanguage);
    assert.equal(item.family, "literary-corpus");
    assert.equal(item.genre, item.variantTag === item.baseLanguage ? "original-short-prose-2" : "original-variant-short-prose-2");
    assert.equal(item.text.split(/\r?\n\s*\r?\n/).filter(part => part.trim()).length, 1);
    assert.equal(item.humanAuthored, false);
    assert.equal(item.thirdPartyContentUsed, false);
    assert.equal(item.goldStatus, "not-gold");
    assert.equal(item.productIntakeEligible, false);
  }
});









test("DATA-76 incorpora un acta original para cada uno de los 97 tags", async () => {
  const records = await readCorpusRecords();
  const samples = records.filter(item => item.genre === "original-meeting-minutes" || item.genre === "original-variant-meeting-minutes");
  const catalog = await loadArea2SourceCorpusTargetCatalog();
  assert.equal(samples.length, 97);
  assert.equal(new Set(samples.map(item => item.variantTag)).size, 97);
  assert.equal(new Set(samples.map(item => item.documentId)).size, 97);
  assert.equal(new Set(samples.map(item => item.sourceId)).size, 97);
  assert.equal(new Set(samples.map(item => item.text)).size, 97);
  for (const item of samples) {
    const target = catalog.targets.find(entry => entry.languageTag === item.variantTag);
    assert.ok(target, item.variantTag);
    assert.equal(item.baseLanguage, target.baseLanguage);
    assert.equal(item.family, "meeting-minutes-corpus");
    assert.equal(item.genre, item.variantTag === item.baseLanguage ? "original-meeting-minutes" : "original-variant-meeting-minutes");
    assert.equal(item.text.split(/\r?\n\s*\r?\n/).filter(part => part.trim()).length, 2, item.variantTag);
    assert.ok(Array.from(item.text).length >= 100, item.variantTag);
    assert.equal(item.humanAuthored, false);
    assert.equal(item.thirdPartyContentUsed, false);
    assert.equal(item.goldStatus, "not-gold");
    assert.equal(item.productIntakeEligible, false);
    assert.equal(item.translationSource, null);
    assert.equal(item.sharedSeedReference, null);
  }
});


test("DATA-77 incorpora un aviso público original para cada uno de los 97 tags", async () => {
  const records = await readCorpusRecords();
  const samples = records.filter(item => item.genre === "original-public-notice" || item.genre === "original-variant-public-notice");
  const catalog = await loadArea2SourceCorpusTargetCatalog();
  assert.equal(samples.length, 97);
  assert.equal(new Set(samples.map(item => item.variantTag)).size, 97);
  assert.equal(new Set(samples.map(item => item.documentId)).size, 97);
  assert.equal(new Set(samples.map(item => item.sourceId)).size, 97);
  assert.equal(new Set(samples.map(item => item.text)).size, 97);
  for (const item of samples) {
    const target = catalog.targets.find(entry => entry.languageTag === item.variantTag);
    assert.ok(target, item.variantTag);
    assert.equal(item.baseLanguage, target.baseLanguage);
    assert.equal(item.family, "public-notice-corpus");
    assert.equal(item.genre, item.variantTag === item.baseLanguage ? "original-public-notice" : "original-variant-public-notice");
    assert.equal(item.text.split(/\r?\n\s*\r?\n/).filter(part => part.trim()).length, 2, item.variantTag);
    assert.ok(Array.from(item.text).length >= 100, item.variantTag);
    assert.equal(item.humanAuthored, false);
    assert.equal(item.thirdPartyContentUsed, false);
    assert.equal(item.goldStatus, "not-gold");
    assert.equal(item.productIntakeEligible, false);
    assert.equal(item.translationSource, null);
    assert.equal(item.sharedSeedReference, null);
  }
});

test("DATA-75 incorpora un parte de incidencia original para cada uno de los 97 tags", async () => {
  const records = await readCorpusRecords();
  const samples = records.filter(item => item.genre === "original-incident-report" || item.genre === "original-variant-incident-report");
  const catalog = await loadArea2SourceCorpusTargetCatalog();
  assert.equal(samples.length, 97);
  assert.equal(new Set(samples.map(item => item.variantTag)).size, 97);
  assert.equal(new Set(samples.map(item => item.documentId)).size, 97);
  assert.equal(new Set(samples.map(item => item.sourceId)).size, 97);
  assert.equal(new Set(samples.map(item => item.text)).size, 97);
  for (const item of samples) {
    const target = catalog.targets.find(entry => entry.languageTag === item.variantTag);
    assert.ok(target, item.variantTag);
    assert.equal(item.baseLanguage, target.baseLanguage);
    assert.equal(item.family, "structured-report-corpus");
    assert.equal(item.genre, item.variantTag === item.baseLanguage ? "original-incident-report" : "original-variant-incident-report");
    assert.equal(item.text.split(/\r?\n\s*\r?\n/).filter(part => part.trim()).length, 2, item.variantTag);
    assert.ok(Array.from(item.text).length >= 100, item.variantTag);
    assert.equal(item.humanAuthored, false);
    assert.equal(item.thirdPartyContentUsed, false);
    assert.equal(item.goldStatus, "not-gold");
    assert.equal(item.productIntakeEligible, false);
    assert.equal(item.translationSource, null);
    assert.equal(item.sharedSeedReference, null);
  }
});

test("DATA-74 incorpora una tercera carta original e independiente para los 97 tags", async () => {
  const records = await readCorpusRecords();
  const samples = records.filter(item => item.genre === "original-letter-3" || item.genre === "original-variant-letter-3");
  const catalog = await loadArea2SourceCorpusTargetCatalog();
  assert.equal(samples.length, 97);
  assert.equal(new Set(samples.map(item => item.variantTag)).size, 97);
  assert.equal(new Set(samples.map(item => item.documentId)).size, 97);
  assert.equal(new Set(samples.map(item => item.sourceId)).size, 97);
  assert.equal(new Set(samples.map(item => item.text)).size, 97);
  for (const item of samples) {
    const target = catalog.targets.find(entry => entry.languageTag === item.variantTag);
    assert.ok(target, item.variantTag);
    assert.equal(item.baseLanguage, target.baseLanguage);
    assert.equal(item.family, "literary-corpus");
    assert.equal(item.genre, item.variantTag === item.baseLanguage ? "original-letter-3" : "original-variant-letter-3");
    assert.equal(item.text.split(/\r?\n\s*\r?\n/).filter(part => part.trim()).length, 2, item.variantTag);
    assert.ok(Array.from(item.text).length >= 100, item.variantTag);
    assert.equal(item.humanAuthored, false);
    assert.equal(item.thirdPartyContentUsed, false);
    assert.equal(item.goldStatus, "not-gold");
    assert.equal(item.productIntakeEligible, false);
    assert.equal(item.translationSource, null);
    assert.equal(item.sharedSeedReference, null);
  }
});

test("DATA-73 incorpora una segunda entrada de diario original e independiente para los 97 tags", async () => {
  const records = await readCorpusRecords();
  const samples = records.filter(item => item.genre === "original-diary-entry-2" || item.genre === "original-variant-diary-entry-2");
  const catalog = await loadArea2SourceCorpusTargetCatalog();
  assert.equal(samples.length, 97);
  assert.equal(new Set(samples.map(item => item.variantTag)).size, 97);
  assert.equal(new Set(samples.map(item => item.documentId)).size, 97);
  assert.equal(new Set(samples.map(item => item.sourceId)).size, 97);
  assert.equal(new Set(samples.map(item => item.text)).size, 97);
  for (const item of samples) {
    const target = catalog.targets.find(entry => entry.languageTag === item.variantTag);
    assert.ok(target, item.variantTag);
    assert.equal(item.baseLanguage, target.baseLanguage);
    assert.equal(item.family, "literary-corpus");
    assert.equal(item.genre, item.variantTag === item.baseLanguage ? "original-diary-entry-2" : "original-variant-diary-entry-2");
    assert.equal(item.text.split(/\r?\n\s*\r?\n/).filter(part => part.trim()).length, 2, item.variantTag);
    assert.ok(Array.from(item.text).length >= 100, item.variantTag);
    assert.equal(item.humanAuthored, false);
    assert.equal(item.thirdPartyContentUsed, false);
    assert.equal(item.goldStatus, "not-gold");
    assert.equal(item.productIntakeEligible, false);
    assert.equal(item.translationSource, null);
    assert.equal(item.sharedSeedReference, null);
  }
});

test("DATA-72 incorpora una entrada de diario original e independiente para los 97 tags", async () => {
  const records = await readCorpusRecords();
  const samples = records.filter(item => item.genre === "original-diary-entry" || item.genre === "original-variant-diary-entry");
  const catalog = await loadArea2SourceCorpusTargetCatalog();
  assert.equal(samples.length, 97);
  assert.equal(new Set(samples.map(item => item.variantTag)).size, 97);
  assert.equal(new Set(samples.map(item => item.documentId)).size, 97);
  assert.equal(new Set(samples.map(item => item.sourceId)).size, 97);
  assert.equal(new Set(samples.map(item => item.text)).size, 97);
  for (const item of samples) {
    const target = catalog.targets.find(entry => entry.languageTag === item.variantTag);
    assert.ok(target, item.variantTag);
    assert.equal(item.baseLanguage, target.baseLanguage);
    assert.equal(item.family, "literary-corpus");
    assert.equal(item.genre, item.variantTag === item.baseLanguage ? "original-diary-entry" : "original-variant-diary-entry");
    assert.equal(item.text.split(/\r?\n\s*\r?\n/).filter(part => part.trim()).length, 2, item.variantTag);
    assert.ok(Array.from(item.text).length >= 100, item.variantTag);
    assert.equal(item.humanAuthored, false);
    assert.equal(item.thirdPartyContentUsed, false);
    assert.equal(item.goldStatus, "not-gold");
    assert.equal(item.productIntakeEligible, false);
    assert.equal(item.translationSource, null);
    assert.equal(item.sharedSeedReference, null);
  }
});

test("DATA-71 incorpora una segunda narración extensa original e independiente para los 97 tags", async () => {
  const records = await readCorpusRecords();
  const samples = records.filter(item => item.genre === "original-long-form-2" || item.genre === "original-variant-long-form-2");
  const catalog = await loadArea2SourceCorpusTargetCatalog();
  assert.equal(samples.length, 97);
  assert.equal(new Set(samples.map(item => item.variantTag)).size, 97);
  assert.equal(new Set(samples.map(item => item.documentId)).size, 97);
  assert.equal(new Set(samples.map(item => item.sourceId)).size, 97);
  assert.equal(new Set(samples.map(item => item.text)).size, 97);
  for (const item of samples) {
    const target = catalog.targets.find(entry => entry.languageTag === item.variantTag);
    assert.ok(target, item.variantTag);
    assert.equal(item.baseLanguage, target.baseLanguage);
    assert.equal(item.family, "literary-corpus");
    assert.equal(item.genre, item.variantTag === item.baseLanguage ? "original-long-form-2" : "original-variant-long-form-2");
    assert.equal(item.text.split(/\r?\n\s*\r?\n/).filter(part => part.trim()).length, 3, item.variantTag);
    assert.ok(item.text.length >= 100, item.variantTag);
    assert.equal(item.humanAuthored, false);
    assert.equal(item.thirdPartyContentUsed, false);
    assert.equal(item.goldStatus, "not-gold");
    assert.equal(item.productIntakeEligible, false);
    assert.equal(item.translationSource, null);
    assert.equal(item.sharedSeedReference, null);
  }
});

test("DATA-70 incorpora una nota de campo original e independiente para los 97 tags", async () => {
  const records = await readCorpusRecords();
  const samples = records.filter(item => item.genre === "original-field-note" || item.genre === "original-variant-field-note");
  const catalog = await loadArea2SourceCorpusTargetCatalog();
  assert.equal(samples.length, 97);
  assert.equal(new Set(samples.map(item => item.variantTag)).size, 97);
  assert.equal(new Set(samples.map(item => item.documentId)).size, 97);
  assert.equal(new Set(samples.map(item => item.sourceId)).size, 97);
  assert.equal(new Set(samples.map(item => item.text)).size, 97);
  for (const item of samples) {
    const target = catalog.targets.find(entry => entry.languageTag === item.variantTag);
    assert.ok(target, item.variantTag);
    assert.equal(item.baseLanguage, target.baseLanguage);
    assert.equal(item.family, "literary-corpus");
    assert.equal(item.genre, item.variantTag === item.baseLanguage ? "original-field-note" : "original-variant-field-note");
    assert.equal(item.humanAuthored, false);
    assert.equal(item.thirdPartyContentUsed, false);
    assert.equal(item.goldStatus, "not-gold");
    assert.equal(item.productIntakeEligible, false);
    assert.equal(item.translationSource, null);
    assert.equal(item.sharedSeedReference, null);
    assert.ok(Array.from(item.text).length >= 16);
    assert.equal(item.text.split(/\r?\n/).filter(Boolean).length, 1);
  }
});

test("DATA-69 incorpora una tercera descripción original e independiente para los 97 tags", async () => {
  const records = await readCorpusRecords();
  const samples = records.filter(item => item.genre === "original-description-3" || item.genre === "original-variant-description-3");
  const catalog = await loadArea2SourceCorpusTargetCatalog();
  assert.equal(samples.length, 97);
  assert.equal(new Set(samples.map(item => item.variantTag)).size, 97);
  assert.equal(new Set(samples.map(item => item.documentId)).size, 97);
  assert.equal(new Set(samples.map(item => item.sourceId)).size, 97);
  assert.equal(new Set(samples.map(item => item.text)).size, 97);
  for (const item of samples) {
    const target = catalog.targets.find(entry => entry.languageTag === item.variantTag);
    assert.ok(target, item.variantTag);
    assert.equal(item.baseLanguage, target.baseLanguage);
    assert.equal(item.family, "literary-corpus");
    assert.equal(item.genre, item.variantTag === item.baseLanguage ? "original-description-3" : "original-variant-description-3");
    assert.equal(item.text.split(/\r?\n/).filter(Boolean).length, 1);
    assert.equal(item.humanAuthored, false);
    assert.equal(item.thirdPartyContentUsed, false);
    assert.equal(item.goldStatus, "not-gold");
    assert.equal(item.productIntakeEligible, false);
  }
});

test("DATA-68 incorpora una tercera narración corta original e independiente para los 97 tags", async () => {
  const records = await readCorpusRecords();
  const samples = records.filter(item => item.genre === "original-short-prose-3" || item.genre === "original-variant-short-prose-3");
  const catalog = await loadArea2SourceCorpusTargetCatalog();
  assert.equal(samples.length, 97);
  assert.equal(new Set(samples.map(item => item.variantTag)).size, 97);
  assert.equal(new Set(samples.map(item => item.documentId)).size, 97);
  assert.equal(new Set(samples.map(item => item.sourceId)).size, 97);
  assert.equal(new Set(samples.map(item => item.text)).size, 97);
  for (const item of samples) {
    const target = catalog.targets.find(entry => entry.languageTag === item.variantTag);
    assert.ok(target, item.variantTag);
    assert.equal(item.baseLanguage, target.baseLanguage);
    assert.equal(item.family, "literary-corpus");
    assert.equal(item.genre, item.variantTag === item.baseLanguage ? "original-short-prose-3" : "original-variant-short-prose-3");
    assert.equal(item.text.split(/\r?\n/).filter(Boolean).length, 1);
    assert.equal(item.humanAuthored, false);
    assert.equal(item.thirdPartyContentUsed, false);
    assert.equal(item.goldStatus, "not-gold");
    assert.equal(item.productIntakeEligible, false);
  }
});

test("DATA-67 incorpora un tercer diálogo original e independiente para los 97 tags", async () => {
  const records = await readCorpusRecords();
  const samples = records.filter(item => item.genre === "original-dialogue-3" || item.genre === "original-variant-dialogue-3");
  const catalog = await loadArea2SourceCorpusTargetCatalog();
  assert.equal(samples.length, 97);
  assert.equal(new Set(samples.map(item => item.variantTag)).size, 97);
  assert.equal(new Set(samples.map(item => item.documentId)).size, 97);
  assert.equal(new Set(samples.map(item => item.sourceId)).size, 97);
  assert.equal(new Set(samples.map(item => item.text)).size, 97);
  for (const item of samples) {
    const target = catalog.targets.find(entry => entry.languageTag === item.variantTag);
    assert.ok(target, item.variantTag);
    assert.equal(item.baseLanguage, target.baseLanguage);
    assert.equal(item.family, "dialogue-corpus");
    assert.equal(item.genre, item.variantTag === item.baseLanguage ? "original-dialogue-3" : "original-variant-dialogue-3");
    assert.equal(item.text.split(/\r?\n/).length, 4);
    assert.equal(item.humanAuthored, false);
    assert.equal(item.thirdPartyContentUsed, false);
    assert.equal(item.goldStatus, "not-gold");
    assert.equal(item.productIntakeEligible, false);
  }
});

test("DATA-66 añade una segunda carta original independiente para los 97 tags", async () => {
  const records = await readCorpusRecords();
  const samples = records.filter(item => item.genre === "original-letter-2" || item.genre === "original-variant-letter-2");
  const catalog = await loadArea2SourceCorpusTargetCatalog();
  assert.equal(samples.length, 97);
  assert.equal(new Set(samples.map(item => item.variantTag)).size, 97);
  assert.equal(new Set(samples.map(item => item.documentId)).size, 97);
  assert.equal(new Set(samples.map(item => item.sourceId)).size, 97);
  assert.equal(new Set(samples.map(item => item.text)).size, 97);
  for (const item of samples) {
    const target = catalog.targets.find(entry => entry.languageTag === item.variantTag);
    assert.ok(target, item.variantTag);
    assert.equal(item.baseLanguage, target.baseLanguage);
    assert.equal(item.family, "literary-corpus");
    assert.equal(item.genre, item.variantTag === item.baseLanguage ? "original-letter-2" : "original-variant-letter-2");
    assert.equal(item.text.split(/\r?\n\s*\r?\n/).filter(part => part.trim()).length, 1);
    assert.equal(item.humanAuthored, false);
    assert.equal(item.thirdPartyContentUsed, false);
    assert.equal(item.goldStatus, "not-gold");
    assert.equal(item.productIntakeEligible, false);
  }
});

test("DATA-65 incorpora una segunda descripción original independiente para los 97 tags", async () => {
  const records = await readCorpusRecords();
  const samples = records.filter(item => item.genre === "original-description-2" || item.genre === "original-variant-description-2");
  const catalog = await loadArea2SourceCorpusTargetCatalog();
  assert.equal(samples.length, 97);
  assert.equal(new Set(samples.map(item => item.variantTag)).size, 97);
  assert.equal(new Set(samples.map(item => item.documentId)).size, 97);
  assert.equal(new Set(samples.map(item => item.sourceId)).size, 97);
  assert.equal(new Set(samples.map(item => item.text)).size, 97);
  for (const item of samples) {
    const target = catalog.targets.find(entry => entry.languageTag === item.variantTag);
    assert.ok(target, item.variantTag);
    assert.equal(item.baseLanguage, target.baseLanguage);
    assert.equal(item.family, "literary-corpus");
    assert.equal(item.genre, item.variantTag === item.baseLanguage ? "original-description-2" : "original-variant-description-2");
    assert.equal(item.text.split(/\r?\n\s*\r?\n/).filter(part => part.trim()).length, 1);
    assert.equal(item.humanAuthored, false);
    assert.equal(item.thirdPartyContentUsed, false);
    assert.equal(item.goldStatus, "not-gold");
    assert.equal(item.productIntakeEligible, false);
  }
});

test("DATA-62 conserva la cola UTF-16 al limitar la adquisición de las 97 narraciones largas", async () => {
  const records = await readCorpusRecords();
  const narratives = records.filter(item =>
    item.genre === "original-long-form" || item.genre === "original-variant-long-form"
  );
  const catalog = await loadArea2SourceCorpusTargetCatalog();
  assert.equal(narratives.length, 97);
  assert.equal(new Set(narratives.map(item => item.variantTag)).size, 97);

  for (const record of narratives) {
    const report = await acquireSourceText({
      language: record.baseLanguage,
      variantTag: record.variantTag,
      projectId: "AREA2-DATA62-BUDGET-REGRESSION",
      documentId: record.documentId,
      revision: record.revision,
      text: record.text,
      options: { maxCodePoints: 32 },
      includeSpans: false,
      catalog
    });
    assert.equal(report.status, "partial", record.variantTag);
    assert.ok(report.unprocessedRange, record.variantTag);
    assert.equal(report.unprocessedRange.end, record.text.length, record.variantTag);
    assert.equal(report.processedTextUnits, report.unprocessedRange.start, record.variantTag);
    assert.ok(report.processedTextUnits < record.text.length, record.variantTag);
    assert.ok(report.signals.source.codePoints <= 32, record.variantTag);
    assert.equal(report.sourceTextIncluded, false, record.variantTag);
    assert.equal(report.sourceSurfacesIncluded, false, record.variantTag);
    assert.equal(report.sourceFingerprintSha256.length, 64, record.variantTag);
    assert.ok(!JSON.stringify(report).includes(record.text), record.variantTag);

    const start = report.unprocessedRange.start;
    if (start > 0 && start < record.text.length) {
      const before = record.text.charCodeAt(start - 1);
      const after = record.text.charCodeAt(start);
      assert.ok(
        !(before >= 0xd800 && before <= 0xdbff && after >= 0xdc00 && after <= 0xdfff),
        record.variantTag + " no debe cortar un par sustituto UTF-16"
      );
    }
    assert.equal(
      record.text.slice(report.unprocessedRange.start, report.unprocessedRange.end),
      record.text.slice(report.processedTextUnits),
      record.variantTag
    );
  }
});


function assertBudgetTail(text, result, label) {
  assert.equal(result.status, "partial", label);
  assert.ok(result.unprocessedRange, label);
  assert.equal(result.processedTextUnits, result.unprocessedRange.start, label);
  assert.ok(result.unprocessedRange.start >= 0, label);
  assert.ok(result.unprocessedRange.start < result.unprocessedRange.end, label);
  assert.equal(result.unprocessedRange.end, text.length, label);
  assert.equal(
    text.slice(result.unprocessedRange.start, result.unprocessedRange.end),
    text.slice(result.processedTextUnits),
    label
  );
}

test("DATA-63 aplica presupuestos independientes de seis capas a narraciones reales en los 97 tags", async () => {
  const records = await readCorpusRecords();
  const narratives = records.filter(item =>
    item.genre === "original-long-form" || item.genre === "original-variant-long-form"
  );
  assert.equal(narratives.length, 97);
  assert.equal(new Set(narratives.map(item => item.variantTag)).size, 97);

  const layerCounts = {
    graphemes: 0,
    textUnits: 0,
    structure: 0,
    quotes: 0,
    numbers: 0,
    punctuation: 0
  };

  for (const record of narratives) {
    const baseSnapshot = {
      projectId: "AREA2-DATA63-INDEPENDENT-LAYER-BUDGETS",
      documentId: record.documentId,
      revision: record.revision,
      language: record.baseLanguage,
      text: record.text,
      sourceFormat: "txt"
    };
    const fixture = (label, text) => ({
      ...baseSnapshot,
      documentId: record.documentId + "-" + label,
      text
    });
    const label = record.variantTag;

    const graphemes = segmentNarrativeGraphemes(baseSnapshot, { maxGraphemes: 3 });
    assertBudgetTail(record.text, graphemes, label + "/graphemes");
    assert.equal(graphemes.clusters.length, 3, label);
    layerCounts.graphemes += 1;

    const units = observeNarrativeTextUnits(baseSnapshot, { maxUnits: 2 });
    assertBudgetTail(record.text, units, label + "/text-units");
    assert.equal(units.units.length, 2, label);
    layerCounts.textUnits += 1;

    const structure = observeNarrativeSourceStructure(baseSnapshot, { maxItems: 2 });
    assertBudgetTail(record.text, structure, label + "/structure-items");
    assert.ok(structure.lines.length <= 2, label);
    layerCounts.structure += 1;

    const quoteText = "«exterior “interior” cierre» y “final”";
    const quotes = observeNarrativeQuoteBoundaries(
      fixture("quote-budget", quoteText),
      { maxQuoteMarks: 2 }
    );
    assertBudgetTail(quoteText, quotes, label + "/quote-marks");
    assert.equal(quotes.openCandidates.length, 2, label);
    layerCounts.quotes += 1;

    const numericText = "12/٣٤ ５６ 7/8/9";
    const numbers = observeNarrativeNumericSequences(
      fixture("numeric-budget", numericText),
      { maxCandidates: 2 }
    );
    assertBudgetTail(numericText, numbers, label + "/numeric-candidates");
    assert.deepEqual(numbers.candidates.map(item => item.surface), ["12/٣٤", "５６"], label);
    layerCounts.numbers += 1;

    const punctuationText = "uno, dos? tres!";
    const punctuation = observeNarrativePunctuation(
      fixture("punctuation-budget", punctuationText),
      { maxMarks: 1 }
    );
    assertBudgetTail(punctuationText, punctuation, label + "/punctuation-marks");
    assert.equal(punctuation.marks.length, 1, label);
    assert.equal(punctuation.marks[0].surface, ",", label);
    layerCounts.punctuation += 1;
  }

  console.log("DATA-63_LAYER_BUDGET_SUMMARY " + JSON.stringify({
    tags: narratives.length,
    layerCounts,
    totalLayerChecks: Object.values(layerCounts).reduce((sum, count) => sum + count, 0)
  }));
  assert.deepEqual(layerCounts, {
    graphemes: 97,
    textUnits: 97,
    structure: 97,
    quotes: 97,
    numbers: 97,
    punctuation: 97
  });
});
