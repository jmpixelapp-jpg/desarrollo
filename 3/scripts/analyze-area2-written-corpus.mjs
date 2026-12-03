#!/usr/bin/env node
/**
 * Runs the Area 3 interpretation pipeline over the complete Area 2 project-authored corpus.
 * This is a cross-area integration audit, not a human gold evaluation.
 */
import { createHash } from "node:crypto";
import { readFile, writeFile } from "node:fs/promises";
import { dirname, resolve } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { interpretMultilingualText } from "../dist/index.js";

const SCRIPT_DIR = dirname(fileURLToPath(import.meta.url));
const REPOSITORY_ROOT = resolve(SCRIPT_DIR, "../..");
const AREA2_DIRECTORY = resolve(REPOSITORY_ROOT, "2");
const CORPUS_DIRECTORY = resolve(AREA2_DIRECTORY, "data/original-written-corpus-30");
const MANIFEST_PATH = resolve(CORPUS_DIRECTORY, "registry.json");
const VARIANT_REGISTRY_PATH = resolve(REPOSITORY_ROOT, "2/data/source-corpus-intake/target-registry.json");
const SUPPORTED = new Set(["en", "es", "pt", "fr", "de", "it", "nl", "sv"]);
const LANGUAGE_CODES = Object.freeze([
  "en","zh","es","fr","de","ru","ja","pt","it","ar","ko","nl","hi","bn","ur",
  "tr","pl","sv","fa","id","vi","el","he","uk","ro","cs","th","da","no","ta"
]);

function sha256(value) {
  return createHash("sha256").update(value).digest("hex");
}

function parseArgs(argv) {
  if (argv.length !== 1 || !argv[0].startsWith("--output=") || argv[0].length <= 9) {
    throw new Error("Uso: node scripts/analyze-area2-written-corpus.mjs --output=RUTA");
  }
  return resolve(argv[0].slice(9));
}

export function analyzeArea2WrittenCorpus(records, manifest, variantRegistry) {
  if (!Array.isArray(records) || !manifest || manifest.datasetId !== "AREA2-DATA30-ORIGINAL-WRITTEN-CORPUS" ||
      manifest.languageCount !== 30 || !Number.isSafeInteger(manifest.documentCount) ||
      manifest.documentCount < 1 || records.length !== manifest.documentCount ||
      !Number.isSafeInteger(manifest.variantCount) || manifest.variantCount < 30 ||
      !Number.isSafeInteger(manifest.documentsPerTag) || manifest.documentsPerTag < 1 ||
      manifest.variantCoverage?.targetVariantCount !== manifest.variantCount ||
      manifest.variantCount * manifest.documentsPerTag !== manifest.documentCount ||
      !Array.isArray(manifest.languages) || manifest.languages.length !== 30 ||
      !variantRegistry || variantRegistry.requiredLanguageCount !== 30 ||
      variantRegistry.requiredVariantCount !== manifest.variantCount ||
      variantRegistry.thirdPartyContentUsed !== false || !Array.isArray(variantRegistry.languages) ||
      variantRegistry.languages.length !== 30 ||
      !Array.isArray(manifest.corpusFiles) || manifest.corpusFiles.length < 1 ||
      manifest.provenance?.authorshipClass !== "assistant-generated-original-project-writing" ||
      manifest.provenance?.humanAuthored !== false || manifest.provenance?.thirdPartyContentUsed !== false ||
      manifest.provenance?.goldStatus !== "not-gold") {
    throw new TypeError("El manifiesto o el volumen del corpus original de Área 2 no coincide con el contrato esperado.");
  }
  const languages = new Set(manifest.languages);
  if (languages.size !== 30 || LANGUAGE_CODES.some(code => !languages.has(code)) ||
      [...languages].some(code => !LANGUAGE_CODES.includes(code))) {
    throw new TypeError("El catálogo del corpus debe contener exactamente los 30 códigos base esperados.");
  }

  const variantToBase = new Map();
  const registeredBases = new Set();
  for (const item of variantRegistry.languages) {
    if (!item || !languages.has(item.baseLanguage) || registeredBases.has(item.baseLanguage) ||
        !Array.isArray(item.targetVariantTags) || item.targetVariantTags.length === 0) {
      throw new TypeError("El registro de variantes contiene una base o una lista de tags inválida.");
    }
    registeredBases.add(item.baseLanguage);
    for (const tag of item.targetVariantTags) {
      if (typeof tag !== "string" || !tag.trim() || variantToBase.has(tag)) {
        throw new TypeError("El registro de variantes contiene tags vacíos o duplicados.");
      }
      variantToBase.set(tag, item.baseLanguage);
    }
  }
  if (registeredBases.size !== 30 || variantToBase.size !== manifest.variantCount) {
    throw new TypeError("El registro debe definir los 30 idiomas y todos los tags regionales del corpus.");
  }

  const documentIds = new Set();
  const sourceIds = new Set();
  const byVariant = new Map();
  const byGenre = new Map();
  const byFamily = new Map();
  const byPartition = new Map();
  const byLanguage = new Map(LANGUAGE_CODES.map(language => [language, {
    documents: 0, candidateAnalysisDocuments: 0, abstainedDocuments: 0,
    predicateCandidates: 0, propositionCandidates: 0, negativeFindings: 0,
    modalConstructions: 0, ambiguousPropositions: 0
  }]));
  const documents = [];

  for (const record of records) {
    if (!record || typeof record !== "object" || Array.isArray(record) ||
        record.schemaVersion !== "1.0.0" || record.datasetId !== manifest.datasetId ||
        typeof record.documentId !== "string" || !record.documentId.trim() ||
        typeof record.sourceId !== "string" || !record.sourceId.trim() ||
        documentIds.has(record.documentId) || sourceIds.has(record.sourceId) ||
        !languages.has(record.baseLanguage) ||
        typeof record.variantTag !== "string" ||
        variantToBase.get(record.variantTag) !== record.baseLanguage ||
        typeof record.text !== "string" || !record.text.trim() ||
        typeof record.family !== "string" || !record.family.trim() ||
        typeof record.genre !== "string" || !record.genre.trim() ||
        typeof record.partition !== "string" || !record.partition.trim() ||
        !Number.isSafeInteger(record.revision) || record.revision < 0 ||
        record.authorshipClass !== "assistant-generated-original-project-writing" ||
        record.humanAuthored !== false || record.thirdPartyContentUsed !== false ||
        record.goldStatus !== "not-gold") {
      throw new TypeError("Registro de corpus inválido, duplicado o con procedencia incompatible.");
    }
    documentIds.add(record.documentId);
    sourceIds.add(record.sourceId);
    const language = record.baseLanguage;
    const variantSummary = byVariant.get(record.variantTag) ?? { documents: 0, language };
    variantSummary.documents += 1;
    byVariant.set(record.variantTag, variantSummary);
    const summary = byLanguage.get(language);
    summary.documents += 1;
    const textHash = sha256(record.text);
    let interpretation;
    if (SUPPORTED.has(language)) {
      const report = interpretMultilingualText({
        projectId: manifest.datasetId,
        documentId: record.documentId,
        revision: record.revision,
        language,
        sourceFormat: "txt",
        text: record.text
      });
      interpretation = {
        status: "candidate-analysis-available",
        engineVersion: report.version,
        coverage: report.coverage,
        counts: report.counts,
        findings: report.findings,
        modalFindings: report.modalFindings,
        predicateCandidates: report.predicateCandidates,
        propositionCandidates: report.propositionCandidates,
        limitations: report.limitations
      };
      summary.candidateAnalysisDocuments += 1;
      summary.predicateCandidates += report.counts.predicateCandidates;
      summary.propositionCandidates += report.counts.propositionCandidates;
      summary.negativeFindings += report.counts.negative;
      summary.modalConstructions += report.counts.modalConstructions;
      summary.ambiguousPropositions += report.counts.ambiguousPropositions;
    } else {
      interpretation = {
        status: "abstained-unsupported-language",
        reason: "No existe todavía un intérprete proposicional implementado para este idioma."
      };
      summary.abstainedDocuments += 1;
    }
    const statusKey = SUPPORTED.has(language) ? "candidateAnalysisDocuments" : "abstainedDocuments";
    for (const [dimension, value] of [
      [byGenre, record.genre],
      [byFamily, record.family],
      [byPartition, record.partition]
    ]) {
      const row = dimension.get(value) ?? {
        documents: 0, candidateAnalysisDocuments: 0, abstainedDocuments: 0
      };
      row.documents += 1;
      row[statusKey] += 1;
      dimension.set(value, row);
    }
    documents.push({
      documentId: record.documentId,
      sourceId: record.sourceId,
      sourceTextSha256: textHash,
      language,
      variantTag: record.variantTag,
      family: record.family,
      genre: record.genre,
      partition: record.partition,
      revision: record.revision,
      interpretation
    });
  }

  const variantRows = [...byVariant.entries()].map(([variantTag, value]) => ({
    variantTag, language: value.language, documents: value.documents
  })).sort((a, b) => a.variantTag.localeCompare(b.variantTag));
  if (variantRows.length !== manifest.variantCount ||
      variantRows.some(row => row.documents !== manifest.documentsPerTag)) {
    throw new Error("La cobertura de tags base/regionales no coincide con el volumen declarado por el manifiesto.");
  }
  const languageRows = LANGUAGE_CODES.map(language => ({
    language,
    ...byLanguage.get(language)
  }));
  if (languageRows.some(row => row.documents === 0 ||
      row.documents !== row.candidateAnalysisDocuments + row.abstainedDocuments)) {
    throw new Error("La cobertura por idioma no reconstruye todos los documentos del corpus.");
  }
  const totals = languageRows.reduce((total, row) => {
    for (const key of ["documents","candidateAnalysisDocuments","abstainedDocuments","predicateCandidates",
      "propositionCandidates","negativeFindings","modalConstructions","ambiguousPropositions"]) total[key] += row[key];
    return total;
  }, {
    documents: 0, candidateAnalysisDocuments: 0, abstainedDocuments: 0, predicateCandidates: 0,
    propositionCandidates: 0, negativeFindings: 0, modalConstructions: 0, ambiguousPropositions: 0
  });
  return {
    schemaVersion: "area2-written-corpus-interpretation/1.0.0",
    projectId: manifest.datasetId,
    source: {
      manifestPath: "2/data/original-written-corpus-30/registry.json",
      corpusFiles: [...manifest.corpusFiles],
      corpusDocumentCount: manifest.documentCount,
      authorshipClass: manifest.provenance.authorshipClass,
      humanAuthored: false,
      thirdPartyContentUsed: false,
      goldStatus: "not-gold"
    },
    classification: {
      interpretationStatus: "experimental-candidate-analysis",
      empiricalHumanCorpus: false,
      humanReviewed: false,
      gold: false,
      semanticComprehensionValidated: false
    },
    summary: {
      ...totals,
      languageCount: 30,
      supportedLanguages: [...SUPPORTED],
      abstainedLanguages: LANGUAGE_CODES.filter(language => !SUPPORTED.has(language)),
      byLanguage: languageRows,
      byGenre: [...byGenre.entries()].map(([genre, value]) => ({ genre, ...value }))
        .sort((a, b) => a.genre.localeCompare(b.genre)),
      byFamily: [...byFamily.entries()].map(([family, value]) => ({ family, ...value }))
        .sort((a, b) => a.family.localeCompare(b.family)),
      byPartition: [...byPartition.entries()].map(([partition, value]) => ({ partition, ...value }))
        .sort((a, b) => a.partition.localeCompare(b.partition)),
      variantCount: variantRows.length,
      documentsPerVariantTag: manifest.documentsPerTag,
      byVariant: variantRows
    },
    documents
  };
}

async function main() {
  const outputPath = parseArgs(process.argv.slice(2));
  const manifest = JSON.parse(await readFile(MANIFEST_PATH, "utf8"));
  const variantRegistry = JSON.parse(await readFile(VARIANT_REGISTRY_PATH, "utf8"));
  const records = [];
  const shardHashes = [];
  for (const relativePath of manifest.corpusFiles ?? []) {
    if (typeof relativePath !== "string" || relativePath.length === 0 ||
        relativePath.startsWith("/") || relativePath.split(/[\\\\/]/u).includes("..") ||
        !relativePath.startsWith("data/original-written-corpus-30/") ||
        !relativePath.endsWith(".jsonl")) {
      throw new Error("Ruta de shard no válida en el manifiesto.");
    }
    const absolutePath = resolve(AREA2_DIRECTORY, relativePath);
    if (dirname(absolutePath) !== CORPUS_DIRECTORY) {
      throw new Error("Cada shard debe permanecer directamente dentro del directorio privado del corpus.");
    }
    const bytes = await readFile(absolutePath);
    shardHashes.push({ path: relativePath, sha256: sha256(bytes) });
    const content = new TextDecoder("utf-8", { fatal: true }).decode(bytes);
    for (const [index, line] of content.split(/\r?\n/u).entries()) {
      if (!line.trim()) continue;
      try { records.push(JSON.parse(line)); }
      catch { throw new Error("JSONL inválido en " + relativePath + " línea " + (index + 1)); }
    }
  }
  const report = analyzeArea2WrittenCorpus(records, manifest, variantRegistry);
  report.source.shardHashes = shardHashes;
  await writeFile(outputPath, JSON.stringify(report, null, 2) + "\n", { encoding: "utf8", mode: 0o600 });
  process.stdout.write(JSON.stringify({
    output: outputPath,
    status: "area2-written-corpus-analyzed",
    ...report.summary,
    humanReviewed: false,
    gold: false
  }, null, 2) + "\n");
}

if (process.argv[1] && pathToFileURL(resolve(process.argv[1])).href === import.meta.url) {
  main().catch(error => {
    process.stderr.write((error instanceof Error ? error.message : String(error)) + "\n");
    process.exitCode = 1;
  });
}
