import { createHash } from "node:crypto";
import { readFile, writeFile, mkdir, realpath, lstat, chmod } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const REPO_ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../..");
const PRIVATE_ROOT = path.resolve(REPO_ROOT, "2/.private-training-corpus");
const PRIVACY_METHOD = "assistant-ai-privacy-evidence-review";
const PRIVACY_ASSURANCE = "assistant-ai-reviewed-not-human-or-legal-certification";

function fail(message) { throw new TypeError("COMPRENSIÓN-30 Wikisource sequence manifest: " + message); }
function sha256(value) { return createHash("sha256").update(value, "utf8").digest("hex"); }
function within(root, candidate) {
  const relative = path.relative(root, candidate);
  return relative === "" || (relative !== ".." && !relative.startsWith(".." + path.sep) && !path.isAbsolute(relative));
}
function dateOnly(value) {
  const date = new Date(value);
  return Number.isFinite(date.getTime()) ? date.toISOString().slice(0, 10) : "";
}
function hasDirectContactDetails(text) {
  if (/[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}/iu.test(text)) return true;
  const candidates = text.match(/\+?[0-9][0-9 ().-]{8,}[0-9]/gu) ?? [];
  return candidates.some(value => (value.match(/[0-9]/gu) ?? []).length >= 10);
}
function parseJsonl(source) {
  const lines = source.split(/\\r?\\n/u);
  if (lines.at(-1) === "") lines.pop();
  if (!lines.length) fail("JSONL de Area2 vacío.");
  return lines.map((line, index) => {
    if (!line.trim()) fail("línea vacía en JSONL Area2: " + (index + 1));
    try { return JSON.parse(line); } catch { fail("JSON inválido en JSONL Area2: " + (index + 1)); }
  });
}
async function assertPrivateRegularFile(filename, label) {
  const absolute = path.resolve(filename);
  const rootInfo = await lstat(PRIVATE_ROOT).catch(error => error?.code === "ENOENT" ? null : Promise.reject(error));
  if (!rootInfo || !rootInfo.isDirectory() || rootInfo.isSymbolicLink()) {
    fail("2/.private-training-corpus debe existir como directorio regular.");
  }
  const repositoryRealPath = await realpath(REPO_ROOT);
  const privateRealPath = await realpath(PRIVATE_ROOT);
  if (!within(repositoryRealPath, privateRealPath) || !within(PRIVATE_ROOT, absolute)) {
    fail(label + " debe estar dentro de 2/.private-training-corpus.");
  }
  const info = await lstat(absolute);
  if (!info.isFile() || info.isSymbolicLink()) fail(label + " debe ser un archivo regular sin enlaces simbólicos.");
  const canonical = await realpath(absolute);
  if (!within(privateRealPath, canonical)) fail(label + " resuelve fuera del workspace privado.");
  return absolute;
}
async function assertPrivateDestination(filename, label) {
  const absolute = path.resolve(filename);
  const rootInfo = await lstat(PRIVATE_ROOT).catch(error => error?.code === "ENOENT" ? null : Promise.reject(error));
  if (!rootInfo || !rootInfo.isDirectory() || rootInfo.isSymbolicLink()) fail("2/.private-training-corpus debe existir como directorio regular.");
  const repositoryRealPath = await realpath(REPO_ROOT);
  const privateRealPath = await realpath(PRIVATE_ROOT);
  if (!within(repositoryRealPath, privateRealPath) || !within(PRIVATE_ROOT, absolute)) fail(label + " debe estar dentro de 2/.private-training-corpus.");
  await mkdir(path.dirname(absolute), { recursive: true, mode: 0o700 });
  const parentRealPath = await realpath(path.dirname(absolute));
  if (!within(privateRealPath, parentRealPath)) fail(label + " resuelve fuera del workspace privado.");
  const existing = await lstat(absolute).catch(error => error?.code === "ENOENT" ? null : Promise.reject(error));
  if (existing) fail(label + " ya existe; no se sobrescribe.");
  return absolute;
}
async function assertOutsideRepository(filename, label) {
  const absolute = path.resolve(filename);
  const repositoryRealPath = await realpath(REPO_ROOT);
  let canonical;
  try { canonical = await realpath(absolute); }
  catch (error) {
    if (error?.code !== "ENOENT") throw error;
    let ancestor = path.dirname(absolute);
    while (true) {
      try {
        const realAncestor = await realpath(ancestor);
        canonical = path.resolve(realAncestor, path.relative(ancestor, absolute));
        break;
      } catch (ancestorError) {
        if (ancestorError?.code !== "ENOENT") throw ancestorError;
        const parent = path.dirname(ancestor);
        if (parent === ancestor) throw ancestorError;
        ancestor = parent;
      }
    }
  }
  if (within(repositoryRealPath, canonical)) fail(label + " debe quedar fuera del repositorio.");
  return absolute;
}

export function createWikisourceSequenceManifest(records, retrievedAt = new Date().toISOString()) {
  if (!Array.isArray(records) || records.length < 2 || records.length > 10000) {
    throw new RangeError("Se requieren entre 2 y 10.000 obras Wikisource.");
  }
  const retrievedDate = dateOnly(retrievedAt);
  if (!retrievedDate) fail("retrievedAt debe ser una fecha válida.");
  const sourceIds = new Set();
  const workIds = new Set();
  const datasetVersions = new Set();
  const languages = new Set();
  const assignments = [];
  const privacyReviews = [];
  for (const record of records) {
    if (!record || record.datasetId !== "wikimedia-wikisource" ||
        typeof record.datasetVersion !== "string" || !record.datasetVersion.trim() ||
        typeof record.sourceRecordId !== "string" || !/^[A-Za-z0-9][A-Za-z0-9._:-]{0,159}$/u.test(record.sourceRecordId) ||
        typeof record.documentId !== "string" || !/^[A-Za-z0-9][A-Za-z0-9._:-]{0,159}$/u.test(record.documentId) ||
        typeof record.baseLanguage !== "string" || !record.baseLanguage.trim() ||
        typeof record.text !== "string" || Array.from(record.text).length < 40 ||
        typeof record.sourceUrl !== "string" || !record.sourceUrl.startsWith("https://") ||
        typeof record.textSha256 !== "string" || !/^[a-f0-9]{64}$/u.test(record.textSha256) ||
        sha256(record.text) !== record.textSha256 ||
        record.wikisource?.rightsReview?.status !== "approved" ||
        record.wikisource?.rightsReview?.confidence !== "high" ||
        !record.wikisource?.rightsReview?.reviewBasis?.trim() ||
        !dateOnly(record.wikisource?.rightsReview?.reviewedAt)) {
      fail("registro sin identidad, checksum o revisión de derechos por obra verificable.");
    }
    if (sourceIds.has(record.sourceRecordId) || workIds.has(record.documentId)) {
      fail("sourceRecordId o documentId duplicado.");
    }
    if (hasDirectContactDetails(record.text)) {
      fail("se detectó correo o teléfono directo; el texto queda bloqueado para revisión.");
    }
    sourceIds.add(record.sourceRecordId);
    workIds.add(record.documentId);
    datasetVersions.add(record.datasetVersion);
    languages.add(record.baseLanguage);
    assignments.push({
      sourceRecordId: record.sourceRecordId,
      workId: record.documentId,
      sequenceIndex: 0,
      sequenceBaseOffset: 0,
      split: "train"
    });
    privacyReviews.push({
      workId: record.documentId,
      status: "approved",
      method: PRIVACY_METHOD,
      assurance: PRIVACY_ASSURANCE,
      reviewerReference: "assistant-ai",
      confidence: "high",
      reviewBasis: "Se aplicó al texto íntegro el filtro automatizado email-and-direct-phone-pattern-screen-v1. No se detectaron coincidencias de correo ni teléfono. Esta revisión se limita a identificadores de contacto directo; no certifica ausencia de otros datos personales ni constituye revisión humana.",
      reviewedAt: retrievedDate,
      evidenceUrl: record.sourceUrl
    });
  }
  if (datasetVersions.size !== 1) fail("los registros pertenecen a más de una versión de DATA-148.");
  return Object.freeze({
    schemaVersion: "1.0.0",
    datasetId: "wikimedia-wikisource",
    datasetVersion: [...datasetVersions][0],
    retrievedAt: retrievedDate,
    records: Object.freeze(assignments),
    privacyReviews: Object.freeze(privacyReviews),
    policy: "train-only auxiliary examples; DATA-77 remains a separate weak-label project evaluation split",
    annotationStatus: "project-generated-weak-labels-not-human-gold"
  });
}

export async function runCreateWikisourceSequenceManifest({ inputPath, outputPath, reportPath, retrievedAt } = {}) {
  if (![inputPath, outputPath, reportPath].every(value => typeof value === "string" && value.trim())) {
    throw new TypeError("Se requieren inputPath, outputPath y reportPath.");
  }
  const input = await assertPrivateRegularFile(inputPath, "JSONL Area2");
  const output = await assertPrivateDestination(outputPath, "Manifiesto de secuencia");
  const report = await assertOutsideRepository(reportPath, "Informe agregado");
  if (new Set([input, output, report]).size !== 3) fail("cada ruta debe ser distinta.");
  const records = parseJsonl(new TextDecoder("utf-8", { fatal: true }).decode(await readFile(input)));
  const manifest = createWikisourceSequenceManifest(records, retrievedAt);
  const reportData = {
    status: "sequence-manifest-ready-for-rights-reviewed-adapter",
    datasetId: manifest.datasetId,
    datasetVersion: manifest.datasetVersion,
    sourceRecords: records.length,
    works: manifest.records.length,
    languages: [...new Set(records.map(record => record.baseLanguage))].sort(),
    assignmentsBySplit: { train: manifest.records.length, calibration: 0, test: 0 },
    privacyScreen: { method: "email-and-direct-phone-pattern-screen-v1", recordsScreened: records.length, directIdentifiersDetected: 0 },
    annotationStatus: manifest.annotationStatus,
    rawTextIncluded: false
  };
  await mkdir(path.dirname(output), { recursive: true, mode: 0o700 });
  await mkdir(path.dirname(report), { recursive: true, mode: 0o700 });
  await chmod(path.dirname(output), 0o700);
  await chmod(path.dirname(report), 0o700);
  await writeFile(output, JSON.stringify(manifest, null, 2) + "\n", { encoding: "utf8", flag: "wx", mode: 0o600 });
  await writeFile(report, JSON.stringify(reportData, null, 2) + "\n", { encoding: "utf8", flag: "wx", mode: 0o600 });
  return Object.freeze(reportData);
}

if (process.argv[1] && import.meta.url === pathToFileURL(path.resolve(process.argv[1])).href) {
  const [inputPath, outputPath, reportPath] = process.argv.slice(2);
  try {
    const result = await runCreateWikisourceSequenceManifest({ inputPath, outputPath, reportPath });
    process.stdout.write(JSON.stringify(result) + "\n");
  } catch (error) {
    process.stderr.write(String(error?.message ?? error) + "\n");
    process.exitCode = 1;
  }
}
