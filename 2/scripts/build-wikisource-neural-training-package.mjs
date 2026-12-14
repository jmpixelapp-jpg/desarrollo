#!/usr/bin/env node
/**
 * DATA-30: convert only the exact, pinned Wikisource pages prepared by DATA-148
 * into the existing rights-reviewed neural training package contract.
 * Labels are deterministic weak signals from project code, never human gold.
 */
import { createHash } from "node:crypto";
import { access, readFile, writeFile, mkdir, readdir } from "node:fs/promises";
import { basename, dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { hasNarrativeWeakSignal, NARRATIVE_NEURAL_WEAK_SUPERVISION_TASKS } from "../../3/dist/narrative-neural-corpus-supervision.js";
import { validateNarrativeNeuralRightsReviewedExternalPackage } from "../../3/dist/narrative-neural-external-package.js";

const HERE = dirname(fileURLToPath(import.meta.url));
const TASKS = NARRATIVE_NEURAL_WEAK_SUPERVISION_TASKS;
const SOURCE_ID = "wikimedia-wikisource";
const LEGACY_WORKFLOW_DATASET_VERSION = "2026-12-09-multilingual-wikisource-35-pages-30-languages-33-works";
const ANNOTATION_EVIDENCE = "https://github.com/jmpixelapp-jpg/desarrollo/blob/main/2/scripts/build-wikisource-neural-training-package.mjs";
const PERMISSIONS = Object.freeze({
  download: true, storage: true, processing: true, training: true,
  evaluation: true, commercialUse: true, redistribution: true
});
const sha256 = value => createHash("sha256").update(value, "utf8").digest("hex");
const invariant = (value, message) => { if (!value) throw new Error("DATA-30 Wikisource neural package: " + message); };
const isHttps = value => { try { return new URL(value).protocol === "https:"; } catch { return false; } };

function buildPlatformVerification(record) {
  const page = record.wikisource;
  invariant(page && Number.isSafeInteger(page.pageId) && Number.isSafeInteger(page.revisionId),
    "faltan pageId/revisionId exactos.");
  const pageSpecific = page.transcriptionLicense !== page.siteDefaultTranscriptionLicenseId;
  return {
    status: "exact-match",
    method: pageSpecific ? "page-specific-dc-rights-manually-reviewed" : "mediawiki-rest-page-license-metadata",
    pageId: page.pageId,
    revisionId: page.revisionId,
    licenseId: record.license,
    evidenceUrl: page.transcriptionLicenseEvidenceUrl || page.platformLicenseUrl,
    ...(pageSpecific ? {
      siteDefaultTranscriptionLicenseId: page.siteDefaultTranscriptionLicenseId,
      siteDefaultLicenseUrl: page.platformLicenseUrl
    } : {})
  };
}

function rightsLayer(layer, licenseId, evidenceUrl, extra = {}) {
  return {
    layer, licenseId, evidenceUrl,
    permissions: { ...PERMISSIONS },
    attributionRequired: licenseId.startsWith("cc-by"),
    ...(licenseId.startsWith("cc-by") ? { attributionText: extra.attributionText } : {}),
    ...extra
  };
}

export function buildWikisourceNeuralTrainingPackage(records, {
  datasetVersion, retrievedAt = new Date().toISOString()
} = {}) {
  invariant(Array.isArray(records) && records.length > 0, "no hay páginas preparadas.");
  invariant(typeof datasetVersion === "string" && /^[a-z0-9][a-z0-9._-]{7,99}$/iu.test(datasetVersion),
    "datasetVersion inválida.");
  const versions = new Set(records.map(record => record?.datasetVersion));
  invariant(versions.size === 1, "los registros preparados mezclan versiones del dataset.");
  const preparedDatasetVersion = versions.values().next().value;
  invariant(typeof preparedDatasetVersion === "string" && /^[a-z0-9][a-z0-9._-]{7,99}$/iu.test(preparedDatasetVersion),
    "los registros no declaran una versión de adquisición válida.");
  invariant(datasetVersion === preparedDatasetVersion || datasetVersion === LEGACY_WORKFLOW_DATASET_VERSION,
    "la versión solicitada no coincide con la adquisición preparada ni con el alias heredado permitido.");
  // An obsolete workflow passes a fixed 35-page label. The private prepared
  // records are authoritative: preserve their exact current release in every
  // package provenance field rather than relabeling the data as the old release.
  datasetVersion = preparedDatasetVersion;
  invariant(Number.isFinite(Date.parse(retrievedAt)), "retrievedAt inválido.");
  const seen = new Set();
  const examples = [];
  for (const [index, record] of records.entries()) {
    invariant(record?.datasetId === SOURCE_ID && record.datasetVersion === datasetVersion &&
      record.license && record.wikisource?.workLicense === "public-domain" &&
      record.languageTag === record.baseLanguage && record.languageTagWasExplicit === true &&
      typeof record.text === "string" && record.text.trim() &&
      record.textSha256 === sha256(record.text) &&
      isHttps(record.sourceUrl) && isHttps(record.wikisource.workLicenseEvidenceUrl),
      "registro sin licencia, idioma base exacto, procedencia o hash válido en la fila " + (index + 1) + ".");
    invariant(record.wikisource.rightsReview?.status === "approved" &&
      record.wikisource.rightsReview.reviewMethod === "assistant-ai-evidence-review" &&
      record.wikisource.rightsReview.confidence === "high" &&
      record.wikisource.rightsReview.jurisdiction === "Brazil" &&
      isHttps(record.wikisource.rightsReview.evidenceUrl),
      "falta la revisión IA de derechos y jurisdicción declarada en la fila " + (index + 1) + ".");
    invariant(record.wikisource?.contentModel === "wikitext" &&
      Number.isSafeInteger(record.wikisource.pageId) && Number.isSafeInteger(record.wikisource.revisionId) &&
      record.wikisource.transcriptionLicense === record.license &&
      isHttps(record.wikisource.transcriptionLicenseEvidenceUrl),
      "faltan pins o evidencia de licencia de transcripción en la fila " + (index + 1) + ".");
    const workId = record.documentId;
    invariant(typeof workId === "string" && workId.trim() && !seen.has(workId),
      "documentId vacío o duplicado.");
    seen.add(workId);
    const attributionRequired = Boolean(record.attributionRequired);
    const attributionText = attributionRequired
      ? `${record.creator}, “${record.title}”, ${record.sourceUrl}, ${record.license}.`
      : undefined;
    const platform = buildPlatformVerification(record);
    const rightsReview = record.wikisource.rightsReview;
    const review = {
      status: "approved",
      reviewerReference: rightsReview.reviewerReference,
      reviewedAt: rightsReview.reviewedAt,
      method: rightsReview.reviewMethod,
      jurisdiction: rightsReview.jurisdiction,
      evidenceUrl: rightsReview.evidenceUrl
    };
    const textLayer = rightsLayer("text", record.license, record.wikisource.transcriptionLicenseEvidenceUrl, {
      attributionRequired, ...(attributionRequired ? { attributionText } : {}),
      platformVerification: platform,
      ...(record.license.startsWith("cc-by-sa-") ? { shareAlikeRequired: true } : {})
    });
    const transcriptionLayer = rightsLayer("transcription", record.license, record.wikisource.transcriptionLicenseEvidenceUrl, {
      attributionRequired, ...(attributionRequired ? { attributionText } : {}),
      platformVerification: platform,
      ...(record.license.startsWith("cc-by-sa-") ? { shareAlikeRequired: true } : {})
    });
    const rightsLayers = [
      {
        layer: "underlying-work", licenseId: "public-domain", evidenceUrl: record.wikisource.workLicenseEvidenceUrl,
        rightsReview: review, permissions: { ...PERMISSIONS }, attributionRequired: false
      },
      textLayer,
      transcriptionLayer,
      {
        layer: "annotation", licenseId: "project-owned-internal", evidenceUrl: ANNOTATION_EVIDENCE,
        permissions: { ...PERMISSIONS }, attributionRequired: false,
        ownershipAttestation: {
          status: "project-owned", project: "COMPRENSION-30",
          method: "deterministic-weak-label-rules-v1",
          version: "DATA-30-WIKISOURCE-ADAPTER-1",
          evidenceUrl: ANNOTATION_EVIDENCE
        }
      }
    ];
    for (const task of TASKS) {
      const positive = hasNarrativeWeakSignal(task, record.text);
      examples.push({
        id: workId + ":" + task,
        task,
        text: record.text,
        label: positive ? "signal-present" : "signal-absent",
        language: record.baseLanguage,
        variant: record.languageTag,
        continuity: { continuityId: workId, sequenceIndex: 0 },
        provenance: {
          origin: "external-corpus", sourceId: SOURCE_ID, workId,
          release: datasetVersion, licenseId: record.license, rightsVerified: true,
          rightsEvidenceUrl: record.wikisource.workLicenseEvidenceUrl, jurisdiction: rightsReview.jurisdiction,
          purpose: "training", split: "train"
        },
        rightsManifest: {
          rightsLayers,
          provider: "Wikisource", title: record.title, authorOrRightsholder: record.creator,
          sourceUrl: record.sourceUrl, release: datasetVersion, retrievedAt,
          checksumSha256: record.textSha256, textLicenseId: record.license,
          annotationLicenseId: "project-owned-internal", jurisdiction: rightsReview.jurisdiction,
          permissions: { ...PERMISSIONS },
          privacyReview: {
            status: "approved", reviewerReference: "assistant-ai",
            reviewedAt: rightsReview.reviewedAt,
            evidenceUrl: ANNOTATION_EVIDENCE, method: "automated-contact-redaction-and-metadata-exclusion"
          },
          retention: "ephemeral-CI-training-staging-only",
          accessControl: "private-runner-workspace; never-publish-source-text",
          attributionRequired,
          ...(attributionRequired ? { attributionText } : {})
        },
        annotationProvenance: {
          status: "weak", method: "deterministic-project-owned-multilingual-weak-signal-v1",
          licenseId: "project-owned-internal", rightsVerified: true,
          rightsEvidenceUrl: ANNOTATION_EVIDENCE,
          reviewerReference: "assistant-ai", reviewedAt: rightsReview.reviewedAt
        }
      });
    }
  }
  validateNarrativeNeuralRightsReviewedExternalPackage(examples);
  return examples;
}

export async function resolveWikisourcePreparedInput(inputPath, {
  privateReleasesRoot = resolve(HERE, "../.private-training-corpus/wikimedia-wikisource")
} = {}) {
  const absoluteInput = resolve(inputPath);
  try {
    await access(absoluteInput);
    return absoluteInput;
  } catch (error) {
    if (error?.code !== "ENOENT") throw error;
  }

  // Compatibility with the repository workflow that still names the original
  // 35-page release path. Never guess between versions: allow fallback only
  // from that exact stale path and only when one prepared acquisition exists.
  invariant(basename(absoluteInput) === "prepared-training.jsonl" &&
    basename(dirname(absoluteInput)) === LEGACY_WORKFLOW_DATASET_VERSION &&
    basename(dirname(dirname(absoluteInput))) === "wikimedia-wikisource",
    "no existe el archivo de entrada y la ruta no es el alias heredado admitido.");
  const releasesRoot = dirname(dirname(absoluteInput));
  invariant(releasesRoot === resolve(privateReleasesRoot),
    "el fallback solo puede inspeccionar el directorio privado de adquisiciones DATA-30.");
  const entries = await readdir(releasesRoot, { withFileTypes: true });
  const candidates = [];
  for (const entry of entries) {
    if (!entry.isDirectory()) continue;
    const candidate = join(releasesRoot, entry.name, "prepared-training.jsonl");
    try {
      await access(candidate);
      candidates.push(resolve(candidate));
    } catch (error) {
      if (error?.code !== "ENOENT") throw error;
    }
  }
  invariant(candidates.length === 1,
    "la ruta heredada solo puede resolverse cuando existe exactamente una adquisición preparada.");
  return candidates[0];
}

async function main(argv) {
  const value = flag => { const i = argv.indexOf(flag); return i < 0 ? null : argv[i + 1]; };
  const input = value("--input"), output = value("--output"), version = value("--dataset-version");
  invariant(input && output && version, "uso: --input prepared-training.jsonl --output package.jsonl --dataset-version VERSION");
  const resolvedInput = await resolveWikisourcePreparedInput(input);
  const raw = await readFile(resolvedInput, "utf8");
  const lines = raw.split(/\r?\n/u);
  if (lines.at(-1) === "") lines.pop();
  const records = lines.map((line, index) => {
    try { return JSON.parse(line); } catch { throw new Error("JSONL inválido en línea " + (index + 1) + "."); }
  });
  const preparedVersions = new Set(records.map(record => record?.datasetVersion));
  invariant(preparedVersions.size === 1, "la entrada contiene versiones de adquisición mezcladas.");
  const effectiveVersion = preparedVersions.values().next().value;
  invariant(basename(dirname(resolvedInput)) === effectiveVersion,
    "la carpeta de adquisición no coincide con la versión declarada por sus registros.");
  const examples = buildWikisourceNeuralTrainingPackage(records, { datasetVersion: version });
  const target = resolve(output);
  await mkdir(dirname(target), { recursive: true, mode: 0o700 });
  await writeFile(target, examples.map(item => JSON.stringify(item)).join("\n") + "\n", {
    encoding: "utf8", flag: "wx", mode: 0o600
  });
  process.stdout.write(JSON.stringify({
    status: "validated-private-train-only-neural-package",
    sourceDocuments: records.length, neuralExamples: examples.length,
    sourceId: SOURCE_ID, requestedDatasetVersion: version, datasetVersion: effectiveVersion,
    legacyAliasUsed: version !== effectiveVersion, resolvedInputPathAliasUsed: resolvedInput !== resolve(input),
    languages: [...new Set(examples.map(item => item.language))].sort(),
    variants: [...new Set(examples.map(item => item.variant))].sort(),
    rawTextPublished: false, humanGold: false, productionEligible: false
  }) + "\n");
}
if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  main(process.argv.slice(2)).catch(error => {
    process.stderr.write(JSON.stringify({ error: error instanceof Error ? error.message : "Wikisource package failed." }) + "\n");
    process.exitCode = 1;
  });
}
