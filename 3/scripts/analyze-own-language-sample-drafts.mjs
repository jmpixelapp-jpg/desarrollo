#!/usr/bin/env node
/**
 * Ejecuta métricas descriptivas y reglas de calidad conservadoras sobre los
 * 90 borradores sintéticos originales de Área 1 (3 por cada idioma base).
 * No los clasifica como corpus humano, gold ni material revisado.
 */
import { createHash } from "node:crypto";
import { readFile, writeFile } from "node:fs/promises";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { analyzeMultilingualSurface, analyzeStyleMetrics, analyzeTextQuality, interpretMultilingualText, scanMultilingualConnectiveCandidates } from "../dist/index.js";

const SCRIPT_DIR = dirname(fileURLToPath(import.meta.url));
const SOURCE_PATH = resolve(SCRIPT_DIR, "../../1/data/own-language-packs/drafts/own-original-language-samples-30-v0.1.0.jsonl");
const LANGUAGES = ["en","zh","es","fr","de","ru","ja","pt","it","ar","ko","nl","hi","bn","ur","tr","pl","sv","fa","id","vi","el","he","uk","ro","cs","th","da","no","ta"];
const INTERPRETATION_SUPPORTED_LANGUAGES = ["en", "es", "pt", "fr", "de", "it", "nl", "sv"];

function parseArgs(argv) {
  const args = { output: null };
  for (let i = 0; i < argv.length; i += 1) {
    if (argv[i] !== "--output" || typeof argv[i + 1] !== "string" || argv[i + 1].startsWith("--")) {
      throw new Error("Uso: node scripts/analyze-own-language-sample-drafts.mjs --output RUTA");
    }
    args.output = resolve(argv[i + 1]);
    i += 1;
  }
  if (!args.output) throw new Error("--output es obligatorio para conservar el informe fuera del repositorio.");
  return args;
}

async function main() {
  const args = parseArgs(process.argv.slice(2));
  const sourceBytes = await readFile(SOURCE_PATH);
  const source = new TextDecoder("utf-8", { fatal: true }).decode(sourceBytes);
  const rows = source.trim().split(/\r?\n/u).map((line, index) => {
    try { return JSON.parse(line); }
    catch { throw new Error("JSONL inválido en línea " + (index + 1)); }
  });
  if (rows.length !== 90) throw new Error("Se esperaban 90 borradores; recibidos " + rows.length);
  const counts = new Map(LANGUAGES.map(language => [language, 0]));
  const results = [];
  for (const row of rows) {
    if (!LANGUAGES.includes(row.languageCode) || row.languageTag !== row.languageCode ||
        typeof row.text !== "string" || row.text.trim().length === 0) {
      throw new Error("Muestra inválida: " + String(row.sampleId));
    }
    counts.set(row.languageCode, (counts.get(row.languageCode) ?? 0) + 1);
    const snapshot = {
      requestId: "sprint-48h-" + row.sampleId,
      projectId: "motor-literario-48h-delivery",
      documentId: row.sampleId,
      revision: 1,
      language: row.languageCode,
      sourceFormat: "txt",
      text: row.text
    };
    const metrics = analyzeStyleMetrics(snapshot);
    const quality = analyzeTextQuality(snapshot);
    const surface = analyzeMultilingualSurface(snapshot);
    const connectiveCandidates = scanMultilingualConnectiveCandidates(snapshot).candidates;
    const interpretation = INTERPRETATION_SUPPORTED_LANGUAGES.includes(row.languageCode)
      ? (() => { const report = interpretMultilingualText(snapshot); return {
          status: "candidate-analysis-available", engineVersion: report.version, coverage: report.coverage,
          counts: report.counts, findings: report.findings, modalFindings: report.modalFindings,
          predicateCandidates: report.predicateCandidates, propositionCandidates: report.propositionCandidates,
          limitations: report.limitations
        }; })()
      : {
          status: "abstained-unsupported-language", supportedLanguages: INTERPRETATION_SUPPORTED_LANGUAGES,
          reason: "El intérprete proposicional actual no cubre este idioma; no se inventa una interpretación."
        };
    results.push({
      sampleId: row.sampleId,
      language: row.languageCode,
      sampleKind: row.sampleKind,
      characterUnits: metrics.data.characterUnits,
      wordCount: metrics.data.wordCount,
      paragraphCount: metrics.data.paragraphCount,
      sentenceCount: metrics.data.sentenceCount,
      findings: quality.data.findings.length,
      ruleCounts: quality.data.ruleCounts,
      surface: surface.data,
      connectiveCandidateCount: connectiveCandidates.length,
      connectiveCandidates: connectiveCandidates.map(candidate => ({
        candidateId: candidate.candidateId,
        kind: candidate.kind,
        lexeme: candidate.lexeme,
        evidence: candidate.evidence,
        leftContext: candidate.leftContext,
        rightContext: candidate.rightContext,
        status: candidate.status
      })),
      interpretation,
      metricsLimitations: metrics.data.limitations
    });
  }
  for (const language of LANGUAGES) {
    if (counts.get(language) !== 3) throw new Error(language + " debe tener 3 muestras; recibidas " + counts.get(language));
  }
  const connectiveCandidateCountsByKind = results
    .flatMap(row => row.connectiveCandidates)
    .reduce((counts, candidate) => {
      counts[candidate.kind] = (counts[candidate.kind] ?? 0) + 1;
      return counts;
    }, {});
  const report = {
    schemaVersion: "assistant-generated-synthetic-sample-analysis-0.2.0",
    projectId: "motor-literario-48h-delivery",
    source: {
      path: "1/data/own-language-packs/drafts/own-original-language-samples-30-v0.1.0.jsonl",
      sha256: createHash("sha256").update(sourceBytes).digest("hex"),
      byteLength: sourceBytes.byteLength
    },
    classification: {
      authorship: "assistant-authored-original-draft",
      empiricalCorpus: false,
      humanReviewed: false,
      gold: false,
      thirdPartyTextCopied: false
    },
    summary: {
      languageCount: LANGUAGES.length,
      sampleCount: results.length,
      samplesPerLanguage: 3,
      totalQualityFindings: results.reduce((sum, row) => sum + row.findings, 0),
      totalInterpretationFindings: results.reduce((sum, row) => sum + (row.interpretation.findings?.length ?? 0), 0),
      totalModalConstructions: results.reduce((sum, row) => sum + (row.interpretation.modalFindings?.length ?? 0), 0),
      totalPredicateCandidates: results.reduce((sum, row) => sum + (row.interpretation.predicateCandidates?.length ?? 0), 0),
      totalDoSupportAuxiliaryCandidates: results.reduce((sum, row) => sum + (row.interpretation.counts?.doSupportAuxiliaryCandidates ?? 0), 0),
      surfaceAnalyzedSamples: results.filter(row => row.surface.letterCount > 0).length,
      totalConnectiveCandidateCount: results.reduce((sum, row) => sum + row.connectiveCandidateCount, 0),
      connectiveCandidateCountsByKind,
      candidateAnalysisSamples: results.filter(row => row.interpretation.status === "candidate-analysis-available").length,
      samplesWithPropositionCandidates: results.filter(row => (row.interpretation.counts?.propositionCandidates ?? 0) > 0).length,
      propositionCandidateCount: results.reduce((sum, row) => sum + (row.interpretation.counts?.propositionCandidates ?? 0), 0),
      independentClauseCandidateCount: results.reduce((sum, row) => sum + (row.interpretation.propositionCandidates ?? []).filter(item => item.clauseRelation === "independent").length, 0),
      coordinatedClauseCandidateCount: results.reduce((sum, row) => sum + (row.interpretation.propositionCandidates ?? []).filter(item => item.clauseRelation === "coordinated").length, 0),
      subordinateClauseCandidateCount: results.reduce((sum, row) => sum + (row.interpretation.propositionCandidates ?? []).filter(item => item.clauseRelation === "subordinate").length, 0),
      preposedSubordinateClauseCandidateCount: results.reduce((sum, row) => sum + (row.interpretation.propositionCandidates ?? []).filter(item => item.clauseRelation === "subordinate" && item.connectiveEvidence && item.connectiveEvidence.start === item.sentenceEvidence.start).length, 0),
      preposedMultiwordSubordinateConnectiveCandidateCount: results.reduce((sum, row) => sum + (row.interpretation.propositionCandidates ?? []).filter(item => item.clauseRelation === "subordinate" && item.connectiveEvidence && item.connectiveEvidence.start === item.sentenceEvidence.start && item.connectiveEvidence.excerpt.includes(" ")).length, 0),
      multiwordSubordinateConnectiveCandidateCount: results.reduce((sum, row) => sum + (row.interpretation.propositionCandidates ?? []).filter(item => item.clauseRelation === "subordinate" && item.connectiveEvidence?.excerpt.includes(" ")).length, 0),
      interpretationSupportedLanguages: INTERPRETATION_SUPPORTED_LANGUAGES,
      interpretationAbstainedLanguages: LANGUAGES.filter(language => !INTERPRETATION_SUPPORTED_LANGUAGES.includes(language)),
      languages: LANGUAGES.map(language => ({ language, sampleCount: counts.get(language), connectiveCandidateCount: results.filter(row => row.language === language).reduce((sum, row) => sum + row.connectiveCandidateCount, 0) }))
    },
    samples: results
  };
  await writeFile(args.output, JSON.stringify(report, null, 2) + "\n", { encoding: "utf8", mode: 0o600 });
  process.stdout.write(JSON.stringify({
    output: args.output,
    status: "analyzed-synthetic-drafts",
    languageCount: report.summary.languageCount,
    sampleCount: report.summary.sampleCount,
    samplesPerLanguage: report.summary.samplesPerLanguage,
    totalQualityFindings: report.summary.totalQualityFindings,
    totalInterpretationFindings: report.summary.totalInterpretationFindings,
    totalModalConstructions: report.summary.totalModalConstructions,
    totalPredicateCandidates: report.summary.totalPredicateCandidates,
    totalDoSupportAuxiliaryCandidates: report.summary.totalDoSupportAuxiliaryCandidates,
    surfaceAnalyzedSamples: report.summary.surfaceAnalyzedSamples,
    totalConnectiveCandidateCount: report.summary.totalConnectiveCandidateCount,
    candidateAnalysisSamples: report.summary.candidateAnalysisSamples,
    samplesWithPropositionCandidates: report.summary.samplesWithPropositionCandidates,
    propositionCandidateCount: report.summary.propositionCandidateCount,
    independentClauseCandidateCount: report.summary.independentClauseCandidateCount,
    coordinatedClauseCandidateCount: report.summary.coordinatedClauseCandidateCount,
    subordinateClauseCandidateCount: report.summary.subordinateClauseCandidateCount,
    preposedSubordinateClauseCandidateCount: report.summary.preposedSubordinateClauseCandidateCount,
    preposedMultiwordSubordinateConnectiveCandidateCount: report.summary.preposedMultiwordSubordinateConnectiveCandidateCount,
    multiwordSubordinateConnectiveCandidateCount: report.summary.multiwordSubordinateConnectiveCandidateCount,
    interpretationSupportedLanguages: report.summary.interpretationSupportedLanguages,
    interpretationAbstainedLanguageCount: report.summary.interpretationAbstainedLanguages.length,
    sourceSha256: report.source.sha256,
    empiricalCorpus: false,
    humanReviewed: false
  }, null, 2) + "\n");
}

main().catch(error => {
  process.stderr.write((error instanceof Error ? error.message : String(error)) + "\n");
  process.exitCode = 1;
});
