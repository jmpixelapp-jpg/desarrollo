#!/usr/bin/env node
/**
 * DATA-119 — auditor diagnóstico de calidad de escritos propios.
 * Mide estructura, diversidad léxica aproximada y candidatos a casi-duplicado.
 * No reescribe textos, no adjudica naturalidad y no modifica las puertas DATA-30.
 */
import { createHash } from "node:crypto";
import { lstat, mkdir, readFile, readdir, realpath, writeFile } from "node:fs/promises";
import { dirname, isAbsolute, relative, resolve, sep } from "node:path";
import { fileURLToPath } from "node:url";
import { loadArea2SourceCorpusTargetCatalog } from "./source-corpus-target-catalog.mjs";

const HERE = dirname(fileURLToPath(import.meta.url));
export const DEFAULT_QUALITY_DATA_ROOT = resolve(HERE, "../data");
export const DEFAULT_QUALITY_REPORT_PATH = resolve(HERE, "../reports/original-written-content-quality-audit.json");
export const DEFAULT_NEAR_DUPLICATE_THRESHOLD = 0.85;
export const DEFAULT_STRONG_SIMILARITY_THRESHOLD = 0.95;
export const DEFAULT_MINIMUM_TOKENS_FOR_SIMILARITY = 20;
export const DEFAULT_SHINGLE_SIZE = 4;
export const DEFAULT_CROSS_BASE_EXACT_DUPLICATE_MINIMUM_CODE_POINTS = 40;
const MAX_JSONL_BYTES = 32 * 1024 * 1024;
const MAX_DOCUMENTS = 20_000;
const MAX_PAIR_COMPARISONS = 2_000_000;
const EXPECTED_PROVENANCE = Object.freeze({
  authorshipClass: "assistant-generated-original-project-writing",
  creatorReference: "assistant:openai-gpt-6",
  origin: "project-created",
  humanAuthored: false,
  thirdPartyContentUsed: false,
  translationSource: null,
  sharedSeedReference: null,
  goldStatus: "not-gold",
  productIntakeEligible: false
});
const SEGMENTERS = new Map();

function fail(message) {
  throw new Error("Auditor de calidad de escritos DATA-119: " + message);
}

function isPlainRecord(value) {
  if (typeof value !== "object" || value === null || Array.isArray(value)) return false;
  const prototype = Object.getPrototypeOf(value);
  return prototype === Object.prototype || prototype === null;
}

function within(root, candidate) {
  const path = relative(root, candidate);
  return path === "" || (path !== ".." && !path.startsWith(".." + sep) && !isAbsolute(path));
}

function wellFormedUnicode(value) {
  for (let index = 0; index < value.length; index += 1) {
    const code = value.charCodeAt(index);
    if (code >= 0xd800 && code <= 0xdbff) {
      if (index + 1 >= value.length) return false;
      const next = value.charCodeAt(index + 1);
      if (next < 0xdc00 || next > 0xdfff) return false;
      index += 1;
    } else if (code >= 0xdc00 && code <= 0xdfff) {
      return false;
    }
  }
  return true;
}

function getSegmenter(languageTag) {
  if (SEGMENTERS.has(languageTag)) return SEGMENTERS.get(languageTag);
  if (typeof Intl.Segmenter !== "function") {
    throw new Error("El runtime Node debe proporcionar Intl.Segmenter para auditar los 30 idiomas.");
  }
  let segmenter;
  try {
    segmenter = new Intl.Segmenter(languageTag, { granularity: "word" });
  } catch {
    const baseLanguage = languageTag.split("-")[0];
    segmenter = new Intl.Segmenter(baseLanguage, { granularity: "word" });
  }
  SEGMENTERS.set(languageTag, segmenter);
  return segmenter;
}

/**
 * Devuelve unidades marcadas por ICU como word-like. No pretende ser un
 * conteo morfológico universal ni sustituye revisión lingüística nativa.
 */
export function tokenizeQualityText(text, languageTag) {
  if (typeof text !== "string" || typeof languageTag !== "string" || !languageTag) {
    throw new TypeError("tokenizeQualityText requiere texto y un tag BCP 47.");
  }
  const output = [];
  for (const item of getSegmenter(languageTag).segment(text)) {
    if (!item.isWordLike) continue;
    const token = item.segment.normalize("NFKC").toLowerCase();
    if (token) output.push(token);
  }
  return output;
}

export function buildTokenShingles(tokens, shingleSize = DEFAULT_SHINGLE_SIZE) {
  if (!Array.isArray(tokens) || !Number.isSafeInteger(shingleSize) || shingleSize < 2 || shingleSize > 8) {
    throw new RangeError("Los shingles requieren una lista y un tamaño entre 2 y 8.");
  }
  const shingles = new Set();
  if (tokens.length < shingleSize) {
    for (const token of tokens) shingles.add(token);
    return shingles;
  }
  for (let index = 0; index <= tokens.length - shingleSize; index += 1) {
    shingles.add(tokens.slice(index, index + shingleSize).join("\u0000"));
  }
  return shingles;
}

export function jaccardSimilarity(left, right) {
  if (!(left instanceof Set) || !(right instanceof Set)) {
    throw new TypeError("Jaccard requiere dos conjuntos.");
  }
  if (left.size === 0 || right.size === 0) return 0;
  const smaller = left.size <= right.size ? left : right;
  const larger = smaller === left ? right : left;
  let intersection = 0;
  for (const item of smaller) if (larger.has(item)) intersection += 1;
  const union = left.size + right.size - intersection;
  return union === 0 ? 0 : intersection / union;
}

function countParagraphs(text) {
  return text.split(/\r?\n(?:[ \t]*\r?\n)+/u).map(item => item.trim()).filter(Boolean);
}

function countRepeatedParagraphs(paragraphs) {
  const seen = new Set();
  let repeated = 0;
  for (const paragraph of paragraphs) {
    const normalized = paragraph.normalize("NFKC").toLowerCase().replace(/\s+/gu, " ").trim();
    if (!normalized) continue;
    if (seen.has(normalized)) repeated += 1;
    else seen.add(normalized);
  }
  return repeated;
}

/**
 * Huella comparativa privada para detectar copias normalizadas de cualquier longitud.
 * No modifica el texto original ni expone la huella en el informe.
 */
function normalizedTextFingerprint(text) {
  const comparisonText = text.normalize("NFKC")
    .replace(/\r\n?/gu, "\n")
    .toLowerCase()
    .replace(/\s+/gu, " ")
    .trim();
  return createHash("sha256").update(comparisonText, "utf8").digest("hex");
}

function emptyBucket(key) {
  return {
    key,
    documents: 0,
    totalCodePoints: 0,
    totalWordLikeTokens: 0,
    totalParagraphs: 0,
    totalTerminalPunctuationMarkers: 0,
    minimumWordLikeTokens: null,
    maximumWordLikeTokens: 0,
    uniqueTokenRatioTotal: 0,
    shortDocuments: 0,
    singleParagraphDocuments: 0,
    lowLexicalDiversityDocuments: 0,
    repeatedParagraphDocuments: 0,
    documentsWithoutTerminalPunctuation: 0
  };
}

function addToBucket(bucket, metrics, minimumTokensForShortText) {
  bucket.documents += 1;
  bucket.totalCodePoints += metrics.codePoints;
  bucket.totalWordLikeTokens += metrics.wordLikeTokenCount;
  bucket.totalParagraphs += metrics.paragraphCount;
  bucket.totalTerminalPunctuationMarkers += metrics.terminalPunctuationMarkers;
  bucket.minimumWordLikeTokens = bucket.minimumWordLikeTokens === null
    ? metrics.wordLikeTokenCount
    : Math.min(bucket.minimumWordLikeTokens, metrics.wordLikeTokenCount);
  bucket.maximumWordLikeTokens = Math.max(bucket.maximumWordLikeTokens, metrics.wordLikeTokenCount);
  bucket.uniqueTokenRatioTotal += metrics.uniqueTokenRatio;
  if (metrics.wordLikeTokenCount < minimumTokensForShortText) bucket.shortDocuments += 1;
  if (metrics.paragraphCount <= 1) bucket.singleParagraphDocuments += 1;
  if (metrics.wordLikeTokenCount >= 30 && metrics.uniqueTokenRatio < 0.22) {
    bucket.lowLexicalDiversityDocuments += 1;
  }
  if (metrics.repeatedParagraphCount > 0) bucket.repeatedParagraphDocuments += 1;
  if (metrics.terminalPunctuationMarkers === 0) bucket.documentsWithoutTerminalPunctuation += 1;
}

function finalizeBucket(bucket) {
  const documents = bucket.documents;
  return {
    ...bucket,
    averageCodePoints: documents ? Number((bucket.totalCodePoints / documents).toFixed(2)) : 0,
    averageWordLikeTokens: documents ? Number((bucket.totalWordLikeTokens / documents).toFixed(2)) : 0,
    averageParagraphs: documents ? Number((bucket.totalParagraphs / documents).toFixed(2)) : 0,
    averageTerminalPunctuationMarkers: documents
      ? Number((bucket.totalTerminalPunctuationMarkers / documents).toFixed(2)) : 0,
    averageUniqueTokenRatio: documents ? Number((bucket.uniqueTokenRatioTotal / documents).toFixed(4)) : 0
  };
}

function emptyTaxonomyBucket(key) {
  return { key, documents: 0, families: new Map(), genres: new Map() };
}

function incrementTaxonomyCount(counts, label) {
  counts.set(label, (counts.get(label) ?? 0) + 1);
}

function addTaxonomyRecord(bucket, record) {
  bucket.documents += 1;
  incrementTaxonomyCount(bucket.families, record.family);
  incrementTaxonomyCount(bucket.genres, record.genre);
}

function finalizeTaxonomyBucket(bucket) {
  const summarize = (counts, field) => [...counts.entries()]
    .sort(([left], [right]) => left < right ? -1 : left > right ? 1 : 0)
    .map(([value, documents]) => ({ [field]: value, documents }));
  return {
    key: bucket.key,
    documents: bucket.documents,
    uniqueFamilyCount: bucket.families.size,
    uniqueGenreCount: bucket.genres.size,
    families: summarize(bucket.families, "family"),
    genres: summarize(bucket.genres, "genre")
  };
}

function emptySimilarityBucket(language) {
  return {
    language,
    pairComparisons: 0,
    eligiblePairComparisons: 0,
    normalizedExactDuplicatePairs: 0,
    crossVariantNormalizedExactDuplicatePairs: 0,
    nearDuplicatePairs: 0,
    strongSimilarityPairs: 0,
    crossVariantNearDuplicatePairs: 0,
    maximumPairwiseJaccard: 0
  };
}

function validateOptions(options) {
  const similarityThreshold = options.similarityThreshold ?? DEFAULT_NEAR_DUPLICATE_THRESHOLD;
  const strongSimilarityThreshold = options.strongSimilarityThreshold ?? DEFAULT_STRONG_SIMILARITY_THRESHOLD;
  const minimumTokensForSimilarity = options.minimumTokensForSimilarity ?? DEFAULT_MINIMUM_TOKENS_FOR_SIMILARITY;
  const minimumTokensForShortText = options.minimumTokensForShortText ?? 15;
  const shingleSize = options.shingleSize ?? DEFAULT_SHINGLE_SIZE;
  const minimumCodePointsForCrossBaseExactDuplicate = options.minimumCodePointsForCrossBaseExactDuplicate ?? DEFAULT_CROSS_BASE_EXACT_DUPLICATE_MINIMUM_CODE_POINTS;
  const maxPairComparisons = options.maxPairComparisons ?? MAX_PAIR_COMPARISONS;
  if (!Number.isFinite(similarityThreshold) || similarityThreshold < 0.5 || similarityThreshold > 1 ||
      !Number.isFinite(strongSimilarityThreshold) || strongSimilarityThreshold < similarityThreshold ||
      strongSimilarityThreshold > 1 ||
      !Number.isSafeInteger(minimumTokensForSimilarity) || minimumTokensForSimilarity < 8 ||
      minimumTokensForSimilarity > 500 ||
      !Number.isSafeInteger(minimumTokensForShortText) || minimumTokensForShortText < 1 ||
      minimumTokensForShortText > 500 ||
      !Number.isSafeInteger(shingleSize) || shingleSize < 2 || shingleSize > 8 ||
      !Number.isSafeInteger(minimumCodePointsForCrossBaseExactDuplicate) || minimumCodePointsForCrossBaseExactDuplicate < 1 || minimumCodePointsForCrossBaseExactDuplicate > 10000 ||
      !Number.isSafeInteger(maxPairComparisons) || maxPairComparisons < 1) {
    throw new RangeError("Los umbrales y límites de calidad/similitud están fuera de rango.");
  }
  return {
    similarityThreshold,
    strongSimilarityThreshold,
    minimumTokensForSimilarity,
    minimumTokensForShortText,
    shingleSize,
    minimumCodePointsForCrossBaseExactDuplicate,
    maxPairComparisons
  };
}

function validateQualityRecord(record, index, tagsByLowercase, languages) {
  const label = "registro " + (index + 1);
  if (!isPlainRecord(record) || record.schemaVersion !== "1.0.0" ||
      typeof record.datasetId !== "string" || !record.datasetId.trim() ||
      typeof record.documentId !== "string" || !record.documentId.trim() ||
      typeof record.sourceId !== "string" || !record.sourceId.trim() ||
      typeof record.baseLanguage !== "string" || !languages.has(record.baseLanguage) ||
      typeof record.variantTag !== "string" || !tagsByLowercase.has(record.variantTag.toLowerCase()) ||
      tagsByLowercase.get(record.variantTag.toLowerCase()).baseLanguage !== record.baseLanguage ||
      typeof record.family !== "string" || !record.family.trim() ||
      typeof record.genre !== "string" || !record.genre.trim() ||
      typeof record.text !== "string" || record.text.trim() !== record.text ||
      record.text.length === 0 || !wellFormedUnicode(record.text)) {
    fail(label + " contiene campos estructurales inválidos o un tag fuera del catálogo.");
  }
  for (const [key, expected] of Object.entries(EXPECTED_PROVENANCE)) {
    if (record[key] !== expected) {
      fail(label + " tiene procedencia incompatible en " + key + "; no se puede clasificar como borrador propio asistido por IA.");
    }
  }
  return record;
}

/**
 * Analiza un inventario ya cargado. El objeto devuelto es agregado y excluye
 * textos, IDs documentales, IDs de fuente y hashes individuales.
 */
export function analyzeOriginalWrittenCorpusQuality(records, options = {}) {
  if (!Array.isArray(records)) throw new TypeError("El auditor requiere una lista de documentos.");
  const catalog = options.catalog;
  if (!catalog || !Array.isArray(catalog.targets) || !(catalog.packages instanceof Map)) {
    throw new TypeError("Se requiere el catálogo 30/97 de Área 2.");
  }
  const settings = validateOptions(options);
  const expectedLanguages = [...catalog.packages.keys()].sort();
  const expectedTags = catalog.targets.map(item => item.languageTag).sort();
  if (options.requireCompleteCatalog !== false &&
      (expectedLanguages.length !== 30 || expectedTags.length !== 97)) {
    fail("el catálogo debe contener 30 idiomas base y 97 tags.");
  }
  if (records.length > MAX_DOCUMENTS) fail("el inventario supera el límite de " + MAX_DOCUMENTS + " documentos.");

  const languages = new Set(expectedLanguages);
  const tagsByLowercase = new Map(catalog.targets.map(item =>
    [item.languageTag.toLowerCase(), item]
  ));
  const languageBuckets = new Map(expectedLanguages.map(language => [language, emptyBucket(language)]));
  const tagBuckets = new Map(expectedTags.map(tag => [tag, emptyBucket(tag)]));
  const normalizedExactDuplicatePairsByTag = new Map(expectedTags.map(tag => [tag, 0]));
  const normalizedFingerprintGroups = new Map();
  const documentsByLanguage = new Map(expectedLanguages.map(language => [language, []]));
  const seenDocumentIds = new Set();
  const datasets = new Set();
  const taxonomyByLanguage = new Map(expectedLanguages.map(language =>
    [language, emptyTaxonomyBucket(language)]
  ));
  const taxonomyByTag = new Map(expectedTags.map(tag =>
    [tag, emptyTaxonomyBucket(tag)]
  ));

  for (const [index, untrusted] of records.entries()) {
    const record = validateQualityRecord(untrusted, index, tagsByLowercase, languages);
    if (seenDocumentIds.has(record.documentId)) fail("documentId duplicado en el inventario.");
    seenDocumentIds.add(record.documentId);
    datasets.add(record.datasetId);
    addTaxonomyRecord(taxonomyByLanguage.get(record.baseLanguage), record);
    addTaxonomyRecord(taxonomyByTag.get(record.variantTag), record);
    const tokens = tokenizeQualityText(record.text, record.variantTag);
    const paragraphs = countParagraphs(record.text);
    const terminalPunctuationMarkers = (record.text.match(/[.!?。！？؟۔॥…]+/gu) ?? []).length;
    const repeatedParagraphCount = countRepeatedParagraphs(paragraphs);
    const uniqueTokenRatio = tokens.length
      ? new Set(tokens).size / tokens.length
      : 0;
    const metrics = {
      codePoints: Array.from(record.text).length,
      wordLikeTokenCount: tokens.length,
      paragraphCount: paragraphs.length,
      terminalPunctuationMarkers,
      repeatedParagraphCount,
      uniqueTokenRatio
    };
    addToBucket(languageBuckets.get(record.baseLanguage), metrics, settings.minimumTokensForShortText);
    addToBucket(tagBuckets.get(record.variantTag), metrics, settings.minimumTokensForShortText);
    const comparisonFingerprint = normalizedTextFingerprint(record.text);
    documentsByLanguage.get(record.baseLanguage).push({
      baseLanguage: record.baseLanguage,
      variantTag: record.variantTag,
      wordLikeTokenCount: tokens.length,
      normalizedTextFingerprint: comparisonFingerprint,
      shingles: buildTokenShingles(tokens, settings.shingleSize)
    });
    const fingerprintGroup = normalizedFingerprintGroups.get(comparisonFingerprint) ?? [];
    fingerprintGroup.push({
      baseLanguage: record.baseLanguage,
      variantTag: record.variantTag,
      codePoints: metrics.codePoints
    });
    normalizedFingerprintGroups.set(comparisonFingerprint, fingerprintGroup);
  }

  let totalPairComparisons = 0;
  let totalEligiblePairComparisons = 0;
  let totalNormalizedExactDuplicatePairs = 0;
  let totalCrossVariantNormalizedExactDuplicatePairs = 0;
  let totalNearDuplicatePairs = 0;
  let totalStrongSimilarityPairs = 0;
  let totalCrossVariantNearDuplicatePairs = 0;
  const similarityByLanguage = [];

  for (const language of expectedLanguages) {
    const documents = documentsByLanguage.get(language);
    const bucket = emptySimilarityBucket(language);
    const possiblePairs = documents.length * (documents.length - 1) / 2;
    totalPairComparisons += possiblePairs;
    if (totalPairComparisons > settings.maxPairComparisons) {
      fail("se superó el presupuesto de comparaciones por idioma; divide la auditoría por idiomas.");
    }
    for (let leftIndex = 0; leftIndex < documents.length; leftIndex += 1) {
      const left = documents[leftIndex];
      for (let rightIndex = leftIndex + 1; rightIndex < documents.length; rightIndex += 1) {
        const right = documents[rightIndex];
        bucket.pairComparisons += 1;

        // La igualdad normalizada se comprueba antes del umbral léxico:
        // los documentos breves también pueden ser duplicados exactos.
        if (left.normalizedTextFingerprint === right.normalizedTextFingerprint) {
          bucket.normalizedExactDuplicatePairs += 1;
          if (left.variantTag !== right.variantTag) {
            bucket.crossVariantNormalizedExactDuplicatePairs += 1;
            normalizedExactDuplicatePairsByTag.set(
              left.variantTag,
              normalizedExactDuplicatePairsByTag.get(left.variantTag) + 1
            );
            normalizedExactDuplicatePairsByTag.set(
              right.variantTag,
              normalizedExactDuplicatePairsByTag.get(right.variantTag) + 1
            );
          } else {
            normalizedExactDuplicatePairsByTag.set(
              left.variantTag,
              normalizedExactDuplicatePairsByTag.get(left.variantTag) + 1
            );
          }
        }

        if (left.wordLikeTokenCount < settings.minimumTokensForSimilarity ||
            right.wordLikeTokenCount < settings.minimumTokensForSimilarity) continue;
        bucket.eligiblePairComparisons += 1;
        const similarity = jaccardSimilarity(left.shingles, right.shingles);
        bucket.maximumPairwiseJaccard = Math.max(bucket.maximumPairwiseJaccard, similarity);
        if (similarity >= settings.similarityThreshold) {
          bucket.nearDuplicatePairs += 1;
          if (left.variantTag !== right.variantTag) bucket.crossVariantNearDuplicatePairs += 1;
        }
        if (similarity >= settings.strongSimilarityThreshold) bucket.strongSimilarityPairs += 1;
      }
    }
    totalEligiblePairComparisons += bucket.eligiblePairComparisons;
    totalNormalizedExactDuplicatePairs += bucket.normalizedExactDuplicatePairs;
    totalCrossVariantNormalizedExactDuplicatePairs += bucket.crossVariantNormalizedExactDuplicatePairs;
    totalNearDuplicatePairs += bucket.nearDuplicatePairs;
    totalStrongSimilarityPairs += bucket.strongSimilarityPairs;
    totalCrossVariantNearDuplicatePairs += bucket.crossVariantNearDuplicatePairs;
    similarityByLanguage.push({
      ...bucket,
      maximumPairwiseJaccard: Number(bucket.maximumPairwiseJaccard.toFixed(6))
    });
  }

  // Detecta coincidencias normalizadas entre idiomas base sin recorrer todos
  // los pares del inventario. Se excluyen textos triviales por longitud mínima.
  const crossBaseExactDuplicatePairsByTag = new Map(expectedTags.map(tag => [tag, 0]));
  const crossBaseExactDuplicatePairsByLanguage = new Map();
  let totalCrossBaseExactDuplicatePairs = 0;
  let crossBaseExactDuplicateGroups = 0;
  for (const group of normalizedFingerprintGroups.values()) {
    const eligibleGroup = group.filter(item =>
      item.codePoints >= settings.minimumCodePointsForCrossBaseExactDuplicate
    );
    const byLanguage = new Map();
    for (const item of eligibleGroup) {
      const byTag = byLanguage.get(item.baseLanguage) ?? new Map();
      byTag.set(item.variantTag, (byTag.get(item.variantTag) ?? 0) + 1);
      byLanguage.set(item.baseLanguage, byTag);
    }
    const baseLanguages = [...byLanguage.keys()].sort();
    if (baseLanguages.length < 2) continue;
    crossBaseExactDuplicateGroups += 1;
    for (let leftIndex = 0; leftIndex < baseLanguages.length; leftIndex += 1) {
      const leftLanguage = baseLanguages[leftIndex];
      const leftTags = byLanguage.get(leftLanguage);
      const leftCount = [...leftTags.values()].reduce((sum, count) => sum + count, 0);
      for (let rightIndex = leftIndex + 1; rightIndex < baseLanguages.length; rightIndex += 1) {
        const rightLanguage = baseLanguages[rightIndex];
        const rightTags = byLanguage.get(rightLanguage);
        const rightCount = [...rightTags.values()].reduce((sum, count) => sum + count, 0);
        const pairCount = leftCount * rightCount;
        totalCrossBaseExactDuplicatePairs += pairCount;
        const languagePairKey = leftLanguage + "\u0000" + rightLanguage;
        crossBaseExactDuplicatePairsByLanguage.set(
          languagePairKey,
          (crossBaseExactDuplicatePairsByLanguage.get(languagePairKey) ?? 0) + pairCount
        );
        for (const [tag, count] of leftTags) {
          crossBaseExactDuplicatePairsByTag.set(
            tag,
            crossBaseExactDuplicatePairsByTag.get(tag) + count * rightCount
          );
        }
        for (const [tag, count] of rightTags) {
          crossBaseExactDuplicatePairsByTag.set(
            tag,
            crossBaseExactDuplicatePairsByTag.get(tag) + count * leftCount
          );
        }
      }
    }
  }
  const crossBaseLanguagePairSummary = [...crossBaseExactDuplicatePairsByLanguage.entries()]
    .sort(([left], [right]) => left < right ? -1 : left > right ? 1 : 0)
    .map(([key, pairs]) => {
      const [baseLanguageA, baseLanguageB] = key.split("\u0000");
      return { baseLanguageA, baseLanguageB, pairs };
    });

  const finalizedLanguages = expectedLanguages.map(language =>
    finalizeBucket(languageBuckets.get(language))
  );
  const finalizedTags = expectedTags.map(tag => finalizeBucket(tagBuckets.get(tag)));
  const representedLanguages = finalizedLanguages.filter(item => item.documents > 0).map(item => item.key);
  const representedTags = finalizedTags.filter(item => item.documents > 0).map(item => item.key);
  const overallBucket = emptyBucket("all");
  for (const item of finalizedLanguages) {
    overallBucket.documents += item.documents;
    overallBucket.totalCodePoints += item.totalCodePoints;
    overallBucket.totalWordLikeTokens += item.totalWordLikeTokens;
    overallBucket.totalParagraphs += item.totalParagraphs;
    overallBucket.totalTerminalPunctuationMarkers += item.totalTerminalPunctuationMarkers;
    overallBucket.shortDocuments += item.shortDocuments;
    overallBucket.singleParagraphDocuments += item.singleParagraphDocuments;
    overallBucket.lowLexicalDiversityDocuments += item.lowLexicalDiversityDocuments;
    overallBucket.repeatedParagraphDocuments += item.repeatedParagraphDocuments;
    overallBucket.documentsWithoutTerminalPunctuation += item.documentsWithoutTerminalPunctuation;
    overallBucket.uniqueTokenRatioTotal += item.averageUniqueTokenRatio * item.documents;
    if (item.documents > 0) {
      overallBucket.minimumWordLikeTokens = overallBucket.minimumWordLikeTokens === null
        ? item.minimumWordLikeTokens : Math.min(overallBucket.minimumWordLikeTokens, item.minimumWordLikeTokens);
      overallBucket.maximumWordLikeTokens = Math.max(overallBucket.maximumWordLikeTokens, item.maximumWordLikeTokens);
    }
  }

  return {
    schemaVersion: "1.0.0",
    reportId: "AREA2-DATA119-ORIGINAL-WRITTEN-CONTENT-QUALITY",
    generatedAt: new Date().toISOString(),
    status: "diagnostic-complete",
    auditMode: "same-base-and-cross-base-language-content-shape-normalized-exact-duplicate-and-near-duplicate-screen",
    inventory: {
      documentCount: records.length,
      datasetCount: datasets.size,
      expectedBaseLanguageCount: expectedLanguages.length,
      representedBaseLanguageCount: representedLanguages.length,
      missingBaseLanguages: expectedLanguages.filter(language => !representedLanguages.includes(language)),
      expectedTagCount: expectedTags.length,
      representedTagCount: representedTags.length,
      missingTags: expectedTags.filter(tag => !representedTags.includes(tag))
    },
    contentShape: finalizeBucket(overallBucket),
    contentTaxonomy: {
      basis: "exact-producer-declared-family-and-genre-labels",
      byBaseLanguage: expectedLanguages.map(language =>
        finalizeTaxonomyBucket(taxonomyByLanguage.get(language))
      ),
      byTag: expectedTags.map(tag =>
        finalizeTaxonomyBucket(taxonomyByTag.get(tag))
      )
    },
    qualityFindings: {
      shortDocuments: overallBucket.shortDocuments,
      singleParagraphDocuments: overallBucket.singleParagraphDocuments,
      lowLexicalDiversityDocuments: overallBucket.lowLexicalDiversityDocuments,
      repeatedParagraphDocuments: overallBucket.repeatedParagraphDocuments,
      documentsWithoutTerminalPunctuation: overallBucket.documentsWithoutTerminalPunctuation
    },
    similarity: {
      method: "NFKC+lowercase+collapsed-whitespace SHA-256 equality within base languages for all lengths and across base languages above a code-point threshold; separate Intl.Segmenter word-like " + settings.shingleSize + "-token shingle Jaccard for longer texts",
      scope: "exact normalized duplicates are checked within and across base languages; approximate Jaccard similarity remains within each base language and its regional tags",
      similarityThreshold: settings.similarityThreshold,
      strongSimilarityThreshold: settings.strongSimilarityThreshold,
      minimumWordLikeTokensPerDocument: settings.minimumTokensForSimilarity,
      shingleSize: settings.shingleSize,
      pairComparisons: totalPairComparisons,
      normalizedExactDuplicatePairs: totalNormalizedExactDuplicatePairs,
      crossVariantNormalizedExactDuplicatePairs: totalCrossVariantNormalizedExactDuplicatePairs,
      normalizedExactDuplicatePairsByTag: expectedTags.map(languageTag => ({
        languageTag,
        pairsInvolvingTag: normalizedExactDuplicatePairsByTag.get(languageTag)
      })),
      crossBaseLanguageExactDuplicateGroups: crossBaseExactDuplicateGroups,
      crossBaseLanguageExactDuplicatePairs: totalCrossBaseExactDuplicatePairs,
      minimumCodePointsForCrossBaseExactDuplicate: settings.minimumCodePointsForCrossBaseExactDuplicate,
      crossBaseLanguageExactDuplicatePairsByBaseLanguagePair: crossBaseLanguagePairSummary,
      crossBaseLanguageExactDuplicatePairsByTag: expectedTags.map(languageTag => ({
        languageTag,
        pairsInvolvingTag: crossBaseExactDuplicatePairsByTag.get(languageTag)
      })),
      eligiblePairComparisons: totalEligiblePairComparisons,
      nearDuplicatePairs: totalNearDuplicatePairs,
      strongSimilarityPairs: totalStrongSimilarityPairs,
      crossVariantNearDuplicatePairs: totalCrossVariantNearDuplicatePairs,
      byBaseLanguage: similarityByLanguage
    },
    byBaseLanguage: finalizedLanguages,
    byTag: finalizedTags,
    provenance: {
      authorshipClass: EXPECTED_PROVENANCE.authorshipClass,
      humanAuthored: false,
      thirdPartyContentUsed: false,
      goldStatus: "not-gold",
      nativeReview: "not-established-by-this-audit"
    },
    privacy: {
      sourceTextIncluded: false,
      documentIdsIncluded: false,
      sourceIdsIncluded: false,
      individualTextHashesIncluded: false,
      comparisonFingerprintsIncluded: false
    },
    interpretation: "diagnostic-only-not-a-linguistic-quality-or-plagiarism-verdict",
    gateEffect: "none",
    productIntakeEligible: false,
    limitations: [
      "La segmentación ICU word-like es una unidad aproximada y no una anotación morfológica.",
      "La igualdad normalizada intralengua detecta candidatos idénticos tras NFKC, minúsculas y colapso de espacios para cualquier longitud; no prueba autoría común ni plagio.",
      "La comparación exacta entre idiomas base solo cuenta coincidencias con longitud mínima configurada; no detecta traducciones ni paráfrasis y requiere revisión.",
      "La similitud n-grama detecta reutilización superficial dentro del mismo idioma base; no detecta traducciones ni paráfrasis semánticas entre idiomas.",
      "Una similitud alta es una señal para revisar, no una prueba de plagio, copia ni mala calidad.",
      "Los marcadores de párrafo y puntuación son métricas estructurales, no una evaluación de gramática, naturalidad o coherencia narrativa.",
      "Familias y géneros son etiquetas declaradas por cada registro; su distribución no demuestra que el contenido pertenezca correctamente al género ni que sea lingüísticamente adecuado."
    ]
  };
}

async function discoverJsonlFiles(dataRoot) {
  const candidate = resolve(dataRoot);
  const rootInfo = await lstat(candidate);
  if (rootInfo.isSymbolicLink() || !rootInfo.isDirectory()) {
    fail("data-root debe ser una carpeta real, no simbólica.");
  }
  const root = await realpath(candidate);
  const topEntries = await readdir(root, { withFileTypes: true });
  const candidates = topEntries.filter(entry => entry.name.startsWith("original-written-"));
  if (candidates.some(entry => entry.isSymbolicLink())) {
    fail("no se admiten directorios de corpus que sean enlaces simbólicos.");
  }
  const directories = candidates.filter(entry => entry.isDirectory())
    .map(entry => resolve(root, entry.name)).sort();
  const files = [];

  async function walk(directory) {
    const children = await readdir(directory, { withFileTypes: true });
    for (const child of children.sort((left, right) => left.name.localeCompare(right.name))) {
      const absolute = resolve(directory, child.name);
      const info = await lstat(absolute);
      if (info.isSymbolicLink()) fail("no se admiten enlaces simbólicos dentro del corpus.");
      if (child.isDirectory()) {
        await walk(absolute);
      } else if (child.isFile() && child.name.endsWith(".jsonl")) {
        const actual = await realpath(absolute);
        if (!within(root, actual)) fail("un JSONL resuelve fuera de data/.");
        files.push(actual);
      }
    }
  }
  for (const directory of directories) {
    const actual = await realpath(directory);
    if (!within(root, actual)) fail("un directorio de corpus resuelve fuera de data/.");
    await walk(actual);
  }
  return { root, files: files.sort() };
}

async function readJsonl(filePath) {
  const info = await lstat(filePath);
  if (info.isSymbolicLink() || !info.isFile() || info.size <= 0 || info.size > MAX_JSONL_BYTES) {
    fail("cada JSONL debe ser un archivo regular, no simbólico y de hasta 32 MiB.");
  }
  const bytes = await readFile(filePath);
  let decoded;
  try {
    decoded = new TextDecoder("utf-8", { fatal: true, ignoreBOM: true }).decode(bytes);
  } catch {
    fail("un JSONL contiene bytes UTF-8 inválidos.");
  }
  if (decoded.startsWith("\uFEFF")) fail("no se admite BOM UTF-8.");
  const lines = decoded.split(/\r?\n/u);
  if (lines.at(-1) === "") lines.pop();
  if (lines.length === 0 || lines.some(line => line.trim() === "")) {
    fail("hay un JSONL vacío o con líneas en blanco.");
  }
  return lines.map((line, index) => {
    let value;
    try {
      value = JSON.parse(line);
    } catch {
      fail("JSON inválido en la línea " + (index + 1) + ".");
    }
    if (!isPlainRecord(value)) fail("un registro JSON no es un objeto plano.");
    return value;
  });
}

async function writeAggregateReport(reportPath, report) {
  const target = resolve(reportPath);
  await mkdir(dirname(target), { recursive: true });
  try {
    const info = await lstat(target);
    if (info.isSymbolicLink() || !info.isFile()) fail("el destino del informe no es un archivo regular.");
  } catch (error) {
    if (error?.code !== "ENOENT") throw error;
  }
  await writeFile(target, JSON.stringify(report, null, 2) + "\n", {
    encoding: "utf8",
    mode: 0o600
  });
}

function parseArguments(argv) {
  const args = {
    dataRoot: DEFAULT_QUALITY_DATA_ROOT,
    reportPath: DEFAULT_QUALITY_REPORT_PATH,
    writeReport: false,
    similarityThreshold: DEFAULT_NEAR_DUPLICATE_THRESHOLD,
    strongSimilarityThreshold: DEFAULT_STRONG_SIMILARITY_THRESHOLD,
    minimumTokensForSimilarity: DEFAULT_MINIMUM_TOKENS_FOR_SIMILARITY,
    minimumTokensForShortText: 15,
    shingleSize: DEFAULT_SHINGLE_SIZE,
    help: false
  };
  for (let index = 0; index < argv.length; index += 1) {
    const option = argv[index];
    if (option === "--help" || option === "-h") {
      args.help = true;
      continue;
    }
    if (option === "--write-report") {
      args.writeReport = true;
      continue;
    }
    const value = argv[index + 1];
    if (!value || value.startsWith("--")) throw new Error("Falta un valor para " + option + ".");
    if (option === "--data-root") args.dataRoot = resolve(value);
    else if (option === "--report") args.reportPath = resolve(value);
    else if (option === "--similarity-threshold") args.similarityThreshold = Number(value);
    else if (option === "--strong-similarity-threshold") args.strongSimilarityThreshold = Number(value);
    else if (option === "--minimum-tokens") args.minimumTokensForSimilarity = Number(value);
    else if (option === "--minimum-short-text-tokens") args.minimumTokensForShortText = Number(value);
    else if (option === "--shingle-size") args.shingleSize = Number(value);
    else throw new Error("Opción no reconocida: " + option + ".");
    index += 1;
  }
  if (!args.help) validateOptions(args);
  return args;
}

function helpText() {
  return [
    "DATA-119 — auditoría diagnóstica de calidad del corpus original asistido por IA.",
    "Uso: npm --prefix 2 run audit:original-writing-quality -- [opciones]",
    "Opciones: --write-report, --data-root RUTA, --report RUTA, --similarity-threshold 0.85,",
    "          --strong-similarity-threshold 0.95, --minimum-tokens 20, --shingle-size 4.",
    "Mide forma, diversidad aproximada y similitud por idioma base; no reescribe corpus ni modifica gates.",
    "Los informes agregados excluyen textos, IDs documentales, IDs de fuente y hashes individuales."
  ].join("\n");
}

export async function auditOriginalWrittenCorpusQuality({
  dataRoot = DEFAULT_QUALITY_DATA_ROOT,
  reportPath = DEFAULT_QUALITY_REPORT_PATH,
  writeReport = false,
  catalog = null,
  ...options
} = {}) {
  const discovered = await discoverJsonlFiles(dataRoot);
  if (discovered.files.length === 0) fail("no se encontraron JSONL bajo data/original-written-*.");
  const records = [];
  for (const filePath of discovered.files) {
    records.push(...await readJsonl(filePath));
    if (records.length > MAX_DOCUMENTS) fail("el inventario supera el límite de " + MAX_DOCUMENTS + " documentos.");
  }
  const targetCatalog = catalog ?? await loadArea2SourceCorpusTargetCatalog();
  const report = analyzeOriginalWrittenCorpusQuality(records, {
    ...options,
    catalog: targetCatalog
  });
  report.fileCount = discovered.files.length;
  if (writeReport) await writeAggregateReport(reportPath, report);
  return report;
}

export async function main(argv = process.argv.slice(2)) {
  const args = parseArguments(argv);
  if (args.help) {
    process.stdout.write(helpText() + "\n");
    return 0;
  }
  const report = await auditOriginalWrittenCorpusQuality(args);
  process.stdout.write(JSON.stringify(report, null, 2) + "\n");
  return 0;
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  main().then(code => { process.exitCode = code; }).catch(error => {
    process.stderr.write((error instanceof Error ? error.message : String(error)) + "\n");
    process.exitCode = 1;
  });
}
