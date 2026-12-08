import { createHash } from "node:crypto";
import { readFile, writeFile, mkdir, realpath, chmod, lstat } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const REPO_ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../..");
const PRIVATE_ROOT = path.resolve(REPO_ROOT, "2/.private-training-corpus/textgrid-conssa");
const TEXTGRID_API = "https://textgridlab.org/1.0/tgcrud/rest";
const TASK_PROVIDER = "CoNSSA / TextGrid Repository";
function fail(message) { throw new TypeError("DATA-148 CoNSSA acquisition: " + message); }
function sha256(bytes) { return createHash("sha256").update(bytes).digest("hex"); }
function safeId(value) { return typeof value === "string" && /^[A-Za-z0-9][A-Za-z0-9._:-]{0,159}$/u.test(value); }
function https(value) { try { return new URL(value).protocol === "https:"; } catch { return false; } }
function validDate(value) {
  if (typeof value !== "string" || !/^\d{4}-\d{2}-\d{2}$/u.test(value)) return false;
  const date = new Date(value + "T00:00:00Z");
  return Number.isFinite(date.getTime()) && date.toISOString().slice(0, 10) === value;
}
function normalizeText(value) {
  return value.replace(/\r\n?/gu, "\n").split(/\n{2,}/u)
    .map(paragraph => paragraph.replace(/\s+/gu, " ").trim())
    .filter(Boolean).join("\n\n");
}
export function extractTextGridTeiText(xml) {
  if (typeof xml !== "string" || !xml.trim() || /<!DOCTYPE|<!ENTITY/iu.test(xml)) {
    fail("TEI vacío o con DTD/entidades externas.");
  }
  const withoutHeader = xml.replace(/<(?:[A-Za-z0-9_.-]+:)?teiHeader\b[^>]*>[\s\S]*?<\/(?:[A-Za-z0-9_.-]+:)?teiHeader\s*>/iu, "");
  const match = withoutHeader.match(/<(?:[A-Za-z0-9_.-]+:)?text\b[^>]*>([\s\S]*?)<\/(?:[A-Za-z0-9_.-]+:)?text\s*>/iu);
  if (!match) fail("el objeto no contiene un elemento TEI text.");
  const content = match[1]
    .replace(/<(?:[A-Za-z0-9_.-]+:)?(?:lb|pb)\b[^>]*\/?\s*>/giu, " ")
    .replace(/<\/(?:[A-Za-z0-9_.-]+:)?(?:p|div|head|l|lg|sp|ab|quote)\s*>/giu, "\n\n")
    .replace(/<[^>]+>/gu, " ")
    .replace(/&amp;/gu, "&").replace(/&lt;/gu, "<").replace(/&gt;/gu, ">")
    .replace(/&quot;/gu, '"').replace(/&apos;/gu, "'")
    .replace(/&#(\d+);/gu, (_, digits) => String.fromCodePoint(Number(digits)))
    .replace(/&#x([0-9a-f]+);/giu, (_, hex) => String.fromCodePoint(Number.parseInt(hex, 16)));
  const text = normalizeText(content);
  if (Array.from(text).length < 80) fail("texto TEI demasiado corto para el entrenamiento narrativo.");
  return text;
}
function validateReview(review, jurisdiction, label) {
  const permissions = review?.permissions;
  const permissionsValid = permissions?.download === true && permissions?.storage === true &&
    permissions?.processing === true && permissions?.training === true &&
    permissions?.evaluation === true && permissions?.commercialUse === true &&
    typeof permissions?.redistribution === "boolean";
  if (!review || review.status !== "approved" || !safeId(review.reviewerReference) ||
      !validDate(review.reviewedAt) || typeof review.method !== "string" || !review.method.trim() ||
      review.jurisdiction !== jurisdiction || !https(review.evidenceUrl) || !permissionsValid) {
    fail("revisión humana independiente o permisos por capa ausentes/inválidos: " + label + ".");
  }
}
function validateManifest(manifest, datasetVersion) {
  if (!manifest || manifest.schemaVersion !== "1.0.0" || manifest.datasetId !== "textgrid-conssa" ||
      manifest.datasetVersion !== datasetVersion || manifest.provider !== TASK_PROVIDER ||
      manifest.jurisdiction !== "Brazil" || !https(manifest.projectEvidenceUrl) ||
      !Array.isArray(manifest.records) || manifest.records.length < 1 || manifest.records.length > 2000 ||
      !Array.isArray(manifest.privacyReviews) || !Number.isFinite(Date.parse(manifest.retrievedAt))) {
    fail("manifiesto DATA-148, versión, fuente o jurisdicción inválidos.");
  }
  const ids = new Set(), works = new Map();
  for (const entry of manifest.records) {
    if (!entry || !safeId(entry.sourceRecordId) || ids.has(entry.sourceRecordId) ||
        !safeId(entry.documentId) || !safeId(entry.canonicalWorkId) ||
        !/^hdl:21\.11113\//u.test(entry.pid ?? "") ||
        !/^textgrid:[a-z0-9]+\.\d+$/u.test(entry.textgridUri ?? "") ||
        !Number.isSafeInteger(entry.revision) || entry.revision < 0 ||
        !entry.textgridUri.endsWith("." + entry.revision) ||
        !/^[0-9a-f]{64}$/u.test(entry.expectedTeiSha256 ?? "") ||
        !/^[0-9a-f]{64}$/u.test(entry.expectedMetadataSha256 ?? "") ||
        !entry.title?.trim() || !entry.creator?.trim() ||
        !https(entry.sourceUrl) || !["es", "spa"].includes(entry.baseLanguage) ||
        typeof entry.languageTag !== "string" || !entry.languageTag.trim() ||
        entry.textLicenseId !== "PDM-1.0" || entry.teiLicenseId !== "CC-BY-4.0" ||
        entry.metadataLicenseId !== "CC-BY-4.0" || entry.workLicenseId !== "PUBLIC-DOMAIN" ||
        entry.objectUrl !== TEXTGRID_API + "/" + entry.textgridUri + "/data" ||
        entry.metadataEvidenceUrl !== TEXTGRID_API + "/" + entry.textgridUri + "/metadata" ||
        !https(entry.workRightsEvidenceUrl) ||
        !Number.isSafeInteger(entry.sequenceIndex) || entry.sequenceIndex < 0 ||
        !Number.isSafeInteger(entry.sequenceBaseOffset) || entry.sequenceBaseOffset < 0 ||
        !["train", "calibration", "test"].includes(entry.split)) {
      fail("registro DATA-148 sin pin PID/revisión/hash/rights/lenguaje/secuencia exactos.");
    }
    validateReview(entry.workRightsReview, manifest.jurisdiction, "obra subyacente");
    validateReview(entry.textRightsReview, manifest.jurisdiction, "texto/transcripción PDM");
    validateReview(entry.teiRightsReview, manifest.jurisdiction, "marcado TEI");
    validateReview(entry.metadataRightsReview, manifest.jurisdiction, "metadatos");
    if (entry.languageTag !== entry.baseLanguage) {
      const variant = entry.variantReview;
      if (!variant || variant.status !== "approved" || variant.languageTag !== entry.languageTag ||
          !safeId(variant.reviewerReference) || !validDate(variant.reviewedAt) ||
          typeof variant.method !== "string" || !variant.method.trim() || !https(variant.evidenceUrl)) {
        fail("variante lingüística sin revisión humana exacta.");
      }
    }
    const prior = works.get(entry.canonicalWorkId);
    if (prior && prior !== entry.split) fail("la misma obra canónica aparece en más de una partición.");
    works.set(entry.canonicalWorkId, entry.split);
    ids.add(entry.sourceRecordId);
  }
  const privacy = new Map();
  for (const review of manifest.privacyReviews) {
    if (!review || !safeId(review.canonicalWorkId) || review.status !== "approved" ||
        !safeId(review.reviewerReference) || !validDate(review.reviewedAt) ||
        !https(review.evidenceUrl) || typeof review.method !== "string" || !review.method.trim() ||
        !works.has(review.canonicalWorkId) || privacy.has(review.canonicalWorkId)) {
      fail("revisión humana de privacidad por obra canónica ausente o inválida.");
    }
    privacy.set(review.canonicalWorkId, review);
  }
  if (privacy.size !== works.size) fail("cada obra canónica requiere una revisión de privacidad.");
  return manifest;
}
async function fetchPinnedObject(entry, fetchImpl, datasetVersion) {
  const base = TEXTGRID_API + "/" + entry.textgridUri;
  const [metadataResponse, dataResponse] = await Promise.all([
    fetchImpl(base + "/metadata", { method: "GET", redirect: "error" }),
    fetchImpl(base + "/data", { method: "GET", redirect: "error" })
  ]);
  if (!metadataResponse.ok || !dataResponse.ok) {
    fail("TextGrid no devolvió metadata/data para " + entry.textgridUri +
      " (metadata " + metadataResponse.status + ", data " + dataResponse.status + ").");
  }
  const metadataBytes = Buffer.from(await metadataResponse.arrayBuffer());
  const teiBytes = Buffer.from(await dataResponse.arrayBuffer());
  if (metadataBytes.length > 2_000_000 || teiBytes.length > 50_000_000) {
    fail("metadata o TEI excede el límite seguro de tamaño.");
  }
  if (sha256(metadataBytes) !== entry.expectedMetadataSha256 ||
      sha256(teiBytes) !== entry.expectedTeiSha256) {
    fail("checksum SHA-256 no coincide con la revisión humana fijada para " + entry.textgridUri + ".");
  }
  const metadataType = metadataResponse.headers?.get?.("content-type") ?? "";
  const dataType = dataResponse.headers?.get?.("content-type") ?? "";
  if (!/xml/iu.test(metadataType) || !/xml|tei/iu.test(dataType)) {
    fail("TextGrid respondió con MIME inesperado para metadata/TEI.");
  }
  const metadataXml = new TextDecoder("utf-8", { fatal: true }).decode(metadataBytes);
  const teiXml = new TextDecoder("utf-8", { fatal: true }).decode(teiBytes);
  if (!metadataXml.includes(entry.textgridUri)) {
    fail("metadata descargada no contiene el URI exacto del manifiesto.");
  }
  const text = extractTextGridTeiText(teiXml);
  const hasEmail = /[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}/iu.test(text);
  const phones = text.match(/\+?[0-9][0-9 ().-]{8,}[0-9]/gu) ?? [];
  if (hasEmail || phones.some(value => (value.match(/[0-9]/gu) ?? []).length >= 10)) {
    fail("texto con posible correo o teléfono personal; se requiere revisión manual antes de admisión.");
  }
  return {
    datasetId: "textgrid-conssa", datasetVersion,
    textType: "document", languageTagWasExplicit: true,
    speakerMetadataIncluded: false, audioIncluded: false,
    baseLanguage: entry.baseLanguage, languageTag: entry.languageTag,
    title: entry.title, creator: entry.creator, sourceRecordId: entry.sourceRecordId,
    documentId: entry.documentId, sourceUrl: entry.sourceUrl, text, teiXml,
    textSha256: sha256(Buffer.from(text, "utf8")),
    textgrid: {
      pid: entry.pid, textgridUri: entry.textgridUri, revision: entry.revision,
      teiSha256: entry.expectedTeiSha256, objectUrl: entry.objectUrl,
      metadataEvidenceUrl: entry.metadataEvidenceUrl,
      textLicenseId: entry.textLicenseId, teiLicenseId: entry.teiLicenseId,
      metadataLicenseId: entry.metadataLicenseId, workLicenseId: entry.workLicenseId,
      workRightsEvidenceUrl: entry.workRightsEvidenceUrl,
      workRightsReview: entry.workRightsReview, textRightsReview: entry.textRightsReview,
      teiRightsReview: entry.teiRightsReview, metadataRightsReview: entry.metadataRightsReview,
      ...(entry.variantReview ? { variantReview: entry.variantReview } : {})
    }
  };
}
export async function acquireCoNSSATextGridRecords(manifest, {
  fetchImpl = globalThis.fetch
} = {}) {
  if (typeof fetchImpl !== "function") throw new TypeError("Se requiere fetch para consultar TextGrid.");
  validateManifest(manifest, manifest?.datasetVersion);
  const records = [];
  for (const entry of manifest.records) records.push(await fetchPinnedObject(entry, fetchImpl, manifest.datasetVersion));
  const sequenceManifest = {
    schemaVersion: "1.0.0", datasetId: "textgrid-conssa",
    datasetVersion: manifest.datasetVersion, provider: TASK_PROVIDER,
    retrievedAt: manifest.retrievedAt, jurisdiction: manifest.jurisdiction,
    projectEvidenceUrl: manifest.projectEvidenceUrl,
    records: manifest.records.map(entry => ({
      sourceRecordId: entry.sourceRecordId, canonicalWorkId: entry.canonicalWorkId,
      sequenceIndex: entry.sequenceIndex, sequenceBaseOffset: entry.sequenceBaseOffset,
      split: entry.split
    })),
    privacyReviews: manifest.privacyReviews
  };
  return Object.freeze({ records: Object.freeze(records), sequenceManifest: Object.freeze(sequenceManifest) });
}
function within(root, candidate) {
  const relative = path.relative(root, candidate);
  return relative === "" || (relative !== ".." && !relative.startsWith(".." + path.sep) && !path.isAbsolute(relative));
}
async function assertPrivateManifest(filename) {
  const rootInfo = await lstat(PRIVATE_ROOT);
  if (!rootInfo.isDirectory() || rootInfo.isSymbolicLink()) fail("el workspace privado DATA-148 no es un directorio regular.");
  const rootReal = await realpath(PRIVATE_ROOT);
  const target = path.resolve(filename), targetReal = await realpath(target);
  if (!within(rootReal, targetReal)) fail("el manifiesto de derechos debe estar dentro del workspace privado.");
  const info = await lstat(target);
  if (!info.isFile() || info.isSymbolicLink()) fail("el manifiesto debe ser un archivo regular no simbólico.");
  return target;
}
export async function runCoNSSATextGridAcquisition({ manifestPath, datasetVersion, fetchImpl = globalThis.fetch }) {
  if (typeof manifestPath !== "string" || !manifestPath.trim() ||
      typeof datasetVersion !== "string" || !/^[A-Za-z0-9][A-Za-z0-9._-]{0,79}$/u.test(datasetVersion)) {
    throw new TypeError("Se requieren ruta de manifiesto y versión segura.");
  }
  const input = await assertPrivateManifest(manifestPath);
  const manifest = JSON.parse(new TextDecoder("utf-8", { fatal: true }).decode(await readFile(input)));
  validateManifest(manifest, datasetVersion);
  const prepared = await acquireCoNSSATextGridRecords(manifest, { fetchImpl });
  const outputDirectory = path.join(PRIVATE_ROOT, datasetVersion);
  await mkdir(outputDirectory, { recursive: true, mode: 0o700 });
  const outputInfo = await lstat(outputDirectory);
  if (!outputInfo.isDirectory() || outputInfo.isSymbolicLink() ||
      !within(await realpath(PRIVATE_ROOT), await realpath(outputDirectory))) {
    fail("el directorio de salida no es privado, regular y contenido en el workspace DATA-148.");
  }
  await chmod(outputDirectory, 0o700);
  const recordsPath = path.join(outputDirectory, "prepared-training.jsonl");
  const manifestOutPath = path.join(outputDirectory, "sequence-manifest.json");
  for (const output of [recordsPath, manifestOutPath]) {
    try { await lstat(output); fail("no se sobrescribe una adquisición privada existente: " + path.basename(output)); }
    catch (error) { if (error?.code !== "ENOENT") throw error; }
  }
  const recordsJsonl = prepared.records.map(record => JSON.stringify(record)).join("\n") + "\n";
  await writeFile(recordsPath, recordsJsonl, { encoding: "utf8", flag: "wx", mode: 0o600 });
  await writeFile(manifestOutPath, JSON.stringify(prepared.sequenceManifest, null, 2) + "\n",
    { encoding: "utf8", flag: "wx", mode: 0o600 });
  return Object.freeze({ status: "textgrid-conssa-acquired-privately",
    records: prepared.records.length, datasetVersion,
    recordsPath, sequenceManifestPath: manifestOutPath, rawTextInPublicReport: false });
}
const invoked = process.argv[1] ? pathToFileURL(path.resolve(process.argv[1])).href : "";
if (invoked && import.meta.url === invoked) {
  const [manifestPath, datasetVersion] = process.argv.slice(2);
  try {
    const result = await runCoNSSATextGridAcquisition({ manifestPath, datasetVersion });
    process.stdout.write(JSON.stringify(result) + "\n");
  } catch (error) {
    process.stderr.write(String(error?.message ?? error) + "\n");
    process.exitCode = 1;
  }
}
