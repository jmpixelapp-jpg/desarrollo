#!/usr/bin/env node
/**
 * Convierte el paquete privado DATA-148 preparado por Área 2 al formato
 * de fragmentos narrativos que consume el entrenador privado COMPRENSIÓN-30.
 * No descarga fuentes, no aprueba derechos y no escribe datos en el checkout.
 */
import { createHash } from "node:crypto";
import { chmod, lstat, mkdir, readFile, realpath, writeFile } from "node:fs/promises";
import { basename, dirname, isAbsolute, relative, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const SCRIPT_DIR = dirname(fileURLToPath(import.meta.url));
const REPOSITORY_ROOT = resolve(SCRIPT_DIR, "../..");
const MAX_INPUT_BYTES = 512 * 1024 * 1024;
const MAX_ROWS = 12_500;
const REQUIRED_PERMISSIONS = ["download", "storage", "processing", "training", "evaluation", "commercialUse"];

function fail(message) { throw new Error("Wikisource → COMPRENSIÓN-30: " + message); }
function isPlainRecord(value) {
  if (!value || typeof value !== "object" || Array.isArray(value)) return false;
  const prototype = Object.getPrototypeOf(value);
  return prototype === Object.prototype || prototype === null;
}
function outsideRepository(path) {
  const rel = relative(REPOSITORY_ROOT, resolve(path));
  if (rel === "" || (rel !== ".." && !rel.startsWith(".." + (process.platform === "win32" ? "\\\\" : "/")) && !isAbsolute(rel))) {
    fail("el corpus preparado y los fragmentos convertidos deben permanecer fuera del checkout público.");
  }
}
function validPermissions(value) {
  return isPlainRecord(value) && REQUIRED_PERMISSIONS.every(key => value[key] === true) &&
    typeof value.redistribution === "boolean";
}
function validateRightsManifest(record, narrativeTraining) {
  const source = record.wikisource;
  const manifest = narrativeTraining.rightsManifest;
  if (!isPlainRecord(manifest) || !Array.isArray(manifest.rightsLayers) ||
      manifest.provider !== "Wikimedia Wikisource" || manifest.title !== record.title ||
      manifest.authorOrRightsholder !== record.creator || manifest.sourceUrl !== record.sourceUrl ||
      manifest.textLicenseId !== source.workLicense || manifest.jurisdiction !== source.rightsReview?.jurisdiction ||
      !validPermissions(manifest.permissions) || !isPlainRecord(manifest.privacyReview) ||
      manifest.privacyReview.status !== "approved" ||
      typeof manifest.privacyReview.reviewerReference !== "string" || !manifest.privacyReview.reviewerReference.trim() ||
      typeof manifest.privacyReview.reviewedAt !== "string" || !manifest.privacyReview.reviewedAt.trim() ||
      typeof manifest.privacyReview.method !== "string" || !manifest.privacyReview.method.trim() ||
      typeof manifest.privacyReview.evidenceUrl !== "string" || !manifest.privacyReview.evidenceUrl.startsWith("https://") ||
      typeof manifest.retention !== "string" || !manifest.retention.trim() ||
      typeof manifest.accessControl !== "string" || !manifest.accessControl.trim() ||
      typeof manifest.attributionRequired !== "boolean") {
    fail("el manifiesto de derechos o privacidad no coincide con la página preparada " + record.documentId + ".");
  }
  const layers = manifest.rightsLayers;
  const restrictedLayer = layers.find(layer => isPlainRecord(layer) &&
    typeof layer.licenseId === "string" &&
    ["NC", "ND", "NONCOMMERCIAL", "NODERIVATIVES"].some(token =>
      layer.licenseId.toUpperCase().split(/[-_\\s]+/u).includes(token)));
  if (restrictedLayer) fail("la licencia de una capa de derechos contiene NC/ND y no permite el uso previsto.");
  if (layers.length < 3 || layers.some(layer => !isPlainRecord(layer) || layer.layer === "annotation" ||
      typeof layer.licenseId !== "string" || !layer.licenseId.trim() ||
      ["NC", "ND", "NONCOMMERCIAL", "NODERIVATIVES"].some(token =>
        layer.licenseId.toUpperCase().split(/[-_\s]+/u).includes(token)) ||
      typeof layer.evidenceUrl !== "string" || !layer.evidenceUrl.startsWith("https://") ||
      !isPlainRecord(layer.rightsReview) || layer.rightsReview.status !== "approved" ||
      typeof layer.rightsReview.reviewerReference !== "string" || !layer.rightsReview.reviewerReference.trim() ||
      typeof layer.rightsReview.reviewedAt !== "string" || !layer.rightsReview.reviewedAt.trim() ||
      typeof layer.rightsReview.method !== "string" || !layer.rightsReview.method.trim() ||
      layer.rightsReview.jurisdiction !== manifest.jurisdiction ||
      typeof layer.rightsReview.evidenceUrl !== "string" || !layer.rightsReview.evidenceUrl.startsWith("https://") ||
      !validPermissions(layer.permissions) || typeof layer.attributionRequired !== "boolean")) {
    fail("hay una capa de derechos sin revisión individual o permisos comerciales completos.");
  }
  const one = name => layers.filter(layer => layer.layer === name);
  const text = one("text"), work = one("underlying-work"), transcription = one("transcription");
  if (text.length !== 1 || work.length !== 1 || transcription.length !== 1 ||
      text[0].licenseId !== source.workLicense || work[0].licenseId !== source.workLicense ||
      transcription[0].licenseId !== source.transcriptionLicense ||
      work[0].rightsReview.reviewerReference !== source.rightsReview.reviewerReference ||
      work[0].rightsReview.reviewedAt !== source.rightsReview.reviewedAt ||
      work[0].rightsReview.jurisdiction !== source.rightsReview.jurisdiction ||
      work[0].rightsReview.evidenceUrl !== source.rightsReview.evidenceUrl) {
    fail("las capas text/underlying-work/transcription no coinciden con las licencias y revisiones fijadas.");
  }
  if (source.workLicense === "public-domain" && !/\bBrazil\b|\bBR\b/iu.test(manifest.jurisdiction)) {
    fail("la obra declarada public-domain no tiene verificación de dominio público en Brasil.");
  }
  const requiresAttribution = layers.some(layer => layer.attributionRequired);
  if (requiresAttribution && (!manifest.attributionRequired ||
      typeof manifest.attributionText !== "string" || !manifest.attributionText.trim())) {
    fail("falta la atribución requerida por una de las capas licenciadas.");
  }
  return Object.freeze({
    ...manifest,
    release: record.datasetVersion,
    retrievedAt: source.retrievedAt,
    checksumSha256: record.textSha256,
    rightsLayers: Object.freeze(layers.map(layer => Object.freeze({ ...layer })))
  });
}

export function convertWikisourcePreparedRecords(records) {
  if (!Array.isArray(records) || records.length < 6 || records.length > MAX_ROWS) {
    throw new RangeError("Se requieren entre 6 y 12.500 páginas preparadas.");
  }
  const ids = new Set();
  const workSplits = new Map();
  const workSequences = new Map();
  const workSequenceOffsets = new Map();
  const fragments = [];
  for (let index = 0; index < records.length; index += 1) {
    const record = records[index];
    if (!isPlainRecord(record) || record.datasetId !== "wikimedia-wikisource" ||
        typeof record.documentId !== "string" || !record.documentId.trim() || ids.has(record.documentId) ||
        typeof record.text !== "string" || !record.text.trim() ||
        typeof record.textSha256 !== "string" ||
        createHash("sha256").update(record.text, "utf8").digest("hex") !== record.textSha256 ||
        typeof record.baseLanguage !== "string" || !record.baseLanguage.trim() ||
        typeof record.languageTag !== "string" || !record.languageTag.trim() ||
        typeof record.datasetVersion !== "string" || !record.datasetVersion.trim() ||
        !isPlainRecord(record.wikisource)) {
      fail("registro preparado inválido, duplicado o con SHA-256 incorrecto en línea " + (index + 1) + ".");
    }
    ids.add(record.documentId);
    const source = record.wikisource;
    const pin = source.reviewedSourcePin;
    const training = source.narrativeTraining;
    if (!Number.isSafeInteger(source.pageId) || source.pageId < 1 ||
        !Number.isSafeInteger(source.revisionId) || source.revisionId < 1 ||
        !pin || pin.status !== "exact-match" || pin.expectedPageId !== source.pageId ||
        pin.expectedRevisionId !== source.revisionId ||
        pin.expectedTranscriptionLicenseId !== source.transcriptionLicense ||
        !["public-domain", "cc0-1.0"].includes(source.workLicense) ||
        !["cc-by-sa-3.0", "cc-by-sa-4.0", "cc-by-3.0", "cc-by-4.0", "cc0-1.0"].includes(source.transcriptionLicense) ||
        typeof source.retrievedAt !== "string" || !Number.isFinite(Date.parse(source.retrievedAt)) ||
        !source.rightsReview || source.rightsReview.status !== "approved" ||
        typeof source.rightsReview.reviewerReference !== "string" || !source.rightsReview.reviewerReference.trim() ||
        typeof source.rightsReview.reviewedAt !== "string" || !source.rightsReview.reviewedAt.trim() ||
        typeof source.rightsReview.jurisdiction !== "string" || !source.rightsReview.jurisdiction.trim() ||
        typeof source.rightsReview.evidenceUrl !== "string" || !source.rightsReview.evidenceUrl.startsWith("https://") ||
        typeof source.workLicenseEvidenceUrl !== "string" || !source.workLicenseEvidenceUrl.startsWith("https://") ||
        !isPlainRecord(training) || typeof training.workId !== "string" || !training.workId.trim() ||
        !["train", "calibration", "test"].includes(training.split) ||
        !Number.isSafeInteger(training.sequenceIndex) || training.sequenceIndex < 0 ||
        (training.sequenceOffset !== undefined && (!Number.isSafeInteger(training.sequenceOffset) || training.sequenceOffset < 0)) ||
        typeof training.genre !== "string" || !training.genre.trim()) {
      fail("faltan pins de revisión, continuidad o derechos para la página " + record.documentId + ".");
    }
    if (record.languageTag !== record.baseLanguage &&
        (!source.variantReview || source.variantReview.status !== "approved" ||
         typeof source.variantReview.reviewerReference !== "string" || !source.variantReview.reviewerReference.trim() ||
         typeof source.variantReview.reviewedAt !== "string" || !source.variantReview.reviewedAt.trim() ||
         typeof source.variantReview.method !== "string" || !source.variantReview.method.trim() ||
         typeof source.variantReview.evidenceUrl !== "string" || !source.variantReview.evidenceUrl.startsWith("https://"))) {
      fail("la variante regional requiere revisión humana exacta: " + record.languageTag + ".");
    }
    const priorSplit = workSplits.get(training.workId);
    if (priorSplit && priorSplit !== training.split) {
      fail("la misma obra aparece en particiones distintas: " + training.workId + ".");
    }
    workSplits.set(training.workId, training.split);
    const sequenceSet = workSequences.get(training.workId) ?? new Set();
    sequenceSet.add(training.sequenceIndex);
    workSequences.set(training.workId, sequenceSet);
    const offsetsByIndex = workSequenceOffsets.get(training.workId) ?? new Map();
    const offsets = offsetsByIndex.get(training.sequenceIndex) ?? [];
    offsets.push(training.sequenceOffset);
    offsetsByIndex.set(training.sequenceIndex, offsets);
    workSequenceOffsets.set(training.workId, offsetsByIndex);
    const rightsManifest = validateRightsManifest(record, training);
    const fragment = {
      id: record.documentId,
      text: record.text,
      genre: training.genre,
      language: record.baseLanguage,
      variant: record.languageTag,
      continuity: {
        continuityId: training.workId,
        sequenceIndex: training.sequenceIndex,
        ...(training.sequenceOffset === undefined ? {} : { sequenceOffset: training.sequenceOffset })
      },
      provenance: {
        origin: "external-corpus",
        sourceId: "wikimedia-wikisource",
        workId: training.workId,
        release: record.datasetVersion,
        licenseId: source.workLicense,
        rightsVerified: true,
        rightsEvidenceUrl: source.workLicenseEvidenceUrl,
        jurisdiction: rightsManifest.jurisdiction,
        split: training.split,
        purpose: training.split === "train" ? "training" :
          training.split === "calibration" ? "calibration" : "evaluation"
      },
      rightsManifest,
      ...(source.variantReview ? { variantReview: source.variantReview } : {})
    };
    fragments.push(Object.freeze(fragment));
  }
  for (const [workId, sequences] of workSequences) {
    if (sequences.size < 2) fail("cada obra requiere al menos dos capítulos/fragmentos ordenados: " + workId + ".");
    const offsetsByIndex = workSequenceOffsets.get(workId);
    for (const [sequenceIndex, offsets] of offsetsByIndex) {
      if (offsets.length > 1 && (offsets.some(offset => !Number.isSafeInteger(offset)) ||
          new Set(offsets).size !== offsets.length)) {
        fail("los fragmentos del mismo capítulo requieren sequenceOffset explícito y único: " + workId + "/" + sequenceIndex + ".");
      }
    }
  }
  const worksBySplit = { train: 0, calibration: 0, test: 0 };
  for (const split of workSplits.values()) worksBySplit[split] += 1;
  if (worksBySplit.train < 8 || worksBySplit.calibration < 2 || worksBySplit.test < 2) {
    fail("la diversidad mínima requiere 8 obras train, 2 calibration y 2 test; recibidas: " +
      JSON.stringify(worksBySplit) + ".");
  }
  return Object.freeze({
    fragments: Object.freeze(fragments),
    report: Object.freeze({
      status: "prepared-private-wikisource-fragments",
      sourcePages: fragments.length,
      workCount: workSplits.size,
      worksBySplit: Object.freeze(worksBySplit),
      weakLabelsGenerated: false,
      goldLabelsGenerated: false,
      rawTextRemainsPrivate: true
    })
  });
}

export async function convertWikisourcePreparedFile(inputPath, outputPath) {
  const input = resolve(inputPath);
  const output = resolve(outputPath);
  outsideRepository(input);
  outsideRepository(output);
  if (input === output) fail("la entrada y la salida deben ser archivos distintos.");
  const inputReal = await realpath(input);
  outsideRepository(inputReal);
  const inputInfo = await lstat(inputReal);
  if (!inputInfo.isFile() || inputInfo.size < 2 || inputInfo.size > MAX_INPUT_BYTES ||
      (inputInfo.mode & 0o077) !== 0) {
    fail("prepared-training.jsonl debe ser un archivo privado regular de hasta 512 MiB.");
  }
  const outputParent = dirname(output);
  await mkdir(outputParent, { recursive: true, mode: 0o700 });
  await chmod(outputParent, 0o700);
  const parentReal = await realpath(outputParent);
  outsideRepository(parentReal);
  const inputDirectory = dirname(inputReal);
  const outputInsideInput = parentReal === inputDirectory || parentReal.startsWith(inputDirectory + "/");
  const inputInsideOutput = inputDirectory === parentReal || inputDirectory.startsWith(parentReal + "/");
  if (outputInsideInput || inputInsideOutput) {
    fail("los directorios privados de entrada y salida deben estar separados.");
  }
  const outputReal = resolve(parentReal, basename(output));
  outsideRepository(outputReal);
  const existing = await lstat(outputReal).catch(error => error?.code === "ENOENT" ? null : Promise.reject(error));
  if (existing) fail("la salida ya existe; no se sobrescribe ningún paquete privado.");
  const bytes = await readFile(inputReal);
  const text = new TextDecoder("utf-8", { fatal: true }).decode(bytes);
  const lines = text.split(/\r?\n/u).filter(line => line.trim().length > 0);
  if (lines.length > MAX_ROWS) fail("el paquete preparado excede el máximo de filas.");
  const records = lines.map((line, index) => {
    try { return JSON.parse(line); }
    catch { fail("JSON inválido en línea " + (index + 1) + "."); }
  });
  const converted = convertWikisourcePreparedRecords(records);
  const payload = converted.fragments.map(fragment => JSON.stringify(fragment)).join("\n") + "\n";
  await writeFile(outputReal, payload, { encoding: "utf8", flag: "wx", mode: 0o600 });
  return Object.freeze({ ...converted.report, outputPath: outputReal, outputBytes: Buffer.byteLength(payload, "utf8") });
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const [, , inputPath, outputPath] = process.argv;
  if (!inputPath || !outputPath) {
    console.error("Uso: node convert-wikisource-prepared-to-narrative-fragments.mjs <prepared-training.jsonl> <fragments.jsonl>");
    process.exitCode = 2;
  } else {
    convertWikisourcePreparedFile(inputPath, outputPath)
      .then(report => console.log(JSON.stringify(report)))
      .catch(error => { console.error(error?.message ?? String(error)); process.exitCode = 1; });
  }
}
