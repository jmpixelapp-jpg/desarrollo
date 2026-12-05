#!/usr/bin/env node
/**
 * DATA-163 — auditor de corpus humano PD/CC0 de uso exclusivamente privado.
 * No ingresa material al corpus DATA-30 ni al runtime.
 */
import { createHash } from "node:crypto";
import { lstat, readFile, realpath } from "node:fs/promises";
import { dirname, isAbsolute, relative, resolve, sep } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { observeNarrativeSourceSurface } from "../dist/index.js";
import { loadArea2SourceCorpusTargetCatalog } from "./source-corpus-target-catalog.mjs";

const SCRIPT_DIR = dirname(fileURLToPath(import.meta.url));
export const DEFAULT_HUMAN_TEST_WORKSPACE = resolve(SCRIPT_DIR, "../.private-human-test-corpus");
export const MAX_HUMAN_TEST_MANIFEST_BYTES = 4 * 1024 * 1024;
export const MAX_HUMAN_TEST_DOCUMENT_BYTES = 8 * 1024 * 1024;
export const MAX_HUMAN_TEST_DOCUMENTS = 2_000;
export const MAX_HUMAN_TEST_TOTAL_BYTES = 256 * 1024 * 1024;
export const MAX_HUMAN_TEST_OBSERVED_CODE_POINTS = 250_000;
const LANGUAGES = Object.freeze([
  "en", "zh", "es", "fr", "de", "ru", "ja", "pt", "it", "ar",
  "ko", "nl", "hi", "bn", "ur", "tr", "pl", "sv", "fa", "id",
  "vi", "el", "he", "uk", "ro", "cs", "th", "da", "no", "ta"
]);
const FAMILIES = new Set(["literary-corpus", "dialogue-corpus"]);
const RIGHTS_BASES = new Set(["public-domain", "CC0-1.0", "CC-BY-SA-4.0"]);
const USAGE_BOUNDARY = Object.freeze({
  testOnly: true, product: false, training: false, gold: false, redistribution: false
});

function fail(message) { throw new Error("DATA-163 corpus humano de prueba: " + message); }
function isRecord(value) {
  if (typeof value !== "object" || value === null || Array.isArray(value)) return false;
  const prototype = Object.getPrototypeOf(value);
  return prototype === Object.prototype || prototype === null;
}
function requireRecord(value, label) {
  if (!isRecord(value)) throw new TypeError(label + " debe ser un objeto JSON.");
  return value;
}
function requireString(value, label, maximum = 2_000) {
  if (typeof value !== "string" || value.trim() !== value || value.length === 0 ||
      value.length > maximum || /[\u0000-\u001f\u007f]/u.test(value)) {
    throw new TypeError(label + " no es válido.");
  }
  return value;
}
function requireHttpsUrl(value, label) {
  const text = requireString(value, label, 4_096);
  let url;
  try { url = new URL(text); } catch { throw new TypeError(label + " no es una URL válida."); }
  if (url.protocol !== "https:" || !url.hostname) throw new TypeError(label + " debe usar HTTPS.");
  return text;
}
function requireUtcDate(value, label) {
  const text = requireString(value, label, 40);
  if (!/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(?:\.\d{1,3})?Z$/u.test(text) ||
      !Number.isFinite(Date.parse(text))) {
    throw new TypeError(label + " debe ser una fecha ISO-8601 UTC terminada en Z.");
  }
  return text;
}
function requireRightsBasis(value, label) {
  if (!RIGHTS_BASES.has(value)) throw new TypeError(label + " debe ser public-domain, CC0-1.0 o CC-BY-SA-4.0.");
  return value;
}
function sha256(bytes) { return createHash("sha256").update(bytes).digest("hex"); }
function isWithin(root, candidate) {
  const path = relative(root, candidate);
  return path === "" || (path !== ".." && !path.startsWith(".." + sep) && !isAbsolute(path));
}
function requireSafeRelativePath(value, label) {
  const path = requireString(value, label, 1_024);
  if (path.includes("\\") || path.includes(":") || path.startsWith("/") ||
      path.split("/").some(part => part === "" || part === "." || part === "..")) {
    throw new TypeError(label + " debe ser una ruta relativa segura.");
  }
  return path;
}
async function readRegularFile(root, relativePath, label, maxBytes) {
  const safePath = requireSafeRelativePath(relativePath, label);
  const rootReal = await realpath(root);
  const absolute = resolve(rootReal, safePath);
  if (!isWithin(rootReal, absolute)) throw new Error(label + " sale del workspace privado.");
  const info = await lstat(absolute, { bigint: true });
  if (info.isSymbolicLink() || !info.isFile() || info.size <= 0n ||
      info.size > BigInt(maxBytes)) {
    throw new Error(label + " debe ser un archivo regular, no vacío y dentro del límite.");
  }
  const actual = await realpath(absolute);
  if (!isWithin(rootReal, actual)) throw new Error(label + " resuelve fuera del workspace privado.");
  return { bytes: await readFile(actual), byteLength: Number(info.size) };
}
function validateUsageBoundary(value, label) {
  const usage = requireRecord(value, label);
  for (const [key, expected] of Object.entries(USAGE_BOUNDARY)) {
    if (usage[key] !== expected) throw new Error(label + "." + key + " no coincide con el límite test-only.");
  }
}
function validateReview(value, label) {
  const review = requireRecord(value, label);
  if (review.status !== "approved") throw new Error(label + " no está aprobado.");
  requireString(review.reviewerReference, label + ".reviewerReference", 256);
  requireString(review.jurisdictionCode, label + ".jurisdictionCode", 16);
  requireString(review.legalBasis, label + ".legalBasis", 2_000);
  requireHttpsUrl(review.evidenceUrl, label + ".evidenceUrl");
  requireUtcDate(review.reviewedAt, label + ".reviewedAt");
}
function validateResource(value, index, targetCatalog, identities) {
  const label = "resources[" + index + "]";
  const resource = requireRecord(value, label);
  const documentId = requireString(resource.documentId, label + ".documentId", 256);
  const sourceWorkId = requireString(resource.sourceWorkId, label + ".sourceWorkId", 256);
  requireString(resource.author, label + ".author", 512);
  requireString(resource.title, label + ".title", 1_024);
  requireString(resource.sourceProvider, label + ".sourceProvider", 256);
  const baseLanguage = requireString(resource.baseLanguage, label + ".baseLanguage", 8);
  const languageTag = requireString(resource.languageTag, label + ".languageTag", 128);
  if (!LANGUAGES.includes(baseLanguage)) throw new Error(label + ".baseLanguage no pertenece a los 30 idiomas.");
  const target = targetCatalog.targets.find(item =>
    item.baseLanguage === baseLanguage && item.languageTag === languageTag);
  if (!target) throw new Error(label + ".languageTag no pertenece a los 97 tags del catálogo vigente.");
  if (resource.originalLanguageTag !== languageTag) {
    throw new Error(label + " no está escrito originalmente en el tag declarado; no se admiten traducciones.");
  }
  if (!FAMILIES.has(resource.family)) throw new Error(label + ".family debe ser literary-corpus o dialogue-corpus.");
  requireHttpsUrl(resource.sourcePageUrl, label + ".sourcePageUrl");
  requireHttpsUrl(resource.sourceWorkUrl, label + ".sourceWorkUrl");
  requireHttpsUrl(resource.authorshipEvidenceUrl, label + ".authorshipEvidenceUrl");
  if (!Number.isSafeInteger(resource.publicationYear) || resource.publicationYear < 1 ||
      resource.publicationYear > 2026) {
    throw new RangeError(label + ".publicationYear debe ser un año entre 1 y 2026.");
  }
  if (resource.authorDeathYear !== null &&
      (!Number.isSafeInteger(resource.authorDeathYear) || resource.authorDeathYear < 1 ||
       resource.authorDeathYear > 2026)) {
    throw new RangeError(label + ".authorDeathYear debe ser un año o null.");
  }
  const rights = requireRecord(resource.rights, label + ".rights");
  requireRightsBasis(rights.workBasis, label + ".rights.workBasis");
  requireRightsBasis(rights.editionBasis, label + ".rights.editionBasis");
  requireRightsBasis(rights.transcriptionBasis, label + ".rights.transcriptionBasis");
  if (rights.status !== "approved") throw new Error(label + ".rights.status debe estar aprobado.");
  for (const field of ["workStatus", "editionStatus", "transcriptionStatus"]) {
    if (rights[field] !== "approved") throw new Error(label + ".rights." + field + " debe estar aprobado.");
  }
  validateReview(rights, label + ".rights");
  if (rights.transcriptionBasis === "CC-BY-SA-4.0") {
    if (rights.license !== "CC-BY-SA-4.0" ||
        typeof rights.attribution !== "string" || !rights.attribution.trim() ||
        typeof resource.attribution !== "string" || !resource.attribution.trim()) {
      throw new Error(label + " requiere licencia y atribución explícitas para CC BY-SA 4.0.");
    }
  } else if (rights.license !== undefined && rights.license !== rights.transcriptionBasis) {
    throw new Error(label + ".rights.license contradice transcriptionBasis.");
  }

  const authorship = requireRecord(resource.authorship, label + ".authorship");
  if (authorship.status !== "human-authored") throw new Error(label + ".authorship debe acreditar autoría humana.");
  requireHttpsUrl(authorship.evidenceUrl, label + ".authorship.evidenceUrl");
  let variantReviewStatus = "not-applicable";
  if (languageTag !== baseLanguage) {
    const variantReview = requireRecord(resource.variantReview, label + ".variantReview");
    if (variantReview.status === "approved") {
      validateReview(variantReview, label + ".variantReview");
      variantReviewStatus = "approved";
    } else if (variantReview.status === "pending") {
      requireString(variantReview.reason, label + ".variantReview.reason", 2_000);
      requireHttpsUrl(variantReview.evidenceReference, label + ".variantReview.evidenceReference");
      requireUtcDate(variantReview.recordedAt, label + ".variantReview.recordedAt");
      if (resource.sourceLocale !== languageTag) {
        throw new Error(label + " no acredita correspondencia exacta entre sourceLocale y languageTag para revisión pendiente.");
      }
      variantReviewStatus = "pending";
    } else {
      throw new Error(label + ".variantReview.status debe ser pending o approved.");
    }
  } else if (resource.variantReview !== undefined && resource.variantReview !== null) {
    throw new Error(label + " no puede declarar variantReview cuando el tag coincide con la base.");
  }
  validateUsageBoundary(resource.usage, label + ".usage");
  const retrieval = requireRecord(resource.retrieval, label + ".retrieval");
  requireUtcDate(retrieval.retrievedAt, label + ".retrieval.retrievedAt");
  const relativePath = requireSafeRelativePath(retrieval.relativePath, label + ".retrieval.relativePath");
  if (relativePath === "manifest.json") throw new Error(label + ".retrieval.relativePath no puede apuntar al manifiesto.");
  if (!Number.isSafeInteger(retrieval.byteLength) || retrieval.byteLength < 1 ||
      retrieval.byteLength > MAX_HUMAN_TEST_DOCUMENT_BYTES) {
    throw new RangeError(label + ".retrieval.byteLength está fuera del límite.");
  }
  if (typeof retrieval.sha256 !== "string" || !/^[a-f0-9]{64}$/iu.test(retrieval.sha256)) {
    throw new TypeError(label + ".retrieval.sha256 debe ser SHA-256 hexadecimal.");
  }
  let sourceArtifact = null;
  if (resource.acquisitionTrace?.sourceRelativePath !== undefined) {
    const trace = requireRecord(resource.acquisitionTrace, label + ".acquisitionTrace");
    const sourceRelativePath = requireSafeRelativePath(
      trace.sourceRelativePath, label + ".acquisitionTrace.sourceRelativePath"
    );
    if (sourceRelativePath === "manifest.json" || sourceRelativePath === relativePath) {
      throw new Error(label + " no puede apuntar el original y el derivado al mismo archivo.");
    }
    if (!Number.isSafeInteger(trace.sourceByteLength) || trace.sourceByteLength < 1 ||
        trace.sourceByteLength > MAX_HUMAN_TEST_DOCUMENT_BYTES) {
      throw new RangeError(label + ".acquisitionTrace.sourceByteLength está fuera del límite.");
    }
    if (typeof trace.sourceRelativeSha256 !== "string" ||
        !/^[a-f0-9]{64}$/iu.test(trace.sourceRelativeSha256)) {
      throw new TypeError(label + ".acquisitionTrace.sourceRelativeSha256 debe ser SHA-256 hexadecimal.");
    }
    const sourceGitBlobSha1 = trace.sourceGitBlobSha1 ?? null;
    const expectedGitBlobSha1 = trace.expectedGitBlobSha1 ?? null;
    if ((sourceGitBlobSha1 === null) !== (expectedGitBlobSha1 === null) ||
        (sourceGitBlobSha1 !== null &&
          (!/^[a-f0-9]{40}$/iu.test(sourceGitBlobSha1) ||
           !/^[a-f0-9]{40}$/iu.test(expectedGitBlobSha1) ||
           sourceGitBlobSha1.toLowerCase() !== expectedGitBlobSha1.toLowerCase()))) {
      throw new TypeError(label + ".acquisitionTrace Git blob SHA-1 debe estar completo y coincidir con el pin.");
    }
    sourceArtifact = Object.freeze({
      relativePath: sourceRelativePath,
      expectedByteLength: trace.sourceByteLength,
      expectedSha256: trace.sourceRelativeSha256.toLowerCase(),
      sourceGitBlobSha1: sourceGitBlobSha1?.toLowerCase() ?? null,
      expectedGitBlobSha1: expectedGitBlobSha1?.toLowerCase() ?? null
    });
  }
  for (const [key, id] of [["documentId", documentId], ["sourceWorkId", sourceWorkId]]) {
    if (identities[key].has(id)) throw new Error("Identificador duplicado " + key + " en " + label + ".");
    identities[key].add(id);
  }
  return Object.freeze({
    documentId, sourceWorkId, baseLanguage, languageTag, family: resource.family,
    relativePath, expectedByteLength: retrieval.byteLength,
    expectedSha256: retrieval.sha256.toLowerCase(),
    sourceArtifact,
    variantReviewStatus,
    sourceLocale: resource.sourceLocale ?? null
  });
}
const WARNING_CATEGORIES = Object.freeze([
  ["script-observation-limits", /^La escritura se clasifica/u],
  ["point-unit-vs-word-limit", /^Cada observación es un punto de código/u],
  ["direction-heuristic-limit", /^La dirección fuerte es una señal aproximada/u],
  ["language-profile-limit", /^El ajuste de escritura contrasta/u],
  ["indic-orthographic-marks", /^Se observaron .* marcas ortográficas índicas/u],
  ["indic-unattached-marks", /^Hay marcas índicas sin letra base/u],
  ["rtl-orthographic-marks", /^Se observaron .* marcas ortográficas candidatas RTL/u],
  ["rtl-unattached-marks", /^Hay marcas ortográficas RTL sin letra base/u],
  ["mixed-script-units", /^Se detectaron .* unidades ortográficas con letras de varias escrituras/u],
  ["orthographic-evidence-partial", /^La evidencia ortográfica solo cubre el prefijo/u],
  ["orthographic-mark-not-observed", /^No se observaron marcadores ortográficos candidatos/u],
  ["language-fit-mismatch", /^La escritura o dirección observada no coincide/u],
  ["language-fit-mixed", /^Se observan escrituras o direcciones mixtas/u],
  ["language-fit-unverifiable", /^El texto no contiene letras suficientes/u],
  ["language-fit-partial", /^El perfil de escritura no pudo contrastarse/u],
  ["malformed-utf16", /^Se encontraron unidades sustitutas UTF-16 aisladas/u],
  ["unclassified-script-ranges", /^Hay puntos de código fuera de los rangos de escritura/u]
]);

function classifyObservationWarning(warning) {
  if (typeof warning !== "string") return "other-layer-warning";
  for (const [category, pattern] of WARNING_CATEGORIES) {
    if (pattern.test(warning)) return category;
  }
  return "other-layer-warning";
}

const SCRIPT_COUNT_KEYS = Object.freeze([
  "latin", "greek", "cyrillic", "han", "hiragana", "katakana", "hangul",
  "arabic", "hebrew", "devanagari", "bengali", "thai", "tamil",
  "common", "inherited", "other"
]);

function createLanguageAccumulator(language) {
  return {
    baseLanguage: language, documentCount: 0, literaryDocumentCount: 0,
    dialogueDocumentCount: 0, completeDocumentCount: 0, partialDocumentCount: 0,
    processedTextUnits: 0, codePoints: 0,
    scriptCodePointCounts: Object.fromEntries(SCRIPT_COUNT_KEYS.map(key => [key, 0])),
    languageFitStatusCounts: { consistent: 0, mixed: 0, mismatch: 0, unverifiable: 0, partial: 0 }
  };
}
function splitTextAtGraphemeBoundaries(text, maxCodePoints = MAX_HUMAN_TEST_OBSERVED_CODE_POINTS) {
  if (typeof text !== "string" || !Number.isSafeInteger(maxCodePoints) ||
      maxCodePoints < 1 || maxCodePoints > MAX_HUMAN_TEST_OBSERVED_CODE_POINTS) {
    throw new TypeError("El texto y el presupuesto de segmentación deben ser válidos.");
  }
  if (typeof Intl.Segmenter !== "function") {
    throw new Error("El runtime no dispone de Intl.Segmenter para preservar límites de grafema.");
  }
  const segmenter = new Intl.Segmenter("und", { granularity: "grapheme" });
  const chunks = [];
  let chunkStart = 0;
  let chunkCodePoints = 0;
  for (const segment of segmenter.segment(text)) {
    const segmentCodePoints = Array.from(segment.segment).length;
    if (segmentCodePoints > maxCodePoints) {
      throw new RangeError("Una unidad de grafema supera el presupuesto máximo de observación.");
    }
    if (chunkCodePoints > 0 && chunkCodePoints + segmentCodePoints > maxCodePoints) {
      chunks.push(text.slice(chunkStart, segment.index));
      chunkStart = segment.index;
      chunkCodePoints = 0;
    }
    chunkCodePoints += segmentCodePoints;
  }
  if (chunkStart < text.length || chunks.length === 0) {
    chunks.push(text.slice(chunkStart));
  }
  return Object.freeze(chunks);
}

function combineLanguageFitStatuses(statuses) {
  if (statuses.includes("mismatch")) return "mismatch";
  if (statuses.includes("mixed")) return "mixed";
  if (statuses.includes("partial")) return "partial";
  if (statuses.includes("unverifiable")) return "unverifiable";
  return "consistent";
}

function createTagAccumulator(baseLanguage, languageTag) {
  return {
    baseLanguage, languageTag, documentCount: 0, literaryDocumentCount: 0,
    dialogueDocumentCount: 0, completeDocumentCount: 0, partialDocumentCount: 0
  };
}

export async function auditHumanTestCorpus({ workspace = DEFAULT_HUMAN_TEST_WORKSPACE, catalogPath } = {}) {
  const workspacePath = resolve(workspace);
  const workspaceInfo = await lstat(workspacePath, { bigint: true });
  if (workspaceInfo.isSymbolicLink() || !workspaceInfo.isDirectory()) {
    throw new Error("workspace debe ser un directorio privado real, no simbólico.");
  }
  const workspaceReal = await realpath(workspacePath);
  const manifestFile = await readRegularFile(workspaceReal, "manifest.json", "manifest.json", MAX_HUMAN_TEST_MANIFEST_BYTES);
  let manifest;
  try {
    manifest = JSON.parse(new TextDecoder("utf-8", { fatal: true }).decode(manifestFile.bytes));
  } catch {
    throw new Error("manifest.json no contiene JSON UTF-8 válido.");
  }
  if (!isRecord(manifest) || manifest.schemaVersion !== "1.0.0" ||
      !["AREA2-HUMAN-PD-CC0-TEST-CORPUS", "AREA2-HUMAN-AUTHORIZED-TEST-CORPUS"].includes(manifest.corpusId) ||
      manifest.purpose !== "internal-tests-only" ||
      manifest.rightsScope !== "per-work-edition-transcription-and-jurisdiction" ||
      !Array.isArray(manifest.resources) || manifest.resources.length === 0 ||
      manifest.resources.length > MAX_HUMAN_TEST_DOCUMENTS) {
    throw new Error("manifest.json no cumple el contrato DATA-163 de corpus privado test-only.");
  }
  validateUsageBoundary(manifest.usage, "manifest.usage");
  const targetCatalog = await loadArea2SourceCorpusTargetCatalog(catalogPath);
  const identities = { documentId: new Set(), sourceWorkId: new Set(), sha256: new Set() };
  const resources = manifest.resources.map((resource, index) =>
    validateResource(resource, index, targetCatalog, identities));
  const languages = new Map(LANGUAGES.map(language => [language, createLanguageAccumulator(language)]));
  const tags = new Map(targetCatalog.targets.map(item => [
    item.languageTag, createTagAccumulator(item.baseLanguage, item.languageTag)
  ]));
  let totalBytes = manifestFile.byteLength;
  let totalTextUnits = 0;
  let totalCodePoints = 0;
  let totalWarnings = 0;
  const warningCategoryCounts = Object.create(null);
  const warningLayerCounts = Object.create(null);
  let totalOmissions = 0;
  let completeDocumentCount = 0;
  let partialDocumentCount = 0;
  let chunkedDocumentCount = 0;
  let observationChunkCount = 0;
  let chunkBoundaryCount = 0;
  let sourceArtifactCount = 0;
  let sourceArtifactBytes = 0;

  for (const resource of resources) {
    const file = await readRegularFile(workspaceReal, resource.relativePath, resource.documentId,
      MAX_HUMAN_TEST_DOCUMENT_BYTES);
    totalBytes += file.byteLength;
    if (totalBytes > MAX_HUMAN_TEST_TOTAL_BYTES) throw new RangeError("El corpus supera el límite agregado de 256 MiB.");
    if (file.byteLength !== resource.expectedByteLength) throw new Error("byteLength no coincide para un documento.");
    const actualHash = sha256(file.bytes);
    if (actualHash !== resource.expectedSha256) throw new Error("SHA-256 no coincide para un documento.");
    if (resource.sourceArtifact) {
      const sourceFile = await readRegularFile(
        workspaceReal, resource.sourceArtifact.relativePath,
        resource.documentId + " (fuente original)", MAX_HUMAN_TEST_DOCUMENT_BYTES
      );
      totalBytes += sourceFile.byteLength;
      if (totalBytes > MAX_HUMAN_TEST_TOTAL_BYTES) {
        throw new RangeError("El corpus supera el límite agregado de 256 MiB.");
      }
      if (sourceFile.byteLength !== resource.sourceArtifact.expectedByteLength) {
        throw new Error("byteLength no coincide para el artefacto original.");
      }
      if (sha256(sourceFile.bytes) !== resource.sourceArtifact.expectedSha256) {
        throw new Error("SHA-256 no coincide para el artefacto original.");
      }
      if (resource.sourceArtifact.sourceGitBlobSha1 !== null) {
        const header = Buffer.from("blob " + String(sourceFile.byteLength) + "\0", "utf8");
        const gitBlob = createHash("sha1").update(header).update(sourceFile.bytes).digest("hex");
        if (gitBlob !== resource.sourceArtifact.expectedGitBlobSha1) {
          throw new Error("Git blob SHA-1 no coincide con el pin del artefacto original.");
        }
      }
      sourceArtifactCount += 1;
      sourceArtifactBytes += sourceFile.byteLength;
    }
    if (identities.sha256.has(actualHash)) throw new Error("El corpus repite contenido exacto con más de un registro.");
    identities.sha256.add(actualHash);
    let text;
    try { text = new TextDecoder("utf-8", { fatal: true }).decode(file.bytes); }
    catch { throw new Error("Un documento no contiene UTF-8 válido."); }
    if (text.startsWith("\uFEFF") || text.trim().length === 0) throw new Error("Un documento contiene BOM o está vacío.");

    const chunks = splitTextAtGraphemeBoundaries(text);
    if (chunks.length > 1) {
      chunkedDocumentCount += 1;
      chunkBoundaryCount += chunks.length - 1;
    }
    observationChunkCount += chunks.length;

    const language = languages.get(resource.baseLanguage);
    const tag = tags.get(resource.languageTag);
    if (!language || !tag) throw new Error("El catálogo cambió durante la auditoría.");
    language.documentCount += 1;
    tag.documentCount += 1;
    if (resource.family === "literary-corpus") {
      language.literaryDocumentCount += 1;
      tag.literaryDocumentCount += 1;
    } else {
      language.dialogueDocumentCount += 1;
      tag.dialogueDocumentCount += 1;
    }

    let documentComplete = true;
    const documentLanguageFitStatuses = [];
    for (let chunkIndex = 0; chunkIndex < chunks.length; chunkIndex += 1) {
      const observation = observeNarrativeSourceSurface({
        projectId: "area2-human-test-corpus",
        documentId: resource.documentId + ":part-" + String(chunkIndex + 1),
        revision: 0,
        language: resource.baseLanguage,
        text: chunks[chunkIndex],
        sourceFormat: "txt"
      }, { maxCodePoints: MAX_HUMAN_TEST_OBSERVED_CODE_POINTS });
      if (observation.status !== "complete") documentComplete = false;
      documentLanguageFitStatuses.push(observation.languageFit.status);

      language.processedTextUnits += observation.processedTextUnits;
      language.codePoints += observation.counts.codePoints;
      for (const key of SCRIPT_COUNT_KEYS) {
        const count = observation.counts.scripts[key] ?? 0;
        if (!Number.isSafeInteger(count) || count < 0) {
          throw new Error("El observador devolvió un conteo de escritura inválido.");
        }
        language.scriptCodePointCounts[key] += count;
      }
      totalTextUnits += observation.processedTextUnits;
      totalCodePoints += observation.counts.codePoints;
      totalWarnings += observation.warnings.length;
      for (const warning of observation.warnings) {
        const category = classifyObservationWarning(warning);
        warningCategoryCounts[category] = (warningCategoryCounts[category] ?? 0) + 1;
      }
      for (const [layer, count] of Object.entries(observation.warningLayerCounts)) {
        if (!Number.isSafeInteger(count) || count < 0) {
          throw new Error("El observador devolvió un contador de advertencias por capa inválido.");
        }
        warningLayerCounts[layer] = (warningLayerCounts[layer] ?? 0) + count;
      }
      totalOmissions += observation.omissions.length;
    }

    const combinedLanguageFit = combineLanguageFitStatuses(documentLanguageFitStatuses);
    language.languageFitStatusCounts[combinedLanguageFit] += 1;
    if (documentComplete) {
      language.completeDocumentCount += 1;
      tag.completeDocumentCount += 1;
      completeDocumentCount += 1;
    } else {
      language.partialDocumentCount += 1;
      tag.partialDocumentCount += 1;
      partialDocumentCount += 1;
    }
  }

  const languageProgress = [...languages.values()].map(item => Object.freeze({
    ...item,
    scriptCodePointCounts: Object.freeze({ ...item.scriptCodePointCounts }),
    languageFitStatusCounts: Object.freeze({ ...item.languageFitStatusCounts })
  }));
  const tagProgress = [...tags.values()];
  const representedLanguages = languageProgress.filter(item => item.documentCount > 0).length;
  const representedTags = tagProgress.filter(item => item.documentCount > 0).length;
  const pendingRegionalVariantReviewDocumentCount = resources.filter(item =>
    item.languageTag !== item.baseLanguage && item.variantReviewStatus === "pending").length;
  const approvedRegionalVariantReviewDocumentCount = resources.filter(item =>
    item.languageTag !== item.baseLanguage && item.variantReviewStatus === "approved").length;
  const exactRegionalSourceLocaleMatchDocumentCount = resources.filter(item =>
    item.languageTag !== item.baseLanguage && item.sourceLocale === item.languageTag).length;
  const byFamily = {
    "literary-corpus": resources.filter(item => item.family === "literary-corpus").length,
    "dialogue-corpus": resources.filter(item => item.family === "dialogue-corpus").length
  };
  return Object.freeze({
    schemaVersion: "1.0.0",
    reportId: "AREA2-DATA163-HUMAN-PD-CC0-TEST-CORPUS-AUDIT",
    auditStatus: "passed",
    coverageStatus: representedLanguages === 30 ? "30-base-languages-represented" : "incomplete",
    resourceCount: resources.length,
    distinctTextCount: identities.sha256.size,
    baseLanguageCount: 30,
    representedBaseLanguageCount: representedLanguages,
    targetTagCount: 97,
    representedTargetTagCount: representedTags,
    allBaseLanguagesRepresented: representedLanguages === 30,
    allTargetTagsRepresented: representedTags === 97,
    exactRegionalSourceLocaleMatchDocumentCount,
    pendingRegionalVariantReviewDocumentCount,
    approvedRegionalVariantReviewDocumentCount,
    regionalVariantReviewPolicy: "source-locale-match-is-not-human-dialect-approval",
    completeDocumentCount,
    partialDocumentCount,
    processedTextUnits: totalTextUnits,
    observedCodePoints: totalCodePoints,
    warningCount: totalWarnings,
    warningCategoryCounts: Object.freeze(Object.fromEntries(
      Object.entries(warningCategoryCounts).sort(([a], [b]) => a.localeCompare(b))
    )),
    warningCategoryPolicy: "stable-categories-no-source-warning-text",
    warningLayerCounts: Object.freeze(Object.fromEntries(
      Object.entries(warningLayerCounts).sort(([a], [b]) => a.localeCompare(b))
    )),
    warningLayerPolicy: "per-observation-layer-counts-no-warning-text",
    scriptCountPolicy: "per-codepoint-script-counts-no-source-text",
    maxObservedCodePointsPerChunk: MAX_HUMAN_TEST_OBSERVED_CODE_POINTS,
    chunkedDocumentCount,
    observationChunkCount,
    chunkBoundaryCount,
    sourceArtifactCount,
    sourceArtifactBytes,
    sourceArtifactIntegrityPolicy: "original-artifacts-read-and-checked-by-byte-length-sha256-and-optional-git-blob-sha1",
    documentChunkingPolicy: "Intl.Segmenter-grapheme-boundaries; aggregate-observations-per-source-document",
    omissionCount: totalOmissions,
    totalPrivateBytes: totalBytes,
    byFamily,
    languageProgress,
    tagProgress,
    privacy: {
      sourceTextIncluded: false, titlesIncluded: false, authorNamesIncluded: false,
      sourceUrlsIncluded: false, documentIdsIncluded: false, sourceHashesIncluded: false,
      privatePathsIncluded: false
    },
    rightsAssurance: "per-resource-review-declared-not-cryptographically-authenticated",
    usage: {
      purpose: "internal-tests-only", productUse: false, trainingUse: false,
      goldUse: false, redistribution: false, data30Admission: false,
      data30GateEffect: "none", gData30Effect: "none", gExtract30Effect: "none",
      comprehension30: "VALIDATION_ONLY"
    }
  });
}

function parseArguments(argv) {
  let help = false;
  for (const flag of argv) {
    if (flag === "--help" || flag === "-h") {
      help = true;
      continue;
    }
    throw new Error("Opción no reconocida: " + flag +
      ". El comando de producción solo puede leer 2/.private-human-test-corpus/.");
  }
  return { help };
}
export async function main(argv = process.argv.slice(2)) {
  const args = parseArguments(argv);
  if (args.help) {
    process.stdout.write(
      "DATA-163 — auditor de corpus humano PD/CC0 autorizado para pruebas y validación.\\n" +
      "npm --prefix 2 run audit:human-test-corpus\\n" +
      "Se admiten solo recursos con manifiesto y derechos revisados por obra, edición, transcripción y jurisdicción.\\n"
    );
    return 0;
  }
  const report = await auditHumanTestCorpus({ workspace: DEFAULT_HUMAN_TEST_WORKSPACE });
  process.stdout.write(JSON.stringify(report, null, 2) + "\\n");
  return 0;
}
if (process.argv[1] && import.meta.url === pathToFileURL(resolve(process.argv[1])).href) {
  main().then(code => { process.exitCode = code; }).catch(error => {
    process.stderr.write((error instanceof Error ? error.message : "Error desconocido.") + "\\n");
    process.exitCode = 1;
  });
}
