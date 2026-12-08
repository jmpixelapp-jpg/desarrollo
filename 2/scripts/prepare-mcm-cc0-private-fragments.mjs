#!/usr/bin/env node
import { createHash } from "node:crypto";
import { readFile, writeFile, mkdir } from "node:fs/promises";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), "..", "..");
const DEFAULT_MANIFEST = resolve(ROOT, "2/data/external-training-sources/mcm-cc0-pt-base-v1.json");
const ALLOWED = new Set(["CC0-1.0", "PUBLIC-DOMAIN"]);
const REQUIRED = ["download", "storage", "processing", "training", "evaluation", "commercialUse"];
const RETRIEVED_AT = "2026-12-08T00:00:00.000Z";

export function gitBlobSha(bytes) {
  const value = Buffer.isBuffer(bytes) ? bytes : Buffer.from(bytes);
  return createHash("sha1").update(`blob ${value.length}\0`).update(value).digest("hex");
}

export function sha256(bytes) {
  return createHash("sha256").update(bytes).digest("hex");
}

function safeId(value) {
  return typeof value === "string" && /^[a-z0-9][a-z0-9._-]{1,127}$/u.test(value);
}

function decodeUtf8(bytes, label) {
  try {
    return new TextDecoder("utf-8", { fatal: true }).decode(bytes);
  } catch {
    throw new Error(`UTF-8 inválido en ${label}.`);
  }
}

function rawUrl(repository, commit, path) {
  const encoded = path.split("/").map(segment => encodeURIComponent(segment)).join("/");
  return `https://raw.githubusercontent.com/${repository}/${commit}/${encoded}`;
}

async function fetchBytes(fetchImpl, url, label) {
  const response = await fetchImpl(url, { headers: { "User-Agent": "COMPRENSION-30-private-corpus-intake" } });
  if (!response?.ok) throw new Error(`No se pudo obtener ${label}: HTTP ${response?.status ?? "unknown"}.`);
  return Buffer.from(await response.arrayBuffer());
}

function stripYamlFrontMatter(text) {
  const normalized = text.replace(/^\uFEFF/u, "");
  const match = normalized.match(/^---\r?\n[\s\S]*?\r?\n---\r?\n/u);
  if (!match) throw new Error("El archivo MCM no contiene frontmatter YAML delimitado; adquisición bloqueada.");
  return normalized.slice(match[0].length);
}

export function extractNarrativeBody(text, policy) {
  let body = stripYamlFrontMatter(text);
  if (policy === "strip-yaml-frontmatter-and-all-content-before-first-chapter-heading") {
    const patterns = [
      /^#{1,3}\s*(?:CAP[IÍ]TULO|CHAPTER)\s+(?:I|1|PRIMEIRO|PRIMEIRA)\b[^\r\n]*$/imu,
      /^#{1,3}\s*(?:I|1)\s*$/imu,
      /^(?:CAP[IÍ]TULO|CHAPTER)\s+(?:I|1|PRIMEIRO|PRIMEIRA)\b[^\r\n]*$/imu,
      /^I\s*$/mu
    ];
    let first = -1;
    for (const pattern of patterns) {
      const match = pattern.exec(body);
      if (match && (first < 0 || match.index < first)) first = match.index;
    }
    if (first < 0) throw new Error("No se encontró el primer encabezado de capítulo; no se utilizará el prefacio/biografía.");
    body = body.slice(first);
  } else if (policy !== "strip-yaml-frontmatter-only") {
    throw new Error(`Política de frontmatter no admitida: ${policy}`);
  }
  return body.replace(/\r\n?/gu, "\n").normalize("NFC").trim();
}

function verifyRights(work) {
  if (work.workStatus !== "approved-for-private-training" || work.rightsJurisdiction !== "Brazil" ||
      !Number.isInteger(work.authorDeathYear) || work.authorDeathYear > 1955 ||
      !Number.isInteger(work.originalPublicationYear) || work.originalPublicationYear > work.authorDeathYear ||
      !Number.isInteger(work.sourceEditionYear) || work.sourceEditionYear > 1928 ||
      work.textLicenseId !== "CC0-1.0" || !Array.isArray(work.rightsLayers) ||
      !work.rightsLayers.some(layer => layer.layer === "text") ||
      !work.rightsLayers.some(layer => layer.layer === "underlying-work") ||
      !work.rightsLayers.some(layer => ["edition", "translation", "transcription"].includes(layer.layer)) ||
      work.rightsLayers.some(layer => layer.layer === "annotation" || !ALLOWED.has(layer.licenseId))) {
    throw new Error(`Gate de derechos por obra fallido: ${work.workId}`);
  }
  for (const layer of work.rightsLayers) {
    const review = layer.rightsReview;
    if (!review || review.status !== "approved" || review.jurisdiction !== "Brazil" ||
        !safeId(review.reviewerReference) || !review.reviewedAt || !review.method ||
        !/^https:\/\//u.test(review.evidenceUrl ?? "") ||
        REQUIRED.some(permission => layer.permissions?.[permission] !== true)) {
      throw new Error(`Capa sin revisión/licencia/permisos completos: ${work.workId}/${layer.layer}`);
    }
  }
  if (!safeId(work.workId) || !safeId(work.sourceRecordId) ||
      !/^([a-f0-9]{40})$/u.test(work.sourceBlobSha ?? "") ||
      !/^https:\/\//u.test(work.sourceUrl ?? "") ||
      !Number.isInteger(work.expectedWordCount) || work.expectedWordCount < 1000 ||
      !["train", "test"].includes(work.split) ||
      !(work.baseLanguage === "pt" && work.baseVariant === work.sourceLocale && work.sourceLocale === "pt-BR")) {
    throw new Error(`Metadatos de admisión inválidos: ${work.workId}`);
  }
  if (work.optional !== true && work.frontMatterPolicy !== "strip-yaml-frontmatter-only" &&
      work.frontMatterPolicy !== "strip-yaml-frontmatter-and-all-content-before-first-chapter-heading") {
    throw new Error(`Política de extracción no admitida: ${work.workId}`);
  }
}

function verifyManifestEntry(entry, work) {
  if (!entry || entry.path !== work.sourcePath || entry.locale !== work.sourceLocale ||
      entry.title !== work.title || entry.author !== work.author ||
      Number(entry.year) !== work.originalPublicationYear ||
      Number(entry.wordCount) !== work.expectedWordCount ||
      entry.license !== "Public domain in the United States") {
    throw new Error(`El manifiesto MCM no coincide con el registro de derechos: ${work.workId}`);
  }
  if (work.sourceEditionYear !== work.originalPublicationYear &&
      !String(entry.year_note ?? "").includes(String(work.sourceEditionYear))) {
    throw new Error(`La nota de edición no confirma el año fijado: ${work.workId}`);
  }
  for (const phrase of work.expectedSourceNoteContains ?? []) {
    if (!String(entry.source_note ?? "").toLowerCase().includes(String(phrase).toLowerCase())) {
      throw new Error(`La nota de transcripción no confirma la revisión de capas: ${work.workId}`);
    }
  }
  for (const phrase of work.expectedYearNoteContains ?? []) {
    if (!String(entry.year_note ?? "").toLowerCase().includes(String(phrase).toLowerCase())) {
      throw new Error(`La nota de edición/front matter no confirma la exclusión prevista: ${work.workId}`);
    }
  }
  if (work.sourcePath.startsWith("books/sw/") || work.sourcePath.startsWith("books/bo/")) {
    throw new Error(`Excepción CC BY de MCM no admisible: ${work.sourcePath}`);
  }
}

function buildRecord(config, work, body, bodySha) {
  const rightsManifest = {
    provider: config.sourceRepository,
    title: work.title,
    authorOrRightsholder: work.author,
    sourceUrl: work.sourceUrl,
    release: config.sourceCommit,
    retrievedAt: RETRIEVED_AT,
    checksumSha256: bodySha,
    sourceBlobSha: work.sourceBlobSha,
    textLicenseId: work.textLicenseId,
    annotationLicenseId: work.textLicenseId,
    jurisdiction: work.rightsJurisdiction,
    permissions: { download: true, storage: true, processing: true, training: true, evaluation: true, commercialUse: true, redistribution: false },
    rightsLayers: work.rightsLayers,
    attributionRequired: false,
    attributionText: "CC0/public-domain source; attribution is not legally required. Provenance retained for audit.",
    retention: "private-runner-temporary-only",
    accessControl: "self-hosted-private-runner-only",
    privacyReview: work.privacyReview,
    sourceLocale: work.sourceLocale,
    baseLanguageNormalization: { language: work.baseLanguage, variant: work.baseVariant, regionalCompetenceClaimed: false },
    frontMatterPolicy: work.frontMatterPolicy
  };
  return {
    sourceId: config.datasetId,
    sourceRecordId: work.sourceRecordId,
    title: work.title,
    creator: work.author,
    sourceUrl: work.sourceUrl,
    release: config.sourceCommit,
    licenseId: work.textLicenseId,
    rightsEvidenceUrl: config.sourceContentLicenseEvidence,
    jurisdiction: work.rightsJurisdiction,
    textSha256: bodySha,
    language: work.baseLanguage,
    variant: work.baseVariant,
    languageTagWasExplicit: true,
    speakerMetadataIncluded: false,
    audioIncluded: false,
    workId: work.workId,
    continuity: { continuityId: work.workId, sequenceIndex: 0, sequenceOffset: 0 },
    fragmentationMode: work.fragmentationMode,
    maxSpansPerRecord: work.maxSpansPerRecord,
    rightsManifest,
    text: body
  };
}

export async function prepareMcmCc0PrivateFragments({
  manifest,
  manifestPath = DEFAULT_MANIFEST,
  outputFragmentsPath,
  outputSequenceManifestPath,
  fetchImpl = globalThis.fetch
} = {}) {
  if (!outputFragmentsPath || !outputSequenceManifestPath || typeof fetchImpl !== "function") {
    throw new Error("Se requieren rutas privadas de salida y fetch.");
  }
  const config = manifest ?? JSON.parse(await readFile(manifestPath, "utf8"));
  if (config.sourceRepository !== "tideswellgroup/multilingual-classics-markdown" ||
      config.sourceCommit !== "9b46e42725b2a7409d057eed93498682a3801099" ||
      config.datasetId !== "mcm-cc0-pt-base-v1" || !Array.isArray(config.works)) {
    throw new Error("La fuente no coincide con el release MCM CC0 fijado.");
  }

  // Verify pinned metadata and the repository content license before fetching any book text.
  const manifestBytes = await fetchBytes(fetchImpl, rawUrl(config.sourceRepository, config.sourceCommit, config.sourceManifestPath), "manifest MCM");
  if (gitBlobSha(manifestBytes) !== config.sourceManifestBlobSha) throw new Error("SHA Git del manifest MCM no coincide.");
  const licenseBytes = await fetchBytes(fetchImpl, rawUrl(config.sourceRepository, config.sourceCommit, config.sourceContentLicensePath), "licencia MCM");
  if (gitBlobSha(licenseBytes) !== config.sourceContentLicenseBlobSha) throw new Error("SHA Git de LICENSE-CONTENT MCM no coincide.");
  const licenseText = decodeUtf8(licenseBytes, "LICENSE-CONTENT.md");
  if (!/CC0\s*1\.0/iu.test(licenseText)) throw new Error("La licencia de contenido MCM no confirma CC0 1.0.");

  const sourceManifest = JSON.parse(decodeUtf8(manifestBytes, "manifest.json"));
  for (const work of config.works) {
    verifyRights(work);
    verifyManifestEntry(sourceManifest.books?.find(entry => entry.path === work.sourcePath), work);
  }

  const records = [];
  const assignments = [];
  const privacyReviews = [];
  const skippedOptionalWorks = [];
  for (const work of config.works) {
    try {
      const bytes = await fetchBytes(fetchImpl, rawUrl(config.sourceRepository, config.sourceCommit, work.sourcePath), work.workId);
      if (gitBlobSha(bytes) !== work.sourceBlobSha) throw new Error(`SHA Git del texto no coincide: ${work.workId}`);
      const sourceText = decodeUtf8(bytes, work.workId);
      const body = extractNarrativeBody(sourceText, work.frontMatterPolicy);
      const words = body.match(/[\p{L}\p{N}]+/gu)?.length ?? 0;
      if (words < Math.floor(work.expectedWordCount * 0.45)) throw new Error(`El cuerpo extraído es demasiado corto: ${work.workId}`);
      const bodySha = sha256(Buffer.from(body, "utf8"));
      records.push(buildRecord(config, work, body, bodySha));
      assignments.push({ sourceRecordId: work.sourceRecordId, workId: work.workId, sequenceIndex: 0, sequenceOffset: 0, split: work.split });
      privacyReviews.push({
        workId: work.workId,
        status: "approved",
        reviewerReference: work.privacyReview.reviewerReference,
        reviewedAt: work.privacyReview.reviewedAt,
        method: work.privacyReview.method,
        evidenceUrl: work.privacyReview.evidenceUrl
      });
    } catch (error) {
      if (work.optional === true) {
        skippedOptionalWorks.push({ workId: work.workId, reason: String(error.message ?? error) });
        continue;
      }
      throw error;
    }
  }
  if (!records.some(record => assignments.find(item => item.workId === record.workId)?.split === "train") ||
      !records.some(record => assignments.find(item => item.workId === record.workId)?.split === "test") ||
      new Set(records.map(record => record.workId)).size < 2) {
    throw new Error("El paquete requiere obras distintas en train y test; no se usará el mismo texto entre particiones.");
  }

  const sequenceManifest = {
    schemaVersion: "1.0.0",
    datasetId: "data30-reviewed-narrative",
    datasetVersion: config.datasetId,
    retrievedAt: RETRIEVED_AT,
    records: assignments,
    privacyReviews
  };
  await mkdir(dirname(resolve(outputFragmentsPath)), { recursive: true });
  await mkdir(dirname(resolve(outputSequenceManifestPath)), { recursive: true });
  await writeFile(outputFragmentsPath, records.map(record => JSON.stringify(record)).join("\n") + "\n", { mode: 0o600 });
  await writeFile(outputSequenceManifestPath, JSON.stringify(sequenceManifest, null, 2) + "\n", { mode: 0o600 });
  return {
    datasetId: config.datasetId,
    sourceCommit: config.sourceCommit,
    worksIncluded: records.length,
    worksSkipped: skippedOptionalWorks,
    splits: Object.fromEntries(["train", "test"].map(split => [split, assignments.filter(item => item.split === split).length])),
    words: records.reduce((sum, record) => sum + (record.text.match(/[\p{L}\p{N}]+/gu)?.length ?? 0), 0),
    rawTextPersistedInRepository: false,
    outputFilesArePrivateRunnerTemporary: true
  };
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const [outputFragmentsPath, outputSequenceManifestPath] = process.argv.slice(2);
  if (!outputFragmentsPath || !outputSequenceManifestPath) {
    throw new Error("Uso: node 2/scripts/prepare-mcm-cc0-private-fragments.mjs <fragments.jsonl> <sequence-manifest.json>");
  }
  const summary = await prepareMcmCc0PrivateFragments({ outputFragmentsPath, outputSequenceManifestPath });
  process.stdout.write(JSON.stringify(summary) + "\n");
}
