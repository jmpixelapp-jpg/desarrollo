#!/usr/bin/env node
/**
 * DATA-30 — private document preparation stage for acquired human test works.
 *
 * Preserves the exact source file. Writes a separate, versioned prepared JSONL
 * containing NFC/LF-derived text, paragraph/sentence candidates, quote spans,
 * grapheme/Unicode/punctuation observations, and source/derivative SHA-256.
 * Every output remains inside the private acquisition workspace.
 */
import { createHash } from "node:crypto";
import { lstat, mkdir, readFile, realpath, writeFile } from "node:fs/promises";
import { dirname, isAbsolute, relative, resolve, sep } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import {
  observeNarrativeSourceSurface,
  sha256Utf8
} from "../dist/index.js";
import { loadArea2SourceCorpusTargetCatalog } from "./source-corpus-target-catalog.mjs";

const SCRIPT_DIR = dirname(fileURLToPath(import.meta.url));
const DEFAULT_WORKSPACE = resolve(SCRIPT_DIR, "../.private-human-test-corpus");
const MAX_MANIFEST_BYTES = 4 * 1024 * 1024;
const MAX_SOURCE_DOCUMENT_BYTES = 8 * 1024 * 1024;
const MAX_TOTAL_SOURCE_BYTES = 256 * 1024 * 1024;
const MAX_DOCUMENTS = 2_000;
const MAX_OBSERVED_CODE_POINTS_PER_CHUNK = 250_000;

export const DATA30_PREPARATION_VERSION = "1.0.0";
export const DATA30_PREPARATION_TRANSFORMS = Object.freeze({
  decoding: "utf-8-fatal-no-bom-v1",
  lineEndings: "CRLF-and-CR-to-LF-v1",
  unicodeNormalization: "NFC-derived-copy-only-v1",
  paragraphSegmentation: "blank-line-boundary-v1",
  sentenceSegmentation: "source-structure-punctuation-candidates-v0.2.2",
  dialogueSegmentation: "quoted-span-candidates-no-speaker-attribution-v0.1.0",
  graphemeSegmentation: "project-uax29-subset-2026-11"
});

function fail(message) {
  throw new Error("DATA-30 preparación práctica: " + message);
}

function isWithin(root, candidate) {
  const path = relative(root, candidate);
  return path === "" || (path !== ".." && !path.startsWith(".." + sep) && !isAbsolute(path));
}

function sha256Bytes(bytes) {
  return createHash("sha256").update(bytes).digest("hex");
}

function requireRecord(value, label) {
  if (!value || typeof value !== "object" || Array.isArray(value)) {
    throw new TypeError(label + " debe ser un objeto.");
  }
  return value;
}

function requireSafeRelativePath(value, label) {
  if (typeof value !== "string" || value.length === 0 || value.length > 1_024 ||
      value.trim() !== value || value.includes("\\") || value.includes(":") ||
      value.startsWith("/") ||
      value.split("/").some(part => part === "" || part === "." || part === "..")) {
    throw new TypeError(label + " debe ser una ruta relativa segura.");
  }
  return value;
}

function validateUsage(usage, label) {
  const record = requireRecord(usage, label);
  for (const [key, expected] of Object.entries({
    testOnly: true, product: false, training: false, gold: false, redistribution: false
  })) {
    if (record[key] !== expected) {
      fail(label + "." + key + " no permite preparar este recurso en el circuito DATA-163.");
    }
  }
}

function decodeStrictUtf8(bytes, label) {
  let text;
  try {
    text = new TextDecoder("utf-8", { fatal: true, ignoreBOM: true }).decode(bytes);
  } catch {
    throw new Error(label + " no contiene UTF-8 válido; no se reemplazarán bytes.");
  }
  if (text.startsWith("\uFEFF")) throw new Error(label + " contiene BOM UTF-8.");
  if (text.includes("\u0000")) throw new Error(label + " contiene NUL.");
  return text;
}

export function derivePreparedText(sourceText) {
  if (typeof sourceText !== "string") throw new TypeError("sourceText debe ser una cadena.");
  if (sourceText.includes("\u0000")) throw new Error("El texto fuente contiene NUL.");
  // Normalize a derived copy only. The original byte stream remains untouched.
  return sourceText.replace(/\r\n?/gu, "\n").normalize("NFC");
}

export function splitParagraphs(text) {
  if (typeof text !== "string") throw new TypeError("text debe ser una cadena.");
  const paragraphs = [];
  const separator = /\n[ \t]*\n+/gu;
  let cursor = 0;
  for (const match of text.matchAll(separator)) {
    const rawStart = cursor;
    const rawEnd = match.index;
    let start = rawStart;
    let end = rawEnd;
    while (start < end && /[ \t\n]/u.test(text[start])) start += 1;
    while (end > start && /[ \t\n]/u.test(text[end - 1])) end -= 1;
    if (end > start) {
      paragraphs.push(Object.freeze({
        ordinal: paragraphs.length,
        start,
        end,
        utf16Length: end - start,
        text: text.slice(start, end)
      }));
    }
    cursor = match.index + match[0].length;
  }
  let start = cursor;
  let end = text.length;
  while (start < end && /[ \t\n]/u.test(text[start])) start += 1;
  while (end > start && /[ \t\n]/u.test(text[end - 1])) end -= 1;
  if (end > start) {
    paragraphs.push(Object.freeze({
      ordinal: paragraphs.length,
      start,
      end,
      utf16Length: end - start,
      text: text.slice(start, end)
    }));
  }
  return Object.freeze(paragraphs);
}

export function splitGraphemeSafeChunks(text, maxCodePoints = MAX_OBSERVED_CODE_POINTS_PER_CHUNK) {
  if (typeof text !== "string" || !Number.isSafeInteger(maxCodePoints) ||
      maxCodePoints < 1 || maxCodePoints > MAX_OBSERVED_CODE_POINTS_PER_CHUNK) {
    throw new TypeError("El texto y el límite de puntos de código no son válidos.");
  }
  if (typeof Intl.Segmenter !== "function") {
    throw new Error("El runtime no dispone de Intl.Segmenter para segmentar en límites de grafema.");
  }
  const segmenter = new Intl.Segmenter("und", { granularity: "grapheme" });
  const chunks = [];
  let chunkStart = 0;
  let chunkCodePoints = 0;
  for (const item of segmenter.segment(text)) {
    const count = Array.from(item.segment).length;
    if (count > maxCodePoints) throw new RangeError("Un solo grafema excede el presupuesto de observación.");
    if (chunkCodePoints > 0 && chunkCodePoints + count > maxCodePoints) {
      chunks.push(Object.freeze({
        start: chunkStart,
        end: item.index,
        text: text.slice(chunkStart, item.index)
      }));
      chunkStart = item.index;
      chunkCodePoints = 0;
    }
    chunkCodePoints += count;
  }
  if (chunkStart < text.length || chunks.length === 0) {
    chunks.push(Object.freeze({
      start: chunkStart,
      end: text.length,
      text: text.slice(chunkStart)
    }));
  }
  return Object.freeze(chunks);
}

export function findLineInitialDashCandidates(text, offset = 0) {
  if (typeof text !== "string" || !Number.isSafeInteger(offset) || offset < 0) {
    throw new TypeError("text y offset deben ser válidos.");
  }
  const candidates = [];
  for (const match of text.matchAll(/^[ \t]*(—|–)[ \t]*(\S[^\n]*)/gmu)) {
    const lineStart = match.index ?? 0;
    const markerIndex = match[0].indexOf(match[1]);
    const start = offset + lineStart + markerIndex;
    const textStart = start + match[1].length;
    const end = offset + lineStart + match[0].length;
    candidates.push(Object.freeze({
      ordinal: candidates.length,
      kind: "line-initial-dash",
      start,
      end,
      marker: match[1],
      textStart,
      text: text.slice(textStart - offset, end - offset),
      classification: "possible-dialogue-or-list-marker"
    }));
  }
  return Object.freeze(candidates);
}

export function findDuplicateParagraphGroups(paragraphs) {
  if (!Array.isArray(paragraphs)) throw new TypeError("paragraphs debe ser una lista.");
  const groups = new Map();
  for (const paragraph of paragraphs) {
    if (!paragraph || typeof paragraph.text !== "string" || !Number.isSafeInteger(paragraph.ordinal)) {
      throw new TypeError("Cada párrafo debe tener texto y ordinal.");
    }
    const key = paragraph.text;
    const list = groups.get(key) ?? [];
    list.push(paragraph.ordinal);
    groups.set(key, list);
  }
  const duplicates = [];
  for (const [text, ordinals] of groups) {
    if (ordinals.length > 1) {
      duplicates.push(Object.freeze({
        textSha256: sha256Utf8(text),
        paragraphOrdinals: Object.freeze([...ordinals]),
        duplicateOccurrenceCount: ordinals.length - 1
      }));
    }
  }
  return Object.freeze(duplicates);
}

function compactObservation(language, documentId, text, chunks) {
  const sentenceCandidates = [];
  const quoteCandidates = [];
  const warningCounts = Object.create(null);
  const warningMessages = new Set();
  const languageFitStatuses = [];
  const dialogueCandidates = [];
  const openQuoteCandidates = [];
  const punctuationRoleCounts = Object.create(null);
  const punctuationCodePointCounts = Object.create(null);
  let unmatchedQuoteClosingCount = 0;
  let unterminatedSentenceCandidateCount = 0;
  let codePointCount = 0;
  let graphemeCount = 0;
  let textUnitCount = 0;
  let punctuationMarkCount = 0;
  let lineCount = 0;
  let structureStatus = "complete";
  let graphemeStatus = "complete";
  let quoteStatus = "complete";
  let punctuationStatus = "complete";
  let orthographicStatus = "complete";
  let textUnitsStatus = "complete";
  let numericSequenceStatus = "complete";
  let sourceSurfaceStatus = "complete";
  let malformedSurrogateCount = 0;

  for (let index = 0; index < chunks.length; index += 1) {
    const chunk = chunks[index];
    const observation = observeNarrativeSourceSurface({
      projectId: "DATA30-PRIVATE-CORPUS",
      documentId: documentId.slice(0, 220) + ":chunk-" + String(index + 1),
      revision: 0,
      language,
      text: chunk.text,
      sourceFormat: "txt"
    }, { maxCodePoints: MAX_OBSERVED_CODE_POINTS_PER_CHUNK });

    codePointCount += observation.counts.codePoints;
    graphemeCount += observation.graphemeSegmentation.graphemeCount;
    textUnitCount += observation.textUnits.units.length;
    punctuationMarkCount += observation.punctuation.markCount;
    lineCount += observation.sourceStructure.lines.length;
    unmatchedQuoteClosingCount += observation.quoteBoundaries.unmatchedClosingCount;
    for (const [role, count] of Object.entries(observation.punctuation.countsByRole)) {
      punctuationRoleCounts[role] = (punctuationRoleCounts[role] ?? 0) + count;
    }
    for (const [codePoint, count] of Object.entries(observation.punctuation.countsByCodePoint)) {
      punctuationCodePointCounts[codePoint] = (punctuationCodePointCounts[codePoint] ?? 0) + count;
    }
    for (const candidate of observation.quoteBoundaries.openCandidates) {
      openQuoteCandidates.push(Object.freeze({
        ordinal: openQuoteCandidates.length,
        style: candidate.style,
        start: chunk.start + candidate.start,
        end: chunk.start + candidate.observedEnd,
        depth: candidate.depth,
        status: candidate.status
      }));
    }
    malformedSurrogateCount += observation.counts.malformedSurrogates;
    languageFitStatuses.push(observation.languageFit.status);

    if (observation.sourceStructure.status !== "complete") structureStatus = "partial";
    if (observation.graphemeSegmentation.status !== "complete") graphemeStatus = "partial";
    if (observation.quoteBoundaries.status !== "complete") quoteStatus = "partial";
    if (observation.punctuation.status !== "complete") punctuationStatus = "partial";
    if (observation.orthographicEvidence.processingStatus !== "complete") orthographicStatus = "partial";
    if (observation.textUnits.status !== "complete") textUnitsStatus = "partial";
    if (observation.numericSequences.status !== "complete") numericSequenceStatus = "partial";
    if (observation.status !== "complete") sourceSurfaceStatus = "partial";

    for (const [layer, count] of Object.entries(observation.warningLayerCounts)) {
      warningCounts[layer] = (warningCounts[layer] ?? 0) + count;
    }
    for (const warning of observation.warnings) warningMessages.add(warning);

    for (const item of observation.sourceStructure.sentenceCandidates) {
      const start = chunk.start + item.start;
      const end = chunk.start + item.end;
      if (item.boundaryKind === "unterminated-tail") unterminatedSentenceCandidateCount += 1;
      sentenceCandidates.push(Object.freeze({
        ordinal: sentenceCandidates.length,
        start,
        end,
        boundaryKind: item.boundaryKind,
        terminalPunctuation: item.terminalPunctuation,
        text: text.slice(start, end)
      }));
    }
    // Dashes can also introduce list items; preserve these as ambiguous candidates only.
    dialogueCandidates.push(...findLineInitialDashCandidates(chunk.text, chunk.start).map(item =>
      Object.freeze({ ...item, ordinal: dialogueCandidates.length + item.ordinal })
    ));

    for (const item of observation.quoteBoundaries.quotedSpans) {
      const start = chunk.start + item.start;
      const end = chunk.start + item.end;
      quoteCandidates.push(Object.freeze({
        ordinal: quoteCandidates.length,
        style: item.style,
        start,
        end,
        contentStart: chunk.start + item.contentStart,
        contentEnd: chunk.start + item.contentEnd,
        depth: item.depth,
        // A quoted span is not automatically dialogue and does not identify a speaker.
        classification: "quoted-span-candidate-unclassified"
      }));
    }
  }

  const languageFitStatus = languageFitStatuses.includes("mismatch") ? "mismatch" :
    languageFitStatuses.includes("mixed") ? "mixed" :
    languageFitStatuses.includes("partial") ? "partial" :
    languageFitStatuses.includes("unverifiable") ? "unverifiable" : "consistent";
  const complete = [structureStatus, graphemeStatus, quoteStatus, punctuationStatus, orthographicStatus,
    textUnitsStatus, numericSequenceStatus, sourceSurfaceStatus].every(status => status === "complete");

  return Object.freeze({
    status: complete ? "complete" : "partial",
    processedCodePoints: codePointCount,
    graphemeCount,
    textUnitCount,
    lineCount,
    sentenceCandidates: Object.freeze(sentenceCandidates),
    quotedSpanCandidates: Object.freeze(quoteCandidates),
    quotedSpanCount: quoteCandidates.length,
    dialogueCandidates: Object.freeze(dialogueCandidates),
    dialogueCandidateCount: dialogueCandidates.length,
    openQuoteCandidates: Object.freeze(openQuoteCandidates),
    openQuoteCandidateCount: openQuoteCandidates.length,
    unmatchedQuoteClosingCount,
    unterminatedSentenceCandidateCount,
    punctuationRoleCounts: Object.freeze(Object.fromEntries(Object.entries(punctuationRoleCounts).sort(([a],[b])=>a.localeCompare(b)))),
    punctuationCodePointCounts: Object.freeze(Object.fromEntries(Object.entries(punctuationCodePointCounts).sort(([a],[b])=>a.localeCompare(b)))),
    dialogueAttribution: "not-performed",
    languageFitStatus,
    layers: Object.freeze({
      structure: structureStatus,
      graphemeSegmentation: graphemeStatus,
      quoteBoundaries: quoteStatus,
      punctuation: punctuationStatus,
      orthographicEvidence: orthographicStatus,
      textUnits: textUnitsStatus,
      numericSequences: numericSequenceStatus,
      sourceSurface: sourceSurfaceStatus
    }),
    punctuationMarkCount,
    malformedSurrogateCount,
    warningLayerCounts: Object.freeze(Object.fromEntries(
      Object.entries(warningCounts).sort(([a], [b]) => a.localeCompare(b))
    )),
    warnings: Object.freeze([...warningMessages]),
    omissions: Object.freeze(complete ? [] : [
      "Una o más capas de preparación alcanzaron un presupuesto; revisar warnings y layers."
    ])
  });
}

function validateResource(resource, index, targetCatalog) {
  const item = requireRecord(resource, "resources[" + index + "]");
  const label = "resources[" + index + "]";
  for (const key of ["documentId", "sourceWorkId", "author", "title", "sourceProvider",
    "baseLanguage", "languageTag", "originalLanguageTag", "family"]) {
    if (typeof item[key] !== "string" || !item[key].trim()) throw new TypeError(label + "." + key + " es obligatorio.");
  }
  if (item.originalLanguageTag !== item.languageTag) {
    fail(label + " no declara que la obra está escrita originalmente en el tag asignado.");
  }
  if (!["literary-corpus", "dialogue-corpus"].includes(item.family)) {
    fail(label + ".family no es una familia de texto permitida.");
  }
  const target = targetCatalog.targets.find(entry =>
    entry.baseLanguage === item.baseLanguage && entry.languageTag === item.languageTag
  );
  if (!target) fail(label + ".languageTag no pertenece al catálogo 30/97.");
  const rights = requireRecord(item.rights, label + ".rights");
  for (const key of ["status", "workStatus", "editionStatus", "transcriptionStatus"]) {
    if (rights[key] !== "approved") fail(label + ".rights." + key + " no está aprobado.");
  }
  const allowedRightsBases = ["public-domain", "CC0-1.0", "CC-BY-SA-4.0"];
  for (const key of ["workBasis", "editionBasis", "transcriptionBasis"]) {
    if (!allowedRightsBases.includes(rights[key])) {
      fail(label + ".rights." + key + " no es una base de derechos revisada y admitida.");
    }
  }
  const license = item.license ?? rights.license ?? rights.transcriptionBasis;
  if (!["public-domain", "CC0-1.0", "CC-BY-SA-4.0"].includes(license) ||
      license !== rights.transcriptionBasis) {
    fail(label + " tiene una licencia declarada incompatible con su base de transcripción.");
  }
  const attribution = item.attribution ?? rights.attribution ?? null;
  if (license === "CC-BY-SA-4.0" &&
      (rights.license !== "CC-BY-SA-4.0" || typeof attribution !== "string" || !attribution.trim())) {
    fail(label + " requiere la licencia CC BY-SA 4.0 y su atribución explícita.");
  }
  const expectedCompleteness = item.expectedCompleteness ?? "complete";
  if (!["complete", "known-incomplete-transcription"].includes(expectedCompleteness)) {
    fail(label + ".expectedCompleteness no es un estado conocido.");
  }
  let variantReviewStatus = "not-applicable";
  if (item.languageTag !== item.baseLanguage) {
    const variantReview = requireRecord(item.variantReview, label + ".variantReview");
    if (variantReview.status !== "pending" && variantReview.status !== "approved") {
      fail(label + ".variantReview.status debe ser pending o approved.");
    }
    if (item.sourceLocale !== item.languageTag ||
        typeof variantReview.reason !== "string" || !variantReview.reason.trim() ||
        typeof variantReview.evidenceReference !== "string" || !variantReview.evidenceReference.startsWith("https://")) {
      fail(label + " requiere locale fuente exacto y evidencia explícita de la revisión regional.");
    }
    variantReviewStatus = variantReview.status;
  } else if (item.variantReview !== undefined && item.variantReview !== null) {
    fail(label + " no puede declarar variantReview si el tag es el código base.");
  }
  validateUsage(item.usage, label + ".usage");
  const retrieval = requireRecord(item.retrieval, label + ".retrieval");
  if (!Number.isSafeInteger(retrieval.byteLength) || retrieval.byteLength < 1 ||
      retrieval.byteLength > MAX_SOURCE_DOCUMENT_BYTES) {
    throw new RangeError(label + ".retrieval.byteLength está fuera del límite.");
  }
  if (typeof retrieval.sha256 !== "string" || !/^[a-f0-9]{64}$/iu.test(retrieval.sha256)) {
    throw new TypeError(label + ".retrieval.sha256 debe ser SHA-256 hexadecimal.");
  }
  return Object.freeze({
    documentId: item.documentId,
    sourceWorkId: item.sourceWorkId,
    author: item.author,
    title: item.title,
    sourceProvider: item.sourceProvider,
    baseLanguage: item.baseLanguage,
    languageTag: item.languageTag,
    originalLanguageTag: item.originalLanguageTag,
    family: item.family,
    sourcePageUrl: item.sourcePageUrl ?? null,
    sourceWorkUrl: item.sourceWorkUrl ?? null,
    license,
    attribution,
    sourceQuality: item.sourceQuality ?? "source-specific-review-recorded",
    sourceQualityNote: item.sourceQualityNote ?? null,
    expectedCompleteness,
    rightsReviewReference: rights.reviewerReference ?? null,
    relativePath: requireSafeRelativePath(retrieval.relativePath, label + ".retrieval.relativePath"),
    expectedByteLength: retrieval.byteLength,
    expectedSha256: retrieval.sha256.toLowerCase()
  });
}

async function readRegularFile(root, relativePath, label, maxBytes) {
  const safePath = requireSafeRelativePath(relativePath, label);
  const absolute = resolve(root, safePath);
  if (!isWithin(root, absolute)) fail(label + " sale del workspace.");
  const info = await lstat(absolute, { bigint: true });
  if (info.isSymbolicLink() || !info.isFile() || info.size <= 0n || info.size > BigInt(maxBytes)) {
    fail(label + " debe ser un archivo regular no vacío dentro del límite.");
  }
  const actual = await realpath(absolute);
  if (!isWithin(root, actual)) fail(label + " resuelve fuera del workspace.");
  return readFile(actual);
}

export async function prepareHumanTestCorpusWorkspace({ workspace = DEFAULT_WORKSPACE } = {}) {
  const workspacePath = resolve(workspace);
  const workspaceInfo = await lstat(workspacePath, { bigint: true });
  if (workspaceInfo.isSymbolicLink() || !workspaceInfo.isDirectory()) {
    fail("workspace debe ser un directorio real, no simbólico.");
  }
  const workspaceReal = await realpath(workspacePath);
  const manifestBytes = await readRegularFile(workspaceReal, "manifest.json", "manifest.json", MAX_MANIFEST_BYTES);
  let manifest;
  try {
    manifest = JSON.parse(decodeStrictUtf8(manifestBytes, "manifest.json"));
  } catch (error) {
    throw new Error(error instanceof Error ? error.message : "manifest.json no es JSON válido.");
  }
  if (!manifest || manifest.schemaVersion !== "1.0.0" ||
      !["AREA2-HUMAN-PD-CC0-TEST-CORPUS", "AREA2-HUMAN-AUTHORIZED-TEST-CORPUS"].includes(manifest.corpusId) ||
      manifest.purpose !== "internal-tests-only" ||
      manifest.rightsScope !== "per-work-edition-transcription-and-jurisdiction" ||
      !Array.isArray(manifest.resources) || manifest.resources.length < 1 ||
      manifest.resources.length > MAX_DOCUMENTS) {
    fail("manifest.json no cumple el contrato DATA-163.");
  }
  validateUsage(manifest.usage, "manifest.usage");
  const targetCatalog = await loadArea2SourceCorpusTargetCatalog();
  const resources = manifest.resources.map((resource, index) => validateResource(resource, index, targetCatalog));
  const seenDocumentIds = new Set();
  const seenSourceHashes = new Set();
  const preparedRecords = [];
  let totalSourceBytes = manifestBytes.byteLength;

  for (const resource of resources) {
    if (seenDocumentIds.has(resource.documentId)) fail("documentId duplicado.");
    seenDocumentIds.add(resource.documentId);
    const sourceBytes = await readRegularFile(
      workspaceReal, resource.relativePath, resource.documentId, MAX_SOURCE_DOCUMENT_BYTES
    );
    totalSourceBytes += sourceBytes.byteLength;
    if (totalSourceBytes > MAX_TOTAL_SOURCE_BYTES) fail("el lote supera 256 MiB de contenido fuente.");
    if (sourceBytes.byteLength !== resource.expectedByteLength) fail("byteLength no coincide con el manifiesto.");
    const sourceSha256 = sha256Bytes(sourceBytes);
    if (sourceSha256 !== resource.expectedSha256) fail("SHA-256 de fuente no coincide con el manifiesto.");
    if (seenSourceHashes.has(sourceSha256)) fail("se detectó contenido idéntico duplicado entre recursos.");
    seenSourceHashes.add(sourceSha256);

    const rawText = decodeStrictUtf8(sourceBytes, resource.documentId);
    const preparedText = derivePreparedText(rawText);
    const chunks = splitGraphemeSafeChunks(preparedText);
    const observation = compactObservation(resource.baseLanguage, resource.documentId, preparedText, chunks);
    const paragraphs = splitParagraphs(preparedText);
    const duplicateParagraphGroups = findDuplicateParagraphGroups(paragraphs);
    const qualityWarnings = [];
    if (resource.expectedCompleteness === "known-incomplete-transcription") {
      qualityWarnings.push("La fuente está catalogada como transcripción incompleta; no se acepta como obra completa.");
    }
    if (duplicateParagraphGroups.length > 0) qualityWarnings.push("Se detectaron párrafos idénticos dentro del documento; revisar si son repeticiones deliberadas.");
    if (observation.openQuoteCandidateCount > 0) qualityWarnings.push("Hay delimitadores de cita sin cierre observado.");
    if (observation.unmatchedQuoteClosingCount > 0) qualityWarnings.push("Hay delimitadores de cierre sin apertura emparejada.");
    if (observation.unterminatedSentenceCandidateCount > 0) qualityWarnings.push("Hay segmentos finales sin puntuación terminal detectada.");
    if (observation.languageFitStatus === "mismatch") qualityWarnings.push("La escritura observada no coincide con el perfil del idioma declarado.");
    const qualityStatus = qualityWarnings.length === 0 ? "no-observed-warning" : "review-recommended";
    const sourceCompletenessStatus = resource.expectedCompleteness === "known-incomplete-transcription"
      ? "known-incomplete" : "not-flagged-incomplete";
    const preparedBytes = Buffer.from(preparedText, "utf8");
    const preparedSha256 = sha256Bytes(preparedBytes);
    const record = Object.freeze({
      schemaVersion: "1.0.0",
      preparationVersion: DATA30_PREPARATION_VERSION,
      document: Object.freeze({
        documentId: resource.documentId,
        sourceWorkId: resource.sourceWorkId,
        author: resource.author,
        title: resource.title,
        sourceProvider: resource.sourceProvider,
        language: resource.baseLanguage,
        languageTag: resource.languageTag,
        originalLanguageTag: resource.originalLanguageTag,
        sourceLocale: resource.sourceLocale,
        variantReviewStatus: resource.variantReviewStatus,
        variantReviewEvidenceReference: resource.variantReviewEvidenceReference,
        family: resource.family,
        sourcePageUrl: resource.sourcePageUrl,
        sourceWorkUrl: resource.sourceWorkUrl,
        license: resource.license,
        attribution: resource.attribution,
        sourceQuality: resource.sourceQuality,
        sourceQualityNote: resource.sourceQualityNote,
        expectedCompleteness: resource.expectedCompleteness,
        rightsReviewReference: resource.rightsReviewReference
      }),
      source: Object.freeze({
        path: resource.relativePath,
        byteLength: sourceBytes.byteLength,
        sha256: sourceSha256
      }),
      prepared: Object.freeze({
        byteLength: preparedBytes.byteLength,
        sha256: preparedSha256,
        encoding: "UTF-8",
        unicodeNormalization: "NFC",
        lineEndings: "LF",
        text: preparedText,
        paragraphs,
        paragraphCount: paragraphs.length,
        duplicateParagraphGroups,
        duplicateParagraphCount: duplicateParagraphGroups.reduce((sum, group) => sum + group.duplicateOccurrenceCount, 0),
        sentenceCandidates: observation.sentenceCandidates,
        sentenceCandidateCount: observation.sentenceCandidates.length,
        quotedSpanCandidates: observation.quotedSpanCandidates,
        openQuoteCandidates: observation.openQuoteCandidates,
        dialogueCandidates: observation.dialogueCandidates,
        graphemeCount: observation.graphemeCount,
        textUnitCount: observation.textUnitCount,
        punctuationMarkCount: observation.punctuationMarkCount,
        punctuationRoleCounts: observation.punctuationRoleCounts,
        punctuationCodePointCounts: observation.punctuationCodePointCounts,
        unterminatedSentenceCandidateCount: observation.unterminatedSentenceCandidateCount,
        unmatchedQuoteClosingCount: observation.unmatchedQuoteClosingCount
      }),
      diagnostics: Object.freeze({ ...observation, qualityStatus, sourceCompletenessStatus, qualityWarnings: Object.freeze(qualityWarnings) })
    });
    preparedRecords.push(record);
  }

  const preparedDirectory = resolve(workspaceReal, "prepared");
  await mkdir(preparedDirectory, { recursive: true, mode: 0o700 });
  const jsonl = preparedRecords.map(record => JSON.stringify(record)).join("\n") + "\n";
  const jsonlBytes = Buffer.from(jsonl, "utf8");
  const outputPath = resolve(preparedDirectory, "data30-prepared-v1.jsonl");
  await writeFile(outputPath, jsonlBytes, { flag: "wx", mode: 0o600 });
  const persistedBytes = await readFile(outputPath);
  if (sha256Bytes(persistedBytes) !== sha256Bytes(jsonlBytes)) {
    fail("el JSONL preparado no coincide con los bytes que se intentaron persistir.");
  }
  const persistedLines = persistedBytes.toString("utf8").trimEnd().split("\n");
  if (persistedLines.length !== preparedRecords.length) {
    fail("el número de documentos del JSONL preparado no coincide con el manifiesto.");
  }
  for (let index = 0; index < persistedLines.length; index += 1) {
    let persistedRecord;
    try { persistedRecord = JSON.parse(persistedLines[index]); }
    catch { fail("una línea del JSONL preparado no es JSON válido."); }
    const expected = preparedRecords[index];
    if (persistedRecord.document.documentId !== expected.document.documentId ||
        sha256Utf8(persistedRecord.prepared.text) !== expected.prepared.sha256 ||
        persistedRecord.source.sha256 !== expected.source.sha256) {
      fail("la trazabilidad de un documento derivado no coincide tras su escritura.");
    }
  }
  const preparationManifest = {
    schemaVersion: "1.0.0",
    preparationVersion: DATA30_PREPARATION_VERSION,
    corpusPurpose: "internal-tests-only",
    sourceManifestSha256: sha256Bytes(manifestBytes),
    output: {
      relativePath: "prepared/data30-prepared-v1.jsonl",
      byteLength: jsonlBytes.byteLength,
      sha256: sha256Bytes(jsonlBytes)
    },
    transforms: DATA30_PREPARATION_TRANSFORMS,
    documents: preparedRecords.map(record => ({
      documentId: record.document.documentId,
      baseLanguage: record.document.language,
      languageTag: record.document.languageTag,
      sourceSha256: record.source.sha256,
      preparedSha256: record.prepared.sha256,
      preparationStatus: record.diagnostics.status,
      paragraphCount: record.prepared.paragraphCount,
      sentenceCandidateCount: record.prepared.sentenceCandidateCount,
      quotedSpanCandidateCount: record.prepared.quotedSpanCandidates.length,
      graphemeCount: record.prepared.graphemeCount,
      punctuationMarkCount: record.prepared.punctuationMarkCount,
      warningCount: record.diagnostics.warnings.length,
      omissionCount: record.diagnostics.omissions.length,
      dialogueCandidateCount: record.diagnostics.dialogueCandidateCount,
      openQuoteCandidateCount: record.diagnostics.openQuoteCandidateCount,
      unmatchedQuoteClosingCount: record.diagnostics.unmatchedQuoteClosingCount,
      duplicateParagraphCount: record.prepared.duplicateParagraphCount,
      qualityStatus: record.diagnostics.qualityStatus,
      sourceCompletenessStatus: record.diagnostics.sourceCompletenessStatus
    }))
  };
  const manifestOutputBytes = Buffer.from(JSON.stringify(preparationManifest, null, 2) + "\n", "utf8");
  await writeFile(resolve(preparedDirectory, "manifest.json"), manifestOutputBytes, {
    flag: "wx",
    mode: 0o600
  });

  const languages = [...new Set(preparedRecords.map(record => record.document.language))].sort();
  const tags = [...new Set(preparedRecords.map(record => record.document.languageTag))].sort();
  const completeCount = preparedRecords.filter(record => record.diagnostics.status === "complete").length;
  return Object.freeze({
    schemaVersion: "1.0.0",
    operation: "DATA30-PRIVATE-HUMAN-CORPUS-PREPARATION",
    preparationVersion: DATA30_PREPARATION_VERSION,
    status: completeCount === preparedRecords.length ? "prepared" : "partial",
    preparedDocumentCount: preparedRecords.length,
    completeDocumentCount: completeCount,
    partialDocumentCount: preparedRecords.length - completeCount,
    qualityWarningDocumentCount: preparedRecords.filter(record => record.diagnostics.qualityStatus === "review-recommended").length,
    duplicateParagraphGroupCount: preparedRecords.reduce((sum, record) => sum + record.prepared.duplicateParagraphGroups.length, 0),
    openQuoteCandidateCount: preparedRecords.reduce((sum, record) => sum + record.diagnostics.openQuoteCandidateCount, 0),
    unmatchedQuoteClosingCount: preparedRecords.reduce((sum, record) => sum + record.diagnostics.unmatchedQuoteClosingCount, 0),
    unterminatedSentenceCandidateCount: preparedRecords.reduce((sum, record) => sum + record.diagnostics.unterminatedSentenceCandidateCount, 0),
    dialogueCandidateCount: preparedRecords.reduce((sum, record) => sum + record.diagnostics.dialogueCandidateCount, 0),
    representedBaseLanguageCount: languages.length,
    representedBaseLanguages: Object.freeze(languages),
    representedTagCount: tags.length,
    representedTags: Object.freeze(tags),
    outputRelativePath: "prepared/data30-prepared-v1.jsonl",
    outputByteLength: jsonlBytes.byteLength,
    outputSha256: sha256Bytes(jsonlBytes),
    privateWorkspace: workspaceReal,
    sourceTextOverwritten: false,
    sourceManifestOverwritten: false,
    transforms: DATA30_PREPARATION_TRANSFORMS
  });
}

function parseArguments(argv) {
  const args = { workspace: DEFAULT_WORKSPACE, help: false };
  for (let index = 0; index < argv.length; index += 1) {
    const token = argv[index];
    if (token === "--help" || token === "-h") {
      args.help = true;
      continue;
    }
    if (token !== "--workspace") throw new Error("Opción no reconocida: " + token + ".");
    const value = argv[index + 1];
    if (typeof value !== "string" || !value.trim() || value.startsWith("--")) {
      throw new Error("Falta el valor de --workspace.");
    }
    args.workspace = resolve(value);
    index += 1;
  }
  return args;
}

export async function main(argv = process.argv.slice(2)) {
  const args = parseArguments(argv);
  if (args.help) {
    process.stdout.write(
      "DATA-30 — prepara UTF-8/Unicode, párrafos, oraciones candidatas, citas y diagnósticos.\n" +
      "npm --prefix 2 run prepare:human-test-corpus -- --workspace <workspace-privado>\n" +
      "Preserva el original; crea prepared/data30-prepared-v1.jsonl y hashes SHA-256.\n"
    );
    return 0;
  }
  const result = await prepareHumanTestCorpusWorkspace(args);
  process.stdout.write(JSON.stringify(result, null, 2) + "\n");
  return result.status === "prepared" ? 0 : 1;
}

if (process.argv[1] && import.meta.url === pathToFileURL(resolve(process.argv[1])).href) {
  main().then(code => { process.exitCode = code; }).catch(error => {
    process.stderr.write((error instanceof Error ? error.message : "Error desconocido.") + "\n");
    process.exitCode = 2;
  });
}
